/**
 * StripFootingSection — a dependency-free SVG cross-section of a continuous
 * strip (wall) footing (module struct.strip_footing), drawn for one 1 m
 * run: the wall of thickness t centred on the strip width B, the footing
 * drawn to the overall depth h when the payload carries it (else to the
 * effective depth d, with the disclosure), the cantilever l_c past the
 * wall face each side, the bending section at the wall face, the one-way
 * shear section at d from the face, and the uniform bearing pressure q
 * acting up on the base.
 *
 * Drawn from the plot payload only — all engine values. The one-way
 * section is omitted when it falls outside the footing (l_v = l_c − d ≤
 * 0), never drawn as if it were there. The wall stub above the footing
 * is 1 m nominal (stated in the footer): the payload carries no wall
 * height. No punching perimeter: a continuous strip under a uniform line
 * load has no two-way action. One scale for the width; the depth is
 * drawn to the same scale.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function StripFootingSection({
  code = "BS8110",
  mode = "design",
  B = 0,
  t = 0,
  d = 0,
  h = null,
  unit = "mm",
  cantilever = 0,
  onewayOffset = 0,
  onewayInside = true,
  qApplied = 0,
  mFace = 0,
  asReq = 0,
  vEd = 0,
  vRd = 0,
  utilisation = 0,
  className,
}: {
  code?: string;
  mode?: string;
  B?: number;
  t?: number;
  d?: number;
  h?: number | null;
  unit?: string;
  cantilever?: number;
  onewayOffset?: number;
  onewayInside?: boolean;
  qApplied?: number;
  mFace?: number;
  asReq?: number;
  vEd?: number;
  vRd?: number;
  utilisation?: number;
  className?: string;
}) {
  const W = 460;
  // Footer line 2 is 93 glyphs at 8.5px mono — 474 units, wider than the 460
  // viewBox, so it was cut at both edges. Wrap it and grow the viewBox for
  // the extra line; footer line 1 (352 units) fits as one line.
  const FOOT2 = wrapSvgText(
    "bending at the wall face · one-way shear at d from the face · no punching (no two-way action)",
    W - 16,
    8.5,
  );
  const H = 360 + wrappedExtraHeight(FOOT2, 12);
  if (B <= 0 || t <= 0 || d <= 0) {
    return <p className="text-sm text-muted">No strip-footing section in this result.</p>;
  }
  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";
  const hasH = h != null && h > 0;
  const depth = hasH ? (h as number) : d;
  // One scale for width and depth; the wall stub is a nominal 1 m.
  const s = Math.min(330 / B, 150 / depth);
  const fw = B * s;
  const fh = depth * s;
  const cx = 230;
  const x0 = cx - fw / 2;
  const top = 118;
  const base = top + fh;
  const ww = t * s;
  const stubH = 64;
  const wallTop = top - stubH;
  // One-way shear sections at d from each wall face.
  const ow = onewayOffset * s;
  const faceL = cx - ww / 2;
  const faceR = cx + ww / 2;
  const ariaLabel =
    `Strip footing section (${codeLabel}): ${B} ${unit} wide, wall ${t} ${unit}, ` +
    `effective depth ${d} ${unit}` +
    (hasH ? `, overall depth ${h} ${unit}` : `, no overall depth supplied`) +
    `. Cantilever ${cantilever} ${unit} each side; bending moment at the wall face ` +
    `M = ${mFace} kN·m/m; applied pressure q = ${qApplied} kPa; ` +
    (onewayInside
      ? `one-way shear section at ${onewayOffset} ${unit} from the face.`
      : `the one-way shear section at ${onewayOffset} ${unit} from the face falls outside the footing.`);
  // Pressure arrows: five evenly spaced up-arrows under the base.
  const arrows = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => x0 + fw * f);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* wall stub (nominal height, stated in the footer) */}
        <rect
          x={faceL}
          y={wallTop}
          width={ww}
          height={stubH}
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        <text x={cx} y={wallTop - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          wall t = {t} {unit}
        </text>
        {/* load arrow on the wall */}
        <line x1={cx} y1={wallTop - 26} x2={cx} y2={wallTop - 6} stroke="var(--accent)" strokeWidth={1.5} />
        <polygon points={`${cx - 4},${wallTop - 6} ${cx + 4},${wallTop - 6} ${cx},${wallTop + 1}`} fill="var(--accent)" />

        {/* footing block */}
        <rect
          x={x0}
          y={top}
          width={fw}
          height={fh}
          fill="var(--accent)"
          fillOpacity={0.06}
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        {/* effective-depth line (d from the top of the footing) */}
        <line x1={x0} y1={top + d * s} x2={x0 + fw} y2={top + d * s} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="2 3" />
        <text x={x0 + fw + 6} y={top + d * s + 3} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          d = {d}
        </text>
        {/* bending sections at the wall faces (dashed, down through the footing) */}
        <line x1={faceL} y1={top} x2={faceL} y2={base} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="5 3" />
        <line x1={faceR} y1={top} x2={faceR} y2={base} stroke="var(--accent)" strokeWidth={1.5} strokeDasharray="5 3" />
        <text x={cx} y={base - 6} textAnchor="middle" fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          M = {mFace} kN·m/m at the wall face
        </text>
        {/* one-way shear sections at d from the face */}
        {onewayInside && (
          <>
            <line x1={faceL - ow} y1={top} x2={faceL - ow} y2={base} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
            <line x1={faceR + ow} y1={top} x2={faceR + ow} y2={base} stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" />
            <text x={cx} y={base + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              one-way shear at d = {onewayOffset} {unit} from the face · V = {vEd} kN/m (V_Rd {vRd})
            </text>
          </>
        )}
        {!onewayInside && (
          <text x={cx} y={base + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            one-way section at d from the face falls outside the footing (l_c − d ≤ 0)
          </text>
        )}

        {/* uniform bearing pressure: up-arrows under the base */}
        {arrows.map((ax) => (
          <g key={ax}>
            <line x1={ax} y1={base + 44} x2={ax} y2={base + 28} stroke="var(--accent)" strokeWidth={1.5} />
            <polygon points={`${ax - 4},${base + 30} ${ax + 4},${base + 30} ${ax},${base + 23}`} fill="var(--accent)" />
          </g>
        ))}
        <text x={cx} y={base + 58} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          q = {qApplied} kPa (uniform, per metre run)
        </text>

        {/* ground line */}
        <line x1={x0 - 30} y1={base} x2={x0 + fw + 30} y2={base} stroke="var(--text-faint)" strokeWidth={1} />

        {/* B dimension (top, above the wall stub) */}
        <line x1={x0} y1={wallTop - 34} x2={x0 + fw} y2={wallTop - 34} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={cx} y={wallTop - 38} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          B = {B} {unit}
        </text>
        {/* cantilever dimension (left) */}
        <line x1={x0} y1={top - 8} x2={faceL} y2={top - 8} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={(x0 + faceL) / 2} y={top - 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          l_c {cantilever}
        </text>
        {/* depth dimension (right) */}
        <line x1={x0 + fw + 52} y1={top} x2={x0 + fw + 52} y2={base} stroke="var(--text-faint)" strokeWidth={1} />
        <text
          x={x0 + fw + 58}
          y={(top + base) / 2}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
          transform={`rotate(-90 ${x0 + fw + 58} ${(top + base) / 2})`}
        >
          {hasH ? `h = ${h}` : `d = ${d}`} {unit}
        </text>

        <text x={W / 2} y={H - 24 - (FOOT2.length - 1) * 12} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {codeLabel} · strip {B} × {hasH ? h : d} {unit} per 1 m run · A_s = {asReq} mm²/m · U = {utilisation}
          {mode === "check" ? " · given strip" : ""}
        </text>
        <SvgWrappedText
          lines={FOOT2}
          x={W / 2}
          y={H - 8}
          size={8.5}
          fill="var(--text-faint)"
          lineHeight={12}
          grow="up"
        />
      </svg>
    </figure>
  );
}
