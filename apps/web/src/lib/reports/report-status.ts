import type { DbReportStatus } from "@/components/reports/SignOffControl";

/**
 * Client-side event fired when a sign-off step lands. The report header
 * badge (a server-rendered Chip on the detail page) listens for it so the
 * header moves together with the Sign-off card, instead of waiting for the
 * router refresh + revalidated render — the 2026-12-01 live check saw the
 * header still say "Draft" after send-for-review and after Mark as reviewed,
 * while the card already showed "In review" / the reviewer.
 *
 * Same pattern as CHECKPOINT_PASSED_EVENT in lib/learn/checkpoints.ts:
 * the writer fires, the reader applies the fresh answer at once, and the
 * refresh that follows re-seeds from the server (never double-applies).
 */
export const REPORT_STATUS_EVENT = "omniciv:report-status";
export type ReportStatusDetail = { status: DbReportStatus };
export function notifyReportStatus(status: DbReportStatus): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ReportStatusDetail>(REPORT_STATUS_EVENT, {
      detail: { status },
    }),
  );
}

/** Display label for a report db status — the same wording the header Chip
 *  and the Sign-off card use, so the two can never disagree. */
export function reportStatusLabel(status: DbReportStatus): string {
  return status === "approved" || status === "sealed"
    ? "Final"
    : status === "in_review"
      ? "In review"
      : "Draft";
}
