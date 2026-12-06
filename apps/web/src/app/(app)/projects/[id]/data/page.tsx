import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { fetchDatasets, fetchProject } from "@/lib/db/projects";
import { DatasetsExplorer } from "@/components/projects/ResourceExplorers";
import { LoadSampleDatasetsButton } from "@/components/projects/LoadSampleDatasetsButton";
import { SamplePicker, type PickerSample } from "@/components/projects/SamplePicker";
import {
  selectSamplesForTemplate,
  SAMPLE_DATASETS,
  sampleRowCount,
} from "@/lib/data/sample-datasets";
import { getProjectTemplate } from "@/lib/data/project-templates";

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
    ? `See what a validated record looks like first: load ${samples.length} sample dataset${samples.length === 1 ? "" : "s"} (${sampleNames}, labelled as samples) and run Validate on one — or upload your own test data, or pick individual samples.`
    : `No ${project?.templateKey ? "samples for this kind of project" : "matching samples"} exist yet: load 2 random samples (${sampleNames}, labelled as samples) to try the tools — or upload your own test data, or pick individual samples.`;
  // The picker's list: every bank sample, trimmed to what the dialog
  // shows. The project's own department is highlighted first.
  const pickerSamples: PickerSample[] = SAMPLE_DATASETS.map((s) => ({
    id: s.id,
    name: s.name,
    kind: s.kind,
    standard: s.standard,
    domain: s.domain,
    label: s.label,
    rows: sampleRowCount(s),
  }));
  const highlightDomain = getProjectTemplate(project?.templateKey).domain || null;
  const loadedNames = datasets.map((d) => d.name);
  return (
    <div>
      {/* Header stacks on phones (below sm the row squeezed the description
          into a tall narrow column beside the buttons — the owner's
          screenshot): title + description full-width first, actions in
          their own row below. Desktop keeps the side-by-side row. */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Datasets &amp; test data</h2>
          <p className="text-sm text-muted">
            Pasted lab and field data. Run Validate on a dataset to check its rows against the
            calculation method its kind points to.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <SamplePicker
            projectSlug={params.id}
            samples={pickerSamples}
            loadedNames={loadedNames}
            highlightDomain={highlightDomain}
          />
          <Link href={`/projects/${params.id}/data/new` as Route} className="btn btn-primary h-10 shrink-0">
            <Icon name="upload" size={16} /> Upload
          </Link>
        </div>
      </div>
      {datasets.length === 0 ? (
        <div className="card mb-4 p-5">
          <h3 className="text-sm font-semibold">No datasets yet</h3>
          <p className="mt-1 max-w-xl text-sm text-muted">{sampleCopy}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LoadSampleDatasetsButton projectSlug={params.id} />
            <SamplePicker
              projectSlug={params.id}
              samples={pickerSamples}
              loadedNames={loadedNames}
              highlightDomain={highlightDomain}
              buttonClassName="btn btn-soft h-11 px-5"
            />
          </div>
        </div>
      ) : null}
      <DatasetsExplorer items={datasets} projectSlug={params.id} />
    </div>
  );
}
