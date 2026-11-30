import { fetchAnalyses } from "@/lib/db/projects";
import { AnalysesExplorer } from "@/components/projects/ResourceExplorers";

export const dynamic = "force-dynamic";

export default async function ProjectAnalysesPage({ params }: { params: { id: string } }) {
  const analyses = await fetchAnalyses(params.id);
  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Analyses</h2>
        <p className="text-sm text-muted">Every result is computed by the verified engine, cited, and cross-checkable.</p>
      </div>
      <AnalysesExplorer items={analyses} projectSlug={params.id} />
    </div>
  );
}
