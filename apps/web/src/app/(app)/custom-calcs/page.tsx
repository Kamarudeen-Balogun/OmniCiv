import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { listCustomCalcs } from "@/lib/db/custom-calcs";

export const dynamic = "force-dynamic";

/**
 * Custom calculations — the workspace's own formulas. Each one is a named
 * set of inputs, steps and checks the Python engine evaluates with the
 * units checked at every step. New calculations start from the sample
 * (a beam moment, wL²/8) so the builder is never a blank page.
 */
export default async function CustomCalcsPage() {
  const calcs = await listCustomCalcs();

  return (
    <>
      <PageHeader
        title="Custom calculations"
        subtitle="Your own formulas, run by the engine — with the units checked at every step."
      />

      <div className="mb-4">
        <Link href="/custom-calcs/new" className="btn btn-primary min-h-10">
          <Icon name="plus" size={16} /> New calculation
        </Link>
      </div>

      {calcs.length === 0 ? (
        <div className="card p-5">
          <p className="font-medium">No custom calculations yet</p>
          <p className="mt-1 text-sm text-muted">
            Define a formula once — named inputs with units, a step for each
            expression, optional checks — and run it any time. The engine
            checks the arithmetic and the dimensions; a formula whose units
            don&apos;t work is refused, never answered wrong.
          </p>
          <p className="mt-3 text-sm">
            <Link href="/custom-calcs/new" className="font-medium text-primary underline">
              Start from the sample beam moment
            </Link>{" "}
            to see how it works.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {calcs.map((c) => (
            <Link key={c.id} href={`/custom-calcs/${c.id}`} className="card card-hover p-4">
              <p className="font-medium">{c.name}</p>
              {c.description && <p className="mt-0.5 text-sm text-muted">{c.description}</p>}
              <p className="mt-2 text-xs text-muted">
                {c.definition.title} · {c.definition.inputs.length} input
                {c.definition.inputs.length === 1 ? "" : "s"} · {c.definition.steps.length} step
                {c.definition.steps.length === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
