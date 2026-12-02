import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { fetchWorkspaceReports } from "@/lib/db/projects";
import { fetchWorkspaceReportsForExport } from "@/lib/db/reports";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { ReportsSelectList } from "@/components/reports/ReportsSelectList";

// Live read of every report in the workspace (demo workspace while auth is off).
export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  // Light display rows for every report + render-ready bundles for the ones that
  // have verified sections (so several can be combined into one export).
  const [reports, exportData, unitPreferences] = await Promise.all([
    // includeArchived: the list itself decides what to show — its "All"
    // filter hides archived reports, its "Archived" filter shows them.
    fetchWorkspaceReports({ includeArchived: true }),
    fetchWorkspaceReportsForExport(),
    fetchMyUnitPreferences(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Deliverables"
        title="Reports"
        subtitle="Reports compile your cited results and their Worked Calculations into a reviewable, exportable document — every figure traceable to its source. Select several to export as one combined pack."
        actions={
          <Link href="/reports/new" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New report
          </Link>
        }
      />

      {reports.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="reports" size={22} />
          </span>
          <div>
            <p className="font-medium">No reports yet</p>
            <p className="mt-1 text-sm text-muted">
              Reports are compiled from a project&apos;s verified analyses. Open a project to build its first one.
            </p>
          </div>
          <Link href="/projects" className="btn btn-soft h-9">
            <Icon name="projects" size={15} /> Go to projects
          </Link>
        </div>
      ) : (
        <ReportsSelectList
          rows={reports}
          bundles={exportData.reports}
          branding={exportData.branding}
          unitPreferences={unitPreferences}
        />
      )}
    </>
  );
}
