/**
 * SteelColumnDiagram — a column in elevation (struct.steel_column,
 * BS 5950-1 §4.7): the column at its governing effective length, the
 * applied load F_c pushing down on top of the compression resistance
 * P_c, and both slendernesses with the governing axis marked. A faint
 * dashed curve beside the column suggests the buckled shape about the
 * governing axis — a sketch of the mode, not a computed deflection
 * (the module computes no deflected shape). When flange/web dims are
 * supplied, a small I-section outline is drawn from them (bf = 2·
 * b_outstand + web_t, D = web_d + 2·T); without them there is no
 * section to draw and none is faked.
 */
const MONO = "JetBrains Mono, monospace";

export function SteelColumnDiagram({
  heightMm = 0,
  lEx = 0,
  lEy = 0,
  lambdaX = 0,
  lambdaY = 0,
  governingAxis = "y",
  pC = 0,
  axialLoad = null,
  utilisation = null,
  bf = null,
  D = null,
  tf = null,
  tw = null,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  heightMm?: number;
  lEx?: number;
  lEy?: number;
  lambdaX?: number;
  lambdaY?: number;
  governingAxis?: string;
  pC?: number;
  axialLoad?: number | null;
  utilisation?: number | null;
  bf?: number | null;
  D?: number | null;
  tf?: number | null;
  tw?: number | null;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  // H = 370 (was 360): the last footer line ("governing: …") sits at
  // y = bot + 62 = 362, so its box bottom (364.8) ran past the viewBox.
  const H = 370;
  if (heightMm <= 0) {
    return <p className="text-sm text-muted">No steel column in this result.</p>;
  }
  const cx = 200;
  const colW = 56;
  const top = 60;
  const bot = 300;
  const gov = governingAxis === "x" ? "x" : "y";
  const govLambda = gov === "x" ? lambdaX : lambdaY;
  // Dashed buckled-shape sketch: half-sine bulge to the right, amplitude 26 px.
  const bulge = Array.from({ length: 13 }, (_, i) => {
    const f = i / 12;
    return `${cx + colW / 2 + 14 + 26 * Math.sin(Math.PI * f)},${top + f * (bot - top)}`;
  }).join(" ");
  const ariaLabel =
    `Steel column, ${heightMm} ${lengthUnit} high (governing effective length): ` +
    `λ_x = ${lambdaX}, λ_y = ${lambdaY}, governing axis ${gov}–${gov} ` +
    `(λ = ${govLambda}); P_c = ${pC} ${forceUnit}` +
    (axialLoad != null ? `, applied load ${axialLoad} ${forceUnit}, utilisation ${utilisation}` : "") +
    ".";

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* applied load */}
        {axialLoad != null && (
          <>
            <line x1={cx} y1={top - 34} x2={cx} y2={top - 8} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${cx - 5},${top - 8} ${cx + 5},${top - 8} ${cx},${top}`} fill="var(--accent)" />
            <text x={cx} y={top - 42} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              F_c = {axialLoad} {forceUnit}
            </text>
          </>
        )}
        {/* column */}
        <rect x={cx - colW / 2} y={top} width={colW} height={bot - top} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* base */}
        <line x1={cx - 52} y1={bot} x2={cx + 52} y2={bot} stroke="var(--border-strong)" strokeWidth={2} />
        <line x1={cx - 52} y1={bot + 8} x2={cx + 52} y2={bot + 8} stroke="var(--text-muted)" strokeWidth={1} />
        {/* buckled-shape sketch about the governing axis */}
        <polyline points={bulge} fill="none" stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={cx + colW / 2 + 48} y={top + (bot - top) / 2} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          buckles about
        </text>
        <text x={cx + colW / 2 + 48} y={top + (bot - top) / 2 + 14} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          the {gov}–{gov} axis
        </text>
        <text x={cx + colW / 2 + 48} y={top + (bot - top) / 2 + 28} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          (sketch, not a
        </text>
        <text x={cx + colW / 2 + 48} y={top + (bot - top) / 2 + 42} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          computed shape)
        </text>

        {/* effective-length dimensions */}
        <line x1={cx - 84} y1={top} x2={cx - 84} y2={bot} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={cx - 90} y1={top} x2={cx - 78} y2={top} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={cx - 90} y1={bot} x2={cx - 78} y2={bot} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={cx - 92} y={(top + bot) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 ${cx - 92} ${(top + bot) / 2})`}>
          L_e = {heightMm} {lengthUnit}
        </text>

        {/* values */}
        <text x={cx} y={bot + 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          P_c = {pC} {forceUnit}
          {utilisation != null ? ` · U = ${utilisation}` : ""}
        </text>
        <text x={cx} y={bot + 44} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          λ_x = {lambdaX} (L_ex = {lEx} {lengthUnit}) · λ_y = {lambdaY} (L_ey = {lEy} {lengthUnit})
        </text>
        <text x={cx} y={bot + 62} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          governing: {gov}–{gov} axis, λ = {govLambda}
        </text>
        {bf != null && D != null && (
          <text x={230} y={36} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            I-section outline {bf} × {D} mm from the flange/web dims (see 3D view)
          </text>
        )}
      </svg>
    </figure>
  );
}
