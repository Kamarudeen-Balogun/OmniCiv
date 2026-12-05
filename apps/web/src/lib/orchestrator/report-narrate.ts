import "server-only";

import { fetchReportDetail } from "@/lib/db/reports";
import { toEngineResult } from "@/lib/orchestrator/narrate";
import {
  resolveCitationHrefs,
  type FollowUpCitation,
} from "./citation-links";

/**
 * Report narration, via the orchestrator service.
 *
 * The orchestrator narrates a compiled report for a non-engineer client:
 * what was checked in each section, what the headline numbers mean, what
 * did not pass, and the report's review status — in plain language. Every
 * number comes from the sections' stored engine results; the orchestrator's
 * number guard checks the draft against ALL of them at once and replaces
 * any draft that invents a number with a plain template. The review status
 * is stated exactly as the report holds it — a Draft is never presented as
 * reviewed or approved.
 *
 * The web tier sends the stored WorkedExamples (never values posted by the
 * browser). Sections whose source analysis is gone have no stored result
 * and are listed as skipped, never narrated.
 */

export type ReportNarration = {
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
  skipped: { label: string; reason: string }[];
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function narrateReport(
  projectSlug: string,
  reportSlug: string,
): Promise<ReportNarration> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Narration is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const detail = await fetchReportDetail(projectSlug, reportSlug);
  if (!detail) {
    throw new Error("Report not found.");
  }
  const renderable = detail.sections.filter((s) => s.example);
  const skipped: { label: string; reason: string }[] = detail.sections
    .filter((s) => s.kind === "analysis" && !s.example)
    .map((s) => ({
      label: s.label,
      reason: "The section has no source analysis, so there is nothing to narrate.",
    }));
  if (renderable.length === 0) {
    throw new Error("There is nothing in this report that can be narrated yet.");
  }
  const res = await fetch(`${base}/narrate-report`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      title: detail.title,
      project_name: detail.projectName,
      status: detail.status,
      sections: renderable.map((s) => ({
        label: s.label,
        compute_result: toEngineResult(s.example!),
      })),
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
    skipped?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || typeof body.narrative !== "string" || !body.narrative) {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The narration service could not explain this report.",
    );
  }
  const orchestratorSkipped = Array.isArray(body.skipped)
    ? body.skipped.filter(
        (s): s is { label: string; reason: string } =>
          typeof s === "object" &&
          s !== null &&
          typeof (s as { label?: unknown }).label === "string" &&
          typeof (s as { reason?: unknown }).reason === "string",
      )
    : [];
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
    skipped: [...skipped, ...orchestratorSkipped],
  };
}
