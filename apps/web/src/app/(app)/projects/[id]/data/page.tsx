import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { fetchDatasets, fetchProject } from "@/lib/db/projects";
import { DatasetsExplorer } from "@/components/projects/ResourceExplorers";
import { LoadSampleDatasetsButton } from "@/components/projects/LoadSampleDatasetsButton";
import { selectSamplesForTemplate } from "@/lib/data/sample-datasets";

export const dynamic = "force-dynamic";

export default async function ProjectDataPage({ params }: { params: { id: string } }) {
  const datasets = await fetchDatasets(params.id);
  const project = await fetchProject(params.id).catch(() => null);
  // What the button will actually load for THIS project — the copy must
  // name it, so a water project never promises water samples that do not
  // exist. Matched: the project's own department samples. Fallback: two
  // generic samples, said plainly.
  const { samples, matched } = selectSamplesForTemplate(project?.templateKey, params.id);
  const sampleNames =
    samples.map((s) => s.label).join(", ") || "Atterberg limits and triaxial";
  const sampleCopy = matched
    ? `See what a validated record looks like first: load ${samples.length} sample dataset${samples.length === 1 ? "" : "s"} (${sampleNames}, labelled as samples) and run Validate on one — or upload your own test data.`
    : `No ${project?.templateKey ? "samples for this kind of project" : "matching samples"} exist yet: load 2 random samples (${sampleNames}, labelled as samples) to try the tools — or upload your own test data.`;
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
          <p className="mt-1 max-w-xl text-sm text-muted">{sampleCopy}</p>
          <div className="mt-3">
            <LoadSampleDatasetsButton projectSlug={params.id} />
          </div>
        </div>
      ) : null}
      <DatasetsExplorer items={datasets} projectSlug={params.id} />
    </div>
  );
}
