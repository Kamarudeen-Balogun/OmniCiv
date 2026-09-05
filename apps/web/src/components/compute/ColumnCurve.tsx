import { niceAxis, fmtTick } from "./plot-utils";

/**
 * ColumnCurve — a dependency-free slenderness/strength curve for
 * struct.column_buckling. It places THIS column on the buckling envelope the
 * engine sampled (nothing derived in the UI):
 *
 *   • the ideal Euler branch — χ = 1/λ̄² normalised, or σ_cr = π²E/λ² dimensional;
 *   • the yield (squash) cap χ = 1, the ceiling a real column can never exceed
 *     (normalised runs only); and
 *   • for a code run, the EC3 / AISC reduction curve — the real design resistance,
 *     always tucked under both the Euler branch and the yield cap; with
 *   • a marker at the analysed column's (λ̄, χ) or (λ, σ_cr).
 *
 * Normalised (χ vs λ̄) whenever a yield strength is known; otherwise the pure
 * Euler hyperbola (σ_cr vs λ), whose low-slenderness end shoots up off the top of
 * the frame — clipped, so the marker and the working range stay legibly to scale.
 *
 * Defaults render the EC3 golden column (100×100 solid steel, f_y 275, curve c →
 * λ̄ = 1.227, χ = 0.421 → N_b,Rd = 1158.5 kN, below the ideal N_cr = 1827.7 kN).
 */
type Pt = { x: number; y: number };

const MONO = "JetBrains Mono, monospace";

export function ColumnCurve({
  title = "Reduction χ vs non-dimensional slenderness λ̄",
  curve = "ec3",
  normalized = true,
  xLabel = "non-dimensional slenderness λ̄",
  yLabel = "reduction χ = N / N_pl",
  eulerCurve = [
    { x: 0.25, y: 1.5 }, { x: 0.5, y: 1.5 }, { x: 0.75, y: 1.5 }, { x: 0.85, y: 1.384 },
    { x: 1.0, y: 1.0 }, { x: 1.227, y: 0.664 }, { x: 1.5, y: 0.444 }, { x: 1.72, y: 0.338 },
  ],
  codeCurve = [
    { x: 0.2, y: 1.0 }, { x: 0.5, y: 0.843 }, { x: 0.75, y: 0.693 }, { x: 1.0, y: 0.54 },
    { x: 1.227, y: 0.421 }, { x: 1.5, y: 0.315 }, { x: 1.72, y: 0.254 },
  ],
  yieldCut = 1.0,
  marker = { x: 1.227, y: 0.421, label: "this column" },
  shape = "custom",
  diameter = null,
  className,
}: {
  title?: string;
  curve?: "euler" | "ec3" | "aisc";
  normalized?: boolean;
  xLabel?: string;
  yLabel?: string;
  eulerCurve?: Pt[];
  codeCurve?: Pt[] | null;
  yieldCut?: number | null;
  marker?: { x: number; y: number; label: string };
  shape?: string;
  diameter?: number | null;
  className?: string;
}) {
  const W = 380;
  const H = 300;
  const padL = 52;
  const padR = 18;
  const padT = 30; // legend
  const padB = 46; // x ticks + axis title
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const hasCode = Array.isArray(codeCurve) && codeCurve.length > 0;

  // x-domain: 0 → a nice ceiling covering both curves and the marker.
  const xData = Math.max(
    ...eulerCurve.map((p) => p.x),
    ...(hasCode ? codeCurve!.map((p) => p.x) : []),
    marker.x,
    normalized ? 2.5 : 1,
  );
  const xAxis = niceAxis(xData, normalized ? 5 : 4);

  // y-domain: normalised runs are bounded by the Euler cap (1.5); the dimensional
  // Euler hyperbola is unbounded at low λ, so anchor the axis on the marker (the
  // working point) and let the clip trim the overshoot.
  const yData = normalized
    ? Math.max(...eulerCurve.map((p) => p.y), yieldCut ?? 0, marker.y, 1.5)
    : marker.y * 2.4;
  const yAxis = niceAxis(yData, normalized ? 3 : 5);

  const px = (x: number) => padL + (x / xAxis.max) * plotW;
  const py = (y: number) => padT + plotH - (y / yAxis.max) * plotH;
  const bottomY = padT + plotH;

  const line = (pts: Pt[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.x).toFixed(2)},${py(p.y).toFixed(2)}`).join(" ");

  // A curve that overshoots the frame (the Euler hyperbola) is clipped to the plot.
  const uid = `cc-${Math.round(marker.x * 1000)}-${Math.round(marker.y * 1000)}`;

  // The code curve is the real answer (solid, primary); the Euler branch is the
  // ideal upper bound (faint, dashed) when a code curve sits beneath it — but the
  // whole show when it is the result (pure Euler, no yield data).
  const eulerColor = hasCode ? "var(--text-faint)" : "var(--primary)";
  const eulerLabel = normalized ? "Euler χ = 1/λ̄²" : "Euler σ_cr = π²E/λ²";
  const codeLabel = curve === "aisc" ? "AISC 360 §E3" : "EC3 §6.3.1";

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${title}. This column marked at ${
          normalized ? `λ̄ = ${fmtTick(marker.x)}, χ = ${fmtTick(marker.y)}` : `λ = ${fmtTick(marker.x)}, σ_cr = ${fmtTick(marker.y)} MPa`
        }${hasCode ? ` on the ${codeLabel} reduction curve` : ""}.`}
      >
        <defs>
          <clipPath id={uid}>
            <rect x={padL} y={padT} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* legend */}
        <g>
          <line
            x1={padL}
            x2={padL + 16}
            y1={12}
            y2={12}
            stroke={eulerColor}
            strokeWidth={hasCode ? 1.5 : 2}
            strokeDasharray={hasCode ? "5 3" : undefined}
            strokeLinecap="round"
          />
          <text x={padL + 20} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            {eulerLabel}
          </text>
          {hasCode && (
            <>
              <line x1={padL + 118} x2={padL + 134} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
              <text x={padL + 138} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
                {codeLabel}
              </text>
            </>
          )}
          <circle cx={padL + (hasCode ? 210 : 118)} cy={12} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + (hasCode ? 218 : 126)} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            this column
          </text>
        </g>

        {/* grid */}
        {xAxis.ticks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yAxis.ticks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x tick values */}
        {xAxis.ticks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}
        {/* y tick values */}
        {yAxis.ticks.map((t) => (
          <text key={`ty${t}`} x={padL - 5} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* yield (squash) cap χ = 1 — the ceiling a real column can never exceed */}
        {normalized && yieldCut != null && (
          <>
            <line
              x1={padL}
              x2={padL + plotW}
              y1={py(yieldCut)}
              y2={py(yieldCut)}
              stroke="var(--text-faint)"
              strokeWidth={1.5}
              strokeDasharray="2 3"
            />
            <text x={padL + plotW - 3} y={py(yieldCut) - 4} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
              yield cap χ = 1
            </text>
          </>
        )}

        {/* Euler branch (clipped where the hyperbola shoots off the top) */}
        <path
          d={line(eulerCurve)}
          fill="none"
          stroke={eulerColor}
          strokeWidth={hasCode ? 1.5 : 2}
          strokeDasharray={hasCode ? "5 3" : undefined}
          strokeLinejoin="round"
          strokeLinecap="round"
          clipPath={`url(#${uid})`}
        />

        {/* code reduction curve — the real design resistance */}
        {hasCode && (
          <path
            d={line(codeCurve!)}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            clipPath={`url(#${uid})`}
          />
        )}

        {/* this column: marker + dashed guides to both axes */}
        <g>
          <line x1={px(marker.x)} y1={py(marker.y)} x2={px(marker.x)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={padL} y1={py(marker.y)} x2={px(marker.x)} y2={py(marker.y)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={px(marker.x)} cy={py(marker.y)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={px(marker.x) + 7} y={py(marker.y) - 6} fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            {normalized ? `λ̄=${fmtTick(marker.x)}, χ=${fmtTick(marker.y)}` : `λ=${fmtTick(marker.x)}, σ_cr=${fmtTick(marker.y)}`}
          </text>
        </g>

        {/* axis titles */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          {xLabel}
        </text>
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          {yLabel}
        </text>
      </svg>
    </figure>
  );
}
