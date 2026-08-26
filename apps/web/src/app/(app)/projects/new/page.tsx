import { PageHeader } from "@/components/layout/PageHeader";
import { NewProjectForm } from "@/components/projects/NewProjectForm";

export const metadata = { title: "New project · OmniCiv" };

export default function NewProjectPage() {
  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="New project"
        subtitle="Name a project to organize its datasets, analyses, and reports. Everything you compute can be saved into it."
      />
      <NewProjectForm />
    </>
  );
}
