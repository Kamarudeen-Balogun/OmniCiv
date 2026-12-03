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
 *  report was filed. The verdict itself IS written back to the report row
 *  (last_re_run_*), so it survives a reload — the calculation is never
 *  edited by a re-run, only the record of the check. */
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

/** Verdicts storable on the report row. Only a completed comparison is
 *  stored: "match", "differs", or "no-comparison". A re-run that never
 *  ran (engine-unavailable, no-inputs) stores nothing and never
 *  overwrites a previous verdict. */
export const STORED_RERUN_VERDICTS = ["match", "differs", "no-comparison"] as const;

export type StoredRerunVerdict = (typeof STORED_RERUN_VERDICTS)[number];

/** A stored re-run, exactly as the report row carries it — the verdict,
 *  the versions that ran it, the comparison rows, and when it ran. */
export type StoredReportRerun = {
  verdict: StoredRerunVerdict;
  engineVersion: string | null;
  freshModuleVersion: string | null;
  checks: ResultCheck[];
  ranAt: string;
};

/** Whether a re-run outcome is a completed comparison worth storing.
 *  "engine-unavailable" and "no-inputs" never ran, so they persist
 *  nothing — a failed attempt must not erase a previous verdict. */
export function shouldPersistRerunOutcome(outcome: ReportRerunOutcome): boolean {
  return outcome === "match" || outcome === "mismatch" || outcome === "no-comparison";
}

/** The stored verdict for a completed comparison. The in-code outcome
 *  "mismatch" is stored as "differs" — the word the page shows. */
export function storedVerdictForOutcome(
  outcome: ReportRerunOutcome,
): StoredRerunVerdict | null {
  if (outcome === "match") return "match";
  if (outcome === "mismatch") return "differs";
  if (outcome === "no-comparison") return "no-comparison";
  return null;
}

/** The plain-words message for a comparison outcome. Single source of
 *  truth — the re-run path and the stored-verdict reconstruction share
 *  it, so a stored verdict never says something different from a fresh
 *  one with the same outcome. */
export function rerunVerdictMessage(
  outcome: "match" | "mismatch" | "no-comparison",
): string | null {
  if (outcome === "match") return null;
  if (outcome === "mismatch") {
    return "The re-run value for the flagged result differs from the value the reporter saw.";
  }
  return "This report has no stored result value to compare against — it was filed before result values were captured, or against the whole calculation. The numbers below are the fresh re-run only.";
}

/** Validate stored comparison rows. Only a real array of result rows
 *  counts — anything else reads as absent, never as invented rows. A
 *  stored verdict with malformed rows is treated as no stored re-run at
 *  all (the admin re-runs), rather than shown with numbers nobody can
 *  trust. */
export function parseStoredRerunChecks(v: unknown): ResultCheck[] | null {
  if (!Array.isArray(v)) return null;
  const out: ResultCheck[] = [];
  for (const row of v) {
    if (typeof row !== "object" || row === null || Array.isArray(row)) return null;
    const r = row as Record<string, unknown>;
    if (typeof r.key !== "string" || typeof r.label !== "string" || typeof r.unit !== "string") return null;
    const stored = r.stored;
    const fresh = r.fresh;
    if (!(stored === null || typeof stored === "number")) return null;
    if (!(fresh === null || typeof fresh === "number")) return null;
    const match = r.match;
    if (!(match === null || typeof match === "boolean")) return null;
    out.push({
      key: r.key,
      symbol: typeof r.symbol === "string" ? r.symbol : "",
      label: r.label,
      unit: r.unit,
      stored,
      fresh,
      match,
    });
  }
  return out;
}

/** Validate one report row's stored re-run columns. Only a row with a
 *  known verdict, a timestamp and well-formed comparison rows counts —
 *  anything else reads as no stored re-run, never as invented rows. */
export function parseStoredRerunRow(row: unknown): StoredReportRerun | null {
  if (typeof row !== "object" || row === null || Array.isArray(row)) return null;
  const r = row as Record<string, unknown>;
  if (
    typeof r.last_re_run_verdict !== "string" ||
    !(STORED_RERUN_VERDICTS as readonly string[]).includes(r.last_re_run_verdict) ||
    typeof r.last_re_run_at !== "string" ||
    !r.last_re_run_at
  ) {
    return null;
  }
  const checks = parseStoredRerunChecks(r.last_re_run_values);
  if (!checks) return null;
  return {
    verdict: r.last_re_run_verdict as StoredRerunVerdict,
    engineVersion: typeof r.last_re_run_engine_version === "string" ? r.last_re_run_engine_version : null,
    freshModuleVersion: typeof r.last_re_run_module_version === "string" ? r.last_re_run_module_version : null,
    checks,
    ranAt: r.last_re_run_at,
  };
}

/** Rebuild the re-run view from a stored re-run. The verdict, rows and
 *  timestamp come from the row; module/engine-changed are recomputed
 *  against the versions the report was filed with, and the message comes
 *  from the same helper the fresh path uses — so a stored verdict reads
 *  exactly like the fresh re-run that produced it. */
export function storedRerunToReportRerun(
  stored: StoredReportRerun,
  reportModuleVersion: string | null,
  reportEngineVersion: string | null,
): ReportRerun {
  const outcome: "match" | "mismatch" | "no-comparison" =
    stored.verdict === "differs" ? "mismatch" : stored.verdict;
  return {
    outcome,
    checks: stored.checks,
    engineVersion: stored.engineVersion,
    freshModuleVersion: stored.freshModuleVersion,
    moduleChanged:
      stored.freshModuleVersion !== null && reportModuleVersion !== null
        ? stored.freshModuleVersion !== reportModuleVersion
        : false,
    engineChanged:
      stored.engineVersion !== null && reportEngineVersion !== null
        ? stored.engineVersion !== reportEngineVersion
        : false,
    message: rerunVerdictMessage(outcome),
    ranAt: stored.ranAt,
  };
}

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
