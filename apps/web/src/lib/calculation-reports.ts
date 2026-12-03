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
  moduleKey: string;
  moduleVersion: string | null;
  engineVersion: string | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  resolvedByName: string | null;
  createdAt: string;
  isMine: boolean;
};
