import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import {
  diffResults,
  fmtInputValue,
  fmtNum,
  type InputChange,
} from "@/lib/compute/what-if";
import type { WorkedExample } from "@/lib/compute/types";
import { displayQuantity, type UnitPreferences } from "@/lib/units";

/**
 * Baseline vs variation — the what-if comparison. The input change that made
 * this run is named first; then every headline result, baseline vs variant,
 * with the absolute and percent change. No good/bad colouring: whether a
 * bigger number is better depends on the method (a bigger φ′ is good, a
 * bigger settlement is not), so the numbers speak for themselves.
 *
 * Headline results are re-expressed in the viewer's units when they have a
 * preference (display only — the change and the percent change are computed
 * from the engine's values, so the comparison itself never changes; only the
 * printed numbers move). The input change above stays in the engine's units:
 * it is the record of what was varied.
 */
export function WhatIfCompare({
  baseline,
  variant,
  changes,
  baselineSlug,
  variantSlug,
  projectSlug,
  unitPreferences = null,
}: {
  baseline: WorkedExample;
  variant: WorkedExample;
  changes: InputChange[];
  baselineSlug: string;
  variantSlug: string;
  projectSlug: string;
  unitPreferences?: UnitPreferences | null;
}) {
  const rows = diffResults(baseline.results, variant.results).map((r) => {
    const shown = displayQuantity(r.baseline ?? r.variant ?? 0, r.unit, unitPreferences);
    const conv = (v: number | null) =>
      v === null ? null : displayQuantity(v, r.unit, unitPreferences).value;
    return { ...r, baseline: conv(r.baseline), variant: conv(r.variant), delta: conv(r.delta), unit: shown.unit };
  });
  // fmtInputValue renders engine quantity objects ({value, unit}) as
  // "8 m" — a bare String() here used to print "[object Object]".
  const fmtValue = fmtInputValue;

  return (
    <div className="space-y-3 rounded-lg border border-accent/40 bg-accent-soft/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="table" size={16} className="text-accent" /> Variation of the baseline
        </p>
        <Link
          href={`/projects/${projectSlug}/analyses/${baselineSlug}` as Route}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
        >
          <Icon name="arrow-left" size={14} /> Back to baseline
        </Link>
      </div>

      {changes.length > 0 ? (
        <div className="space-y-1">
          {changes.map((c) => (
            <p key={c.key} className="text-sm">
              <span className="font-medium">{c.label}:</span> {fmtValue(c.oldValue)} →{" "}
              <span className="font-medium">{fmtValue(c.newValue)}</span>
            </p>
          ))}
          <p className="text-xs text-faint">
            Everything else is identical to the baseline — this page is the same calculation with
            the input above changed.
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted">
          Linked to the baseline, but no input difference was found between the two stored
          payloads.
        </p>
      )}

      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="px-3 py-2 font-medium">Result</th>
                <th className="px-3 py-2 text-right font-medium">Baseline</th>
                <th className="px-3 py-2 text-right font-medium">This variation</th>
                <th className="px-3 py-2 text-right font-medium">Change</th>
                <th className="px-3 py-2 text-right font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2">
                    {r.label}{" "}
                    <span className="text-xs text-faint">
                      {r.unit ? `(${r.unit})` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtNum(r.baseline)}</td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{fmtNum(r.variant)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.delta === null ? "—" : `${r.delta > 0 ? "+" : ""}${fmtNum(r.delta)}`}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.deltaPct === null ? "—" : `${r.deltaPct > 0 ? "+" : ""}${fmtNum(r.deltaPct)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="text-xs text-faint">
        This analysis: <span className="mono">{variantSlug}</span> · Baseline:{" "}
        <span className="mono">{baselineSlug}</span>
      </p>
    </div>
  );
}
