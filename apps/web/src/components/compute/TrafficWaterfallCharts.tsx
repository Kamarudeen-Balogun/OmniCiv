/**
 * TrafficWaterfallCharts — the pavement-traffic diagrams
 * (transport.pavement_traffic), 2D only: the waterfall from AADT down to
 * daily ESALs (each factor applied in turn) and the cumulative design
 * traffic by year, ending at W18. Drawn from the plot payload only.
 * No 3D: a funnel and a growth curve have no geometry.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function TrafficFunnel({
  funnel = [],
  esalDay = 0,
  w18Millions = 0,
  className,
}: {
  funnel?: { label: string; value: number }[];
  esalDay?: number;
  w18Millions?: number;
  className?: string;
}) {
  const W = 460;
  const x0 = 110;
  const x1 = 380;
  // The two footer lines are start-anchored at x = 110 and run past the
  // right edge (by 118 and 136). Wrap them inside the viewBox and grow the
  // height for the extra lines; the W18 line below stays a single line.
  const FOOT1 = wrapSvgText(
    "Only the heavy vehicles damage the pavement, only the design direction counts,",
    W - x0 - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `only the design lane counts — ${esalDay} of ${fmtTick(funnel[0]?.value ?? 0)} vehicles/day reach the design as ESALs.`,
    W - x0 - 8,
    10,
  );
  const H = 320 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);
  const maxV = Math.max(...funnel.map((f) => f.value), 1);
  const rowH = 40;
  const top = 44;
  const xOf = (v: number) => x0 + (v / maxV) * (x1 - x0);
  const ariaLabel =
    `Traffic waterfall: AADT ${funnel[0]?.value ?? 0} vehicles/day falls factor by factor ` +
    `to ${esalDay} ESALs/day in the design lane.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          From AADT to daily ESALs — each factor in turn
        </text>
        {funnel.map((f, i) => {
          const y = top + i * rowH;
          const w = Math.max(3, xOf(f.value) - x0);
          return (
            <g key={f.label}>
              <text x={x0 - 8} y={y + 15} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {f.label}
              </text>
              <rect x={x0} y={y} width={w} height={22} fill="var(--accent)" opacity={i === funnel.length - 1 ? 1 : 0.85 - i * 0.12} />
              <text x={x0 + w + 6} y={y + 15} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {fmtTick(f.value)}
              </text>
            </g>
          );
        })}
        <SvgWrappedText
          lines={FOOT1}
          x={x0}
          y={top + funnel.length * rowH + 8}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="down"
        />
        <SvgWrappedText
          lines={FOOT2}
          x={x0}
          y={top + funnel.length * rowH + 24 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14)}
          size={10}
          anchor="start"
          lineHeight={14}
          grow="up"
        />
        <text x={x0} y={top + funnel.length * rowH + 40 + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          W18 = {w18Millions} × 10⁶ ESALs over the design life.
        </text>
      </svg>
    </figure>
  );
}

export function TrafficGrowthChart({
  growthCurve = [],
  w18Millions = 0,
  designLife = 0,
  growthRatePct = 0,
  className,
}: {
  growthCurve?: { year: number; cumMillions: number }[];
  w18Millions?: number;
  designLife?: number;
  growthRatePct?: number;
  className?: string;
}) {
  const W = 460;
  const H = 320;
  const x0 = 64;
  const x1 = 440;
  const y0 = 44;
  const y1 = 246;
  const maxYear = Math.max(designLife, 1);
  const maxCum = Math.max(w18Millions, 1);
  const axis = niceAxis(maxCum, 4);
  const xOf = (yr: number) => x0 + (yr / maxYear) * (x1 - x0);
  const yOf = (c: number) => y1 - (c / axis.max) * (y1 - y0);
  const line = growthCurve.map((p) => `${xOf(p.year).toFixed(1)},${yOf(p.cumMillions).toFixed(1)}`).join(" ");
  const ariaLabel =
    `Cumulative design traffic grows from 0 to ${w18Millions} million ESALs over ${designLife} years ` +
    `at ${growthRatePct}% growth per year.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Cumulative design traffic — compound growth
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={18} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 18 ${(y0 + y1) / 2})`}>
          ×10⁶ ESALs
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} x={xOf(f * maxYear)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            {fmtTick(f * maxYear)}
          </text>
        ))}
        <text x={(x0 + x1) / 2} y={y1 + 32} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          year
        </text>
        {growthCurve.length > 0 && <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth={2} />}
        <circle cx={xOf(maxYear)} cy={yOf(w18Millions)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
        <text x={Math.min(xOf(maxYear) - 8, x1 - 170)} y={yOf(w18Millions) - 10} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          W18 = {w18Millions} × 10⁶ ESALs
        </text>
        <text x={x0} y={y1 + 48} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {maxYear} years at {growthRatePct}% growth is not {maxYear} years of today&apos;s traffic —
        </text>
        <text x={x0} y={y1 + 64} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          growth compounds, so the road carries more than {maxYear} years&apos; worth.
        </text>
      </svg>
    </figure>
  );
}
