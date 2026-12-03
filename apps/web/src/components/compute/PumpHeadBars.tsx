/**
 * PumpHeadBars — the total-dynamic-head stack (hyd.pump_sizing), 2D-only:
 * a stacked bar, not geometry. The total dynamic head is the static lift
 * plus the friction and minor losses plus the residual head at delivery;
 * the water and shaft powers ride on the same head. Drawn from the plot
 * payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";

import { wrapSvgText, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function PumpHeadBars({
  HStatic = 20,
  HResidual = 5,
  hf = 8.965,
  hMinor = 2.04,
  H = 36.005,
  PWater = 17.661,
  PShaft = 25.229,
  efficiency = 0.7,
  lengthUnit = "m",
  powerUnit = "kW",
  className,
}: {
  Q?: number;
  HStatic?: number;
  HResidual?: number;
  hf?: number;
  hMinor?: number;
  H?: number;
  V?: number;
  D?: number;
  L?: number;
  suctionStatic?: number;
  hFSuction?: number;
  NPSHa?: number;
  NPSHr?: number | null;
  NPSHMargin?: number | null;
  PWater?: number;
  PShaft?: number;
  efficiency?: number;
  lengthUnit?: string;
  powerUnit?: string;
  className?: string;
}) {
  const W = 460;
  const Hh = 320;
  const axis = niceAxis(H, 4);
  const x0 = 150;
  const x1 = 240;
  const y0 = 44;
  const y1 = 250;
  const yOf = (h: number) => y1 - (h / axis.max) * (y1 - y0);
  // Stack from the bottom: static, friction, minor, residual.
  const segments: { label: string; value: number; color: string }[] = [
    { label: `H_static ${HStatic}`, value: HStatic, color: "var(--accent)" },
    { label: `h_f ${hf}`, value: hf, color: "var(--primary)" },
    { label: `h_minor ${hMinor}`, value: hMinor, color: "var(--primary)" },
    { label: `H_residual ${HResidual}`, value: HResidual, color: "var(--accent)" },
  ];
  let acc = 0;
  const rows = segments.map((s) => {
    const yTop = yOf(acc + s.value);
    const yBot = yOf(acc);
    acc += s.value;
    return { ...s, yTop, yBot };
  });

  const ariaLabel =
    `Total dynamic head ${H} ${lengthUnit}: static lift ${HStatic}, friction loss ${hf}, minor losses ${hMinor}, ` +
    `residual head ${HResidual} ${lengthUnit}; water power ${PWater} ${powerUnit}, shaft power ${PShaft} ${powerUnit} at efficiency ${efficiency}.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Total dynamic head — the head stack
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <text x={x0 - 44} y={(y0 + y1) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 44} ${(y0 + y1) / 2})`}>
          head ({lengthUnit})
        </text>
        {rows.map((r) => (
          <g key={r.label}>
            <rect x={x0} y={r.yTop} width={x1 - x0} height={Math.max(r.yBot - r.yTop, 1)} fill={r.color} fillOpacity={0.45} stroke={r.color} strokeWidth={1} />
            <text
              x={r.yBot - r.yTop > 16 ? (x0 + x1) / 2 : x1 + 8}
              y={r.yBot - r.yTop > 16 ? (r.yTop + r.yBot) / 2 + 4 : (r.yTop + r.yBot) / 2 + 4}
              textAnchor={r.yBot - r.yTop > 16 ? "middle" : "start"}
              fill="var(--text-muted)"
              style={{ fontSize: 10, fontFamily: MONO }}
            >
              {r.label} {lengthUnit}
            </text>
          </g>
        ))}
        <text x={(x0 + x1) / 2} y={yOf(H) - 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          H = {H} {lengthUnit}
        </text>
        <text x={x1 + 16} y={y0 + 30} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          P_w = {PWater} {powerUnit}
        </text>
        {/* The efficiency used to sit on its own line at y0 + 62, where it
            met the h_minor segment label (overlap 193). It now rides on the
            shaft-power line — "P = 25.229 kW (η = 0.7)" is 24 glyphs and
            still ends well inside the viewBox. */}
        <text x={x1 + 16} y={y0 + 46} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          P = {PShaft} {powerUnit} (η = {efficiency})
        </text>
        <text x={x0} y={y1 + 26} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          H = H_static + h_f + h_minor + H_residual
        </text>
        {/* Footer line 2 is 60 glyphs at 10px mono — 360 units from x = 150,
            so it ran 44 past the right edge. Wrap it; the second line lands
            at y1 + 56, still inside the 320 viewBox. */}
        <SvgWrappedText
          lines={wrapSvgText("P_w = ρgQH, P = P_w / η — the same head the elevation shows", W - x0 - 8, 10)}
          x={x0}
          y={y1 + 42}
          size={10}
          anchor="start"
          lineHeight={14}
        />
      </svg>
    </figure>
  );
}
