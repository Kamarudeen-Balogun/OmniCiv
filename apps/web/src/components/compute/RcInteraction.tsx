import { niceStep, fmtTick } from "./plot-utils";

/**
 * RcInteraction — a dependency-free axial–moment (N–M) interaction diagram for
 * struct.rc_column. It draws the strength envelope the engine sampled and places
 * THIS column's demand/capacity point on it (nothing is derived in the UI):
 *
 *   • the interaction curve — the (M, N) envelope the section can just resist,
 *     traced over every neutral-axis depth from pure tension up to the squash cap;
 *   • the four anchor points — squash N₀ (M = 0), the balanced point (max moment,
 *     extreme steel yielding as concrete crushes), pure bending (N = 0) and pure
 *     tension — each labelled; and
 *   • a marker at the analysed column's point: the capacity (M_Rd at N_Ed) in
 *     moment mode, or the factored demand (N_Ed, M_Ed) in check mode.
 *
 * Moment on the x-axis (always ≥ 0 — the envelope is drawn for the +M half and is
 * symmetric), axial on the y-axis with tension below the M-axis when the section
 * can carry net tension. The axes are anchored so the whole envelope and the
 * marker stay legibly to scale.
 */
type Pt = { M: number; N: number };

const MONO = "JetBrains Mono, monospace";

export function RcInteraction({
  code = "EC2",
  shape = "rectangular",
  mode = "moment",
  curve = [],
  anchors,
  marker = { M: 0, N: 0, label: "capacity at N_Ed" },
  momentUnit = "kN·m",
  axialUnit = "kN",
  className,
}: {
  code?: string;
  shape?: string;
  mode?: string;
  curve?: Pt[];
  anchors?: {
    squash: Pt;
    squashNominal: Pt;
    balanced: Pt;
    pureBending: Pt;
    pureTension: Pt;
  };
  marker?: { M: number; N: number; label: string };
  momentUnit?: string;
  axialUnit?: string;
  className?: string;
}) {
  const W = 400;
  const H = 320;
  const padL = 56;
  const padR = 60; // room for anchor labels bleeding off the right edge
  const padT = 26; // legend
  const padB = 46; // x ticks + axis title
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const anc = anchors ?? {
    squash: { M: 0, N: 0 },
    squashNominal: { M: 0, N: 0 },
    balanced: { M: 0, N: 0 },
    pureBending: { M: 0, N: 0 },
    pureTension: { M: 0, N: 0 },
  };

  const allPts: Pt[] = [
    ...curve,
    anc.squash,
    anc.squashNominal,
    anc.balanced,
    anc.pureBending,
    anc.pureTension,
    { M: marker.M, N: marker.N },
  ];

  // Moment axis: 0 → a nice ceiling covering the widest point of the envelope.
  const mMax = Math.max(...allPts.map((p) => p.M), 1);
  const mStep = niceStep(mMax / 4);
  const mTop = Math.ceil(mMax / mStep - 1e-9) * mStep;

  // Axial axis: from the (possibly negative) pure-tension corner up to the squash.
  const nHi = Math.max(...allPts.map((p) => p.N), 1);
  const nLo = Math.min(...allPts.map((p) => p.N), 0);
  const nStep = niceStep(Math.max(nHi - nLo, 1) / 5);
  const nTop = Math.ceil(nHi / nStep - 1e-9) * nStep;
  const nBot = Math.floor(nLo / nStep + 1e-9) * nStep;

  const mTicks: number[] = [];
  for (let v = 0; v <= mTop + mStep * 1e-6; v += mStep) mTicks.push(Number(v.toPrecision(12)));
  const nTicks: number[] = [];
  for (let v = nBot; v <= nTop + nStep * 1e-6; v += nStep) nTicks.push(Number(v.toPrecision(12)));

  const px = (m: number) => padL + (m / mTop) * plotW;
  const py = (n: number) => padT + plotH - ((n - nBot) / (nTop - nBot)) * plotH;
  const leftX = padL;
  const bottomY = padT + plotH;
  const zeroY = py(0); // the M-axis (N = 0) — the pure-bending line

  const line = (pts: Pt[]) =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.M).toFixed(2)},${py(p.N).toFixed(2)}`).join(" ");

  const codeLabel = code === "BS8110" ? "BS 8110" : code === "ACI" ? "ACI 318" : "EC2";

  // Named anchors, drawn as small dots with a short label.
  const anchorDots: { p: Pt; label: string; dx: number; dy: number }[] = [
    { p: anc.squashNominal, label: `N₀ squash`, dx: 6, dy: -4 },
    // Balanced label sits 14 above its dot (was 4): the marker label
    // "N=…, M=…" sits on the same point in the example and the two
    // labels shared a baseline, overlapping by 201 units².
    { p: anc.balanced, label: "balanced", dx: 6, dy: -14 },
    { p: anc.pureBending, label: "M₀ pure bending", dx: 6, dy: 12 },
    { p: anc.pureTension, label: "pure tension", dx: 6, dy: 12 },
  ];
  // ACI clips the compression end below N₀ — show the design squash cap too.
  if (code === "ACI" && Math.abs(anc.squash.N - anc.squashNominal.N) > 1) {
    anchorDots.push({ p: anc.squash, label: "axial cap", dx: 6, dy: 12 });
  }

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${codeLabel} axial–moment interaction diagram for a ${shape} RC column. This column marked at N = ${fmtTick(
          marker.N,
        )} ${axialUnit}, M = ${fmtTick(marker.M)} ${momentUnit} (${marker.label}).`}
      >
        {/* legend */}
        <g>
          <line x1={padL} x2={padL + 16} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 20} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            {codeLabel} envelope
          </text>
          <circle cx={padL + 118} cy={12} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          <text x={padL + 126} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            {mode === "check" ? "demand (N_Ed, M_Ed)" : "capacity at N_Ed"}
          </text>
        </g>

        {/* grid */}
        {mTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={bottomY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {nTicks.map((t) => (
          <line key={`gy${t}`} x1={leftX} x2={leftX + plotW} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={leftX} y={padT} width={plotW} height={plotH} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* N = 0 line (pure bending) — emphasised when tension is in range */}
        {nBot < 0 && (
          <line x1={leftX} x2={leftX + plotW} y1={zeroY} y2={zeroY} stroke="var(--border-strong)" strokeWidth={1.25} strokeDasharray="4 2" />
        )}

        {/* x tick values */}
        {mTicks.map((t) => (
          <text key={`tx${t}`} x={px(t)} y={bottomY + 13} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}
        {/* y tick values */}
        {nTicks.map((t) => (
          <text key={`ty${t}`} x={leftX - 5} y={py(t) + 3} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8, fontFamily: MONO }}>
            {fmtTick(t)}
          </text>
        ))}

        {/* the interaction envelope */}
        <path d={line(curve)} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* anchor points */}
        {anchorDots.map((a, i) => (
          <g key={`anc${i}`}>
            <circle cx={px(a.p.M)} cy={py(a.p.N)} r={2.6} fill="var(--text-muted)" stroke="var(--surface)" strokeWidth={1} />
            <text x={px(a.p.M) + a.dx} y={py(a.p.N) + a.dy} fill="var(--text-faint)" style={{ fontSize: 7.5, fontFamily: MONO }}>
              {a.label}
            </text>
          </g>
        ))}

        {/* this column: marker + dashed guides to both axes */}
        <g>
          <line x1={px(marker.M)} y1={py(marker.N)} x2={px(marker.M)} y2={bottomY} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <line x1={leftX} y1={py(marker.N)} x2={px(marker.M)} y2={py(marker.N)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={px(marker.M)} cy={py(marker.N)} r={4} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
          {/* Below the point (was 6 above it, on the balanced label's
              baseline) with a halo so it stays legible over the envelope. */}
          <text
            x={px(marker.M) + 7}
            y={py(marker.N) + 16}
            fill="var(--warning)"
            stroke="var(--surface)"
            strokeWidth={3}
            paintOrder="stroke"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            {`N=${fmtTick(marker.N)}, M=${fmtTick(marker.M)}`}
          </text>
        </g>

        {/* axis titles */}
        <text x={leftX + plotW / 2} y={H - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          {`moment M (${momentUnit})`}
        </text>
        {/* y-axis title — short: "axial N (kN, + compression)" ran 10px past
            the top of the viewBox when rotated. The sign convention (+
            compression) stays; "axial" is dropped — the figure is the
            column interaction diagram, so the axis is the axial load. */}
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          {`N (${axialUnit}, + compression)`}
        </text>
      </svg>
    </figure>
  );
}
