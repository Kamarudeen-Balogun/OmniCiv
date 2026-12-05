/**
 * CbrCurve — the CBR load–penetration curve (geotech.cbr), 2D-only by
 * design: a chart, not geometry, so there is no 3D view to fake. The
 * test line runs through the two measured plunger loads (2.5 mm,
 * 5.0 mm); the standard line is the standard crushed-rock load for the
 * test standard (BS 1377-4: 13.2 kN at 2.5 mm, 20.0 kN at 5.0 mm;
 * ASTM D1883: 13.34/20.02 kN) — the two ratios the CBRs are. Drawn
 * from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, SvgWrappedText, svgTextWidth } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function CbrCurve({
  testPoints = [],
  standardPoints = [],
  cbr25 = 0,
  cbr50 = 0,
  governing = 0,
  governingAt = "",
  mr,
  description = "",
  className,
}: {
  testPoints?: { penetrationMm: number; loadKN: number }[];
  standardPoints?: { penetrationMm: number; loadKN: number }[];
  cbr25?: number;
  cbr50?: number;
  governing?: number;
  governingAt?: string;
  mr?: number | null;
  description?: string;
  className?: string;
}) {
  const W = 460;
  // Footer lines wrap to the available width (start-anchored at x0) and the
  // viewBox grows for the extra lines, so neither footer is clipped.
  const footer1 = `CBR 2.5 mm ${cbr25}% · CBR 5.0 mm ${cbr50}% · governing ${governing}% (${governingAt}) — ${description}`;
  const footer2 =
    mr != null
      ? `M_r = 10 × CBR = ${mr} MPa (Heukelom & Klomp, EMPIRICAL, CBR ≤ 10)`
      : "M_r withheld — governing CBR above the Heukelom & Klomp range (CBR ≤ 10)";
  const footerLines1 = wrapSvgText(footer1, W - 56 - 8, 11);
  const footerLines2 = wrapSvgText(footer2, W - 56 - 8, 11);
  // The two footers start at y = y1 + 48 = 312 in a 320-tall box, so even the
  // unwrapped pair already ran 11 units past the bottom; grow by one line
  // plus one per extra wrapped line.
  const H = 320 + Math.max(0, footerLines1.length + footerLines2.length - 1) * 16;
  const all = [...testPoints, ...standardPoints];
  if (all.length === 0) {
    return <p className="text-sm text-muted">No CBR test in this result.</p>;
  }
  const maxLoad = Math.max(...all.map((p) => p.loadKN));
  const yAxis = niceAxis(maxLoad, 4);
  const x0 = 56;
  const x1 = 440;
  const y0 = 44;
  const y1 = 264;
  const xOf = (pen: number) => x0 + (pen / 5.5) * (x1 - x0);
  const yOf = (load: number) => y1 - (load / yAxis.max) * (y1 - y0);
  const line = (pts: { penetrationMm: number; loadKN: number }[]) =>
    pts.map((p) => `${xOf(p.penetrationMm).toFixed(1)},${yOf(p.loadKN).toFixed(1)}`).join(" ");
  const ariaLabel =
    `CBR load–penetration curve: test loads ${testPoints.map((p) => `${p.penetrationMm} mm: ${p.loadKN} kN`).join(", ")} ` +
    `against the standard crushed-rock loads ${(standardPoints[1]?.loadKN ?? 13.2)} kN at 2.5 mm and ${(standardPoints[2]?.loadKN ?? 20.0)} kN at 5.0 mm. ` +
    `CBR at 2.5 mm ${cbr25}%, at 5.0 mm ${cbr50}%; governing CBR ${governing}% (${governingAt}) — ${description}` +
    (mr != null ? `; resilient modulus ${mr} MPa.` : ". Resilient modulus withheld (CBR above 10).");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Load–penetration — test vs standard crushed rock
        </text>
        {/* gridlines + y ticks */}
        {yAxis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={16} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 16 ${(y0 + y1) / 2})`}>
          load (kN)
        </text>
        {/* x ticks */}
        {[0, 2.5, 5].map((pen) => (
          <text key={pen} x={xOf(pen)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {pen}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          penetration (mm)
        </text>
        {/* standard line */}
        <polyline points={line(standardPoints)} fill="none" stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
        {/* test line */}
        <polyline points={line(testPoints)} fill="none" stroke="var(--accent)" strokeWidth={2} />
        {testPoints.map((p) => (
          <g key={`t${p.penetrationMm}`}>
            <circle cx={xOf(p.penetrationMm)} cy={yOf(p.loadKN)} r={4} fill="var(--accent)" />
            <text x={Math.min(xOf(p.penetrationMm) + 8, W - 4 - svgTextWidth(`${p.loadKN} kN`, 10))} y={yOf(p.loadKN) - 6} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {p.loadKN} kN
            </text>
          </g>
        ))}
        {standardPoints
          .filter((p) => p.penetrationMm > 0)
          .map((p) => (
            <g key={`s${p.penetrationMm}`}>
              <circle cx={xOf(p.penetrationMm)} cy={yOf(p.loadKN)} r={4} fill="var(--surface)" stroke="var(--text-muted)" strokeWidth={1.5} />
              <text x={Math.min(xOf(p.penetrationMm) + 8, W - 4 - svgTextWidth(`${p.loadKN} kN (std)`, 10))} y={yOf(p.loadKN) + 12} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {p.loadKN} kN (std)
              </text>
            </g>
          ))}
        <SvgWrappedText lines={footerLines1} x={x0} y={y1 + 48} size={11} anchor="start" lineHeight={16} grow="down" />
        <SvgWrappedText lines={footerLines2} x={x0} y={y1 + 48 + footerLines1.length * 16} size={11} anchor="start" lineHeight={16} grow="down" />
        {/* legend */}
        <line x1={330} y1={52} x2={360} y2={52} stroke="var(--accent)" strokeWidth={2} />
        <text x={364} y={56} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>test</text>
        <line x1={330} y1={68} x2={360} y2={68} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={364} y={72} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>standard</text>
      </svg>
    </figure>
  );
}
