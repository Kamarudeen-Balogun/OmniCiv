/**
 * WindLoadDiagram — one rectangular face under wind (struct.wind_load),
 * in elevation: the B×H face with the uniform net windward pressure
 * pushing on it (arrows from the left) and the net leeward suction
 * pulling away on the right, plus the total force F_w as the resultant
 * arrow at the base. The reference pressure is evaluated at the roof
 * height and applied uniformly over the whole face — the module's own
 * assumption, so no pressure varies with height here.
 */
const MONO = "JetBrains Mono, monospace";

export function WindLoadDiagram({
  B = 0,
  H = 0,
  pWindward = 0,
  pLeeward = 0,
  fWind = 0,
  fExternal = 0,
  code = "ASCE7",
  lengthUnit = "m",
  pressureUnit = "kPa",
  forceUnit = "kN",
  className,
}: {
  B?: number;
  H?: number;
  pWindward?: number;
  pLeeward?: number;
  fWind?: number;
  fExternal?: number;
  code?: string;
  lengthUnit?: string;
  pressureUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  const Hh = 360;
  if (B <= 0 || H <= 0) {
    return <p className="text-sm text-muted">No wind load in this result.</p>;
  }
  const s = Math.min(280 / B, 160 / H);
  const fw = B * s;
  const fh = H * s;
  const x0 = 230 - fw / 2;
  const top = 240 - fh;
  const bot = 240;
  const mid = (top + bot) / 2;
  const rows = [0.25, 0.5, 0.75].map((f) => top + f * fh);
  const ariaLabel =
    `Wind on a ${B} × ${H} ${lengthUnit} face (${code}): windward pressure ` +
    `${pWindward} ${pressureUnit} pushing, leeward pressure ${pLeeward} ${pressureUnit} ` +
    `(suction), total force F_w = ${fWind} ${forceUnit} (external pressures alone ${fExternal} ${forceUnit}).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* windward push */}
        {rows.map((y) => (
          <g key={`w${y}`}>
            <line x1={x0 - 52} y1={y} x2={x0 - 6} y2={y} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x0 - 6},${y - 5} ${x0 - 6},${y + 5} ${x0 + 2},${y}`} fill="var(--accent)" />
          </g>
        ))}
        <text x={x0 - 56} y={top - 12} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          p_D = {pWindward} {pressureUnit}
        </text>
        {/* leeward suction */}
        {rows.map((y) => (
          <g key={`l${y}`}>
            <line x1={x0 + fw + 6} y1={y} x2={x0 + fw + 52} y2={y} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x0 + fw + 44},${y - 5} ${x0 + fw + 44},${y + 5} ${x0 + fw + 52},${y}`} fill="var(--accent)" />
          </g>
        ))}
        <text x={x0 + fw + 56} y={top - 12} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          p_E = {pLeeward} {pressureUnit}
        </text>

        {/* face */}
        <rect x={x0} y={top} width={fw} height={fh} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={x0 + fw / 2} y={mid + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          wind →
        </text>
        {/* ground */}
        <line x1={60} y1={bot} x2={400} y2={bot} stroke="var(--border-strong)" strokeWidth={2} />
        {/* resultant */}
        <line x1={x0 + fw / 2} y1={bot + 34} x2={x0 + fw / 2 + 64} y2={bot + 34} stroke="var(--accent)" strokeWidth={2} />
        <polygon points={`${x0 + fw / 2 + 56},${bot + 29} ${x0 + fw / 2 + 56},${bot + 39} ${x0 + fw / 2 + 66},${bot + 34}`} fill="var(--accent)" />
        <text x={x0 + fw / 2 + 32} y={bot + 58} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          F_w = {fWind} {forceUnit}
        </text>

        {/* dimensions */}
        <line x1={x0} y1={bot + 74} x2={x0 + fw} y2={bot + 74} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 + fw / 2} y={bot + 90} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          B = {B} {lengthUnit}
        </text>
        <line x1={x0 - 14} y1={top} x2={x0 - 14} y2={bot} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 - 22} y={mid} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 22} ${mid})`}>
          H = {H} {lengthUnit}
        </text>
        <text x={230} y={30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {code} · uniform pressure over the face (reference pressure at roof height)
        </text>
      </svg>
    </figure>
  );
}
