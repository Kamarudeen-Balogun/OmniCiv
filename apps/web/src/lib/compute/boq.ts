/**
 * Bill of Quantities — a report section built from saved analyses.
 *
 * Rules (owner decision 2026-11-30, "BOQ last — a report section"):
 *  - Every quantity comes from an ENGINE result (a numeric result of a saved
 *    analysis) — never typed in, never invented, and never from a price
 *    database (there is none: no Nigerian price DB, no guessed rates).
 *  - Rates are entered by the author, per line, in the section's currency.
 *  - Every amount is quantity × rate, re-derived at render from the live
 *    engine value, and the total is the sum of the lines. The render IS the
 *    arithmetic check: nothing is stored as a stale amount.
 *  - A quantity is re-read from its source analysis on every render, so a
 *    re-run moves the BOQ with it — and the move is shown ("was X"), never
 *    applied silently. A deleted source freezes the quantity at the last
 *    saved value, marked as frozen.
 *  - Cheaper options come only from the source analysis's what-if variants:
 *    a variant whose same result is smaller AND whose engine checks all pass
 *    is a verified cheaper option (the engine re-ran the design and it still
 *    passes). Anything else is never suggested.
 *
 * Storage: one `report_sections` row, kind "boq", content is the JSON below.
 * No migration — `report_sections.kind` has no CHECK constraint and `content`
 * is free-form jsonb. The browser never supplies a quantity: writes send
 * analysis + result key + description + rate, and the server snapshots the
 * quantity from the engine result (see lib/db/reports.ts).
 */
import type { ComputeCheck, ResultValue, WorkedExample } from "./types";

/** Currencies a bill can be priced in. NGN first — the author's home
 *  currency — then the common ones for a global platform. */
export const BOQ_CURRENCIES = [
  "NGN",
  "USD",
  "EUR",
  "GBP",
  "KES",
  "GHS",
  "ZAR",
  "INR",
  "AED",
  "CAD",
  "AUD",
] as const;
export type BoqCurrency = (typeof BOQ_CURRENCIES)[number];
export const DEFAULT_BOQ_CURRENCY: BoqCurrency = "NGN";

export function isBoqCurrency(v: unknown): v is BoqCurrency {
  return typeof v === "string" && (BOQ_CURRENCIES as readonly string[]).includes(v);
}

/** What the browser sends for one line: the source, the words, the rate.
 *  The quantity itself is never in this payload — the server fills it.
 *  `id` is the stored line's id when the editor is changing an existing
 *  line; omitted for a brand-new line. */
export type BoqLineInput = {
  id?: string;
  analysisId: string;
  analysisSlug: string | null;
  resultKey: string;
  description: string;
  rate: number;
};

/** A line as stored: the input above + the engine quantity snapshotted at
 *  write time (the frozen fallback, and the "was" value when the engine moves). */
export type BoqLineStored = BoqLineInput & {
  id: string;
  quantityValue: number;
  quantityUnit: string;
  quantityLabel: string;
  quantitySymbol: string;
};

/** What sits in report_sections.content for a BOQ section. */
export type BoqSectionContent = {
  kind: "boq";
  title: string;
  currency: BoqCurrency;
  lines: BoqLineStored[];
};

export const BOQ_TITLE = "Bill of Quantities";

/** A what-if variant of a line's source analysis, for the cheaper-option
 *  check: same method, re-run through the engine, with its own results and
 *  engine self-checks. */
export type BoqVariantSnapshot = {
  slug: string;
  label: string;
  results: ResultValue[];
  checks: ComputeCheck[];
};

/** One cheaper option the engine has actually verified: the variant's same
 *  result is smaller, and every engine check on the variant passed. */
export type BoqCheaperOption = {
  variantSlug: string;
  variantLabel: string;
  quantityValue: number;
  quantityUnit: string;
  saving: number;
};

export type BoqLineResolved = BoqLineStored & {
  /** Live engine value, or null when the source analysis is gone. */
  currentValue: number | null;
  currentUnit: string | null;
  /** The live value moved since the line was added. */
  changed: boolean;
  /** (live value ?? frozen snapshot) × rate. */
  amount: number;
  cheaper: BoqCheaperOption | null;
};

export type BoqResolved = {
  title: string;
  currency: BoqCurrency;
  lines: BoqLineResolved[];
  total: number;
  frozenCount: number;
  changedCount: number;
};

/** Money always shows two decimals — an amount is money, not a measurement. */
export function formatMoney(amount: number, currency: BoqCurrency): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** A quantity is a measurement: up to 3 decimals, no trailing noise. */
export function formatQty(value: number, unit: string): string {
  const v = value.toLocaleString(undefined, { maximumFractionDigits: 3 });
  return unit ? `${v} ${unit}` : v;
}

function valuesAgree(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Validate one line as the browser sent it. Returns the problem, or null. */
export function validateBoqLineInput(line: BoqLineInput): string | null {
  if (!line.analysisId || typeof line.analysisId !== "string") return "A line needs a source analysis.";
  if (!line.resultKey || typeof line.resultKey !== "string") return "A line needs an engine result to price.";
  const description = line.description?.trim() ?? "";
  if (!description) return "Each line needs a description.";
  if (description.length > 200) return "A description is at most 200 characters.";
  if (typeof line.rate !== "number" || !Number.isFinite(line.rate)) return "Each line needs a rate.";
  if (line.rate < 0) return "A rate cannot be negative.";
  return null;
}

/** The cheapest verified alternative for one line: among the source
 *  analysis's what-if variants, the one whose same result is smallest —
 *  but only if every engine check on that variant passed. A variant that
 *  fails a check, or has no such result, is never suggested. */
export function pickCheaperOption(
  stored: BoqLineStored,
  baseValue: number,
  variants: BoqVariantSnapshot[],
): BoqCheaperOption | null {
  let best: BoqCheaperOption | null = null;
  for (const v of variants) {
    if (!v.checks.length || !v.checks.every((c) => c.passed)) continue;
    const r = v.results.find((x) => x.key === stored.resultKey);
    if (!r || typeof r.value !== "number" || !Number.isFinite(r.value)) continue;
    if (r.value <= 0 || r.value >= baseValue) continue;
    const saving = (baseValue - r.value) * stored.rate;
    if (saving <= 0) continue;
    if (!best || saving > best.saving) {
      best = {
        variantSlug: v.slug,
        variantLabel: v.label,
        quantityValue: r.value,
        quantityUnit: r.unit,
        saving,
      };
    }
  }
  return best;
}

export function resolveBoqLine(
  stored: BoqLineStored,
  live: WorkedExample | null,
  variants: BoqVariantSnapshot[],
): BoqLineResolved {
  const liveResult = live?.results.find((r) => r.key === stored.resultKey) ?? null;
  const currentValue =
    liveResult && Number.isFinite(liveResult.value) ? liveResult.value : null;
  const currentUnit = liveResult?.unit ?? null;
  const changed = currentValue !== null && !valuesAgree(currentValue, stored.quantityValue);
  const baseValue = currentValue ?? stored.quantityValue;
  return {
    ...stored,
    currentValue,
    currentUnit,
    changed,
    amount: baseValue * stored.rate,
    cheaper: pickCheaperOption(stored, baseValue, variants),
  };
}

/**
 * Resolve a whole stored BOQ section against the project's live analyses.
 * `liveByAnalysisId` maps analysis id → its current snapshot (or null when
 * the analysis is gone); `variantsByAnalysisId` maps analysis id → its
 * what-if variant snapshots (empty when there are none).
 */
export function resolveBoq(
  content: BoqSectionContent,
  liveByAnalysisId: Map<string, WorkedExample | null>,
  variantsByAnalysisId: Map<string, BoqVariantSnapshot[]>,
): BoqResolved {
  const lines = content.lines.map((line) =>
    resolveBoqLine(
      line,
      liveByAnalysisId.get(line.analysisId) ?? null,
      variantsByAnalysisId.get(line.analysisId) ?? [],
    ),
  );
  return {
    title: content.title?.trim() || BOQ_TITLE,
    currency: content.currency,
    lines,
    total: lines.reduce((sum, l) => sum + l.amount, 0),
    frozenCount: lines.filter((l) => l.currentValue === null).length,
    changedCount: lines.filter((l) => l.changed).length,
  };
}

/** Parse stored section content defensively — a row written by an older build
 *  (or hand-edited) resolves to an empty bill rather than crashing the page. */
export function asBoqContent(c: unknown): BoqSectionContent | null {
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  const o = c as Record<string, unknown>;
  if (o.kind !== "boq") return null;
  const lines = Array.isArray(o.lines) ? o.lines : [];
  const clean: BoqLineStored[] = [];
  for (const raw of lines) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const l = raw as Record<string, unknown>;
    if (
      typeof l.id !== "string" ||
      typeof l.analysisId !== "string" ||
      typeof l.resultKey !== "string" ||
      typeof l.description !== "string" ||
      typeof l.rate !== "number" ||
      typeof l.quantityValue !== "number" ||
      typeof l.quantityUnit !== "string"
    ) {
      continue;
    }
    clean.push({
      id: l.id,
      analysisId: l.analysisId,
      analysisSlug: typeof l.analysisSlug === "string" ? l.analysisSlug : null,
      resultKey: l.resultKey,
      description: l.description,
      rate: l.rate,
      quantityValue: l.quantityValue,
      quantityUnit: l.quantityUnit,
      quantityLabel: typeof l.quantityLabel === "string" ? l.quantityLabel : l.resultKey,
      quantitySymbol: typeof l.quantitySymbol === "string" ? l.quantitySymbol : l.resultKey,
    });
  }
  return {
    kind: "boq",
    title: typeof o.title === "string" && o.title.trim() ? o.title.trim() : BOQ_TITLE,
    currency: isBoqCurrency(o.currency) ? o.currency : DEFAULT_BOQ_CURRENCY,
    lines: clean,
  };
}
