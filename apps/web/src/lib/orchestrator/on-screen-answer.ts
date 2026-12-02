import type { WorkedExample } from "@/lib/compute/types";
import { latexToText } from "@/lib/compute/sci-format";

/**
 * On-screen fallback for chat follow-ups (re-run failure 2, 2026-12-02).
 *
 * When the saved-analysis lookup fails ("Analysis not found.") the chat
 * must still answer from the result already on screen — the engine's own
 * numbers are right there in the thread, with their worked steps. This
 * builds a plain-language answer purely from that stored result: the
 * worked step that produced the named result, with its formula,
 * substituted values and citation. Nothing is computed here, nothing is
 * invented, and no number appears that the engine did not produce — the
 * same trust rule as the orchestrator's template fallback, just local.
 *
 * Returns null when the question names no result in this example, so the
 * caller can say so honestly instead of answering the wrong question.
 */

function squash(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** The headline result this question is about, if it names one. */
function namedResult(question: string, example: WorkedExample) {
  const q = squash(question);
  if (!q) return null;
  let best: WorkedExample["results"][number] | null = null;
  let bestAt = Infinity;
  for (const r of example.results) {
    for (const name of [r.symbol, r.label, r.key]) {
      const needle = squash(name);
      if (needle.length < 2) continue;
      const at = q.indexOf(needle);
      if (at >= 0 && at < bestAt) {
        bestAt = at;
        best = r;
      }
    }
  }
  return best;
}

/** The worked step that produced this result's value, if one is recorded. */
function stepFor(result: WorkedExample["results"][number], example: WorkedExample) {
  const byValue = example.steps.find(
    (s) => s.value != null && Math.abs(s.value - result.value) <= Math.max(0.01, Math.abs(result.value) * 0.01),
  );
  if (byValue) return byValue;
  const label = squash(result.label);
  return example.steps.find((s) => label && squash(s.label).includes(label)) ?? null;
}

function fmt(n: number): string {
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: 4 });
}

export function answerFromOnScreenResult(question: string, example: WorkedExample): string | null {
  const result = namedResult(question, example);
  if (!result) return null;
  const unit = result.unit ? ` ${result.unit}` : "";
  const step = stepFor(result, example);
  const head = `${result.label} is ${fmt(result.value)}${unit} in this calculation.`;
  if (!step) return `${head} The worked calculation above shows the result.`;
  // Follow-up answers render as plain paragraphs (no KaTeX), so the
  // formula is flattened to plain text first.
  const formula = latexToText(step.substituted ?? step.expression);
  const citation = step.citation ? ` (${step.citation})` : "";
  return (
    `${head} It comes from ${step.label.toLowerCase()}: ${formula} = ${fmt(step.value ?? result.value)}${step.unit ? ` ${step.unit}` : ""}${citation}. ` +
    `That is the engine's own worked step for this result, shown above — the saved-analysis lookup failed, so this answer is from the result already on screen, not from a re-run.`
  );
}
