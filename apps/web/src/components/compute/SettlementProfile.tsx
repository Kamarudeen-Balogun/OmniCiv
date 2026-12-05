/**
 * SettlementProfile — the footing in section over its layered
 * profile (geotech.settlement). Ground surface at the top, the
 * footing from the surface to its base at Df, the soil layers below
 * the base with their moduli, and — for Schmertmann — the I_z
 * strain-influence profile on the same depth axis (0.1 at the base for a
 * square footing, 0.2 for a strip; peak I_zp at z_p, zero at z_inf). The
 * length, labelled with S_i: millimetres against metres cannot be
 * drawn to scale. Widths are to the same horizontal scale as the
 * footing; the footing slab itself is drawn to the base (its own
 * thickness is not an input). Drawn from the plot payload only.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const LAYER_SHADES = ["rgb(183,121,31)", "rgb(14,159,110)", "rgb(31,111,235)", "rgb(214,69,69)"];

export function SettlementProfile({
  method = "elastic",
  shape = "square",
  B = 0,
  L = 0,
  Df = 0,
  q = 0,
  position,
  IFactor,
  sIMm = 0,
  sCMm,
  sTotalMm = 0,
  sAllowMm = 0,
  utilisation = 0,
  layers = [],
  izPoints,
  izp,
  zpM,
  zinfM,
  className,
}: {
  method?: string;
  shape?: string;
  B?: number;
  L?: number;
  Df?: number;
  q?: number;
  position?: string | null;
  IFactor?: number | null;
  sIMm?: number;
  sCMm?: number | null;
  sTotalMm?: number;
  sAllowMm?: number;
  utilisation?: number;
  layers?: { topM: number; bottomM: number; EMPa: number }[];
  izPoints?: { zM: number; iz: number }[] | null;
  izp?: number | null;
  zpM?: number | null;
  zinfM?: number | null;
  className?: string;
}) {
  const W = 460;
  // Footer: the elastic line is 101 glyphs at 10px mono — 606 units, wider
  // than the viewBox — so it was cut at both edges. Wrap it and grow the
  // viewBox for the extra line. (The mapper used to drop `position` and
  // `IFactor`, so this printed "I = undefined (undefined)"; that is fixed
  // in plot-figures.tsx, and the guard below keeps it from ever printing
  // "undefined" again if a payload omits them.)
  const FOOT = wrapSvgText(
    method === "elastic"
      ? `Elastic: ${IFactor != null ? `I = ${IFactor} (${position}) · ` : ""}soil drawn to 2B (display depth — the method names no influence depth)`
      : `Schmertmann (1970, as modified 1978): I_z profile over the ${layers.length}-layer stack to ${zinfM} m`,
    W - 16,
    10,
  );
  const H = 400 + wrappedExtraHeight(FOOT, 14);
  const depth = layers.length > 0 ? layers[layers.length - 1].bottomM : 2 * B;
  if (!(B > 0) || !(depth > 0)) {
    return <p className="text-sm text-muted">No settlement profile in this result.</p>;
  }
  const groundY = 70;
  // One vertical scale for the whole section: ground surface to the
  // bottom of the profile fits in 190 px.
  const vs = 190 / Math.max(depth + Df, 1);
  const yOf = (belowGround: number) => groundY + belowGround * vs;
  const base = yOf(Df);
  const footW = Math.min(150, Math.max(70, B * 60));
  const footX0 = 150 - footW / 2;
  const footX1 = 150 + footW / 2;
  // Width of the "base · Df = … m" label at 10px mono (6 units per glyph) —
  // the clamp at its render site uses this to keep it inside the viewBox.
  const baseLabelWidth = `base · Df = ${Df} m`.length * 6;
  const izX0 = 300; // I_z axis (Schmertmann only)
  const izScale = izp && izp > 0 ? 90 / izp : 0;
  const izLine =
    izPoints && izPoints.length > 1
      ? izPoints.map((p) => `${(izX0 + p.iz * izScale).toFixed(1)},${yOf(Df + p.zM).toFixed(1)}`).join(" ")
      : "";
  const ariaLabel =
    `Settlement profile: ${shape} footing ${B} × ${L} m at founding depth ${Df} m under ${q} kPa, ` +
    `immediate settlement ${sIMm} mm` +
    (sCMm != null ? `, consolidation ${sCMm} mm` : "") +
    `, total ${sTotalMm} mm against an allowable ${sAllowMm} mm (utilisation ${utilisation})` +
    (method === "schmertmann"
      ? `; Schmertmann I_z peak ${izp} at ${zpM} m, zero at ${zinfM} m.`
      : `; elastic influence factor ${IFactor} (${position}).`);

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {method === "schmertmann" ? "Schmertmann — footing over layered sand" : "Elastic — footing over homogeneous soil"}
        </text>
        {/* ground surface */}
        <line x1={30} y1={groundY} x2={430} y2={groundY} stroke="var(--border-strong)" strokeWidth={2} />
        <text x={36} y={groundY - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          ground surface
        </text>
        {/* soil layers below the base */}
        {layers.map((l, i) => (
          <g key={i}>
            <rect
              x={30}
              y={yOf(Df + l.topM)}
              width={400}
              height={Math.max((l.bottomM - l.topM) * vs, 2)}
              fill={LAYER_SHADES[i % LAYER_SHADES.length]}
              fillOpacity={0.12}
              stroke="var(--border)"
              strokeWidth={1}
            />
            <text x={36} y={yOf(Df + (l.topM + l.bottomM) / 2) + 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              E_s = {l.EMPa} MPa
            </text>
          </g>
        ))}
        {/* footing */}
        {Df > 0 ? (
          <rect x={footX0} y={groundY} width={footW} height={Math.max(base - groundY, 4)} fill="var(--accent)" fillOpacity={0.15} stroke="var(--border-strong)" strokeWidth={1.5} />
        ) : (
          <rect x={footX0} y={groundY - 12} width={footW} height={12} fill="var(--accent)" fillOpacity={0.15} stroke="var(--border-strong)" strokeWidth={1.5} />
        )}
        {/* contact pressure arrows */}
        {[0.25, 0.5, 0.75].map((f) => {
          const x = footX0 + f * footW;
          return (
            <g key={f}>
              <line x1={x} y1={groundY - 26} x2={x} y2={groundY - 4} stroke="var(--accent)" strokeWidth={1.5} />
              <polygon points={`${x},${groundY - 4} ${x - 4},${groundY - 10} ${x + 4},${groundY - 10}`} fill="var(--accent)" />
            </g>
          );
        })}
        <text x={150} y={groundY - 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          q = {q} kPa
        </text>
        {/* base line + Df dimension */}
        <line x1={footX0 - 24} y1={base} x2={footX1 + 24} y2={base} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
        {/* "base · Df = 1 m" was end-anchored at footX0 - 8 = 82, so its first
            glyphs ran past the left viewBox edge ("ase · Df = 1 m"). Clamp
            the anchor so the whole label stays inside. */}
        <text
          x={Math.max(footX0 - 8, baseLabelWidth + 4)}
          y={base + 4}
          textAnchor="end"
          fill="var(--text-muted)"
          style={{ fontSize: 10, fontFamily: MONO }}
        >
          base · Df = {Df} m
        </text>
        {/* settlement arrow at the base (fixed length — mm vs m, not to scale) */}
        <line x1={150} y1={base + 6} x2={150} y2={base + 30} stroke="rgb(214,69,69)" strokeWidth={2} />
        <polygon points={`150,${base + 30} 145,${base + 24} 155,${base + 24}`} fill="rgb(214,69,69)" />
        <text x={158} y={base + 22} fill="rgb(214,69,69)" style={{ fontSize: 11, fontFamily: MONO }}>
          S_i = {sIMm} mm
        </text>
        {/* footing width dimension */}
        <line x1={footX0} y1={base + 44} x2={footX1} y2={base + 44} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={150} y={base + 60} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          B = {B} m{L !== B ? ` · L = ${L} m` : ""}
        </text>
        {/* I_z triangle (Schmertmann) */}
        {izPoints && izPoints.length > 1 && izp != null ? (
          <g>
            <line x1={izX0} y1={yOf(Df)} x2={izX0} y2={yOf(Df + (zinfM ?? depth))} stroke="var(--text-muted)" strokeWidth={1} />
            <polyline points={`${izX0},${yOf(Df)} ${izLine} ${izX0},${yOf(Df + (zinfM ?? depth))}`} fill="var(--accent)" fillOpacity={0.15} stroke="var(--accent)" strokeWidth={1.5} />
            <text x={izX0 + 4} y={yOf(Df + (zpM ?? 0)) - 6} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              I_zp = {izp} at z_p = {zpM} m
            </text>
            <text x={izX0} y={yOf(Df + (zinfM ?? depth)) + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              I_z = 0 at {zinfM} m
            </text>
            <text x={izX0 + 45} y={yOf(Df) - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              I_z
            </text>
          </g>
        ) : null}
        <SvgWrappedText lines={FOOT} x={230} y={H - 14} size={10} lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}
