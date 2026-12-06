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
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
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
