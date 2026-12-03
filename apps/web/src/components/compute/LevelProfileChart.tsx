/**
 * LevelProfileChart — a dependency-free figure for svy.levelling (differential
 * levelling reduction). Draws the reduced-level profile along the run: reduced
 * level (RL) on the vertical axis against chainage (or station order when no
 * distances are given) on the horizontal axis.
 *
 *   • the solid line is the computed RL profile through every station;
 *   • each station is marked and labelled, its glyph keyed to the column it fills
 *     — datum (■), change point (◆), intermediate sight (○) and the closing
 *     foresight (●);
 *   • when the run has been adjusted onto a closing benchmark, the adjusted RLs
 *     are drawn as a dashed line and the known closing level is marked.
 *
 * Nothing is derived in the drawing — every reduced level, chainage and marker
 * comes from the engine's plot payload. The defaults reproduce the golden test
 * book (BM at RL 100.000 m, two set-ups, closing at D) so a bare render still
 * shows a true profile.
 */

const MONO = "JetBrains Mono, monospace";

type ProfilePt = { x: number; label: string; rl: number; adjustedRl?: number | null; kind: string };

const DEFAULT_POINTS: ProfilePt[] = [
  { x: 0, label: "BM", rl: 100.0, kind: "datum" },
  { x: 30, label: "A", rl: 100.5, kind: "IS" },
  { x: 60, label: "B", rl: 101.0, kind: "IS" },
  { x: 100, label: "CP1", rl: 101.2, kind: "CP" },
  { x: 140, label: "C", rl: 101.8, kind: "IS" },
  { x: 180, label: "D", rl: 100.5, kind: "FS" },
];

/** Round linear tick marks (1 / 2 / 5 × 10ⁿ) spanning [lo, hi]. */
function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const start = Math.ceil(lo / step - 1e-9) * step;
  const out: number[] = [];
  for (let v = start; v <= hi + step * 1e-6; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "—";
  return Number(v.toFixed(3)).toString();
}

export function LevelProfileChart({
  points = DEFAULT_POINTS,
  unit = "m",
  xLabel = "Chainage",
  xUnit = "m",
  datumRl = 100.0,
  closingRl = null,
  adjusted = false,
  className,
}: {
  points?: ProfilePt[];
  unit?: string;
  xLabel?: string;
  xUnit?: string;
  datumRl?: number;
  closingRl?: number | null;
  adjusted?: boolean;
  className?: string;
}) {
  const pts = (points ?? []).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.rl));

  const W = 460;
  const H = 300;
  const padL = 56;
  const padT = 34; // legend band
  const padB = 48;
  const padR = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  if (pts.length === 0) {
    return (
      <figure className={className}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Level profile (no data)." />
      </figure>
    );
  }

  // axis extents — cover computed RLs, adjusted RLs, the datum and any closing level
  const rlAll: number[] = [];
  for (const p of pts) {
    rlAll.push(p.rl);
    if (adjusted && p.adjustedRl != null && Number.isFinite(p.adjustedRl)) rlAll.push(p.adjustedRl);
  }
  rlAll.push(datumRl);
  if (closingRl != null && Number.isFinite(closingRl)) rlAll.push(closingRl);

  const xs = pts.map((p) => p.x);
  const xLo = Math.min(...xs);
  const xHi = Math.max(...xs);
  const xSpan = xHi - xLo || 1;
  let rlLo = Math.min(...rlAll);
  let rlHi = Math.max(...rlAll);
  const rlSpan = rlHi - rlLo;
  const pad = rlSpan > 1e-9 ? rlSpan * 0.12 : Math.max(0.5, Math.abs(rlHi) * 0.01);
  rlLo -= pad;
  rlHi += pad;

  const px = (x: number) => padL + ((x - xLo) / xSpan) * plotW;
  const py = (rl: number) => padT + plotH - ((rl - rlLo) / (rlHi - rlLo || 1)) * plotH;

  const yTicks = niceTicks(rlLo, rlHi, 5);
  // x ticks: the station chainages themselves when few, else rounded ticks
  const xTicks = pts.length <= 8 ? xs : niceTicks(xLo, xHi, 6);

  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.x).toFixed(2)},${py(p.rl).toFixed(2)}`).join(" ");
  const adjLine =
    adjusted && pts.every((p) => p.adjustedRl != null && Number.isFinite(p.adjustedRl))
      ? pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.x).toFixed(2)},${py(p.adjustedRl as number).toFixed(2)}`).join(" ")
      : null;

  const marker = (p: ProfilePt) => {
    const x = px(p.x);
    const y = py(p.rl);
    if (p.kind === "datum") {
      return <rect x={x - 4} y={y - 4} width={8} height={8} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />;
    }
    if (p.kind === "CP") {
      return (
        <path
          d={`M${x},${y - 5} L${x + 5},${y} L${x},${y + 5} L${x - 5},${y} Z`}
          fill="var(--warning)"
          stroke="var(--surface)"
          strokeWidth={1.5}
        />
      );
    }
    if (p.kind === "FS") {
      return <circle cx={x} cy={y} r={4.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />;
    }
    // intermediate sight
    return <circle cx={x} cy={y} r={3} fill="var(--surface)" stroke="var(--primary)" strokeWidth={1.5} />;
  };

  const first = pts[0];
  const last = pts[pts.length - 1];

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Reduced-level profile along the run, from ${first.label} at RL ${fmt(first.rl)} ${unit} to ${last.label} at RL ${fmt(
          last.rl,
        )} ${unit}${closingRl != null ? `, closing benchmark RL ${fmt(closingRl)} ${unit}` : ""}.`}
      >
        {/* legend band */}
        <text x={padL} y={15} fill="var(--text)" style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600 }}>
          {`RL ${fmt(first.rl)} → ${fmt(last.rl)} ${unit}`}
        </text>
        <text x={padL} y={28} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          {`■ datum   ◆ change point   ○ intermediate   ● foresight`}
          {adjusted ? "   ·   – – adjusted" : ""}
        </text>

        {/* y grid + ticks */}
        {yTicks.map((t) => (
          <line key={`gy${t}`} x1={padL} x2={padL + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {yTicks.map((t) => (
          <text key={`ty${t}`} x={padL - 6} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmt(t)}
          </text>
        ))}

        {/* plot frame */}
        <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x ticks */}
        {xTicks.map((t, i) => (
          <line key={`gx${i}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {xTicks.map((t, i) => (
          <text key={`tx${i}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmt(t)}
          </text>
        ))}

        {/* closing benchmark cut-off */}
        {closingRl != null && Number.isFinite(closingRl) ? (
          <>
            <line
              x1={padL}
              x2={padL + plotW}
              y1={py(closingRl)}
              y2={py(closingRl)}
              stroke="var(--accent)"
              strokeWidth={1.25}
              strokeDasharray="5 3"
            />
            <text x={padL + plotW - 2} y={py(closingRl) - 4} textAnchor="end" fill="var(--accent)" style={{ fontSize: 8, fontFamily: MONO }}>
              known RL {fmt(closingRl)}
            </text>
          </>
        ) : null}

        {/* adjusted profile (dashed) */}
        {adjLine ? <path d={adjLine} fill="none" stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="5 4" strokeLinejoin="round" /> : null}

        {/* computed RL profile */}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* station markers + labels */}
        {pts.map((p, i) => {
          // A long station label centred on a station near the plot's edge
          // runs past the viewBox ("TBM-Foundation" ran 14px over the
          // right edge) — anchor it to the inside instead, so the text
          // ends (or starts) at its station rather than overhanging it.
          const lx = px(p.x);
          const halfW = (p.label.length * 0.6 * 7.5) / 2;
          const anchor = lx + halfW > W - 4 ? "end" : lx - halfW < 4 ? "start" : "middle";
          return (
            <g key={`m${i}`}>
              {marker(p)}
              <text x={lx} y={py(p.rl) - 9} textAnchor={anchor} fill="var(--text-muted)" style={{ fontSize: 7.5, fontFamily: MONO }}>
                {p.label}
              </text>
            </g>
          );
        })}

        {/* x-axis title */}
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          {xUnit ? `${xLabel} (${xUnit})` : xLabel}
        </text>

        {/* y-axis title */}
        <text
          x={12}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          reduced level RL ({unit})
        </text>
      </svg>
    </figure>
  );
}
