/**
 * FilterBedsPlan — the rapid-sand filter bed plan (env.water_filtration),
 * 2D. The module sizes area only, so the beds are drawn square — a
 * disclosed schematic shape — each with side √A_f, in a row. The
 * one-bed-out velocity is the check that matters: lose a bed and the
 * rest run faster than the design rate. Drawn from the plot payload only.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function FilterBedsPlan({
  nBeds = 4,
  bedArea = 21,
  bedSideM = 4.58,
  totalArea = 83.33,
  areaProvided = 84,
  filtrationRate = 5,
  vActual = 4.96,
  vOneOut = 6.61,
  Qm3h = 416.67,
  backwashM3Day = 420,
  backwashPct = 4.2,
  className,
}: {
  nBeds?: number;
  bedArea?: number;
  bedSideM?: number;
  totalArea?: number;
  areaProvided?: number;
  filtrationRate?: number;
  vActual?: number;
  vOneOut?: number | null;
  Qm3h?: number;
  backwashM3Day?: number;
  backwashPct?: number;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const yTop = 84;
  const gap = 10;
  const availW = W - 60;
  const bedPx = Math.min(84, (availW - gap * (nBeds - 1)) / Math.max(nBeds, 1));
  const totalW = nBeds * bedPx + (nBeds - 1) * gap;
  const xStart = (W - totalW) / 2;
  const overRate = vOneOut != null && vOneOut > filtrationRate;

  // Footer lines wrap inside the viewBox (lines 2 and 3 ran 25 / 13 past
  // the right edge) and the viewBox grows for the extra lines; each block
  // starts 16 below the previous block's last line.
  const FOOT1 = wrapSvgText(
    `Q = ${Qm3h} m³/h · v = ${vActual} m/day (design rate ${filtrationRate} m/day)`,
    W - xStart - 8,
    10,
  );
  const FOOT2 = wrapSvgText(
    vOneOut != null
      ? overRate
        ? `One bed out: the remaining beds run at ${vOneOut} m/day — above the design rate`
        : `One bed out: the remaining beds run at ${vOneOut} m/day`
      : `Single bed: there is no bed to take out of service`,
    W - xStart - 8,
    10,
  );
  const FOOT3 = wrapSvgText(
    `${nBeds} × ${bedArea} m² = ${areaProvided} m² provided vs ${totalArea} m² required · backwash ${backwashPct}% of flow`,
    W - xStart - 8,
    10,
  );
  const FOOT4 = wrapSvgText(
    `Beds drawn square — the module sizes area only, not shape`,
    W - xStart - 8,
    10,
  );
  const Hh =
    H +
    wrappedExtraHeight(FOOT1, 14) +
    wrappedExtraHeight(FOOT2, 14) +
    wrappedExtraHeight(FOOT3, 14) +
    wrappedExtraHeight(FOOT4, 14);
  const FOOT1_Y = yTop + bedPx + 34;
  const FOOT2_Y = FOOT1_Y + (FOOT1.length - 1) * 14 + 16;
  const FOOT3_Y = FOOT2_Y + (FOOT2.length - 1) * 14 + 16;
  const FOOT4_Y = FOOT3_Y + (FOOT3.length - 1) * 14 + 16;

  const ariaLabel =
    `${nBeds} filter beds, each ${bedArea} m² (${bedSideM} m square), ${areaProvided} m² provided against ` +
    `${totalArea} m² required. Flow ${Qm3h} m³/h at ${vActual} m/day against a design rate of ${filtrationRate} m/day; ` +
    (vOneOut != null
      ? `with one bed out of service the rest run at ${vOneOut} m/day${overRate ? ", above the design rate" : ""}.`
      : `with a single bed there is no bed to take out of service.`) +
    ` Backwash uses ${backwashM3Day} m³/day (${backwashPct}% of flow).`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Rapid-sand filter — bed plan (top view)
        </text>
        {Array.from({ length: nBeds }, (_, i) => {
          const x = xStart + i * (bedPx + gap);
          return (
            <g key={i}>
              <rect x={x} y={yTop} width={bedPx} height={bedPx} fill="var(--primary)" fillOpacity={0.18} stroke="var(--border-strong)" strokeWidth={1.5} />
              <text x={x + bedPx / 2} y={yTop + bedPx / 2 - 4} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                bed {i + 1}
              </text>
              <text x={x + bedPx / 2} y={yTop + bedPx / 2 + 12} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {bedArea} m²
              </text>
              <text x={x + bedPx / 2} y={yTop + bedPx + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {bedSideM} m
              </text>
            </g>
          );
        })}
        <SvgWrappedText lines={FOOT1} x={xStart} y={FOOT1_Y} size={10} anchor="start" lineHeight={14} grow="down" />
        <SvgWrappedText lines={FOOT2} x={xStart} y={FOOT2_Y} size={10} anchor="start" lineHeight={14} grow="down" fill={overRate ? "var(--accent)" : "var(--text-muted)"} />
        <SvgWrappedText lines={FOOT3} x={xStart} y={FOOT3_Y} size={10} anchor="start" lineHeight={14} grow="down" />
        <SvgWrappedText lines={FOOT4} x={xStart} y={FOOT4_Y} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}
