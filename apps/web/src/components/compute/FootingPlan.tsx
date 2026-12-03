/**
 * FootingPlan — a dependency-free SVG plan view of a pad footing (module
 * struct.pad_footing): the footing outline B×L, the column, the bending
 * section at the column face (the column outline itself), the one-way shear
 * section at d from the face (dashed lines across the footing), and the
 * punching perimeter at the code's offset — BS 8110 1.5d (square-cornered),
 * EC2 2d (rounded corners of radius 2d), ACI d/2 (square-cornered).
 *
 * Drawn from the plot payload only (B, L, column, d, the code's punching
 * offset and perimeter, the one-way inside flags — all engine values).
 * A one-way section that falls outside the footing (short cantilever,
 * l_v = l_c − d ≤ 0) is omitted, never drawn as if it were there. The
 * punching rectangle is drawn at its computed size even where it leaves
 * the footing edge — the check uses the full computed perimeter, and the
 * caption says so. One scale for B and L, so the plan reads true.
 */
const MONO = "JetBrains Mono, monospace";

export function FootingPlan({
  code = "BS8110",
  mode = "design",
  B = 0,
  L = 0,
  bc = 0,
  hc = 0,
  d = 0,
  unit = "mm",
  cantileverB = 0,
  cantileverL = 0,
  onewayOffset = 0,
  onewayInsideB = true,
  onewayInsideL = true,
  punchOffset = 0,
  punchPerimeter = 0,
  punchCornerRadius = 0,
  punchWidth = 0,
  punchLength = 0,
  qApplied = 0,
  mFace = 0,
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
  unit?: string;
  cantileverB?: number;
  cantileverL?: number;
  onewayOffset?: number;
  onewayInsideB?: boolean;
  onewayInsideL?: boolean;
  punchOffset?: number;
  punchPerimeter?: number;
  punchCornerRadius?: number;
  punchWidth?: number;
  punchLength?: number;
  qApplied?: number;
  mFace?: number;
  asReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  const H = 360;
  if (B <= 0 || L <= 0 || bc <= 0 || hc <= 0) {
    return <p className="text-sm text-muted">No footing plan in this result.</p>;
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
  const cw = bc * s;
  const ch = hc * s;
  const pw = punchWidth * s;
  const pl = punchLength * s;
  const pr = punchCornerRadius * s;
  // One-way shear sections: lines at d from the column face, spanning the
  // footing — vertical lines for the B-direction check, horizontal for L.
  const owX = (bc / 2 + onewayOffset) * s;
  const owY = (hc / 2 + onewayOffset) * s;
  const showOneway = onewayInsideB || onewayInsideL;
  const ariaLabel =
    `Footing plan (${codeLabel}): ${B} by ${L} ${unit} pad, ${bc} by ${hc} ${unit} column, ` +
    `effective depth ${d} ${unit}. Bending at the column face; ` +
    (showOneway
      ? `one-way shear section at ${onewayOffset} ${unit} from the face; `
      : `the one-way shear section at ${onewayOffset} ${unit} from the face falls outside the footing; `) +
    `${punchWord} ${punchSymbol} = ${punchPerimeter} ${unit} at ${offsetText} from the face.`;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
      >
        {/* footing outline */}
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

        {/* punching perimeter (dashed, code offset, rounded corners for EC2) */}
        <rect
          x={cx - pw / 2}
          y={cy - pl / 2}
          width={pw}
          height={pl}
          rx={pr}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.5}
          strokeDasharray="6 3"
        />
        {/* inside the rect, just below its top edge — the EC2 perimeter
            nearly fills the footing, so a label above it would sit on the
            footing outline */}
        <text x={cx} y={cy - pl / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {punchWord} {punchSymbol} = {punchPerimeter} {unit}
        </text>

        {/* one-way shear sections at d from the face */}
        {onewayInsideB && (
          <>
            <line x1={cx - owX} y1={y0} x2={cx - owX} y2={y0 + fl} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
            <line x1={cx + owX} y1={y0} x2={cx + owX} y2={y0 + fl} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
          </>
        )}
        {onewayInsideL && (
          <>
            <line x1={x0} y1={cy - owY} x2={x0 + fw} y2={cy - owY} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
            <line x1={x0} y1={cy + owY} x2={x0 + fw} y2={cy + owY} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
          </>
        )}
        {showOneway && (
          <text x={cx} y={cy + owY + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            one-way shear at d = {onewayOffset} {unit} from face
          </text>
        )}

        {/* column — its outline is the bending section */}
        <rect
          x={cx - cw / 2}
          y={cy - ch / 2}
          width={cw}
          height={ch}
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth={2}
        />
        <text x={cx} y={cy + ch / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          column {bc} × {hc}
        </text>

        {/* B dimension (top) */}
        <line x1={x0} y1={y0 - 22} x2={x0 + fw} y2={y0 - 22} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={y0 - 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B = {B} {unit}
        </text>

        {/* L dimension (left) */}
        <line x1={x0 - 22} y1={y0} x2={x0 - 22} y2={y0 + fl} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={x0 - 25} y1={y0} x2={x0 - 19} y2={y0} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={x0 - 25} y1={y0 + fl} x2={x0 - 19} y2={y0 + fl} stroke="var(--text-faint)" strokeWidth={1} />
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

        {/* footer: identity + what each line is — centred under the plan:
            left-aligned from the plan's edge the second line ran ~38px
            past the viewBox (and the first line does too in "given
            footing" mode), so both lines centre on the figure instead. */}
        <text x={W / 2} y={H - 24} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {codeLabel} · pad {B} × {L} {unit} · column {bc} × {hc} {unit} · d = {d} {unit}
          {mode === "check" ? " · given footing" : ""}
        </text>
        <text x={W / 2} y={H - 8} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          bending at the column face · one-way shear at d from the face · punching at {offsetText}
        </text>
      </svg>
    </figure>
  );
}
