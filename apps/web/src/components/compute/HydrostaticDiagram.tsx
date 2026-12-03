/**
 * HydrostaticDiagram — the pressure triangle on a vertical gate
 * (hyd.hydrostatic_pressure), 2D. Gauge pressure grows linearly with
 * depth, so the loading on the gate is the triangle from p_top at the
 * gate's top edge to p_bottom at its bottom edge; the total force F acts
 * at the centroid depth, where the pressure is the triangle's average.
 * The reported depth h gets its own tick — it can sit below the gate, as
 * in the golden gate (h = 5 m, gate bottom 4 m). Drawn from the plot
 * payload only; the drawing is a section, so the gate's width reads as a
 * label, not a drawn dimension.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function HydrostaticDiagram({
  depth = 5,
  topDepth = 2,
  gateHeight = 2,
  gateWidth = 1,
  area = 2,
  pTop = 19.62,
  pBottom = 39.24,
  pCentroid = 29.43,
  centroidDepth = 3,
  force = 58.86,
  pGauge = 49.05,
  pAbs = 150.35,
  head = 5,
  lengthUnit = "m",
  pressureUnit = "kPa",
  forceUnit = "kN",
  className,
}: {
  depth?: number;
  topDepth?: number;
  gateHeight?: number;
  gateWidth?: number;
  area?: number;
  pTop?: number;
  pBottom?: number;
  pCentroid?: number;
  centroidDepth?: number;
  force?: number;
  pGauge?: number;
  pAbs?: number;
  head?: number;
  lengthUnit?: string;
  pressureUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 340;
  const bottomDepth = topDepth + gateHeight;
  const maxDepth = Math.max(depth, bottomDepth, 0.1);
  const pMax = Math.max(pBottom, pGauge, 0.1);
  const padTop = 42; // room for the title (y=16) above the free-surface label (y=surfY-6)
  const padBot = 52;
  const plotH = H - padTop - padBot;
  const yOf = (d: number) => padTop + (d / maxDepth) * plotH;
  const surfY = yOf(0);
  const botY = yOf(maxDepth);

  // Water on the left, gate as a vertical bar, triangle to its right.
  const waterL = 56;
  const gateL = 150;
  const gateR = 176;
  const triW = 140; // px for pMax
  const pxPerKPa = triW / pMax;
  const triBotX = gateR + pBottom * pxPerKPa;
  const triMaxX = gateR + pMax * pxPerKPa;
  const centX = gateR + pCentroid * pxPerKPa;
  const centY = yOf(centroidDepth);
  const depthY = yOf(depth);

  // Footers wrap inside the viewBox (the second ran 58 past the right edge)
  // and the viewBox grows for the extra lines; H stays the plot height.
  const FOOT1 = wrapSvgText(
    `Gate ${gateHeight} × ${gateWidth} ${lengthUnit} · F = p_c × A = ${pCentroid} × ${area} = ${force} ${forceUnit}`,
    W - waterL - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `p_abs = ${pAbs} ${pressureUnit} · pressure head = ${head} ${lengthUnit} — the gate feels only the gauge part`,
    W - waterL - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);

  const ariaLabel =
    `Hydrostatic pressure on a vertical gate ${gateHeight} ${lengthUnit} tall × ${gateWidth} ${lengthUnit} wide, ` +
    `top edge ${topDepth} ${lengthUnit} below the surface: gauge pressure ${pTop} ${pressureUnit} at the top, ` +
    `${pBottom} ${pressureUnit} at the bottom, ${pCentroid} ${pressureUnit} at the centroid (${centroidDepth} ${lengthUnit}), ` +
    `total force ${force} ${forceUnit}. Gauge pressure at the reported depth ${depth} ${lengthUnit} is ${pGauge} ${pressureUnit}; ` +
    `absolute ${pAbs} ${pressureUnit}, head ${head} ${lengthUnit}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Pressure triangle on the gate — gauge pressure grows with depth
        </text>
        {/* water body (left of the gate) */}
        <rect x={waterL} y={surfY} width={gateL - waterL} height={botY - surfY} fill="var(--primary)" fillOpacity={0.12} />
        {/* free surface */}
        <line x1={waterL} y1={surfY} x2={triMaxX} y2={surfY} stroke="var(--accent)" strokeWidth={1.4} />
        <text x={waterL} y={surfY - 6} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          free surface · p = 0 (gauge)
        </text>
        {/* pressure triangle: zero at the surface, pMax at the deepest point */}
        <polygon
          points={`${gateR},${surfY} ${triMaxX},${botY} ${gateR},${botY}`}
          fill="var(--accent)"
          fillOpacity={0.18}
          stroke="var(--accent)"
          strokeWidth={1.5}
        />
        {/* gate */}
        <rect
          x={gateL}
          y={yOf(topDepth)}
          width={gateR - gateL}
          height={yOf(bottomDepth) - yOf(topDepth)}
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth={1.5}
        />
        <text x={(gateL + gateR) / 2} y={(yOf(topDepth) + yOf(bottomDepth)) / 2 - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          gate
        </text>
        {/* centroid: the force acts here */}
        <line x1={gateL} y1={centY} x2={centX} y2={centY} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="4 3" />
        <circle cx={centX} cy={centY} r={4} fill="var(--accent)" />
        {/* force arrow into the gate at the centroid */}
        <line x1={waterL + 8} y1={centY} x2={gateL - 4} y2={centY} stroke="var(--accent)" strokeWidth={2} />
        <polygon points={`${gateL - 4},${centY} ${gateL - 12},${centY - 5} ${gateL - 12},${centY + 5}`} fill="var(--accent)" />
        <text x={waterL + 8} y={centY - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          F = {force} {forceUnit}
        </text>
        {/* reported depth tick */}
        <line x1={waterL} y1={depthY} x2={gateR} y2={depthY} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={gateR + 6} y={depthY + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          h = {depth} {lengthUnit} · p = {pGauge} {pressureUnit}
        </text>
        {/* depth ruler */}
        <line x1={44} y1={surfY} x2={44} y2={botY} stroke="var(--text-faint)" strokeWidth={1} />
        <text x={40} y={surfY + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          0
        </text>
        <text x={40} y={yOf(topDepth) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {topDepth}
        </text>
        <text x={40} y={yOf(bottomDepth) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {bottomDepth}
        </text>
        <text x={40} y={botY + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {maxDepth} {lengthUnit}
        </text>
        {/* pressure labels on the triangle */}
        <text x={triMaxX + 6} y={yOf(topDepth) + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          p_top = {pTop} {pressureUnit}
        </text>
        <text x={triBotX + 6} y={yOf(bottomDepth) + 3} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          p_bot = {pBottom} {pressureUnit}
        </text>
        <text x={centX + 8} y={centY + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          h_c = {centroidDepth} {lengthUnit} · p_c = {pCentroid} {pressureUnit}
        </text>
        <SvgWrappedText lines={FOOT1} x={waterL} y={Hh - 8 - FOOT2.length * 14} size={10} anchor="start" lineHeight={14} grow="up" />
        <SvgWrappedText lines={FOOT2} x={waterL} y={Hh - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}
