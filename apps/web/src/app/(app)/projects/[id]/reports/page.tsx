import { fetchProject, fetchReports } from "@/lib/db/projects";
import { fetchCompilableAnalyses } from "@/lib/db/reports";
import { ReportsExplorer } from "@/components/projects/ResourceExplorers";
import { CompileReportButton } from "@/components/reports/CompileReportButton";

export const dynamic = "force-dynamic";

export default async function ProjectReportsPage({ params }: { params: { id: string } }) {
  const [reports, project, compilable] = await Promise.all([
    // includeArchived: the list itself decides what to show — its "All"
    // filter hides archived reports, its "Archived" filter shows them.
    fetchReports(params.id, { includeArchived: true }),
    fetchProject(params.id),
    // The compile picker's list — exactly the analyses a compile can
    // include (a snapshot carried, oldest first), so the picker never
    // promises an analysis the compile would skip (polish P5).
    fetchCompilableAnalyses(params.id),
  ]);
  return (
    <div>
      {/* Same stacked-at-base header as the Data tab: on phones the
          side-by-side row squeezed the description beside the Compile
          button; title + description go full-width first, the action
          drops to its own row below. Desktop keeps the row. */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Reports</h2>
          <p className="text-sm text-muted">
            Compiled, standards-cited documents assembled from verified analyses.
          </p>
        </div>
        <CompileReportButton
          projectSlug={params.id}
          projectName={project?.name ?? "Project"}
          analyses={compilable}
        />
      </div>
      <ReportsExplorer items={reports} projectSlug={params.id} />
    </div>
  );
}
