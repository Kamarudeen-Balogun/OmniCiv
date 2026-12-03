/**
 * SettlementBars — the settlement totals against the allowable
 * (geotech.settlement), 2D-only: a bar chart, not geometry. Bars for
 * the immediate settlement S_i, the supplied consolidation S_c (when
 * one was given) and the total S, with the allowable S_allow as a
 * dashed line — the total past the line is the exceedance the run
 * reports as an anomaly. Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";

export function SettlementBars({
  sIMm = 0,
  sCMm,
  sTotalMm = 0,
  sAllowMm = 0,
  utilisation = 0,
  className,
}: {
  sIMm?: number;
  sCMm?: number | null;
  sTotalMm?: number;
  sAllowMm?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  const H = 220;
  const bars: { label: string; value: number; total?: boolean }[] = [
    { label: "S_i — immediate", value: sIMm },
    ...(sCMm != null ? [{ label: "S_c — consolidation (supplied)", value: sCMm }] : []),
    { label: "S — total", value: sTotalMm, total: true },
  ];
  const maxV = Math.max(sTotalMm, sAllowMm, 1);
  const axis = niceAxis(maxV, 4);
  const x0 = 200;
  const x1 = 440;
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const allowX = xOf(sAllowMm);
  const ariaLabel =
    `Settlement against the allowable: immediate ${sIMm} mm` +
    (sCMm != null ? `, consolidation ${sCMm} mm` : "") +
    `, total ${sTotalMm} mm, allowable ${sAllowMm} mm, utilisation ${utilisation}` +
    (utilisation > 1 ? " — the total exceeds the allowable." : " — within the allowable.");
  let y = 52;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Settlement vs allowable (mm)
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={40} x2={xOf(t)} y2={40 + bars.length * 34} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={40 + bars.length * 34 + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {bars.map((b) => {
          const rowY = y;
          y += 34;
          return (
            <g key={b.label}>
              <text x={x0 - 8} y={rowY + 13} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {b.label}
              </text>
              <rect
                x={x0}
                y={rowY}
                width={Math.max(xOf(b.value) - x0, 1.5)}
                height={18}
                fill={b.total ? (utilisation > 1 ? "rgb(214,69,69)" : "var(--accent)") : "var(--accent)"}
                fillOpacity={b.total ? 0.85 : 0.45}
                stroke={b.total ? (utilisation > 1 ? "rgb(214,69,69)" : "var(--accent)") : "var(--accent)"}
                strokeWidth={1}
              />
              {/* Value label: the old clamp `min(xOf + 5, x1 - 4)` capped the
                  label's left edge only, so "55.21 mm" ran 13.8 past the
                  right edge. Cap the right edge instead — the label ends at
                  x1 - 4. */}
              <text
                x={Math.min(xOf(b.value) + 5, x1 - 4 - `${b.value} mm`.length * 6)}
                y={rowY + 13}
                fill="var(--text-muted)"
                style={{ fontSize: 10, fontFamily: MONO }}
              >
                {b.value} mm
              </text>
            </g>
          );
        })}
        {/* allowable line */}
        <line x1={allowX} y1={40} x2={allowX} y2={40 + bars.length * 34} stroke="rgb(214,69,69)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={allowX} y={36} textAnchor="middle" fill="rgb(214,69,69)" style={{ fontSize: 10, fontFamily: MONO }}>
          S_allow = {sAllowMm} mm
        </text>
        <text x={x0} y={40 + bars.length * 34 + 28} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          U = {utilisation}
          {utilisation > 1 ? " — exceeds the allowable" : " — within the allowable"}
        </text>
      </svg>
    </figure>
  );
}
