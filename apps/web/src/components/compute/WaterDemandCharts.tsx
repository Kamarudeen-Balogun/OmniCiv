/**
 * WaterDemandCharts — the town's water demand (env.water_demand), 2D-only:
 * scalar demands and a storage stack, not geometry. Two figures: the
 * demand ladder (average, gross, peak-day, peak-hour) and the storage
 * stack (balance storage plus fire storage). Drawn from the plot payload
 * only.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, svgTextWidth, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function WaterDemandBars({
  ADD_m3d = 1500,
  ADDGrossM3d = 1500,
  peakDayM3d = 2250,
  peakHourM3d = 3750,
  demandUnit = "m³/day",
  volumeUnit = "m³",
  className,
}: {
  ADD_m3d?: number;
  ADDGrossM3d?: number;
  peakDayM3d?: number;
  peakHourM3d?: number;
  storageBalanceM3?: number;
  fireM3?: number;
  storageM3?: number;
  storageDays?: number;
  demandUnit?: string;
  volumeUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 240;
  const rows: { label: string; value: number; color: string }[] = [
    { label: `ADD ${ADD_m3d}`, value: ADD_m3d, color: "var(--primary)" },
    { label: `ADD (gross) ${ADDGrossM3d}`, value: ADDGrossM3d, color: "var(--primary)" },
    { label: `peak day ${peakDayM3d}`, value: peakDayM3d, color: "var(--accent)" },
    { label: `peak hour ${peakHourM3d}`, value: peakHourM3d, color: "var(--accent)" },
  ];
  const maxV = Math.max(...rows.map((r) => r.value), 1);
  const axis = niceAxis(maxV, 4);
  // x0 = 80: the end-anchored row labels need it — "ADD (gross)" is 66 wide
  // and at x0 = 44 it started 30 past the left edge.
  const x0 = 80;
  const x1 = 420;
  const y0 = 40;
  const rowH = 34;
  const gap = 10;
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);

  // Footer wraps inside the viewBox (it ran 46 past the right edge) and
  // sits below the tick labels it used to share a baseline with (y=232):
  // +16 clearance on top of the wrap's extra height.
  const FOOT = wrapSvgText(
    `The peak hour is the design flow the pipes and pumps must carry — ${peakHourM3d} ${demandUnit}`,
    W - x0 - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT, 14) + 16;

  const ariaLabel =
    `Demand ladder: average day demand ${ADD_m3d} ${demandUnit}, gross ${ADDGrossM3d}, ` +
    `peak day ${peakDayM3d}, peak hour ${peakHourM3d} ${demandUnit}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Demand ladder — average day to peak hour
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={y0} x2={xOf(t)} y2={y0 + rows.length * (rowH + gap)} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={y0 + rows.length * (rowH + gap) + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          // Value label: outside the bar end when it fits, otherwise
          // end-anchored inside the bar — the peak-hour value ran 8.5 past
          // the right edge.
          const vLabel = `${r.value} ${demandUnit}`;
          const vOutside = xOf(r.value) + 6 + svgTextWidth(vLabel, 10) <= W - 4;
          return (
            <g key={r.label}>
              <text x={x0 - 8} y={y0 + i * (rowH + gap) + rowH / 2 + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.label.split(" ").slice(0, -1).join(" ")}
              </text>
              <rect x={x0} y={y0 + i * (rowH + gap)} width={Math.max(xOf(r.value) - x0, 1)} height={rowH} fill={r.color} fillOpacity={0.45} stroke={r.color} strokeWidth={1} />
              <text
                x={vOutside ? xOf(r.value) + 6 : xOf(r.value) - 6}
                y={y0 + i * (rowH + gap) + rowH / 2 + 3}
                textAnchor={vOutside ? "start" : "end"}
                fill="var(--text-muted)"
                style={{ fontSize: 10, fontFamily: MONO }}
              >
                {vLabel}
              </text>
            </g>
          );
        })}
        <SvgWrappedText lines={FOOT} x={x0} y={Hh - 8} size={10} anchor="start" lineHeight={14} grow="up" />
      </svg>
    </figure>
  );
}

export function WaterDemandStorage({
  ADD_m3d = 1500,
  ADDGrossM3d = 1500,
  peakDayM3d = 2250,
  peakHourM3d = 3750,
  storageBalanceM3 = 1125,
  fireM3 = 100,
  storageM3 = 1225,
  storageDays = 0.5,
  volumeUnit = "m³",
  className,
}: {
  ADD_m3d?: number;
  ADDGrossM3d?: number;
  peakDayM3d?: number;
  peakHourM3d?: number;
  storageBalanceM3?: number;
  fireM3?: number;
  storageM3?: number;
  storageDays?: number;
  demandUnit?: string;
  volumeUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 280;
  const barX = 150;
  const barW = 90;
  const barTop = 44;
  const barBot = 200;
  const totalH = barBot - barTop;
  const scale = totalH / Math.max(storageM3, 0.01);
  const balanceH = storageBalanceM3 * scale;
  const fireH = fireM3 * scale;
  const splitY = barTop + fireH; // balance storage below, fire storage on top
  // (was barTop + balanceH: the balance rect then ran 187..331, past the
  // bar bottom and out of the viewBox, and its label sat at y=263 where the
  // wrapped footer now lands)

  // Footers wrap inside the viewBox (they ran 128 / 194 past the right
  // edge) and the viewBox grows for the extra lines; the first line stays
  // at its original baseline under the bar and the second block starts 16
  // below the first block's last line.
  const FOOT1 = wrapSvgText(
    `Storage covers the demand the supply cannot meet in the hour it is needed`,
    W - barX - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    `Peak day ${peakDayM3d} and peak hour ${peakHourM3d} are flows, not volumes — they size pipes, not tanks`,
    W - barX - 8,
    10,
  );
  const Hh = H + wrappedExtraHeight(FOOT1, 14) + wrappedExtraHeight(FOOT2, 14);
  const FOOT2_Y = barBot + 24 + (FOOT1.length - 1) * 14 + 16;

  const ariaLabel =
    `Storage stack: ${storageM3} ${volumeUnit} total — ${storageBalanceM3} ${volumeUnit} of balance storage ` +
    `(${storageDays} days at the average demand) plus ${fireM3} ${volumeUnit} of fire storage.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Storage — balance plus fire reserve
        </text>
        <rect x={barX} y={barTop} width={barW} height={Math.max(fireH, 1)} fill="var(--accent)" fillOpacity={0.55} stroke="var(--accent)" strokeWidth={1} />
        <rect x={barX} y={splitY} width={barW} height={Math.max(balanceH, 1)} fill="var(--primary)" fillOpacity={0.35} stroke="var(--primary)" strokeWidth={1} />
        <text x={barX + barW / 2} y={barTop + Math.max(fireH, 1) / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          fire {fireM3}
        </text>
        <text x={barX + barW / 2} y={splitY + balanceH / 2 + 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          balance {storageBalanceM3}
        </text>
        <text x={barX + barW / 2} y={barTop - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          storage {storageM3} {volumeUnit}
        </text>
        <text x={barX + barW + 16} y={barTop + 24} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Balance = ADD × {storageDays} days
        </text>
        <text x={barX + barW + 16} y={barTop + 40} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          = {ADD_m3d} × {storageDays}
        </text>
        <text x={barX + barW + 16} y={barTop + 56} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          = {storageBalanceM3} {volumeUnit}
        </text>
        <text x={barX + barW + 16} y={barTop + 80} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          Fire storage is a fixed
        </text>
        <text x={barX + barW + 16} y={barTop + 96} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          reserve on top of it.
        </text>
        <SvgWrappedText lines={FOOT1} x={barX} y={barBot + 24} size={10} anchor="start" lineHeight={14} grow="down" />
        <SvgWrappedText lines={FOOT2} x={barX} y={FOOT2_Y} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}
