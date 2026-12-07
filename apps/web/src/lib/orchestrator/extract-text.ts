/**
 * Deterministic text extraction for the chat picker (D2 — the chat did
 * not carry the question's numbers into the form).
 *
 * The live defect, 2026-12-06 section 2: a student asked the flexure
 * exam case in plain words and the form pre-filled only f_cu/f_y (the
 * code defaults); an 8 m beam question pre-filled NOTHING (L blank,
 * w 0, P 0, x blank). Two different mechanisms:
 *
 *  1. The low-confidence choice never asks the orchestrator to extract
 *     at all (pick.ts returns lowConfidenceChoice with known: {}), so
 *     the form opens from an empty known + code defaults.
 *  2. The direct pick DID extract via the orchestrator's model, but
 *     the small free model returned an empty `known` for the prose
 *     beam question ("10 kN/m", "40 kN point load at 4 m").
 *
 * This module is the deterministic safety net under the model's
 * extraction: it reads the numbers straight from the question text
 * against the chosen spec's parameters, and fills only what `known`
 * lacks. It runs at both places a picker form opens (the direct pick
 * in applyPick, the choice pick in chooseChoice) — one mechanism, both
 * paths. The photo path is untouched (vision extraction already works).
 *
 * Rules, in order — each rule only touches parameters still unfilled
 * and numbers not already claimed, so a number is never assigned twice
 * and a stated value never overrides the model's extraction:
 *
 *  A. Explicit assignment: `SYMBOL = NUMBER [UNIT]` — "b = 250 mm",
 *     "M_Ed = 180 kN m", "f_cu = 25 MPa". The symbol is the param
 *     name, an alias, or a label token ("w" from "Uniform load w").
 *     A symbol claimed by two parameters of the spec is dropped as
 *     ambiguous ("load" belongs to both the uniform and the point
 *     load). A value stated twice differently is dropped too.
 *  A2. Symbol adjacent to the value, without the `=`: "dead load
 *     5 kN/m", "span 6 m". Same symbol map as A, but the unit is
 *     required — without the `=` the symbol alone pins less firmly.
 *     A symbol that is an ordinary English word ("a") never matches
 *     here — "a 6 m beam" is the article, not the load position
 *     (live defect, 2026-12-06: the 6 m span landed in `a`).
 *  B. Unit-unique: a number carrying a unit that belongs to exactly
 *     one still-unfilled parameter, and that parameter has exactly
 *     one such number in the text — "10 kN/m" is the only kN/m number,
 *     so it is the uniform load.
 *  C. "at N UNIT": "a 40 kN point load at 4 m" — the number after "at"
 *     belongs to the parameter whose label names a position
 *     ("Point load at x").
 *  D. Keyword proximity: a remaining number next to one of a
 *     parameter's label words — "An 8 m simply supported beam" puts
 *     8 m next to "beam", the span's word. A word claimed by two
 *     parameters ("load") is dropped first, the same as rule A's
 *     symbols — it cannot tell one parameter from another. A keyword
 *     that is an ordinary English word ("a") is dropped too, for the
 *     same article reason as A2.
 *
 * Before any rule runs, the numbers the caller's `known` already spent
 * are claimed: an occurrence whose value converts to a known value in
 * that parameter's unit is spent, so rules B–D never re-assign one
 * stated number to two parameters (live defect, 2026-12-06: the model
 * read "30 MPa" as the mix strength and rule B then gave the same 30
 * to the standard deviation). Explicit `=` assignments (rule A) are
 * not blocked by this — a deliberate "s = 30 MPa" still counts.
 *
 * Units convert within a dimension (mm ↔ m, kN·m ↔ N·m, MPa ↔ N/mm²)
 * and reject across dimensions — "M_Ed = 180 kN" (a force where a
 * moment belongs) is never assigned. A bare number with no unit is
 * only taken from an explicit `=` assignment, where the symbol pins
 * the parameter. A stated 0 is never assigned (0 means "none"), but
 * it settles the parameter — a stated "w = 0 kN/m" stops the uniform
 * load competing for another number. When nothing is unambiguous,
 * nothing is assigned — a blank the student fills beats a wrong
 * prefill.
 *
 * Pure — no server-only import, so the smoke runs under plain tsx.
 */
import type { PhotoMethodSpec } from "@/lib/solve-from-photo/methods";

/** A number the text states, with the unit written next to it. */
type StatedNumber = {
  value: number;
  /** Normalised unit ("" when the text gives no unit). */
  unit: string;
  /** Character range in the (normalised) text, for claiming. */
  start: number;
  end: number;
};

/** Unit vocabulary as written in questions, longest first so "kN/m²"
 *  wins over "kN/m" over "kN" over "m" at the same position. */
const UNIT_WORDS = [
  "kN·m/m",
  "kN/m³",
  "kN/m²",
  "kN/m",
  "kN·m",
  "N/mm²",
  "N·m",
  "mm²",
  "mm³",
  "mm⁴",
  "mm⁶",
  "m³/s",
  "m²/s",
  "mg/L",
  "kNm",
  "kN",
  "MPa",
  "kPa",
  "GPa",
  "N/m",
  "mm",
  "cm",
  "m²",
  "m³",
  "Nm",
  "m",
  "N",
  "Pa",
  "°",
  "%",
  "1/day",
  "m/m",
  "l/s",
];

const UNIT_PATTERN = UNIT_WORDS.map(escapeRegExp).join("|");

/** Numbers as written: "180", "10.5", "1,200". */
const NUMBER_PATTERN = String.raw`(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;

/** Words that carry no meaning as a parameter symbol or keyword. */
const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "at",
  "per",
  "and",
  "or",
  "in",
  "for",
  "to",
  "is",
  "by",
  "with",
  "on",
  "as",
  "from",
  "it",
  "its",
]);

/** Extra keywords for the span parameter: a span is the beam's length,
 *  so the words around it name the beam, not the word "span" itself
 *  ("An 8 m simply supported beam"). */
const SPAN_KEYWORDS = ["span", "beam", "long", "length", "clear"];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** One unit string, reduced to a comparable form: "kN m" and "kN·m"
 *  are the same unit, "N/mm²" and "N/mm2" are the same unit. */
export function normalizeUnit(unit: string): string {
  return unit
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/·/g, "")
    .replace(/²/g, "2")
    .replace(/³/g, "3")
    .replace(/⁴/g, "4")
    .replace(/⁶/g, "6")
    .replace(/µ/g, "u");
}

/** Unit → (dimension, factor to the dimension's base unit). Units
 *  outside the table match only themselves. */
const UNIT_TABLE: Record<string, { dim: string; toBase: number }> = {
  mm: { dim: "length", toBase: 0.001 },
  cm: { dim: "length", toBase: 0.01 },
  m: { dim: "length", toBase: 1 },
  n: { dim: "force", toBase: 1 },
  kn: { dim: "force", toBase: 1000 },
  nm: { dim: "moment", toBase: 1 },
  knm: { dim: "moment", toBase: 1000 },
  pa: { dim: "stress", toBase: 1 },
  kpa: { dim: "stress", toBase: 1000 },
  mpa: { dim: "stress", toBase: 1e6 },
  gpa: { dim: "stress", toBase: 1e9 },
  "n/mm2": { dim: "stress", toBase: 1e6 },
  "kn/m2": { dim: "stress", toBase: 1000 },
  "n/m": { dim: "distload", toBase: 1 },
  "kn/m": { dim: "distload", toBase: 1000 },
  mm2: { dim: "area", toBase: 1e-6 },
  cm2: { dim: "area", toBase: 1e-4 },
  m2: { dim: "area", toBase: 1 },
  mm3: { dim: "volume", toBase: 1e-9 },
  m3: { dim: "volume", toBase: 1 },
  "n/m3": { dim: "unitweight", toBase: 1 },
  "kn/m3": { dim: "unitweight", toBase: 1000 },
  "nm/m": { dim: "force", toBase: 1 },
  "knm/m": { dim: "force", toBase: 1000 },
  "m3/s": { dim: "flow", toBase: 1 },
  "l/s": { dim: "flow", toBase: 0.001 },
  "m2/s": { dim: "flow", toBase: 1 },
  "°": { dim: "angle", toBase: 1 },
  deg: { dim: "angle", toBase: 1 },
  "1/day": { dim: "rate", toBase: 1 },
  "mg/l": { dim: "concentration", toBase: 1 },
  "m/m": { dim: "ratio", toBase: 1 },
  "%": { dim: "ratio", toBase: 1 },
  mm4: { dim: "secondmoment", toBase: 1e-12 },
  mm6: { dim: "sixthmoment", toBase: 1e-18 },
};

/** Convert a value from one unit to another within a dimension, or
 *  null when the units do not convert (a force where a moment belongs
 *  is a mismatch, never a value). */
export function convertValue(value: number, fromUnit: string, toUnit: string): number | null {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (from === to) return value;
  const a = UNIT_TABLE[from];
  const b = UNIT_TABLE[to];
  if (!a || !b || a.dim !== b.dim) return null;
  return (value * a.toBase) / b.toBase;
}

function parseNumber(raw: string): number | null {
  const v = Number(raw.replace(/,/g, ""));
  return Number.isFinite(v) ? v : null;
}

/** The question text with spaced compound units joined, so "180 kN m"
 *  reads as one unit. "kN m" inside a longer word is untouched. */
function normaliseText(problem: string): string {
  return problem.replace(/\bkN\s+m\b/gi, "kN·m").replace(/\bN\s+m\b/g, "N·m");
}

/** Label tokens of a parameter, stopwords removed — "Uniform load w"
 *  gives uniform/load/w; "Point load at x" gives point/load/x ("at"
 *  is a stopword here; rule C checks it separately). */
function labelTokens(label: string): string[] {
  return label
    .split(/[^A-Za-z0-9_′']+/)
    .map((t) => t.toLowerCase())
    .filter((t) => t.length > 0 && !STOPWORDS.has(t));
}

/** The names a parameter may be written as: its name, its aliases,
 *  its label tokens, and spaced variants of camelCase/snake_case names
 *  ("pointLoad" → "point load", "dead_load" → "dead load"). */
function symbolsFor(param: { name: string; label: string; aliases?: string[] }): string[] {
  const out = new Set<string>();
  out.add(param.name);
  for (const a of param.aliases ?? []) out.add(a);
  for (const t of labelTokens(param.label)) out.add(t);
  out.add(param.name.replace(/_/g, " "));
  out.add(param.name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase());
  return [...out].filter((s) => s.length > 0);
}

/** Keywords that identify a parameter in nearby words: label tokens,
 *  name variants, aliases — plus the span's own words (see
 *  SPAN_KEYWORDS). */
function keywordsFor(param: { name: string; label: string; aliases?: string[] }): string[] {
  const out = new Set<string>([...labelTokens(param.label), ...symbolsFor(param)]);
  if (param.name === "span") for (const k of SPAN_KEYWORDS) out.add(k);
  return [...out];
}

type WorkParam = {
  name: string;
  unit: string;
  symbols: string[];
  keywords: string[];
  labelHasAt: boolean;
};

function workParams(
  spec: PhotoMethodSpec,
  known: Record<string, number | string>,
): WorkParam[] {
  const out: WorkParam[] = [];
  for (const p of spec.params) {
    if (p.kind !== "number") continue;
    if (p.name in known) continue;
    if (!p.unit) continue;
    out.push({
      name: p.name,
      unit: p.unit,
      symbols: symbolsFor(p),
      keywords: keywordsFor(p),
      labelHasAt: labelTokens(p.label).includes("at") || /\bat\b/i.test(p.label),
    });
  }
  // A keyword claimed by two parameters ("load" belongs to the uniform
  // load, the point load, the position and both component loads) cannot
  // tell one parameter from another, so rule D must not match on it —
  // drop shared keywords from every parameter that claims them.
  const owners = new Map<string, Set<string>>();
  for (const p of out) {
    for (const kw of new Set(p.keywords.map((k) => k.toLowerCase()))) {
      if (!owners.has(kw)) owners.set(kw, new Set());
      owners.get(kw)!.add(p.name);
    }
  }
  for (const p of out) {
    p.keywords = p.keywords.filter((k) => (owners.get(k.toLowerCase())?.size ?? 0) === 1);
  }
  // A keyword that is an ordinary English word cannot pin a value —
  // "a" is the article in "a 6 m beam", not the load position named
  // "a", so rule D must not match on it (live defect, 2026-12-06).
  for (const p of out) {
    p.keywords = p.keywords.filter((k) => !STOPWORDS.has(k.toLowerCase()));
  }
  return out;
}

/** All `NUMBER [UNIT]` occurrences in the text, in order. A number
 *  with no unit after it is listed with unit "" — rules B–D need a
 *  unit, so those occurrences only ever match nothing. */
function scanOccurrences(text: string): StatedNumber[] {
  const out: StatedNumber[] = [];
  const re = new RegExp(`(${NUMBER_PATTERN})\\s*(${UNIT_PATTERN})?(?![A-Za-z])`, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const value = parseNumber(m[1]);
    if (value === null) continue;
    out.push({
      value,
      unit: m[2] ? normalizeUnit(m[2]) : "",
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  return out;
}

function overlaps(a: StatedNumber, ranges: { start: number; end: number }[]): boolean {
  return ranges.some((r) => a.start < r.end && a.end > r.start);
}

/**
 * Numbers the question states for this spec's parameters, from the
 * text alone — never a guess, never an override of `known`. A stated
 * 0 is never returned (0 means "none"). Returns {} when nothing is
 * unambiguous.
 */
export function extractStatedValues(
  spec: PhotoMethodSpec,
  problem: string,
  known: Record<string, number | string> = {},
): Record<string, number> {
  const text = normaliseText(problem);
  const params = workParams(spec, known);
  if (params.length === 0 || !text.trim()) return {};
  const assigned = new Map<string, number>();
  /** Parameters the question has settled as "none" (a stated 0) — no
   *  value to assign, but decided, so they no longer compete for a
   *  number in the later rules ("w = 0 kN/m" means there is no
   *  uniform load; it must not stop the span being read from "8 m"). */
  const settled = new Set<string>();
  const claimed: { start: number; end: number }[] = [];
  // Numbers the caller's `known` already spent: an occurrence whose
  // value converts to a known value in that parameter's unit is the
  // number the model read for that parameter, so rules B–D must not
  // hand the same occurrence to another parameter ("30 MPa" is the
  // strength the model read — it is not also the standard deviation;
  // live defect, 2026-12-06). A bare number with no unit cannot be
  // matched to a value, and a known 0 spends nothing (0 means "none").
  for (const p of spec.params) {
    if (p.kind !== "number" || !p.unit) continue;
    const kv = known[p.name];
    if (typeof kv !== "number" || !Number.isFinite(kv) || kv === 0) continue;
    for (const occ of scanOccurrences(text)) {
      if (!occ.unit || occ.value === 0) continue;
      const converted = convertValue(occ.value, occ.unit, p.unit);
      if (converted === null) continue;
      if (Math.abs(converted - kv) <= 1e-9 * Math.max(1, Math.abs(converted), Math.abs(kv))) {
        claimed.push({ start: occ.start, end: occ.end });
      }
    }
  }
  const unfilled = () => params.filter((p) => !assigned.has(p.name) && !settled.has(p.name));

  // ── Rule A: explicit assignment `SYMBOL = NUMBER [UNIT]` ──────────────
  // A symbol claimed by two parameters of this spec is ambiguous and
  // dropped ("load" belongs to both the uniform and the point load).
  const symbolOwners = new Map<string, WorkParam[]>();
  for (const p of params) {
    for (const s of p.symbols) {
      const key = s.toLowerCase();
      const owners = symbolOwners.get(key) ?? [];
      if (!owners.includes(p)) owners.push(p);
      symbolOwners.set(key, owners);
    }
  }
  const symbols = [...symbolOwners.entries()]
    .filter(([, owners]) => owners.length === 1)
    .map(([s, owners]) => ({ symbol: s, param: owners[0] }))
    .sort((a, b) => b.symbol.length - a.symbol.length);
  for (const { symbol, param } of symbols) {
    if (assigned.has(param.name)) continue;
    const re = new RegExp(
      `(?<![A-Za-z0-9_])${escapeRegExp(symbol)}\\s*=\\s*(${NUMBER_PATTERN})(?:\\s*(${UNIT_PATTERN}))?(?![A-Za-z])`,
      "gi",
    );
    const values = new Set<number>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const raw = parseNumber(m[1]);
      if (raw === null) continue;
      // A stated 0 is "none", not a value — it settles the parameter
      // (so it stops competing) without assigning anything.
      if (raw === 0) {
        settled.add(param.name);
        continue;
      }
      const converted = m[2] ? convertValue(raw, m[2], param.unit) : raw;
      if (converted === null || converted === 0 || !Number.isFinite(converted)) continue;
      values.add(converted);
      claimed.push({ start: m.index, end: m.index + m[0].length });
    }
    // One distinct value, however often repeated, is a statement. Two
    // different values for the same symbol is a contradiction — blank.
    if (values.size === 1) assigned.set(param.name, [...values][0]);
  }

  // ── Rule A2: symbol adjacent to the value, `SYMBOL NUMBER UNIT` ──────────
  // The same symbol map, without the `=`: "dead load 5 kN/m",
  // "span 6 m", "design moment 180 kN·m". The unit is required here —
  // without the `=` the symbol alone does not pin the value as firmly.
  // A symbol claimed by two parameters is already dropped above. A
  // symbol that is an ordinary English word ("a") never matches here —
  // "a 6 m beam" is the article, not the load position (live defect,
  // 2026-12-06); an explicit "a = 6 m" still works under rule A.
  for (const { symbol, param } of symbols) {
    if (STOPWORDS.has(symbol.toLowerCase())) continue;
    if (assigned.has(param.name)) continue;
    const re = new RegExp(
      `(?<![A-Za-z0-9_])${escapeRegExp(symbol)}\\s+(${NUMBER_PATTERN})\\s*(${UNIT_PATTERN})(?![A-Za-z])`,
      "gi",
    );
    const values = new Set<number>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const raw = parseNumber(m[1]);
      if (raw === null) continue;
      if (raw === 0) {
        settled.add(param.name);
        continue;
      }
      const converted = convertValue(raw, m[2], param.unit);
      if (converted === null || converted === 0 || !Number.isFinite(converted)) continue;
      values.add(converted);
      claimed.push({ start: m.index, end: m.index + m[0].length });
    }
    if (values.size === 1) assigned.set(param.name, [...values][0]);
  }

  // The remaining rules work on occurrences not already claimed by an
  // assignment (the number is spent once it is assigned).
  const occurrences = () =>
    scanOccurrences(text).filter((o) => o.value !== 0 && !overlaps(o, claimed));

  // ── Rule B: unit-unique ───────────────────────────────────────────────
  for (const occ of occurrences()) {
    if (!occ.unit) continue;
    const candidates = unfilled().filter(
      (p) => convertValue(1, occ.unit, p.unit) !== null,
    );
    if (candidates.length !== 1) continue;
    const param = candidates[0];
    const sameUnit = occurrences().filter(
      (o) => o.unit && convertValue(1, o.unit, param.unit) !== null,
    );
    if (sameUnit.length !== 1) continue;
    const converted = convertValue(occ.value, occ.unit, param.unit);
    if (converted === null || converted === 0) continue;
    assigned.set(param.name, converted);
    claimed.push({ start: occ.start, end: occ.end });
  }

  // ── Rule C: "at N UNIT" ───────────────────────────────────────────────
  {
    const re = new RegExp(`\\bat\\s+(${NUMBER_PATTERN})\\s*(${UNIT_PATTERN})(?![A-Za-z])`, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const raw = parseNumber(m[1]);
      if (raw === null || raw === 0) continue;
      const occ: StatedNumber = {
        value: raw,
        unit: normalizeUnit(m[2]),
        start: m.index,
        end: m.index + m[0].length,
      };
      if (overlaps(occ, claimed)) continue;
      const candidates = unfilled().filter(
        (p) => p.labelHasAt && convertValue(1, occ.unit, p.unit) !== null,
      );
      if (candidates.length !== 1) continue;
      const converted = convertValue(raw, occ.unit, candidates[0].unit);
      if (converted === null || converted === 0) continue;
      assigned.set(candidates[0].name, converted);
      claimed.push({ start: occ.start, end: occ.end });
    }
  }

  // ── Rule D: keyword proximity ─────────────────────────────────────────
  for (const occ of occurrences()) {
    if (!occ.unit) continue;
    const window = text.slice(Math.max(0, occ.start - 45), occ.end + 45);
    const words = new Set(
      window.toLowerCase().split(/[^a-z0-9_′']+/).filter(Boolean),
    );
    const candidates = unfilled().filter(
      (p) =>
        convertValue(1, occ.unit, p.unit) !== null &&
        p.keywords.some((k) => words.has(k.toLowerCase())),
    );
    if (candidates.length !== 1) continue;
    const converted = convertValue(occ.value, occ.unit, candidates[0].unit);
    if (converted === null || converted === 0) continue;
    assigned.set(candidates[0].name, converted);
    claimed.push({ start: occ.start, end: occ.end });
  }

  return Object.fromEntries(assigned);
}

/**
 * Merge the deterministic extraction into a pick's `known`/`assumed`:
 * the model's values are never overridden; a value the question states
 * stops being an assumption (a stated f_cu = 30 replaces the assumed
 * BS 8110 default of 25). Returns the pair the form is built from.
 */
export function supplementKnown(
  spec: PhotoMethodSpec,
  problem: string,
  known: Record<string, number | string>,
  assumed: Record<string, number | string>,
): {
  known: Record<string, number | string>;
  assumed: Record<string, number | string>;
} {
  const extracted = extractStatedValues(spec, problem, known);
  const nextAssumed = { ...assumed };
  for (const name of Object.keys(extracted)) delete nextAssumed[name];
  return { known: { ...known, ...extracted }, assumed: nextAssumed };
}
