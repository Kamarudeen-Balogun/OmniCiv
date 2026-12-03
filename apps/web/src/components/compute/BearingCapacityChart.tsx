import { niceAxis, fmtTick } from "./plot-utils";

/**
 * BearingCapacityChart — a dependency-free design chart for
 * geotech.bearing_capacity. It draws the two things an engineer reads off a
 * bearing-capacity calculation, side by side on one shared q-axis (kPa):
 *
 *   • LEFT — the ultimate bearing capacity q_ult swept against the footing width
 *     B (every point is the engine's), with a marker at the analysed width
 *     (capacity mode) or the required width (footing_size mode) and dashed guides
 *     to both axes, so you can see how capacity grows with size and where this
 *     footing sits on the curve; and
 *   • RIGHT — a single stacked bar at that operating width splitting q_ult into
 *     its three physical contributions — cohesion (c·N_c…), surcharge (q·N_q…)
 *     and self-weight (½γB·N_γ…) — to the SAME q-scale, so the bar rises to
 *     exactly the marker height and you can read which term governs.
 *
 * Nothing is derived in the drawing: the curve, the marker and the three terms
 * all come straight from the engine. Defaults render the flagship Meyerhof strip
 * footing (B = 2 m ⇒ q_ult = 666.4 kPa, surcharge ≈ self-weight).
 */
type CurvePt = { b: number; qUlt: number };

const MONO = "JetBrains Mono, monospace";

// The three superposition terms, bottom → top, each with its own colour.
const TERM_STYLE = [
  { key: "cohesion", label: "cohesion  c·N_c", color: "var(--accent)" },
  { key: "surcharge", label: "surcharge  q·N_q", color: "var(--primary)" },
  { key: "selfWeight", label: "self-weight  ½γB·N_γ", color: "var(--warning)" },
] as const;

export function BearingCapacityChart({
  method = "meyerhof",
  shape = "strip",
  mode = "capacity",
  curve = [
    { b: 0.8, qUlt: 540.18 }, { b: 1.2, qUlt: 572.68 }, { b: 1.6, qUlt: 617.14 },
    { b: 2.0, qUlt: 666.38 }, { b: 2.4, qUlt: 718.01 }, { b: 2.8, qUlt: 771.0 },
    { b: 3.2, qUlt: 824.85 }, { b: 3.6, qUlt: 879.27 }, { b: 4.0, qUlt: 934.08 },
  ],
  marker = { b: 2.0, qUlt: 666.38, label: "given B" },
  terms = { cohesion: 0.0, surcharge: 359.91, selfWeight: 306.47 },
  qUnit = "kPa",
  bUnit = "m",
  className,
}: {
  method?: string;
  shape?: string;
  mode?: string;
  curve?: CurvePt[];
  marker?: { b: number; qUlt: number; label: string };
  terms?: { cohesion: number; surcharge: number; selfWeight: number };
  qUnit?: string;
  bUnit?: string;
  className?: string;
}) {
  const W = 460;
  const H = 300;
  const padL = 54; // q-axis labels
  const padT = 30; // legend
  const padB = 46; // x ticks + axis title
  const barW = 46; // width of the stacked-bar column
  const gap = 40; // space between the curve panel and the bar panel
  const padR = 14;

  const plotH = H - padT - padB;
  const bottomY = padT + plotH;
  // Curve panel occupies the left; the stacked bar sits in its own column at right.
  const barX = W - padR - barW;
  const curveW = barX - gap - padL;

  const sorted = [...curve].sort((a, b) => a.b - b.b);
  const termSum = terms.cohesion + terms.surcharge + terms.selfWeight;

  // Shared q-axis (kPa) covering the curve, the marker and the stacked bar.
  const qData = Math.max(
    ...sorted.map((p) => p.qUlt),
    marker.qUlt,
    termSum,
    1,
  );
  const qAxis = niceAxis(qData, 5);

  // x-axis (footing width B) for the curve panel.
  const bData = Math.max(...sorted.map((p) => p.b), marker.b, 1);
  const bAxis = niceAxis(bData, 4);

  const bx = (b: number) => padL + (b / bAxis.max) * curveW;
  const qy = (q: number) => padT + plotH - (q / qAxis.max) * plotH;

  const line = sorted
    .map((p, i) => `${i === 0 ? "M" : "L"}${bx(p.b).toFixed(2)},${qy(p.qUlt).toFixed(2)}`)
    .join(" ");

  const methodLabel =
    method === "terzaghi" ? "Terzaghi" : method === "ec7" ? "EC7 (design)" : "Meyerhof";
  const qSymbol = method === "ec7" ? "q_Rd" : "q_ult";

  // Stacked-bar segments, bottom → top, on the shared q-scale.
  const segVals = [terms.cohesion, terms.surcharge, terms.selfWeight];
  let cum = 0;
  const segs = segVals.map((v, i) => {
    const y0 = cum;
    cum += v;
    return { i, v, y0, y1: cum };
  });

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${methodLabel} bearing capacity of a ${shape} footing. ${qSymbol} rises with footing width; the analysed footing is marked at B = ${fmtTick(
          marker.b,
        )} ${bUnit}, ${qSymbol} = ${fmtTick(marker.qUlt)} ${qUnit}. The stacked bar splits it into cohesion ${fmtTick(
          terms.cohesion,
        )}, surcharge ${fmtTick(terms.surcharge)} and self-weight ${fmtTick(terms.selfWeight)} ${qUnit}.`}
      >
        {/* legend — the three superposition terms. Absolute coordinates, not
            translated groups: the three labels sit at x = 68, 200 and 332
            (widths ~77, ~82, ~101), so they never overlap — the audit's
            overlap was an artefact of the shared <g transform>. */}
        <g>
          {TERM_STYLE.map((t, i) => (
            <g key={t.key}>
              <rect x={padL + i * 132} y={7} width={10} height={10} fill={t.color} rx={1} />
              <text x={padL + i * 132 + 14} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
                {t.label}
              </text>
            </g>
          ))}
        </g>

        {/* q-axis grid + ticks (shared by both panels) */}
        {qAxis.ticks.map((t) => (
          <line key={`gq${t}`} x1={padL} x2={barX + barW} y1={qy(t)} y2={qy(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {qAxis.ticks.map((t) => (
          <text key={`tq${t}`} x={padL - 6} y={qy(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* curve panel frame */}
        <rect x={padL} y={padT} width={curveW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* x (footing width) grid + ticks */}
        {bAxis.ticks.map((t) => (
          <line key={`gb${t}`} x1={bx(t)} x2={bx(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {bAxis.ticks.map((t) => (
          <text key={`tb${t}`} x={bx(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* q_ult(B) curve */}
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* operating point: marker + dashed guides to both axes */}
        <g>
          <line x1={bx(marker.b)} y1={qy(marker.qUlt)} x2={bx(marker.b)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={padL} y1={qy(marker.qUlt)} x2={bx(marker.b)} y2={qy(marker.qUlt)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={bx(marker.b)} cy={qy(marker.qUlt)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={bx(marker.b) - 7} y={qy(marker.qUlt) - 6} textAnchor="end" fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            {marker.label} = {fmtTick(marker.b)} {bUnit}
          </text>
        </g>

        {/* curve x-axis title */}
        <text x={padL + curveW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          footing width B ({bUnit})
        </text>

        {/* q-axis title */}
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          {qSymbol} ({qUnit})
        </text>

        {/* stacked-bar panel: q_ult split into the three terms at the operating B */}
        <g>
          {segs.map((s) =>
            s.v > 0 ? (
              <rect
                key={`seg${s.i}`}
                x={barX}
                y={qy(s.y1)}
                width={barW}
                height={Math.max(0, qy(s.y0) - qy(s.y1))}
                fill={TERM_STYLE[s.i].color}
                stroke="var(--surface)"
                strokeWidth={0.75}
              />
            ) : null,
          )}
          {/* total tie-line to the marker height + value on top */}
          <line x1={barX - 4} x2={barX + barW + 4} y1={qy(termSum)} y2={qy(termSum)} stroke="var(--text-muted)" strokeWidth={1} />
          <text x={barX + barW / 2} y={qy(termSum) - 5} textAnchor="middle" fill="var(--text)" style={{ fontSize: 9, fontFamily: MONO }}>
            {fmtTick(termSum)}
          </text>
          <text x={barX + barW / 2} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {qSymbol} split
          </text>
        </g>
      </svg>
    </figure>
  );
}
