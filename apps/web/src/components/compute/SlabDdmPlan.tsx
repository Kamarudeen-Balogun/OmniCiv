/**
 * SlabDdmPlan — a dependency-free SVG plan of the Direct Design Method
 * design strip (module struct.rc_slab_ddm, ACI 318-19 §8.10): the strip
 * l2 wide over one end span and one interior span along l1, the columns
 * c1 × c2 at the span ends (x = 0, l1, 2·l1), the column strip b_col
 * centred across l2 with the middle strip b_mid beside it, and the five
 * total strip moments at their locations, each split into its column-
 * and middle-strip shares.
 *
 * Drawn from the plot payload only — all engine values. Only two spans
 * are drawn (end + interior) although the floor has spans_1 × spans_2 —
 * the DDM distribution repeats span by span, and the footer says so.
 * The interior support carries two totals (the end span's interior
 * negative and the interior span's negative), both shown at that
 * support.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function SlabDdmPlan({
  code = "ACI",
  l1 = 0,
  l2 = 0,
  ln = 0,
  c1 = 0,
  c2 = 0,
  spans1 = 0,
  spans2 = 0,
  bCol = 0,
  bMid = 0,
  h = 0,
  d = 0,
  unit = "mm",
  M0 = 0,
  moments = {},
  colMoments = {},
  midMoments = {},
  asReq = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  l1?: number;
  l2?: number;
  ln?: number;
  c1?: number;
  c2?: number;
  spans1?: number;
  spans2?: number;
  bCol?: number;
  bMid?: number;
  h?: number;
  d?: number;
  unit?: string;
  M0?: number;
  moments?: Record<string, number>;
  colMoments?: Record<string, number>;
  midMoments?: Record<string, number>;
  asReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  if (l1 <= 0 || l2 <= 0 || c1 <= 0) {
    return <p className="text-sm text-muted">No DDM design strip in this result.</p>;
  }
  const totalL = 2 * l1;
  const s = Math.min(340 / totalL, 180 / l2);
  const px = (x: number) => 60 + x * s;
  const sw = l2 * s;
  const cy = 175;
  const y0 = cy - sw / 2;
  const y1 = cy + sw / 2;
  const colW = bCol * s;
  const colY0 = cy - colW / 2;
  const fmt = (v: number | undefined) => (v == null ? "—" : `${v}`);
  const ariaLabel =
    `DDM design strip (ACI 318 §8.10): ${l2} ${unit} wide over an end span and an interior span of ` +
    `${l1} ${unit} each (clear span ${ln} ${unit}). Total static moment M_o = ${M0} kN·m; ` +
    `column strip ${bCol} ${unit}, middle strip ${bMid} ${unit}. Exterior negative ${fmt(moments.ext_neg)}, ` +
    `end-span positive ${fmt(moments.pos_end)}, interior negative ${fmt(moments.int_neg)} kN·m.`;
  // Moment callout positions along the strip.
  const callouts: { x: number; y: number; label: string; sub: string }[] = [
    {
      x: px(0),
      y: y0 - 8,
      label: `M_ext,neg ${fmt(moments.ext_neg)}`,
      sub: `col ${fmt(colMoments.ext_neg)} · mid ${fmt(midMoments.ext_neg)}`,
    },
    {
      x: px(l1 / 2),
      y: y1 + 16,
      label: `M_pos,end ${fmt(moments.pos_end)}`,
      sub: `col ${fmt(colMoments.pos_end)} · mid ${fmt(midMoments.pos_end)}`,
    },
    {
      x: px(l1),
      y: y0 - 8,
      label: `M_int,neg ${fmt(moments.int_neg)} / M_neg,int ${fmt(moments.neg_int)}`,
      sub: `col ${fmt(colMoments.int_neg)} / ${fmt(colMoments.neg_int)} · mid ${fmt(midMoments.int_neg)} / ${fmt(midMoments.neg_int)}`,
    },
    {
      x: px(l1 + l1 / 2),
      y: y1 + 16,
      label: `M_pos,int ${fmt(moments.pos_int)}`,
      sub: `col ${fmt(colMoments.pos_int)} · mid ${fmt(midMoments.pos_int)}`,
    },
  ];
  // Footer line 1 is 93 glyphs at 8.5px mono — 474 units, wider than the
  // 460 viewBox, so both ends were cut. Wrap both footers (line 2 fits
  // today but its values are dynamic) and grow the viewBox for the extra
  // lines.
  const FOOT1 = wrapSvgText(
    `ACI 318 §8.10 · M_o ${M0} kN·m · column strip ${bCol} · middle strip ${bMid} ${unit} · h ${h} · d ${d} ${unit}`,
    W - 16,
    8.5,
  );
  const FOOT2 = wrapSvgText(
    `two spans drawn of ${spans1} × ${spans2} in the floor · A_s ${asReq} mm² (governing) · U ${utilisation}`,
    W - 16,
    8.5,
  );
  const H = 360 + wrappedExtraHeight(FOOT1, 12) + wrappedExtraHeight(FOOT2, 12);
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* design strip outline */}
        <rect
          x={px(0)}
          y={y0}
          width={totalL * s}
          height={sw}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* column strip (centred) */}
        <rect x={px(0)} y={colY0} width={totalL * s} height={colW} fill="var(--accent)" fillOpacity={0.1} />
        <text x={px(totalL) - 6} y={colY0 + 12} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          column strip {bCol}
        </text>
        <text x={px(totalL) - 6} y={y0 + 12} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          middle strip
        </text>
        {/* columns at x = 0, l1, 2·l1 (centred on the span ends) */}
        {[0, l1, 2 * l1].map((x, i) => (
          <g key={i}>
            <rect
              x={px(x) - (c1 * s) / 2}
              y={cy - (c2 * s) / 2}
              width={c1 * s}
              height={c2 * s}
              fill="var(--surface)"
              stroke="var(--border-strong)"
              strokeWidth={2}
            />
            <text x={px(x)} y={cy + (c2 * s) / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {c1} × {c2}
            </text>
          </g>
        ))}
        {/* moment callouts */}
        {callouts.map((c, i) => (
          <g key={i}>
            <text x={c.x} y={c.y} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {c.label}
            </text>
            <text x={c.x} y={c.y + (c.y < cy ? -10 : 12)} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {c.sub}
            </text>
          </g>
        ))}
        {/* span dimensions */}
        <line x1={px(0)} y1={y0 - 34} x2={px(l1)} y2={y0 - 34} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={px(l1 / 2)} y={y0 - 38} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          end span l1 = {l1} (ln {ln})
        </text>
        <line x1={px(l1)} y1={y0 - 34} x2={px(2 * l1)} y2={y0 - 34} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={px(l1 + l1 / 2)} y={y0 - 38} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          interior span l1 = {l1}
        </text>
        {/* l2 dimension (left) */}
        <line x1={px(0) - 22} y1={y0} x2={px(0) - 22} y2={y1} stroke="var(--text-faint)" strokeWidth={1} />
        <text
          x={px(0) - 28}
          y={cy}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${px(0) - 28} ${cy})`}
        >
          l2 = {l2} {unit}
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
