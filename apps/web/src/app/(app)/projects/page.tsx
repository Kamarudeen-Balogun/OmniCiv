import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { ProjectsExplorer } from "@/components/projects/ProjectsExplorer";
import { ProjectDeletedListener } from "@/components/projects/ProjectDeletedListener";
import { fetchProjects } from "@/lib/db/projects";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await fetchProjects();
  return (
    <>
      <ProjectDeletedListener />
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        subtitle="Every analysis, dataset, and report is organized by project — scoped and access-controlled to your workspace."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/analyses/new" className="btn btn-ghost h-10">
              <Icon name="beaker" size={16} />
              New analysis
            </Link>
            <Link href="/projects/new" className="btn btn-primary h-10">
              <Icon name="plus" size={17} />
              New project
            </Link>
          </div>
        }
      />
      <ProjectsExplorer projects={projects} />
    </>
  );
}
