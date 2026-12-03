/**
 * VenturiDiagram — the Venturi meter (hyd.venturi_meter), 2D elevation.
 * The pipe narrows from D₁ to the throat D₂ and back: continuity makes the
 * throat four times as fast when the diameter halves, and Bernoulli turns
 * the speed-up into the pressure drop Δp the meter measures. Two
 * standpipes show the head difference Δh between the upstream section and
 * the throat. Diameters are to one scale; the cone lengths are not inputs,
 * so the segment lengths are nominal (stated below) and the standpipe
 * levels differ by Δh as a labelled dimension — their absolute heights are
 * nominal, only the difference is the measurement. Drawn from the plot
 * payload only.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function VenturiDiagram({
  D1 = 0.3,
  D2 = 0.15,
  Q = 0.1,
  V1 = 1.4147,
  V2 = 5.6588,
  dp = 15.01,
  dh = 1.53,
  lengthUnit = "m",
  velocityUnit = "m/s",
  pressureUnit = "kPa",
  className,
}: {
  D1?: number;
  D2?: number;
  Q?: number;
  A1?: number;
  A2?: number;
  V1?: number;
  V2?: number;
  dp?: number;
  dh?: number;
  lengthUnit?: string;
  velocityUnit?: string;
  pressureUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 330;
  const cy = 190; // pipe centreline
  const s = 120 / Math.max(D1, 0.01); // px per m, diameters to scale
  const r1 = (D1 / 2) * s;
  const r2 = (D2 / 2) * s;
  // Nominal segment lengths (px) — the module carries no cone lengths.
  const x0 = 30;
  const x1 = 120; // end of upstream straight
  const x2 = 190; // end of contraction (throat start)
  const x3 = 250; // end of throat
  const x4 = 330; // end of diffuser
  const x5 = 420; // end of downstream straight
  const pipe = `${x0},${cy - r1} ${x1},${cy - r1} ${x2},${cy - r2} ${x3},${cy - r2} ${x4},${cy - r1} ${x5},${cy - r1} ${x5},${cy + r1} ${x4},${cy + r1} ${x3},${cy + r2} ${x2},${cy + r2} ${x1},${cy + r1} ${x0},${cy + r1}`;
  const arrowLen = (v: number) => 24 + 36 * (v / Math.max(V2, 0.01));
  // Standpipes: upstream water sits higher than throat water by Δh — drawn
  // as a fixed 44 px dimension gap, labelled with the engine's Δh.
  const spUpX = (x0 + x1) / 2;
  const spThX = (x2 + x3) / 2;
  const upLevelY = 66;
  const thLevelY = upLevelY + 44;
  const spTopY = 52;

  // Footers wrap inside the viewBox (they ran 128 / 188 past the right
  // edge) and the viewBox grows for the extra lines; H stays the plot height.
  const FOOT1 = wrapSvgText(
    `Δp = ${dp} ${pressureUnit} — the pressure drop the meter measures; halving the diameter quarters the area`,
    W - x0 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `Cone lengths are nominal (not inputs); standpipe levels differ by Δh only — absolute levels are nominal`,
    W - x0 - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);

  const ariaLabel =
    `Venturi meter: ${D1} ${lengthUnit} pipe narrowing to a ${D2} ${lengthUnit} throat, discharge ${Q} m³/s. ` +
    `Upstream velocity ${V1} ${velocityUnit}, throat velocity ${V2} ${velocityUnit}; pressure drop ${dp} ${pressureUnit}, ` +
    `head difference ${dh} ${lengthUnit} between the two standpipes.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Venturi meter — faster at the throat, lower in pressure
        </text>
        {/* standpipes */}
        <rect x={spUpX - 7} y={spTopY} width={14} height={cy - r1 - spTopY} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        <rect x={spUpX - 7} y={upLevelY} width={14} height={cy - r1 - upLevelY} fill="var(--primary)" fillOpacity={0.35} />
        <rect x={spThX - 7} y={spTopY} width={14} height={cy - r2 - spTopY} fill="none" stroke="var(--border-strong)" strokeWidth={1.5} />
        <rect x={spThX - 7} y={thLevelY} width={14} height={cy - r2 - thLevelY} fill="var(--primary)" fillOpacity={0.35} />
        {/* Δh bracket between the two water levels */}
        <line x1={spThX + 34} y1={upLevelY} x2={spThX + 34} y2={thLevelY} stroke="var(--accent)" strokeWidth={1.5} />
        <line x1={spThX + 29} y1={upLevelY} x2={spThX + 39} y2={upLevelY} stroke="var(--accent)" strokeWidth={1.5} />
        <line x1={spThX + 29} y1={thLevelY} x2={spThX + 39} y2={thLevelY} stroke="var(--accent)" strokeWidth={1.5} />
        <text x={spThX + 42} y={(upLevelY + thLevelY) / 2 + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Δh = {dh} {lengthUnit}
        </text>
        <text x={spUpX} y={spTopY - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          p₁
        </text>
        <text x={spThX} y={spTopY - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          p₂
        </text>
        {/* pipe body */}
        <polygon points={pipe} fill="var(--primary)" fillOpacity={0.12} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* flow arrow */}
        <text x={x0} y={cy + r1 + 26} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Q = {Q} m³/s →
        </text>
        {/* velocity arrows (length ∝ velocity) */}
        <g>
          <line x1={spUpX - arrowLen(V1) / 2} y1={cy} x2={spUpX + arrowLen(V1) / 2} y2={cy} stroke="var(--accent)" strokeWidth={2} />
          <polygon
            points={`${spUpX + arrowLen(V1) / 2},${cy} ${spUpX + arrowLen(V1) / 2 - 8},${cy - 4} ${spUpX + arrowLen(V1) / 2 - 8},${cy + 4}`}
            fill="var(--accent)"
          />
          <text x={spUpX} y={cy - r1 - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            V₁ = {V1} {velocityUnit}
          </text>
        </g>
        <g>
          <line x1={spThX - arrowLen(V2) / 2} y1={cy} x2={spThX + arrowLen(V2) / 2} y2={cy} stroke="var(--accent)" strokeWidth={2} />
          <polygon
            points={`${spThX + arrowLen(V2) / 2},${cy} ${spThX + arrowLen(V2) / 2 - 8},${cy - 4} ${spThX + arrowLen(V2) / 2 - 8},${cy + 4}`}
            fill="var(--accent)"
          />
          <text x={spThX} y={cy - r2 - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            V₂ = {V2} {velocityUnit}
          </text>
        </g>
        {/* diameter labels */}
        <text x={(x0 + x1) / 2} y={cy + r1 + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          D₁ = {D1} {lengthUnit}
        </text>
        <text x={spThX} y={cy + r2 + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          D₂ = {D2} {lengthUnit}
        </text>
        <SvgWrappedText lines={FOOT1} x={x0} y={Hh - 8 - FOOT2.length * 14} size={10} anchor="start" lineHeight={14} grow="up" />
        <SvgWrappedText lines={FOOT2} x={x0} y={Hh - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}
