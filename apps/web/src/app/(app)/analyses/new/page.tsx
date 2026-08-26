import { Suspense } from "react";
import { fetchProjects } from "@/lib/db/projects";
import { NewAnalysisWizard, type WizardProject } from "@/components/analyses/NewAnalysisWizard";

// The wizard saves into a real project, so we read the live project list here
// (server-side) and pass it down. force-dynamic: demo mode reads via the admin
// client, which can't run during static prerender.
export const dynamic = "force-dynamic";

export default async function NewAnalysisPage() {
  const projects = await fetchProjects();
  const options: WizardProject[] = projects.map((p) => ({ id: p.id, name: p.name }));

  return (
    <Suspense
      fallback={<div className="mx-auto max-w-3xl py-16 text-center text-sm text-muted">Loading…</div>}
    >
      <NewAnalysisWizard projects={options} />
    </Suspense>
  );
}
