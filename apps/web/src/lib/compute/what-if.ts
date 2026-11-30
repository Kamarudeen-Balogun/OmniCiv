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

/** `initial_diameter` → "Initial diameter"; `beamE` → "Beam E". */
export function prettifyInputKey(key: string): string {
  const spaced = key.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** One input a what-if can vary: a top-level numeric scalar of the payload. */
export type VaryableInput = { key: string; label: string; value: number };

/**
 * The inputs a saved analysis can vary, one at a time. Only top-level
 * numeric scalars qualify — arrays (specimen rows, load lists) and nested
 * objects need the wizard's full input UI, not a single-value edit. Returns
 * [] for payloads that carry none (e.g. a legacy `{raw}` fallback payload).
 */
export function extractVaryableInputs(payload: Json | null | undefined): VaryableInput[] {
  if (!isRecord(payload)) return [];
  const out: VaryableInput[] = [];
  for (const [key, v] of Object.entries(payload)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      out.push({ key, label: prettifyInputKey(key), value: v });
    }
  }
  return out;
}

/** A human echo of engine inputs — the variant's Inputs header, mirroring
 *  the wizard's per-method summaries but generic over any module. */
export function summarizeInputs(inputs: Record<string, unknown>): { label: string; value: string }[] {
  return Object.entries(inputs).map(([key, v]) => ({
    label: prettifyInputKey(key),
    value:
      typeof v === "number" || typeof v === "string" || typeof v === "boolean"
        ? String(v)
        : Array.isArray(v)
          ? `${v.length} entries`
          : v === null
            ? "—"
            : JSON.stringify(v).slice(0, 80),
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
      deltaPct: b === null || b === 0 || delta === null ? null : (delta / b) * 100,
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

/** Display a number the way the comparison table does (max 4 decimals). */
export function fmtNum(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
}
