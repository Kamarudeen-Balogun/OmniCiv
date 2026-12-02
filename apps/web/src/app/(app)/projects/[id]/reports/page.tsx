import { fetchProject, fetchReports } from "@/lib/db/projects";
import { ReportsExplorer } from "@/components/projects/ResourceExplorers";
import { CompileReportButton } from "@/components/reports/CompileReportButton";

export const dynamic = "force-dynamic";

export default async function ProjectReportsPage({ params }: { params: { id: string } }) {
  const [reports, project] = await Promise.all([
    // includeArchived: the list itself decides what to show — its "All"
    // filter hides archived reports, its "Archived" filter shows them.
    fetchReports(params.id, { includeArchived: true }),
    fetchProject(params.id),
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
          analysisCount={project?.analyses ?? 0}
        />
      </div>
      <ReportsExplorer items={reports} projectSlug={params.id} />
    </div>
  );
}
