/**
 * StressProfileDiagram — the stress distribution across a section
 * (struct.bending_stress, struct.shear_stress, struct.torsion), drawn
 * straight from the engine's sampled profile points — no curve is
 * fitted or smoothed in the frontend.
 *
 * Rectangular (bending, shear): the section on the left with its
 * neutral axis dashed, the distribution on the right against the same
 * vertical scale; x is y from the neutral axis, positive toward the
 * bottom fibre, so a sagging moment reads compression at the top and
 * tension at the bottom. Circular (torsion): the shaft cross-section
 * with a radius line, and τ against r as a triangle — zero at the
 * centre, τ_max at the surface. The stress axis is a display scale
 * (the maximum maps to ~0.75× the section depth); the numbers on it
 * are the engine's.
 */
const MONO = "JetBrains Mono, monospace";

export function StressProfileDiagram({
  distribution = "linear",
  shape = "rectangular",
  b = null,
  d = 0,
  moment = null,
  sigmaMax = null,
  V = null,
  tauAvg = null,
  tauMax = null,
  T = null,
  L = null,
  phiDeg = null,
  profile = [],
  lengthUnit = "mm",
  stressUnit = "MPa",
  momentUnit = "kN·m",
  forceUnit = "kN",
  className,
}: {
  distribution?: "linear" | "parabolic" | "radial";
  shape?: "rectangular" | "circular";
  b?: number | null;
  d?: number;
  moment?: number | null;
  sigmaMax?: number | null;
  V?: number | null;
  tauAvg?: number | null;
  tauMax?: number | null;
  T?: number | null;
  L?: number | null;
  phiDeg?: number | null;
  profile?: { x: number; value: number }[];
  lengthUnit?: string;
  stressUnit?: string;
  momentUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (d <= 0 || profile.length < 2) {
    return <p className="text-sm text-muted">No stress profile in this result.</p>;
  }
  const maxAbs = Math.max(...profile.map((q) => Math.abs(q.value)), 1e-9);
  const isRadial = distribution === "radial";
  const valueLabel = distribution === "linear" ? "σ" : "τ";
  const top = 70;
  const bot = 290;
  const midY = (top + bot) / 2;
  const halfH = (bot - top) / 2;
  // x (y from NA, or r) -> svg y. Rectangular: y = +d/2 is the bottom
  // fibre, so it draws at the bottom (svg y grows downward). Radial:
  // r = 0 at the bottom of the triangle, r = R at the top.
  const yOf = (x: number) => (isRadial ? bot - (x / (d / 2)) * halfH : midY + (x / (d / 2)) * halfH);
  // value -> svg x on the profile panel (zero line at zx).
  const zx = 215;
  const scale = 150 / maxAbs;
  const xOf = (v: number) => zx + v * scale;

  const poly = [
    `${zx},${yOf(profile[0].x)}`,
    ...profile.map((q) => `${xOf(q.value)},${yOf(q.x)}`),
    `${zx},${yOf(profile[profile.length - 1].x)}`,
  ].join(" ");

  const head =
    distribution === "linear"
      ? `Bending stress — M = ${moment} ${momentUnit}, σ_max = ${sigmaMax} ${stressUnit}`
      : distribution === "parabolic"
        ? `Shear stress — V = ${V} ${forceUnit}, τ_max = ${tauMax} ${stressUnit} (τ_avg = ${tauAvg} ${stressUnit})`
        : `Torsional shear — T = ${T} ${momentUnit}, τ_max = ${tauMax} ${stressUnit}, φ = ${phiDeg}° over L = ${L} ${lengthUnit === "m" ? "m" : lengthUnit}`;
  const ariaLabel =
    `${distribution} stress profile (${shape}): ` +
    (isRadial
      ? `shaft diameter ${d} mm, τ from 0 at the centre to ${tauMax} ${stressUnit} at the surface.`
      : `section ${b} × ${d} mm, profile from ${profile[0].value} to ${profile[profile.length - 1].value} ${stressUnit}.`);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={24} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {head}
        </text>
        {isRadial ? (
          <>
            {/* shaft cross-section */}
            <circle cx={110} cy={midY} r={halfH} fill="var(--accent)" fillOpacity={0.06} stroke="var(--border-strong)" strokeWidth={1.5} />
            <circle cx={110} cy={midY} r={2.5} fill="var(--text-muted)" />
            <line x1={110} y1={midY} x2={110 + halfH} y2={midY} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={110 + halfH / 2} y={midY - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              R = {d / 2} mm
            </text>
            <text x={110} y={bot + 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              d = {d} mm
            </text>
            <text x={110} y={bot + 42} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              τ = 0 at the centre
            </text>
          </>
        ) : (
          <>
            {/* section */}
            <rect x={60} y={top} width={100} height={bot - top} fill="var(--accent)" fillOpacity={0.06} stroke="var(--border-strong)" strokeWidth={1.5} />
            <line x1={60} y1={midY} x2={160} y2={midY} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
            <text x={168} y={midY + 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              NA
            </text>
            <text x={110} y={top - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
              b = {b} mm
            </text>
            <text x={44} y={midY} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }} transform={`rotate(-90 44 ${midY})`}>
              d = {d} mm
            </text>
          </>
        )}
        {/* zero line */}
        <line x1={zx} y1={top} x2={zx} y2={bot} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={zx} y={bot + 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {valueLabel} = 0
        </text>
        {/* profile polygon, drawn straight from the sampled points */}
        <polygon points={poly} fill="var(--accent)" fillOpacity={0.12} stroke="var(--accent)" strokeWidth={1.5} />
        {profile.map((q, i) => (
          <circle key={i} cx={xOf(q.value)} cy={yOf(q.x)} r={2} fill="var(--accent)" />
        ))}
        {/* end labels */}
        <text x={xOf(profile[0].value)} y={yOf(profile[0].x) - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {valueLabel} = {profile[0].value} {stressUnit}
        </text>
        <text x={xOf(profile[profile.length - 1].value)} y={yOf(profile[profile.length - 1].x) + 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {valueLabel} = {profile[profile.length - 1].value} {stressUnit}
        </text>
        <text x={zx + 75} y={top - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {isRadial ? "τ against radius r" : `${valueLabel} against depth y`}
        </text>
      </svg>
    </figure>
  );
}
