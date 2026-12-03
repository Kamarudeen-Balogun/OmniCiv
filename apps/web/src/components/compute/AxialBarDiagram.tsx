/**
 * AxialBarDiagram — a bar in tension or compression (struct.axial_stress),
 * drawn from the plot payload only: the load P as arrows at both ends
 * (outward for tension, inward for compression), the uniform stress σ
 * across the bar, and the extension/shortening δ. The deformed outline
 * is dashed and drawn exaggerated — δ is millimetres against a bar of
 * metres, so it would be invisible at true scale — and is labelled as
 * such. The bar's section shape is not an input (only its area A), so
 * no section is drawn here at all; the 3D view carries the schematic
 * square of side √A.
 */
const MONO = "JetBrains Mono, monospace";

export function AxialBarDiagram({
  P = 0,
  A = 0,
  E = 0,
  L = 0,
  sigma = 0,
  epsilon = 0,
  delta = 0,
  tension = true,
  lengthUnit = "m",
  forceUnit = "kN",
  stressUnit = "MPa",
  className,
}: {
  P?: number;
  A?: number;
  E?: number;
  L?: number;
  sigma?: number;
  epsilon?: number;
  delta?: number;
  tension?: boolean;
  lengthUnit?: string;
  forceUnit?: string;
  stressUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  if (L <= 0 || A <= 0) {
    return <p className="text-sm text-muted">No axial bar in this result.</p>;
  }
  const x0 = 80;
  const x1 = 380;
  const top = 130;
  const bot = 170;
  const mid = (top + bot) / 2;
  const load = Math.abs(P);
  const dir = tension ? "tension" : "compression";
  // The deformed outline is exaggerated: 28 px either way, labelled.
  const defl = tension ? 28 : -28;
  const ariaLabel =
    `Axial bar (${dir}): P = ${P} ${forceUnit}, A = ${A} mm², E = ${E} GPa, ` +
    `L = ${L} ${lengthUnit}; uniform stress σ = ${sigma} ${stressUnit}, ` +
    `strain ε = ${epsilon}, extension δ = ${delta} mm.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* load arrows: outward for tension, inward for compression */}
        {tension ? (
          <>
            <line x1={x0} y1={mid} x2={x0 - 34} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x0 - 34},${mid - 5} ${x0 - 34},${mid + 5} ${x0 - 42},${mid}`} fill="var(--accent)" />
            <line x1={x1} y1={mid} x2={x1 + 34} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x1 + 34},${mid - 5} ${x1 + 34},${mid + 5} ${x1 + 42},${mid}`} fill="var(--accent)" />
          </>
        ) : (
          <>
            <line x1={x0 - 42} y1={mid} x2={x0} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x0 - 8},${mid - 5} ${x0 - 8},${mid + 5} ${x0},${mid}`} fill="var(--accent)" />
            <line x1={x1 + 42} y1={mid} x2={x1} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${x1 + 8},${mid - 5} ${x1 + 8},${mid + 5} ${x1},${mid}`} fill="var(--accent)" />
          </>
        )}
        <text x={x0 - 22} y={top - 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          P = {load} {forceUnit}
        </text>
        <text x={x1 + 22} y={top - 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          P = {load} {forceUnit}
        </text>
        <text x={(x0 + x1) / 2} y={top - 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {dir}
        </text>

        {/* bar */}
        <rect x={x0} y={top} width={x1 - x0} height={bot - top} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* deformed outline, dashed and exaggerated */}
        <rect
          x={tension ? x1 : x1 + defl}
          y={top}
          width={Math.abs(defl)}
          height={bot - top}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.25}
          strokeDasharray="4 3"
        />
        <text x={x1 + (tension ? 14 : -14)} y={bot + 34} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          δ = {delta} mm
        </text>
        <text x={x1 + (tension ? 14 : -14)} y={bot + 48} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          (drawn exaggerated)
        </text>

        {/* uniform stress callout */}
        <text x={(x0 + x1) / 2} y={mid + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          σ = {sigma} {stressUnit} (uniform)
        </text>

        {/* length dimension */}
        <line x1={x0} y1={bot + 64} x2={x1} y2={bot + 64} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={x0} y1={bot + 58} x2={x0} y2={bot + 70} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={x1} y1={bot + 58} x2={x1} y2={bot + 70} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={(x0 + x1) / 2} y={bot + 82} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          L = {L} {lengthUnit} · A = {A} mm² · E = {E} GPa · ε = {epsilon}
        </text>
      </svg>
    </figure>
  );
}
