/**
 * PileResistanceChart — resistance against depth for one pile
 * (geotech.pile_capacity), 2D-only: a chart, not geometry. Three
 * lines through the engine's own 13-point curve: shaft Q_s(z) and
 * base Q_b(z) rising from the surface to the full length, and their
 * sum Q_u(z). Depth runs down the page from the surface. Drawn from
 * the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";

export function PileResistanceChart({
  L = 0,
  curve = [],
  Qs = 0,
  Qb = 0,
  Qult = 0,
  className,
}: {
  L?: number;
  curve?: { zM: number; QsKN: number; QbKN: number; QultKN: number }[];
  Qs?: number;
  Qb?: number;
  Qult?: number;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  if (curve.length < 2 || !(L > 0)) {
    return <p className="text-sm text-muted">No resistance curve in this result.</p>;
  }
  const x0 = 70;
  const x1 = 430;
  const y0 = 46;
  const y1 = 264;
  const axis = niceAxis(Math.max(Qult, 1), 4);
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const yOf = (z: number) => y0 + (z / L) * (y1 - y0);
  const pts = (key: "QsKN" | "QbKN" | "QultKN") =>
    curve.map((p) => `${xOf(p[key]).toFixed(1)},${yOf(p.zM).toFixed(1)}`).join(" ");
  const last = curve[curve.length - 1];
  const ariaLabel =
    `Resistance against depth to ${L} m: at full depth shaft Q_s = ${Qs} kN, base Q_b = ${Qb} kN, ` +
    `ultimate Q_u = ${Qult} kN. Shaft and base resistance grow with depth as more of the pile is embedded.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Resistance vs depth (kN)
        </text>
        {/* gridlines + x ticks */}
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={y0} x2={xOf(t)} y2={y1} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {/* depth ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={x0} y1={yOf(f * L)} x2={x1} y2={yOf(f * L)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(f * L) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {f * L} m
            </text>
          </g>
        ))}
        <text x={x0 - 52} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 52} ${(y0 + y1) / 2})`}>
          depth below ground (m)
        </text>
        {/* lines */}
        <polyline points={pts("QsKN")} fill="none" stroke="rgb(14,159,110)" strokeWidth={2} />
        <polyline points={pts("QbKN")} fill="none" stroke="rgb(31,111,235)" strokeWidth={2} />
        <polyline points={pts("QultKN")} fill="none" stroke="var(--accent)" strokeWidth={2.5} />
        {/* end markers at full depth */}
        <circle cx={xOf(last.QsKN)} cy={yOf(last.zM)} r={4} fill="rgb(14,159,110)" />
        <circle cx={xOf(last.QbKN)} cy={yOf(last.zM)} r={4} fill="rgb(31,111,235)" />
        <circle cx={xOf(last.QultKN)} cy={yOf(last.zM)} r={4} fill="var(--accent)" />
        <text x={230} y={300} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          <tspan fill="rgb(14,159,110)">— Q_s = {Qs} kN</tspan>
          <tspan fill="var(--text-muted)"> · </tspan>
          <tspan fill="rgb(31,111,235)">— Q_b = {Qb} kN</tspan>
          <tspan fill="var(--text-muted)"> · </tspan>
          <tspan fill="var(--accent)">— Q_u = {Qult} kN</tspan>
        </text>
      </svg>
    </figure>
  );
}
