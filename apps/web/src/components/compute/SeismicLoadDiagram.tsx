/**
 * SeismicLoadDiagram — the building in elevation (struct.seismic_base_shear):
 * a nominal-width elevation at height H, the storey lateral forces F_i
 * as arrows at their heights (length in proportion to the force), and
 * the base shear V as the resultant arrow at the ground. Without storey
 * data the elevation still draws with the base shear only. The building
 * width is not an input, so the elevation is a nominal width — stated
 * under the diagram — and the storey forces are the run's own.
 */
import { wrapSvgText, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function SeismicLoadDiagram({
  H = 0,
  V = 0,
  T = 0,
  code = "ASCE7",
  storeys = null,
  lengthUnit = "m",
  forceUnit = "kN",
  className,
}: {
  H?: number;
  V?: number;
  T?: number;
  code?: string;
  storeys?: { height: number; force: number }[] | null;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  const W = 460;
  const Hh = 360;
  if (H <= 0) {
    return <p className="text-sm text-muted">No seismic load in this result.</p>;
  }
  const top = 50;
  const bot = 290;
  const s = (bot - top) / H;
  const bw = 110;
  const x0 = 230 - bw / 2 - 30;
  const yOf = (h: number) => bot - h * s;
  const maxF = Math.max(V, ...(storeys ?? []).map((q) => q.force), 1e-9);
  // Header was one centred line, 482 units wide in a 460 viewBox.
  // Wrap it centred; the second line (baseline 44) stays clear of the
  // building top at y = 50.
  const HEAD = wrapSvgText(
    `${code} · T = ${T} s · building width nominal (no plan width is an input)`,
    W - 16,
    11,
  );
  const arrowLen = (f: number) => 34 + (f / maxF) * 56;
  const ariaLabel =
    `Seismic elevation (${code}): building ${H} ${lengthUnit} high, period T = ${T} s, ` +
    `base shear V = ${V} ${forceUnit}` +
    (storeys
      ? `; storey forces ${storeys.map((q) => `${q.force} ${forceUnit} at ${q.height} ${lengthUnit}`).join(", ")}.`
      : ", no storey distribution supplied.");

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {/* building */}
        <rect x={x0} y={top} width={bw} height={bot - top} fill="var(--accent)" fillOpacity={0.08} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* storey lines */}
        {(storeys ?? []).map((q) => (
          <line key={q.height} x1={x0} y1={yOf(q.height)} x2={x0 + bw} y2={yOf(q.height)} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 3" />
        ))}
        {/* ground */}
        <line x1={60} y1={bot} x2={400} y2={bot} stroke="var(--border-strong)" strokeWidth={2} />
        {/* storey force arrows */}
        {(storeys ?? []).map((q) => {
          const y = yOf(q.height);
          const x1 = x0 + bw;
          const x2 = x1 + arrowLen(q.force);
          return (
            <g key={`f${q.height}`}>
              <line x1={x1} y1={y} x2={x2} y2={y} stroke="var(--accent)" strokeWidth={1.5} />
              <polygon points={`${x2 - 8},${y - 5} ${x2 - 8},${y + 5} ${x2},${y}`} fill="var(--accent)" />
              <text x={x2 + 8} y={y + 4} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {q.force} {forceUnit}
              </text>
            </g>
          );
        })}
        {/* base shear arrow */}
        <line x1={x0 + bw / 2} y1={bot + 26} x2={x0 + bw / 2 + arrowLen(V) + 10} y2={bot + 26} stroke="var(--accent)" strokeWidth={2} />
        <polygon
          points={`${x0 + bw / 2 + arrowLen(V) + 2},${bot + 21} ${x0 + bw / 2 + arrowLen(V) + 2},${bot + 31} ${x0 + bw / 2 + arrowLen(V) + 12},${bot + 26}`}
          fill="var(--accent)"
        />
        <text x={x0 + bw / 2 + arrowLen(V) + 18} y={bot + 30} textAnchor="start" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          V = {V} {forceUnit}
        </text>

        {/* height dimension */}
        <line x1={x0 - 16} y1={top} x2={x0 - 16} y2={bot} stroke="var(--text-muted)" strokeWidth={1} />
        <text x={x0 - 24} y={(top + bot) / 2} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }} transform={`rotate(-90 ${x0 - 24} ${(top + bot) / 2})`}>
          H = {H} {lengthUnit}
        </text>
        <SvgWrappedText lines={HEAD} x={230} y={30} size={11} lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}
