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

/** One headline result, stored vs freshly re-run. */
export type ResultCheck = {
  key: string;
  symbol: string;
  label: string;
  unit: string;
  stored: number | null;
  fresh: number | null;
  match: boolean;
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
