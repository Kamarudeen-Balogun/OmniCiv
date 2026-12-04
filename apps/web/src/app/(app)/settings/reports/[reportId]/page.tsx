import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { CalculationReportDetail } from "@/components/settings/CalculationReportDetail";
import { fetchReportDetailAdmin, fetchReportDetailForReporter, isCallerGlobalAdmin } from "@/lib/db/calculation-reports";
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS } from "@/lib/calculation-reports";

// Live review of one flagged calculation — force-dynamic so the
// re-run and resolve state are always fresh.
//
// Admins see the full detail (re-run, resolve, next-open queue). A
// reporter sees their OWN report, read-only — the same detail
// component with its admin parts hidden (user, 2026-12-04: the
// analysis-page card links here). Anyone else (or a report that does
// not exist) goes back to /settings: the reporter fetch only ever
// returns the caller's own reports (RLS + reporter_id check), and the
// admin fetch returns null for non-admins.
export const dynamic = "force-dynamic";

export default async function ReportReviewPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  const isAdmin = await isCallerGlobalAdmin();
  const detail = isAdmin
    ? await fetchReportDetailAdmin(reportId)
    : await fetchReportDetailForReporter(reportId);
  if (!detail) {
    if (isAdmin) notFound();
    redirect("/settings");
  }
  const { report } = detail;
  return (
    <div>
      <PageHeader
        eyebrow="Calculation reports"
        title={report.analysisTitle}
        subtitle={`${REPORT_REASON_LABELS[report.reason]} · reported by ${report.reporterName ?? "a member"} · ${new Date(report.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · ${REPORT_STATUS_LABELS[report.status]}`}
      />
      <CalculationReportDetail detail={detail} isAdmin={isAdmin} />
    </div>
  );
}
