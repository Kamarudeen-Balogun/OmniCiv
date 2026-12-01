import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { CustomCalcBuilder } from "@/components/custom-calcs/CustomCalcBuilder";
import { CustomCalcActions } from "@/components/custom-calcs/CustomCalcActions";
import { getCustomCalc } from "@/lib/db/custom-calcs";
import { fetchProjects } from "@/lib/db/projects";
import { runCompute } from "@/lib/compute/run";

export const dynamic = "force-dynamic";

/**
 * One custom calculation: the engine's fresh run of the saved definition,
 * then the builder to edit it. The run happens server-side on every visit —
 * nothing stored is ever trusted as a result, and a definition the engine
 * now refuses (bad units, unknown name, division by zero) says so plainly
 * with the engine's own error instead of showing stale numbers.
 */
export default async function CustomCalcDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const calc = await getCustomCalc(id);
  if (!calc) notFound();

  const [outcome, projects] = await Promise.all([
    runCompute({ module: "custom.formula", customDefinition: calc.definition }),
    fetchProjects(),
  ]);

  return (
    <>
      <PageHeader title={calc.name} subtitle={calc.description || calc.definition.title} />

      <div className="space-y-5">
        {outcome.source === "engine" ? (
          <VerifiablePanel example={outcome.example} />
        ) : (
          <div className="card border-danger/30 p-4 sm:p-5" role="alert">
            <p className="font-medium">This calculation didn&apos;t run</p>
            <p className="mt-1 text-sm text-muted">
              {outcome.unavailable?.message ?? "The compute engine couldn't run this definition."}
            </p>
            {outcome.unavailable?.detail && (
              <p className="mt-2 break-words font-mono text-sm text-danger">{outcome.unavailable.detail}</p>
            )}
            <p className="mt-2 text-sm text-muted">
              Fix the definition below and save — the engine re-runs it on save.
            </p>
          </div>
        )}

        <CustomCalcActions
          calcId={calc.id}
          calcName={calc.name}
          definition={calc.definition}
          projects={projects.map((p) => ({ slug: p.id, name: p.name }))}
        />

        <section>
          <h2 className="mb-3 text-lg font-semibold">Edit the definition</h2>
          <CustomCalcBuilder
            calcId={calc.id}
            initialName={calc.name}
            initialDescription={calc.description}
            initialDefinition={calc.definition}
          />
        </section>
      </div>
    </>
  );
}
