/**
 * Calculation reports — shared constants and the report shape.
 *
 * No "server-only" here on purpose: the client cards (the report form on
 * an analysis, the admin review card, the reporter's own list) need the
 * reason/status labels and the CalculationReport type, and client
 * components cannot import values from a server-only module (the build
 * fails). The database work lives in lib/db/calculation-reports.ts and
 * imports from here.
 */

import type { Json } from "@/lib/db/database.types";
import type { ResultCheck } from "@/lib/compute/verify";

export const REPORT_REASONS = [
  "wrong_result",
  "wrong_formula",
  "wrong_units",
  "wrong_input",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  wrong_result: "Wrong result",
  wrong_formula: "Wrong formula or clause",
  wrong_units: "Wrong units",
  wrong_input: "Wrong input used",
  other: "Something else",
};

export const REPORT_STATUSES = ["open", "investigating", "resolved"] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
};

export type CalculationReport = {
  id: string;
  analysisId: string;
  analysisTitle: string;
  projectSlug: string | null;
  analysisSlug: string | null;
  reporterId: string;
  reporterName: string | null;
  reason: ReportReason;
  note: string;
  status: ReportStatus;
  resultKey: string | null;
  resultLabel: string | null;
  /** Numeric value of the flagged result line at filing time, with its
   *  unit — null when the report concerns the whole calculation, or when
   *  it was filed before values were captured (2026-12-03). The re-run
   *  compares against this, never against a re-read analysis. */
  resultValue: number | null;
  resultUnit: string | null;
  /** The engine's own input rows ({label, value} with units) exactly as
   *  the reporter saw them on the analysis page — display only, never a
   *  re-run input. Absent for reports filed before display rows landed. */
  inputsDisplay?: { label: string; value: string }[] | null;
  moduleKey: string;
  moduleVersion: string | null;
  engineVersion: string | null;
  /** The inputs the report was filed with, as stored (may be absent for
   *  reports filed before snapshots landed). */
  inputsSnapshot?: Json | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  resolvedByName: string | null;
  createdAt: string;
  isMine: boolean;
};

/** Outcome of an admin re-run of a reported calculation against the live engine.
 *  "no-comparison" is the honest verdict when the report carries no stored
 *  result value to compare against — the fresh numbers are shown, but no row
 *  is ever badged "Differs" against a blank Reported column. */
export type ReportRerunOutcome = "match" | "mismatch" | "engine-unavailable" | "no-inputs" | "no-comparison";
/** The re-run verdict: fresh engine numbers compared against the reported
 *  (stored) results, plus whether the module or engine moved since the
 *  report was filed. Nothing here is written back — a re-run is a check,
 *  not an edit. */
export type ReportRerun = {
  outcome: ReportRerunOutcome;
  checks: ResultCheck[];
  engineVersion: string | null;
  freshModuleVersion: string | null;
  moduleChanged: boolean;
  engineChanged: boolean;
  message: string | null;
  ranAt: string;
};

/**
 * Escape a user-typed search term for a Supabase ilike pattern: a literal
 * backslash, % or _ in the term must not act as a wildcard. Normal text is
 * left alone.
 */
export function escapeIlike(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Page maths for the admin reports list: at least one page, even empty. */
export function adminReportsPageMath(total: number, pageSize: number): { totalPages: number } {
  return { totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** One page of the admin reports list, with the counts the filter chips show. */
export type AdminReportsPage = {
  reports: CalculationReport[];
  total: number;
  counts: { all: number; open: number; investigating: number; resolved: number };
  page: number;
  pageSize: number;
  totalPages: number;
};
