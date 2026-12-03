import type { CalcStep } from "@/lib/compute/types";
import { useId } from "react";
import {
  calculationSources,
  sourceNumber,
  sourcesText,
} from "@/lib/compute/citations";
import {
  CalculationReferences,
  type CalculationReferenceIndex,
} from "./CalculationReferences";
import { CopyButton } from "./CopyButton";
import { Math } from "./Math";
import { ProgressiveSteps } from "./ProgressiveSteps";

/**
 * WorkedCalculation — the viewable, cross-checkable derivation for a result.
 *
 * Renders the engine-generated step trace (symbolic formula → substituted
 * values → intermediate result) so a user can confirm any number by hand.
 * This is a hard product requirement — see docs/GUARDRAILS.md §4 and
 * docs/UI_DESIGN.md §8.3a. The steps come from the compute engine; the UI
 * never derives or edits them.
 */

function toPlainText(
  title: string,
  steps: CalcStep[],
  sources: string[],
): string {
  const head = `Worked Calculation — ${title}\n${"─".repeat(28)}`;
  const body = steps
    .map((s, i) => {
      const lines = [`${i + 1}. ${s.label}`];
      if (s.expression) lines.push(`     ${s.expression}`);
      if (s.substituted) lines.push(`     ${s.substituted}`);
      if (s.value != null)
        lines.push(`     = ${s.value}${s.unit ? ` ${s.unit}` : ""}`);
      const reference = sourceNumber(sources, s.citation);
      if (reference) lines.push(`     [${reference}]`);
      return lines.join("\n");
    })
    .join("\n\n");
  return `${head}\n\n${sourcesText(sources)}\n\n${body}`;
}

/**
 * Split a multi-equation step expression at \quad / \qquad so each equation
 * renders on its own line. The engine joins independent equations with
 * \quad (e.g. `R = \tfrac{1}{2}(w_1 + w_2)(b-a), \quad \bar{x} = ...`) —
 * as one line that is wider than the card on a phone and the tail gets cut
 * off. Splitting is presentation only: each part is the engine's exact
 * LaTeX, unchanged. A single equation comes back untouched.
 */
function splitEquations(expression: string): string[] {
  return expression
    .split(/\\qquad|\\quad/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function WorkedCalculation({
  steps,
  title = "derivation",
  copyable = true,
  progressive = false,
  references,
}: {
  steps: CalcStep[];
  title?: string;
  copyable?: boolean;
  /**
   * Reveal steps one at a time behind a "Show next step" control instead of
   * all at once. Used on the landing page so a long derivation doesn't bury the
   * graph; the steps are still server-rendered (KaTeX stays off the client).
   */
  progressive?: boolean;
  references?: CalculationReferenceIndex;
}) {
  const id = useId();
  const index = references ?? {
    prefix: id,
    sources: calculationSources(steps),
  };
  const stepNodes = steps.map((step, i) => {
    const reference = sourceNumber(index.sources, step.citation);
    const split = splitEquations(step.expression);
    const formulaLines = split.length > 0 ? split : [step.expression];
    return (
      <li key={i} className="relative flex gap-3">
        {/* Step index rail with a connecting line */}
        <div className="flex flex-col items-center">
          <span className="mono z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border bg-surface text-[0.7rem] font-semibold text-muted">
            {i + 1}
          </span>
          {i < steps.length - 1 ? (
            <span className="mt-0.5 w-px flex-1 bg-border" aria-hidden />
          ) : null}
        </div>

        <div className="min-w-0 flex-1 pb-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="text-sm font-medium">{step.label}</span>
            {reference ? (
              <a
                href={`#${index.prefix}-ref-${reference}`}
                className="chip chip-citation hover:underline"
                aria-label={`Reference ${reference}: ${step.citation}`}
              >
                Ref. {reference}
              </a>
            ) : null}
          </div>

          {/* A step formula is often several equations joined with \quad, which
            as one line is wider than the card on a phone and its tail gets
            cut off. Each equation renders on its own line, so the step fits;
            anything still too wide scrolls inside this container (never the
            page), and the container is keyboard-focusable so the scroll is
            reachable without a mouse. The symbolic formula is typeset with
            KaTeX. The substituted line is plain text (the engine's exact
            numeric string), so unlike the formula it wraps to the card width
            instead of hiding behind the scrollbar — a long substitution such
            as step 2's determinacy sentence must read in full. */}
          <div
            className="mt-1.5 overflow-x-auto [mask-image:linear-gradient(to_right,#000_88%,transparent_100%)] rounded-md border border-border bg-surface-2/60 px-3 py-2"
            tabIndex={0}
            role="region"
            aria-label="Formula — scroll sideways if the full expression does not fit"
          >
            {formulaLines.map((line, j) => (
              <Math
                key={j}
                className="block whitespace-nowrap text-[0.85rem] text-text sm:text-[0.95rem]"
              >
                {line}
              </Math>
            ))}
            {step.substituted ? (
              <div className="mono mt-1.5 whitespace-normal break-words text-[0.82rem] text-muted">
                {step.substituted}
              </div>
            ) : null}
          </div>

          {step.value != null ? (
            <div className="mono mt-1.5 text-sm font-semibold text-accent">
              = {step.value}
              {step.unit ? ` ${step.unit}` : ""}
            </div>
          ) : null}

          {step.note ? (
            <p className="mt-1 text-xs text-warning">{step.note}</p>
          ) : null}
        </div>
      </li>
    );
  });

  return (
    <section aria-label={`Worked calculation for ${title}`}>
      <header className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-primary-soft text-primary">
            <span className="text-[0.7rem] font-bold">ƒ</span>
          </span>
          <h3 className="text-sm font-semibold">Worked Calculation</h3>
          <span className="chip chip-neutral">{steps.length} steps</span>
        </div>
        {copyable ? (
          <CopyButton
            text={toPlainText(title, steps, index.sources)}
            label="Copy steps"
          />
        ) : null}
      </header>

      {index.sources.length ? (
        <div className="mb-4 rounded-md border border-border bg-surface-2/60 px-3 py-2">
          <CalculationReferences {...index} />
        </div>
      ) : null}

      {progressive ? (
        <ProgressiveSteps initial={1}>{stepNodes}</ProgressiveSteps>
      ) : (
        <ol className="relative space-y-3">{stepNodes}</ol>
      )}
    </section>
  );
}
