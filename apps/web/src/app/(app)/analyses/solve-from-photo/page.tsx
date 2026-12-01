import { fetchProjects } from "@/lib/db/projects";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { SolveFromPhoto } from "@/components/solve-from-photo/SolveFromPhoto";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Solve from a photo — OmniCiv",
  description:
    "Snap a photo of an engineering question and get a solved answer from the verified engine, with the full worked calculation.",
};

/**
 * Solve from a photo. The flow is upload → extract → CONFIRM → solve →
 * (optionally) save. The photo is read for extraction only and is never
 * stored; only the parameters the user confirms are ever saved, as a
 * normal analysis.
 */
export default async function SolveFromPhotoPage() {
  const [projects, unitPreferences] = await Promise.all([fetchProjects(), fetchMyUnitPreferences()]);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <header className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">
          Solve from a photo
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Photograph the question. Check what was read. Get the real answer.
        </h1>
        <p className="mt-2 text-sm text-muted">
          A vision model reads the method and the numbers from your photo — it never calculates.
          You check and edit everything before the engine solves it, with the full worked
          calculation and diagrams. Six calculations are supported in this first version:
          simply-supported beam, RC beam in flexure, Manning channel, circular curve, hydraulic
          jump, and dissolved-oxygen sag. Anything else is best run in the wizard.
        </p>
      </header>
      <SolveFromPhoto
        projects={projects.map((p) => ({ slug: p.id, name: p.name }))}
        unitPreferences={unitPreferences}
      />
    </div>
  );
}
