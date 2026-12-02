import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProjectStatusChip } from "@/components/projects/ProjectStatusChip";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { fetchProject } from "@/lib/db/projects";

export const dynamic = "force-dynamic";

/**
 * Project hub shell. Renders the project header + sub-navigation once; the
 * Overview / Data / Analyses / Insights / Reports / Settings pages render as
 * children beneath it.
 */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { id: string };
}) {
  const project = await fetchProject(params.id);
  if (!project) notFound();

  // Client and location are both optional at creation, so a name-only project
  // has neither — render the sub-line only when at least one is set, joining
  // just the parts that exist. Rendering "{client} · {location}" blindly left
  // a lone "·" under the project name.
  const headerMeta = [project.client, project.location].filter((v) => v.trim() !== "");

  return (
    <div className="fade-in">
      <Link
        href="/projects"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
      >
        <Icon name="chevron-right" size={15} className="rotate-180" />
        Projects
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <Icon name="projects" size={24} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
              {/* Client chip, seeded from the server: it follows the
                  project-status event so the badge moves the moment a
                  stage change lands (D3), instead of waiting on the
                  refresh. */}
              <ProjectStatusChip slug={project.id} status={project.status} />
              {/* Seeded demo example, not the owner's own work — labelled
                  here as well as on the card, so the header never presents
                  it as a real project. */}
              {project.seeded ? <Chip variant="info">Seeded example</Chip> : null}
            </div>
            {headerMeta.length > 0 ? (
              <p className="mt-0.5 text-sm text-muted">{headerMeta.join(" · ")}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {project.standards.map((s) => (
                <Chip key={s} variant="citation">
                  {s}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <Link href="/analyses/new" className="btn btn-primary h-10 shrink-0">
          <Icon name="plus" size={17} />
          New analysis
        </Link>
      </div>

      <ProjectTabs projectId={project.id} />

      {children}
    </div>
  );
}
