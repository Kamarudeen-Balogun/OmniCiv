/**
 * EarthworkCharts — the earthwork volumes (general.earthwork_volumes),
 * 2D only: the per-segment cut/fill volumes and the totals, with the
 * rule used (end-area vs prismoidal). Drawn from the plot payload only.
 * No 3D: the areas are not a cross-section shape, so there is no solid
 * to show. A segment's bar shows its prismoidal volume where mid-sections
 * were supplied, otherwise its end-area volume — the rule is labelled
 * per segment, and the totals say when the prismoidal totals are partial.
 */
import { niceAxis, fmtTick } from "./plot-utils";
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";
const CUT = "rgb(180,83,9)";
const FILL = "rgb(31,111,235)";

export function EarthworkSegmentBars({
  segments = [],
  className,
}: {
  segments?: {
    index: number;
    lengthM: number;
    cutEa: number;
    fillEa: number;
    cutPr: number | null;
    fillPr: number | null;
  }[];
  className?: string;
}) {
  const W = 460;
  // Footer wraps to the width right of the segment labels and the viewBox
  // grows for the extra lines, so the prismoidal/end-area note never clips.
  const segFooterLines = wrapSvgText(
    "A segment shows the prismoidal volume where a mid-section was supplied, else the end-area volume.",
    W - 100 - 8,
    10,
  );
  const baseH = Math.max(140, 100 + segments.length * 2 * 26);
  const H = baseH + wrappedExtraHeight(segFooterLines, 14);
  const x0 = 100;
  const x1 = 400;
  const maxV = Math.max(
    ...segments.flatMap((s) => [s.cutPr ?? s.cutEa, s.fillPr ?? s.fillEa]),
    1,
  );
  const axis = niceAxis(maxV, 4);
  const xOf = (v: number) => x0 + (v / axis.max) * (x1 - x0);
  const ariaLabel =
    segments.length > 0
      ? `Earthwork volumes per segment: ` +
        segments
          .map(
            (s) =>
              `segment ${s.index} (${s.lengthM} m): cut ${s.cutPr ?? s.cutEa} m³, fill ${s.fillPr ?? s.fillEa} m³ ` +
              `(${s.cutPr != null ? "prismoidal" : "end-area"})`,
          )
          .join("; ") +
        `.`
      : "No earthwork segments in this result.";
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Cut & fill volumes per segment (m³)
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={44} x2={xOf(t)} y2={44 + segments.length * 52} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={44 + segments.length * 52 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {segments.map((s, i) => {
          const yCut = 56 + i * 52;
          const yFill = yCut + 24;
          const cut = s.cutPr ?? s.cutEa;
          const fill = s.fillPr ?? s.fillEa;
          const rule = s.cutPr != null ? "prismoidal" : "end-area";
          return (
            <g key={s.index}>
              <text x={x0 - 8} y={yCut + 14} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                Seg {s.index} · {s.lengthM} m
              </text>
              <rect x={x0} y={yCut} width={Math.max(2, xOf(cut) - x0)} height={18} fill={CUT} opacity={0.85} />
              <text x={xOf(cut) + 6} y={yCut + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                cut {cut}
              </text>
              <rect x={x0} y={yFill} width={Math.max(2, xOf(fill) - x0)} height={18} fill={FILL} opacity={0.85} />
              <text x={xOf(fill) + 6} y={yFill + 13} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                fill {fill} · {rule}
              </text>
            </g>
          );
        })}
        <SvgWrappedText lines={segFooterLines} x={x0} y={baseH - 10} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}

export function EarthworkTotalsBars({
  totals = { cutEa: 0, fillEa: 0, netEa: 0, cutPr: 0, fillPr: 0, netPr: 0, prismoidalPartial: false },
  className,
}: {
  totals?: {
    cutEa: number;
    fillEa: number;
    netEa: number;
    cutPr: number;
    fillPr: number;
    netPr: number;
    prismoidalPartial: boolean;
  };
  className?: string;
}) {
  const W = 460;
  // Footer wraps to the width right of the row labels and the viewBox grows
  // for the extra lines, so the net/spoil/borrow note (plus the partial
  // prismoidal sentence when present) never clips.
  const totalsFooterLines = wrapSvgText(
    "Net = cut − fill; positive means spoil, negative means borrow." +
      (totals.prismoidalPartial ? " Prismoidal totals cover only the segments with mid-sections." : ""),
    W - 110 - 8,
    10,
  );
  // +4 slack: the footer starts at y = 258 in a 260 box, so the wrapped
  // growth alone would leave the last line's bottom exactly on the edge.
  const H = 264 + wrappedExtraHeight(totalsFooterLines, 14);
  const x0 = 110;
  const x1 = 400;
  const rows: { label: string; value: number }[] = [
    { label: "cut (end-area)", value: totals.cutEa },
    { label: "fill (end-area)", value: totals.fillEa },
    { label: "cut (prismoidal)", value: totals.cutPr },
    { label: "fill (prismoidal)", value: totals.fillPr },
    { label: "net (end-area)", value: totals.netEa },
    { label: "net (prismoidal)", value: totals.netPr },
  ];
  const maxV = Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  const axis = niceAxis(maxV, 4);
  const xOf = (v: number) => x0 + (Math.abs(v) / axis.max) * (x1 - x0);
  const ariaLabel =
    `Earthwork totals: end-area cut ${totals.cutEa} m³, fill ${totals.fillEa} m³, net ${totals.netEa} m³` +
    `; prismoidal cut ${totals.cutPr} m³, fill ${totals.fillPr} m³, net ${totals.netPr} m³` +
    (totals.prismoidalPartial ? " (partial — some segments had no mid-section)." : ".");
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={230} y={20} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 11, fontFamily: MONO }}>
          Totals (m³) — end-area vs prismoidal
        </text>
        {axis.ticks.map((t) => (
          <g key={t}>
            <line x1={xOf(t)} y1={44} x2={xOf(t)} y2={44 + rows.length * 30} stroke="var(--border)" strokeWidth={1} />
            <text x={xOf(t)} y={44 + rows.length * 30 + 16} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
              {fmtTick(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = 56 + i * 30;
          return (
            <g key={r.label}>
              <text x={x0 - 8} y={y + 14} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.label}
              </text>
              <rect x={x0} y={y} width={Math.max(2, xOf(r.value) - x0)} height={20} fill={r.label.startsWith("cut") ? CUT : r.label.startsWith("fill") ? FILL : "var(--accent)"} opacity={0.85} />
              <text x={xOf(r.value) + 6} y={y + 14} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.value} m³
              </text>
            </g>
          );
        })}
        <SvgWrappedText lines={totalsFooterLines} x={x0} y={44 + rows.length * 30 + 34} size={10} anchor="start" lineHeight={14} grow="down" />
      </svg>
    </figure>
  );
}
