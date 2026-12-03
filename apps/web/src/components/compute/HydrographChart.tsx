/**
 * HydrographChart — the triangular unit hydrograph (hyd.unit_hydrograph),
 * 2D-only by design: a hydrograph is a curve of discharge against time,
 * not geometry. The triangle's area is the runoff volume (½ × base ×
 * peak), so the peak is twice the volume over the base time and the
 * average flow is exactly half the peak. The module states the triangle's
 * base and peak but not the time-to-peak: the peak is drawn at mid-base,
 * a drawing choice stated below — the volume is the same wherever the
 * peak sits. Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function HydrographChart({
  rainfallMm = 80,
  lossesMm = 30,
  rainfallExcessMm = 50,
  baseTimeHr = 6,
  peakTimeHr = 3,
  runoffVolumeM3 = 125000,
  Qp = 11.57,
  Qavg = 5.79,
  dischargeUnit = "m³/s",
  className,
}: {
  rainfallMm?: number;
  lossesMm?: number;
  rainfallExcessMm?: number;
  areaKm2?: number;
  baseTimeHr?: number;
  peakTimeHr?: number;
  runoffVolumeM3?: number;
  Qp?: number;
  Qavg?: number;
  dischargeUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const xOf = (t: number) => x0 + (t / Math.max(baseTimeHr, 0.01)) * (x1 - x0);
  const yAxis = niceAxis(Qp, 4);
  const yOf = (qq: number) => y1 - (qq / yAxis.max) * (y1 - y0);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * baseTimeHr);

  // Footers wrap inside the viewBox (the second ran 90 past the right edge)
  // and the viewBox grows for the extra lines.
  const FOOT1 = wrapSvgText(
    `Area under the triangle = V = ${runoffVolumeM3.toLocaleString()} m³ — the runoff volume`,
    W - x0 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `Peak drawn at mid-base: the module states the base and peak, not the time-to-peak`,
    W - x0 - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);

  const ariaLabel =
    `Triangular hydrograph: ${rainfallMm} mm of rain less ${lossesMm} mm of losses leaves ${rainfallExcessMm} mm of excess, ` +
    `${runoffVolumeM3.toLocaleString()} m³ of runoff over a ${baseTimeHr}-hour base, peaking at ${Qp} ${dischargeUnit}, ` +
    `average flow ${Qavg} ${dischargeUnit}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Triangular hydrograph — discharge against time
        </text>
        {yAxis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={18} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${(y0 + y1) / 2})`}>
          discharge ({dischargeUnit})
        </text>
        {xTicks.map((t) => (
          <text key={t} x={xOf(t)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {t}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          time (hr)
        </text>
        {/* triangle */}
        <polygon
          points={`${xOf(0)},${yOf(0)} ${xOf(peakTimeHr)},${yOf(Qp)} ${xOf(baseTimeHr)},${yOf(0)}`}
          fill="var(--accent)"
          fillOpacity={0.15}
          stroke="var(--accent)"
          strokeWidth={2}
        />
        {/* average-flow line */}
        <line x1={x0} y1={yOf(Qavg)} x2={x1} y2={yOf(Qavg)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={x1 - 4} y={yOf(Qavg) - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Q_avg = {Qavg} {dischargeUnit} (half the peak)
        </text>
        {/* peak marker */}
        <circle cx={xOf(peakTimeHr)} cy={yOf(Qp)} r={4} fill="var(--accent)" />
        <text x={xOf(peakTimeHr)} y={yOf(Qp) - 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Q_p = {Qp} {dischargeUnit} at t = {peakTimeHr} hr
        </text>
        <text x={xOf(baseTimeHr)} y={yOf(0) - 8} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          T_b = {baseTimeHr} hr
        </text>
        <SvgWrappedText lines={FOOT1} x={x0} y={Hh - 8 - FOOT2.length * 14} size={10} anchor="start" lineHeight={14} grow="up" />
        <SvgWrappedText lines={FOOT2} x={x0} y={Hh - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}
