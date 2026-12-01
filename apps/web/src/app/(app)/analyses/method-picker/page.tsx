import { fetchProjects } from "@/lib/db/projects";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { MethodPicker } from "@/components/method-picker/MethodPicker";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Describe a problem — OmniCiv",
  description:
    "Describe an engineering problem in plain words; OmniCiv picks the right calculation, asks for the missing inputs one at a time, and solves it with the verified engine.",
};

/**
 * Method picker. The user describes a real-life problem in plain words; the
 * orchestrator picks the method, extracts stated parameters, and asks for
 * the missing inputs one question at a time. Nothing is guessed — a missing
 * parameter is always asked for, and a problem that matches no method is
 * declined honestly. The completed inputs go to the normal engine run after
 * the user reviews them.
 */
export default async function MethodPickerPage() {
  const [projects, unitPreferences] = await Promise.all([fetchProjects(), fetchMyUnitPreferences()]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <header className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">
          Describe a problem
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Tell it in plain words. Answer a few questions. Get the real answer.
        </h1>
        <p className="mt-2 text-sm text-muted">
          No method names, no forms to fill up front. Describe the problem as you would to a
          colleague — "size a beam for a 6 m span carrying a wall" — and the orchestrator picks
          the calculation, takes the numbers you already gave, and asks for the rest one at a
          time. Six calculations are covered in this first version; anything else is best run in
          the wizard.
        </p>
      </header>
      <MethodPicker projects={projects.map((p) => ({ slug: p.id, name: p.name }))} unitPreferences={unitPreferences} />
    </div>
  );
}
