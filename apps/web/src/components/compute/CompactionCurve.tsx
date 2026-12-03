import { SvgLabel } from "./SvgLabel";

/**
 * CompactionCurve — dependency-free SVG for Proctor compaction (module
 * geotech.compaction). Pure presentation of engine output:
 *
 *   • the measured points, each reduced to a dry density ρd = ρ/(1 + w/100);
 *   • the fitted compaction curve ρd = a·w² + b·w + c;
 *   • the zero-air-voids ceiling ρd,zav = Gs·ρw/(1 + Gs·w/100) — the physical
 *     upper bound at S = 100 %, which the peak must sit below;
 *   • the peak marked at (OMC, MDD) with crosshairs to both axes.
 *
 * All numbers come from the Python engine; nothing is derived here beyond
 * sampling the two curves the engine's coefficients define.
 */
type Point = { water: number; dryDensity: number };

const MONO = "JetBrains Mono, monospace";

export function CompactionCurve({
  points,
  fit,
  peak,
  zav,
  unit,
}: {
  points: Point[];
  fit: { a: number; b: number; c: number };
  peak: { omc: number; mdd: number };
  zav: { gs: number; waterDensity: number };
  unit: string;
}) {
  const W = 340;
  const H = 262;
  const padL = 46;
  const padR = 14;
  const padT = 16;
  const padB = 34;

  const waters = points.map((p) => p.water);
  const wLo = Math.floor(Math.min(...waters) - 2);
  const wHi = Math.ceil(Math.max(...waters) + 2);

  const fitAt = (w: number) => fit.a * w * w + fit.b * w + fit.c;
  const zavAt = (w: number) => (zav.gs * zav.waterDensity) / (1 + (zav.gs * w) / 100);

  // Sample both curves across the plotted range.
  const N = 48;
  const xs = Array.from({ length: N + 1 }, (_, i) => wLo + ((wHi - wLo) * i) / N);
  const fitSamples = xs.map((w) => ({ w, d: fitAt(w) }));
  const zavSamples = xs.map((w) => ({ w, d: zavAt(w) }));

  const allD = [
    ...points.map((p) => p.dryDensity),
    ...fitSamples.map((s) => s.d),
    peak.mdd,
    zavAt(wLo), // the highest ZAV value in view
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
      aria-label={`Compaction curve: maximum dry density ${peak.mdd} ${unit} at optimum moisture content ${peak.omc}%, below the zero-air-voids line`}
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

      {/* zero-air-voids ceiling (dashed) */}
      <path d={toPath(zavSamples)} fill="none" stroke="var(--text-faint)" strokeWidth={1.5} strokeDasharray="4 3" />
      <text
        x={x(zavSamples[Math.floor(N * 0.62)].w) - 2}
        y={y(zavSamples[Math.floor(N * 0.62)].d) - 5}
        textAnchor="end"
        fill="var(--text-faint)"
        style={{ fontSize: 8.5, fontFamily: MONO }}
      >
        zero air voids (S=100%)
      </text>

      {/* fitted compaction curve */}
      <path d={toPath(fitSamples)} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

      {/* peak crosshair */}
      <line x1={x(peak.omc)} y1={y(dLo)} x2={x(peak.omc)} y2={y(peak.mdd)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />
      <line x1={x(wLo)} y1={y(peak.mdd)} x2={x(peak.omc)} y2={y(peak.mdd)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />

      {/* measured points */}
      {points.map((p, i) => (
        <circle key={i} cx={x(p.water)} cy={y(p.dryDensity)} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
      ))}

      {/* peak (OMC, MDD) — labels sit right of the peak, unless the peak is
          near the right edge, in which case they flip to the left so the
          text never runs past the viewBox. */}
      <circle cx={x(peak.omc)} cy={y(peak.mdd)} r={5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={2} />
      {(() => {
        const mddText = `MDD ${peak.mdd}`;
        const omcText = `OMC ${peak.omc}%`;
        const widest = Math.max(mddText.length, omcText.length) * 5.7;
        const flip = x(peak.omc) + 8 + widest > W - 4;
        const tx = flip ? x(peak.omc) - 8 : x(peak.omc) + 8;
        const anchor = flip ? "end" : "start";
        return (
          <>
            <text x={tx} y={y(peak.mdd) - 6} textAnchor={anchor} fill="var(--primary)" style={{ fontSize: 9.5, fontFamily: MONO, fontWeight: 600 }}>
              {mddText}
            </text>
            <text x={tx} y={y(peak.mdd) + 6} textAnchor={anchor} fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO }}>
              {omcText}
            </text>
          </>
        );
      })()}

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
