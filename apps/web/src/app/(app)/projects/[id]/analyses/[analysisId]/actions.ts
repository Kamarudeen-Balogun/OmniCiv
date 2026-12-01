"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { runComputeInputs } from "@/lib/compute/run";
import { engineBaseUrl } from "@/lib/compute/engine-url";
import {
  drawSamples,
  mapUncertaintyResponse,
  UNCERTAINTY_SAMPLES,
  type UncertaintyOutcome,
  type UncertaintySpec,
} from "@/lib/compute/uncertainty";
import { applyVaryValue, extractVaryableInputs, summarizeInputs } from "@/lib/compute/what-if";
import { getDbContext } from "@/lib/db/context";
import { recordAudit } from "@/lib/db/audit";
import {
  deleteAnalysis,
  fetchAnalysisBySlug,
  fetchAnalysisVersion,
  persistAnalysis,
} from "@/lib/db/analyses";
import {
  saveInputTemplate,
  type TemplateWriteResult,
} from "@/lib/db/input-templates";

/**
 * Vary & re-run (what-if) for a saved analysis.
 *
 * The browser sends only WHICH input and its new value — never a result.
 * The server takes the baseline's stored `input_payload` (the canonical
 * engine inputs), overrides the one key, re-runs the engine, and persists
 * the outcome as a NEW analysis linked to the baseline. The original is
 * never overwritten: the variant's slug is deterministic from its own
 * (changed) inputs, so it lands as its own row — and re-running the exact
 * same value is refused, because that would replace the baseline row.
 *
 * Same server-owns-truth contract as the wizard save: a bundled example is
 * never persisted as if it were a real computation.
 */
export type VaryResult =
  | { ok: true; slug: string; projectSlug: string; baselineLinked: boolean }
  | { ok: false; error: string };

export async function varyAndRerunAction(input: {
  projectSlug: string;
  analysisSlug: string;
  inputKey: string;
  newValue: number;
}): Promise<VaryResult> {
  const { projectSlug, analysisSlug, inputKey, newValue } = input;
  if (
    !projectSlug ||
    !analysisSlug ||
    !inputKey ||
    typeof newValue !== "number" ||
    !Number.isFinite(newValue)
  ) {
    return { ok: false, error: "Pick an input and enter a finite new value." };
  }

  const baseline = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  if (!baseline) return { ok: false, error: "Baseline analysis not found." };

  const payload = baseline.inputPayload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "This analysis has no stored inputs to vary." };
  }
  const record = payload as Record<string, unknown>;
  // Engine payloads carry numbers as quantity objects ({value, unit}) —
  // a bare-number check here used to refuse every beam vary outright.
  const varyable = extractVaryableInputs(payload);
  const current = varyable.find((v) => v.key === inputKey);
  if (!current) {
    return { ok: false, error: "That input can't be varied — pick a numeric input." };
  }
  if (newValue === current.value) {
    return {
      ok: false,
      error: "The new value is the same as the baseline — change it to re-run.",
    };
  }

  const newInputs = applyVaryValue(record, inputKey, newValue);
  const outcome = await runComputeInputs({
    moduleKey: baseline.methodKey,
    inputs: newInputs,
    standard: baseline.example.provenance.standard || undefined,
    inputsSummary: summarizeInputs(newInputs),
  });
  if (outcome.source !== "engine") {
    return {
      ok: false,
      error:
        outcome.unavailable?.message ??
        "The compute engine isn't available, so this variation can't be run.",
    };
  }

  const res = await persistAnalysis({
    projectSlug,
    outcome,
    baselineAnalysisId: baseline.id,
  });
  if (!res.ok) return { ok: false, error: res.error };

  revalidatePath("/dashboard");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectSlug}`);
  revalidatePath(`/projects/${projectSlug}/analyses`);
  revalidatePath(`/projects/${projectSlug}/analyses/${analysisSlug}`);
  revalidatePath(`/projects/${projectSlug}/analyses/${res.slug}`);
  return {
    ok: true,
    slug: res.slug,
    projectSlug: res.projectSlug,
    baselineLinked: res.baselineLinked ?? false,
  };
}

export type RestoreResult =
  | { ok: true; slug: string; projectSlug: string }
  | { ok: false; error: string };

/**
 * Restore a version — re-run an archived version's stored inputs through
 * the CURRENT engine and save the result as the current analysis.
 *
 * The restore is a fresh computation, not a stale snapshot: the engine runs
 * the version's inputs now, so the restored row carries today's engine
 * version and provenance. The outgoing current row is archived as a new
 * version by `persistAnalysis` (same slug), so restoring never destroys the
 * state it replaces — a restore can itself be restored back. A version whose
 * inputs match the current row still restores (it re-runs them); only a
 * missing version, missing inputs, or an unreachable engine is refused.
 * An audit entry records who restored what, and when.
 */
export async function restoreAnalysisVersionAction(input: {
  projectSlug: string;
  analysisSlug: string;
  version: number;
}): Promise<RestoreResult> {
  const { projectSlug, analysisSlug, version } = input;
  if (!projectSlug || !analysisSlug || !Number.isFinite(version)) {
    return { ok: false, error: "Pick a version to restore." };
  }

  const versionRow = await fetchAnalysisVersion(projectSlug, analysisSlug, version);
  if (!versionRow) return { ok: false, error: "That version no longer exists." };
  const payload = versionRow.inputPayload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "That version has no stored inputs to re-run." };
  }

  const current = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  if (!current) return { ok: false, error: "Analysis not found." };

  const outcome = await runComputeInputs({
    moduleKey: versionRow.methodKey,
    inputs: payload as Record<string, unknown>,
    standard: current.example.provenance.standard || undefined,
    inputsSummary: summarizeInputs(payload as Record<string, unknown>),
  });
  if (outcome.source !== "engine") {
    return {
      ok: false,
      error:
        outcome.unavailable?.message ??
        "The compute engine isn't available, so this version can't be re-run.",
    };
  }

  const res = await persistAnalysis({ projectSlug, outcome });
  if (!res.ok) return { ok: false, error: res.error };

  const { workspaceId, userId } = await getDbContext();
  await recordAudit({
    action: "analysis_restored",
    targetType: "analysis",
    targetId: current.id,
    workspaceId,
    actorId: userId,
    before: { version, slug: analysisSlug },
    after: { slug: res.slug },
  });

  revalidatePath(`/projects/${projectSlug}/analyses/${analysisSlug}`);
  revalidatePath(`/projects/${projectSlug}/analyses/${res.slug}`);
  return { ok: true, slug: res.slug, projectSlug: res.projectSlug };
}

/**
 * Save this analysis's inputs as a named template in its project, so the
 * inputs can be reused in the wizard later. Editors only; the name must be
 * unique per method in the project. The stored payload is inputs only — the
 * engine re-runs whenever the template is applied.
 */
export async function saveInputTemplateAction(input: {
  projectSlug: string;
  analysisSlug: string;
  name: string;
}): Promise<TemplateWriteResult> {
  const res = await saveInputTemplate(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath(`/projects/${input.projectSlug}/analyses`);
    revalidatePath(`/projects/${input.projectSlug}/analyses/${input.analysisSlug}`);
  }
  return res;
}

/**
 * Delete an analysis (detail page + analyses list). The button navigates
 * back to the analyses list on success — push alone, never followed by
 * router.refresh() (same defect class as the project/report deletes:
 * refreshing the now-deleted route cancels the navigation).
 */
export async function deleteAnalysisAction(input: {
  projectSlug: string;
  analysisSlug: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await deleteAnalysis(input);
  if (res.ok) {
    revalidatePath(`/projects/${input.projectSlug}`);
    revalidatePath(`/projects/${input.projectSlug}/analyses`);
    revalidatePath("/dashboard");
  }
  return res;
}

/**
 * Uncertainty propagation for a saved analysis.
 *
 * The browser sends only WHICH inputs are uncertain and by how much
 * (± with a distribution) — never a result. The server takes the
 * baseline's stored `input_payload`, draws 1,000 seeded sample payloads
 * (`drawSamples` — the span → support rule travels with each sample, so
 * a sampled beam stays simply-supported), and posts the batch to the
 * engine's /uncertainty endpoint, which runs the module on every sample
 * and returns the spread + drivers. Nothing is persisted: this is an
 * exploration of the saved run, not a new analysis — the panel says so.
 *
 * Same honesty contract as the other runs: the engine refusing (too many
 * failed samples, nominal failure, unreachable) comes back as the
 * engine's own reason, never a substituted example.
 */
export type UncertaintyActionResult =
  | { ok: true; outcome: UncertaintyOutcome }
  | { ok: false; error: string; reason?: "engine-unavailable" };

export async function runUncertaintyAction(input: {
  projectSlug: string;
  analysisSlug: string;
  uncertainties: Record<string, UncertaintySpec>;
}): Promise<UncertaintyActionResult> {
  const { projectSlug, analysisSlug, uncertainties } = input;
  if (!projectSlug || !analysisSlug) {
    return { ok: false, error: "That analysis couldn't be found." };
  }
  const specs = Object.entries(uncertainties ?? {});
  if (specs.length === 0) {
    return { ok: false, error: "Give at least one input an uncertainty (±) first." };
  }
  for (const [key, spec] of specs) {
    if (
      !spec ||
      typeof spec.plusminus !== "number" ||
      !Number.isFinite(spec.plusminus) ||
      spec.plusminus <= 0 ||
      (spec.distribution !== "normal" && spec.distribution !== "uniform")
    ) {
      return { ok: false, error: `Uncertainty for ${key} needs a positive ± and a distribution.` };
    }
  }

  const baseline = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  if (!baseline) return { ok: false, error: "Baseline analysis not found." };
  const payload = baseline.inputPayload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, error: "This analysis has no stored inputs to propagate." };
  }
  const record = payload as Record<string, unknown>;
  const varyable = extractVaryableInputs(payload);
  for (const key of Object.keys(uncertainties)) {
    if (!varyable.some((v) => v.key === key)) {
      return { ok: false, error: `Input ${key} can't carry an uncertainty — pick a numeric input.` };
    }
  }

  const methodKey = baseline.methodKey;
  const seed = uncertaintySeed(methodKey, record, uncertainties);
  const samples = drawSamples(record, uncertainties, UNCERTAINTY_SAMPLES, seed);

  const computeUrl = engineBaseUrl();
  if (!computeUrl) {
    return {
      ok: false,
      error: "No compute engine is configured in this environment, so the uncertainty can't be propagated.",
    };
  }
  // 1,000 module runs take seconds even warm; the engine may also be
  // asleep on the free tier (30–60 s to boot). Escalating timeouts,
  // same shape as runComputeInputs — only reachability failures retry.
  const attemptTimeoutsMs = [10_000, 30_000, 90_000];
  for (let attempt = 0; attempt < attemptTimeoutsMs.length; attempt++) {
    const isLast = attempt === attemptTimeoutsMs.length - 1;
    try {
      const res = await fetch(`${computeUrl}/uncertainty/${methodKey}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nominal: record, samples, seed }),
        signal: AbortSignal.timeout(attemptTimeoutsMs[attempt]),
      });
      if (res.ok) {
        const data = (await res.json()) as unknown;
        if (!data || typeof data !== "object" || (data as { status?: unknown }).status !== "ok") {
          return { ok: false, error: "The engine couldn't propagate this uncertainty." };
        }
        // The engine answers in snake_case; mapUncertaintyResponse is the
        // single translation point (reading the keys as camelCase returned
        // undefined for every count and crashed the panel, 2026-12-01).
        const outcome = mapUncertaintyResponse(data);
        if (!outcome) {
          return {
            ok: false,
            error: "The engine's uncertainty reply was missing the result summary — try again.",
          };
        }
        return { ok: true, outcome };
      }
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        if (isLast) {
          return {
            ok: false,
            error:
              "The compute engine couldn't be reached after several attempts — it may be offline. Try again in a minute.",
            reason: "engine-unavailable",
          };
        }
        continue;
      }
      const detail = await res.text().catch(() => "");
      return {
        ok: false,
        error: engineUncertaintyError(res.status, detail),
      };
    } catch {
      if (isLast) {
        return {
          ok: false,
          error:
            "The compute engine couldn't be reached after several attempts — it may be offline. Try again in a minute.",
          reason: "engine-unavailable",
        };
      }
    }
  }
  return { ok: false, error: "The compute engine couldn't be reached.", reason: "engine-unavailable" };
}

/** Deterministic seed for a request — the same uncertainties always draw the same samples. */
function uncertaintySeed(
  methodKey: string,
  nominal: Record<string, unknown>,
  uncertainties: Record<string, UncertaintySpec>,
): number {
  const canonical = JSON.stringify({ methodKey, nominal, uncertainties, samples: UNCERTAINTY_SAMPLES });
  const hash = createHash("sha256").update(canonical).digest("hex");
  return parseInt(hash.slice(0, 8), 16);
}

/** The engine's 422 carries the honest reason in its detail — surface it, not a generic line. */
function engineUncertaintyError(status: number, detail: string): string {
  try {
    const parsed = JSON.parse(detail) as { detail?: unknown };
    const d = parsed.detail;
    if (typeof d === "string" && d) return d;
    if (d && typeof d === "object" && Array.isArray((d as { errors?: unknown }).errors)) {
      const msgs = ((d as { errors: { msg?: string }[] }).errors ?? [])
        .map((e) => e.msg)
        .filter(Boolean);
      if (msgs.length > 0) return msgs.join("; ");
    }
  } catch {
    // Not JSON — fall through to the status line.
  }
  return `The compute engine couldn't propagate this uncertainty (error ${status}). Review the ± values and try again.`;
}
