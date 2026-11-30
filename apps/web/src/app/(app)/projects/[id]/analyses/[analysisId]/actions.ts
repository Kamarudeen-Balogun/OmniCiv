"use server";

import { revalidatePath } from "next/cache";
import { runComputeInputs } from "@/lib/compute/run";
import { summarizeInputs } from "@/lib/compute/what-if";
import { fetchAnalysisBySlug, persistAnalysis } from "@/lib/db/analyses";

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
  const oldValue = record[inputKey];
  if (typeof oldValue !== "number") {
    return { ok: false, error: "That input can't be varied — pick a numeric input." };
  }
  if (newValue === oldValue) {
    return {
      ok: false,
      error: "The new value is the same as the baseline — change it to re-run.",
    };
  }

  const newInputs = { ...record, [inputKey]: newValue };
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
