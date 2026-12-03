import { SvgLabel } from "./SvgLabel";

/**
 * CompactionCurveOverlay — the multi-series sibling of CompactionCurve. It draws
 * two or more Proctor compaction results on ONE shared pair of axes so they can
 * be compared directly: each series keeps its own fitted curve, measured points,
 * peak (OMC, MDD) and zero-air-voids ceiling, drawn in its own colour. The axis
 * domain spans every series, so nothing is clipped and the peaks line up
 * honestly against each other.
 *
 * Pure presentation of engine output — same maths as the single-series curve
 * (ρd = a·w² + b·w + c; ρd,zav = Gs·ρw/(1 + Gs·w/100)); nothing is derived here
 * beyond sampling the curves each series' coefficients define. A compact,
 * self-contained legend keys colour → peak values so the exported PNG stands on
 * its own; the comparison table below repeats the colour → analysis mapping.
 */
type Series = {
  label: string;
  color: string;
  points: { water: number; dryDensity: number }[];
  fit: { a: number; b: number; c: number };
  peak: { omc: number; mdd: number };
  zav: { gs: number; waterDensity: number };
};

const MONO = "JetBrains Mono, monospace";

export function CompactionCurveOverlay({ series, unit }: { series: Series[]; unit: string }) {
  const W = 380;
  // The legend gets its own band above the plot: one row per series (13px).
  // It used to sit in the plot's top-left corner, where the zero-air-voids
  // lines and the fitted curves run — with four similar peaks the four
  // "MDD … @ …%" rows piled onto the curves at the top.
  const legendH = series.length * 13 + 10;
  const H = 268 + legendH;
  const padL = 46;
  const padR = 14;
  const padT = 16 + legendH;
  const padB = 34;

  const allPoints = series.flatMap((s) => s.points);
  const waters = allPoints.map((p) => p.water);
  const wLo = Math.floor(Math.min(...waters) - 2);
  const wHi = Math.ceil(Math.max(...waters) + 2);

  const fitAt = (s: Series, w: number) => s.fit.a * w * w + s.fit.b * w + s.fit.c;
  const zavAt = (s: Series, w: number) => (s.zav.gs * s.zav.waterDensity) / (1 + (s.zav.gs * w) / 100);

  const N = 48;
  const xs = Array.from({ length: N + 1 }, (_, i) => wLo + ((wHi - wLo) * i) / N);

  const allD = [
    ...allPoints.map((p) => p.dryDensity),
    ...series.flatMap((s) => xs.map((w) => fitAt(s, w))),
    ...series.map((s) => s.peak.mdd),
    ...series.map((s) => zavAt(s, wLo)), // the highest ZAV value in view
  ];
  const dLo = Math.floor((Math.min(...allD) - 0.02) * 20) / 20; // to 0.05
  const dHi = Math.ceil((Math.max(...allD) + 0.02) * 20) / 20;

  const x = (w: number) => padL + ((w - wLo) / (wHi - wLo)) * (W - padL - padR);
  const y = (d: number) => H - padB - ((d - dLo) / (dHi - dLo)) * (H - padT - padB);

  const toPath = (arr: { w: number; d: number }[]) =>
    arr.map((s, i) => `${i === 0 ? "M" : "L"}${x(s.w).toFixed(1)},${y(s.d).toFixed(1)}`).join(" ");

  const xStep = Math.max(1, Math.round((wHi - wLo) / 6));
  const xTicks: number[] = [];
  for (let t = wLo; t <= wHi + 1e-9; t += xStep) xTicks.push(t);

  const yStep = dHi - dLo > 0.6 ? 0.2 : 0.1;
  const yTicks: number[] = [];
  for (let t = dLo; t <= dHi + 1e-9; t += yStep) yTicks.push(Math.round(t * 100) / 100);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Overlaid compaction curves for ${series.length} specimens, compared on shared axes`}
    >
      {/* gridlines */}
      {yTicks.map((t) => (
        <line key={`gy${t}`} x1={x(wLo)} x2={x(wHi)} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}
      {xTicks.map((t) => (
        <line key={`gx${t}`} x1={x(t)} x2={x(t)} y1={y(dLo)} y2={y(dHi)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}

      {/* axes */}
      <line x1={x(wLo)} y1={y(dLo)} x2={x(wHi)} y2={y(dLo)} stroke="var(--border-strong)" strokeWidth={1} />
      <line x1={x(wLo)} y1={y(dLo)} x2={x(wLo)} y2={y(dHi)} stroke="var(--border-strong)" strokeWidth={1} />

      {/* per-series: ZAV ceiling (dashed, faint), fitted curve, points, peak */}
      {series.map((s, si) => {
        const fitSamples = xs.map((w) => ({ w, d: fitAt(s, w) }));
        const zavSamples = xs.map((w) => ({ w, d: zavAt(s, w) }));
        return (
          <g key={`s${si}`}>
            <path
              d={toPath(zavSamples)}
              fill="none"
              stroke={s.color}
              strokeOpacity={0.4}
              strokeWidth={1.25}
              strokeDasharray="4 3"
            />
            <path
              d={toPath(fitSamples)}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {s.points.map((p, i) => (
              <circle
                key={i}
                cx={x(p.water)}
                cy={y(p.dryDensity)}
                r={3.5}
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth={1.5}
              />
            ))}
            <circle cx={x(s.peak.omc)} cy={y(s.peak.mdd)} r={4.5} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
          </g>
        );
      })}

      {/* legend (its own band above the plot — colour → peak values,
          self-contained so the exported PNG reads on its own). */}
      {series.map((s, si) => {
        const ly = 14 + si * 13;
        return (
          <g key={`lg${si}`}>
            <circle cx={padL + 8} cy={ly} r={3.5} fill={s.color} />
            <text x={padL + 16} y={ly + 3.2} fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              MDD {s.peak.mdd} @ {s.peak.omc}%
            </text>
          </g>
        );
      })}

      {/* ticks */}
      {xTicks.map((t) => (
        <text key={`xt${t}`} x={x(t)} y={H - 12} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 9, fontFamily: MONO }}>
          {t}
        </text>
      ))}
      {yTicks.map((t) => (
        <text key={`yt${t}`} x={x(wLo) - 6} y={y(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {t.toFixed(2)}
        </text>
      ))}

      {/* captions */}
      <text x={(x(wLo) + x(wHi)) / 2} y={H - 1} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 9 }}>
        Water content w (%)
      </text>
      <SvgLabel
        x={12}
        y={(y(dLo) + y(dHi)) / 2}
        transform={`rotate(-90 12 ${(y(dLo) + y(dHi)) / 2})`}
        base="Dry density  ρ"
        sub="d"
        tail={` (${unit})`}
        fill="var(--text-faint)"
        size={9}
      />
    </svg>
  );
}
