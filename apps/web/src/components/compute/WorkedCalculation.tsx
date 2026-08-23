/**
 * WorkedCalculation — the viewable, cross-checkable derivation for a result.
 *
 * Renders the engine-generated step trace (formula → substituted values →
 * intermediate result) so a user can confirm any number by hand.
 * This is a hard product requirement — see docs/GUARDRAILS.md §4 and
 * docs/UI_DESIGN.md §8.3a. The steps come from the compute engine; the UI
 * never derives or edits them.
 *
 * Scaffold stub: shape + layout only. Wire KaTeX for `expression`/`substituted`
 * and CitationChip for `citation` in implementation.
 */

export type CalcStep = {
  label: string;
  expression: string; // symbolic, LaTeX (render with KaTeX)
  substituted?: string; // formula with actual values + units
  value?: number | null;
  unit?: string | null;
  citation?: string | null; // e.g. "BS 1377-8, cl. 4.2"
  note?: string | null; // rounding / assumption
};

export function WorkedCalculation({
  resultKey,
  steps,
}: {
  resultKey: string; // e.g. "φ′"
  steps: CalcStep[];
}) {
  return (
    <section
      aria-label={`Worked calculation for ${resultKey}`}
      className="rounded-md border border-border bg-surface"
    >
      <header className="flex items-center justify-between border-b border-border px-3 py-2">
        <h3 className="text-sm font-medium">
          Worked Calculation · <span className="mono">{resultKey}</span>
        </h3>
        {/* Copy / Export actions (export appends to report appendix) */}
      </header>

      <ol className="divide-y divide-border">
        {steps.map((step, i) => (
          <li key={i} className="px-3 py-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm">
                {i + 1}. {step.label}
              </span>
              {step.citation ? (
                <span className="text-xs text-info">[{step.citation}]</span>
              ) : null}
            </div>

            {/* Math scrolls horizontally inside its own container so the page
                never scrolls sideways on mobile. */}
            <div className="mt-1 overflow-x-auto">
              <div className="mono text-sm text-muted">{step.expression}</div>
              {step.substituted ? (
                <div className="mono text-sm">{step.substituted}</div>
              ) : null}
            </div>

            {step.value != null ? (
              <div className="mono mt-1 text-sm text-accent">
                = {step.value}
                {step.unit ? ` ${step.unit}` : ""}
              </div>
            ) : null}

            {step.note ? (
              <p className="mt-1 text-xs text-warning">{step.note}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
