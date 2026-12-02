import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { fetchReportDetail, fetchSignOffPermissions, listBoqSources } from "@/lib/db/reports";
import { fetchComments } from "@/lib/db/comments";
import { publicAppUrl } from "@/lib/app-url";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { ReportExport } from "@/components/compute/ReportExport";
import type { ReportExportSection } from "@/components/compute/report-doc";
import { RenameReportControl } from "@/components/reports/RenameReportControl";
import { AddSectionsControl } from "@/components/reports/AddSectionsControl";
import { AddBoqSectionControl } from "@/components/reports/AddBoqSectionControl";
import { BoqBlock } from "@/components/reports/BoqBlock";
import { TemplatePickerControl } from "@/components/reports/TemplatePickerControl";
import { ShareReportControl } from "@/components/reports/ShareReportControl";
import { SignOffControl } from "@/components/reports/SignOffControl";
import { ReportStatusChip } from "@/components/reports/ReportStatusChip";
import { CommentsCard } from "@/components/collab/CommentsCard";
import { RemoveSectionButton } from "@/components/reports/RemoveSectionButton";
import { DeleteReportButton } from "@/components/reports/DeleteReportButton";
import { ArchiveReportButton } from "@/components/reports/ArchiveReportButton";

export const dynamic = "force-dynamic";

/**
 * A compiled report: its comprehensive label block (project, status, date,
 * standards, test types) and then every analysis it contains rendered with the
 * SAME VerifiablePanel used everywhere else — so the on-screen report is exactly
 * what the PDF/Word export presents. Sections can be added (from the project's
 * verified analyses) or removed here; the whole thing exports as one document.
 * The bill of quantities, when present, renders in section order with the same
 * treatment: its table is the arithmetic check, and its editor lives under it.
 */
export default async function ReportDetailPage({
  params,
}: {
  params: { id: string; reportId: string };
}) {
  const report = await fetchReportDetail(params.id, params.reportId);
  if (!report) notFound();

  // Sign-off permissions (who may review / approve — the control disables
  // the steps that are closed to the signed-in member), the report's comment
  // thread, and the analyses that can price a BOQ line — loaded alongside.
  const [permissions, comments, boqSources, unitPrefs] = await Promise.all([
    fetchSignOffPermissions({ projectSlug: report.projectSlug, reportSlug: report.reportSlug }).catch(() => null),
    fetchComments("report", report.id).catch(() => []),
    listBoqSources({ projectSlug: report.projectSlug }).catch(() => []),
    fetchMyUnitPreferences(),
  ]);

  const renderable = report.sections.filter((s) => s.kind === "analysis" && s.example);
  const boqSections = report.sections.filter((s) => s.kind === "boq" && s.boq);
  const orphans = report.sections.filter((s) => s.kind === "analysis" && !s.example);
  // Rendered sections in report order (orphans live in their own box below,
  // so they must not consume a number here).
  const orderedSections = report.sections.filter(
    (s) => (s.kind === "analysis" && s.example) || (s.kind === "boq" && s.boq),
  );
  // Export keeps section order: analysis sections carry their snapshot, the
  // bill carries its resolved lines.
  const exportSections: ReportExportSection[] = report.sections.flatMap((s): ReportExportSection[] => {
    if (s.kind === "boq") return s.boq ? [{ label: s.label, boq: s.boq }] : [];
    return s.example ? [{ label: s.label, example: s.example }] : [];
  });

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
              {/* The badge is a live chip, not a plain server render: it
                  listens for the sign-off event so it moves together with
                  the Sign-off card the moment a step lands, instead of
                  sitting one render behind until the refresh settles. */}
              <ReportStatusChip status={report.dbStatus} />
              <span className="mono">
                {orderedSections.length} {orderedSections.length === 1 ? "section" : "sections"}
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
          {/* On mobile the toolbar takes a full row of its own and its controls
              wrap; `shrink-0` (which would let it grow to all-five-on-one-line
              and overflow the card) only returns at sm+ where there's room. */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
            <AddSectionsControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              candidates={report.candidates}
            />
            <AddBoqSectionControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              hasBoq={boqSections.length > 0}
            />
            <TemplatePickerControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              templateKey={report.templateKey}
            />
            <ShareReportControl
              projectSlug={report.projectSlug}
              reportSlug={report.reportSlug}
              shareToken={report.shareToken}
            />
            <ReportExport
              meta={{
                reportTitle: report.title,
                projectName: report.projectName,
                statusLabel: report.status,
                standards: report.standards,
                signOff: report.signOff,
                verifyUrl: report.shareToken
                  ? `${publicAppUrl()}/r/${report.shareToken}`
                  : `${publicAppUrl()}/projects/${report.projectSlug}/reports/${report.reportSlug}`,
              }}
              sections={exportSections}
              branding={report.branding}
              templateKey={report.templateKey}
              buttonLabel="Download report"
              unitPreferences={unitPrefs}
            />
          </div>
        </div>
      </header>

      {/* Archived — hidden from the reports lists, but still the same report:
          its status, seal and share link are untouched. The way back is the
          Manage report card below. */}
      {report.archived ? (
        <div className="card border-border bg-surface-2 p-4 sm:p-5">
          <p className="text-sm font-medium">Archived — hidden from the reports lists</p>
          <p className="mt-1 text-sm text-muted">
            Nothing about this report changed: same status, same seal, same share link. Bring it
            back any time from Manage report below.
          </p>
        </div>
      ) : null}

      {/* Sign-off workflow — Draft → In review → Final, recorded with who + when */}
      <SignOffControl
        projectSlug={report.projectSlug}
        reportSlug={report.reportSlug}
        dbStatus={report.dbStatus}
        signOff={report.signOff}
        permissions={permissions ?? undefined}
      />

      {/* Review discussion — comments on this report */}
      <CommentsCard
        targetType="report"
        targetId={report.id}
        initial={comments}
        heading="Comments"
      />

      {/* Sections — analyses and the bill, in report order. The bill renders
          its own table (the arithmetic check) with its editor under it. */}
      {renderable.length === 0 && boqSections.length === 0 && orphans.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="reports" size={22} />
          </span>
          <div>
            <p className="font-medium">This report is empty</p>
            <p className="mt-1 text-sm text-muted">
              Use “Add analysis” to bring a verified analysis into this report, or “Add bill of
              quantities” to price one from saved analyses.
            </p>
          </div>
        </div>
      ) : null}

      {orderedSections.length > 0 ? (
        <div className="space-y-6">
          {orderedSections.map((s, i) => {
            if (s.kind === "boq" && s.boq) {
              return (
                <section key={s.sectionId} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-medium text-muted">
                      <span className="mono text-faint">{i + 1}.</span>
                      {s.label}
                    </h2>
                    <RemoveSectionButton
                      projectSlug={report.projectSlug}
                      reportSlug={report.reportSlug}
                      sectionId={s.sectionId}
                      label={s.label}
                    />
                  </div>
                  <div className="card p-4 sm:p-5">
                    <BoqBlock
                      projectSlug={report.projectSlug}
                      reportSlug={report.reportSlug}
                      sectionId={s.sectionId}
                      boq={s.boq}
                      sources={boqSources}
                    />
                  </div>
                </section>
              );
            }
            if (s.kind === "analysis" && s.example) {
              return (
                <section key={s.sectionId} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-medium text-muted">
                      <span className="mono text-faint">{i + 1}.</span>
                      {s.label}
                      {/* A section added without a custom label defaults its label
                          to the test type, so showing both would print the same
                          title twice ("1. Beam analysis … · Beam analysis …").
                          Show the test type only when it adds information. */}
                      {s.testType !== s.label ? (
                        <>
                          <span className="text-faint">·</span>
                          <span className="text-faint">{s.testType}</span>
                        </>
                      ) : null}
                    </h2>
                    <RemoveSectionButton
                      projectSlug={report.projectSlug}
                      reportSlug={report.reportSlug}
                      sectionId={s.sectionId}
                      label={s.label}
                    />
                  </div>
                  <VerifiablePanel example={s.example!} unitPreferences={unitPrefs} />
                </section>
              );
            }
            return null;
          })}
        </div>
      ) : null}

      {/* Orphaned sections — the source analysis was deleted or cleared, so
          there's no verified result to render or export. Surfaced (never hidden)
          so they can be removed; nothing here recomputes or is fabricated. */}
      {orphans.length > 0 ? (
        <div className="card border-warning/30 bg-warning-soft/40 p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted">
              <Icon name="file-text" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                {orphans.length} {orphans.length === 1 ? "section has" : "sections have"} no source analysis
              </p>
              <p className="mt-1 text-sm text-muted">
                The analysis behind {orphans.length === 1 ? "this section" : "these sections"} was deleted or
                cleared, so there&apos;s no verified result to show or export. Remove{" "}
                {orphans.length === 1 ? "it" : "them"} to tidy the report — no other analysis is affected.
              </p>
              <ul className="mt-3 space-y-2">
                {orphans.map((s) => (
                  <li
                    key={s.sectionId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
                  >
                    <span className="min-w-0 text-sm">
                      <span className="font-medium">{s.label}</span>
                      {/* Same de-duplication as the section heading above:
                          a default label already IS the test type. */}
                      {s.testType !== s.label ? (
                        <span className="text-faint"> · {s.testType}</span>
                      ) : null}
                    </span>
                    <RemoveSectionButton
                      projectSlug={report.projectSlug}
                      reportSlug={report.reportSlug}
                      sectionId={s.sectionId}
                      label={s.label}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
      {/* Manage report — archive/delete live down here, away from Download (the
          most-used action), so a stray tap can never remove the document. A
          sealed report can never be deleted: it is the source of truth, so
          archiving is the way to put one away. */}
      <div className="card border-danger/30 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-danger">Manage report</h2>
        <p className="mt-1 text-sm text-muted">
          {report.dbStatus === "sealed"
            ? "This report is sealed — it is the source of truth and cannot be deleted. Archive it to hide it from the reports lists, and bring it back any time."
            : "Archive this report to hide it from the reports lists, or permanently delete it and all of its sections. The source analyses are not affected — only this compiled document."}
        </p>
        <div className="mt-3 flex flex-wrap items-start gap-2">
          <ArchiveReportButton
            projectSlug={report.projectSlug}
            reportSlug={report.reportSlug}
            archived={report.archived}
          />
          <DeleteReportButton
            projectSlug={report.projectSlug}
            reportSlug={report.reportSlug}
            isSealed={report.dbStatus === "sealed"}
          />
        </div>
      </div>
    </div>
  );
}
