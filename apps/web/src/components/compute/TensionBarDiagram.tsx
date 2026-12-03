/**
 * TensionBarDiagram — a flat bar in tension with one line of holes
 * (struct.steel_tension), in plan: pull arrows at both ends, the holes
 * across the width at the critical cross-section, and the net-section
 * line dashed through the hole centres. The bar length is NOT an input
 * — the diagram draws a nominal length of 3× the width, stated under
 * the bar — and the holes are evenly spaced across the width (hole
 * spacing is not an input either). Every number on the diagram is the
 * run's own.
 */
const MONO = "JetBrains Mono, monospace";

export function TensionBarDiagram({
  b = 0,
  t = 0,
  nHoles = 0,
  d0 = 0,
  A = 0,
  ANet = 0,
  ntRd = 0,
  governing = "",
  lengthMm = 0,
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  b?: number;
  t?: number;
  nHoles?: number;
  d0?: number;
  A?: number;
  ANet?: number;
  ntRd?: number;
  governing?: string;
  lengthMm?: number;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  if (b <= 0 || lengthMm <= 0) {
    return <p className="text-sm text-muted">No tension bar in this result.</p>;
  }
  const s = Math.min(340 / lengthMm, 130 / b);
  const bw = lengthMm * s;
  const bh = b * s;
  const x0 = 230 - bw / 2;
  const top = 120 - bh / 2;
  const bot = top + bh;
  const mid = (top + bot) / 2;
  const holeR = Math.max((d0 * s) / 2, 4);
  const holes = Array.from({ length: nHoles }, (_, i) => ({
    x: x0 + bw / 2,
    y: top + ((i + 0.5) / nHoles) * bh,
  }));
  const ariaLabel =
    `Flat bar in tension: ${b} mm wide, ${t} mm thick, ${nHoles} holes of ` +
    `${d0} mm across the width; gross area ${A} mm², net area ${ANet} mm²; ` +
    `design tension resistance ${ntRd} ${forceUnit} (${governing} governs). ` +
    `Bar length ${lengthMm} ${lengthUnit} is a nominal display length (3× the width).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* pull arrows */}
        <line x1={x0} y1={mid} x2={x0 - 34} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
        <polygon points={`${x0 - 34},${mid - 5} ${x0 - 34},${mid + 5} ${x0 - 42},${mid}`} fill="var(--accent)" />
        <line x1={x0 + bw} y1={mid} x2={x0 + bw + 34} y2={mid} stroke="var(--accent)" strokeWidth={1.5} />
        <polygon points={`${x0 + bw + 34},${mid - 5} ${x0 + bw + 34},${mid + 5} ${x0 + bw + 42},${mid}`} fill="var(--accent)" />
        <text x={x0 - 22} y={top - 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          N
        </text>
        <text x={x0 + bw + 22} y={top - 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          N
        </text>

        {/* bar */}
        <rect x={x0} y={top} width={bw} height={bh} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* net-section line through the hole centres */}
        {nHoles > 0 && (
          <line x1={x0 + bw / 2} y1={top - 12} x2={x0 + bw / 2} y2={bot + 12} stroke="var(--accent)" strokeWidth={1.25} strokeDasharray="4 3" />
        )}
        {holes.map((h, i) => (
          <circle key={i} cx={h.x} cy={h.y} r={holeR} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth={1.5} />
        ))}
        <text x={x0 + bw / 2} y={top - 20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          net section
        </text>
        <text x={x0 + bw / 2} y={bot + 30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          A_net = {ANet} mm² · N_t,Rd = {ntRd} {forceUnit} ({governing} governs)
        </text>

        {/* dimensions */}
        <line x1={x0} y1={bot + 48} x2={x0 + bw} y2={bot + 48} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={x0} y1={bot + 42} x2={x0} y2={bot + 54} stroke="var(--text-muted)" strokeWidth={1} />
        <line x1={x0 + bw} y1={bot + 42} x2={x0 + bw} y2={bot + 54} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 + bw / 2} y={bot + 66} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          L = {lengthMm} {lengthUnit} (nominal, 3×b) · b = {b} mm · t = {t} mm · d₀ = {d0} mm
        </text>
        <text x={230} y={36} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          A = {A} mm² · holes evenly spaced across the width (spacing not an input)
        </text>
      </svg>
    </figure>
  );
}
