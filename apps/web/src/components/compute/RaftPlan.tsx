/**
 * RaftPlan — a dependency-free SVG plan view of a rigid raft foundation
 * (module struct.raft_foundation): the raft outline B×L, the governing
 * column drawn at the corner its edge distances describe (face edge_B
 * from one edge, edge_L from the adjacent edge — the loaded corner,
 * where q_max acts), the one-way shear sections at d from the face, and
 * the punching perimeter at the code's offset — BS 8110 1.5d
 * (square-cornered), EC2 2d (rounded corners of radius 2d), ACI d/2
 * (square-cornered).
 *
 * Drawn from the plot payload only — all engine values. A one-way
 * section that falls outside the raft (edge − d ≤ 0) is omitted, never
 * drawn as if it were there. The punching rectangle is drawn at its
 * computed size even where it leaves the raft edge — the check treats
 * the governing column as interior (full perimeters), and the caption
 * says so. No other column is drawn: the module carries no column grid,
 * and interior spans are not checked. One scale for B and L, so the plan
 * reads true.
 */
import { wrapSvgText, wrappedExtraHeight, svgTextWidth, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function RaftPlan({
  code = "BS8110",
  mode = "design",
  B = 0,
  L = 0,
  bc = 0,
  hc = 0,
  d = 0,
  h = null,
  unit = "mm",
  edgeB = 0,
  edgeL = 0,
  onewayOffset = 0,
  onewayInsideB = true,
  onewayInsideL = true,
  punchOffset = 0,
  punchPerimeter = 0,
  punchCornerRadius = 0,
  punchWidth = 0,
  punchLength = 0,
  qAvg = 0,
  qMax = 0,
  qMin = 0,
  mB = 0,
  mL = 0,
  asReq = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  mode?: string;
  B?: number;
  L?: number;
  bc?: number;
  hc?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  edgeB?: number;
  edgeL?: number;
  onewayOffset?: number;
  onewayInsideB?: boolean;
  onewayInsideL?: boolean;
  punchOffset?: number;
  punchPerimeter?: number;
  punchCornerRadius?: number;
  punchWidth?: number;
  punchLength?: number;
  qAvg?: number;
  qMax?: number;
  qMin?: number;
  mB?: number;
  mL?: number;
  asReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  if (B <= 0 || L <= 0 || bc <= 0 || hc <= 0) {
    return <p className="text-sm text-muted">No raft plan in this result.</p>;
  }
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const punchSymbol = code === "ACI" ? "b₀" : "u₁";
  const offsetText = code === "EC2" ? "2d" : code === "ACI" ? "d/2" : "1.5d";
  const punchWord = code === "EC2" ? "control perimeter" : code === "ACI" ? "critical perimeter" : "punching perimeter";
  const s = Math.min(250 / B, 250 / L);
  const fw = B * s;
  const fl = L * s;
  const cx = 230;
  const cy = 175;
  const x0 = cx - fw / 2;
  const y0 = cy - fl / 2;
  // Governing column at the loaded (top-left) corner: its faces sit
  // edge_B / edge_L from the raft edges.
  const colL = x0 + edgeB * s;
  const colT = y0 + edgeL * s;
  const cw = bc * s;
  const ch = hc * s;
  const colCx = colL + cw / 2;
  const colCy = colT + ch / 2;
  const pw = punchWidth * s;
  const pl = punchLength * s;
  const pr = punchCornerRadius * s;
  const ow = onewayOffset * s;
  const showOneway = onewayInsideB || onewayInsideL;
  const ariaLabel =
    `Raft plan (${codeLabel}): ${B} by ${L} ${unit} raft, governing column ${bc} by ${hc} ${unit} ` +
    `at the loaded corner (faces ${edgeB} and ${edgeL} ${unit} from the edges). ` +
    `Bearing pressure q from ${qMin} to ${qMax} kPa (average ${qAvg}); edge-strip moments ` +
    `M ${mB} (B) and ${mL} (L) kN·m/m; ` +
    (showOneway
      ? `one-way shear section at ${onewayOffset} ${unit} from the face; `
      : `the one-way shear section at ${onewayOffset} ${unit} from the face falls outside the raft; `) +
    `${punchWord} ${punchSymbol} = ${punchPerimeter} ${unit} at ${offsetText} from the face.`;
  // Punching-perimeter label goes to the right of the perimeter, not above
  // it: above it the label ran into q_max and the rotated edge-distance
  // label (audit overlaps up to 459). Clamped so it stays in the viewBox.
  const punchLabel = `${punchWord} ${punchSymbol} = ${punchPerimeter} ${unit}`;
  const punchLabelX = Math.min(colCx + pw / 2 + 6, W - svgTextWidth(punchLabel, 8.5) - 4);
  // Both footers are 106 glyphs at 8.5px mono — 541 units, wider than the
  // 460 viewBox, so they were cut at both edges. Wrap them and grow the
  // viewBox for the extra lines.
  const FOOT1 = wrapSvgText(
    `${codeLabel} · raft ${B} × ${L} ${unit} · d = ${d} ${unit}${h != null ? ` · h = ${h} ${unit}` : ""} · q_avg ${qAvg} kPa · M ${mB}/${mL} kN·m/m${mode === "check" ? " · given raft" : ""}`,
    W - 16,
    8.5,
  );
  const FOOT2 = wrapSvgText(
    `bending at the column face · one-way shear at d from the face · punching at ${offsetText} · A_s ${asReq} mm²/m · U ${utilisation}`,
    W - 16,
    8.5,
  );
  const H = 360 + wrappedExtraHeight(FOOT1, 12) + wrappedExtraHeight(FOOT2, 12);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* raft outline */}
        <rect
          x={x0}
          y={y0}
          width={fw}
          height={fl}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* bearing pressures: q_max at the loaded corner, q_min opposite */}
        <text x={x0 + 6} y={y0 + 12} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          q_max {qMax} kPa
        </text>
        <text x={x0 + fw - 6} y={y0 + fl - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          q_min {qMin} kPa
        </text>

        {/* punching perimeter (dashed, code offset, rounded corners for EC2) */}
        <rect
          x={colCx - pw / 2}
          y={colCy - pl / 2}
          width={pw}
          height={pl}
          rx={pr}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.5}
          strokeDasharray="6 3"
        />
        <text x={punchLabelX} y={colCy} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {punchLabel}
        </text>

        {/* one-way shear sections at d from the face, towards the edge */}
        {onewayInsideB && (
          <line x1={colL - ow} y1={colT} x2={colL - ow} y2={colT + ch} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
        )}
        {onewayInsideL && (
          <line x1={colL} y1={colT - ow} x2={colL + cw} y2={colT - ow} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
        )}
        {showOneway && (
          <text x={cx} y={y0 + fl + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            one-way shear at d = {onewayOffset} {unit} from the face
          </text>
        )}

        {/* governing column — its faces are the bending sections */}
        <rect
          x={colL}
          y={colT}
          width={cw}
          height={ch}
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth={2}
        />
        <text x={colCx} y={colCy + ch / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          column {bc} × {hc}
        </text>

        {/* edge distances */}
        <text x={colCx} y={y0 - 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          edge {edgeB}
        </text>
        <text
          x={x0 - 28}
          y={colCy}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x0 - 28} ${colCy})`}
        >
          edge {edgeL}
        </text>

        {/* B dimension (top) */}
        <line x1={x0} y1={y0 - 22} x2={x0 + fw} y2={y0 - 22} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={y0 - 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B = {B} {unit}
        </text>
        {/* L dimension (left) */}
        <line x1={x0 - 22} y1={y0} x2={x0 - 22} y2={y0 + fl} stroke="var(--text-faint)" strokeWidth={1} />
        <text
          x={x0 - 28}
          y={cy}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x0 - 28} ${cy})`}
        >
          L = {L} {unit}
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
