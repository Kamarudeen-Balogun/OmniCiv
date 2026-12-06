import type { CalcStep } from "@/lib/compute/types";
import { useId } from "react";
import { ClauseText, MonoTableLinks } from "@/components/orchestrator/ClauseText";
import {
  calculationSources,
  calculationSourceHrefs,
  sourceNumber,
  sourcesText,
} from "@/lib/compute/citations";
import {
  CalculationReferences,
  type CalculationReferenceIndex,
} from "./CalculationReferences";
import { CopyButton } from "./CopyButton";
import { Icon } from "@/components/ui/Icon";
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
  standardCode,
  limitations,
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
  /**
   * The calculation's provenance.standard string. It resolves bare
   * "Table N" mentions in step labels/notes to the right code's
   * structured table page; without it only qualified mentions link.
   */
  standardCode?: string | null;
  /**
   * What the engine did NOT evaluate (scope limits, enhancements that
   * need inputs the module does not take). Rendered with their table
   * mentions linked, below the steps. Absent on old examples — those
   * simply show no Limitations section.
   */
  limitations?: string[];
}) {
  const id = useId();
  const index = references ?? {
    prefix: id,
    sources: calculationSources(steps),
    hrefs: calculationSourceHrefs(steps),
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
            <span className="text-sm font-medium">
              <ClauseText text={step.label} standardCode={standardCode} />
            </span>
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

          {/* The formula is the only thing that scrolls, so it gets its own
            box — and that box carries the right-edge fade, so a long
            expression reads as scrollable instead of cut off. The fade sits
            on the true scrolling element (this inner box), widened to the
            last 20% so it reads clearly on a phone. The substituted line
            sits OUTSIDE the scroll box: it is plain text, so it wraps at
            the card width and is never clipped or faded. */}
          <div className="mt-1.5 rounded-md border border-border bg-surface-2/60 px-3 py-2">
            <div
              className="overflow-x-auto [mask-image:linear-gradient(to_right,#000_80%,transparent_100%)]"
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
            </div>
            {step.substituted ? (
              <div className="mono mt-1.5 whitespace-normal break-words text-[0.82rem] text-muted">
                {/* Mono by design, just linkified — same rule as
                    ChatResultCard: ClauseText's formula tokenizer
                    mangles substituted lines, so only the table/figure
                    mentions become links. */}
                <MonoTableLinks text={step.substituted} standardCode={standardCode} />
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
            step.advisory ? (
              // Design advice (e.g. the slope design-target check): a
              // bordered callout in the info (blue) tone with a "Design
              // advice" label and an info icon — its own colour, never
              // the amber note every ordinary step carries, never the
              // green of a passed check, never a failure (red). The
              // wording is unchanged; only the treatment marks it as
              // advice (P2 visual fix, 2026-12-06).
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

      {limitations && limitations.length > 0 ? (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium text-faint">Limitations</p>
          <ul className="space-y-1.5">
            {limitations.map((lim) => (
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
    </section>
  );
}
