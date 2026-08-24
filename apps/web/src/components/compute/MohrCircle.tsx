import type { MohrPlot } from "@/lib/compute/types";

/**
 * MohrCircle — the canonical geotechnical diagram: each triaxial test drawn as
 * a Mohr circle in (σ, τ) space, with the Mohr-Coulomb failure envelope
 * τ = c′ + σ·tan φ′ tangent to them. Dependency-free, theme-aware SVG. Pure
 * presentation of engine output — φ′, c′ and the stress pairs are all computed
 * in Python; nothing here derives a number.
 *
 * Drawn with an equal σ/τ scale so the circles are true circles and the
 * tangency is geometrically faithful (a viewer can check it by eye).
 */
type Circle = { sigma3: number; sigma1: number; label?: string };

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const ceilTo = (v: number, m: number) => Math.ceil(v / m - 1e-9) * m;

export function MohrCircle({
  circles = [
    { sigma3: 100, sigma1: 320 },
    { sigma3: 200, sigma1: 560 },
  ],
  phi = 24.32,
  cohesion = 25.82,
  unit = "kPa",
  className,
}: Partial<Omit<MohrPlot, "kind">> & { className?: string }) {
  if (!circles.length) return null;

  const derived = circles.map((c) => ({
    ...c,
    center: (c.sigma1 + c.sigma3) / 2,
    radius: (c.sigma1 - c.sigma3) / 2,
  }));

  const phiRad = (phi * Math.PI) / 180;
  const slope = Math.tan(phiRad);

  const maxSigma = Math.max(...circles.map((c) => c.sigma1));
  const maxRadius = Math.max(...derived.map((c) => c.radius));
  const sigmaAxis = ceilTo(maxSigma * 1.06, 50);
  const tauAxis = ceilTo(maxRadius * 1.4, 50);

  // Equal unit scale → circles stay circular.
  const plotW = 360;
  const k = plotW / sigmaAxis;
  const plotH = tauAxis * k;
  const padL = 42;
  const padR = 18;
  const padT = 22;
  const padB = 34;
  const W = padL + plotW + padR;
  const H = padT + plotH + padB;
  const ox = padL;
  const oy = padT + plotH;
  const X = (s: number) => ox + s * k;
  const Y = (t: number) => oy - t * k;

  const sigStep = ceilTo(sigmaAxis / 4, 50);
  const tauStep = ceilTo(tauAxis / 2, 50);
  const sigTicks: number[] = [];
  for (let s = 0; s <= sigmaAxis + 1e-6; s += sigStep) sigTicks.push(s);
  const tauTicks: number[] = [];
  for (let t = 0; t <= tauAxis + 1e-6; t += tauStep) tauTicks.push(t);

  // Angle indicator at the τ-intercept (0, c′): polyline from horizontal up to φ′.
  const P0 = { x: X(0), y: Y(cohesion) };
  const arcR = 26;
  const arcPts = Array.from({ length: 9 }, (_, i) => {
    const a = (phiRad * i) / 8;
    return `${(P0.x + arcR * Math.cos(a)).toFixed(1)},${(P0.y - arcR * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Mohr circles with failure envelope τ = ${fmt(cohesion)} + σ·tan(${fmt(phi)}°)`}
      >
        <defs>
          <clipPath id="mohr-plot">
            <rect x={ox} y={padT} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* gridlines */}
        {sigTicks.map((s) => (
          <line key={`gv${s}`} x1={X(s)} y1={Y(0)} x2={X(s)} y2={Y(tauAxis)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {tauTicks.map((t) => (
          <line key={`gh${t}`} x1={X(0)} y1={Y(t)} x2={X(sigmaAxis)} y2={Y(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* clipped drawing: circles + envelope */}
        <g clipPath="url(#mohr-plot)">
          {derived.map((c, i) => (
            <circle
              key={`c${i}`}
              cx={X(c.center)}
              cy={Y(0)}
              r={c.radius * k}
              fill="var(--primary)"
              fillOpacity={0.06}
              stroke="var(--primary)"
              strokeWidth={1.5}
              strokeOpacity={0.7}
            />
          ))}

          {/* failure envelope τ = c′ + σ·tan φ′ */}
          <line
            x1={X(0)}
            y1={Y(cohesion)}
            x2={X(sigmaAxis)}
            y2={Y(cohesion + slope * sigmaAxis)}
            stroke="var(--accent)"
            strokeWidth={2.25}
            strokeLinecap="round"
          />

          {/* tangent (failure) points — the actual stress state on the failure plane */}
          {derived.map((c, i) => {
            const tx = c.center - c.radius * Math.sin(phiRad);
            const ty = c.radius * Math.cos(phiRad);
            return (
              <circle key={`t${i}`} cx={X(tx)} cy={Y(ty)} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
            );
          })}
        </g>

        {/* axes */}
        <line x1={X(0)} y1={Y(0)} x2={X(sigmaAxis)} y2={Y(0)} stroke="var(--border-strong)" strokeWidth={1.25} />
        <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(tauAxis)} stroke="var(--border-strong)" strokeWidth={1.25} />

        {/* angle φ′ indicator */}
        <polyline points={arcPts} fill="none" stroke="var(--accent)" strokeWidth={1} strokeOpacity={0.8} />
        <line
          x1={P0.x}
          y1={P0.y}
          x2={P0.x + arcR + 6}
          y2={P0.y}
          stroke="var(--text-faint)"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
        <text x={P0.x + arcR + 9} y={P0.y - 5} fill="var(--text-muted)" style={{ fontSize: 9.5, fontStyle: "italic" }}>
          φ′ = {fmt(phi)}°
        </text>

        {/* cohesion intercept c′ */}
        <circle cx={X(0)} cy={Y(cohesion)} r={3} fill="var(--accent)" />
        <text x={X(0) + 6} y={Y(cohesion) + 12} fill="var(--text-muted)" style={{ fontSize: 9.5, fontStyle: "italic" }}>
          c′ = {fmt(cohesion)}
        </text>

        {/* σ ticks + values */}
        {sigTicks.map((s) => (
          <text
            key={`sx${s}`}
            x={X(s)}
            y={H - 12}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: "JetBrains Mono, monospace" }}
          >
            {s}
          </text>
        ))}
        {/* τ ticks + values */}
        {tauTicks.map((t) => (
          <text
            key={`ty${t}`}
            x={X(0) - 7}
            y={Y(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: "JetBrains Mono, monospace" }}
          >
            {t}
          </text>
        ))}

        {/* axis captions */}
        <text x={X(sigmaAxis)} y={H - 12} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 9.5 }}>
          σ′ ({unit})
        </text>
        <text
          x={X(0) - 30}
          y={padT + 4}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5 }}
          transform={`rotate(-90 ${X(0) - 30} ${padT + 4})`}
        >
          τ ({unit})
        </text>
      </svg>
    </figure>
  );
}
