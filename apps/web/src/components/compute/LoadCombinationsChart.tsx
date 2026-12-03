/**
 * LoadCombinationsChart — the load-combination results as a horizontal
 * bar chart (struct.load_combinations), 2D-only by design: the
 * combinations have no geometry, so there is no 3D view to fake. One
 * bar per combination, grouped by limit state in code order; the
 * governing bar of each group (its maximum) is filled and tagged, the
 * rest are outlined. The zero line sits where the value range puts it,
 * so a negative (uplift) value draws left of zero. Drawn from the plot
 * payload only — the values are the engine's combination results.
 */
import { svgTextWidth } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function LoadCombinationsChart({
  code = "EC0",
  effectLabel = "",
  effectUnit = "",
  groups = [],
  className,
}: {
  code?: string;
  effectLabel?: string;
  effectUnit?: string;
  groups?: {
    label: string;
    bars: { label: string; value: number; governing: boolean }[];
  }[];
  className?: string;
}) {
  const W = 460;
  const totalBars = groups.reduce((n, g) => n + g.bars.length, 0);
  // 28 (was 24) per group header: the group label (baseline groupY + 12)
  // and the first bar label (baseline groupY + 24) sat 8 units apart, so
  // their audit boxes overlapped by 2.25 units vertically.
  const H = Math.max(200, 64 + groups.length * 28 + totalBars * 30);
  if (totalBars === 0) {
    return <p className="text-sm text-muted">No load combinations in this result.</p>;
  }
  const all = groups.flatMap((g) => g.bars.map((b) => b.value));
  const minV = Math.min(0, ...all);
  const maxV = Math.max(0, ...all);
  const span = maxV - minV || 1;
  const x0 = 14;
  const x1 = 446;
  const zeroX = x0 + ((0 - minV) / span) * (x1 - x0);
  // The "0 …" label is centred on the zero line; when the zero line sits
  // at the left edge (zeroX = x0 = 14) the label ran 4 units past it.
  // Clamp the label (not the line) inside the viewBox.
  const zeroText = `0 ${effectUnit}`;
  const zeroLabelX = Math.min(
    Math.max(zeroX, svgTextWidth(zeroText, 10) / 2 + 4),
    W - svgTextWidth(zeroText, 10) / 2 - 4,
  );
  const xOf = (v: number) => x0 + ((v - minV) / span) * (x1 - x0);
  const barH = 15;
  const ariaLabel =
    `Load combinations (${code}) for ${effectLabel}: ` +
    groups
      .map(
        (g) =>
          `${g.label}: ` +
          g.bars.map((b) => `${b.label} ${b.value} ${effectUnit}${b.governing ? " (governing)" : ""}`).join("; "),
      )
      .join(". ");

  let y = 52;
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          {effectLabel} ({effectUnit}) — {code}
        </text>
        <text x={230} y={38} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          governing bar of each group is filled
        </text>
        {groups.map((g) => {
          const groupY = y;
          y += 28;
          const rows = g.bars.map((b) => {
            const rowY = y;
            y += 30;
            const bx = Math.min(zeroX, xOf(b.value));
            const bw = Math.abs(xOf(b.value) - zeroX);
            return (
              <g key={b.label}>
                <text x={x0} y={rowY - 4} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                  {b.label}
                  {b.governing ? " — governing" : ""}
                </text>
                <rect
                  x={bx}
                  y={rowY}
                  width={Math.max(bw, 1.5)}
                  height={barH}
                  fill={b.governing ? "var(--accent)" : "var(--surface)"}
                  fillOpacity={b.governing ? 0.85 : 0.5}
                  stroke="var(--accent)"
                  strokeWidth={1}
                />
                <text
                  x={b.value >= 0 ? Math.min(xOf(b.value) + 5, x1 - 4) : Math.max(xOf(b.value) - 5, x0 + 4)}
                  y={rowY + 11}
                  textAnchor={b.value >= 0 ? "start" : "end"}
                  fill="var(--text-muted)"
                  style={{ fontSize: 10, fontFamily: MONO }}
                >
                  {b.value}
                </text>
              </g>
            );
          });
          return (
            <g key={g.label}>
              <text x={x0} y={groupY + 12} fill="var(--text-muted)" style={{ fontSize: 11, fontWeight: 600, fontFamily: MONO }}>
                {g.label}
              </text>
              {rows}
            </g>
          );
        })}
        {/* zero line, drawn last so it reads over the bars */}
        <line x1={zeroX} y1={52} x2={zeroX} y2={y - 8} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="4 3" />
        <text x={zeroLabelX} y={y + 8} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {zeroText}
        </text>
      </svg>
    </figure>
  );
}
