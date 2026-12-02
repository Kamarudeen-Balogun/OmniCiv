import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { fetchProjects } from "@/lib/db/projects";

// New report — the creation step the /reports "New report" button was
// missing: pick the project, land on its Reports tab, where the Compile
// button builds the report. No new creation API — the per-project Compile
// flow already covers it.
export const dynamic = "force-dynamic";

export default async function NewReportPage() {
  const projects = await fetchProjects();

  return (
    <>
      <PageHeader
        eyebrow="Deliverables"
        title="New report"
        subtitle="Choose the project to compile the report from — the Compile step lives on that project's Reports tab."
      />

      {projects.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
            <Icon name="projects" size={22} />
          </span>
          <div>
            <p className="font-medium">No projects yet</p>
            <p className="mt-1 text-sm text-muted">
              Reports are compiled from a project&apos;s verified analyses. Create a project first.
            </p>
          </div>
          <Link href="/projects/new" className="btn btn-primary h-10">
            <Icon name="plus" size={16} /> Create a project
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}/reports`}
                className="card flex min-h-11 items-center justify-between gap-3 px-4 py-3 transition-colors hover:border-primary"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{project.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {project.analyses} {project.analyses === 1 ? "analysis" : "analyses"} ·{" "}
                    {project.reports} {project.reports === 1 ? "report" : "reports"}
                  </span>
                </span>
                <Icon name="arrow-right" size={16} className="shrink-0 text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
