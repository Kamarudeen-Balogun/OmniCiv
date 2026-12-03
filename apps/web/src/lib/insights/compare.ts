import type { WorkedExample } from "../compute/types";

/**
 * Plain-language Insights comparisons — pure functions over the STORED result
 * snapshots, nothing recomputed, nothing invented.
 *
 * A verdict is one sentence about a group's headline number. When the numbers
 * cannot be honestly compared, there is no verdict at all (null) — never a
 * guessed one. The verdict states only a percentage and the run labels, so it
 * is true whatever unit preference the viewer has (a ratio does not move when
 * the printed units do) and it never prints a value under the wrong unit.
 */

export type VerdictAnalysis = {
  /** The distinguishing label shown in the table (disambiguated in the group). */
  label: string;
  example: WorkedExample;
};

/** Runs are called "agreeing" when the highest and lowest differ by this much or less. */
const AGREE_WITHIN_PCT = 2;

const fmtPct = (p: number): string => {
  const rounded = Math.round(p * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

/**
 * The group's headline metric: the first result the engine marks as a headline
 * ("result" classification), or the first result row when a method marks none.
 * This is the same first headline the analysis page shows.
 */
function headlineKey(ex: WorkedExample): { key: string; label: string; unit: string } | null {
  const row = ex.results.find((r) => r.classification === "result") ?? ex.results[0];
  if (!row) return null;
  return { key: row.key, label: row.label, unit: row.unit };
}

/**
 * One plain-language sentence stating what a same-method comparison means,
 * from the stored values of the group's headline metric. Returns null when
 * there is nothing honest to say: fewer than two runs, a run missing the
 * headline metric, a non-finite value, different raw units across runs, or a
 * zero baseline (a percentage difference against zero means nothing).
 *
 * Only VERIFIED runs belong here — the caller passes the group's verified
 * analyses; a bundled fallback is never compared as if it were an engine run.
 */
export function groupVerdict(analyses: VerdictAnalysis[]): string | null {
  if (analyses.length < 2) return null;
  const head = headlineKey(analyses[0].example);
  if (!head) return null;
  // Every run must report the headline with a finite number in the same raw
  // unit — otherwise the numbers are not comparable and there is no verdict.
  const values: { label: string; value: number }[] = [];
  for (const a of analyses) {
    const row = a.example.results.find((r) => r.key === head.key);
    if (!row || !Number.isFinite(row.value) || row.unit !== head.unit) return null;
    values.push({ label: a.label, value: row.value });
  }
  let low = values[0];
  let high = values[0];
  for (const v of values) {
    if (v.value < low.value) low = v;
    if (v.value > high.value) high = v;
  }
  if (high.value === low.value) {
    return analyses.length === 2
      ? `Both runs give the same ${head.label}.`
      : `All ${analyses.length} runs give the same ${head.label}.`;
  }
  // A percentage difference against zero (or near-zero) means nothing — say
  // nothing rather than print an infinite or exploding percent.
  if (Math.abs(low.value) < 1e-9) return null;
  const pct = Math.round(((high.value - low.value) / Math.abs(low.value)) * 1000) / 10;
  if (pct <= AGREE_WITHIN_PCT) {
    // A spread that rounds to 0.0% is still under a tenth of a percent, so
    // "within 0.1%" is a true bound, not a rounded-down claim.
    const shown = pct === 0 ? "0.1" : fmtPct(pct);
    return analyses.length === 2
      ? `Both runs agree on ${head.label} — within ${shown}% of each other.`
      : `All ${analyses.length} runs agree on ${head.label} — within ${shown}% of each other.`;
  }
  return `${high.label} is ${fmtPct(pct)}% higher than ${low.label} on ${head.label}.`;
}

/**
 * Split a project's method groups into the three sections the Insights page
 * shows: groups with something to compare (≥2 verified runs) open at the top;
 * groups with a single verified run collapsed behind a toggle; groups with no
 * verified run at all (bundled fallback examples only) in their own section at
 * the bottom. Counts stay honest — every group lands in exactly one section.
 */
export function splitInsightGroups<G extends { analyses: { fallback: boolean }[] }>(groups: G[]): {
  comparable: G[];
  single: G[];
  bundled: G[];
} {
  const comparable: G[] = [];
  const single: G[] = [];
  const bundled: G[] = [];
  for (const g of groups) {
    const verified = g.analyses.filter((a) => !a.fallback).length;
    if (verified >= 2) comparable.push(g);
    else if (verified === 1) single.push(g);
    else bundled.push(g);
  }
  return { comparable, single, bundled };
}
