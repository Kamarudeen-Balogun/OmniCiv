import { useId } from "react";
import { niceAxis } from "./plot-utils";
import { SvgLabel } from "./SvgLabel";

/**
 * MohrCircle — the canonical geotechnical diagram: each specimen drawn as a
 * Mohr circle in (σ, τ) space with the Mohr–Coulomb failure envelope
 * τ = c + σ·tan φ tangent to them. Dependency-free, theme-aware SVG. Pure
 * presentation of engine output — φ, c and the stress pairs are all computed in
 * Python; nothing here derives a number.
 *
 * ONE envelope per figure, by design. A consolidated-undrained test yields two
 * distinct envelopes (effective σ′ and total σ); rather than overlay them on one
 * crowded axis set, `plotFigures` renders TWO MohrCircle figures side by side —
 * each self-contained, each fully axis-labelled — so each can be read and
 * checked on its own. Which stress the figure shows is passed in via the symbol
 * props (σ′/φ′/c′ for effective, σ/φ_cu/c_cu for total).
 *
 * Drawn with an equal σ/τ scale so the circles are true circles and the
 * tangency is geometrically faithful (a viewer can verify it by eye). Axes start
 * at a clean 0 origin and step by round "nice" numbers, and each axis title sits
 * on its own line clear of the tick values — nothing overprints.
 */
type Circle = { sigma3: number; sigma1: number; label?: string };
type SymPart = { base: string; sub?: string };

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function MohrCircle({
  circles = [
    { sigma3: 100, sigma1: 320 },
    { sigma3: 200, sigma1: 560 },
  ],
  phi = 24.32,
  cohesion = 25.82,
  unit = "kPa",
  sigmaSymbol = "σ′",
  phiSymbol = { base: "φ′" },
  cohesionSymbol = { base: "c′" },
  className,
}: {
  circles?: Circle[];
  phi?: number;
  cohesion?: number;
  unit?: string;
  /** σ-axis symbol (Unicode, incl. any prime): "σ′" for effective, "σ" for total. */
  sigmaSymbol?: string;
  phiSymbol?: SymPart;
  cohesionSymbol?: SymPart;
  className?: string;
}) {
  if (!circles.length) return null;

  // The clip id must be unique per instance: a CU test renders TWO
  // MohrCircle figures side by side (effective + total), and a shared
  // fixed id made the second figure clip against the first figure's rect.
  // (useId's colons are stripped — a fragment with ":" is fragile inside
  // url(#…) references.)
  const clipId = `mohr-${useId().replace(/:/g, "")}`;

  const derived = circles.map((c) => ({
    ...c,
    center: (c.sigma1 + c.sigma3) / 2,
    radius: (c.sigma1 - c.sigma3) / 2,
  }));

  const phiRad = (phi * Math.PI) / 180;
  const slope = Math.tan(phiRad);

  const maxSigma = Math.max(...circles.map((c) => c.sigma1));
  const maxRadius = Math.max(...derived.map((c) => c.radius));

  // Round, legible axes from a clean origin (see plot-utils.niceAxis).
  const sig = niceAxis(maxSigma * 1.05, 6);
  const envTop = cohesion + slope * sig.max;
  const tau = niceAxis(Math.max(maxRadius, envTop, cohesion) * 1.08, 4);

  // Equal unit scale → circles stay circular and tangency is faithful.
  const plotW = 340;
  const k = plotW / sig.max;
  const plotH = tau.max * k;
  const padL = 54;
  const padR = 16;
  const padT = 16;
  const padB = 48;
  const W = padL + plotW + padR;
  const H = padT + plotH + padB;
  const ox = padL;
  const oy = padT + plotH;
  const X = (s: number) => ox + s * k;
  const Y = (t: number) => oy - t * k;

  // Angle indicator at the τ-intercept (0, c): arc from horizontal up to φ.
  const P0 = { x: X(0), y: Y(cohesion) };
  const arcR = 26;
  const arcPts = Array.from({ length: 9 }, (_, i) => {
    const a = (phiRad * i) / 8;
    return `${(P0.x + arcR * Math.cos(a)).toFixed(1)},${(P0.y - arcR * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

  const tangent = (c: { center: number; radius: number }) => ({
    x: c.center - c.radius * Math.sin(phiRad),
    y: c.radius * Math.cos(phiRad),
  });

  const phiText = `${phiSymbol.base}${phiSymbol.sub ?? ""}`;
  const cText = `${cohesionSymbol.base}${cohesionSymbol.sub ?? ""}`;

  return (
    <figure className={className}>
      {/* φ and c as a legend band above the plot, not text inside it: at
          phone width the in-plot labels rendered ~9px and sat over the
          smaller Mohr circle. The arc + dashed line + intercept dot stay
          as pure geometry; the values live here, legible and never
          overlapping a circle. */}
      <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-muted">
        <span>
          {phiText} = {fmt(phi)}°
        </span>
        <span>
          {cText} = {fmt(cohesion)} {unit}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Mohr circles with failure envelope τ = ${fmt(cohesion)} + ${sigmaSymbol}·tan(${fmt(phi)}°); ${phiText} = ${fmt(
          phi,
        )}°, ${cText} = ${fmt(cohesion)} ${unit}`}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={ox} y={padT} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* gridlines */}
        {sig.ticks.map((s) => (
          <line key={`gv${s}`} x1={X(s)} y1={Y(0)} x2={X(s)} y2={Y(tau.max)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {tau.ticks.map((t) => (
          <line key={`gh${t}`} x1={X(0)} y1={Y(t)} x2={X(sig.max)} y2={Y(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* clipped drawing: circles + envelope */}
        <g clipPath={`url(#${clipId})`}>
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

          {/* failure envelope τ = c + σ·tan φ */}
          <line
            x1={X(0)}
            y1={Y(cohesion)}
            x2={X(sig.max)}
            y2={Y(cohesion + slope * sig.max)}
            stroke="var(--accent)"
            strokeWidth={2.25}
            strokeLinecap="round"
          />

          {/* tangent (failure) points on the envelope */}
          {derived.map((c, i) => {
            const t = tangent(c);
            return (
              <circle key={`t${i}`} cx={X(t.x)} cy={Y(t.y)} r={3.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
            );
          })}
        </g>

        {/* axes */}
        <line x1={X(0)} y1={Y(0)} x2={X(sig.max)} y2={Y(0)} stroke="var(--border-strong)" strokeWidth={1.25} />
        <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(tau.max)} stroke="var(--border-strong)" strokeWidth={1.25} />

        {/* angle φ indicator */}
        <polyline points={arcPts} fill="none" stroke="var(--accent)" strokeWidth={1} strokeOpacity={0.8} />
        <line x1={P0.x} y1={P0.y} x2={P0.x + arcR + 6} y2={P0.y} stroke="var(--text-faint)" strokeWidth={1} strokeDasharray="3 2" />

        {/* cohesion intercept marker (the φ / c values live in the legend
            band above the plot — in-plot text rendered tiny and over the
            smaller circle on phones) */}
        <circle cx={X(0)} cy={Y(cohesion)} r={3} fill="var(--accent)" />

        {/* σ tick values (0 at origin), then the σ-axis title on its own line below */}
        {sig.ticks.map((s) => (
          <text
            key={`sx${s}`}
            x={X(s)}
            y={oy + 14}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: "JetBrains Mono, monospace" }}
          >
            {s}
          </text>
        ))}
        <SvgLabel x={ox + plotW / 2} y={H - 6} base={`${sigmaSymbol} `} tail={`(${unit})`} fill="var(--text-muted)" size={10} />

        {/* τ tick values (skip 0 — the σ axis already labels the origin) */}
        {tau.ticks.slice(1).map((t) => (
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
        <SvgLabel
          x={14}
          y={padT + plotH / 2}
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
          base="τ "
          tail={`(${unit})`}
          fill="var(--text-muted)"
          size={10}
        />
      </svg>
    </figure>
  );
}
