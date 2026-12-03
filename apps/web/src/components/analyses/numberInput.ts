/**
 * Shared number-input rules for the new-analysis wizard (and any later form).
 *
 * THE BUG THIS FIXES: a controlled `<input type="number" value={n}
 * onChange={(e) => setN(Number(e.target.value))} />` turns a cleared field
 * into 0 — `Number("")` is 0 — so the field re-renders showing 0 and the 0
 * will not delete until a digit is typed first. The fix is to keep the
 * in-progress text as a STRING (the draft) and commit a number — or null
 * for empty — only on real input. `NumberField` (NumberField.tsx) owns the
 * draft; this module owns the pure string ⇄ number rules so they can be
 * unit-tested without React.
 *
 * NULL MEANS "EMPTY / MISSING", NEVER 0. A cleared field commits null, and
 * downstream the form treats null as missing: required fields fail
 * validation (`isPos(null)` is false, exactly as `0 > 0` was false), and the
 * engine payload omits the field or sends its explicit null (never a silent
 * 0). Where the compute-body type forces a `number`, `?? 0` is used at the
 * boundary — the validity gate guarantees such a field is filled before any
 * run, so the fallback never reaches the engine.
 */

// ---------------------------------------------------------------------------
// Draft ⇄ value
// ---------------------------------------------------------------------------

/**
 * Parse one keystroke's worth of draft text.
 * - `""` (or whitespace only) → null: the field is empty.
 * - A finite number (`"25"`, `"-4"`, `"1."`, `".5"`, `"1e3"`) → that number.
 *   Partial input still commits when it already has a numeric value
 *   (`"1."` → 1); the draft itself is kept by NumberField, so typing
 *   `"1.5"` is never clobbered into `"1"`.
 * - Anything else — partial input with no value yet (`"-"`, `"."`, `"1e"`,
 *   `"1e-"`), junk (`"abc"`, `"1,000"`, `"0x10"`, `"Infinity"`) →
 *   undefined: do NOT commit, keep the previous committed value and let the
 *   user keep typing.
 */
export function parseNumberDraft(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d*)?$/.test(trimmed)) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
}

/** Committed value → display text. `null` (empty) displays as `""`, never `"0"`. */
export function formatNumberValue(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "" : String(value);
}

// ---------------------------------------------------------------------------
// Null-guards for validation / payload building.
// Every predicate is false for null (empty), exactly as the old `0` was
// false for the `> 0` checks — an empty field never passes as a value.
// The `v is number` return type narrows the variable after a true check, so
// arithmetic after a guard typechecks without `?? 0`.
// ---------------------------------------------------------------------------

/** The field holds a committed number (it is not empty). */
export function hasValue(v: number | null): v is number {
  return v !== null;
}

/** The field holds a number > 0 (empty counts as false). */
export function isPos(v: number | null): v is number {
  return v !== null && v > 0;
}

/** The field holds a number >= 0 (empty counts as false). */
export function isNonNeg(v: number | null): v is number {
  return v !== null && v >= 0;
}

/** The field holds a number !== 0 (empty counts as false). */
export function isNonZero(v: number | null): v is number {
  return v !== null && v !== 0;
}

/** The field holds a finite number (empty counts as false). */
export function isFiniteNum(v: number | null): v is number {
  return v !== null && Number.isFinite(v);
}

/**
 * Two-sided comparisons. False when either side is empty — use these where a
 * plain `<` / `>=` would compare a possibly-empty field against another
 * field (e.g. `numLt(rcHf, rcD)` for the flange-depth check), since
 * TypeScript rejects comparisons on `number | null` and `null` must not
 * silently read as 0.
 */
export function numGt(a: number | null, b: number | null): boolean {
  return a !== null && b !== null && a > b;
}
export function numGte(a: number | null, b: number | null): boolean {
  return a !== null && b !== null && a >= b;
}
export function numLt(a: number | null, b: number | null): boolean {
  return a !== null && b !== null && a < b;
}
export function numLte(a: number | null, b: number | null): boolean {
  return a !== null && b !== null && a <= b;
}
