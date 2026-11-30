import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import {
  fetchAnalysisById,
  fetchAnalysisBySlug,
  fetchAnalysisVariants,
  fetchAnalysisVersions,
} from "@/lib/db/analyses";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { AnalysisReportBar } from "@/components/reports/AnalysisReportBar";
import { WhatIfPanel } from "@/components/analyses/WhatIfPanel";
import { WhatIfCompare } from "@/components/analyses/WhatIfCompare";
import { VersionHistory, RestoreVersionButton } from "@/components/analyses/VersionHistory";
import {
  diffInputPayloads,
  diffResults,
  extractVaryableInputs,
  fmtNum,
} from "@/lib/compute/what-if";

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
 *
 * Version history lives here as well: every re-save archives the outgoing
 * row, so `?version=N` opens a read-only look back at an earlier version
 * (with the results that moved since, named), and any version can be
 * restored — which re-runs its stored inputs through the current engine and
 * saves the result as the current analysis.
 */
export default async function AnalysisDetailPage({
  params,
  searchParams,
}: {
  params: { id: string; analysisId: string };
  searchParams?: { version?: string };
}) {
  const detail = await fetchAnalysisBySlug(params.id, params.analysisId);
  if (!detail) notFound();

  const versions = await fetchAnalysisVersions(params.id, params.analysisId);
  const versionNum = searchParams?.version ? Number.parseInt(searchParams.version, 10) : Number.NaN;
  const viewing = Number.isFinite(versionNum)
    ? versions.find((v) => v.version === versionNum && v.example)
    : undefined;

  // Version view — a read-only look back at an archived version. The current
  // analysis is untouched; restoring re-runs the version's inputs now.
  if (viewing?.example) {
    const resultChanges = diffResults(detail.example.results, viewing.example.results).filter(
      (d) => d.delta !== null && d.delta !== 0,
    );
    return (
      <div className="space-y-4">
        <Link
          href={`/projects/${params.id}/analyses` as Route}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
        >
          <Icon name="arrow-left" size={15} /> Back to analyses
        </Link>

        <div className="rounded-lg border border-border p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="clock" size={16} className="text-primary" /> Viewing version {viewing.version}
          </p>
          <p className="mt-1 text-sm text-muted">
            Computed {viewing.when}
            {viewing.engineVersion ? ` · engine ${viewing.engineVersion}` : ""}. This is a
            read-only look back — the current analysis is unchanged.
          </p>
          {resultChanges.length > 0 ? (
            <p className="mt-2 text-xs text-faint">
              Compared with the current run:{" "}
              {resultChanges
                .slice(0, 3)
                .map(
                  (d) =>
                    `${d.symbol}: ${fmtNum(d.baseline)} → ${fmtNum(d.variant)}${d.unit ? ` ${d.unit}` : ""}`,
                )
                .join("; ")}
              {resultChanges.length > 3 ? ` (+${resultChanges.length - 3} more)` : ""}
            </p>
          ) : (
            <p className="mt-2 text-xs text-faint">The numbers match the current run.</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <RestoreVersionButton
              projectSlug={detail.projectSlug}
              analysisSlug={detail.analysisSlug}
              version={viewing.version}
              label="Restore this version"
            />
            <Link
              href={`/projects/${detail.projectSlug}/analyses/${detail.analysisSlug}` as Route}
              className="btn btn-soft h-8 px-3 text-xs"
            >
              Back to current
            </Link>
          </div>
        </div>

        <VerifiablePanel example={viewing.example} />
      </div>
    );
  }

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

      <VersionHistory
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
        versions={versions}
        currentExample={detail.example}
        currentInputPayload={detail.inputPayload}
      />

      <WhatIfPanel
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
        inputs={varyable}
      />
    </div>
  );
}
