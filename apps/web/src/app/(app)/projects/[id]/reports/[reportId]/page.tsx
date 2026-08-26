import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchReportDetail } from "@/lib/db/reports";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { ReportExport } from "@/components/compute/ReportExport";
import { RenameReportControl } from "@/components/reports/RenameReportControl";
import { AddSectionsControl } from "@/components/reports/AddSectionsControl";
import { RemoveSectionButton } from "@/components/reports/RemoveSectionButton";
import { DeleteReportButton } from "@/components/reports/DeleteReportButton";

export const dynamic = "force-dynamic";

/**
 * A compiled report: its comprehensive label block (project, status, date,
 * standards, test types) and then every analysis it contains rendered with the
 * SAME VerifiablePanel used everywhere else — so the on-screen report is exactly
 * what the PDF/Word export presents. Sections can be added (from the project's
 * verified analyses) or removed here; the whole thing exports as one document.
 */
export default async function ReportDetailPage({
  params,
}: {
  params: { id: string; reportId: string };
}) {
  const report = await fetchReportDetail(params.id, params.reportId);
  if (!report) notFound();

  const renderable = report.sections.filter((s) => s.example);
  const exportSections = renderable.map((s) => ({ label: s.label, example: s.example! }));

  return (
    <div className="space-y-5">
      <Link
        href={`/projects/${params.id}/reports` as Route}
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
      >
        <Icon name="arrow-left" size={15} /> Back to reports
      </Link>

      {/* Header — comprehensive labelling for the report */}
      <header className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <RenameReportControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              title={report.title}
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="projects" size={13} className="text-faint" /> {report.projectName}
              </span>
              <Chip variant={report.status === "Final" ? "verified" : "assumption"}>
                {report.status}
              </Chip>
              <span className="mono">
                {renderable.length} {renderable.length === 1 ? "section" : "sections"}
              </span>
              <span className="text-faint">Updated {report.updated}</span>
            </div>
            {report.standards.length > 0 || report.testTypes.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                {report.standards.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <Icon name="book" size={13} className="text-faint" /> {s}
                  </span>
                ))}
                {report.testTypes.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="beaker" size={13} className="text-faint" /> {report.testTypes.join(", ")}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <AddSectionsControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              candidates={report.candidates}
            />
            <ReportExport
              meta={{
                reportTitle: report.title,
                projectName: report.projectName,
                statusLabel: report.status,
                standards: report.standards,
              }}
              sections={exportSections}
              buttonLabel="Download report"
            />
            <DeleteReportButton projectSlug={report.projectSlug} reportSlug={report.reportSlug} />
          </div>
        </div>
      </header>

      {/* Sections */}
      {renderable.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="reports" size={22} />
          </span>
          <div>
            <p className="font-medium">This report is empty</p>
            <p className="mt-1 text-sm text-muted">
              Use “Add analysis” to bring a verified analysis into this report.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {renderable.map((s, i) => (
            <section key={s.sectionId} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-medium text-muted">
                  <span className="mono text-faint">{i + 1}.</span>
                  {s.label}
                  <span className="text-faint">·</span>
                  <span className="text-faint">{s.testType}</span>
                </h2>
                <RemoveSectionButton
                  projectSlug={report.projectSlug}
                  reportSlug={report.reportSlug}
                  sectionId={s.sectionId}
                  label={s.label}
                />
              </div>
              <VerifiablePanel example={s.example!} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
