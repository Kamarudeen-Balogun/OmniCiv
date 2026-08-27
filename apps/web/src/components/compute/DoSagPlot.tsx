import { niceStep, niceAxis, fmtTick } from "./plot-utils";

/**
 * DoSagPlot — a dependency-free dissolved-oxygen sag curve (module env.do_sag).
 * It draws, straight from the deterministic engine output (nothing derived in the
 * UI):
 *
 *   • the saturation line DO_sat, the ceiling the deficit is measured down from;
 *   • the DO-vs-time profile the engine sampled — the characteristic fall and
 *     recovery of the Streeter–Phelps model;
 *   • the mix point (t = 0, DO₀) where the reach starts; and
 *   • the critical point (t_c, DO_min) — the bottom of the sag — with the critical
 *     deficit D_c shown as the gap from the saturation line, and dashed guides
 *     dropped to both axes so the reader reads t_c and DO_min off the gridlines.
 *
 * When a stream velocity is supplied the engine also returns it in km/day, so a
 * second (top) axis maps travel time to distance downstream — where a monitoring
 * station or the most sensitive reach would be assessed.
 *
 * Time (x) and dissolved oxygen (y) use linear scales with round "nice" ticks; the
 * DO axis starts at 0 so the depth of the sag toward anoxia is honestly to scale.
 *
 * Defaults render the golden example (L₀=20, D₀=2, k_d=0.30, k_r=0.60, DO_sat=9,
 * u=0.4 m/s → t_c=1.96 d, DO_min=3.44 mg/L, x_c=67.7 km).
 */
type Pt = { t: number; do: number };

const MONO = "JetBrains Mono, monospace";

export function DoSagPlot({
  timeUnit = "day",
  doUnit = "mg/L",
  doSat = 9.0,
  initial = { t: 0.0, do: 7.0 },
  critical = { t: 1.9593, do: 3.4444, deficit: 5.5556 },
  velocity = 34.56,
  distanceUnit = "km",
  criticalDistance = 67.713,
  profile = [
    { t: 0.0, do: 7.0 },
    { t: 0.1225, do: 6.4463 },
    { t: 0.2449, do: 5.9569 },
    { t: 0.3674, do: 5.5264 },
    { t: 0.4898, do: 5.1496 },
    { t: 0.6123, do: 4.822 },
    { t: 0.7347, do: 4.5393 },
    { t: 0.8572, do: 4.2975 },
    { t: 0.9796, do: 4.0929 },
    { t: 1.1021, do: 3.9222 },
    { t: 1.2246, do: 3.7823 },
    { t: 1.347, do: 3.6703 },
    { t: 1.4695, do: 3.5836 },
    { t: 1.5919, do: 3.5199 },
    { t: 1.7144, do: 3.4767 },
    { t: 1.8368, do: 3.4522 },
    { t: 1.9593, do: 3.4444 },
    { t: 2.0817, do: 3.4517 },
    { t: 2.2042, do: 3.4723 },
    { t: 2.3267, do: 3.5049 },
    { t: 2.4491, do: 3.5482 },
    { t: 2.5716, do: 3.6009 },
    { t: 2.694, do: 3.6618 },
    { t: 2.8165, do: 3.7301 },
    { t: 2.9389, do: 3.8047 },
    { t: 3.0614, do: 3.8848 },
    { t: 3.1838, do: 3.9696 },
    { t: 3.3063, do: 4.0584 },
    { t: 3.4288, do: 4.1505 },
    { t: 3.5512, do: 4.2455 },
    { t: 3.6737, do: 4.3426 },
    { t: 3.7961, do: 4.4416 },
    { t: 3.9186, do: 4.5418 },
    { t: 4.041, do: 4.643 },
    { t: 4.1635, do: 4.7448 },
    { t: 4.2859, do: 4.8468 },
    { t: 4.4084, do: 4.9488 },
    { t: 4.5309, do: 5.0505 },
    { t: 4.6533, do: 5.1516 },
    { t: 4.7758, do: 5.2521 },
    { t: 4.8982, do: 5.3516 },
  ],
  className,
}: {
  timeUnit?: string;
  doUnit?: string;
  doSat?: number;
  initial?: Pt;
  critical?: { t: number; do: number; deficit: number };
  velocity?: number | null;
  distanceUnit?: string;
  criticalDistance?: number | null;
  profile?: Pt[];
  className?: string;
}) {
  const hasDistance = velocity != null && velocity > 0;

  const W = 380;
  const H = 300;
  const padL = 50;
  const padR = 16;
  const padT = hasDistance ? 52 : 30; // legend (+ top distance axis when present)
  const padB = 44; // x ticks + axis title
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // x-domain: mix point (t = 0) to the end of the sampled recovery.
  const tMax = Math.max(...profile.map((p) => p.t), critical.t, 1e-6);
  const minX = 0;
  const maxX = tMax * 1.02;
  const xSpan = maxX - minX;

  // y-domain: 0 → a nice ceiling ≥ saturation, so the sag depth is to scale and
  // the saturation line sits inside the frame.
  const yAxis = niceAxis(doSat * 1.05);
  const minY = 0;
  const maxY = yAxis.max;
  const ySpan = maxY - minY;

  const px = (t: number) => padL + ((t - minX) / xSpan) * plotW;
  const py = (d: number) => padT + plotH - ((d - minY) / ySpan) * plotH;

  const xStep = niceStep(xSpan / 5);
  const xTicks: number[] = [];
  for (let t = 0; t <= maxX + 1e-9; t += xStep) xTicks.push(Number(t.toPrecision(12)));
  const yTicks = yAxis.ticks;

  // Optional top axis: nice distance ticks (km), placed at their travel-time x.
  const dMax = hasDistance ? velocity! * maxX : 0;
  const dStep = hasDistance ? niceStep(dMax / 5) : 0;
  const dTicks: number[] = [];
  if (hasDistance) {
    for (let d = 0; d <= dMax + 1e-9; d += dStep) dTicks.push(Number(d.toPrecision(12)));
  }

  const curve = profile.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.t)},${py(p.do)}`).join(" ");
  const bottomY = padT + plotH;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Dissolved-oxygen sag: saturation ${fmtTick(doSat)} ${doUnit}; minimum ${fmtTick(
          critical.do,
        )} ${doUnit} at travel time ${fmtTick(critical.t)} ${timeUnit}${
          hasDistance && criticalDistance != null ? `, ${fmtTick(criticalDistance)} ${distanceUnit} downstream` : ""
        }; critical deficit ${fmtTick(critical.deficit)} ${doUnit}`}
      >
        {/* legend */}
        <g>
          <line x1={padL} x2={padL + 18} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 22} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            DO(t)
          </text>
          <line
            x1={padL + 60}
            x2={padL + 78}
            y1={12}
            y2={12}
            stroke="var(--text-faint)"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            strokeLinecap="round"
          />
          <text x={padL + 82} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            saturation
          </text>
          <circle cx={padL + 150} cy={12} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + 158} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            critical
          </text>
        </g>

        {/* top distance axis (only when a stream velocity maps time → distance) */}
        {hasDistance && (
          <>
            {dTicks.map((d) => (
              <text
                key={`td${d}`}
                x={px(d / velocity!)}
                y={padT - 6}
                textAnchor="middle"
                fill="var(--text-faint)"
                style={{ fontSize: 8, fontFamily: MONO }}
              >
                {fmtTick(d)}
              </text>
            ))}
            <text
              x={padL + plotW / 2}
              y={padT - 20}
              textAnchor="middle"
              fill="var(--text-muted)"
              style={{ fontSize: 9, fontFamily: MONO }}
            >
              Distance downstream ({distanceUnit})
            </text>
          </>
        )}

        {/* grid */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x tick values (bottom, travel time) */}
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
        {/* y tick values (left, DO) */}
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

        {/* saturation line + label */}
        <line
          x1={padL}
          x2={padL + plotW}
          y1={py(doSat)}
          y2={py(doSat)}
          stroke="var(--text-faint)"
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
        <text x={padL + plotW - 3} y={py(doSat) - 4} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          DO_sat {fmtTick(doSat)}
        </text>

        {/* critical deficit D_c: the gap from saturation down to the sag bottom */}
        <g>
          <line x1={px(critical.t)} y1={py(doSat)} x2={px(critical.t)} y2={py(critical.do)} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <line x1={px(critical.t) - 3} x2={px(critical.t) + 3} y1={py(doSat)} y2={py(doSat)} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <line x1={px(critical.t) - 3} x2={px(critical.t) + 3} y1={py(critical.do)} y2={py(critical.do)} stroke="var(--accent, var(--primary))" strokeWidth={1.5} />
          <text
            x={px(critical.t) + 6}
            y={(py(doSat) + py(critical.do)) / 2 + 3}
            fill="var(--accent, var(--primary))"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            D_c {fmtTick(critical.deficit)}
          </text>
        </g>

        {/* the sag curve */}
        <path d={curve} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* critical point + guides to both axes */}
        <g>
          <line
            x1={px(critical.t)}
            y1={py(critical.do)}
            x2={px(critical.t)}
            y2={bottomY}
            stroke="var(--warning)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <line
            x1={padL}
            y1={py(critical.do)}
            x2={px(critical.t)}
            y2={py(critical.do)}
            stroke="var(--warning)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <circle cx={px(critical.t)} cy={py(critical.do)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={px(critical.t) + 7} y={py(critical.do) + 14} fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            min {fmtTick(critical.do)} {doUnit}
          </text>
        </g>

        {/* mix point (t = 0) */}
        <g>
          <circle cx={px(initial.t)} cy={py(initial.do)} r={3.2} fill="var(--text-muted)" stroke="var(--surface)" strokeWidth={1.3} />
          <text x={px(initial.t) + 6} y={py(initial.do) - 5} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            mix {fmtTick(initial.do)}
          </text>
        </g>

        {/* axis titles */}
        <text
          x={padL + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Travel time ({timeUnit})
        </text>
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Dissolved oxygen ({doUnit})
        </text>
      </svg>
    </figure>
  );
}
