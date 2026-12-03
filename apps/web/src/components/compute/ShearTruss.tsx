import { SvgLabel } from "./SvgLabel";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

/**
 * ShearTruss — a dependency-free SVG of the shear model of an RC beam
 * (module struct.rc_beam_shear). Shows the section reduced to a truss over the
 * lever arm z: a compression chord (top) and tension chord (bottom) z apart, the
 * inclined concrete struts at angle θ (EC2 variable-strut-inclination truss;
 * fixed 45° panels for the ACI V_c + V_s model — its V_s term carries d, not
 * z·cot θ, i.e. the 45° truss), and the vertical shear links acting as the
 * truss ties. BS 8110 has no strut angle: the diagonals are drawn at 45° as a
 * schematic only, and no angle is labelled for it. A caption strip carries the
 * governing numbers — strut angle θ where one exists, resistance V_Rd (and
 * demand V_Ed in design mode) and the link intensity A_sw/s.
 *
 * Pure presentation of engine output — θ (EC2/ACI only), V_Rd and A_sw/s are
 * all solved in Python. Defaults render the EC2 golden example (b_w = 300,
 * d = 500, θ = 21.8°, V_Rd = 400 kN, A_sw/s = 0.8178 mm²/mm).
 */
export function ShearTruss({
  code = "EC2",
  shape = "rectangular",
  bw = 300,
  d = 500,
  z = 450,
  thetaDeg = 21.8,
  VRd = 400,
  VEd = 400,
  aswS = 0.8178,
  mode = "links",
  lengthUnit = "mm",
  forceUnit = "kN",
  className,
}: {
  code?: string;
  shape?: string;
  bw?: number;
  d?: number;
  z?: number;
  thetaDeg?: number | null;
  VRd?: number | null;
  VEd?: number | null;
  aswS?: number | null;
  mode?: string;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 360;

  // Truss panel geometry. The compression (top) and tension (bottom) chords span
  // the drawing width; the struts run between them at the strut angle θ. ACI has
  // no variable strut, so it is drawn at 45°. BS 8110 has no strut angle at all,
  // so its diagonals are the same 45° schematic, with no angle labelled.
  const left = 40;
  const right = W - 40;
  const topY = 46;
  const botY = 150;
  const chordLen = right - left;

  // Caption strip (start-anchored at `left`): the single line ran 302 units
  // wide and the audit reads it at y = 0 (it does not apply the <g>
  // translate), so render it directly and wrap it inside the viewBox.
  const CAPTION =
    `${code === "ACI" ? "φV_n" : "V_Rd"} = ${(VRd ?? 0).toFixed(0)} ${forceUnit}` +
    `${mode === "links" && VEd != null ? `  (V_Ed = ${VEd.toFixed(0)})` : ""}` +
    `${aswS != null ? `   ·   A_sw/s = ${aswS.toFixed(4)} mm²/mm` : ""}`;
  const CAP_LINES = wrapSvgText(CAPTION, W - left - 8, 9);
  const H = 210 + wrappedExtraHeight(CAP_LINES, 13);

  // Strut inclination — how far along a chord one strut advances for the depth z.
  const theta = thetaDeg != null ? thetaDeg : 45;
  const cot = 1 / Math.tan((theta * Math.PI) / 180);
  // horizontal advance of one strut over the panel depth (px), clamped so a very
  // flat strut still yields a few visible panels.
  const depthPx = botY - topY;
  const advance = Math.max(28, Math.min(chordLen / 2.2, depthPx * cot));

  // Build alternating struts (compression diagonals) + ties (vertical links).
  const struts: { x1: number; x2: number }[] = [];
  const ties: number[] = [];
  let cx = left;
  let up = true; // strut goes from bottom→top when up
  let guard = 0;
  while (cx < right - 2 && guard < 24) {
    const nx = Math.min(cx + advance, right);
    struts.push(up ? { x1: cx, x2: nx } : { x1: cx, x2: nx });
    if (nx < right) ties.push(nx);
    cx = nx;
    up = !up;
    guard += 1;
  }

  const strutColor = "var(--primary)";
  const tieColor = "var(--accent)";

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={
          code === "BS8110"
            ? `Shear model (${code}): shear resistance V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`
            : `Shear truss model (${code}): strut angle θ = ${theta.toFixed(1)}°, shear resistance V_Rd = ${(VRd ?? 0).toFixed(0)} ${forceUnit}`
        }
      >
        {/* ── Chords ──────────────────────────────────────────────────────── */}
        {/* compression chord (top) */}
        <line x1={left} y1={topY} x2={right} y2={topY} stroke="var(--text)" strokeWidth={2.4} />
        <text x={left} y={topY - 8} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          compression chord
        </text>
        {/* tension chord (bottom) — the longitudinal tension steel */}
        <line x1={left} y1={botY} x2={right} y2={botY} stroke={tieColor} strokeWidth={2.4} />
        <text x={left} y={botY + 15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}>
          tension chord (longitudinal steel)
        </text>

        {/* ── Concrete struts (inclined compression) ──────────────────────── */}
        {struts.map((s, i) => {
          const bottomToTop = i % 2 === 0;
          const [xa, ya, xb, yb] = bottomToTop
            ? [s.x1, botY, s.x2, topY]
            : [s.x1, topY, s.x2, botY];
          return (
            <line
              key={`s${i}`}
              x1={xa}
              y1={ya}
              x2={xb}
              y2={yb}
              stroke={strutColor}
              strokeWidth={2}
              strokeOpacity={0.7}
            />
          );
        })}

        {/* ── Vertical link ties ──────────────────────────────────────────── */}
        {ties.map((tx, i) => (
          <g key={`t${i}`}>
            <line x1={tx} y1={topY} x2={tx} y2={botY} stroke={tieColor} strokeWidth={1.6} strokeDasharray="3 2" />
            {/* arrowheads marking the tie carrying tension */}
            <polygon points={`${tx},${topY} ${tx - 2.6},${topY + 6} ${tx + 2.6},${topY + 6}`} fill={tieColor} />
            <polygon points={`${tx},${botY} ${tx - 2.6},${botY - 6} ${tx + 2.6},${botY - 6}`} fill={tieColor} />
          </g>
        ))}

        {/* strut angle θ marker at the first strut base (EC2 only — never for
            BS 8110, which has no strut angle; the thetaDeg != null gate alone
            would not be enough if a caller ever passed one) */}
        {thetaDeg != null && code !== "BS8110" ? (
          <>
            <path
              d={`M ${left + 22} ${botY} A 22 22 0 0 0 ${left + 22 * Math.cos((theta * Math.PI) / 180)} ${botY - 22 * Math.sin((theta * Math.PI) / 180)}`}
              fill="none"
              stroke="var(--text-faint)"
              strokeWidth={1}
            />
            <SvgLabel x={left + 27} y={botY - 8} anchor="start" base="θ" tail={` = ${theta.toFixed(1)}°`} fill="var(--text-muted)" size={8.5} mono />
          </>
        ) : code === "BS8110" ? null : (
          <text x={left + 6} y={botY - 8} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
            45° panels
          </text>
        )}

        {/* lever-arm z dimension on the right */}
        <line x1={right + 14} y1={topY} x2={right + 14} y2={botY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={right + 11} y1={topY} x2={right + 17} y2={topY} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={right + 11} y1={botY} x2={right + 17} y2={botY} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={right + 20} y={(topY + botY) / 2} fill="var(--text-muted)" transform={`rotate(-90 ${right + 20} ${(topY + botY) / 2})`} textAnchor="middle" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
          z = {z.toFixed(0)}
        </text>

        {/* code badge */}
        <text x={W - 6} y={16} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: "JetBrains Mono, monospace" }}>
          {code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2"} · {shape} · b_w = {bw} {lengthUnit}
        </text>

        {/* ── Caption strip — the governing numbers ───────────────────────── */}
        <SvgWrappedText lines={CAP_LINES} x={left} y={H - 8} size={9} anchor="start" lineHeight={13} grow="up" />
      </svg>
    </figure>
  );
}
