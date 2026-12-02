import { notFound } from "next/navigation";
import { DeleteProjectButton } from "@/components/projects/DeleteProjectButton";
import { fetchProject } from "@/lib/db/projects";

export const dynamic = "force-dynamic";

/**
 * Project Settings — the one place a project can be permanently deleted.
 * Kept off the overview on purpose: the delete is destructive and rare,
 * while the overview is the everyday working surface.
 */
export default async function ProjectSettingsPage({ params }: { params: { id: string } }) {
  const project = await fetchProject(params.id);
  if (!project) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card border-danger/30 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-danger">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">
          Permanently delete “{project.name}” and everything in it —{" "}
          {project.analyses} {project.analyses === 1 ? "analysis" : "analyses"},{" "}
          {project.datasets} {project.datasets === 1 ? "dataset" : "datasets"} and{" "}
          {project.reports} {project.reports === 1 ? "report" : "reports"}. You have 30
          seconds to undo after confirming — after that the delete is permanent.
        </p>
        <div className="mt-4">
          <DeleteProjectButton
            slug={project.id}
            name={project.name}
            counts={{
              analyses: project.analyses,
              datasets: project.datasets,
              reports: project.reports,
            }}
          />
        </div>
      </div>
    </div>
  );
}
