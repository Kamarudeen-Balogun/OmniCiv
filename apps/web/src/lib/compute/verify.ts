import type { ResultValue } from "@/lib/compute/types";

/**
 * Report verification — pure comparison of a stored result against a fresh
 * engine re-run. No server imports, so the share-page action and a Node
 * smoke test can both use it.
 *
 * The engine is deterministic, but a value round-tripped through Postgres
 * JSON can differ in the last bits, so two numbers agree within 1e-6
 * relative (1e-9 absolute floor for near-zero values) — the same order of
 * magnitude the Learn checkpoints use (±1% would hide real drift; 1e-6
 * only forgives float noise).
 */

/** One headline result, stored vs freshly re-run.
 *  `match` is null when there is no stored value to compare against — the
 *  row is shown with its fresh number, but it is NOT a difference. A row
 *  badged "Differs" against a blank Reported column is a lie; null keeps
 *  the verdict honest. `compareResultSets` always produces a boolean
 *  (both runs exist there); only `compareAgainstStoredResult` produces
 *  null, for fresh rows no report ever stored. */
export type ResultCheck = {
  key: string;
  symbol: string;
  label: string;
  unit: string;
  stored: number | null;
  fresh: number | null;
  match: boolean | null;
};

export function valuesAgree(a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b;
  const diff = Math.abs(a - b);
  if (diff <= 1e-9) return true;
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return diff / scale <= 1e-6;
}

/** Match headline results by key. A result present in only one run still
 *  shows, with the other side null and `match: false` — a re-run that drops
 *  or adds a result is a real difference, not a pass. */
export function compareResultSets(stored: ResultValue[], fresh: ResultValue[]): ResultCheck[] {
  const freshByKey = new Map(fresh.map((r) => [r.key, r]));
  const seen = new Set<string>();
  const out: ResultCheck[] = [];
  for (const s of stored) {
    seen.add(s.key);
    const f = freshByKey.get(s.key);
    out.push({
      key: s.key,
      symbol: s.symbol,
      label: s.label,
      unit: s.unit,
      stored: s.value,
      fresh: f?.value ?? null,
      match: f !== undefined && valuesAgree(s.value, f.value),
    });
  }
  for (const f of fresh) {
    if (seen.has(f.key)) continue;
    out.push({
      key: f.key,
      symbol: f.symbol,
      label: f.label,
      unit: f.unit,
      stored: null,
      fresh: f.value,
      match: false,
    });
  }
  return out;
}

/** The one result line a report actually flagged, as stored at filing time. */
export type StoredFlaggedResult = {
  key: string;
  label: string;
  unit: string;
  value: number;
};

/**
 * Compare a fresh engine re-run against the single result a report
 * flagged — the report's OWN stored value, never a re-read of the live
 * analysis (the analysis may live in another workspace, or be deleted,
 * and neither changes what the reporter saw).
 *
 * The flagged row is judged (match / mismatch, same 1e-6 tolerance);
 * every other fresh row is shown with its fresh number and `match: null`
 * — there is no reported value for it, so calling it a difference would
 * be wrong. When the report stored no result at all (filed before values
 * were captured, or filed against the whole calculation), the outcome is
 * "no-comparison": the fresh numbers are shown, nothing is judged.
 * When the fresh run no longer produces the flagged key at all, that is
 * a real mismatch — the reported number vanished.
 */
export function compareAgainstStoredResult(
  stored: StoredFlaggedResult | null,
  fresh: ResultValue[],
): { outcome: "match" | "mismatch" | "no-comparison"; checks: ResultCheck[] } {
  if (!stored) {
    return {
      outcome: "no-comparison",
      checks: fresh.map((f) => ({
        key: f.key,
        symbol: f.symbol,
        label: f.label,
        unit: f.unit,
        stored: null,
        fresh: f.value,
        match: null,
      })),
    };
  }
  const freshByKey = new Map(fresh.map((r) => [r.key, r]));
  const flagged = freshByKey.get(stored.key);
  const flaggedMatch = flagged !== undefined && valuesAgree(stored.value, flagged.value);
  const checks: ResultCheck[] = fresh.map((f) => {
    if (f.key === stored.key) {
      return {
        key: f.key,
        symbol: f.symbol,
        label: f.label,
        unit: f.unit,
        stored: stored.value,
        fresh: f.value,
        match: flaggedMatch,
      };
    }
    return {
      key: f.key,
      symbol: f.symbol,
      label: f.label,
      unit: f.unit,
      stored: null,
      fresh: f.value,
      match: null,
    };
  });
  // The flagged key vanished from the fresh run: show it as a judged row
  // with no fresh value, so the mismatch is visible, not silent.
  if (!flagged) {
    checks.unshift({
      key: stored.key,
      symbol: "",
      label: stored.label,
      unit: stored.unit,
      stored: stored.value,
      fresh: null,
      match: false,
    });
  }
  return { outcome: flaggedMatch ? "match" : "mismatch", checks };
}
