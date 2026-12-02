import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { fetchDatasets } from "@/lib/db/projects";
import { DatasetsExplorer } from "@/components/projects/ResourceExplorers";
import { LoadSampleDatasetsButton } from "@/components/projects/LoadSampleDatasetsButton";

export const dynamic = "force-dynamic";

export default async function ProjectDataPage({ params }: { params: { id: string } }) {
  const datasets = await fetchDatasets(params.id);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Datasets &amp; test data</h2>
          <p className="text-sm text-muted">
            Pasted lab and field data. Run Validate on a dataset to check its rows against the
            calculation method its kind points to.
          </p>
        </div>
        <Link href={`/projects/${params.id}/data/new` as Route} className="btn btn-primary h-10 shrink-0">
          <Icon name="upload" size={16} /> Upload
        </Link>
      </div>
      {datasets.length === 0 ? (
        <div className="card mb-4 p-5">
          <h3 className="text-sm font-semibold">No datasets yet</h3>
          <p className="mt-1 max-w-xl text-sm text-muted">
            See what a validated record looks like first: load two sample datasets (Atterberg
            limits and triaxial, labelled as samples) and run Validate on one — or upload your
            own test data.
          </p>
          <div className="mt-3">
            <LoadSampleDatasetsButton projectSlug={params.id} />
          </div>
        </div>
      ) : null}
      <DatasetsExplorer items={datasets} projectSlug={params.id} />
    </div>
  );
}
