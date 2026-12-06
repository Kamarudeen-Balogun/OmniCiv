import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchProjectInsights, type InsightGroup } from "@/lib/db/insights";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import type { UnitPreferences } from "@/lib/units";
import { groupVerdict, splitInsightGroups } from "@/lib/insights/compare";
import { InsightsCollapsedSection } from "@/components/insights/InsightsCollapsedSection";
import { ResultComparison } from "@/components/insights/ResultComparison";
import { PlotFrame } from "@/components/compute/PlotFrame";
import { FigureGroup } from "@/components/compute/FigureGroup";
import { plotFigures, groupFigures } from "@/components/compute/plot-figures";
import { plotFiguresOverlay, seriesColor } from "@/components/compute/plot-figures-overlay";

export const dynamic = "force-dynamic";

/**
 * Insights — the project's verified numbers, compared. A matrix per method
 * (metrics × analyses) lays out every headline result at a glance; where a
 * method has two-plus analyses, they're compared with deltas and — if their
 * plots share an axis — overlaid on one chart. Everything renders from the
 * stored `result_payload` snapshots; nothing recomputes or is invented.
 *
 * The page opens on the comparisons: each comparable card carries one
 * plain-language verdict line at the top saying what the comparison means.
 * Groups with a single verified run are collapsed behind a toggle (nothing
 * to compare there), and bundled fallback examples sit in their own section
 * at the bottom — so the owner's own runs are never drowned by examples.
 */
export default async function ProjectInsightsPage({ params }: { params: { id: string } }) {
  const [insights, unitPreferences] = await Promise.all([
    fetchProjectInsights(params.id),
    fetchMyUnitPreferences(),
  ]);
  if (!insights) notFound();

  const { comparable, single, bundled } = splitInsightGroups(insights.groups);
  // Runs of the owner's own: verified analyses in a project that is not itself
  // a bundled-example project. (In a seeded project every row is tagged
  // seeded, so the split is only honest at the project level — see the note
  // on `seeded` in lib/db/insights.ts.)
  const ownRuns = insights.total - insights.seededTotal;

  return (
    <div>
      <div className="mb-4 space-y-3">
        <h2 className="text-lg font-semibold">Insights</h2>
        {/* The explainer is an info callout, not a plain paragraph — the
            header "New analysis" button is gone (the project header and the
            mobile tab bar already carry one, and the empty state has its
            own), so the header is just the title and what the page does. */}
        <p className="card border border-info bg-info-soft/60 px-4 py-3 text-sm text-muted">
          This page lines up the runs of the same calculation in one project, so you can see how they differ at a
          glance. Each card is one calculation type. Where a card has two or more runs, the table and chart compare
          them, and the line at the top of the card says what the comparison means in plain words. Numbers come
          straight from the saved analyses — nothing here recomputes.
          {insights.projectSeeded ? (
            <>
              {" "}
              This project holds bundled examples — worked examples that ship with OmniCiv, not runs of your own.
            </>
          ) : null}
          {insights.fallbackTotal > 0 ? (
            <>
              {" "}
              Plus {insights.fallbackTotal} bundled example
              {insights.fallbackTotal === 1 ? "" : "s"} below — not engine-verified.
            </>
          ) : null}
        </p>
      </div>

      {insights.total === 0 && insights.fallbackTotal === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="sparkle" size={22} />
          </span>
          <div>
            <p className="font-medium">No verified analyses yet</p>
            <p className="mt-1 text-sm text-muted">
              Run an analysis and save it to this project — its numbers will appear here to compare.
            </p>
          </div>
          <Link href="/analyses/new" className="btn btn-primary mt-1 h-10">
            <Icon name="plus" size={16} /> New analysis
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* No verified runs yet — but bundled examples exist, so say so
              plainly above their (tagged) columns instead of showing the
              "No verified analyses yet" empty state and hiding them. */}
          {insights.total === 0 ? (
            <p className="card border border-info bg-info-soft/60 px-4 py-3 text-sm text-muted">
              No verified analyses yet — the comparison{insights.groups.length === 1 ? "" : "s"} below{" "}
              {insights.groups.length === 1 ? "is" : "are"} bundled example{insights.fallbackTotal === 1 ? "" : "s"},
              not engine runs. Run an analysis and save it to this project to compare verified results.
            </p>
          ) : null}
          {/* At-a-glance summary of the project's verified numbers. */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="beaker" size={14} className="text-faint" />
              <span className="mono text-text">{insights.total}</span>{" "}
              {insights.total === 1 ? "analysis" : "analyses"}
            </span>
            {insights.seededTotal > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Icon name="layers" size={14} className="text-faint" />
                <span className="mono text-text">{ownRuns}</span> your {ownRuns === 1 ? "run" : "runs"}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Icon name="layers" size={14} className="text-faint" />
              <span className="mono text-text">{insights.verifiedGroups}</span>{" "}
              {insights.verifiedGroups === 1 ? "method" : "methods"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="activity" size={14} className="text-faint" />
              <span className="mono text-text">{insights.comparableGroups}</span> comparable
            </span>
            {insights.seededTotal > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Chip variant="info">Seeded example</Chip>
                <span className="mono text-text">{insights.seededTotal}</span>{" "}
                {insights.seededTotal === 1 ? "bundled example" : "bundled examples"}
              </span>
            ) : null}
          </div>

          {/* Comparable groups — the comparisons. Always shown. */}
          {comparable.map((g) => (
            <InsightGroupCard
              key={g.methodKey}
              group={g}
              projectSlug={insights.projectSlug}
              unitPreferences={unitPreferences}
            />
          ))}

          {/* Single-run groups — nothing to compare, so collapsed by default. */}
          {single.length > 0 ? (
            <InsightsCollapsedSection
              showLabel={`Show single results (${single.length})`}
              hideLabel={`Hide single results (${single.length})`}
            >
              <p className="text-sm text-muted">
                These calculations were run only once in this project, so there is nothing to compare them against.
                Open one to see its own numbers, or run the same calculation again with different inputs and it will
                appear as a comparison above.
              </p>
              {single.map((g) => (
                <InsightGroupCard
                  key={g.methodKey}
                  group={g}
                  projectSlug={insights.projectSlug}
                  unitPreferences={unitPreferences}
                />
              ))}
            </InsightsCollapsedSection>
          ) : null}

          {/* Bundled examples — fallback-only groups, not engine-verified runs. */}
          {bundled.length > 0 ? (
            <section className="space-y-3 border-t border-border pt-5">
              <h3 className="text-sm font-semibold">Bundled examples</h3>
              <p className="text-sm text-muted">
                These are bundled examples that ship with OmniCiv, not engine runs of your own — and they are not
                engine-verified, so they are kept apart from the comparisons above.
              </p>
              <InsightsCollapsedSection
                showLabel={`Show bundled examples (${bundled.length})`}
                hideLabel={`Hide bundled examples (${bundled.length})`}
              >
                {bundled.map((g) => (
                  <InsightGroupCard
                    key={g.methodKey}
                    group={g}
                    projectSlug={insights.projectSlug}
                    unitPreferences={unitPreferences}
                  />
                ))}
              </InsightsCollapsedSection>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** One method's card: header, plain-language verdict (comparable groups only),
 *  overlay or side-by-side figures, then the metrics matrix. */
function InsightGroupCard({
  group: g,
  projectSlug,
  unitPreferences,
}: {
  group: InsightGroup;
  projectSlug: string;
  unitPreferences: UnitPreferences | null;
}) {
  const colored = g.analyses.map((a, i) => ({ ...a, color: seriesColor(i) }));
  const comparable = colored.length >= 2;
  // The verdict compares verified runs only — a bundled fallback is never
  // compared as if it were an engine run. No verdict (null) when the numbers
  // cannot be honestly compared; the card simply shows no verdict line.
  const verified = colored.filter((c) => !c.fallback);
  const verdict = verified.length >= 2 ? groupVerdict(verified) : null;
  const overlay = comparable
    ? plotFiguresOverlay(colored.map((c) => ({ label: c.label, color: c.color, plot: c.example.plot })))
    : null;
  // When a comparable group can't be overlaid, show each analysis's own
  // figures side by side instead — still a real comparison.
  const sideBySide =
    comparable && !overlay
      ? colored
          .map((c) => ({ label: c.label, color: c.color, figures: c.example.plot ? plotFigures(c.example.plot) : [] }))
          .filter((c) => c.figures.length > 0)
      : [];

  return (
    <section className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold">{g.testType}</h3>
          <span className="chip chip-neutral mono">{g.methodKey}</span>
          {comparable ? (
            <Chip variant="assumption" icon="activity">
              {colored.length} to compare
            </Chip>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {colored.map((c) => (
            <Link
              key={c.slug}
              href={`/projects/${projectSlug}/analyses/${c.slug}` as Route}
              className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-text"
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
              <span className="min-w-0 break-words sm:max-w-[12rem] sm:truncate" title={c.label}>
                {c.label}
              </span>
              <Icon name="arrow-right" size={12} className="text-faint" />
            </Link>
          ))}
        </div>
      </header>

      {/* The verdict — one plain sentence saying what the comparison means.
          Only when the stored numbers support one; otherwise no line at all. */}
      {verdict ? (
        <p className="border-b border-border bg-info-soft/50 px-4 py-2.5 text-sm text-text sm:px-5">
          <Icon name="activity" size={14} className="mr-1.5 inline-block align-[-2px] text-info" />
          {verdict}
        </p>
      ) : null}

      {/* Overlay (shared-axis) — the direct visual comparison. */}
      {overlay ? (
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <PlotFrame title={overlay.title} caption={overlay.caption}>
            {overlay.node}
          </PlotFrame>
        </div>
      ) : null}

      {/* Side-by-side figures for comparable groups that can't overlay. */}
      {sideBySide.length > 0 ? (
        <div className="grid gap-4 border-b border-border px-4 py-4 sm:grid-cols-2 sm:px-5">
          {sideBySide.map((c) => (
            <div key={c.label} className="min-w-0 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} aria-hidden />
                <span className="min-w-0 break-words sm:truncate" title={c.label}>
                  {c.label}
                </span>
              </div>
              {/* Per-analysis figures: a figure group (2D + 3D)
                  shows one view at a time behind the shared switch,
                  like everywhere else. Overlay figures (comparison
                  charts) keep no toggle — they are not spatial views. */}
              {groupFigures(c.figures).map((fg) => (
                <FigureGroup key={fg[0].id} figures={fg} />
              ))}
            </div>
          ))}
        </div>
      ) : null}

      {/* The metrics matrix — always shown, one column per analysis. */}
      <div className="px-4 py-4 sm:px-5">
        <ResultComparison analyses={colored} unitPreferences={unitPreferences} />
      </div>
    </section>
  );
}
