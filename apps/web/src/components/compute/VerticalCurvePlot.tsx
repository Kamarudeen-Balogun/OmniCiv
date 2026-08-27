import { niceStep, fmtTick } from "./plot-utils";

/**
 * VerticalCurvePlot — a dependency-free profile of an equal-tangent parabolic
 * vertical curve (module trn.vertical_curve). It draws, straight from the
 * deterministic engine output (nothing derived in the UI):
 *
 *   • the two grade tangents — BVC→PVI (incoming g₁) and PVI→EVC (outgoing g₂) —
 *     as dashed lines that meet at the PVI;
 *   • the parabola itself, sampled as the `profile` the engine returns; and
 *   • the high/low turning point, with dashed guides dropped to both axes so the
 *     reader can read its station and elevation straight off the gridlines.
 *
 * Station (x) and elevation (y) use independent linear scales — a profile is
 * conventionally drawn with the vertical scale exaggerated, since the curve is
 * long and shallow — each with round "nice" ticks so any value is cross-checkable.
 *
 * Defaults render the golden crest example (g₁=+2 %, g₂=−4 %, L=300 m, PVI at
 * sta 1000 / elev 100 → K=50, turning point sta 950 / elev 98).
 */
type Pt = { station: number; elevation: number };
type Ctrl = { station: number; elevation: number };

const MONO = "JetBrains Mono, monospace";

export function VerticalCurvePlot({
  curveType = "crest",
  stationUnit = "m",
  elevationUnit = "m",
  bvc = { station: 850, elevation: 97.0 },
  pvi = { station: 1000, elevation: 100.0 },
  evc = { station: 1150, elevation: 94.0 },
  turning = { station: 950, elevation: 98.0, interior: true },
  profile = [
    { station: 850, elevation: 97.0 },
    { station: 865, elevation: 97.2775 },
    { station: 880, elevation: 97.51 },
    { station: 895, elevation: 97.6975 },
    { station: 910, elevation: 97.84 },
    { station: 925, elevation: 97.9375 },
    { station: 940, elevation: 97.99 },
    { station: 955, elevation: 97.9975 },
    { station: 970, elevation: 97.96 },
    { station: 985, elevation: 97.8775 },
    { station: 1000, elevation: 97.75 },
    { station: 1015, elevation: 97.5775 },
    { station: 1030, elevation: 97.36 },
    { station: 1045, elevation: 97.0975 },
    { station: 1060, elevation: 96.79 },
    { station: 1075, elevation: 96.4375 },
    { station: 1090, elevation: 96.04 },
    { station: 1105, elevation: 95.5975 },
    { station: 1120, elevation: 95.11 },
    { station: 1135, elevation: 94.5775 },
    { station: 1150, elevation: 94.0 },
  ],
  className,
}: {
  curveType?: string;
  stationUnit?: string;
  elevationUnit?: string;
  bvc?: Ctrl;
  pvi?: Ctrl;
  evc?: Ctrl;
  turning?: { station: number; elevation: number; interior: boolean };
  profile?: Pt[];
  className?: string;
}) {
  const W = 380;
  const H = 300;
  const padL = 50;
  const padR = 16;
  const padT = 28; // legend row
  const padB = 44; // x ticks + axis title
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Domain over every plotted point — profile + the three control points + the
  // turning point (the PVI usually sits above a crest / below a sag, so it drives
  // the elevation extreme and must be inside the frame for the tangents to land).
  const all: Pt[] = [
    ...profile,
    { station: bvc.station, elevation: bvc.elevation },
    { station: pvi.station, elevation: pvi.elevation },
    { station: evc.station, elevation: evc.elevation },
    { station: turning.station, elevation: turning.elevation },
  ];
  const xs = all.map((p) => p.station);
  const ys = all.map((p) => p.elevation);
  const xPad = Math.max(evc.station - bvc.station, 1e-6) * 0.04;
  const yRaw = Math.max(Math.max(...ys) - Math.min(...ys), 1e-6);
  const minX = Math.min(...xs) - xPad;
  const maxX = Math.max(...xs) + xPad;
  const minY = Math.min(...ys) - yRaw * 0.12;
  const maxY = Math.max(...ys) + yRaw * 0.12;
  const xSpan = maxX - minX;
  const ySpan = maxY - minY;

  const px = (s: number) => padL + ((s - minX) / xSpan) * plotW;
  const py = (e: number) => padT + plotH - ((e - minY) / ySpan) * plotH;

  // Independent "nice" ticks per axis.
  const xStep = niceStep(xSpan / 5);
  const xTicks: number[] = [];
  for (let t = Math.ceil(minX / xStep) * xStep; t <= maxX + 1e-9; t += xStep) {
    xTicks.push(Number(t.toPrecision(12)));
  }
  const yStep = niceStep(ySpan / 5);
  const yTicks: number[] = [];
  for (let t = Math.ceil(minY / yStep) * yStep; t <= maxY + 1e-9; t += yStep) {
    yTicks.push(Number(t.toPrecision(12)));
  }

  const parabola = profile
    .map((p, i) => `${i === 0 ? "M" : "L"}${px(p.station)},${py(p.elevation)}`)
    .join(" ");

  const isCrest = curveType === "crest";
  const hiLo = isCrest ? "high" : "low";
  const bottomY = padT + plotH;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Vertical curve profile (${curveType}): BVC at station ${fmtTick(bvc.station)}, PVI at ${fmtTick(
          pvi.station,
        )}, EVC at ${fmtTick(evc.station)}; ${hiLo} point at station ${fmtTick(turning.station)}, elevation ${fmtTick(
          turning.elevation,
        )} ${elevationUnit}`}
      >
        {/* legend */}
        <g>
          <line x1={padL} x2={padL + 18} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 22} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            curve
          </text>
          <line
            x1={padL + 66}
            x2={padL + 84}
            y1={12}
            y2={12}
            stroke="var(--text-faint)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <text x={padL + 88} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            tangents
          </text>
          {turning.interior && (
            <>
              <circle cx={padL + 150} cy={12} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
              <text x={padL + 158} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
                {hiLo} point
              </text>
            </>
          )}
        </g>

        {/* grid */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x tick values (bottom) */}
        {xTicks.map((t) => (
          <text
            key={`tx${t}`}
            x={px(t)}
            y={bottomY + 13}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}
        {/* y tick values (left) */}
        {yTicks.map((t) => (
          <text
            key={`ty${t}`}
            x={padL - 5}
            y={py(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* grade tangents (dashed): BVC → PVI (g₁) and PVI → EVC (g₂) */}
        <path
          d={`M${px(bvc.station)},${py(bvc.elevation)} L${px(pvi.station)},${py(pvi.elevation)} L${px(evc.station)},${py(
            evc.elevation,
          )}`}
          fill="none"
          stroke="var(--text-faint)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          strokeLinejoin="round"
        />

        {/* the parabola */}
        <path d={parabola} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* turning point + cross-check guides (only when it is a true interior extreme) */}
        {turning.interior && (
          <g>
            <line
              x1={px(turning.station)}
              y1={py(turning.elevation)}
              x2={px(turning.station)}
              y2={bottomY}
              stroke="var(--warning)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <line
              x1={padL}
              y1={py(turning.elevation)}
              x2={px(turning.station)}
              y2={py(turning.elevation)}
              stroke="var(--warning)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle cx={px(turning.station)} cy={py(turning.elevation)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
            <text
              x={px(turning.station) + 7}
              y={py(turning.elevation) + (isCrest ? -6 : 14)}
              fill="var(--warning)"
              style={{ fontSize: 8.5, fontFamily: MONO }}
            >
              {hiLo} {fmtTick(turning.elevation)} {elevationUnit}
            </text>
          </g>
        )}

        {/* control points */}
        {(
          [
            { p: bvc, label: "BVC", anchor: "end" as const, dx: -6, dy: 11 },
            { p: pvi, label: "PVI", anchor: "middle" as const, dx: 0, dy: isCrest ? -8 : 16 },
            { p: evc, label: "EVC", anchor: "start" as const, dx: 6, dy: 11 },
          ]
        ).map(({ p, label, anchor, dx, dy }) => (
          <g key={label}>
            <circle cx={px(p.station)} cy={py(p.elevation)} r={3.2} fill="var(--text-muted)" stroke="var(--surface)" strokeWidth={1.3} />
            <text
              x={px(p.station) + dx}
              y={py(p.elevation) + dy}
              textAnchor={anchor}
              fill="var(--text-muted)"
              style={{ fontSize: 8.5, fontFamily: MONO }}
            >
              {label}
            </text>
          </g>
        ))}

        {/* axis titles */}
        <text
          x={padL + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Station ({stationUnit})
        </text>
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Elevation ({elevationUnit})
        </text>
      </svg>
    </figure>
  );
}
