/**
 * PileGroupBars — individual vs block capacity (geotech.pile_group),
 * 2D-only: a bar chart, not geometry. The individual sum Q_u,ind
 * (n single piles) and the block capacity Q_u,block (shaft around
 * the block + base under it, split into its two segments), with the
 * governing group capacity Q_u,group highlighted as the minimum of
 * the two. Drawn from the plot payload only.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export function PileGroupBars({
  n = 0,
  QuSingle = 0,
  QuInd = 0,
  QsBlock = 0,
  QbBlock = 0,
  QuBlock = 0,
  QuGroup = 0,
  governs = "individual",
  className,
}: {
  n?: number;
  QuSingle?: number;
  QuInd?: number;
  QsBlock?: number;
  QbBlock?: number;
  QuBlock?: number;
  QuGroup?: number;
  governs?: string;
  className?: string;
}) {
  const W = 460;
  // Footer wraps to the width right of the row labels and the viewBox grows
  // for the extra lines, so the long block-capacity note is never clipped.
  const footerLines = wrapSvgText(
    `block = shaft ${QsBlock} kN (green) + base ${QbBlock} kN (blue); the group capacity is the smaller of the two — ${governs} failure governs.`,
    W - 190 - 8,
    10,
  );
  const H = 240 + wrappedExtraHeight(footerLines, 14);
  const maxV = Math.max(QuInd, QuBlock, QuGroup, 1);
  const axis = niceAxis(maxV, 4);
  const x0 = 190;
  const x1 = 440;
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const ariaLabel =
    `Individual vs block capacity: ${n} single piles at ${QuSingle} kN each sum to ${QuInd} kN; ` +
    `block capacity ${QuBlock} kN (shaft ${QsBlock} kN + base ${QbBlock} kN); ` +
    `the group capacity is ${QuGroup} kN — ${governs} failure governs.`;
  const rows: { label: string; y: number }[] = [
    { label: `Q_u,ind — ${n} × ${QuSingle} kN`, y: 52 },
    { label: "Q_u,block — shaft + base", y: 86 },
    { label: "Q_u,group — governs", y: 120 },
  ];

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={22} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Individual vs block capacity (kN)
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={40} x2={xOf(t)} y2={154} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={168} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {/* individual */}
        <text x={x0 - 8} y={rows[0].y + 13} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {rows[0].label}
        </text>
        <rect x={x0} y={rows[0].y} width={Math.max(xOf(QuInd) - x0, 1.5)} height={18} fill="var(--accent)" fillOpacity={0.45} stroke="var(--accent)" strokeWidth={1} />
        <text x={Math.min(xOf(QuInd) + 5, x1 - 4)} y={rows[0].y + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {QuInd} kN
        </text>
        {/* block, split into shaft + base segments */}
        <text x={x0 - 8} y={rows[1].y + 13} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {rows[1].label}
        </text>
        <rect x={x0} y={rows[1].y} width={Math.max(xOf(QsBlock) - x0, 1.5)} height={18} fill="rgb(14,159,110)" fillOpacity={0.55} stroke="rgb(14,159,110)" strokeWidth={1} />
        <rect x={xOf(QsBlock)} y={rows[1].y} width={Math.max(xOf(QuBlock) - xOf(QsBlock), 1.5)} height={18} fill="rgb(31,111,235)" fillOpacity={0.55} stroke="rgb(31,111,235)" strokeWidth={1} />
        <text x={Math.min(xOf(QuBlock) + 5, x1 - 4)} y={rows[1].y + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {QuBlock} kN
        </text>
        {/* group (governing) */}
        <text x={x0 - 8} y={rows[2].y + 13} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {rows[2].label}
        </text>
        <rect x={x0} y={rows[2].y} width={Math.max(xOf(QuGroup) - x0, 1.5)} height={18} fill={governs === "block" ? "rgb(214,69,69)" : "var(--accent)"} fillOpacity={0.85} stroke={governs === "block" ? "rgb(214,69,69)" : "var(--accent)"} strokeWidth={1} />
        <text x={Math.min(xOf(QuGroup) + 5, x1 - 4)} y={rows[2].y + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
          {QuGroup} kN
        </text>
        <SvgWrappedText lines={footerLines} x={x0} y={200} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}
