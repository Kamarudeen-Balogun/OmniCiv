import { niceStep, fmtTick } from "./plot-utils";

/**
 * TraversePlot — a dependency-free, TO-SCALE plan of a closed-loop traverse in
 * plan coordinates (easting E → right, northing N → up). It draws BOTH rings the
 * engine returns:
 *
 *   • the `raw` (unadjusted) survey — a dashed open ring whose last leg fails to
 *     return to the start; the gap between its end and the start station IS the
 *     linear misclosure e (drawn true-to-scale, then labelled with its value); and
 *   • the `adjusted` (Bowditch-corrected) polygon — solid, filled, and closed.
 *
 * When the adjustment is withheld (`adjusted` is null — e.g. the raw closure
 * failed the project limit), only the raw ring is drawn, with no adjusted
 * polygon, stations or shaded area: there is no closed polygon to show.
 *
 * Nothing is derived in the UI: every coordinate, the misclosure and the closing
 * gap come straight from the deterministic Python engine. Both axes use one
 * uniform scale (a square stays square) with a light coordinate grid so any
 * station's E/N can be cross-checked off the gridlines.
 *
 * Defaults render the golden example (a 4-leg loop, e = 1.000 m, precision 1:599).
 */
type Vertex = { e: number; n: number; label: string };
type Point = { e: number; n: number };

const MONO = "JetBrains Mono, monospace";

export function TraversePlot({
  adjusted = [
    { e: 1000.0, n: 1000.0, label: "1" },
    { e: 1200.0, n: 1000.3339, label: "2" },
    { e: 1200.0, n: 900.5008, label: "3" },
    { e: 1000.0, n: 900.8347, label: "4" },
  ],
  raw = [
    { e: 1000.0, n: 1000.0 },
    { e: 1200.0, n: 1000.0 },
    { e: 1200.0, n: 900.0 },
    { e: 1000.0, n: 900.0 },
    { e: 1000.0, n: 999.0 },
  ],
  start = { e: 1000.0, n: 1000.0 },
  misclosure = 1.0,
  unit = "m",
  className,
}: {
  adjusted?: Vertex[] | null;
  raw?: Point[];
  start?: Point;
  misclosure?: number;
  unit?: string;
  className?: string;
}) {
  const W = 360;
  const H = 320;
  const padL = 46;
  const padR = 16;
  const padT = 30; // room for the legend
  const padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Bounds over every plotted point, then a SQUARE domain centred on them so the
  // two axes share one scale (a right-angle in the field reads as a right-angle).
  const all: Point[] = [...(adjusted ?? []), ...raw, start];
  const es = all.map((p) => p.e);
  const ns = all.map((p) => p.n);
  const minE = Math.min(...es);
  const maxE = Math.max(...es);
  const minN = Math.min(...ns);
  const maxN = Math.max(...ns);
  const span = Math.max(maxE - minE, maxN - minN, 1e-6);
  const half = (span / 2) * 1.18; // 18% margin so vertices clear the frame
  const cE = (minE + maxE) / 2;
  const cN = (minN + maxN) / 2;
  const domMinE = cE - half;
  const domMinN = cN - half;
  const dom = 2 * half;

  const s = Math.min(plotW, plotH) / dom; // uniform px per unit
  const drawn = dom * s;
  const offX = padL + (plotW - drawn) / 2;
  const offYtop = padT + (plotH - drawn) / 2;
  const px = (e: number) => offX + (e - domMinE) * s;
  const py = (n: number) => offYtop + drawn - (n - domMinN) * s;

  // Coordinate grid: one nice step shared by both axes.
  const step = niceStep(dom / 5);
  const eTicks: number[] = [];
  for (let t = Math.ceil(domMinE / step) * step; t <= domMinE + dom + 1e-9; t += step) {
    eTicks.push(Number(t.toPrecision(12)));
  }
  const nTicks: number[] = [];
  for (let t = Math.ceil(domMinN / step) * step; t <= domMinN + dom + 1e-9; t += step) {
    nTicks.push(Number(t.toPrecision(12)));
  }

  const adjPath = (adjusted ?? []).map((v, i) => `${i === 0 ? "M" : "L"}${px(v.e)},${py(v.n)}`).join(" ") + " Z";
  const rawPath = raw.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.e)},${py(p.n)}`).join(" ");
  const rawEnd = raw[raw.length - 1];

  // Screen-space centroid of the adjusted polygon, to push station labels outward.
  // Withheld runs have no adjusted polygon, so fall back to the raw centroid.
  const labelRing = adjusted ?? raw.map((p, i) => ({ ...p, label: String(i + 1) }));
  const csx = labelRing.reduce((a, v) => a + px(v.e), 0) / Math.max(1, labelRing.length);
  const csy = labelRing.reduce((a, v) => a + py(v.n), 0) / Math.max(1, labelRing.length);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Closed-loop traverse plan: ${adjusted ? `${adjusted.length} adjusted stations, ` : "adjustment withheld, "}linear misclosure e = ${misclosure} ${unit}`}
      >
        {/* legend */}
        <g>
          {adjusted && (
            <>
              <line x1={padL} x2={padL + 18} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
              <text x={padL + 22} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
                adjusted
              </text>
            </>
          )}
          <line x1={padL + (adjusted ? 92 : 0)} x2={padL + (adjusted ? 110 : 18)} y1={12} y2={12} stroke="var(--text-faint)" strokeWidth={1.5} strokeDasharray="4 3" strokeLinecap="round" />
          <text x={padL + (adjusted ? 114 : 22)} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            raw
          </text>
          <line x1={padL + (adjusted ? 156 : 64)} x2={padL + (adjusted ? 174 : 82)} y1={12} y2={12} stroke="var(--warning)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + (adjusted ? 178 : 86)} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            misclosure e
          </text>
        </g>

        {/* coordinate grid */}
        {eTicks.map((t) => (
          <line key={`ge${t}`} x1={px(t)} x2={px(t)} y1={offYtop} y2={offYtop + drawn} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {nTicks.map((t) => (
          <line key={`gn${t}`} x1={offX} x2={offX + drawn} y1={py(t)} y2={py(t)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}

        {/* frame */}
        <rect x={offX} y={offYtop} width={drawn} height={drawn} fill="none" stroke="var(--border-strong)" strokeWidth={1} />

        {/* E tick values (bottom) */}
        {eTicks.map((t) => (
          <text
            key={`te${t}`}
            x={px(t)}
            y={offYtop + drawn + 13}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}
        {/* N tick values (left) */}
        {nTicks.map((t) => (
          <text
            key={`tn${t}`}
            x={offX - 5}
            y={py(t) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* raw (unadjusted) open ring */}
        <path d={rawPath} fill="none" stroke="var(--text-faint)" strokeWidth={1.5} strokeDasharray="4 3" strokeLinejoin="round" />
        {raw.map((p, i) => (
          <circle key={`r${i}`} cx={px(p.e)} cy={py(p.n)} r={2.2} fill="none" stroke="var(--text-faint)" strokeWidth={1} />
        ))}

        {/* adjusted (closed) polygon — the enclosed area is the light fill.
            Withheld runs draw no adjusted polygon: there is no closed ring. */}
        {adjusted && <path d={adjPath} fill="var(--primary)" fillOpacity={0.08} stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" />}

        {/* misclosure gap: from the raw ring's non-closing end back to the start */}
        <line
          x1={px(rawEnd.e)}
          y1={py(rawEnd.n)}
          x2={px(start.e)}
          y2={py(start.n)}
          stroke="var(--warning)"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={px(rawEnd.e)} cy={py(rawEnd.n)} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1.5} />
        <text
          x={px(rawEnd.e) + 7}
          y={py(rawEnd.n) + 11}
          fill="var(--warning)"
          style={{ fontSize: 8.5, fontFamily: MONO }}
        >
          e = {fmtTick(misclosure)} {unit}
        </text>

        {/* adjusted stations + outward labels (withheld runs show none) */}
        {adjusted && adjusted.map((v, i) => {
          const vx = px(v.e);
          const vy = py(v.n);
          const dx = vx - csx;
          const dy = vy - csy;
          const len = Math.hypot(dx, dy) || 1;
          const lx = vx + (dx / len) * 13;
          const ly = vy + (dy / len) * 13;
          return (
            <g key={`a${i}`}>
              <circle cx={vx} cy={vy} r={3.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                fill="var(--text-muted)"
                style={{ fontSize: 9, fontFamily: MONO }}
              >
                {v.label}
              </text>
            </g>
          );
        })}

        {/* start station marker (square) */}
        <rect
          x={px(start.e) - 4}
          y={py(start.n) - 4}
          width={8}
          height={8}
          fill="var(--surface)"
          stroke="var(--primary)"
          strokeWidth={1.5}
        />

        {/* north arrow (top-right of the frame) */}
        <g>
          <line
            x1={offX + drawn - 12}
            y1={offYtop + 26}
            x2={offX + drawn - 12}
            y2={offYtop + 8}
            stroke="var(--text-muted)"
            strokeWidth={1.5}
          />
          <path
            d={`M${offX + drawn - 12},${offYtop + 4} L${offX + drawn - 15},${offYtop + 11} L${offX + drawn - 9},${offYtop + 11} Z`}
            fill="var(--text-muted)"
          />
          <text
            x={offX + drawn - 12}
            y={offYtop + 36}
            textAnchor="middle"
            fill="var(--text-muted)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            N
          </text>
        </g>

        {/* axis titles */}
        <text
          x={offX + drawn / 2}
          y={H - 6}
          textAnchor="middle"
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Easting E ({unit})
        </text>
        <text
          x={13}
          y={offYtop + drawn / 2}
          textAnchor="middle"
          transform={`rotate(-90 13 ${offYtop + drawn / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          Northing N ({unit})
        </text>
      </svg>
    </figure>
  );
}
