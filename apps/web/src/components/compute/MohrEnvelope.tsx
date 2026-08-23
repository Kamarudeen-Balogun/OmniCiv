/**
 * MohrEnvelope — a dependency-free SVG of the modified failure envelope in
 * (s, t) space: the fitted Kf line through the test stress points. Pure
 * presentation of engine output; the fit itself is computed in Python.
 *
 * Defaults render the flagship triaxial example (docs/COMPUTE_MODULES.md).
 */
type Point = { s: number; t: number };

export function MohrEnvelope({
  points = [
    { s: 210, t: 110 },
    { s: 380, t: 180 },
  ],
  slope = 0.4118,
  intercept = 23.5294,
  className,
}: {
  points?: Point[];
  slope?: number;
  intercept?: number;
  className?: string;
}) {
  const W = 340;
  const H = 220;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 30;

  const sMax = Math.ceil((Math.max(...points.map((p) => p.s)) * 1.12) / 50) * 50;
  const tMax = Math.ceil((Math.max(...points.map((p) => p.t)) * 1.2) / 50) * 50;

  const x = (s: number) => padL + (s / sMax) * (W - padL - padR);
  const y = (t: number) => H - padB - (t / tMax) * (H - padT - padB);

  // Fit line across the plotted s-range.
  const fitX1 = 0;
  const fitX2 = sMax;
  const fitY1 = intercept + slope * fitX1;
  const fitY2 = intercept + slope * fitX2;

  const sTicks = [0, sMax / 2, sMax];
  const tTicks = [0, tMax / 2, tMax];

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Failure envelope: t = ${intercept.toFixed(2)} + ${slope.toFixed(4)}·s`}
      >
        {/* gridlines */}
        {tTicks.map((t) => (
          <line
            key={`g${t}`}
            x1={x(0)}
            x2={x(sMax)}
            y1={y(t)}
            y2={y(t)}
            stroke="var(--grid-line)"
            strokeWidth={1}
          />
        ))}
        {/* axes */}
        <line x1={x(0)} y1={y(0)} x2={x(sMax)} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} />
        <line x1={x(0)} y1={y(0)} x2={x(0)} y2={y(tMax)} stroke="var(--border-strong)" strokeWidth={1} />

        {/* axis ticks + labels */}
        {sTicks.map((s) => (
          <text
            key={`sx${s}`}
            x={x(s)}
            y={H - 10}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: "JetBrains Mono, monospace" }}
          >
            {s}
          </text>
        ))}
        {tTicks.map((t) => (
          <text
            key={`ty${t}`}
            x={x(0) - 6}
            y={y(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: "JetBrains Mono, monospace" }}
          >
            {t}
          </text>
        ))}

        {/* fitted Kf line */}
        <line
          x1={x(fitX1)}
          y1={y(fitY1)}
          x2={x(fitX2)}
          y2={y(fitY2)}
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* stress points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(p.s)} cy={y(p.t)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
            <text
              x={x(p.s)}
              y={y(p.t) - 10}
              textAnchor="middle"
              fill="var(--text-muted)"
              style={{ fontSize: 8.5, fontFamily: "JetBrains Mono, monospace" }}
            >
              ({p.s}, {p.t})
            </text>
          </g>
        ))}

        {/* axis captions */}
        <text
          x={(x(0) + x(sMax)) / 2}
          y={H - 0.5}
          textAnchor="middle"
          fill="var(--text-faint)"
          style={{ fontSize: 9 }}
        >
          s = (σ₁+σ₃)/2 (kPa)
        </text>
      </svg>
    </figure>
  );
}
