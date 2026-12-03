/**
 * LinearSystemChart — the 2×2 linear system (math.linear_system_2x2),
 * 2D only: the two lines meeting at the solution (or the parallel /
 * coincident case), drawn over the engine's own window. Drawn from the
 * plot payload only. No 3D: two lines in the plane have no geometry to
 * extrude.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function LinearSystemGraph({
  lines = [],
  xSol = 0,
  ySol = 0,
  det = 0,
  xMin = -10,
  xMax = 10,
  yMin = -10,
  yMax = 10,
  className,
}: {
  lines?: { eq: number; x0: number; y0: number; x1: number; y1: number }[];
  xSol?: number;
  ySol?: number;
  det?: number;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  className?: string;
}) {
  const W = 460;
  const H = 340;
  const x0 = 52;
  const x1 = 440;
  const y0 = 40;
  const y1 = 260;
  const spanX = xMax - xMin || 1;
  const spanY = yMax - yMin || 1;
  const xOf = (x: number) => x0 + ((x - xMin) / spanX) * (x1 - x0);
  const yOf = (y: number) => y1 - ((y - yMin) / spanY) * (y1 - y0);
  const zeroX = xOf(0);
  const zeroY = yOf(0);
  const hasSolution = det !== 0;
  const xTicks = niceAxis(Math.max(Math.abs(xMin), Math.abs(xMax), 1), 4).ticks.filter(
    (t) => t >= xMin && t <= xMax,
  );
  const yTicks = niceAxis(Math.max(Math.abs(yMin), Math.abs(yMax), 1), 4).ticks.filter(
    (t) => t >= yMin && t <= yMax,
  );
  const ariaLabel = hasSolution
    ? `Two lines meeting at the solution x = ${xSol}, y = ${ySol} (determinant ${det}).`
    : `Two lines with determinant ${det} — no single solution.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Two lines, one solution
        </text>
        <clipPath id="linear-clip">
          <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} />
        </clipPath>
        {/* grid + axes */}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={xOf(t)} y1={y0} x2={xOf(t)} y2={y1} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={y1 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={x0} y1={yOf(t)} x2={x1} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={x0 - 6} y={yOf(t) + 3} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        <line x1={zeroX} y1={y0} x2={zeroX} y2={y1} stroke="var(--text-muted)" strokeWidth={1.5} />
        <line x1={x0} y1={zeroY} x2={x1} y2={zeroY} stroke="var(--text-muted)" strokeWidth={1.5} />
        <g clipPath="url(#linear-clip)">
          {lines.map((l, i) => (
            <path
              key={l.eq}
              d={`M ${xOf(l.x0).toFixed(1)},${yOf(l.y0).toFixed(1)} L ${xOf(l.x1).toFixed(1)},${yOf(l.y1).toFixed(1)}`}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity={i === 0 ? 1 : 0.45}
              strokeWidth={i === 0 ? 2.5 : 2}
              strokeDasharray={i === 0 ? undefined : "7 5"}
            />
          ))}
        </g>
        {lines.map((l) => (
          <text key={l.eq} x={Math.min(xOf(l.x1) + 4, x1 - 60)} y={Math.max(yOf(l.y1), y0 + 10)} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
            Eq {l.eq}
          </text>
        ))}
        {hasSolution && (
          <g>
            <circle cx={xOf(xSol)} cy={yOf(ySol)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
            <text x={xOf(xSol) + 10} y={yOf(ySol) - 8} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              ({xSol}, {ySol})
            </text>
          </g>
        )}
        <text x={x0} y={y1 + 34} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {hasSolution
            ? `Solution x = ${xSol}, y = ${ySol} · det = ${det} — the two lines cross there.`
            : `det = ${det} — the lines do not cross at a single point.`}
        </text>
        {/* 86 glyphs at 10px mono from x = 52 — 568 units, 108 past the
            right edge. Wrap it; the second line (326) still fits H = 340. */}
        <SvgWrappedText
          lines={wrapSvgText("Each line is drawn from the two points the engine computed at the plot window's edges.", W - 52 - 8, 10)}
          x={x0}
          y={y1 + 50}
          size={10}
          anchor="start"
          lineHeight={16}
          grow="down"
        />
      </svg>
    </figure>
  );
}
