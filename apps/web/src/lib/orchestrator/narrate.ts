import "server-only";

import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import type { WorkedExample } from "@/lib/compute/types";
import {
  resolveCitationHrefs,
  type FollowUpCitation,
} from "./citation-links";

/**
 * Narration for a saved analysis, via the orchestrator service.
 *
 * The orchestrator narrates ONLY the engine's own stored result — it never
 * recomputes and never invents a number (the service's number guard
 * replaces any draft that invents one with a plain template). The web tier
 * sends the stored WorkedExample as the orchestrator's `compute_result`;
 * the orchestrator refuses any result without provenance.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up summary.
 */

export type Narration = {
  narrative: string;
  provider: string;
  model: string | null;
  guarded: boolean;
  /**
   * Resolved through the standards catalogue (resolveCitationHrefs):
   * a citation naming a catalogued standard carries its Knowledge-page
   * href, an uncatalogued one carries href null and renders as plain
   * text — never a link to a guessed page.
   */
  citations: FollowUpCitation[];
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export function toEngineResult(example: WorkedExample) {
  return {
    title: example.title,
    summary: example.summary,
    status: example.status,
    inputs: example.inputs,
    results: example.results,
    assumptions: example.assumptions,
    steps: example.steps,
    checks: example.checks,
    provenance: {
      moduleKey: example.provenance.moduleKey,
      moduleVersion: example.provenance.moduleVersion,
      formulaId: example.provenance.formulaId,
      standard: example.provenance.standard,
    },
  };
}

export async function narrateAnalysis(
  projectSlug: string,
  analysisSlug: string,
): Promise<Narration> {
  const detail = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  if (!detail) {
    throw new Error("Analysis not found.");
  }
  return narrateExample(detail.example);
}

/**
 * Narrate one engine result the caller already holds — the chat thread's
 * own solved result, which the server produced in the solve step and
 * handed to the browser. The caller must pass a complete WorkedExample
 * (title, results, provenance); the orchestrator refuses any result
 * without provenance, and the number guard checks the draft against the
 * result it was given. The narration is never stored — it is shown once,
 * in the thread that asked for it.
 */
export async function narrateExample(example: WorkedExample): Promise<Narration> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Narration is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const res = await fetch(`${base}/orchestrate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      goal: `Explain the ${example.title} result in plain language.`,
      compute_result: toEngineResult(example),
    }),
    signal: AbortSignal.timeout(90_000),
  }).catch(() => {
    throw new Error(
      "The narration service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    narrative?: unknown;
    narrated_by?: { provider?: unknown; model?: unknown };
    guarded?: unknown;
    citations?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || typeof body.narrative !== "string" || !body.narrative) {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The narration service could not explain this result.",
    );
  }
  return {
    narrative: body.narrative,
    provider:
      typeof body.narrated_by?.provider === "string"
        ? body.narrated_by.provider
        : "template",
    model:
      typeof body.narrated_by?.model === "string"
        ? body.narrated_by.model
        : null,
    guarded: body.guarded === true,
    citations: await resolveCitationHrefs(
      Array.isArray(body.citations)
        ? body.citations.filter((c): c is string => typeof c === "string")
        : [],
    ),
  };
}
