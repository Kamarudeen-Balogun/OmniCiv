/**
 * RationalProfile — the rational-method catchment profile
 * (hyd.rational_runoff), 2D-only by design: a profile, not geometry with
 * a third dimension to show. The module treats the catchment slope as
 * uniform, so the flow path IS a straight profile falling L·S from the
 * farthest point to the outlet. The time of concentration is the travel
 * time along it, and the peak discharge is the rational result for the
 * whole catchment. Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function RationalProfile({
  areaKm2 = 2.5,
  runoffCoefficient = 0.45,
  flowPathM = 800,
  slope = 0.02,
  dropM = 16,
  TcMin = 15.1,
  intensityMmHr = 80,
  Qp = 25,
  q = 10,
  lengthUnit = "m",
  dischargeUnit = "m³/s",
  className,
}: {
  areaKm2?: number;
  runoffCoefficient?: number;
  flowPathM?: number;
  slope?: number;
  dropM?: number;
  TcMin?: number;
  intensityMmHr?: number;
  Qp?: number;
  q?: number;
  lengthUnit?: string;
  dischargeUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const xOf = (d: number) => x0 + (d / Math.max(flowPathM, 0.01)) * (x1 - x0);
  const yAxis = niceAxis(dropM, 4);
  // Scale by the axis max, not the drop: the top tick (20 for a 16 m drop)
  // otherwise maps above the plot area and its label clips off the top.
  const yOf = (e: number) => y1 - (e / yAxis.max) * (y1 - y0);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * flowPathM);

  // Footers wrap inside the viewBox (they ran 96 / 30 past the right edge)
  // and the viewBox grows for the extra lines.
  const FOOT1 = wrapSvgText(
    `T_c = ${TcMin} min — water from the farthest point takes this long to reach the outlet`,
    W - x0 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `Q_p = ${Qp} ${dischargeUnit} · C = ${runoffCoefficient} · i = ${intensityMmHr} mm/hr · A = ${areaKm2} km² · q = ${q} ${dischargeUnit}/km²`,
    W - x0 - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);

  const ariaLabel =
    `Catchment profile: longest flow path ${flowPathM} ${lengthUnit} at slope ${slope}, falling ${dropM} ${lengthUnit} ` +
    `from the farthest point to the outlet. Time of concentration ${TcMin} minutes, design intensity ${intensityMmHr} mm/hr, ` +
    `runoff coefficient ${runoffCoefficient}, catchment ${areaKm2} km², peak discharge ${Qp} ${dischargeUnit}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Flow path — farthest point to the outlet
        </text>
        {/* y gridlines + ticks */}
        {yAxis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={18} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${(y0 + y1) / 2})`}>
          elevation ({lengthUnit})
        </text>
        {/* x ticks */}
        {xTicks.map((d) => (
          <text key={d} x={xOf(d)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {d}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          distance along the flow path ({lengthUnit})
        </text>
        {/* ground fill under the profile */}
        <polygon
          points={`${xOf(0)},${yOf(dropM)} ${xOf(flowPathM)},${yOf(0)} ${xOf(flowPathM)},${y1} ${xOf(0)},${y1}`}
          fill="var(--primary)"
          fillOpacity={0.1}
        />
        {/* profile line */}
        <line x1={xOf(0)} y1={yOf(dropM)} x2={xOf(flowPathM)} y2={yOf(0)} stroke="var(--accent)" strokeWidth={2} />
        <circle cx={xOf(0)} cy={yOf(dropM)} r={4} fill="var(--accent)" />
        <circle cx={xOf(flowPathM)} cy={yOf(0)} r={4} fill="var(--accent)" />
        <text x={xOf(0) + 8} y={yOf(dropM) - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          farthest point
        </text>
        <text x={xOf(flowPathM) - 8} y={yOf(0) - 8} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          outlet
        </text>
        <text x={(xOf(0) + xOf(flowPathM)) / 2} y={(yOf(dropM) + yOf(0)) / 2 - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          S = {slope} ({(slope * 100).toFixed(0)}%) · fall {dropM} {lengthUnit}
        </text>
        <SvgWrappedText lines={FOOT1} x={x0} y={Hh - 8 - FOOT2.length * 14} size={10} anchor="start" lineHeight={14} grow="up" />
        <SvgWrappedText lines={FOOT2} x={x0} y={Hh - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}
