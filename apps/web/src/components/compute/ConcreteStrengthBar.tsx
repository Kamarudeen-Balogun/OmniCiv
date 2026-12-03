import { niceAxis, fmtTick } from "./plot-utils";
import { SvgLabel } from "./SvgLabel";

/**
 * ConcreteStrengthBar — a dependency-free SVG of a concrete compressive-strength
 * test: one bar per specimen (its reduced strength f_c = P/A), with three
 * horizontal reference lines drawn across them —
 *
 *   • the sample mean f_cm            (dashed, muted)
 *   • the characteristic strength f_ck (solid, primary — the headline result)
 *   • the specified class f_ck,spec    (dashed, warning — the line to clear)
 *
 * so a reader can see at a glance how each cube sits against the mean, the
 * estimated characteristic value and the target class. Pure presentation of
 * engine output; every number (strengths, mean, s, f_ck, conformity) is derived
 * in Python and shown in the Worked Calculation alongside.
 *
 * Axes start at a clean 0 origin and step by round "nice" numbers (see
 * plot-utils.niceAxis) so any strength can be cross-checked off the gridlines.
 *
 * Defaults render the golden example (30/33/36 MPa cubes → f_cm 33, f_ck 28.08,
 * target 25 MPa).
 */
type Bar = { label: string; strength: number };

const MONO = "JetBrains Mono, monospace";

export function ConcreteStrengthBar({
  bars = [
    { label: "1", strength: 30 },
    { label: "2", strength: 33 },
    { label: "3", strength: 36 },
  ],
  mean = 33,
  characteristic = 28.08,
  target = 25,
  unit = "MPa",
  className,
}: {
  bars?: Bar[];
  mean?: number;
  characteristic?: number | null;
  target?: number | null;
  unit?: string;
  className?: string;
}) {
  const W = 348;
  const H = 248;
  const padL = 48;
  const padR = 58; // room for the reference-line tags on the right
  const padT = 16;
  const padB = 46;

  const strengths = bars.map((b) => b.strength);
  const minStrength = strengths.length ? Math.min(...strengths) : 0;
  const refs = [mean, characteristic ?? 0, target ?? 0].filter((v) => v > 0);
  const dataMax = Math.max(...strengths, ...refs, 1);
  const yA = niceAxis(dataMax * 1.15, 5);

  const plotW = W - padL - padR;
  const n = Math.max(1, bars.length);
  const slot = plotW / n;
  const barW = Math.min(slot * 0.6, 46);

  const cx = (i: number) => padL + slot * i + slot / 2;
  const y = (v: number) => H - padB - (v / yA.max) * (H - padT - padB);
  const x0 = padL;
  const x1 = W - padR;

  // Reference lines: [value, colour, dashed, tag]. Drawn only when meaningful.
  const lines: { v: number; color: string; dash?: string; tag: string; width: number }[] = [
    { v: mean, color: "var(--text-muted)", dash: "4 3", tag: `f_cm ${fmtTick(mean)}`, width: 1.5 },
  ];
  if (characteristic != null && characteristic > 0) {
    lines.push({ v: characteristic, color: "var(--primary)", tag: `f_ck ${fmtTick(characteristic)}`, width: 2 });
  }
  if (target != null && target > 0) {
    lines.push({ v: target, color: "var(--warning)", dash: "2 3", tag: `target ${fmtTick(target)}`, width: 1.5 });
  }

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Concrete compressive strengths: mean f_cm = ${fmtTick(mean)} ${unit}${
          characteristic != null ? `, characteristic f_ck = ${fmtTick(characteristic)} ${unit}` : ""
        }`}
      >
        {/* gridlines */}
        {yA.ticks.map((t) => (
          <line key={`g${t}`} x1={x0} x2={x1} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* axes */}
        <line x1={x0} y1={y(0)} x2={x1} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} />
        <line x1={x0} y1={y(0)} x2={x0} y2={y(yA.max)} stroke="var(--border-strong)" strokeWidth={1} />

        {/* y tick values (0 at origin) */}
        {yA.ticks.map((t) => (
          <text
            key={`ty${t}`}
            x={x0 - 7}
            y={y(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* bars — the governing (minimum) specimen is filled a touch stronger */}
        {bars.map((b, i) => {
          const isMin = b.strength === minStrength;
          return (
            <g key={i}>
              <rect
                x={cx(i) - barW / 2}
                y={y(b.strength)}
                width={barW}
                height={Math.max(0, y(0) - y(b.strength))}
                fill="var(--accent)"
                fillOpacity={isMin ? 0.85 : 0.5}
                stroke="var(--accent)"
                strokeWidth={1.25}
                rx={1.5}
              />
              {/* strength value atop each bar */}
              <text
                x={cx(i)}
                y={y(b.strength) - 4}
                textAnchor="middle"
                fill="var(--text-muted)"
                style={{ fontSize: 8.5, fontFamily: MONO }}
              >
                {fmtTick(b.strength)}
              </text>
              {/* specimen label under the axis */}
              <text
                x={cx(i)}
                y={y(0) + 14}
                textAnchor="middle"
                fill="var(--text-faint)"
                style={{ fontSize: 9, fontFamily: MONO }}
              >
                {b.label}
              </text>
            </g>
          );
        })}

        {/* reference lines (mean / characteristic / target) + right-hand tags */}
        {lines.map((l, i) => (
          <g key={`ref${i}`}>
            <line
              x1={x0}
              x2={x1}
              y1={y(l.v)}
              y2={y(l.v)}
              stroke={l.color}
              strokeWidth={l.width}
              strokeDasharray={l.dash}
              strokeLinecap="round"
            />
            <text
              x={x1 + 4}
              y={y(l.v) + 3}
              textAnchor="start"
              fill={l.color}
              style={{ fontSize: 8, fontFamily: MONO }}
            >
              {l.tag}
            </text>
          </g>
        ))}

        {/* axis titles (each on its own line, clear of the ticks) */}
        <text
          x={(x0 + x1) / 2}
          y={H - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          specimen
        </text>
        <SvgLabel
          x={13}
          y={(y(0) + y(yA.max)) / 2}
          transform={`rotate(-90 13 ${(y(0) + y(yA.max)) / 2})`}
          base="f"
          sub="c"
          // Short tail: the full "compressive strength" ran the rotated
          // title to the very top of the viewBox (and past it for a longer
          // unit) — the figure's title already says compressive strength.
          tail={` — strength (${unit})`}
          fill="var(--text-muted)"
          size={9.5}
        />
      </svg>
    </figure>
  );
}
