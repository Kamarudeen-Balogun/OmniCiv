import { niceStep, fmtTick } from "./plot-utils";

/**
 * CircularCurvePlot — a dependency-free, TO-SCALE plan of a simple circular
 * horizontal curve set out by deflection angles (module svy.circular_curve). It
 * draws, straight from the deterministic engine output (nothing derived here):
 *
 *   • the circular arc PC → PT (the curve itself);
 *   • the two straights (back and forward tangents) meeting at the PI (apex),
 *     each of length T, as dashed lines;
 *   • the long chord PC → PT;
 *   • the two full radii O→PC and O→PT (dashed) and the bisector O→MC→PI, so the
 *     central angle Δ at the centre O reads straight off the figure;
 *   • the external distance E (MC→PI) and the mid-ordinate M (chord→MC),
 *     highlighted on the bisector; and
 *   • a peg at every whole chainage along the arc (the setting-out points).
 *
 * Both axes share ONE uniform scale (a circle stays circular); a scale bar makes
 * every length verifiable off the drawing, and the full numbers live in the
 * setting-out schedule beside it. Defaults render the golden 60°, R = 300 m curve.
 */
type Pt = { x: number; y: number };
type Node3 = { x: number; y: number; station: number };
type Peg = {
  station: number;
  arc: number;
  deflection: number;
  deflectionDms: string;
  chord: number;
  x: number;
  y: number;
  kind: string;
};

const MONO = "JetBrains Mono, monospace";

const GOLDEN_ARC: Pt[] = [
  { x: -150.0, y: 259.8076 }, { x: -144.2966, y: 263.018 }, { x: -138.5246, y: 266.1032 },
  { x: -132.6866, y: 269.0618 }, { x: -126.7855, y: 271.8923 }, { x: -120.824, y: 274.5934 },
  { x: -114.805, y: 277.1639 }, { x: -108.7314, y: 279.6024 }, { x: -102.606, y: 281.9078 },
  { x: -96.4318, y: 284.079 }, { x: -90.2117, y: 286.1151 }, { x: -83.9487, y: 288.015 },
  { x: -77.6457, y: 289.7777 }, { x: -71.3058, y: 291.4026 }, { x: -64.9319, y: 292.8888 },
  { x: -58.5271, y: 294.2356 }, { x: -52.0945, y: 295.4423 }, { x: -45.637, y: 296.5085 },
  { x: -39.1579, y: 297.4335 }, { x: -32.6601, y: 298.2169 }, { x: -26.1467, y: 298.8584 },
  { x: -19.6209, y: 299.3577 }, { x: -13.0858, y: 299.7145 }, { x: -6.5445, y: 299.9286 },
  { x: 0.0, y: 300.0 }, { x: 6.5445, y: 299.9286 }, { x: 13.0858, y: 299.7145 },
  { x: 19.6209, y: 299.3577 }, { x: 26.1467, y: 298.8584 }, { x: 32.6601, y: 298.2169 },
  { x: 39.1579, y: 297.4335 }, { x: 45.637, y: 296.5085 }, { x: 52.0945, y: 295.4423 },
  { x: 58.5271, y: 294.2356 }, { x: 64.9319, y: 292.8888 }, { x: 71.3058, y: 291.4026 },
  { x: 77.6457, y: 289.7777 }, { x: 83.9487, y: 288.015 }, { x: 90.2117, y: 286.1151 },
  { x: 96.4318, y: 284.079 }, { x: 102.606, y: 281.9078 }, { x: 108.7314, y: 279.6024 },
  { x: 114.805, y: 277.1639 }, { x: 120.824, y: 274.5934 }, { x: 126.7855, y: 271.8923 },
  { x: 132.6866, y: 269.0618 }, { x: 138.5246, y: 266.1032 }, { x: 144.2966, y: 263.018 },
  { x: 150.0, y: 259.8076 },
];

const GOLDEN_PEGS: Peg[] = [
  { station: 826.7949, arc: 0, deflection: 0, deflectionDms: "0°00′00″", chord: 0, x: -150, y: 259.8076, kind: "pc" },
  { station: 840, arc: 13.2051, deflection: 1.260992, deflectionDms: "1°15′40″", chord: 13.204, x: -138.4225, y: 266.1564, kind: "peg" },
  { station: 860, arc: 33.2051, deflection: 3.170852, deflectionDms: "3°10′15″", chord: 33.1881, x: -120.3844, y: 274.7865, kind: "peg" },
  { station: 880, arc: 53.2051, deflection: 5.080711, deflectionDms: "5°04′51″", chord: 53.1354, x: -101.8114, y: 282.1957, kind: "peg" },
  { station: 900, arc: 73.2051, deflection: 6.99057, deflectionDms: "6°59′26″", chord: 73.0236, x: -82.7861, y: 288.3513, kind: "peg" },
  { station: 920, arc: 93.2051, deflection: 8.90043, deflectionDms: "8°54′02″", chord: 92.8307, x: -63.393, y: 293.2257, kind: "peg" },
  { station: 940, arc: 113.2051, deflection: 10.810289, deflectionDms: "10°48′37″", chord: 112.5346, x: -43.7183, y: 296.7974, kind: "peg" },
  { station: 960, arc: 133.2051, deflection: 12.720148, deflectionDms: "12°43′13″", chord: 132.1135, x: -23.8494, y: 299.0505, kind: "peg" },
  { station: 980, arc: 153.2051, deflection: 14.630008, deflectionDms: "14°37′48″", chord: 151.5457, x: -3.8744, y: 299.975, kind: "peg" },
  { station: 1000, arc: 173.2051, deflection: 16.539867, deflectionDms: "16°32′24″", chord: 170.8095, x: 16.1177, y: 299.5667, kind: "peg" },
  { station: 1020, arc: 193.2051, deflection: 18.449726, deflectionDms: "18°26′59″", chord: 189.8835, x: 36.0382, y: 297.8275, kind: "peg" },
  { station: 1040, arc: 213.2051, deflection: 20.359585, deflectionDms: "20°21′35″", chord: 208.7465, x: 55.7986, y: 294.7652, kind: "peg" },
  { station: 1060, arc: 233.2051, deflection: 22.269445, deflectionDms: "22°16′10″", chord: 227.3776, x: 75.3111, y: 290.3932, kind: "peg" },
  { station: 1080, arc: 253.2051, deflection: 24.179304, deflectionDms: "24°10′45″", chord: 245.7561, x: 94.489, y: 284.7311, kind: "peg" },
  { station: 1100, arc: 273.2051, deflection: 26.089163, deflectionDms: "26°05′21″", chord: 263.8616, x: 113.2472, y: 277.804, kind: "peg" },
  { station: 1120, arc: 293.2051, deflection: 27.999023, deflectionDms: "27°59′56″", chord: 281.6739, x: 131.5021, y: 269.6427, kind: "peg" },
  { station: 1140, arc: 313.2051, deflection: 29.908882, deflectionDms: "29°54′32″", chord: 299.1733, x: 149.1729, y: 260.2834, kind: "peg" },
  { station: 1140.9542, arc: 314.1593, deflection: 30, deflectionDms: "30°00′00″", chord: 300, x: 150, y: 259.8076, kind: "pt" },
];

export function CircularCurvePlot({
  lengthUnit = "m",
  radius = 300,
  deflectionAngle = 60,
  center = { x: 0, y: 0 },
  pc = { x: -150, y: 259.8076, station: 826.7949 },
  pt = { x: 150, y: 259.8076, station: 1140.9542 },
  pi = { x: 0, y: 346.4102, station: 1000 },
  mc = { x: 0, y: 300, station: 983.8746 },
  chordMid = { x: 0, y: 259.8076 },
  arc = GOLDEN_ARC,
  pegs = GOLDEN_PEGS,
  external = 46.4102,
  midOrdinate = 40.1924,
  className,
}: {
  lengthUnit?: string;
  radius?: number;
  deflectionAngle?: number;
  center?: Pt;
  pc?: Node3;
  pt?: Node3;
  pi?: Node3;
  mc?: Node3;
  chordMid?: Pt;
  arc?: Pt[];
  pegs?: Peg[];
  external?: number;
  midOrdinate?: number;
  className?: string;
}) {
  const W = 380;
  const H = 356;
  const padL = 16;
  const padR = 16;
  const padT = 28; // legend row
  const padB = 30; // scale bar + axis note
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // A SQUARE world domain centred on every plotted point, so both axes share one
  // scale — the circle reads as a circle and every length is true to scale.
  const all: Pt[] = [center, pc, pt, pi, mc, chordMid, ...arc];
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 1e-6);
  const half = (span / 2) * 1.16;
  const cX = (minX + maxX) / 2;
  const cY = (minY + maxY) / 2;
  const domMinX = cX - half;
  const domMinY = cY - half;
  const dom = 2 * half;

  const s = Math.min(plotW, plotH) / dom; // uniform px per world unit
  const drawn = dom * s;
  const offX = padL + (plotW - drawn) / 2;
  const offYtop = padT + (plotH - drawn) / 2;
  const px = (x: number) => offX + (x - domMinX) * s;
  const py = (y: number) => offYtop + drawn - (y - domMinY) * s; // world y is up

  const arcPath = arc.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.x)},${py(p.y)}`).join(" ");

  // Central-angle (Δ) marker at O: a small arc sampled between the radius to PT
  // and the radius to PC, so the flag orientation is always correct.
  const dirPC = Math.atan2(pc.y - center.y, pc.x - center.x);
  const dirPT = Math.atan2(pt.y - center.y, pt.x - center.x);
  const rMark = radius * 0.17;
  const nMark = 16;
  const markPath = Array.from({ length: nMark + 1 }, (_, i) => {
    const a = dirPT + (dirPC - dirPT) * (i / nMark);
    return `${i === 0 ? "M" : "L"}${px(center.x + rMark * Math.cos(a))},${py(center.y + rMark * Math.sin(a))}`;
  }).join(" ");
  const midDir = (dirPC + dirPT) / 2;
  const dLabel = { x: center.x + rMark * 1.5 * Math.cos(midDir), y: center.y + rMark * 1.5 * Math.sin(midDir) };

  // A "nice" scale bar in world units, anchored bottom-left of the frame.
  const barWorld = niceStep(dom / 4.5);
  const barPx = barWorld * s;
  const barX = offX + 6;
  const barY = offYtop + drawn - 6;

  const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const rMid = mid(center, pt); // label R on the O→PT radius
  const tMid = mid(pi, pt); // label T on the forward tangent
  const eMid = mid(mc, pi); // external distance, on the bisector
  const mMid = mid(chordMid, mc); // mid-ordinate, on the bisector
  const interiorPegs = pegs.filter((p) => p.kind === "peg");

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Circular curve plan: deflection angle ${fmtTick(deflectionAngle)}°, radius ${fmtTick(
          radius,
        )} ${lengthUnit}; PC at chainage ${fmtTick(pc.station)}, PT at ${fmtTick(pt.station)}, ${interiorPegs.length} interior setting-out pegs`}
      >
        {/* legend */}
        <g>
          <line x1={padL} x2={padL + 18} y1={12} y2={12} stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 22} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            curve
          </text>
          <line x1={padL + 66} x2={padL + 84} y1={12} y2={12} stroke="var(--text-faint)" strokeWidth={1.5} strokeDasharray="4 3" strokeLinecap="round" />
          <text x={padL + 88} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            tangents / radii
          </text>
          <line x1={padL + 186} x2={padL + 204} y1={12} y2={12} stroke="var(--warning)" strokeWidth={2} strokeLinecap="round" />
          <text x={padL + 208} y={15} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
            E / M
          </text>
        </g>

        {/* radii O→PC, O→PT and the bisector O→PI (dashed) */}
        <path
          d={`M${px(center.x)},${py(center.y)} L${px(pc.x)},${py(pc.y)}`}
          stroke="var(--text-faint)"
          strokeWidth={1.2}
          strokeDasharray="4 3"
          fill="none"
        />
        <path
          d={`M${px(center.x)},${py(center.y)} L${px(pt.x)},${py(pt.y)}`}
          stroke="var(--text-faint)"
          strokeWidth={1.2}
          strokeDasharray="4 3"
          fill="none"
        />
        <path
          d={`M${px(center.x)},${py(center.y)} L${px(pi.x)},${py(pi.y)}`}
          stroke="var(--text-faint)"
          strokeWidth={1}
          strokeDasharray="2 3"
          fill="none"
        />

        {/* central angle Δ marker at O */}
        <path d={markPath} stroke="var(--text-muted)" strokeWidth={1.2} fill="none" />
        <text x={px(dLabel.x)} y={py(dLabel.y) + 3} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          Δ={fmtTick(deflectionAngle)}°
        </text>

        {/* the two straights (back & forward tangents), dashed, meeting at PI */}
        <path
          d={`M${px(pc.x)},${py(pc.y)} L${px(pi.x)},${py(pi.y)} L${px(pt.x)},${py(pt.y)}`}
          stroke="var(--text-faint)"
          strokeWidth={1.5}
          strokeDasharray="5 3"
          fill="none"
          strokeLinejoin="round"
        />

        {/* long chord PC → PT */}
        <path d={`M${px(pc.x)},${py(pc.y)} L${px(pt.x)},${py(pt.y)}`} stroke="var(--text-muted)" strokeWidth={1.2} fill="none" />

        {/* external distance E (MC→PI) and mid-ordinate M (chord→MC) */}
        <line x1={px(mc.x)} y1={py(mc.y)} x2={px(pi.x)} y2={py(pi.y)} stroke="var(--warning)" strokeWidth={2} strokeLinecap="round" />
        <line x1={px(chordMid.x)} y1={py(chordMid.y)} x2={px(mc.x)} y2={py(mc.y)} stroke="var(--warning)" strokeWidth={2} strokeLinecap="round" />

        {/* the arc itself */}
        <path d={arcPath} stroke="var(--primary)" strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />

        {/* interior setting-out pegs */}
        {interiorPegs.map((p, i) => (
          <circle key={`peg${i}`} cx={px(p.x)} cy={py(p.y)} r={1.8} fill="var(--surface)" stroke="var(--primary)" strokeWidth={1} />
        ))}

        {/* length labels */}
        <text x={px(rMid.x) - 4} y={py(rMid.y)} textAnchor="end" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          R={fmtTick(radius)}
        </text>
        <text x={px(tMid.x) + 5} y={py(tMid.y)} textAnchor="start" fill="var(--text-faint)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          T
        </text>
        <text x={px(eMid.x) + 5} y={py(eMid.y) + 3} textAnchor="start" fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          E={fmtTick(external)}
        </text>
        <text x={px(mMid.x) + 5} y={py(mMid.y) + 3} textAnchor="start" fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          M={fmtTick(midOrdinate)}
        </text>

        {/* control points */}
        {(
          [
            { p: pc, label: "PC", dx: -6, dy: 12, anchor: "end" as const },
            { p: pt, label: "PT", dx: 6, dy: 12, anchor: "start" as const },
            { p: pi, label: "PI", dx: 0, dy: -6, anchor: "middle" as const },
            { p: mc, label: "MC", dx: -6, dy: -4, anchor: "end" as const },
          ]
        ).map(({ p, label, dx, dy, anchor }) => (
          <g key={label}>
            <circle cx={px(p.x)} cy={py(p.y)} r={3.4} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.4} />
            <text x={px(p.x) + dx} y={py(p.y) + dy} textAnchor={anchor} fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
              {label}
            </text>
          </g>
        ))}
        {/* centre O */}
        <circle cx={px(center.x)} cy={py(center.y)} r={2.6} fill="var(--text-muted)" />
        <text x={px(center.x)} y={py(center.y) + 14} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9, fontFamily: MONO }}>
          O
        </text>

        {/* scale bar */}
        <line x1={barX} y1={barY} x2={barX + barPx} y2={barY} stroke="var(--text-muted)" strokeWidth={1.5} />
        <line x1={barX} y1={barY - 3} x2={barX} y2={barY + 3} stroke="var(--text-muted)" strokeWidth={1.5} />
        <line x1={barX + barPx} y1={barY - 3} x2={barX + barPx} y2={barY + 3} stroke="var(--text-muted)" strokeWidth={1.5} />
        <text x={barX + barPx / 2} y={barY - 5} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          {fmtTick(barWorld)} {lengthUnit}
        </text>
      </svg>
    </figure>
  );
}

/**
 * CircularCurveSchedule — the setting-out table the field party pegs from: for
 * each whole-chainage peg (PC, the interior pegs, then PT) its chainage, arc
 * distance l from PC, the theodolite deflection angle δ (decimal and d°m′s″) and
 * the chord from PC. Rendered as an SVG table so it exports crisply with the
 * plan. Every row is the engine's — the deflection closes on Δ/2 at PT.
 */
export function CircularCurveSchedule({
  lengthUnit = "m",
  pegs = GOLDEN_PEGS,
  className,
}: {
  lengthUnit?: string;
  pegs?: Peg[];
  className?: string;
}) {
  const W = 380;
  const rowH = 15;
  const headY = 30;
  const top = 40;
  const H = top + pegs.length * rowH + 8;

  // Right-aligned numeric columns; the label column is left-aligned.
  const colPoint = 8;
  const colStation = 150;
  const colArc = 224;
  const colDefl = 316;
  const colChord = W - 8;

  const f3 = (v: number) => v.toFixed(3);
  let pegNo = 0;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Setting-out schedule: ${pegs.length} pegs from PC to PT, with chainage, arc distance, deflection angle and chord from PC`}
      >
        {/* header */}
        <text x={colPoint} y={headY} fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Point
        </text>
        <text x={colStation} y={headY} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Chainage
        </text>
        <text x={colArc} y={headY} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Arc l
        </text>
        <text x={colDefl} y={headY} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Deflection δ
        </text>
        <text x={colChord} y={headY} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          Chord
        </text>
        <line x1={colPoint} y1={headY + 4} x2={W - 8} y2={headY + 4} stroke="var(--border-strong)" strokeWidth={1} />

        {pegs.map((p, i) => {
          const y = top + i * rowH + 11;
          const isEnd = p.kind === "pc" || p.kind === "pt";
          const label = p.kind === "pc" ? "PC" : p.kind === "pt" ? "PT" : String(++pegNo);
          const color = isEnd ? "var(--warning)" : "var(--text)";
          const weight = isEnd ? 600 : 400;
          return (
            <g key={`row${i}`}>
              {i % 2 === 1 && (
                <rect x={colPoint - 3} y={y - 11} width={W - colPoint - 5} height={rowH} fill="var(--grid-line)" opacity={0.35} />
              )}
              <text x={colPoint} y={y} fill={color} style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: weight }}>
                {label}
              </text>
              <text x={colStation} y={y} textAnchor="end" fill={color} style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: weight }}>
                {f3(p.station)}
              </text>
              <text x={colArc} y={y} textAnchor="end" fill={color} style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: weight }}>
                {f3(p.arc)}
              </text>
              <text x={colDefl} y={y} textAnchor="end" fill={color} style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: weight }}>
                {p.deflectionDms}
              </text>
              <text x={colChord} y={y} textAnchor="end" fill={color} style={{ fontSize: 8.5, fontFamily: MONO, fontWeight: weight }}>
                {f3(p.chord)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-center" style={{ fontSize: 10, color: "var(--text-faint)", fontFamily: MONO }}>
        chainage / arc / chord in {lengthUnit}; δ turned from the back tangent, closing on Δ/2 at PT
      </figcaption>
    </figure>
  );
}
