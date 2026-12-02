/**
 * FootingSection — a dependency-free SVG cross-section of a shallow footing
 * (module geotech.bearing_capacity): the ground line, the soil down to the
 * founding depth D_f, and the footing slab at the base, with B and D_f
 * dimensioned. Drawn from the plot payload only (B, D_f, L all engine
 * values, added to the plot dict in Dec 2026).
 *
 * The slab thickness is schematic — the engine gives B, D_f and L, not the
 * footing's structural depth — and the caption says so. One scale for B and
 * D_f, so the section reads true.
 */
const MONO = "JetBrains Mono, monospace";

export function FootingSection({
  method = "meyerhof",
  shape = "strip",
  mode = "capacity",
  B = 2.0,
  Df = 1.0,
  L = null,
  qUnit = "kPa",
  bUnit = "m",
  className,
}: {
  method?: string;
  shape?: string;
  mode?: string;
  B?: number;
  Df?: number | null;
  L?: number | null;
  qUnit?: string;
  bUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const df = Df ?? 0;
  if (df <= 0 || B <= 0) {
    return <p className="text-sm text-muted">No founding depth in this result.</p>;
  }
  const s = Math.min(300 / B, 170 / df);
  const x0 = 80;
  const soilW = B * s;
  const soilH = df * s;
  const topY = 52;
  const baseY = topY + soilH;
  const slabT = Math.max(12, soilH * 0.12);
  const planLabel =
    shape === "rectangular" && L != null
      ? `rectangular ${B} × ${L} ${bUnit}`
      : shape === "circular"
        ? `circular, ⌀ ${B} ${bUnit}`
        : shape === "square"
          ? `square ${B} × ${B} ${bUnit}`
          : `strip — per metre run`;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Footing section: ${planLabel}, founded ${df} ${bUnit} deep. The footing slab sits at the founding level.`}
      >
        {/* ground line */}
        <line x1={36} y1={topY} x2={W - 24} y2={topY} stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={36} y={topY - 8} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          ground level
        </text>

        {/* soil down to the founding level */}
        <rect
          x={x0}
          y={topY}
          width={soilW}
          height={soilH}
          fill="var(--accent)"
          fillOpacity={0.1}
          stroke="var(--border-strong)"
          strokeWidth={1.2}
        />
        {/* footing slab at the base (thickness schematic) */}
        <rect
          x={x0}
          y={baseY - slabT}
          width={soilW}
          height={slabT}
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        <text x={x0 + soilW / 2} y={baseY - slabT / 2 + 3} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          footing
        </text>

        {/* founding level */}
        <line x1={36} y1={baseY} x2={W - 24} y2={baseY} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={36} y={baseY + 14} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          founding level
        </text>

        {/* B dimension (top) */}
        <line x1={x0} y1={topY - 22} x2={x0 + soilW} y2={topY - 22} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={x0 + soilW / 2} y={topY - 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B = {B} {bUnit}
        </text>

        {/* Df dimension (left) */}
        <line x1={x0 - 22} y1={topY} x2={x0 - 22} y2={baseY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={x0 - 25} y1={topY} x2={x0 - 19} y2={topY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={x0 - 25} y1={baseY} x2={x0 - 19} y2={baseY} stroke="var(--text-faint)" strokeWidth={1} />
        <text
          x={x0 - 28}
          y={(topY + baseY) / 2}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x0 - 28} ${(topY + baseY) / 2})`}
        >
          D_f = {df} {bUnit}
        </text>

        {/* shape / method line */}
        <text x={x0} y={H - 8} fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {method} · {planLabel}
          {mode === "footing_size" ? " · required B" : ""}
        </text>
      </svg>
    </figure>
  );
}
