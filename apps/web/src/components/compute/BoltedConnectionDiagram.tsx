/**
 * BoltedConnectionDiagram — the plate in plan (struct.steel_bolted_connection):
 * two lines of two bolts (two across the width at gauge p2, rows at pitch
 * p1), with the end/edge distances and pitch dimensioned. The hole
 * circles are drawn at d0 with the bolt shank at d inside them. The
 * layout is the module's own assumption — an odd bolt count carries no
 * plot at all. Every number is the run's own.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function BoltedConnectionDiagram({
  nBolts = 0,
  rows = 0,
  d = 0,
  d0 = 0,
  t = 0,
  b = 0,
  e1 = 0,
  e2 = 0,
  p1 = 0,
  p2 = 0,
  lengthMm = 0,
  fVRd = 0,
  fBRd = 0,
  fRd = 0,
  governing = "",
  memberResistance = null,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  nBolts?: number;
  rows?: number;
  d?: number;
  d0?: number;
  t?: number;
  b?: number;
  e1?: number;
  e2?: number;
  p1?: number;
  p2?: number;
  lengthMm?: number;
  fVRd?: number;
  fBRd?: number;
  fRd?: number;
  governing?: string;
  memberResistance?: number | null;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  // Both footers are centred single lines ~528/541 units wide in a 460
  // viewBox, so both ends were cut. Wrap them centred (maxWidth W − 16)
  // and grow the height for the extra lines; the first footer line keeps
  // its original baseline (bot + 26) and the second keeps its 18-unit gap
  // after the first block, with the original 26-unit bottom margin.
  const FOOT1 = wrapSvgText(
    `F_Rd = ${fRd} ${forceUnit} (${governing} governs) · F_v,Rd = ${fVRd} ${forceUnit}/bolt · F_b,Rd = ${fBRd} ${forceUnit}/bolt`,
    W - 16,
    11,
  );
  const FOOT2 = wrapSvgText(
    `plate ${lengthMm} × ${b} × ${t} ${lengthUnit} · d = ${d} mm in d₀ = ${d0} mm holes` +
      `${memberResistance != null ? ` · member N_t,Rd = ${memberResistance} ${forceUnit}` : ""}`,
    W - 16,
    11,
  );
  if (lengthMm <= 0 || b <= 0 || rows < 1) {
    return <p className="text-sm text-muted">No bolted connection in this result.</p>;
  }
  const s = Math.min(300 / lengthMm, 220 / b);
  const pw = lengthMm * s;
  const ph = b * s;
  const x0 = 230 - pw / 2;
  const top = 70;
  const bot = top + ph;
  // ViewBox height follows the plate bottom so the wrapped footers keep
  // their original baselines (first line bot + 26, 18-unit block gap,
  // 26-unit bottom margin) whatever the plate size is.
  const H = bot + 70 + wrappedExtraHeight(FOOT1, 15) + wrappedExtraHeight(FOOT2, 15);
  const mid = (top + bot) / 2;
  const xs = Array.from({ length: rows }, (_, i) => x0 + (e1 + i * p1) * s);
  const ys = [top + e2 * s, top + (b - e2) * s];
  const holeR = Math.max((d0 * s) / 2, 5);
  const boltR = Math.max((d * s) / 2, 3.5);
  const ariaLabel =
    `Bolted connection, plate ${lengthMm} × ${b} mm, ${nBolts} bolts in ${rows} rows of two ` +
    `(gauge p2 = ${p2} mm, pitch p1 = ${p1} mm, end distance e1 = ${e1} mm, edge distance ` +
    `e2 = ${e2} mm); shear ${fVRd} ${forceUnit} per bolt, bearing ${fBRd} ${forceUnit} per bolt, ` +
    `group resistance ${fRd} ${forceUnit} (${governing} governs).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* plate */}
        <rect x={x0} y={top} width={pw} height={ph} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* bolts: hole at d0, shank at d */}
        {xs.flatMap((x, i) =>
          ys.map((y, j) => (
            <g key={`${i}-${j}`}>
              <circle cx={x} cy={y} r={holeR} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth={1.5} />
              <circle cx={x} cy={y} r={boltR} fill="var(--accent)" fillOpacity={0.35} stroke="var(--accent)" strokeWidth={1} />
            </g>
          )),
        )}
        {/* pull arrow on the right edge */}
        <line x1={x0 + pw} y1={mid} x2={x0 + pw + 30} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
        <polygon points={`${x0 + pw + 30},${mid - 5} ${x0 + pw + 30},${mid + 5} ${x0 + pw + 38},${mid}`} fill="var(--accent)" />
        <text x={x0 + pw + 19} y={mid - 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          F_Rd
        </text>

        {/* dimensions: e1, p1 along the top; e2, p2 on the left */}
        <line x1={x0} y1={top - 22} x2={xs[0]} y2={top - 22} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={(x0 + xs[0]) / 2} y={top - 28} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          e1 = {e1}
        </text>
        {rows > 1 && (
          <>
            <line x1={xs[0]} y1={top - 22} x2={xs[rows - 1]} y2={top - 22} stroke="var(--text-muted)" strokeWidth={1} />
            <text x={(xs[0] + xs[rows - 1]) / 2} y={top - 28} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              p1 = {p1}
            </text>
          </>
        )}
        <line x1={x0 - 22} y1={top} x2={x0 - 22} y2={ys[0]} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 - 28} y={(top + ys[0]) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 28} ${(top + ys[0]) / 2})`}>
          e2 = {e2}
        </text>
        <line x1={x0 - 22} y1={ys[0]} x2={x0 - 22} y2={ys[1]} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 - 28} y={(ys[0] + ys[1]) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 28} ${(ys[0] + ys[1]) / 2})`}>
          p2 = {p2}
        </text>

        {/* values */}
        <SvgWrappedText
          lines={FOOT1}
          x={230}
          y={bot + 26 + wrappedExtraHeight(FOOT1, 15)}
          size={11}
          lineHeight={15}
          grow="up"
        />
        <SvgWrappedText
          lines={FOOT2}
          x={230}
          y={bot + 26 + wrappedExtraHeight(FOOT1, 15) + 18 + wrappedExtraHeight(FOOT2, 15)}
          size={11}
          lineHeight={15}
          grow="up"
        />
      </svg>
    </figure>
  );
}
