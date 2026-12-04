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
import { DeleteAnalysisButton } from "@/components/analyses/DeleteAnalysisButton";
import { AnalysisTemplateActions } from "@/components/analyses/AnalysisTemplateActions";
import { NarrationCard } from "@/components/analyses/NarrationCard";
import { CommentsCard } from "@/components/collab/CommentsCard";
import { ReportCalculationCard } from "@/components/collab/ReportCalculationCard";
import { fetchComments } from "@/lib/db/comments";
import { fetchReportsForAnalysis } from "@/lib/db/calculation-reports";
import { WhatIfPanel } from "@/components/analyses/WhatIfPanel";
import { UncertaintyPanel } from "@/components/analyses/UncertaintyPanel";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { WhatIfCompare } from "@/components/analyses/WhatIfCompare";
import { VersionHistory, RestoreVersionButton } from "@/components/analyses/VersionHistory";
import { fetchMaterial } from "@/lib/db/materials";
import { OfflineCacheWriter } from "@/components/offline/OfflineCacheWriter";
import { METHODS, wizardMethodForModuleKey } from "@/lib/data/methods";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { fetchAssumptionImpactsForSaved } from "@/lib/compute/run";
import type { WorkedExample } from "@/lib/compute/types";
import { displayQuantity } from "@/lib/units";
import {
  diffInputPayloads,
  diffResults,
  extractVaryableInputs,
  fmtInputValue,
  fmtNum,
} from "@/lib/compute/what-if";

export const dynamic = "force-dynamic";

/**
 * Old saves predate assumption impacts (live 2026-12-04: the Testing
 * flexure analysis showed only its four generic assumption lines — no
 * impact lines, no headroom, no "what would break it" — while fresh
 * results show them). Recompute the impacts from the stored inputs for
 * the VIEW only: the stored snapshot is never rewritten, and a save
 * that already carries impacts renders exactly as stored. A failed
 * fetch (sleeping engine, unknown module) falls back to the plain
 * assumptions — the page never blocks on this.
 */
async function withImpactLines(
  example: WorkedExample,
  methodKey: string,
  inputPayload: unknown,
): Promise<WorkedExample> {
  if (example.assumptionImpacts && example.assumptionImpacts.length > 0) return example;
  const impacts = await fetchAssumptionImpactsForSaved(
    methodKey,
    inputPayload,
    example.provenance.standard,
  );
  if (!impacts) return example;
  return { ...example, assumptionImpacts: impacts };
}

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
  const analysisComments = await fetchComments("analysis", detail.id).catch(() => []);
  // Reports on this calculation — the table arrives with the 20261203013000
  // migration; before it lands the card renders with an empty list.
  const calculationReports = await fetchReportsForAnalysis(detail.id).catch(() => []);
  const unitPrefs = await fetchMyUnitPreferences();
  const versionNum = searchParams?.version ? Number.parseInt(searchParams.version, 10) : Number.NaN;
  const viewing = Number.isFinite(versionNum)
    ? versions.find((v) => v.version === versionNum && v.example)
    : undefined;

  // Version view — a read-only look back at an archived version. The current
  // analysis is untouched; restoring re-runs the version's inputs now.
  if (viewing?.example) {
    const viewingExample = await withImpactLines(
      viewing.example,
      viewing.methodKey,
      viewing.inputPayload,
    );
    const resultChanges = diffResults(detail.example.results, viewing.example.results).filter(
      (d) => d.delta !== null && d.delta !== 0,
    );
    return (
      <div className="space-y-4">
        <Link
          href={`/projects/${params.id}/analyses` as Route}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
         prefetch={false}>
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
                .map((d) => {
                  const b =
                    d.baseline === null ? null : displayQuantity(d.baseline, d.unit, unitPrefs);
                  const v2 =
                    d.variant === null ? null : displayQuantity(d.variant, d.unit, unitPrefs);
                  const unit = (b ?? v2)?.unit ?? d.unit;
                  return `${d.symbol}: ${fmtNum(b?.value ?? null)} → ${fmtNum(v2?.value ?? null)}${unit ? ` ${unit}` : ""}`;
                })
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
             prefetch={false}>
              Back to current
            </Link>
          </div>
        </div>

        <VerifiablePanel example={viewingExample} unitPreferences={unitPrefs} />
      </div>
    );
  }

  const detailExample = await withImpactLines(
    detail.example,
    detail.methodKey,
    detail.inputPayload,
  );

  const baseline = detail.baselineId ? await fetchAnalysisById(detail.baselineId) : null;
  const variants = await fetchAnalysisVariants(detail.id);
  const changes = baseline
    ? diffInputPayloads(baseline.inputPayload, detail.inputPayload)
    : [];
  const varyable = extractVaryableInputs(detail.inputPayload);
  // Wizard method for duplicate / save-as-template — undefined when this
  // method has no wizard form, in which case those actions don't render.
  // The wizard alias, NOT the catalog id: "beam", not "beam-simply-supported"
  // (the wizard only recognises its own aliases and silently falls back to
  // triaxial for anything else).
  const wizardMethod = wizardMethodForModuleKey(detail.methodKey) ?? null;
  // The material link only renders when the material still exists — a
  // deleted material leaves the snapshot name as plain text, never a dead
  // link. The dataset link goes to the project's Data tab.
  const materialStillExists = detail.materialSlug
    ? await fetchMaterial(detail.materialSlug)
    : null;

  return (
    <div className="space-y-4">
      {/* Offline snapshot: headline results only, cached read-only on this
          device so the result can still be read with no signal. The full
          worked calculation stays server-side. */}
      <OfflineCacheWriter
        analysis={{
          id: detail.id,
          projectSlug: detail.projectSlug,
          projectName: detail.projectName,
          analysisSlug: detail.analysisSlug,
          title: detail.example.title,
          method: detail.methodKey,
          methodName:
            METHODS.find((m) => m.moduleKey === detail.methodKey)?.name ?? detail.methodKey,
          headline: detail.example.results
            .filter((r) => r.classification === "result")
            .slice(0, 6)
            .map((r) => ({ symbol: r.symbol, label: r.label, value: r.value, unit: r.unit })),
          engineVersion: null,
          computedAt: detail.createdAtISO,
          cachedAt: Date.now(),
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${params.id}/analyses` as Route}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
         prefetch={false}>
          <Icon name="arrow-left" size={15} /> Back to analyses
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {/* Duplicate / save-as-template only when this method has a wizard
              form to refill — methods without one can't be duplicated. */}
          {wizardMethod ? (
            <AnalysisTemplateActions
              projectSlug={detail.projectSlug}
              analysisSlug={detail.analysisSlug}
              wizardMethod={wizardMethod}
            />
          ) : null}
          <AnalysisReportBar
            projectSlug={detail.projectSlug}
            analysisSlug={detail.analysisSlug}
            projectName={detail.projectName}
            standards={[detail.example.provenance.standard]}
            example={detail.example}
            unitPreferences={unitPrefs}
          />
          <DeleteAnalysisButton
            projectSlug={detail.projectSlug}
            analysisSlug={detail.analysisSlug}
          />
        </div>
      </div>

      {detail.materialName || detail.datasetName ? (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <Icon name="external" size={15} className="shrink-0 text-faint" />
          {detail.materialName ? (
            <span>
              Material:{" "}
              {materialStillExists ? (
                <Link
                  href={`/materials/${detail.materialSlug}` as Route}
                  className="font-medium text-text hover:underline"
                 prefetch={false}>
                  {detail.materialName}
                </Link>
              ) : (
                <span className="font-medium text-text">{detail.materialName}</span>
              )}
            </span>
          ) : null}
          {detail.datasetName ? (
            <span>
              Dataset:{" "}
              <Link
                href={`/projects/${detail.projectSlug}/data` as Route}
                className="font-medium text-text hover:underline"
               prefetch={false}>
                {detail.datasetName}
              </Link>
            </span>
          ) : null}
        </p>
      ) : null}

      {baseline ? (
        <WhatIfCompare
          baseline={baseline.example}
          variant={detail.example}
          changes={changes}
          baselineSlug={detail.baselineSlug ?? baseline.analysisSlug}
          projectSlug={detail.projectSlug}
          unitPreferences={unitPrefs}
        />
      ) : null}

      {/* Old saves carry no impact lines in their stored snapshot — the
          panel gets the view-time recompute (withImpactLines above), so
          they read exactly like a fresh result. */}
      <VerifiablePanel example={detailExample} unitPreferences={unitPrefs} />

      {/* Flag this calculation — a wrong number goes to an admin for review,
          with the exact module, engine version and inputs snapshotted. */}
      <ReportCalculationCard
        analysisId={detail.id}
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
        moduleKey={detail.example.provenance.moduleKey}
        moduleVersion={detail.example.provenance.moduleVersion}
        engineVersion={detail.engineVersion}
        analysisTitle={detail.example.title}
        inputPayload={detail.inputPayload}
        resultLines={detail.example.results.map((r) => ({
          key: r.key,
          label: `${r.symbol} — ${r.label}`,
          value: `${r.value} ${r.unit}`.trim(),
          numericValue: r.value,
          unit: r.unit,
        }))}
        inputsDisplay={detail.example.inputs}
        initial={calculationReports}
      />

      <NarrationCard
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
      />

      {/* Discussion — comments on this analysis, visible to the workspace.
          Each comment may link one result line (e.g. M_max) so the author
          sees exactly which number the question is about. */}
      <CommentsCard
        targetType="analysis"
        targetId={detail.id}
        initial={analysisComments}
        heading="Comments"
        resultLines={detail.example.results.map((r) => ({
          key: r.key,
          label: `${r.symbol} — ${r.label}`,
          value: `${r.value} ${r.unit}`.trim(),
          numericValue: r.value,
          unit: r.unit,
        }))}
      />

      {variants.length > 0 ? (
        <div className="rounded-lg border border-border p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="refresh" size={16} className="text-primary" /> Variations of this analysis
          </p>
          <ul className="mt-2 space-y-1.5">
            {variants.map((v) => {
              // Human label, never the raw slug (2026-12-01): the input
              // change that made this variation, e.g. "Udl: 10 → 12 kN/m".
              // Falls back to the slug only when no input difference is
              // found between the two stored payloads.
              const vChanges = diffInputPayloads(detail.inputPayload, v.inputPayload);
              const label =
                vChanges.length > 0
                  ? `${vChanges[0].label}: ${fmtInputValue(vChanges[0].oldValue)} → ${fmtInputValue(vChanges[0].newValue)}${vChanges.length > 1 ? ` (+${vChanges.length - 1} more)` : ""}`
                  : v.slug;
              return (
                <li key={v.id}>
                  <Link
                    href={`/projects/${v.projectSlug}/analyses/${v.slug}` as Route}
                    className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
                   prefetch={false}>
                    <Icon name="arrow-right" size={14} /> {label} · {v.when}
                  </Link>
                </li>
              );
            })}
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
        unitPreferences={unitPrefs}
      />

      <WhatIfPanel
        projectSlug={detail.projectSlug}
        analysisSlug={detail.analysisSlug}
        inputs={varyable}
      />

      {/* The panel renders engine data it did not itself validate — isolate
          it so a failure here can never take down the whole page again
          (2026-12-01: the uncertainty crash swallowed the entire analysis). */}
      <ErrorBoundary
        title="The uncertainty section couldn't load"
        message="The propagation result couldn't be shown — the calculation, narration and comments above are unaffected."
      >
        <UncertaintyPanel
          projectSlug={detail.projectSlug}
          analysisSlug={detail.analysisSlug}
          inputs={varyable}
        />
      </ErrorBoundary>
    </div>
  );
}
