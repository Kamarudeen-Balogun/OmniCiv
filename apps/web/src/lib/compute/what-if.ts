import type { Json } from "@/lib/db/database.types";
import type { ResultValue } from "@/lib/compute/types";

/**
 * What-if helpers — pure functions over stored analyses. No server imports,
 * so the detail page, the vary action and the smoke test can all use them.
 *
 * A "what-if" varies ONE top-level numeric input of a saved analysis and
 * re-runs the engine on the stored `input_payload` (the canonical engine
 * inputs). The original stays pinned as the baseline; the re-run is a new
 * analysis linked to it. These helpers describe what can vary, and what
 * changed between two runs — they never compute anything themselves.
 */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** α_cc keys in a stored payload (canonical snake_case, or legacy camelCase). */
const ALPHA_CC_KEYS = new Set(["alpha_cc", "rsAlphaCc"]);
// α_cc to exactly the value meant — the same 4 dp heal as run.ts's
// normalizeAlphaCc and the wizard's healAlphaCc. This file is pure
// functions with no server imports, so the one-liner is repeated here,
// not re-derived. A binary32-corrupted stored α_cc (0.8500000238418579)
// must never surface in the what-if panel's option label / placeholder,
// and varying α_cc must never store the corruption back.
const healAlphaCc = (v: number): number => Math.round(v * 1e4) / 1e4;

/** `initial_diameter` → "Initial diameter"; `beamE` → "Beam E". */
/** Prefixed form keys whose display label must match the form's own
 *  wording, not the generic prettify. The what-if variation heading
 *  calls the depth "D" (from "rsD" → "Rs D") while the form uses "d"
 *  (user, 2026-12-04) — the heading now says "d", and its prefixed
 *  siblings get the same treatment. Both key forms reach this map: the
 *  wizard-prefixed keys (rsD, rsVEd, rsAsl) on the saved-analysis
 *  path, and the ENGINE payload keys (d, V_Ed, Asl, b) on the chat
 *  follow-up path — buildEngineInputs maps rsD → d, so the override
 *  must cover the unprefixed key too, or the generic prettify
 *  capitalises it ("d" → "D", "V_Ed" → "V Ed", "b" → "B"). */
const VARYABLE_LABEL_OVERRIDES: Record<string, string> = {
  rsD: "d",
  rsVEd: "V_Ed",
  rsAsl: "Asl",
  d: "d",
  V_Ed: "V_Ed",
  Asl: "Asl",
  b: "b",
};

export function prettifyInputKey(key: string): string {
  const override = VARYABLE_LABEL_OVERRIDES[key];
  if (override) return override;
  const spaced = key.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** One input a what-if can vary: a top-level numeric scalar of the payload.
 *  `quantity` is true when the payload carries it as an engine quantity
 *  object ({value, unit}) rather than a bare number — the value is the same
 *  either way, but writing a new value back must keep the object's shape
 *  (see applyVaryValue), or the engine rejects the re-run. */
export type VaryableInput = { key: string; label: string; value: number; quantity: boolean };

/**
 * The inputs a saved analysis can vary, one at a time. Only top-level
 * numeric scalars qualify — arrays (specimen rows, load lists) and nested
 * objects need the wizard's full input UI, not a single-value edit. Engine
 * quantity objects ({value, unit}) count: their .value is the number.
 * Returns [] for payloads that carry none (e.g. a legacy `{raw}` fallback
 * payload).
 */
export function extractVaryableInputs(payload: Json | null | undefined): VaryableInput[] {
  if (!isRecord(payload)) return [];
  const out: VaryableInput[] = [];
  for (const [key, v] of Object.entries(payload)) {
    const heal = ALPHA_CC_KEYS.has(key) ? healAlphaCc : (n: number) => n;
    if (typeof v === "number" && Number.isFinite(v)) {
      out.push({ key, label: prettifyInputKey(key), value: heal(v), quantity: false });
    } else if (isRecord(v) && typeof v.value === "number" && Number.isFinite(v.value)) {
      out.push({ key, label: prettifyInputKey(key), value: heal(v.value), quantity: true });
    }
  }
  return out;
}

/** Write a new value for a varyable input back into a payload, keeping the
 *  engine's quantity-object shape ({value, unit}) where the payload had
 *  one — a bare number in its place would fail engine validation.
 *
 *  A varied input also re-derives every payload field that was defined
 *  from it — a what-if changes ONE input, and the geometry must follow
 *  it, not silently keep the old shape. The case that bit us: a beam's
 *  `span` is the overall length, and the photo path stores explicit
 *  supports (pin @ 0, roller @ span). Varying span 6 → 8 without moving
 *  the roller left the supports at 0 and 6, so the engine solved a 6 m
 *  span with a 2 m overhang (42.667 kN·m / 40 kN) instead of an 8 m
 *  simply-supported beam (96 kN·m / 48 kN). Any support positioned
 *  exactly at the old span therefore moves to the new span. A support
 *  NOT at the end — an intentional overhang, or the pin at 0 — stays
 *  where it is, so the overhang grows with the beam instead. Point
 *  loads and load bands are absolute positions (their own inputs) and
 *  stay put: a what-if changes one input, not two. When another
 *  module grows a length input with dependents like this, add its
 *  key to SPAN_KEYS — the rule itself is the same. */
const SPAN_KEYS = ["span"];

function quantityValue(v: unknown): number | null {
  return isRecord(v) && typeof v.value === "number" && Number.isFinite(v.value)
    ? v.value
    : null;
}

export function applyVaryValue(
  payload: Record<string, unknown>,
  key: string,
  newValue: number,
): Record<string, unknown> {
  const current = payload[key];
  const oldValue = quantityValue(current) ?? (typeof current === "number" ? current : null);
  // Varying α_cc itself must store the healed value, never a pasted
  // binary32 artifact — the same 4 dp heal as the read path above.
  const healedNew = ALPHA_CC_KEYS.has(key) ? healAlphaCc(newValue) : newValue;
  const next =
    isRecord(current) && typeof current.value === "number"
      ? { ...payload, [key]: { ...current, value: healedNew } }
      : { ...payload, [key]: healedNew };
  if (oldValue === null || !SPAN_KEYS.includes(key)) return next;
  const supports = next.supports;
  if (!Array.isArray(supports)) return next;
  return {
    ...next,
    supports: supports.map((s) => {
      if (!isRecord(s)) return s;
      const pos = quantityValue(s.position) ?? (typeof s.position === "number" ? s.position : null);
      if (pos === null || pos !== oldValue) return s;
      return {
        ...s,
        position:
          isRecord(s.position) && typeof s.position.value === "number"
            ? { ...s.position, value: newValue }
            : newValue,
      };
    }),
  };
}

/** One stored input value, rendered for a human — engine quantity
 *  objects ({value, unit}) render as "8 m", never "[object Object]". */
export function fmtInputValue(v: unknown): string {
  if (typeof v === "number") return fmtNum(v);
  if (v === null || v === undefined) return "—";
  if (typeof v === "string" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `${v.length} entries`;
  if (isRecord(v) && typeof v.value === "number")
    return `${fmtNum(v.value)}${typeof v.unit === "string" && v.unit ? ` ${v.unit}` : ""}`;
  try {
    return JSON.stringify(v)?.slice(0, 80) ?? "—";
  } catch {
    return "—";
  }
}

/** A human echo of engine inputs — the variant's Inputs header, mirroring
 *  the wizard's per-method summaries but generic over any module. Engine
 *  quantity objects ({value, unit}) render as "8 m", not as JSON. */
export function summarizeInputs(inputs: Record<string, unknown>): { label: string; value: string }[] {
  return Object.entries(inputs).map(([key, v]) => ({
    label: prettifyInputKey(key),
    value: fmtInputValue(v),
  }));
}

/** One top-level input that differs between two runs. */
export type InputChange = {
  key: string;
  label: string;
  oldValue: unknown;
  newValue: unknown;
};

/** Shallow diff of two stored input payloads — the "what changed" list for
 *  the baseline-vs-variant comparison. Nested values compare by content. */
export function diffInputPayloads(baseline: Json | null | undefined, variant: Json | null | undefined): InputChange[] {
  if (!isRecord(baseline) || !isRecord(variant)) return [];
  const changes: InputChange[] = [];
  for (const key of new Set([...Object.keys(baseline), ...Object.keys(variant)])) {
    if (JSON.stringify(baseline[key]) !== JSON.stringify(variant[key])) {
      changes.push({ key, label: prettifyInputKey(key), oldValue: baseline[key], newValue: variant[key] });
    }
  }
  return changes;
}

/** One headline result, baseline vs variant, with the change. */
export type ResultDiff = {
  key: string;
  symbol: string;
  label: string;
  unit: string;
  baseline: number | null;
  variant: number | null;
  delta: number | null;
  /** Percent change; null when the baseline is 0 (no meaningful percent). */
  deltaPct: number | null;
};

/** Match headline results by key and compute the change for each. Results
 *  present in only one run still show, with the other side null. */
export function diffResults(baseline: ResultValue[], variant: ResultValue[]): ResultDiff[] {
  const baseByKey = new Map(baseline.map((r) => [r.key, r]));
  const seen = new Set<string>();
  const out: ResultDiff[] = [];
  const push = (r: ResultValue, other: ResultValue | undefined) => {
    const b = other?.value ?? null;
    const v = r.value;
    const delta = b === null ? null : v - b;
    out.push({
      key: r.key,
      symbol: r.symbol,
      label: r.label,
      unit: r.unit,
      baseline: b,
      variant: v,
      delta,
      // Percent change is measured against the SIZE of the baseline, not its
      // sign: dividing by a negative baseline flipped the sign, so a
      // positive change printed as a negative percent (and vice versa).
      // |baseline| keeps the % sign agreeing with the Change sign.
      deltaPct: b === null || b === 0 || delta === null ? null : (delta / Math.abs(b)) * 100,
    });
  };
  for (const r of variant) {
    seen.add(r.key);
    push(r, baseByKey.get(r.key));
  }
  for (const r of baseline) {
    if (seen.has(r.key)) continue;
    // Result dropped in the variant — show it with a null variant side.
    out.push({
      key: r.key,
      symbol: r.symbol,
      label: r.label,
      unit: r.unit,
      baseline: r.value,
      variant: null,
      delta: null,
      deltaPct: null,
    });
  }
  return out;
}

/** One governing check whose status changed between two runs. */
export type CheckDiff = {
  name: string;
  baseline: boolean | null;
  variant: boolean | null;
  detail: string;
  /** Carried through from the variant check: an advisory check (e.g. a slope
   *  below its design target but above FS = 1) never governs the design. */
  level?: "advisory";
};

/**
 * Which governing checks changed between a baseline and a variant.
 * Checks are matched by name; a check counts as changed when it newly
 * fails, newly passes, appears, or disappears. Pure — no engine call.
 * The caller names the newly-failing check as the one that now governs
 * ("M_max now controls"); when nothing changed, the same checks govern
 * as before.
 */
export function diffChecks(
  baseline: { name: string; passed: boolean; detail: string; level?: string }[] | null | undefined,
  variant: { name: string; passed: boolean; detail: string; level?: string }[] | null | undefined,
): CheckDiff[] {
  const base = new Map((baseline ?? []).map((c) => [c.name, c]));
  const seen = new Set<string>();
  const out: CheckDiff[] = [];
  for (const v of variant ?? []) {
    seen.add(v.name);
    const b = base.get(v.name);
    if (!b || b.passed !== v.passed) {
      out.push({ name: v.name, baseline: b?.passed ?? null, variant: v.passed, detail: v.detail,
                 ...(v.level === "advisory" ? { level: "advisory" as const } : {}) });
    }
  }
  for (const b of baseline ?? []) {
    if (!seen.has(b.name)) {
      out.push({ name: b.name, baseline: b.passed, variant: null, detail: b.detail,
                 ...(b.level === "advisory" ? { level: "advisory" as const } : {}) });
    }
  }
  return out;
}

/** Display a number the way the comparison table does (max 4 decimals). */
export function fmtNum(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
}
