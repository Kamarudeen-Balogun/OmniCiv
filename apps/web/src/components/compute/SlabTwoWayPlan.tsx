/**
 * SlabTwoWayPlan — a dependency-free SVG plan of a two-way solid RC
 * slab panel (module struct.rc_slab_two_way, BS 8110-1 Tables 3.13/3.14):
 * the l_x × l_y panel, the middle strips (central 3/4 of the width each
 * way, §3.5.3.5 — the moments apply to the middle strips only), and the
 * four middle-strip moments: support hogging at the continuous edges
 * and span sagging at midspan, in both directions.
 *
 * Drawn from the plot payload only — all engine values. A zero support
 * moment means no continuous edge in that direction (the table shows
 * "—"), so no support callout is drawn there. The edge condition is
 * named, not drawn edge by edge: the coefficients do not say which of
 * the two short (or long) edges is the discontinuous one, so drawing
 * one specific edge as discontinuous would invent it.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

const EDGE_LABEL: Record<string, string> = {
  interior: "interior panel — four edges continuous",
  simply_supported: "simply supported panel — four edges discontinuous",
  one_short_edge_discontinuous: "one short edge discontinuous",
  one_long_edge_discontinuous: "one long edge discontinuous",
  two_adjacent_edges_discontinuous: "two adjacent edges discontinuous",
  two_short_edges_discontinuous: "two short edges discontinuous",
  two_long_edges_discontinuous: "two long edges discontinuous",
  three_edges_discontinuous_one_long_continuous: "three edges discontinuous (one long edge continuous)",
  three_edges_discontinuous_one_short_continuous: "three edges discontinuous (one short edge continuous)",
  four_edges_discontinuous: "four edges discontinuous",
};

export function SlabTwoWayPlan({
  code = "BS8110",
  edge = "interior",
  lx = 0,
  ly = 0,
  d = 0,
  dy = 0,
  h = null,
  unit = "mm",
  mSxSup = 0,
  mSxSpan = 0,
  mSySup = 0,
  mSySpan = 0,
  asxReq = 0,
  asyReq = 0,
  vEd = 0,
  vRd = 0,
  dReq = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  edge?: string;
  lx?: number;
  ly?: number;
  d?: number;
  dy?: number;
  h?: number | null;
  unit?: string;
  mSxSup?: number;
  mSxSpan?: number;
  mSySup?: number;
  mSySpan?: number;
  asxReq?: number;
  asyReq?: number;
  vEd?: number;
  vRd?: number;
  dReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  if (lx <= 0 || ly <= 0 || d <= 0) {
    return <p className="text-sm text-muted">No two-way slab panel in this result.</p>;
  }
  const edgeLabel = EDGE_LABEL[edge] ?? edge.replaceAll("_", " ");
  const s = Math.min(280 / lx, 230 / ly);
  const pw = lx * s;
  const ph = ly * s;
  const cx = 230;
  const cy = 170;
  const x0 = cx - pw / 2;
  const y0 = cy - ph / 2;
  // Middle strips: central 3/4 each way (§3.5.3.5).
  const midX0 = x0 + pw / 8;
  const midX1 = x0 + (pw * 7) / 8;
  const midY0 = y0 + ph / 8;
  const midY1 = y0 + (ph * 7) / 8;
  const ariaLabel =
    `Two-way slab panel (${edgeLabel}): ${lx} by ${ly} ${unit}, effective depth ${d} ${unit}. ` +
    `Short-span moments: support ${mSxSup}, span ${mSxSpan} kN·m/m; long-span moments: support ` +
    `${mSySup}, span ${mSySpan} kN·m/m. Required steel ${asxReq} (short) and ${asyReq} (long) mm²/m.`;
  // Both footers are wider than the 460 viewBox (line 1: 106 glyphs, 541
  // units; line 2: 92 glyphs, 469 units), so both ends were cut. Wrap them
  // and grow the viewBox for the extra lines.
  const FOOT1 = wrapSvgText(
    `BS 8110 · ${edgeLabel} · d = ${d} ${unit}${dy !== d ? ` · d_y = ${dy} ${unit}` : ""}${h != null ? ` · h = ${h} ${unit}` : ""} · A_sx ${asxReq} · A_sy ${asyReq} mm²/m`,
    W - 16,
    8.5,
  );
  const FOOT2 = wrapSvgText(
    `moments are middle-strip moments (kN·m/m) · V ${vEd} (V_Rd ${vRd}) kN/m · d_req ${dReq} ${unit} · U ${utilisation}`,
    W - 16,
    8.5,
  );
  const H = 360 + wrappedExtraHeight(FOOT1, 12) + wrappedExtraHeight(FOOT2, 12);
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* panel outline */}
        <rect
          x={x0}
          y={y0}
          width={pw}
          height={ph}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* middle strips (central 3/4 each way) */}
        <rect x={midX0} y={y0} width={midX1 - midX0} height={ph} fill="var(--accent)" fillOpacity={0.08} />
        <rect x={x0} y={midY0} width={pw} height={midY1 - midY0} fill="var(--accent)" fillOpacity={0.08} />
        <text x={cx} y={midY0 - 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          middle strip (3/4)
        </text>

        {/* span moments at midspan */}
        <text x={cx} y={cy - 4} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          m_sx,span {mSxSpan}
        </text>
        <text x={cx} y={cy + 12} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          m_sy,span {mSySpan}
        </text>
        {/* support moments at the continuous edges (zero = no continuous edge there) */}
        {mSxSup > 0 && (
          <>
            <text x={x0 + 6} y={cy} fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              m_sx,sup {mSxSup}
            </text>
            <text x={x0 + pw - 6} y={cy} textAnchor="end" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              m_sx,sup {mSxSup}
            </text>
          </>
        )}
        {mSySup > 0 && (
          <>
            <text x={cx} y={y0 + 12} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              m_sy,sup {mSySup}
            </text>
            <text x={cx} y={y0 + ph - 6} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              m_sy,sup {mSySup}
            </text>
          </>
        )}
        {/* edge strips (outer 1/8) */}
        <text x={x0 + pw / 16} y={y0 + ph - 6} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          edge 1/8
        </text>

        {/* lx dimension (top) */}
        <line x1={x0} y1={y0 - 22} x2={x0 + pw} y2={y0 - 22} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={y0 - 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          l_x = {lx} {unit}
        </text>
        {/* ly dimension (left) */}
        <line x1={x0 - 22} y1={y0} x2={x0 - 22} y2={y0 + ph} stroke="var(--text-faint)" strokeWidth={1} />
        <text
          x={x0 - 28}
          y={cy}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x0 - 28} ${cy})`}
        >
          l_y = {ly} {unit}
        </text>

        <SvgWrappedText
          lines={FOOT1}
          x={W / 2}
          y={H - 8 - FOOT2.length * 12}
          size={8.5}
          fill="var(--text-faint)"
          lineHeight={12}
          grow="up"
        />
        <SvgWrappedText lines={FOOT2} x={W / 2} y={H - 8} size={8.5} fill="var(--text-faint)" lineHeight={12} grow="up" />
      </svg>
    </figure>
  );
}
