/**
 * FloodFrequencyChart — the Gumbel flood-frequency curve
 * (hyd.flood_frequency), 2D-only by design: a frequency curve has no 3D
 * geometry. The fitted distribution Q(T) = u + β·y(T) is drawn on a log
 * return-period axis with the design point marked and the mean annual
 * maximum as a reference line — the curve is the same unrounded chain as
 * the worked steps. Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";

const MONO = "JetBrains Mono, monospace";
const LOG_MIN = Math.log10(2);
const LOG_MAX = Math.log10(500);

export function FloodFrequencyChart({
  mean = 45,
  stdDev = 12,
  nYears = 20,
  returnPeriod = 100,
  beta = 9.36,
  location = 39.6,
  yT = 4.6,
  QT = 82.6,
  curve = [],
  dischargeUnit = "m³/s",
  className,
}: {
  mean?: number;
  stdDev?: number;
  nYears?: number;
  returnPeriod?: number;
  beta?: number;
  location?: number;
  yT?: number;
  QT?: number;
  curve?: { T: number; Q: number }[];
  dischargeUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const xOf = (t: number) => x0 + ((Math.log10(Math.max(t, 1.01)) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (x1 - x0);
  const maxQ = Math.max(...curve.map((p) => p.Q), QT, mean, 1);
  const yAxis = niceAxis(maxQ, 4);
  const yOf = (qq: number) => y1 - (qq / yAxis.max) * (y1 - y0);
  const xTicks = [2, 5, 10, 25, 50, 100, 200, 500];
  const line = curve.map((p) => `${xOf(p.T).toFixed(1)},${yOf(p.Q).toFixed(1)}`).join(" ");

  const ariaLabel =
    `Gumbel flood-frequency curve from ${nYears} years of annual maxima (mean ${mean} ${dischargeUnit}, ` +
    `standard deviation ${stdDev} ${dischargeUnit}; β = ${beta}, u = ${location} ${dischargeUnit}): ` +
    `the ${returnPeriod}-year flood is ${QT} ${dischargeUnit} (reduced variate ${yT}).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Gumbel frequency curve — flood against return period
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
          flood ({dischargeUnit})
        </text>
        {xTicks.map((t) => (
          <text key={t} x={xOf(t)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {t}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          return period T (years, log scale)
        </text>
        {/* mean reference line */}
        <line x1={x0} y1={yOf(mean)} x2={x1} y2={yOf(mean)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={x1 - 4} y={yOf(mean) - 6} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          mean {mean} {dischargeUnit}
        </text>
        {/* frequency curve */}
        {curve.length > 0 && <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth={2} />}
        {curve.map((p) => (
          <circle key={p.T} cx={xOf(p.T)} cy={yOf(p.Q)} r={3} fill="var(--accent)" />
        ))}
        {/* design point */}
        <circle cx={xOf(returnPeriod)} cy={yOf(QT)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
        <text x={Math.min(xOf(returnPeriod) + 8, x1 - 120)} y={yOf(QT) - 10} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {returnPeriod}-year flood Q_T = {QT} {dischargeUnit}
        </text>
        <text x={x0} y={y1 + 48} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Gumbel fit: β = {beta}, u = {location} {dischargeUnit} · y_T = {yT} for T = {returnPeriod} years
        </text>
        <text x={x0} y={y1 + 64} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {nYears} years of record — the {returnPeriod}-year value is an extrapolation, and its uncertainty is large
        </text>
      </svg>
    </figure>
  );
}
