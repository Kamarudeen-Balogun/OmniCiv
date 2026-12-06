import Link from "next/link";
import type { Route } from "next";
import type { CalcStep, WorkedExample } from "@/lib/compute/types";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { FigureGroup } from "@/components/compute/FigureGroup";
import { groupFigures, plotFigures } from "@/components/compute/plot-figures";
import { Math as Tex } from "@/components/compute/Math";
import { displayQuantity, type UnitPreferences } from "@/lib/units";
import { ClauseText, MonoTableLinks } from "@/components/orchestrator/ClauseText";

/**
 * ChatResultCard — a calculation result rendered the way the owner's mock
 * asks for it (2026-12-04): headline numbers as stat tiles, the derivation
 * as numbered step cards with properly typeset formulas, and one readable
 * line under each step. A proper chatbot result, not a form.
 *
 * Presentation only: every number, step, assumption and check comes from
 * the engine's WorkedExample, unchanged — the same data VerifiablePanel
 * renders on the analysis pages, restyled to the mock. The assumptions
 * (with their impact lines), the figures and the engine self-checks are
 * kept — the mock is a simplified illustration, and dropping them would
 * regress verified features (impact lines, diagrams). The parameters
 * table is not repeated here: the confirmed inputs already show in the
 * turn above the result, and the mock has no parameters section.
 *
 * Formulas render through KaTeX (Math as Tex) from the engine's LaTeX —
 * never hand-rolled fraction spans, and never invented symbols. Clause
 * references (§3.4.5) render through ClauseText so the section sign is a
 * clean serif §, not the smudge the UI font makes of it at phone sizes.
 *
 * The step that produces the first headline result gets the mock's blue
 * border and blue number circle — that step is the one the headline
 * number comes from, so the highlight means something. When no step
 * matches (a result with no derivation step), no step is highlighted.
 */

/**
 * Split a multi-equation step expression at \quad / \qquad so each equation
 * renders on its own line — same rule as WorkedCalculation (the engine
 * joins independent equations with \quad, and as one line the tail gets cut
 * off on a phone). Presentation only: each part is the engine's exact
 * LaTeX, unchanged.
 */
function splitEquations(expression: string): string[] {
  return expression
    .split(/\\qquad|\\quad/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function ChatResultCard({
  example: ex,
  unitPreferences = null,
}: {
  example: WorkedExample;
  /** The viewer's unit preferences (Settings). Headline results are
   *  re-expressed in them (display only); the worked steps keep the
   *  engine's units, so the derivation stays checkable by hand. */
  unitPreferences?: UnitPreferences | null;
}) {
  const ok = ex.status === "ok";
  // Code context for bare "Table N" mentions in step text — the
  // calculation's own standard, so a bare mention links to the right
  // code's table page (never a wrong link).
  const standardCode = ex.provenance.standard ?? null;
  // Headline results only (classification "result") — intermediates stay in
  // the steps, where they are derived. Fall back to all results if a method
  // marks none as headline, so a result never renders with empty tiles.
  const headline = ex.results.filter((r) => r.classification === "result");
  const shownResults = headline.length > 0 ? headline : ex.results;
  const displayedResults = shownResults.map((r) => ({
    ...r,
    display: displayQuantity(r.value, r.unit, unitPreferences),
  }));
  const anyConverted = displayedResults.some((r) => r.display.converted);
  const figures = ex.plot ? plotFigures(ex.plot) : [];

  // The step that produces the first headline number (same value and unit
  // — the engine rounds both to 3dp, so an epsilon match is exact in
  // practice). Its card gets the mock's blue border and blue number.
  const first = shownResults[0] ?? null;
  const headlineStep = first
    ? ex.steps.findIndex(
        (s) =>
          s.value != null &&
          Math.abs(s.value - first.value) <=
            Math.max(1e-6, Math.abs(first.value) * 1e-6) &&
          (s.unit ?? "") === first.unit,
      )
    : -1;

  const stepCards = ex.steps.map((step: CalcStep, i: number) => {
    const split = splitEquations(step.expression);
    const formulaLines = split.length > 0 ? split : [step.expression];
    const highlighted = i === headlineStep;
    return (
      <li
        key={i}
        className={`rounded-2xl border p-3 sm:p-4 ${
          highlighted ? "border-primary bg-surface-2/40" : "border-border bg-surface-2/40"
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-xs font-semibold ${
              highlighted ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted"
            }`}
            aria-hidden
          >
            {i + 1}
          </span>
          <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">
            <ClauseText text={step.label} standardCode={standardCode} />
          </h3>
        </div>

        {/* The formula is the only thing that scrolls, so it gets its own
            box with the right-edge fade (same treatment as
            WorkedCalculation): a long expression reads as scrollable
            instead of cut off at the card edge. */}
        <div
          className="mt-2 overflow-x-auto [mask-image:linear-gradient(to_right,#000_80%,transparent_100%)]"
          tabIndex={0}
          role="region"
          aria-label="Formula — scroll sideways if the full expression does not fit"
        >
          {formulaLines.map((line, j) => (
            <Tex key={j} className="block whitespace-nowrap text-base text-text">
              {line}
            </Tex>
          ))}
        </div>

        {step.substituted ? (
          <p className="mono mt-1.5 whitespace-normal break-words text-[0.82rem] text-muted">
            {/* Mono by design, just linkified: ClauseText's formula
                tokenizer mangles substituted lines ("0.5v_c" → "0.5v_"
                + a "c = 0.3271" equation), so only the table/figure
                mentions become links and every other character stays
                exactly as the engine wrote it. */}
            <MonoTableLinks text={step.substituted} standardCode={standardCode} />
          </p>
        ) : null}

        {step.value != null ? (
          <p className="mono mt-1.5 text-sm font-semibold text-accent">
            = {step.value}
            {step.unit ? ` ${step.unit}` : ""}
          </p>
        ) : null}

        {step.note ? (
          step.advisory ? (
            // Design advice (e.g. the slope design-target check): the
            // same blue info callout as the worked calculation — its own
            // colour, never the amber note every ordinary step carries
            // (P2 visual fix, 2026-12-06).
            <div className="mt-2 rounded-md border border-info/40 bg-info-soft px-3 py-2">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-info">
                <Icon name="info" size={12} />
                Design advice
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-text">
                <ClauseText text={step.note} standardCode={standardCode} />
              </p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-warning">
              <ClauseText text={step.note} standardCode={standardCode} />
            </p>
          )
        ) : null}

        {step.citation ? (
          <p className="mt-1.5 text-xs text-faint">
            {step.citationHref ? (
              // The citation names a catalogued standard, resolved
              // server-side at solve time — it links to its Knowledge
              // page. Plain text inside the link (not ClauseText):
              // ClauseText could render a table-mention link inside
              // the citation, and a link inside a link is invalid.
              <Link
                href={step.citationHref as Route}
                className="font-medium text-primary underline"
              >
                {step.citation}
              </Link>
            ) : (
              <ClauseText text={step.citation} standardCode={standardCode} />
            )}
          </p>
        ) : null}
      </li>
    );
  });

  // Assumptions — same content as VerifiablePanel (impact lines with
  // headroom replace the plain line wherever the engine checked the
  // impact), restyled to the mock's cards. An assumption with no
  // computable relaxation keeps its plain line and says so in the
  // impact line itself ("stated, not checked") — never a fake number.
  const assumptionsList = (
    <ul className="space-y-1.5">
      {ex.assumptions.map((a) => {
        const impact = ex.assumptionImpacts?.find((imp) => imp.assumption === a);
        if (!impact) {
          return (
            <li key={a} className="flex items-start gap-2 text-xs text-warning">
              <span
                className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                aria-hidden
              />
              <span className="min-w-0 leading-relaxed">
                <ClauseText text={a} standardCode={standardCode} />
              </span>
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
              <span className="text-foreground">
                <ClauseText text={impact.impact_line} standardCode={standardCode} />
              </span>
              {impact.headroom.length > 0 ? (
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-muted">
                    What would break it
                  </summary>
                  <ul className="mt-1 space-y-1">
                    {impact.headroom.map((h) => (
                      <li key={h.param} className="text-xs text-muted">
                        <ClauseText text={h.label} standardCode={standardCode} />: {h.boundary} {h.unit} (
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
      {ex.assumptionImpacts
        ?.filter((imp) => !ex.assumptions.includes(imp.assumption))
        .map((imp) => (
          <li key={imp.assumption} className="flex items-start gap-2 text-xs">
            <span
              className={
                imp.verdict === "holds"
                  ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                  : imp.verdict === "breaks"
                    ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                    : "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
              }
              aria-hidden
            />
            <span className="min-w-0 leading-relaxed text-foreground">
              <ClauseText text={imp.impact_line} standardCode={standardCode} />
            </span>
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
                c.passed ? "bg-accent-soft text-accent" : c.level === "advisory" ? "bg-info-soft text-info" : "bg-danger-soft text-danger"
              }`}
            >
              {/* A below-target advisory check is advice, not a failure:
                  an info icon in the blue tone (P2 visual fix,
                  2026-12-06). A passed advisory check still reads as a
                  pass. */}
              <Icon name={!c.passed && c.level === "advisory" ? "info" : "check"} size={11} />
            </span>
            <span className="text-muted">
              {!c.passed && c.level === "advisory" ? (
                <span className="mr-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-info">
                  Design advice
                </span>
              ) : null}
              <ClauseText text={c.detail} standardCode={standardCode} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section className="card overflow-hidden fade-in" aria-label={`Result: ${ex.title}`}>
      {/* Header — title, verdict, module. No copy button: the mock has
          none, and the full panel (with copy) still lives on the
          analysis pages. */}
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-5">
        <h2 className="min-w-0 flex-1 text-[0.95rem] font-semibold">{ex.title}</h2>
        <Chip variant={ok ? "verified" : "danger"} icon="shield">
          {ok ? "Verified" : "Anomaly"}
        </Chip>
        <span className="chip chip-neutral mono">{ex.provenance.moduleKey}</span>
      </header>

      {/* Stat tiles — the headline numbers, two across like the mock.
          The first tile's value is the accent blue; the rest are plain
          text. The symbol renders through KaTeX, the value is the
          engine's number re-expressed in the viewer's units when they
          have a preference (display only). */}
      <div className="grid grid-cols-2 gap-2 border-b border-border px-4 py-3 sm:px-5">
        {displayedResults.map((r, i) => (
          <div
            key={r.key}
            className="min-w-0 rounded-2xl border border-border bg-surface-2/40 px-3 py-2.5"
          >
            <p className="truncate text-xs text-muted">{r.label}</p>
            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
              <Tex className="text-base text-muted">{r.symbol}</Tex>
              <span
                className={`mono text-2xl font-bold leading-tight ${
                  i === 0 ? "text-accent" : "text-text"
                }`}
              >
                {r.display.value}
              </span>
              <span className="mono text-sm text-muted">{r.display.unit}</span>
            </p>
          </div>
        ))}
      </div>
      {anyConverted ? (
        <p className="border-b border-border bg-surface-2/40 px-4 py-2 text-xs text-faint sm:px-5">
          Shown in your preferred units — the worked steps below keep the engine&apos;s units,
          so every number stays checkable by hand.
        </p>
      ) : null}

      {/* Numbered step cards — the derivation, in the mock's layout. */}
      <div className="px-4 py-3 sm:px-5">
        <ol className="space-y-2.5">{stepCards}</ol>
      </div>

      {/* Figures (diagrams) stay — the mock is a simplified illustration
          and dropping them would hide the visual check. They sit after
          the steps so the derivation reads first, like the mock. */}
      {figures.length > 0 ? (
        <div className="space-y-4 border-t border-border px-4 py-4 sm:px-5">
          {groupFigures(figures).map((g) => (
            <FigureGroup key={g[0].id} figures={g} />
          ))}
        </div>
      ) : null}

      {/* Assumptions (with impact lines) and engine self-checks. */}
      <div className="space-y-4 border-t border-border px-4 py-3 sm:px-5">
        <div>
          <p className="mb-1.5 text-xs font-medium text-faint">Assumptions</p>
          {assumptionsList}
        </div>
        {ex.checks.length > 0 ? checksNode : null}
        {ex.limitations && ex.limitations.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-faint">Limitations</p>
            <ul className="space-y-1.5">
              {ex.limitations.map((lim) => (
                <li key={lim} className="flex items-start gap-2 text-xs text-muted">
                  <span
                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                    aria-hidden
                  />
                  <span className="min-w-0 leading-relaxed">
                    <ClauseText text={lim} standardCode={standardCode} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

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
    </section>
  );
}
