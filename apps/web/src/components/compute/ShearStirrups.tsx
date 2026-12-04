import { SvgLabel } from "./SvgLabel";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

/**
 * ShearStirrups — a dependency-free SVG of the BS 8110 shear model
 * (module struct.rc_beam_shear, code = "BS8110"): the beam elevation
 * with vertical links at spacing s over the effective depth d. BS 8110
 * has no truss — no strut angle θ, no lever arm z — so nothing diagonal
 * is drawn: the concrete carries v_c (Table 3.8) and the links V_s, and
 * V_Rd = V_c + V_s (capped at V_Rd,max). The spacing s is the value the
 * engine ships: the input spacing in capacity mode, or the display
 * spacing (2-leg H10 links, A_sw 157 mm², at s = 157 / (A_sw/s)) in
 * design mode — the design solves only A_sw/s, so no spacing exists to
 * draw, and the caption says the link size is a display choice. The
 * drawn pitch follows s/d (clamped so a very close spacing still reads)
 * along a representative length; the payload carries no beam length.
 * A caption strip carries the governing numbers — V_Rd with its V_c +
 * V_s composition, the link intensity A_sw/s, and the spacing s (flagged
 * when it exceeds the §3.4.5.5 maximum 0.75d).
 *
 * Pure presentation of engine output — v_c, V_c, V_s, V_Rd, A_sw/s and
 * s are all solved in Python. Defaults render the BS 8110 capacity
 * golden (b_w = 300, d = 450, links 157 mm² @ 200 mm → V_Rd = 247.65 kN,
 * V_c = 93.28, V_s = 154.37).
 */
export function ShearStirrups({
  code = "BS8110",
  shape = "rectangular",
  bw = 300,
  d = 450,
  VRd = 247.65,
  VEd = null,
  aswS = 0.785,
  vc = 0.6909,
  Vc = 93.28,
  Vs = 154.37,
  VRdMax = 675,
  s = 200,
  sSource = "input",
  asw = 157,
  sMax = 337.5,
  sExceedsMax = false,
  mode = "capacity",
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  code?: string;
  shape?: string;
  bw?: number;
  d?: number;
  VRd?: number | null;
  VEd?: number | null;
  aswS?: number | null;
  vc?: number | null;
  Vc?: number | null;
  Vs?: number | null;
  VRdMax?: number | null;
  s?: number | null;
  sSource?: string;
  asw?: number | null;
  sMax?: number;
  sExceedsMax?: boolean;
  mode?: string;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 360;

  // Beam elevation: the web outline, depth d, between the two chord
  // lines — top (compression) and bottom (tension steel, d below the
  // top). The stirrups stand vertically between them.
  const left = 40;
  const right = W - 40;
  const topY = 46;
  const botY = 150;
  const depthPx = botY - topY;

  // Drawn stirrup pitch follows the true s/d ratio, clamped so a very
  // close spacing (design golden: s/d = 0.23) still reads as separate
  // links and a wide one still fits several links in the frame.
  const pitch = s != null && d > 0 ? Math.max(28, Math.min(64, (depthPx * s) / d)) : 40;
  const stirrups: number[] = [];
  let sx = left + pitch / 2;
  let guard = 0;
  while (sx < right - 2 && guard < 12) {
    stirrups.push(sx);
    sx += pitch;
    guard += 1;
  }

  // Caption strip (start-anchored at `left`): the governing numbers.
  // The same wrap rules as ShearTruss — render directly, wrap inside
  // the viewBox, grow the height for extra lines.
  const CAPTION =
    `V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}` +
    `${mode === "links" && VEd != null ? `  (V_Ed = ${VEd.toFixed(0)})` : ""}` +
    `${Vc != null && Vs != null ? `  = V_c ${Vc.toFixed(0)} + V_s ${Vs.toFixed(0)}` : ""}` +
    `${aswS != null ? `   ·   A_sw/s = ${aswS.toFixed(4)} mm²/mm` : ""}` +
    `${s != null ? `   ·   s = ${s.toFixed(0)} ${lengthUnit}${sExceedsMax ? " (> 0.75d)" : ""}` : ""}`;
  const CAP_LINES = wrapSvgText(CAPTION, W - left - 8, 9);
  // 216 (not the truss's 210): the s dimension drops to botY + 38, so
  // the caption strip needs the extra 6 units to clear it on two lines.
  const H = 216 + wrappedExtraHeight(CAP_LINES, 13);

  const linkColor = "var(--accent)";
  const steelColor = "var(--accent)";

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Shear stirrups (BS 8110): links at s = ${s != null ? s.toFixed(0) : "?"} ${lengthUnit}, shear resistance V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`}
      >
        {/* ── Web outline ─────────────────────────────────────────────── */}
        <rect x={left} y={topY} width={right - left} height={depthPx} fill="none" stroke="var(--text)" strokeWidth={1.6} />
        {/* compression zone (top) */}
        <line x1={left} y1={topY} x2={right} y2={topY} stroke="var(--text)" strokeWidth={2.4} />
        <text x={left} y={topY - 8} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          compression zone (concrete v_c{vc != null ? ` = ${vc.toFixed(4)}` : ""})
        </text>
        {/* tension steel (bottom) — the longitudinal steel A_sl */}
        <line x1={left} y1={botY} x2={right} y2={botY} stroke={steelColor} strokeWidth={2.4} />
        {[left + 14, (left + right) / 2, right - 14].map((cx) => (
          <circle key={cx} cx={cx} cy={botY} r={3} fill="var(--surface)" stroke={steelColor} strokeWidth={1.6} />
        ))}
        <text x={left} y={botY + 15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          tension steel (longitudinal steel)
        </text>

        {/* ── Vertical links (stirrups) at spacing s ──────────────────── */}
        {stirrups.map((tx, i) => (
          <g key={`st${i}`}>
            {/* the link: a vertical leg with top and bottom hooks */}
            <line x1={tx} y1={topY} x2={tx} y2={botY} stroke={linkColor} strokeWidth={1.8} />
            <line x1={tx - 5} y1={topY} x2={tx + 5} y2={topY} stroke={linkColor} strokeWidth={1.8} />
            <line x1={tx - 5} y1={botY} x2={tx + 5} y2={botY} stroke={linkColor} strokeWidth={1.8} />
          </g>
        ))}
        {/* link label on the second stirrup, clear of the dimension line */}
        {stirrups.length > 1 ? (
          <SvgLabel x={stirrups[1]} y={topY + 22} anchor="middle" base="link" tail={`  A_sw = ${asw != null ? asw.toFixed(0) : "?"} mm²`} fill="var(--text-muted)" size={8.5} mono />
        ) : null}

        {/* ── Spacing s dimension (first pitch, below the beam) ─────────
            The tension-steel label sits at botY + 15, so the dimension
            line drops to botY + 34 with its label above it — no overlap. */}
        {stirrups.length > 1 && s != null ? (
          <g>
            <line x1={stirrups[0]} y1={botY + 34} x2={stirrups[1]} y2={botY + 34} stroke="var(--text-faint)" strokeWidth={1} />
            <line x1={stirrups[0]} y1={botY + 30} x2={stirrups[0]} y2={botY + 38} stroke="var(--text-faint)" strokeWidth={1} />
            <line x1={stirrups[1]} y1={botY + 30} x2={stirrups[1]} y2={botY + 38} stroke="var(--text-faint)" strokeWidth={1} />
            <text x={(stirrups[0] + stirrups[1]) / 2} y={botY + 30} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
              s = {s.toFixed(0)} {lengthUnit}
              {sSource === "display" ? " (display)" : ""}
            </text>
          </g>
        ) : null}

        {/* effective-depth d dimension on the right */}
        <line x1={right + 14} y1={topY} x2={right + 14} y2={botY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={right + 11} y1={topY} x2={right + 17} y2={topY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={right + 11} y1={botY} x2={right + 17} y2={botY} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={right + 20} y={(topY + botY) / 2} fill="var(--text-muted)" transform={`rotate(-90 ${right + 20} ${(topY + botY) / 2})`} textAnchor="middle" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
          d = {d.toFixed(0)}
        </text>

        {/* code badge */}
        <text x={W - 6} y={16} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
          BS 8110 · {shape} · b_w = {bw} {lengthUnit}
        </text>

        {/* ── Caption strip — the governing numbers ───────────────────────── */}
        <SvgWrappedText lines={CAP_LINES} x={left} y={H - 8} size={9} anchor="start" lineHeight={13} grow="up" />
      </svg>
    </figure>
  );
}
