import type { ReactNode } from "react";
import { useId } from "react";
import {
  calculationSources,
  calculationSourceHrefs,
  sourceNumber,
  sourcesText,
} from "@/lib/compute/citations";
import { standardKeyFromProvenance } from "@/lib/orchestrator/table-links";
import type { WorkedExample } from "@/lib/compute/types";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { WorkedCalculation } from "./WorkedCalculation";
import { ParametersTable } from "./ParametersTable";
import { CopyButton } from "./CopyButton";
import { CarryForwardButton } from "./CarryForwardButton";
import { isCarryable } from "@/lib/compute/carry-forward";
import { FigureGroup } from "./FigureGroup";
import { plotFigures, groupFigures } from "./plot-figures";
import { Math as Tex } from "./Math";
import { displayQuantity, type UnitPreferences } from "@/lib/units";

/**
 * VerifiablePanel — the product's centerpiece. Presents a single compute
 * result the way OmniCiv promises: the headline numbers, the assumptions they
 * rest on, the full step-by-step derivation, the self-checks the engine ran,
 * and the provenance (module + formula + standard). Every number here is
 * cross-checkable by hand from the steps. The LLM never produces these.
 */
function fullTranscript(ex: WorkedExample): string {
  const sources = calculationSources(ex.steps, ex.provenance.standard);
  const results = ex.results
    .map((r) => `${r.symbol} = ${r.value} ${r.unit}  (${r.label})`)
    .join("\n");
  const params = (ex.parameters ?? [])
    .map((p) => {
      const v =
        p.value != null && p.value !== ""
          ? ` = ${p.value}${p.unit ? ` ${p.unit}` : ""}`
          : "";
      return `${p.name}${v}  [${p.role}]`;
    })
    .join("\n");
  const steps = ex.steps
    .map((s, i) => {
      const l = [`${i + 1}. ${s.label}`, `     ${s.expression}`];
      if (s.substituted) l.push(`     ${s.substituted}`);
      if (s.value != null)
        l.push(`     = ${s.value}${s.unit ? ` ${s.unit}` : ""}`);
      const reference = sourceNumber(sources, s.citation);
      if (reference) l.push(`     [${reference}]`);
      return l.join("\n");
    })
    .join("\n\n");
  return [
    `OmniCiv — ${ex.title}`,
    `Module ${ex.provenance.moduleKey} v${ex.provenance.moduleVersion}`,
    "",
    sourcesText(sources),
    "",
    "RESULTS",
    results,
    ...(params ? ["", "PARAMETERS", params] : []),
    "",
    "ASSUMPTIONS",
    ex.assumptions.map((a) => `• ${a}`).join("\n"),
    "",
    "WORKED CALCULATION",
    steps,
  ].join("\n");
}

/**
 * One collapsible section for the landing panel. Native <details> (no client
 * JS) so the server-rendered KaTeX inside survives folding. The summary shows
 * an explicit "Show …" ⇄ "Hide …" so every section can be compacted AND
 * re-opened — the graph and the header are the only things that never fold.
 */
function LandingSection({
  label,
  defaultOpen = false,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      className="disclosure border-b border-border"
      {...(defaultOpen ? { open: true } : {})}
    >
      <summary className="flex items-center gap-2 bg-surface-2/40 px-4 py-2.5 text-xs font-medium text-primary transition-colors hover:bg-surface-2 sm:px-5">
        <span data-chev className="inline-flex text-faint">
          <Icon name="chevron-right" size={15} />
        </span>
        <span data-when-closed>Show {label}</span>
        <span data-when-open>Hide {label}</span>
      </summary>
      {children}
    </details>
  );
}

export function VerifiablePanel({
  example: ex,
  progressiveSteps = false,
  collapsible = false,
  unitPreferences = null,
}: {
  example: WorkedExample;
  /** Landing page: graph-first, with every section (results, parameters,
   * assumptions, the worked steps and the self-checks) individually collapsible
   * behind its own Show/Hide toggle — only the header and the figure stay put.
   * The worked steps also reveal one at a time and can step back. Keeps the
   * showcase compact and lets a visitor open exactly what they want to check. */
  progressiveSteps?: boolean;
  /** Compact mode (dashboard / project overview, chiefly for phones): the
   * header and the headline result numbers stay visible — that's the answer, the
   * "little basic important information" — and everything else (assumptions,
   * parameters, figures, worked steps, self-checks) folds behind one native
   * <details> that opens the whole derivation at once and closes back. Native
   * <details> keeps its children in the DOM, so the server-rendered KaTeX steps
   * survive folding without a client component. */
  collapsible?: boolean;
  /**
   * The viewer's unit preferences (Settings). Headline results are
   * re-expressed in them (display only — see lib/units.ts); the worked
   * calculation, parameters, figures and the copy transcript keep the
   * engine's canonical units, so the derivation stays checkable by hand.
   * Null (landing, lessons, public share) shows the engine's units.
   */
  unitPreferences?: UnitPreferences | null;
}) {
  const ok = ex.status === "ok";
  const referenceId = useId();
  const references = {
    prefix: referenceId,
    sources: calculationSources(ex.steps, ex.provenance.standard),
    hrefs: calculationSourceHrefs(ex.steps, ex.provenance.standard),
  };
  // Each plot spec becomes one or more titled figures; the beam trio is "wide"
  // (full width above the derivation), the rest sit beside the worked steps.
  const figures = ex.plot ? plotFigures(ex.plot) : [];
  const wideFigures = figures.filter((f) => f.wide);
  const narrowFigures = figures.filter((f) => !f.wide);

  // ── Shared building blocks ────────────────────────────────────────────────

  const header = (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[0.95rem] font-semibold">{ex.title}</h2>
          <Chip variant={ok ? "verified" : "danger"} icon="shield">
            {ok ? "Verified" : "Anomaly"}
          </Chip>
          <span className="chip chip-neutral mono">
            {ex.provenance.moduleKey}
          </span>
        </div>
        <CopyButton text={fullTranscript(ex)} label="Copy result" />
      </header>
    </>
  );

  // Headline results — the answer. Re-expressed in the viewer's units when
  // they have a preference (display only); the worked calculation below
  // keeps the engine's units, and the note under the grid says so whenever
  // anything actually converted.
  const displayedResults = ex.results.map((r) => ({
    ...r,
    display: displayQuantity(r.value, r.unit, unitPreferences),
  }));
  const anyConverted = displayedResults.some((r) => r.display.converted);
  // An odd result count in a 2-column grid leaves the last slot empty —
  // and the gap-px + bg-border trick paints that empty slot as a grey
  // box. The last result spans the full row instead, so no empty cell
  // ever renders (single column below sm has no such slot).
  const oddResults = displayedResults.length % 2 === 1;
  const resultsGrid = (
    <>
      <div className="grid gap-px bg-border sm:grid-cols-2">
        {displayedResults.map((r, i) => (
          <div
            key={r.key}
            className={`min-w-0 bg-surface px-4 py-4 sm:px-5${oddResults && i === displayedResults.length - 1 ? " sm:col-span-2" : ""}`}
          >
            <div className="flex flex-wrap items-baseline gap-2">
              {/* Symbol → <Math> (KaTeX), the same convention as the
                  ParametersTable below: the engine emits LaTeX symbols
                  (\theta, \phi V_n, V_{Rd,max}) and <Sci> is not a LaTeX
                  renderer, so it printed the raw backslash commands. */}
              <Tex className="text-lg text-muted">{r.symbol}</Tex>
              <span className="mono break-all text-2xl font-semibold tracking-tight text-accent sm:text-3xl">
                {r.display.value}
              </span>
              <span className="mono text-base text-muted">{r.display.unit}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted">{r.label}</p>
            {/* H6 — a result another calculation can take as an input
                (q_allow, Sc, hf, Qp, A_s_req, N_t_Rd, W18, Qult/fs/qb):
                carrying it stores a snapshot in localStorage for the
                wizard to offer on the next calculation. */}
            {isCarryable(ex.provenance.moduleKey, r.key) && Number.isFinite(r.value) ? (
              <CarryForwardButton
                moduleKey={ex.provenance.moduleKey}
                outputKey={r.key}
                value={r.value}
                unit={r.unit}
                label={r.label}
              />
            ) : null}
          </div>
        ))}
      </div>
      {anyConverted ? (
        <p className="border-b border-border bg-surface-2/40 px-4 py-2 text-xs text-faint sm:px-5">
          Shown in your preferred units — the worked calculation below keeps the engine&apos;s
          units, so every number stays checkable by hand.
        </p>
      ) : null}
    </>
  );

  // Assumptions — full sentences, so a wrapping list (never nowrap pills, which
  // would blow past a phone's width and clip inside this card). Where the
  // engine has checked an assumption's impact, the plain line is replaced
  // by the impact line (holds / breaks, headroom, headline at the boundary)
  // with the boundary numbers behind a details disclosure; an assumption
  // with no computable relaxation keeps its plain line and says so in the
  // impact line itself ("stated, not checked") — never a fake number.
  const assumptionsList = (
    <ul className="space-y-1.5">
      {ex.assumptions.map((a) => {
        const impact = ex.assumptionImpacts?.find((i) => i.assumption === a);
        if (!impact) {
          return (
            <li key={a} className="flex items-start gap-2 text-xs text-warning">
              <span
                className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                aria-hidden
              />
              <span className="min-w-0 leading-relaxed">{a}</span>
            </li>
          );
        }
        return (
          <li key={a} className="flex items-start gap-2 text-xs">
            <span
              className={
                impact.verdict === "holds"
                  ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                  : impact.verdict === "breaks"
                    ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                    : "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
              }
              aria-hidden
            />
            <span className="min-w-0 leading-relaxed">
              <span className="text-foreground">{impact.impact_line}</span>
              {impact.headroom.length > 0 ? (
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-muted">
                    What would break it
                  </summary>
                  <ul className="mt-1 space-y-1">
                    {impact.headroom.map((h) => (
                      <li key={h.param} className="text-xs text-muted">
                        {h.label}: {h.boundary} {h.unit} (
                        {h.pct_change > 0 ? "+" : ""}
                        {h.pct_change.toFixed(1)}%)
                        {h.headline
                          ? ` — ${h.headline.label} ${h.headline.value} ${h.headline.unit}`
                          : ""}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </span>
          </li>
        );
      })}
      {/* Impacts whose assumption text is not in the plain list (engine-side
          mismatch) are shown too — engine data is never silently dropped. */}
      {ex.assumptionImpacts
        ?.filter((i) => !ex.assumptions.includes(i.assumption))
        .map((i) => (
          <li key={i.assumption} className="flex items-start gap-2 text-xs">
            <span
              className={
                i.verdict === "holds"
                  ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                  : i.verdict === "breaks"
                    ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                    : "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
              }
              aria-hidden
            />
            <span className="min-w-0 leading-relaxed text-foreground">{i.impact_line}</span>
          </li>
        ))}
    </ul>
  );

  const checksNode = (
    <div>
      <p className="mb-2 text-xs font-medium text-faint">Engine self-checks</p>
      <ul className="space-y-1.5">
        {ex.checks.map((c) => (
          <li key={c.name} className="flex items-start gap-2 text-xs">
            <span
              className={`mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full ${
                c.passed
                  ? "bg-accent-soft text-accent"
                  : c.level === "advisory"
                    ? "bg-info-soft text-info"
                    : "bg-danger-soft text-danger"
              }`}
            >
              {/* A below-target advisory check is advice, not a failure:
                  an info icon in the blue tone, never the amber of an
                  ordinary note and never the check of a pass (P2 visual
                  fix, 2026-12-06). A passed advisory check still reads
                  as a pass. */}
              <Icon name={!c.passed && c.level === "advisory" ? "info" : "check"} size={11} />
            </span>
            <span className="text-muted">
              {!c.passed && c.level === "advisory" ? (
                <span className="mr-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-info">
                  Design advice
                </span>
              ) : null}
              {c.detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  const hasParams = ex.parameters && ex.parameters.length > 0;

  const footer = (
    <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-surface-2/40 px-4 py-3 text-xs text-muted sm:px-5">
      <span className="inline-flex items-center gap-1.5">
        <Icon name="cpu" size={14} className="text-faint" />
        <span className="mono">
          {ex.provenance.moduleKey} v{ex.provenance.moduleVersion}
        </span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Icon name="shield" size={14} className="text-faint" />
        Inputs SHA-256 hashed · reproducible
      </span>
    </footer>
  );

  // ── Landing (progressiveSteps): graph-first, everything else collapsible ───
  if (progressiveSteps) {
    const hasFigures = wideFigures.length > 0 || narrowFigures.length > 0;
    return (
      <section className="card overflow-hidden fade-in">
        {header}

        {/* The figure stays visible — it's what makes the showcase attractive,
            and the one thing the user asked never to fold. */}
        {hasFigures ? (
          <div className="space-y-4 border-b border-border p-4 sm:p-5">
            {groupFigures(wideFigures).map((g) => (
              <FigureGroup key={g[0].id} figures={g} />
            ))}
            {groupFigures(narrowFigures).map((g) => (
              <FigureGroup key={g[0].id} figures={g} />
            ))}
          </div>
        ) : null}

        {/* Results — the answer, closed by default but collapsible. The
            header and the figure above stay visible either way. */}
        <LandingSection label="results">
          {resultsGrid}
        </LandingSection>

        {hasParams ? (
          <LandingSection label={"parameters & nomenclature"}>
            <div className="px-4 pb-4 pt-1 sm:px-5">
              <ParametersTable parameters={ex.parameters!} />
            </div>
          </LandingSection>
        ) : null}

        <LandingSection label="assumptions">
          <div className="px-4 pb-4 pt-1 sm:px-5">{assumptionsList}</div>
        </LandingSection>

        <LandingSection label={`worked calculation · ${ex.steps.length} steps`}>
          <div className="p-4 sm:p-5">
            <WorkedCalculation
              steps={ex.steps}
              standardCode={standardKeyFromProvenance(ex.provenance.standard)}
              title={ex.title}
              progressive
              references={references}
              limitations={ex.limitations}
            />
          </div>
        </LandingSection>

        <LandingSection label="engine self-checks">
          <div className="p-4 sm:p-5">{checksNode}</div>
        </LandingSection>

        {footer}
      </section>
    );
  }

  // ── plain + collapsible modes ─────────────────────────────────────────────

  // Assumptions band.
  const assumptions = (
    <div className="border-b border-border px-4 py-3 sm:px-5">
      <p className="mb-1.5 text-xs font-medium text-faint">Assumptions</p>
      {assumptionsList}
    </div>
  );

  // Parameters — declare the nomenclature before the derivation. In compact mode
  // this is its own nested collapse (open by default) so it can be tucked away.
  const parameters = hasParams ? (
    collapsible ? (
      <details className="disclosure border-b border-border" open>
        <summary className="flex items-center gap-2 px-4 py-3 text-xs font-medium text-faint sm:px-5">
          <span data-chev className="inline-flex text-faint">
            <Icon name="chevron-right" size={14} />
          </span>
          Parameters &amp; nomenclature
        </summary>
        <div className="px-4 pb-4 sm:px-5">
          <ParametersTable parameters={ex.parameters!} />
        </div>
      </details>
    ) : (
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <ParametersTable parameters={ex.parameters!} />
      </div>
    )
  ) : null;

  // Wide figures (the beam SFD/BMD trio) span the full panel width. A
  // figure group (2D + 3D behind one switch) renders as one frame.
  const wide = groupFigures(wideFigures).map((g) => (
    <div key={g[0].id} className="border-b border-border px-4 py-4 sm:px-5">
      <FigureGroup figures={g} />
    </div>
  ));

  // In compact (collapsible) mode — dashboard / project overview — the panel
  // itself sits in a narrower column, so the 3/5 worked-steps split that fits
  // on the full-width analysis page squeezes the formulas into ~400px and
  // their tails hide behind the scrollbar. Give the derivation the panel's
  // full width here (figures and self-checks stack below); on phones the
  // layout is single-column either way.
  const derivation = (
    <div className={collapsible ? "grid" : "grid lg:grid-cols-5"}>
      <div
        className={
          collapsible
            ? "min-w-0 p-4 sm:p-5"
            : "min-w-0 p-4 sm:p-5 lg:col-span-3 lg:border-r lg:border-border"
        }
      >
        <WorkedCalculation
          steps={ex.steps}
          standardCode={standardKeyFromProvenance(ex.provenance.standard)}
          title={ex.title}
          progressive={progressiveSteps}
          references={references}
          limitations={ex.limitations}
        />
      </div>

      <div
        className={
          collapsible
            ? "min-w-0 space-y-4 border-t border-border bg-surface-2/40 p-4 sm:p-5"
            : "min-w-0 space-y-4 border-t border-border bg-surface-2/40 p-4 sm:p-5 lg:col-span-2 lg:border-t-0"
        }
      >
        {groupFigures(narrowFigures).map((g) => (
          <FigureGroup key={g[0].id} figures={g} />
        ))}

        {checksNode}
      </div>
    </div>
  );

  // The full derivation body, shared by both modes. In compact mode it lives
  // inside a master <details>; otherwise it renders inline as before.
  const body = (
    <>
      {assumptions}
      {parameters}
      {wide}
      {derivation}
    </>
  );

  return (
    <section className="card overflow-hidden fade-in">
      {header}

      {/* Headline results — the answer, always visible even when collapsed */}
      {resultsGrid}

      {collapsible ? (
        <details className="disclosure">
          <summary className="flex items-center gap-2 border-t border-border bg-surface-2/40 px-4 py-2.5 text-xs font-medium text-primary transition-colors hover:bg-surface-2 sm:px-5">
            <span data-chev className="inline-flex text-faint">
              <Icon name="chevron-right" size={15} />
            </span>
            <span data-when-closed>
              Show assumptions, parameters, worked steps &amp; self-checks
            </span>
            <span data-when-open>Hide details</span>
          </summary>
          {body}
        </details>
      ) : (
        body
      )}

      {footer}
    </section>
  );
}
