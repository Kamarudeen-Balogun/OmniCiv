import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { CalculationReportDetail } from "@/components/settings/CalculationReportDetail";
import { fetchReportDetailAdmin, isCallerGlobalAdmin } from "@/lib/db/calculation-reports";
import { REPORT_REASON_LABELS, REPORT_STATUS_LABELS } from "@/lib/calculation-reports";

// Live admin review of one flagged calculation — force-dynamic so the
// re-run and resolve state are always fresh.
export const dynamic = "force-dynamic";

export default async function ReportReviewPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  if (!(await isCallerGlobalAdmin())) redirect("/settings");
  const detail = await fetchReportDetailAdmin(reportId);
  if (!detail) notFound();
  const { report } = detail;
  return (
    <div>
      <PageHeader
        eyebrow="Calculation reports"
        title={report.analysisTitle}
        subtitle={`${REPORT_REASON_LABELS[report.reason]} · reported by ${report.reporterName ?? "a member"} · ${new Date(report.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · ${REPORT_STATUS_LABELS[report.status]}`}
      />
      <CalculationReportDetail detail={detail} />
    </div>
  );
}
