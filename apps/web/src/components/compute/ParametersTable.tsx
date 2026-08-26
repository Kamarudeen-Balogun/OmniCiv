import type { Parameter } from "@/lib/compute/types";
import { Math } from "./Math";
import { Sci } from "./Sci";

/**
 * ParametersTable — the nomenclature. Declares every quantity with its correct
 * engineering symbol, meaning, and value *before* the worked calculation runs,
 * so the derivation reads the way an engineer writes one: define the terms,
 * then substitute.
 *
 * This table is shared by two callers with two symbol conventions, so each part
 * is rendered by the tool that reads it correctly:
 *   • Symbol → <Math> (KaTeX). Lesson nomenclature authors symbols as backslash
 *     LaTeX (\sigma, \varphi', \tau_f); the compute engine emits Unicode plus
 *     `_`/`^`/`{}` shorthand (φ′, D_{10}, f_{ck,spec}). KaTeX (strict:"ignore")
 *     renders both, so no symbol ever shows a raw backslash command.
 *   • Unit  → <Sci>. Units are plain text or a light `^{-1/3}` shorthand
 *     (kPa, mm², %, MPa, s·m^{-1/3}); <Sci> keeps them upright (KaTeX would
 *     italicise "kPa" as variables) and typesets the exponent compactly.
 *
 * Layout: symbol on the left, then name and value in ONE wrapping row. A short
 * value (42.5 kPa, 0.025 s·m⁻¹ᐟ³) sits right-aligned beside the name; a long
 * value (a sieve-aperture list, a USCS description) wraps to its own line under
 * the name rather than colliding with it. A fixed inter-column gap is the
 * guaranteed demarcation, so name and value can never write on top of each other
 * no matter how long either one gets.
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
          <div key={p.symbol + p.name} className="flex items-baseline gap-x-3 px-3 py-2">
            {/* Symbol: auto-width (min 2.5rem for a tidy aligned edge on short
                symbols), never clipped — a wide symbol widens the cell and pushes
                the name along instead of overflowing a fixed box onto it. */}
            <dt className="min-w-[2.5rem] shrink-0 text-[0.95rem] text-text">
              <Math>{p.symbol}</Math>
            </dt>
            {/* Name + value share one wrapping row. When both fit, justify-between
                pins the name left and the value right; when the value is long (a
                sieve-aperture list, a USCS description) it wraps to its own line
                under the name instead of colliding with it. The gap-x-4 is the
                guaranteed demarcation — name and value can never touch. */}
            <dd className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
              <span className="min-w-0 text-sm">
                {p.name}
                {p.note ? <span className="ml-1 text-xs text-faint">— {p.note}</span> : null}
              </span>
              {p.value != null && p.value !== "" ? (
                <span className="mono min-w-0 text-sm font-medium text-text">
                  {p.value}
                  {p.unit ? (
                    <span className="text-muted">
                      {" "}
                      <Sci>{p.unit}</Sci>
                    </span>
                  ) : null}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
