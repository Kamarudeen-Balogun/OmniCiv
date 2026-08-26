import { notFound } from "next/navigation";
import { NewDatasetForm } from "@/components/projects/NewDatasetForm";
import { fetchProject } from "@/lib/db/projects";

export const dynamic = "force-dynamic";
export const metadata = { title: "New dataset · OmniCiv" };

export default async function NewDatasetPage({ params }: { params: { id: string } }) {
  // The project layout already renders the project header + tabs; guard that the
  // slug is real so a bad URL 404s instead of showing an orphaned form.
  const project = await fetchProject(params.id);
  if (!project) notFound();

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">New dataset</h2>
        <p className="text-sm text-muted">Register lab or field test data for this project.</p>
      </div>
      <NewDatasetForm projectSlug={params.id} />
    </div>
  );
}
