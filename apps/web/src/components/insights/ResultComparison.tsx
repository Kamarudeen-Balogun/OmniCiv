import type { WorkedExample } from "@/lib/compute/types";

/**
 * ResultComparison — the Insights matrix for one method group. Rows are the
 * method's headline metrics; columns are the analyses. With two-plus analyses it
 * shows a neutral signed delta against the first (baseline) column, so two runs
 * of the same test read side by side. Colours match the overlay series above, so
 * a curve and its column are unmistakably the same analysis.
 *
 * Pure presentation of each snapshot's `results[]` — no recomputation, no
 * fabrication. A metric a given analysis doesn't report shows "—".
 */
type Col = { slug: string; label: string; color: string; example: WorkedExample; fallback: boolean };

const unitTail = (unit: string): string => {
  if (!unit) return "";
  const u = unit === "deg" ? "°" : unit;
  return u === "°" ? u : ` ${u}`;
};

const decimals = (n: number): number => {
  const s = String(n);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
};

const fmt = (n: number): string => (Number.isFinite(n) ? String(n) : "—");

/** Signed delta of `b` against baseline `a`, rounded to the operands' precision. */
const fmtDelta = (a: number, b: number): string => {
  const dec = Math.min(6, Math.max(decimals(a), decimals(b)));
  const d = Number((b - a).toFixed(dec));
  if (d === 0) return "±0";
  return `${d > 0 ? "+" : "−"}${Math.abs(d)}`;
};

export function ResultComparison({ analyses }: { analyses: Col[] }) {
  // Union of result keys across the group, in first-seen order, with the display
  // metadata the engine already attached to each value.
  const order: string[] = [];
  const meta = new Map<string, { symbol: string; label: string; unit: string }>();
  for (const a of analyses) {
    for (const r of a.example.results) {
      if (!meta.has(r.key)) {
        order.push(r.key);
        meta.set(r.key, { symbol: r.symbol, label: r.label, unit: r.unit });
      }
    }
  }
  const valueOf = (ex: WorkedExample, key: string): number | undefined =>
    ex.results.find((r) => r.key === key)?.value;

  const compare = analyses.length >= 2;
  const baseline = analyses[0];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="py-2 pr-3 text-left align-bottom text-xs font-medium text-faint">Metric</th>
            {analyses.map((a) => (
              <th key={a.slug} className="px-3 py-2 text-right align-bottom">
                <div className="flex items-center justify-end gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: a.color }}
                    aria-hidden
                  />
                  <span className="max-w-[13rem] truncate text-xs font-medium text-text" title={a.label}>
                    {a.label}
                  </span>
                </div>
                {a.fallback ? (
                  <span className="mt-1 inline-block rounded bg-warning-soft px-1.5 py-0.5 text-[0.6rem] font-medium text-warning">
                    fallback — not engine-verified
                  </span>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.map((key) => {
            const m = meta.get(key)!;
            const base = valueOf(baseline.example, key);
            return (
              <tr key={key} className="border-b border-border/60 last:border-0">
                <td className="py-2.5 pr-3 align-top">
                  <span className="mono text-sm text-text">{m.symbol}</span>
                  <span className="ml-2 text-xs text-muted">{m.label}</span>
                  {m.unit ? <span className="ml-1 text-xs text-faint">({m.unit === "deg" ? "°" : m.unit})</span> : null}
                </td>
                {analyses.map((a, ci) => {
                  const v = valueOf(a.example, key);
                  if (v == null) {
                    return (
                      <td key={a.slug} className="px-3 py-2.5 text-right align-top text-faint">
                        —
                      </td>
                    );
                  }
                  const showDelta = compare && ci > 0 && base != null;
                  return (
                    <td key={a.slug} className="px-3 py-2.5 text-right align-top">
                      <span className="mono text-sm font-medium text-text">
                        {fmt(v)}
                        <span className="text-faint">{unitTail(m.unit)}</span>
                      </span>
                      {showDelta ? (
                        <div className="mono mt-0.5 text-[0.7rem] text-faint" title="Change from the first column">
                          {fmtDelta(base!, v)}
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
