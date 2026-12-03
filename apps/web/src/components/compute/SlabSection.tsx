/**
 * SlabSection — a dependency-free SVG longitudinal section of a one-way
 * solid RC slab (module struct.rc_slab), drawn as the 1 m strip the
 * module designs: effective span L, the support condition, the span
 * (sagging) and support (hogging) moments, the main steel at the
 * effective depth d, the distribution steel, the shear at the support
 * and the required depth.
 *
 * Drawn from the plot payload only — all engine values. The slab depth
 * is exaggerated for legibility (a 4000 × 210 strip drawn true to scale
 * would be a 16 px line) and the footer says so; the span is to scale.
 * The punching column, when supplied, is carried for the caption only:
 * its position along the span is not an input, so no column is drawn.
 * Support glyphs: pin / roller for simply supported, a hatched block
 * for a continuous (fixed) end, a hatched block at the wall for a
 * cantilever.
 */
const MONO = "JetBrains Mono, monospace";

const SUPPORT_LABEL: Record<string, string> = {
  simply_supported: "simply supported",
  one_end_continuous: "one end continuous (propped cantilever)",
  both_ends_continuous: "both ends continuous (fixed–fixed)",
  cantilever: "cantilever",
};

function SupportGlyph({ x, y, kind }: { x: number; y: number; kind: "pin" | "roller" | "fixed" }) {
  if (kind === "fixed") {
    return (
      <g>
        <rect x={x - 14} y={y} width={28} height={26} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={1.5} />
        <line x1={x - 14} y1={y + 8} x2={x + 14} y2={y + 8} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={x - 14} y1={y + 17} x2={x + 14} y2={y + 17} stroke="var(--text-faint)" strokeWidth={1} />
      </g>
    );
  }
  return (
    <g>
      <polygon points={`${x - 12},${y + 16} ${x + 12},${y + 16} ${x},${y}`} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={1.5} />
      {kind === "roller" && <line x1={x - 14} y1={y + 20} x2={x + 14} y2={y + 20} stroke="var(--border-strong)" strokeWidth={1.5} />}
    </g>
  );
}

export function SlabSection({
  code = "BS8110",
  mode = "design",
  support = "simply_supported",
  L = 0,
  w = 0,
  d = 0,
  h = null,
  unit = "mm",
  mSpan = 0,
  mSup = 0,
  asReq = 0,
  asDist = null,
  vEd = 0,
  vRd = 0,
  dReq = 0,
  column = null,
  utilisation = 0,
  className,
}: {
  code?: string;
  mode?: string;
  support?: string;
  L?: number;
  w?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  mSpan?: number;
  mSup?: number;
  asReq?: number;
  asDist?: number | null;
  vEd?: number;
  vRd?: number;
  dReq?: number;
  column?: { N: number; bc: number; hc: number } | null;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (L <= 0 || d <= 0) {
    return <p className="text-sm text-muted">No slab section in this result.</p>;
  }
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const supportLabel = SUPPORT_LABEL[support] ?? support;
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;
  const x0 = 60;
  const x1 = 400;
  const top = 150;
  const slabH = 44; // exaggerated depth — disclosed in the footer
  const base = top + slabH;
  const dY = top + (d / depth) * slabH;
  const midX = (x0 + x1) / 2;
  const leftKind: "pin" | "roller" | "fixed" =
    support === "cantilever" || support === "both_ends_continuous" ? "fixed" : "pin";
  const rightKind: "pin" | "roller" | "fixed" =
    support === "cantilever"
      ? "fixed" // drawn as "free" below — replaced by nothing
      : support === "both_ends_continuous" || support === "one_end_continuous"
        ? "fixed"
        : "roller";
  const ariaLabel =
    `One-way slab section (${codeLabel}, ${supportLabel}): span ${L} ${unit}, load ${w} kN/m², ` +
    `effective depth ${d} ${unit}` +
    (hasH ? `, overall depth ${h} ${unit}` : `, no overall depth supplied`) +
    `. Span moment ${mSpan} kN·m/m, support moment ${mSup} kN·m/m, required steel ${asReq} mm²/m, ` +
    `shear ${vEd} kN/m, required depth ${dReq} ${unit}.`;
  const arrows = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => x0 + (x1 - x0) * f);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* uniform load arrows */}
        {arrows.map((ax) => (
          <g key={ax}>
            <line x1={ax} y1={top - 34} x2={ax} y2={top - 10} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${ax - 4},${top - 12} ${ax + 4},${top - 12} ${ax},${top - 5}`} fill="var(--accent)" />
          </g>
        ))}
        <text x={midX} y={top - 40} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          w = {w} kN/m²
        </text>

        {/* slab strip */}
        <rect
          x={x0}
          y={top}
          width={x1 - x0}
          height={slabH}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* main steel at the effective depth (bottom steel) */}
        <line x1={x0} y1={dY} x2={x1} y2={dY} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={x1 - 6} y={dY - 4} textAnchor="end" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          A_s {asReq}
        </text>
        {/* top steel at the supports, only where a support moment exists */}
        {mSup > 0 && (
          <>
            <line x1={x0} y1={top + 6} x2={x0 + 60} y2={top + 6} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="6 3" />
            <line x1={x1 - 60} y1={top + 6} x2={x1} y2={top + 6} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="6 3" />
          </>
        )}
        {/* d dimension */}
        <text x={x0 - 8} y={dY + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          d {d}
        </text>

        {/* supports */}
        <SupportGlyph x={x0} y={base} kind={leftKind} />
        {support !== "cantilever" && <SupportGlyph x={x1} y={base} kind={rightKind} />}
        {support === "cantilever" && (
          <text x={x1 + 6} y={base + 3} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            free
          </text>
        )}

        {/* span moment (sagging, midspan) */}
        {mSpan > 0 && (
          <text x={midX} y={base + 34} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            M_span {mSpan} kN·m/m (sagging)
          </text>
        )}
        {/* support moment (hogging) */}
        {mSup > 0 && (
          <text x={midX} y={top - 52} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            M_sup {mSup} kN·m/m (hogging)
          </text>
        )}
        {/* shear at the support */}
        <text x={midX} y={base + 50} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          V = {vEd} kN/m (V_Rd {vRd})
        </text>

        {/* L dimension (top) */}
        <line x1={x0} y1={top - 62} x2={x1} y2={top - 62} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={midX} y={top - 66} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          L = {L} {unit}
        </text>
        {/* depth label (right) */}
        <text
          x={x1 + 34}
          y={(top + base) / 2}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x1 + 34} ${(top + base) / 2})`}
        >
          {hasH ? `h = ${h}` : `d = ${d}`} {unit} (depth exaggerated)
        </text>

        <text x={W / 2} y={H - 24} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {codeLabel} · {supportLabel} · 1 m strip · d_req {dReq} {unit}
          {asDist != null ? ` · A_s,trans ${asDist} mm²/m` : ""} · U {utilisation}
          {mode === "check" ? " · given slab" : ""}
        </text>
        <text x={W / 2} y={H - 8} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          depth exaggerated for legibility · span to scale
          {column ? ` · punching checked at a ${column.bc} × ${column.hc} column (${column.N} kN, position not drawn)` : ""}
        </text>
      </svg>
    </figure>
  );
}
