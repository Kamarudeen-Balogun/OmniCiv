/**
 * BbsSchedule — a dependency-free SVG of a bar bending schedule
 * (module general.bar_bending_schedule): one row per mark, the bar drawn
 * as its segment lengths laid end to end — the segments ARE the geometry
 * (shape codes are labels only) — with the hook allowance as a hatched
 * end piece, the cutting length, diameter, count and mark weight.
 *
 * Drawn from the plot payload only — all engine values. 2D only: a
 * developed length is a 1-D quantity with no 3D geometry to show, so no
 * 3D view exists for this kind. One length scale for the whole schedule
 * (the longest cutting length), so the rows compare true.
 */
import { wrapSvgText, wrappedExtraHeight, SvgWrappedText } from "./SvgWrappedText";

const MONO = "JetBrains Mono, monospace";

export type BbsRow = {
  mark: string;
  diameterMm: number;
  shapeCode: string | null;
  segmentsMm: number[];
  hookAllowanceMm: number;
  cuttingLengthMm: number;
  unitWeightKgM: number;
  weightPerBarKg: number;
  count: number;
  weightKg: number;
};

export function BbsSchedule({
  rows = [],
  totalWeightKg = 0,
  totalWeightWithWasteKg = 0,
  totalLengthM = 0,
  totalBars = 0,
  wastePct = 0,
  className,
}: {
  rows?: BbsRow[];
  totalWeightKg?: number;
  totalWeightWithWasteKg?: number;
  totalLengthM?: number;
  totalBars?: number;
  wastePct?: number;
  className?: string;
}) {
  const W = 460;
  const ROW_H = 64;
  if (rows.length === 0) {
    return <p className="text-sm text-muted">No bar schedule in this result.</p>;
  }
  const maxLen = Math.max(...rows.map((r) => r.cuttingLengthMm), 1);
  const x0 = 118;
  const barW = 260;
  const s = barW / maxLen;
  const ariaLabel =
    `Bar bending schedule: ${rows.length} marks, ${totalBars} bars, ${totalLengthM} m of bar, ` +
    `${totalWeightKg} kg net` +
    (wastePct > 0 ? ` (${totalWeightWithWasteKg} kg with ${wastePct}% wastage)` : "") +
    `. ` +
    rows.map((r) => `Mark ${r.mark}: ${r.count} No. Y${r.diameterMm}, cutting length ${r.cuttingLengthMm} mm, ${r.weightKg} kg`).join("; ") +
    `.`;
  // Footer line 2 is 106 glyphs at 8.5px mono — 541 units, wider than the
  // 460 viewBox, so both ends were cut. Wrap both footers (line 1 fits
  // today but its values are dynamic) and grow the viewBox for the extra
  // lines.
  const FOOT1 = wrapSvgText(
    `${totalBars} bars · ${totalLengthM} m of bar · ${totalWeightKg} kg net${wastePct > 0 ? ` · ${totalWeightWithWasteKg} kg with ${wastePct}% wastage` : " · no wastage allowance"}`,
    W - 16,
    8.5,
  );
  const FOOT2 = wrapSvgText(
    "shape codes are labels only — the segment lengths are the geometry · no 3D view: a developed length is 1-D",
    W - 16,
    8.5,
  );
  const H = 56 + rows.length * ROW_H + 44 + wrappedExtraHeight(FOOT1, 12) + wrappedExtraHeight(FOOT2, 12);
  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        <text x={8} y={20} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Mark · bars · cutting length (segments end to end)
        </text>
        <text x={W - 8} y={20} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          weight
        </text>
        {rows.map((r, i) => {
          const y = 56 + i * ROW_H;
          const barY = y + 8;
          let acc = 0;
          return (
            <g key={r.mark}>
              {/* mark label */}
              <text x={8} y={y + 12} fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.mark} · {r.count} No. Y{r.diameterMm}
                {r.shapeCode ? ` · ${r.shapeCode}` : ""}
              </text>
              <text x={8} y={y + 26} fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
                {r.weightPerBarKg} kg/bar · w {r.unitWeightKgM} kg/m
              </text>
              {/* developed-length bar: one block per segment, hook hatched */}
              {r.segmentsMm.map((seg, j) => {
                const bx = x0 + acc * s;
                const bw = Math.max(seg * s, 1);
                acc += seg;
                return (
                  <g key={j}>
                    <rect x={bx} y={barY} width={bw} height={14} fill="var(--accent)" fillOpacity={0.25} stroke="var(--border-strong)" strokeWidth={1} />
                    {bw > 34 && (
                      <text x={bx + bw / 2} y={barY + 10} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
                        {seg}
                      </text>
                    )}
                  </g>
                );
              })}
              {r.hookAllowanceMm > 0 && (
                <g>
                  <rect
                    x={x0 + acc * s}
                    y={barY}
                    width={Math.max(r.hookAllowanceMm * s, 1)}
                    height={14}
                    fill="var(--accent)"
                    fillOpacity={0.08}
                    stroke="var(--text-muted)"
                    strokeWidth={1}
                    strokeDasharray="3 2"
                  />
                  <text x={x0 + acc * s + (r.hookAllowanceMm * s) / 2} y={barY + 24} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
                    hook {r.hookAllowanceMm}
                  </text>
                </g>
              )}
              <text x={x0 + r.cuttingLengthMm * s + 6} y={barY + 10} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
                L_c {r.cuttingLengthMm}
              </text>
              {/* Mark weight: on the second line (y + 28), not the first —
                  on the first line it ran into the L_c label at the bar end
                  for full-length bars (audit overlaps 77.1). The per-bar
                  line sits on the left at y + 26, so the two share the row's
                  second line without touching. */}
              <text x={W - 8} y={y + 28} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 10, fontFamily: MONO }}>
                {r.weightKg} kg
              </text>
              {/* scale note under the first row — at barY + 38, not + 24:
                  at + 24 it sat on the per-bar line (audit overlap 69.7). */}
              {i === 0 && (
                <text x={x0} y={barY + 38} fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
                  segments in mm, to one scale
                </text>
              )}
            </g>
          );
        })}
        <SvgWrappedText
          lines={FOOT1}
          x={W / 2}
          y={H - 8 - FOOT2.length * 12}
          size={8.5}
          fill="var(--text-faint)"
          lineHeight={12}
          grow="up"
        />
        <SvgWrappedText lines={FOOT2} x={W / 2} y={H - 8} size={8.5} fill="var(--text-faint)" lineHeight={12} grow="up" />
      </svg>
    </figure>
  );
}
