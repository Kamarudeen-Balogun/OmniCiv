import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { ProjectsExplorer } from "@/components/projects/ProjectsExplorer";

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        subtitle="Every analysis, dataset, and report is organized by project — scoped and access-controlled to your workspace."
        actions={
          <Link href="/analyses/new" className="btn btn-primary h-10">
            <Icon name="plus" size={17} />
            New project
          </Link>
        }
      />
      <ProjectsExplorer />
    </>
  );
}
