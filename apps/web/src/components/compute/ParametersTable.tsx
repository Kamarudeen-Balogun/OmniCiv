import type { Parameter } from "@/lib/compute/types";
import { Math } from "./Math";

/**
 * ParametersTable — the nomenclature. Declares every quantity with its correct
 * engineering symbol, meaning, and value *before* the worked calculation runs,
 * so the derivation reads the way an engineer writes one: define the terms,
 * then substitute. Symbols are typeset with KaTeX (σ′, φ′, τ …), never shown as
 * raw LaTeX source.
 */
export function ParametersTable({ parameters }: { parameters: Parameter[] }) {
  if (!parameters.length) return null;
  const given = parameters.filter((p) => p.role === "given");
  const derived = parameters.filter((p) => p.role === "derived");

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-faint">Parameters</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {given.length > 0 ? <Group title="Given" items={given} /> : null}
        {derived.length > 0 ? <Group title="Derived" items={derived} /> : null}
      </div>
    </div>
  );
}

function Group({ title, items }: { title: string; items: Parameter[] }) {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="border-b border-border bg-surface-2/60 px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-faint">
        {title}
      </div>
      <dl className="divide-y divide-border">
        {items.map((p) => (
          <div key={p.symbol + p.name} className="flex items-baseline gap-3 px-3 py-2">
            <dt className="w-14 shrink-0">
              <Math className="text-[0.95rem] text-text">{p.symbol}</Math>
            </dt>
            <dd className="min-w-0 flex-1">
              <span className="text-sm">{p.name}</span>
              {p.note ? <span className="ml-1 text-xs text-faint">— {p.note}</span> : null}
            </dd>
            {p.value != null && p.value !== "" ? (
              <dd className="mono shrink-0 text-sm font-medium text-text">
                {p.value}
                {p.unit ? <span className="text-muted"> {p.unit}</span> : null}
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
    </div>
  );
}
