/**
 * CombinedFootingPlan — a dependency-free SVG of a combined footing
 * (module struct.combined_footing): the plan (rectangular B, or
 * trapezoidal B1 → B2) with the two columns at a1/a2, the resultant at
 * x_R, each column's punching perimeter, and below it the longitudinal
 * bending-moment diagram sampled from the run's own moment(x).
 *
 * Drawn from the plot payload only — all engine values. A punching
 * perimeter is drawn at its clipped size where it runs past the end of
 * the footing (exactly as the checks used), and the caption says so.
 * The moment curve is the engine's sampled M(x); the sagging and
 * hogging maxima are marked at the x the engine reported. One scale
 * for the plan; the moment diagram shares the plan's length scale.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export type CombinedColumnPlot = {
  cx: number;
  bc: number;
  hc: number;
  N: number;
  punchOffset: number;
  punchPerimeter: number;
  punchCornerRadius: number;
  punchWidth: number;
  punchLength: number;
  punchX0: number; // mm from the left end (clipped)
  punchX1: number; // mm from the left end (clipped)
  punchClipped: boolean;
};

export function CombinedFootingPlan({
  code = "BS8110",
  shape = "rectangular",
  mode = "design",
  B = 0,
  L = 0,
  B1 = 0,
  B2 = 0,
  d = 0,
  h = null,
  unit = "mm",
  a1 = 0,
  a2 = 0,
  xResultant = 0,
  columns = [],
  xPos = 0,
  mPos = 0,
  xNeg = 0,
  mNeg = 0,
  moment = [],
  qApplied = 0,
  asLongReq = 0,
  asTransReq = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  shape?: string;
  mode?: string;
  B?: number;
  L?: number;
  B1?: number;
  B2?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  a1?: number;
  a2?: number;
  xResultant?: number;
  columns?: CombinedColumnPlot[];
  xPos?: number;
  mPos?: number;
  xNeg?: number;
  mNeg?: number;
  moment?: { x: number; m: number }[];
  qApplied?: number;
  asLongReq?: number;
  asTransReq?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  if (L <= 0 || B1 <= 0 || B2 <= 0 || columns.length < 2) {
    return <p className="text-sm text-muted">No combined-footing plan in this result.</p>;
  }
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const punchSymbol = code === "ACI" ? "b₀" : "u₁";
  const offsetText = code === "EC2" ? "2d" : code === "ACI" ? "d/2" : "1.5d";
  const punchWord = code === "EC2" ? "control perimeter" : code === "ACI" ? "critical perimeter" : "punching perimeter";
  const widthAt = (x: number) => B1 + ((B2 - B1) * x) / L;
  // Plan panel: x 60..400 maps 0..L; centreline y = 165.
  const px = (x: number) => 60 + (x / L) * 340;
  const s = Math.min(340 / L, 150 / Math.max(B1, B2));
  const cy = 165;
  const pyTop = (x: number) => cy - (widthAt(x) * s) / 2;
  const pyBot = (x: number) => cy + (widthAt(x) * s) / 2;
  const anyClipped = columns.some((c) => c.punchClipped);
  const ariaLabel =
    `Combined footing plan (${codeLabel}, ${shape}): ${B1} to ${B2} ${unit} wide, ${L} ${unit} long. ` +
    `Columns N1 ${columns[0].N} kN at ${a1} ${unit} and N2 ${columns[1].N} kN at ${a2} ${unit} from the left end; ` +
    `resultant at ${xResultant} ${unit}; sagging moment ${mPos} kN·m at ${xPos} ${unit}, hogging ${mNeg} kN·m at ${xNeg} ${unit}; ` +
    `applied pressure q = ${qApplied} kPa.`;
  // Moment panel: x shares the plan scale; zero line y = 445.
  const mMax = Math.max(Math.abs(mPos), Math.abs(mNeg), 1);
  const zeroY = 445;
  const mScale = 70 / mMax;
  const my = (m: number) => zeroY - m * mScale;
  const mPts = moment.map((p) => `${px(p.x).toFixed(1)},${my(p.m).toFixed(1)}`).join(" ");
  // Footer line 2 is 104 glyphs at 8.5px mono — 530 units, wider than the
  // 460 viewBox, so it was cut at both edges. Wrap both footers (line 1 is
  // 428 units — inside, but only just, and the values are dynamic) and grow
  // the viewBox for the extra lines.
  const FOOT1 = wrapSvgText(
    `${codeLabel} · ${shape} ${B1} → ${B2} × ${L} ${unit} · d = ${d} ${unit}${h != null ? ` · h = ${h} ${unit}` : ""} · q ${qApplied} kPa${mode === "check" ? " · given footing" : ""}`,
    W - 16,
    8.5,
  );
  const FOOT2 = wrapSvgText(
    `A_s,long ${asLongReq} mm² · A_s,trans ${asTransReq} mm²/m · punching at ${offsetText}${anyClipped ? " · perimeters clipped to the outline" : ""} · U ${utilisation}`,
    W - 16,
    8.5,
  );
  const H = 560 + wrappedExtraHeight(FOOT1, 12) + wrappedExtraHeight(FOOT2, 12);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* footing outline (trapezoid, or rectangle when B1 = B2) */}
        <polygon
          points={`${px(0)},${pyTop(0)} ${px(L)},${pyTop(L)} ${px(L)},${pyBot(L)} ${px(0)},${pyBot(0)}`}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* centreline */}
        <line x1={px(0)} y1={cy} x2={px(L)} y2={cy} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="2 3" />

        {/* punching perimeters (dashed, clipped to the outline where they run past an end) */}
        {columns.map((c, i) => (
          <rect
            key={`p${i}`}
            x={px(c.punchX0)}
            y={cy - (c.punchLength * s) / 2}
            width={(c.punchX1 - c.punchX0) * s}
            height={c.punchLength * s}
            rx={c.punchCornerRadius * s}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.2}
            strokeDasharray="5 3"
          />
        ))}
        {/* columns — their outlines are the bending sections */}
        {columns.map((c, i) => (
          <g key={`c${i}`}>
            <rect
              x={px(c.cx) - (c.hc * s) / 2}
              y={cy - (c.bc * s) / 2}
              width={c.hc * s}
              height={c.bc * s}
              fill="var(--surface)"
              stroke="var(--border-strong)"
              strokeWidth={2}
            />
            <text x={px(c.cx)} y={cy - (c.bc * s) / 2 - 5} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              N{i + 1} {c.N} kN
            </text>
            <text x={px(c.cx)} y={cy + (c.bc * s) / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {punchWord} {punchSymbol} {c.punchPerimeter}
            </text>
          </g>
        ))}
        {/* resultant */}
        <polygon
          points={`${px(xResultant)},${cy - 5} ${px(xResultant) + 5},${cy} ${px(xResultant)},${cy + 5} ${px(xResultant) - 5},${cy}`}
          fill="var(--accent)"
        />
        <text x={px(xResultant)} y={pyBot(xResultant) + 16} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          R at {xResultant}
        </text>
        {/* moment maxima on the centreline */}
        <circle cx={px(xPos)} cy={cy} r={3.5} fill="var(--accent)" />
        <circle cx={px(xNeg)} cy={cy} r={3.5} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
        <text x={px(xPos)} y={pyTop(xPos) - 16} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          M+ {mPos}
        </text>
        <text x={px(xNeg)} y={pyTop(xNeg) - 16} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          M− {mNeg}
        </text>

        {/* L dimension (top) */}
        <line x1={px(0)} y1={46} x2={px(L)} y2={46} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={(px(0) + px(L)) / 2} y={42} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          L = {L} {unit}
        </text>
        {/* B1 / B2 labels */}
        <text x={px(0) + 4} y={pyTop(0) - 5} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B1 {B1}
        </text>
        <text x={px(L) - 4} y={pyTop(L) - 5} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B2 {B2}
        </text>

        {/* ── bending-moment diagram ── */}
        <text x={60} y={330} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Longitudinal bending moment M(x) — kN·m
        </text>
        <line x1={px(0)} y1={zeroY} x2={px(L)} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1} />
        {mPts && (
          <polygon points={`${px(0)},${zeroY} ${mPts} ${px(L)},${zeroY}`} fill="var(--accent)" fillOpacity={0.08} />
        )}
        {mPts && (
          <polyline points={mPts} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
        )}
        {/* column ticks + resultant tick on the zero line */}
        {columns.map((c, i) => (
          <line key={`t${i}`} x1={px(c.cx)} y1={zeroY - 5} x2={px(c.cx)} y2={zeroY + 5} stroke="var(--border-strong)" strokeWidth={1.5} />
        ))}
        <line x1={px(xResultant)} y1={zeroY - 5} x2={px(xResultant)} y2={zeroY + 5} stroke="var(--accent)" strokeWidth={1.5} />
        <circle cx={px(xPos)} cy={my(mPos)} r={3} fill="var(--accent)" />
        <circle cx={px(xNeg)} cy={my(mNeg)} r={3} fill="var(--accent)" />
        <text x={px(xPos)} y={my(mPos) - 8} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          +{mPos}
        </text>
        {/* Hogging max: label ABOVE its point like the sagging one — the
            hogging point plots below the zero line, so a label below it ran
            into the footer (audit overlap 45.9); above it sits inside the
            filled hogging area, clear of the footer. */}
        <text x={px(xNeg)} y={my(mNeg) - 8} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {mNeg}
        </text>
        <text x={px(0)} y={zeroY + 16} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>0</text>
        <text x={px(L)} y={zeroY + 16} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {L} {unit}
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
