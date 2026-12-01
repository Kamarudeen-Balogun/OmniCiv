"use server";

import { revalidatePath } from "next/cache";
import { runComputeInputs } from "@/lib/compute/run";
import { applyVaryValue, extractVaryableInputs, summarizeInputs } from "@/lib/compute/what-if";
import { getDbContext } from "@/lib/db/context";
import { recordAudit } from "@/lib/db/audit";
import {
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
