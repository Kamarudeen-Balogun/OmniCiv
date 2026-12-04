/**
 * Worked-example sentences in a method summary — and why a real run
 * must never wear them.
 *
 * A method's worked example carries a prose summary, and some summaries
 * end with a worked-example sentence about the EXAMPLE's numbers
 * ("Solving for the demand V_Ed = 400 kN on a 300 × 500 C30 section
 * (d = 500 mm, f_yv = 460 MPa)"). The web used to stamp that summary
 * onto EVERY real run of the method (runComputeInputs → mapEngine), so
 * a fallback narration printed the example's beam as if it were the
 * run's own (live failure 2026-12-04: a BS 8110 shear run on V_Ed 80,
 * b 250, d 450 was summarised with the 400 kN / 300 × 500 beam).
 *
 * The fix is here, at the stamping point: before a real run takes the
 * example's summary, drop every sentence whose numbers this run did
 * not produce. A sentence survives only when every number in it —
 * citations stripped, so "§3.4.5" and "Table 3.8" do not count against
 * it — is a number the engine output for THIS run (results, steps,
 * parameters, input rows, within the guard's 1% / 0.01 tolerance).
 * Sentences with no numbers (the generic method description) always
 * survive. The check is deliberately stricter than the orchestrator
 * guard's measurement test: bare 3-digit integers count here, because
 * a worked-example sentence IS a list of 3-digit run numbers. Over-
 * strictness costs a dropped generic sentence, never a wrong number.
 *
 * The fallback path (engine unreachable) is untouched: there the
 * example's own numbers describe the example, and the UI labels it as
 * one — the summary stays whole.
 *
 * Pure and dependency-free, so the smoke can call it directly.
 */

const VERSION_RE = /v\d+(?:\.\d+){1,2}/g;
const CITATION_RE =
  /§\s*\d+(?:\.\d+)*|\b(?:section|clause|table|fig\.?|figure|eq\.?|equation)\s*\(?\d+(?:\.\d+)*\)?|\bBS\s+EN\s+\d[\d.\-]*|\b(?:BS|EN|ACI|ASTM|AASHTO)\s+[A-Z]?\d[\d.\-]*/gi;
const NUMBER_RE = /-?\d[\d,]*\.?\d*/g;

function floatsIn(text: string): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(NUMBER_RE)) {
    const v = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(v)) out.push(v);
  }
  return out;
}

function matches(value: number, allowed: number[]): boolean {
  return allowed.some((a) => Math.abs(value - a) <= Math.max(Math.abs(a) * 0.01, 0.01));
}

/**
 * The example summary with every sentence removed whose numbers this
 * run did not produce. `engineTexts` are the engine's own words for
 * this run — its results, steps, parameters and input rows, as text —
 * the numbers in them are the allowed set.
 */
export function stripForeignSummarySentences(summary: string, engineTexts: string[]): string {
  const allowed = engineTexts.flatMap((t) => floatsIn(t ?? ""));
  const kept: string[] = [];
  for (const sentence of (summary ?? "").trim().split(/(?<=[.!?])\s+/)) {
    if (!sentence) continue;
    const stripped = sentence.replace(VERSION_RE, "").replace(CITATION_RE, "");
    let foreign = false;
    for (const m of stripped.matchAll(NUMBER_RE)) {
      const value = Number(m[0].replace(/,/g, ""));
      if (!Number.isFinite(value)) continue;
      // Small integers are counts/step numbers; years are dates.
      if (!m[0].includes(".") && Math.abs(value) <= 10) continue;
      if (value >= 1900 && value <= 2100 && !m[0].includes(".")) continue;
      if (!matches(value, allowed)) {
        foreign = true;
        break;
      }
    }
    if (!foreign) kept.push(sentence);
  }
  return kept.join(" ");
}
