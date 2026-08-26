import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { fetchAnalyses } from "@/lib/db/projects";
import { AnalysesExplorer } from "@/components/projects/ResourceExplorers";

export const dynamic = "force-dynamic";

export default async function ProjectAnalysesPage({ params }: { params: { id: string } }) {
  const analyses = await fetchAnalyses(params.id);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Analyses</h2>
          <p className="text-sm text-muted">Every result is computed by the verified engine, cited, and cross-checkable.</p>
        </div>
        <Link href="/analyses/new" className="btn btn-primary h-10 shrink-0">
          <Icon name="plus" size={16} /> New analysis
        </Link>
      </div>
      <AnalysesExplorer items={analyses} projectSlug={params.id} />
    </div>
  );
}
