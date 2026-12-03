import { niceAxis, fmtTick } from "./plot-utils";
import { SvgLabel } from "./SvgLabel";

/**
 * ShearEnvelope — a dependency-free SVG of the Mohr–Coulomb failure envelope in
 * (σₙ, τ) space: the peak shear stress of each direct-shear specimen as a
 * scatter, with the fitted straight envelope τ = c + σₙ·tan φ drawn through
 * them. The cohesion intercept c is marked on the τ-axis and the slope is
 * annotated with φ. Pure presentation of engine output; the fit itself
 * (slope, intercept) is computed in Python.
 *
 * Axes start at a clean 0 origin and step by round "nice" numbers (see
 * plot-utils.niceAxis) so a reader can cross-check any σₙ or τ off the
 * gridlines. Both axes carry a titled caption on their own line.
 *
 * Defaults render the golden direct-shear example (φ = 26.57°, c = 15 kPa).
 */
type Point = { sigma: number; tau: number };

const MONO = "JetBrains Mono, monospace";

export function ShearEnvelope({
  points = [
    { sigma: 100, tau: 65 },
    { sigma: 200, tau: 115 },
    { sigma: 300, tau: 165 },
    { sigma: 400, tau: 215 },
  ],
  fit = { slope: 0.5, intercept: 15 },
  unit = "kPa",
  className,
}: {
  points?: Point[];
  fit?: { slope: number; intercept: number };
  unit?: string;
  className?: string;
}) {
  const W = 348;
  const H = 248;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 46;

  const { slope, intercept } = fit;
  const phi = (Math.atan(slope) * 180) / Math.PI;

  const sPeak = Math.max(...points.map((p) => p.sigma), 1);
  const tPeak = Math.max(...points.map((p) => p.tau), intercept + slope * sPeak, 1);
  const sig = niceAxis(sPeak * 1.12, 5);
  const tau = niceAxis(tPeak * 1.15, 5);

  const x = (s: number) => padL + (s / sig.max) * (W - padL - padR);
  const y = (t: number) => H - padB - (t / tau.max) * (H - padT - padB);

  // Fitted envelope across the plotted σ-range (c at σ = 0).
  const fitY0 = intercept;
  const fitY1 = intercept + slope * sig.max;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Failure envelope: tau = ${intercept.toFixed(1)} + ${slope.toFixed(4)}·sigma_n, phi = ${phi.toFixed(1)} degrees`}
      >
        {/* gridlines */}
        {tau.ticks.map((t) => (
          <line key={`g${t}`} x1={x(0)} x2={x(sig.max)} y1={y(t)} y2={y(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {sig.ticks.map((s) => (
          <line key={`gv${s}`} x1={x(s)} x2={x(s)} y1={y(0)} y2={y(tau.max)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* axes */}
        <line x1={x(0)} y1={y(0)} x2={x(sig.max)} y2={y(0)} stroke="var(--border-strong)" strokeWidth={1} />
        <line x1={x(0)} y1={y(0)} x2={x(0)} y2={y(tau.max)} stroke="var(--border-strong)" strokeWidth={1} />

        {/* σ tick values (0 at origin) */}
        {sig.ticks.map((s) => (
          <text
            key={`sx${s}`}
            x={x(s)}
            y={y(0) + 14}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: MONO }}
          >
            {fmtTick(s)}
          </text>
        ))}
        {/* τ tick values (skip 0 — the σ axis already labels the origin) */}
        {tau.ticks.slice(1).map((t) => (
          <text
            key={`ty${t}`}
            x={x(0) - 7}
            y={y(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 9, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* fitted failure envelope */}
        <line x1={x(0)} y1={y(fitY0)} x2={x(sig.max)} y2={y(fitY1)} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />

        {/* cohesion intercept marker on the τ-axis — the label sits in the
            wedge between the envelope line and the σ-axis, just above the
            axis: at the line's start the label used to sit ON the line and
            the line struck through the text. */}
        <circle cx={x(0)} cy={y(intercept)} r={3.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
        <text x={x(0) + 6} y={y(0) - 4} fill="var(--primary)" style={{ fontSize: 9, fontFamily: MONO }}>
          c = {intercept.toFixed(1)}
        </text>

        {/* φ annotation near the middle of the line */}
        <text
          x={x(sig.max * 0.62)}
          y={y(intercept + slope * sig.max * 0.62) - 8}
          fill="var(--text-muted)"
          style={{ fontSize: 10, fontFamily: MONO }}
        >
          φ = {phi.toFixed(1)}°
        </text>

        {/* stress points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(p.sigma)} cy={y(p.tau)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
            <text
              x={x(p.sigma) + 8}
              y={y(p.tau) + 3}
              textAnchor="start"
              fill="var(--text-muted)"
              style={{ fontSize: 8, fontFamily: MONO }}
            >
              ({fmtTick(p.sigma)}, {fmtTick(p.tau)})
            </text>
          </g>
        ))}

        {/* axis titles (each on its own line, clear of the ticks) */}
        <SvgLabel
          x={(x(0) + x(sig.max)) / 2}
          y={H - 6}
          base="σ"
          sub="n"
          tail={` — normal stress (${unit})`}
          fill="var(--text-muted)"
          size={9.5}
        />
        <SvgLabel
          x={13}
          y={(y(0) + y(tau.max)) / 2}
          transform={`rotate(-90 13 ${(y(0) + y(tau.max)) / 2})`}
          base="τ — shear stress "
          tail={`(${unit})`}
          fill="var(--text-muted)"
          size={9.5}
        />
      </svg>
    </figure>
  );
}
