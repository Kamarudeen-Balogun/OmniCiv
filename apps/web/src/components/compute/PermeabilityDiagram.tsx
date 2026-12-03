/**
 * PermeabilityDiagram — the permeability test in section
 * (geotech.permeability). Constant-head: the specimen under the head
 * difference h with the collected volume V; falling-head: the
 * standpipe with the head falling h1 → h2. Hazen: no test was run, so
 * the figure is the D10 position on the 0.1–3.0 mm range the estimate
 * is stated for. Widths are fixed for legibility (the specimen is a
 * thin cylinder next to a tall head) — only heights are to scale.
 * Drawn from the plot payload only.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function PermeabilityDiagram({
  mode = "constant_head",
  kMs = 0,
  kCmS = 0,
  band = "",
  lengthMm,
  diameterMm,
  timeS,
  volumeCm3,
  headMm,
  standpipeDiameterMm,
  h1Mm,
  h2Mm,
  d10Mm,
  hazenC,
  className,
}: {
  mode?: string;
  kMs?: number;
  kCmS?: number;
  band?: string;
  lengthMm?: number | null;
  diameterMm?: number | null;
  timeS?: number | null;
  volumeCm3?: number | null;
  headMm?: number | null;
  standpipeDiameterMm?: number | null;
  h1Mm?: number | null;
  h2Mm?: number | null;
  d10Mm?: number | null;
  hazenC?: number | null;
  className?: string;
}) {
  const W = 460;
  const H = 360;

  if (mode === "hazen") {
    // Log scale over the stated Hazen range, 0.1–3.0 mm.
    const x0 = 60;
    const x1 = 400;
    const lo = Math.log10(0.1);
    const hi = Math.log10(3.0);
    const xOf = (d: number) => x0 + ((Math.log10(d) - lo) / (hi - lo)) * (x1 - x0);
    const d10 = d10Mm ?? 0;
    const mx = d10 > 0 ? xOf(d10) : x0;
    const ticks = [0.1, 0.2, 0.5, 1.0, 2.0, 3.0];
    const ariaLabel =
      `Hazen estimate: D10 = ${d10} mm on the stated 0.1–3.0 mm range, ` +
      `k = ${kCmS} cm/s (${kMs} m/s) — ${band}. An estimate from the grading curve, not a laboratory test.`;
    return (
      <figure className={className}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
          <text x={230} y={30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            Hazen estimate — D10 on its stated range (log scale)
          </text>
          {/* scale bar */}
          <rect x={x0} y={150} width={x1 - x0} height={26} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={xOf(t)} y1={150} x2={xOf(t)} y2={182} stroke="var(--text-muted)" strokeWidth={1} />
              <text x={xOf(t)} y={198} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {t}
              </text>
            </g>
          ))}
          <text x={230} y={216} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            D10 (mm) — Hazen applies only to clean, fairly uniform sands, 0.1–3.0 mm
          </text>
          {/* D10 marker */}
          <line x1={mx} y1={132} x2={mx} y2={176} stroke="var(--accent)" strokeWidth={2} />
          <polygon points={`${mx},${132} ${mx - 6},${120} ${mx + 6},${120}`} fill="var(--accent)" />
          <text x={mx} y={110} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            D10 = {d10} mm
          </text>
          <text x={230} y={260} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            k ≈ C·D10² = {hazenC}·({d10 / 10} cm)² = {kCmS} cm/s = {kMs} m/s
          </text>
          <text x={230} y={282} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
            {band}
          </text>
          <text x={230} y={310} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            ESTIMATE — confirm with a head test where the value matters
          </text>
        </svg>
      </figure>
    );
  }

  // Head-test modes: heights to one vertical scale; widths fixed.
  const L = lengthMm ?? 0;
  const headTop = mode === "falling_head" ? (h1Mm ?? 0) : (headMm ?? 0);
  const total = L + headTop;
  if (!(L > 0) || !(total > 0)) {
    return <p className="text-sm text-muted">No permeability test in this result.</p>;
  }
  const s = 190 / total; // px per mm of height
  const specTop = 300 - L * s; // specimen top (outlet level)
  const specBot = 300;
  const specX0 = 185;
  const specX1 = 275; // specimen width fixed at 90 px
  const waterTop = 300 - total * s;
  const standX0 = 215;
  const standX1 = 245; // standpipe width fixed at 30 px
  const kText =
    mode === "constant_head"
      ? `k = V·L/(A·h·t) = ${kCmS} cm/s = ${kMs} m/s`
      : `k = (a·L/(A·t))·ln(h1/h2) = ${kCmS} cm/s = ${kMs} m/s`;
  // Footer wraps to the viewBox width and the box grows for the extra lines;
  // the last baseline sits extra lines below 348 so the first line stays at
  // 348, clear of the outlet label at y = 332.
  const footerLines = wrapSvgText(`${kText} — ${band}`, W - 16, 11);
  const footerExtra = wrappedExtraHeight(footerLines, 15);
  const headH = H + footerExtra;
  const ariaLabel =
    mode === "constant_head"
      ? `Constant-head test: specimen ${L} mm long, diameter ${diameterMm} mm, head difference ${headMm} mm, ` +
        `${volumeCm3} cm³ collected in ${timeS} s; k = ${kMs} m/s — ${band}.`
      : `Falling-head test: specimen ${L} mm long, diameter ${diameterMm} mm, standpipe diameter ` +
        `${standpipeDiameterMm} mm, head falling ${h1Mm} → ${h2Mm} mm in ${timeS} s; k = ${kMs} m/s — ${band}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${headH}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {mode === "constant_head" ? "Constant-head test (Darcy)" : "Falling-head test"}
        </text>
        {mode === "constant_head" ? (
          <>
            {/* head reservoir: water from the head level down to the specimen top */}
            <rect x={specX0} y={waterTop} width={specX1 - specX0} height={specTop - waterTop} fill="var(--accent)" fillOpacity={0.15} stroke="var(--accent)" strokeWidth={1} />
            <text x={specX1 + 10} y={waterTop + 12} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              head h = {headMm} mm
            </text>
            <line x1={specX0 - 8} y1={waterTop} x2={specX1 + 8} y2={waterTop} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
          </>
        ) : (
          <>
            {/* standpipe above the specimen, h1 level at top, h2 level marked */}
            <rect x={standX0} y={waterTop} width={standX1 - standX0} height={specTop - waterTop} fill="var(--accent)" fillOpacity={0.15} stroke="var(--accent)" strokeWidth={1} />
            <line x1={standX0 - 8} y1={waterTop} x2={standX1 + 8} y2={waterTop} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={standX1 + 10} y={waterTop + 12} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              h1 = {h1Mm} mm
            </text>
            <line x1={standX0 - 8} y1={300 - ((h2Mm ?? 0) + L) * s} x2={standX1 + 8} y2={300 - ((h2Mm ?? 0) + L) * s} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={standX1 + 10} y={300 - ((h2Mm ?? 0) + L) * s + 4} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              h2 = {h2Mm} mm
            </text>
            <text x={(standX0 + standX1) / 2} y={waterTop - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              standpipe ⌀ {standpipeDiameterMm} mm
            </text>
          </>
        )}
        {/* specimen */}
        <rect x={specX0} y={specTop} width={specX1 - specX0} height={L * s} fill="rgb(183,121,31)" fillOpacity={0.25} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={(specX0 + specX1) / 2} y={(specTop + specBot) / 2 - 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          specimen
        </text>
        <text x={(specX0 + specX1) / 2} y={(specTop + specBot) / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          L = {L} mm · ⌀ {diameterMm} mm
        </text>
        {/* flow arrows through the specimen */}
        {[0.3, 0.5, 0.7].map((f) => {
          const y = specTop + f * L * s;
          return (
            <g key={f}>
              <line x1={(specX0 + specX1) / 2} y1={y - 8} x2={(specX0 + specX1) / 2} y2={y + 8} stroke="var(--accent)" strokeWidth={1.5} />
              <polygon points={`${(specX0 + specX1) / 2},${y + 8} ${(specX0 + specX1) / 2 - 4},${y + 2} ${(specX0 + specX1) / 2 + 4},${y + 2}`} fill="var(--accent)" />
            </g>
          );
        })}
        {/* outlet */}
        <line x1={(specX0 + specX1) / 2} y1={specBot} x2={(specX0 + specX1) / 2} y2={specBot + 16} stroke="var(--text-muted)" strokeWidth={1.5} />
        <text x={(specX0 + specX1) / 2} y={specBot + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {mode === "constant_head" ? `V = ${volumeCm3} cm³ in t = ${timeS} s` : `t = ${timeS} s for h1 → h2`}
        </text>
        <SvgWrappedText lines={footerLines} x={230} y={348 + footerExtra} size={11} anchor="middle" lineHeight={15} grow="up" />
      </svg>
    </figure>
  );
}
