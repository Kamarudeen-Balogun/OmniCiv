import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { fetchDatasets } from "@/lib/db/projects";
import { DatasetsExplorer } from "@/components/projects/ResourceExplorers";

export const dynamic = "force-dynamic";

export default async function ProjectDataPage({ params }: { params: { id: string } }) {
  const datasets = await fetchDatasets(params.id);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Datasets &amp; test data</h2>
          <p className="text-sm text-muted">Uploaded lab and field data, validated against a standard schema.</p>
        </div>
        <Link href={`/projects/${params.id}/data/new` as Route} className="btn btn-primary h-10 shrink-0">
          <Icon name="upload" size={16} /> Upload
        </Link>
      </div>
      <DatasetsExplorer items={datasets} projectSlug={params.id} />
    </div>
  );
}
