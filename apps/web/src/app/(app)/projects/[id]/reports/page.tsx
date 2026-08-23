import { Icon } from "@/components/ui/Icon";
import { getReports } from "@/lib/data/projects";
import { ReportsExplorer } from "@/components/projects/ResourceExplorers";

export default function ProjectReportsPage({ params }: { params: { id: string } }) {
  const reports = getReports(params.id);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Reports</h2>
          <p className="text-sm text-muted">Compiled, standards-cited documents assembled from verified analyses.</p>
        </div>
        <button type="button" className="btn btn-primary h-10 shrink-0">
          <Icon name="plus" size={16} /> Compile report
        </button>
      </div>
      <ReportsExplorer items={reports} />
    </div>
  );
}
