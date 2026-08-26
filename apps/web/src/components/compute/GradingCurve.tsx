/**
 * GradingCurve — dependency-free SVG for a particle-size distribution (module
 * geotech.particle_size). Pure presentation of engine output on the conventional
 * semi-logarithmic grading chart:
 *
 *   • percent passing (0–100 %, linear y) against particle size (log₁₀ x);
 *   • the grading curve through the measured sieve points (straight in log-x,
 *     which is exactly the log-linear interpolation the engine used for D-values);
 *   • crosshairs at D₁₀, D₃₀, D₆₀ (the 10/30/60 %-passing sizes);
 *   • the fines / sand / gravel bands split at the boundary apertures, each
 *     labelled with its percentage.
 *
 * All numbers come from the Python engine; nothing is derived here beyond the
 * log-scale placement and the straight segments between the engine's own points.
 */
type Point = { size: number; passing: number };

const MONO = "JetBrains Mono, monospace";

/** Compact number for axis/labels: no trailing zeros (0.063, 0.6, 2, 10). */
const fmtSize = (v: number) => `${Number(v.toPrecision(3))}`;

export function GradingCurve({
  points,
  dValues,
  fractions,
  boundaries,
  unit,
}: {
  points: Point[];
  dValues: { d10: number | null; d30: number | null; d60: number | null };
  fractions: { gravel: number; sand: number; fines: number };
  boundaries: { fines: number; sandGravel: number };
  unit: string;
}) {
  const W = 340;
  const H = 262;
  const padL = 46;
  const padR = 14;
  const padT = 22;
  const padB = 34;

  const sorted = [...points].sort((a, b) => a.size - b.size);
  const sizes = sorted.map((p) => p.size).filter((s) => s > 0);
  const dList = [dValues.d10, dValues.d30, dValues.d60].filter((d): d is number => d != null && d > 0);
  const logCandidates = [...sizes, boundaries.fines, boundaries.sandGravel, ...dList].map((s) => Math.log10(s));
  const logLo = Math.floor(Math.min(...logCandidates));
  const logHi = Math.ceil(Math.max(...logCandidates));

  const x = (size: number) => padL + ((Math.log10(size) - logLo) / (logHi - logLo)) * (W - padL - padR);
  const y = (passing: number) => H - padB - (passing / 100) * (H - padT - padB);

  const curve = sorted
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.size).toFixed(1)},${y(p.passing).toFixed(1)}`)
    .join(" ");

  // Decade x-ticks (10^k) across the plotted range.
  const xTicks: number[] = [];
  for (let k = logLo; k <= logHi + 1e-9; k += 1) xTicks.push(10 ** k);

  const yTicks = [0, 20, 40, 60, 80, 100];

  const dMarks = [
    { d: dValues.d10, p: 10, label: "D₁₀" },
    { d: dValues.d30, p: 30, label: "D₃₀" },
    { d: dValues.d60, p: 60, label: "D₆₀" },
  ].filter((m) => m.d != null && m.d > 0) as { d: number; p: number; label: string }[];

  // Fraction-band label centres, clamped to the plot area.
  const xMin = x(10 ** logLo);
  const xMax = x(10 ** logHi);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const finesMid = clamp((xMin + x(boundaries.fines)) / 2, xMin, xMax);
  const sandMid = clamp((x(boundaries.fines) + x(boundaries.sandGravel)) / 2, xMin, xMax);
  const gravelMid = clamp((x(boundaries.sandGravel) + xMax) / 2, xMin, xMax);
  const bands = [
    { mid: finesMid, name: "FINES", pct: fractions.fines },
    { mid: sandMid, name: "SAND", pct: fractions.sand },
    { mid: gravelMid, name: "GRAVEL", pct: fractions.gravel },
  ];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Grading curve: gravel ${fractions.gravel}%, sand ${fractions.sand}%, fines ${fractions.fines}%; sizes in ${unit} on a log scale.`}
    >
      {/* horizontal gridlines */}
      {yTicks.map((t) => (
        <line key={`gy${t}`} x1={xMin} x2={xMax} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}
      {/* decade vertical gridlines */}
      {xTicks.map((t) => (
        <line key={`gx${t}`} x1={x(t)} x2={x(t)} y1={y(0)} y2={y(100)} stroke="var(--grid-line)" strokeWidth={1} />
      ))}

      {/* axes */}
      <line x1={xMin} y1={y(0)} x2={xMax} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} />
      <line x1={xMin} y1={y(0)} x2={xMin} y2={y(100)} stroke="var(--border-strong)" strokeWidth={1} />

      {/* fraction-band dividers + labels */}
      {[boundaries.fines, boundaries.sandGravel].map((b) => (
        <line
          key={`b${b}`}
          x1={x(b)}
          x2={x(b)}
          y1={y(0)}
          y2={y(100)}
          stroke="var(--text-faint)"
          strokeWidth={1}
          strokeDasharray="2 3"
        />
      ))}
      {bands.map((band) => (
        <text
          key={band.name}
          x={band.mid}
          y={padT - 10}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 8, fontFamily: MONO, letterSpacing: 0.5 }}
        >
          {band.name} {band.pct}%
        </text>
      ))}

      {/* D-value crosshairs */}
      {dMarks.map((m) => (
        <g key={m.label}>
          <line x1={x(m.d)} y1={y(0)} x2={x(m.d)} y2={y(m.p)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={xMin} y1={y(m.p)} x2={x(m.d)} y2={y(m.p)} stroke="var(--accent)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={x(m.d)} cy={y(m.p)} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={x(m.d) + 5} y={y(m.p) - 4} fill="var(--accent)" style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: 600 }}>
            {m.label}={fmtSize(Math.round(m.d * 1000) / 1000)}
          </text>
        </g>
      ))}

      {/* grading curve */}
      <path d={curve} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

      {/* measured points */}
      {sorted.map((p, i) => (
        <circle key={i} cx={x(p.size)} cy={y(p.passing)} r={3.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
      ))}

      {/* x ticks (decades) */}
      {xTicks.map((t) => (
        <text key={`xt${t}`} x={x(t)} y={H - 12} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 9, fontFamily: MONO }}>
          {fmtSize(t)}
        </text>
      ))}
      {/* y ticks */}
      {yTicks.map((t) => (
        <text key={`yt${t}`} x={xMin - 6} y={y(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {t}
        </text>
      ))}

      {/* captions */}
      <text x={(xMin + xMax) / 2} y={H - 1} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 9 }}>
        Particle size ({unit}, log scale)
      </text>
      <text
        transform={`rotate(-90 12 ${(y(0) + y(100)) / 2})`}
        x={12}
        y={(y(0) + y(100)) / 2}
        textAnchor="middle"
        fill="var(--text-faint)"
        style={{ fontSize: 9 }}
      >
        Percent passing (%)
      </text>
    </svg>
  );
}
