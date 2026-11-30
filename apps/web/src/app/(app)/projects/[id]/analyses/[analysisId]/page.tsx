import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import {
  fetchAnalysisById,
  fetchAnalysisBySlug,
  fetchAnalysisVariants,
} from "@/lib/db/analyses";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { AnalysisReportBar } from "@/components/reports/AnalysisReportBar";
import { WhatIfPanel } from "@/components/analyses/WhatIfPanel";
import { WhatIfCompare } from "@/components/analyses/WhatIfCompare";
import { diffInputPayloads, extractVaryableInputs } from "@/lib/compute/what-if";

export const dynamic = "force-dynamic";

/**
 * A single saved analysis, opened from the project's Analyses tab. Renders the
 * exact same VerifiablePanel the wizard shows after a run — headline results,
 * assumptions, parameters, the full Worked Calculation, the figure, engine
 * self-checks and provenance — rehydrated from the stored `result_payload`
 * snapshot. This is the "view a past analysis" path.
 *
 * The toolbar makes reporting reachable from here: export THIS analysis as a
 * PDF/Word document, or add it to a project report (new or existing).
 *
 * What-if lives here too: a variant shows its baseline-vs-variant comparison
 * above the calculation, a baseline lists its variations, and the vary form
 * below re-runs the analysis with one input changed — the original is never
 * overwritten.
 */
export default async function AnalysisDetailPage({
  params,
}: {
  params: { id: string; analysisId: string };
}) {
  const detail = await fetchAnalysisBySlug(params.id, params.analysisId);
  if (!detail) notFound();

  const baseline = detail.baselineId ? await fetchAnalysisById(detail.baselineId) : null;
  const variants = await fetchAnalysisVariants(detail.id);
  const changes = baseline
    ? diffInputPayloads(baseline.inputPayload, detail.inputPayload)
    : [];
  const varyable = extractVaryableInputs(detail.inputPayload);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${params.id}/analyses` as Route}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
        >
          <Icon name="arrow-left" size={15} /> Back to analyses
        </Link>
        <AnalysisReportBar
          projectSlug={detail.projectSlug}
          analysisSlug={detail.analysisSlug}
          projectName={detail.projectName}
          standards={[detail.example.provenance.standard]}
          example={detail.example}
        />
      </div>

      {baseline ? (
        <WhatIfCompare
          baseline={baseline.example}
          variant={detail.example}
          changes={changes}
          baselineSlug={detail.baselineSlug ?? baseline.analysisSlug}
          variantSlug={detail.analysisSlug}
          projectSlug={detail.projectSlug}
        />
      ) : null}

      <VerifiablePanel example={detail.example} />

      {variants.length > 0 ? (
        <div className="rounded-lg border border-border p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="refresh" size={16} className="text-primary" /> Variations of this analysis
          </p>
          <ul className="mt-2 space-y-1.5">
            {variants.map((v) => (
              <li key={v.id}>
                <Link
                  href={`/projects/${v.projectSlug}/analyses/${v.slug}` as Route}
                  className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
                >
                  <Icon name="arrow-right" size={14} /> {v.slug} · {v.when}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">
            Each variation changes one input of this analysis; the original is never overwritten.
          </p>
        </div>
      ) : null}

      <WhatIfPanel
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
        inputs={varyable}
      />
    </div>
  );
}
