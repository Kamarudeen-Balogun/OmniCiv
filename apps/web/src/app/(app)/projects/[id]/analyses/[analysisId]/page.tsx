import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { AnalysisReportBar } from "@/components/reports/AnalysisReportBar";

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
 */
export default async function AnalysisDetailPage({
  params,
}: {
  params: { id: string; analysisId: string };
}) {
  const detail = await fetchAnalysisBySlug(params.id, params.analysisId);
  if (!detail) notFound();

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

      <VerifiablePanel example={detail.example} />
    </div>
  );
}
