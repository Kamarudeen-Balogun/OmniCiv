import { fmtTick, niceAxis } from "./plot-utils";

/**
 * HorizontalCurveChart — dependency-free design figure for trn.horizontal_curve.
 *
 * The required super-elevation e = V²/(K·R) − f_max is swept against the curve
 * radius at the reference speed. It is the heart of horizontal-curve design read
 * in one picture:
 *
 *   • the e_req curve falls as the radius grows (a flatter curve needs less
 *     banking);
 *   • the e_max ceiling (dashed) is the most super-elevation you may build — where
 *     the curve meets it sits the minimum radius R_min (sharper than that is
 *     infeasible: the shaded band);
 *   • where e_req crosses zero sits R_nc, beyond which a normal crown suffices
 *     (side friction alone holds the vehicle);
 *   • the faint e + f demand curve above it shows the constant f_max gap the tyres
 *     supply;
 *   • the operating point marks the curve as designed / built.
 *
 * Nothing is derived in the drawing — the curve, e_max, f_max, R_min, R_nc and the
 * operating point all come straight from the engine. Defaults render the flagship
 * (metric, V = 80 km/h, e_max = 0.07, f_max = 0.15 ⇒ R_min = 229.062 m).
 */

const MONO = "JetBrains Mono, monospace";

type CurvePt = { R: number; eReq: number; ef: number };

const DEFAULT_CURVE: CurvePt[] = [
  { R: 114.531, eReq: 0.29, ef: 0.44 },
  { R: 153.567, eReq: 0.17816, ef: 0.32816 },
  { R: 192.603, eReq: 0.11164, ef: 0.26164 },
  { R: 231.639, eReq: 0.06755, ef: 0.21755 },
  { R: 270.675, eReq: 0.03618, ef: 0.18618 },
  { R: 309.711, eReq: 0.01271, ef: 0.16271 },
  { R: 348.747, eReq: -0.0055, ef: 0.1445 },
  { R: 387.783, eReq: -0.02005, ef: 0.12995 },
  { R: 426.819, eReq: -0.03193, ef: 0.11807 },
  { R: 465.855, eReq: -0.04182, ef: 0.10818 },
  { R: 504.891, eReq: -0.05019, ef: 0.09981 },
  { R: 543.927, eReq: -0.05735, ef: 0.09265 },
  { R: 582.963, eReq: -0.06356, ef: 0.08644 },
  { R: 621.999, eReq: -0.06898, ef: 0.08102 },
  { R: 661.035, eReq: -0.07377, ef: 0.07623 },
  { R: 700.071, eReq: -0.07802, ef: 0.07198 },
  { R: 739.107, eReq: -0.08182, ef: 0.06818 },
];

export function HorizontalCurveChart({
  mode = "min_radius",
  speed = 80,
  speedUnit = "km/h",
  lengthUnit = "m",
  eMax = 0.07,
  fMax = 0.15,
  rMin = 229.062,
  rNc = 335.958,
  curve = DEFAULT_CURVE,
  operating = { R: 229.062, e: 0.07, label: "R_min" },
  className,
}: {
  mode?: string;
  speed?: number;
  speedUnit?: string;
  lengthUnit?: string;
  eMax?: number;
  fMax?: number;
  rMin?: number | null;
  rNc?: number | null;
  curve?: CurvePt[];
  operating?: { R: number; e: number; label: string };
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const padL = 48;
  const padT = 22;
  const padB = 46;
  const padR = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const pts = curve.filter((c) => Number.isFinite(c.R) && c.R > 0 && Number.isFinite(c.eReq));

  // x-axis (radius) from a clean 0 origin to a nice ceiling covering the curve,
  // the operating radius and both design radii.
  const rData = [...pts.map((c) => c.R), operating.R, rMin ?? 0, rNc ?? 0].filter(
    (v) => Number.isFinite(v) && v > 0,
  );
  const xAxis = niceAxis(Math.max(...rData, 1), 5);
  const xMax = xAxis.max;

  // y-axis (super-elevation fraction): a legible band around e_max so the ceiling
  // and the zero crossing stay readable even though e_req runs high at small R.
  const opE = operating.e ?? 0;
  const yTopRaw = Math.max(eMax * 1.6, opE * 1.3, 0.04);
  const yStep = yTopRaw <= 0.12 ? 0.02 : yTopRaw <= 0.3 ? 0.05 : 0.1;
  const yTop = Math.ceil(yTopRaw / yStep - 1e-9) * yStep;
  const hasNeg = pts.some((c) => c.eReq < 0) || opE < 0;
  const yBottom = hasNeg ? -yStep : 0;

  const px = (r: number) => padL + (r / xMax) * plotW;
  const py = (e: number) => padT + plotH - ((e - yBottom) / (yTop - yBottom)) * plotH;

  const yTicks: number[] = [];
  for (let v = yBottom; v <= yTop + 1e-9; v += yStep) yTicks.push(Number(v.toFixed(4)));
  const xTicks = xAxis.ticks.filter((t) => t <= xMax + 1e-6);

  const eReqPath = pts
    .map((c, i) => `${i === 0 ? "M" : "L"}${px(c.R).toFixed(2)},${py(c.eReq).toFixed(2)}`)
    .join(" ");
  const efPath = pts
    .map((c, i) => `${i === 0 ? "M" : "L"}${px(c.R).toFixed(2)},${py(c.ef).toFixed(2)}`)
    .join(" ");

  const eMaxY = py(eMax);
  const zeroY = py(0);
  const showRMin = rMin != null && rMin > 0 && rMin <= xMax;
  const showRNc = rNc != null && rNc > 0 && rNc <= xMax;
  // Clip the curves to the plot rectangle; id keyed to the case so two charts on
  // one page never share a clip.
  const clipId = `hc-clip-${Math.round((rMin ?? operating.R) * 100)}-${Math.round(eMax * 10000)}`;
  const uSpeed = `${fmtTick(speed)} ${speedUnit}`;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Required super-elevation versus curve radius at ${uSpeed}. The maximum super-elevation e_max = ${fmtTick(
          eMax,
        )} caps the banking${
          showRMin ? `, setting the minimum radius R_min = ${fmtTick(rMin!)} ${lengthUnit}` : ""
        }${
          showRNc ? `; beyond R_nc = ${fmtTick(rNc!)} ${lengthUnit} a normal crown suffices` : ""
        }. Operating point at R = ${fmtTick(operating.R)} ${lengthUnit}, e = ${fmtTick(opE)}.`}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={padL} y={padT} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* super-elevation grid + ticks */}
        {yTicks.map((t) => (
          <line
            key={`gy${t}`}
            x1={padL}
            x2={padL + plotW}
            y1={py(t)}
            y2={py(t)}
            stroke="var(--grid-line)"
            strokeWidth={1}
          />
        ))}
        {yTicks.map((t) => (
          <text
            key={`ty${t}`}
            x={padL - 6}
            y={py(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* infeasible band: radius sharper than R_min needs e > e_max */}
        {showRMin ? (
          <rect
            x={padL}
            y={padT}
            width={Math.max(0, px(rMin!) - padL)}
            height={Math.max(0, eMaxY - padT)}
            fill="var(--warning)"
            fillOpacity={0.08}
          />
        ) : null}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* radius ticks */}
        {xTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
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

        {/* e = 0 baseline (normal crown) when the axis dips below zero */}
        {yBottom < 0 ? (
          <>
            <line x1={padL} x2={padL + plotW} y1={zeroY} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="2 2" />
            <text x={padL + 4} y={zeroY - 3} fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
              e = 0 (normal crown)
            </text>
          </>
        ) : null}

        {/* faint e + f demand curve (the constant f_max above e_req) */}
        <path
          d={efPath}
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth={1.25}
          strokeDasharray="4 3"
          strokeOpacity={0.6}
          clipPath={`url(#${clipId})`}
        />

        {/* required super-elevation curve */}
        <path
          d={eReqPath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath={`url(#${clipId})`}
        />

        {/* e_max ceiling */}
        {eMaxY >= padT && eMaxY <= bottomY ? (
          <>
            <line x1={padL} x2={padL + plotW} y1={eMaxY} y2={eMaxY} stroke="var(--success, #22c55e)" strokeWidth={1.5} strokeDasharray="5 3" />
            <text x={padL + plotW - 3} y={eMaxY - 4} textAnchor="end" fill="var(--success, #22c55e)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              e_max = {fmtTick(eMax)}
            </text>
          </>
        ) : null}

        {/* R_min marker */}
        {showRMin ? (
          <g>
            <line x1={px(rMin!)} y1={padT} x2={px(rMin!)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <text x={px(rMin!) + 3} y={padT + 9} fill="var(--warning)" style={{ fontSize: 8, fontFamily: MONO }}>
              R_min = {fmtTick(rMin!)}
            </text>
          </g>
        ) : null}

        {/* R_nc marker */}
        {showRNc ? (
          <g>
            <line x1={px(rNc!)} y1={padT} x2={px(rNc!)} y2={bottomY} stroke="var(--accent, #6366f1)" strokeWidth={1} strokeDasharray="3 3" />
            <text x={px(rNc!) + 3} y={padT + 20} fill="var(--accent, #6366f1)" style={{ fontSize: 8, fontFamily: MONO }}>
              R_nc = {fmtTick(rNc!)}
            </text>
          </g>
        ) : null}

        {/* operating point */}
        {Number.isFinite(operating.R) && operating.R > 0 ? (
          <g>
            <circle cx={px(operating.R)} cy={py(opE)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
            <text
              x={px(operating.R) + 7}
              y={py(opE) + (opE > yTop * 0.7 ? 12 : -6)}
              textAnchor={px(operating.R) > padL + plotW * 0.8 ? "end" : "start"}
              fill="var(--warning)"
              style={{ fontSize: 8.5, fontFamily: MONO }}
            >
              {operating.label}: R = {fmtTick(operating.R)}, e = {fmtTick(opE)}
            </text>
          </g>
        ) : null}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          curve radius R ({lengthUnit}) — required e at {uSpeed}
        </text>

        {/* y-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          super-elevation e
        </text>
      </svg>
    </figure>
  );
}
