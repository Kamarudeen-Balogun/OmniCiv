import { niceAxis, niceStep, fmtTick } from "./plot-utils";

/**
 * EarthPressureChart — dependency-free design figures for
 * geotech.lateral_earth_pressure. Two components, each framed on its own:
 *
 *   • EarthPressureDiagram — the classic lateral-pressure distribution read off
 *     the back of the wall: depth z runs DOWN the left axis, pressure σ_h runs
 *     RIGHT from the wall face. The effective earth pressure is filled from the
 *     wall face out to its curve; when a water table is present the hydrostatic
 *     part is stacked on top (earth + water = total), so you see at a glance
 *     which dominates. The resultant thrust P is drawn as an arrow at its line
 *     of action ȳ above the base, and an active tension crack is flagged.
 *
 *   • GravityWallSchematic — for solve_for = wall_stability: the wall block to
 *     scale with the backfill, the weight W and thrust P that act on it, the
 *     base-bearing trapezoid (q_toe → q_heel) with the resultant's eccentricity
 *     against the middle-third, and the overturning / sliding factors of safety.
 *
 * Nothing is derived in the drawing — every pressure, thrust and factor comes
 * straight from the engine. Defaults render the flagship Rankine active wall
 * (H = 5 m, γ = 18, φ = 30° ⇒ σ_base = 30 kPa, P = 75 kN/m at ȳ = 1.667 m).
 */

const MONO = "JetBrains Mono, monospace";

type ProfilePt = { z: number; earth: number; water: number; total: number };
type Resultant = { P: number; Ph: number; Pv: number; yBar: number; inclDeg: number };

const DEFAULT_PROFILE: ProfilePt[] = [
  { z: 0.0, earth: 0.0, water: 0.0, total: 0.0 },
  { z: 1.0, earth: 6.0, water: 0.0, total: 6.0 },
  { z: 2.0, earth: 12.0, water: 0.0, total: 12.0 },
  { z: 3.0, earth: 18.0, water: 0.0, total: 18.0 },
  { z: 4.0, earth: 24.0, water: 0.0, total: 24.0 },
  { z: 5.0, earth: 30.0, water: 0.0, total: 30.0 },
];

// ── Legend swatches (earth always; water only when a table is present) ─────────
const EARTH_COLOR = "var(--accent)";
const WATER_COLOR = "var(--primary)";
const TOTAL_COLOR = "var(--text)";

function stateLabel(condition: string): string {
  return condition === "at_rest" ? "at-rest" : condition;
}
function methodLabel(method: string): string {
  return method === "coulomb" ? "Coulomb" : "Rankine";
}

/**
 * The lateral-pressure distribution with depth. Depth increases downward (as an
 * engineer draws a wall); pressure grows to the right from the wall face.
 */
export function EarthPressureDiagram({
  method = "rankine",
  condition = "active",
  H = 5.0,
  profile = DEFAULT_PROFILE,
  resultant = { P: 75.0, Ph: 75.0, Pv: 0.0, yBar: 1.667, inclDeg: 0.0 },
  zCrack = null,
  components = { soil: 75.0, water: 0.0 },
  pressureUnit = "kPa",
  depthUnit = "m",
  thrustUnit = "kN/m",
  className,
}: {
  method?: string;
  condition?: string;
  H?: number;
  profile?: ProfilePt[];
  resultant?: Resultant;
  zCrack?: number | null;
  components?: { soil: number; water: number };
  pressureUnit?: string;
  depthUnit?: string;
  thrustUnit?: string;
  className?: string;
}) {
  const W = 480;
  const Hgt = 330;
  const padL = 54; // depth ticks + axis title
  const padR = 30;
  const padT = 30; // legend
  const padB = 46; // pressure ticks + axis title
  const wallStrip = 10; // the wall drawn as a strip left of its back face

  const plotW = W - padL - padR;
  const plotHt = Hgt - padT - padB;
  const wallX = padL; // wall back face = pressure origin = depth axis
  const baseY = padT + plotHt;

  const pts = [...profile].sort((a, b) => a.z - b.z);
  const hasWater = components.water > 1e-6 || pts.some((p) => p.water > 1e-6);

  // Shared pressure axis (kPa) covering the largest total pressure.
  const pMax = Math.max(...pts.map((p) => p.total), ...pts.map((p) => p.earth), 1);
  const pAxis = niceAxis(pMax, 5);

  const px = (p: number) => wallX + (p / pAxis.max) * plotW;
  const zy = (z: number) => padT + (z / H) * plotHt;

  // Depth gridlines at nice intervals within [0, H], with the base always shown.
  const dz = niceStep(H / 5);
  const depthTicks: number[] = [];
  for (let z = 0; z < H - 1e-9; z += dz) depthTicks.push(Number(z.toFixed(6)));
  depthTicks.push(H);

  // Earth-pressure polygon: wall face (left) → the effective-pressure curve.
  const earthPath =
    `M${wallX.toFixed(2)},${zy(0).toFixed(2)} ` +
    pts.map((p) => `L${px(p.earth).toFixed(2)},${zy(p.z).toFixed(2)}`).join(" ") +
    ` L${wallX.toFixed(2)},${zy(H).toFixed(2)} Z`;

  // Water wedge (only with a table): stacked from the earth curve out to total.
  const waterPath = hasWater
    ? `M` +
      pts.map((p) => `${px(p.earth).toFixed(2)},${zy(p.z).toFixed(2)}`).join(" L") +
      ` L` +
      [...pts].reverse().map((p) => `${px(p.total).toFixed(2)},${zy(p.z).toFixed(2)}`).join(" L") +
      ` Z`
    : "";

  // Total-pressure outline (the right boundary the reader traces).
  const totalLine = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${px(p.total).toFixed(2)},${zy(p.z).toFixed(2)}`)
    .join(" ");

  const yRes = zy(Math.max(0, Math.min(H, H - resultant.yBar)));
  const arrowX = wallX + 0.44 * plotW; // tail of the resultant arrow
  const hasCrack = zCrack != null && zCrack > 1e-6;

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${Hgt}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${methodLabel(method)} ${stateLabel(condition)} lateral earth pressure on the wall. Pressure grows from zero at the surface to ${fmtTick(
          pts[pts.length - 1]?.total ?? 0,
        )} ${pressureUnit} at the base ${H} ${depthUnit} down; the resultant thrust P = ${fmtTick(
          resultant.P,
        )} ${thrustUnit} acts ${fmtTick(resultant.yBar)} ${depthUnit} above the base.${
          hasWater ? ` A water table adds a hydrostatic pressure wedge.` : ""
        }`}
      >
        {/* legend — absolute coordinates, not translated groups, so each swatch
            and label is measured where it is drawn */}
        <g>
          <rect x={padL} y={7} width={10} height={10} fill={EARTH_COLOR} opacity={0.5} rx={1} />
          <text x={padL + 14} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            earth σ&apos;_h
          </text>
          {hasWater ? (
            <g>
              <rect x={padL + 96} y={7} width={10} height={10} fill={WATER_COLOR} opacity={0.4} rx={1} />
              <text x={padL + 96 + 14} y={15} fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
                water u
              </text>
            </g>
          ) : null}
          <text
            x={W - padR}
            y={15}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            {methodLabel(method)} · {stateLabel(condition)}
          </text>
        </g>

        {/* pressure gridlines (vertical) + ticks along the base */}
        {pAxis.ticks.map((t) => (
          <line key={`gp${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={baseY} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {pAxis.ticks.map((t) => (
          <text
            key={`tp${t}`}
            x={px(t)}
            y={baseY + 13}
            textAnchor="middle"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(t)}
          </text>
        ))}

        {/* depth gridlines (horizontal) + ticks on the left */}
        {depthTicks.map((z) => (
          <line key={`gz${z}`} x1={wallX} x2={px(pAxis.max)} y1={zy(z)} y2={zy(z)} stroke="var(--grid-line)" strokeWidth={1} />
        ))}
        {depthTicks.map((z) => (
          <text
            key={`tz${z}`}
            x={wallX - wallStrip - 6}
            y={zy(z) + 3}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {fmtTick(z)}
          </text>
        ))}

        {/* the wall, drawn as a hatched strip left of its back face */}
        <rect x={wallX - wallStrip} y={padT} width={wallStrip} height={plotHt} fill="var(--border-strong)" opacity={0.35} />
        <line x1={wallX} x2={wallX} y1={padT} y2={baseY} stroke="var(--border-strong)" strokeWidth={1.5} />
        {/* base / dredge line */}
        <line x1={wallX - wallStrip} x2={px(pAxis.max)} y1={baseY} y2={baseY} stroke="var(--border-strong)" strokeWidth={1.5} />

        {/* pressure fills */}
        <path d={earthPath} fill={EARTH_COLOR} opacity={0.45} />
        {hasWater ? <path d={waterPath} fill={WATER_COLOR} opacity={0.35} /> : null}
        <path d={totalLine} fill="none" stroke={TOTAL_COLOR} strokeWidth={1.5} strokeLinejoin="round" />

        {/* active tension crack (unpressured zone at the top) */}
        {hasCrack ? (
          <g>
            <rect
              x={wallX}
              y={zy(0)}
              width={Math.max(6, px(pAxis.max * 0.12) - wallX)}
              height={zy(zCrack as number) - zy(0)}
              fill="var(--warning)"
              opacity={0.12}
            />
            <line x1={wallX} x2={px(pAxis.max)} y1={zy(zCrack as number)} y2={zy(zCrack as number)} stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" />
            <text x={wallX + 6} y={zy((zCrack as number) / 2) + 3} fill="var(--warning)" style={{ fontSize: 8, fontFamily: MONO }}>
              tension crack z_c = {fmtTick(zCrack as number)} {depthUnit}
            </text>
          </g>
        ) : null}

        {/* resultant thrust P at its line of action ȳ above the base */}
        <g>
          <defs>
            <marker id="lepArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--warning)" />
            </marker>
          </defs>
          <line
            x1={arrowX}
            y1={yRes}
            x2={wallX + 2}
            y2={yRes}
            stroke="var(--warning)"
            strokeWidth={2.5}
            markerEnd="url(#lepArrow)"
          />
          <circle cx={wallX} cy={yRes} r={3} fill="var(--warning)" />
          <text x={arrowX + 4} y={yRes - 4} fill="var(--warning)" style={{ fontSize: 9, fontFamily: MONO }}>
            P = {fmtTick(resultant.P)} {thrustUnit}
          </text>
          <text x={arrowX + 4} y={yRes + 9} fill="var(--text-muted)" style={{ fontSize: 7.5, fontFamily: MONO }}>
            ȳ = {fmtTick(resultant.yBar)} {depthUnit} above base
          </text>
        </g>

        {/* pressure-axis title */}
        <text x={wallX + plotW / 2} y={Hgt - 6} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 9.5, fontFamily: MONO }}>
          lateral pressure σ_h ({pressureUnit})
        </text>
        {/* depth-axis title */}
        <text
          x={14}
          y={padT + plotHt / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + plotHt / 2})`}
          fill="var(--text-muted)"
          style={{ fontSize: 9.5, fontFamily: MONO }}
        >
          depth z ({depthUnit})
        </text>
      </svg>
    </figure>
  );
}

// ── Gravity-wall stability schematic ──────────────────────────────────────────
type Wall = {
  B: number;
  H: number;
  W: number;
  fsOverturning: number | null;
  fsSliding: number | null;
  e: number;
  qToe: number;
  qHeel: number;
};

/**
 * Cross-section of the gravity wall drawn to scale, with the forces that act on
 * it and the base-bearing trapezoid. Toe at the left, backfill + thrust on the
 * right (heel), weight down through the centroid.
 */
export function GravityWallSchematic({
  wall = { B: 2.5, H: 5.0, W: 300.0, fsOverturning: 3.0, fsSliding: 2.31, e: 0.417, qToe: 240.0, qHeel: 0.0 },
  resultant = { P: 75.0, Ph: 75.0, Pv: 0.0, yBar: 1.667, inclDeg: 0.0 },
  pressureUnit = "kPa",
  depthUnit = "m",
  thrustUnit = "kN/m",
  className,
}: {
  wall?: Wall;
  resultant?: Resultant;
  pressureUnit?: string;
  depthUnit?: string;
  thrustUnit?: string;
  className?: string;
}) {
  const W = 480;
  const Hgt = 340;
  const padT = 30;
  const padL = 44;
  const padR = 44;
  const padBaseGap = 8; // gap between wall base and the bearing diagram
  const bearingH = 46; // max height of the base-pressure trapezoid
  const labelH = 40; // room for q labels + axis title under the trapezoid

  const availW = W - padL - padR;
  const availH = Hgt - padT - padBaseGap - bearingH - labelH;

  // Fit the wall: narrow relative to width so the backfill, arrows and labels
  // have room on the right. Drawn to a single scale so B and H read true.
  const s = Math.min(availH / wall.H, (0.4 * availW) / wall.B);
  const wallLeft = padL + 10;
  const baseY = padT + wall.H * s;
  const wallTop = baseY - wall.H * s;
  const wallRight = wallLeft + wall.B * s;
  const centroidX = wallLeft + (wall.B * s) / 2;

  const fsOk = (fs: number | null, min: number) => fs != null && fs >= min - 1e-9;

  // Base-pressure trapezoid under the footing.
  const qMax = Math.max(wall.qToe, wall.qHeel, 1);
  const qy = (q: number) => (q / qMax) * bearingH;
  const bearingTop = baseY + padBaseGap;

  // Resultant position on the base, measured from the toe: x̄ = B/2 − e.
  const xBar = wall.B / 2 - wall.e;
  const resX = wallLeft + Math.max(0, Math.min(wall.B, xBar)) * s;
  const midThirdA = wallLeft + (wall.B / 3) * s;
  const midThirdB = wallLeft + ((2 * wall.B) / 3) * s;

  const yThrust = baseY - Math.max(0, Math.min(wall.H, resultant.yBar)) * s;
  const backfillRight = Math.min(W - padR, wallRight + 0.32 * availW);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${Hgt}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Gravity retaining wall ${wall.B} ${depthUnit} wide by ${wall.H} ${depthUnit} tall, weight ${fmtTick(
          wall.W,
        )} ${thrustUnit}. The earth thrust P = ${fmtTick(resultant.P)} ${thrustUnit} gives a factor of safety of ${
          wall.fsOverturning ?? "∞"
        } against overturning and ${wall.fsSliding ?? "∞"} against sliding; base pressure runs from ${fmtTick(
          wall.qToe,
        )} ${pressureUnit} at the toe to ${fmtTick(wall.qHeel)} ${pressureUnit} at the heel.`}
      >
        <defs>
          <pattern id="lepFill" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--accent)" strokeWidth="1" opacity="0.5" />
          </pattern>
          <marker id="wallArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="var(--warning)" />
          </marker>
          <marker id="wArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="var(--text)" />
          </marker>
        </defs>

        {/* backfill wedge behind the wall */}
        <path
          d={`M${wallRight},${wallTop} L${backfillRight},${wallTop} L${backfillRight},${baseY} L${wallRight},${baseY} Z`}
          fill="url(#lepFill)"
        />
        <line x1={wallRight} y1={wallTop} x2={backfillRight} y2={wallTop} stroke="var(--accent)" strokeWidth={1} />

        {/* foundation soil line */}
        <line x1={padL - 4} y1={baseY} x2={W - padR} y2={baseY} stroke="var(--border-strong)" strokeWidth={1.5} />

        {/* the wall block */}
        <rect x={wallLeft} y={wallTop} width={wall.B * s} height={wall.H * s} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={1.5} />
        <text x={centroidX} y={wallTop - 5} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          B = {fmtTick(wall.B)} {depthUnit}
        </text>

        {/* self-weight W down through the centroid */}
        <line x1={centroidX} y1={wallTop + wall.H * s * 0.28} x2={centroidX} y2={wallTop + wall.H * s * 0.72} stroke="var(--text)" strokeWidth={2} markerEnd="url(#wArrow)" />
        <text x={centroidX + 4} y={wallTop + wall.H * s * 0.5} fill="var(--text)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          W = {fmtTick(wall.W)}
        </text>

        {/* earth thrust P on the back face at ȳ above the base */}
        <line x1={wallRight + 0.26 * availW} y1={yThrust} x2={wallRight + 2} y2={yThrust} stroke="var(--warning)" strokeWidth={2.5} markerEnd="url(#wallArrow)" />
        <text x={wallRight + 0.26 * availW + 3} y={yThrust - 4} fill="var(--warning)" style={{ fontSize: 8.5, fontFamily: MONO }}>
          P = {fmtTick(resultant.P)}
        </text>
        <text x={wallRight + 0.26 * availW + 3} y={yThrust + 8} fill="var(--text-muted)" style={{ fontSize: 7, fontFamily: MONO }}>
          {thrustUnit} @ ȳ={fmtTick(resultant.yBar)}{depthUnit}
        </text>

        {/* base-pressure trapezoid (q_toe → q_heel) */}
        <path
          d={`M${wallLeft},${bearingTop} L${wallLeft},${bearingTop + qy(wall.qToe)} L${wallRight},${bearingTop + qy(wall.qHeel)} L${wallRight},${bearingTop} Z`}
          fill="var(--primary)"
          opacity={0.3}
          stroke="var(--primary)"
          strokeWidth={1}
        />
        <text x={wallLeft} y={bearingTop + qy(wall.qToe) + 11} textAnchor="middle" fill="var(--primary)" style={{ fontSize: 8, fontFamily: MONO }}>
          {fmtTick(wall.qToe)}
        </text>
        <text x={wallRight} y={bearingTop + Math.max(qy(wall.qHeel), 0) + 11} textAnchor="middle" fill="var(--primary)" style={{ fontSize: 8, fontFamily: MONO }}>
          {fmtTick(wall.qHeel)}
        </text>
        <text x={(wallLeft + wallRight) / 2} y={bearingTop + bearingH + 26} textAnchor="middle" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
          base pressure ({pressureUnit})
        </text>
        <text x={wallLeft} y={bearingTop + bearingH + 26} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 7.5, fontFamily: MONO }}>
          toe
        </text>
        <text x={wallRight} y={bearingTop + bearingH + 26} textAnchor="middle" fill="var(--text-faint)" style={{ fontSize: 7.5, fontFamily: MONO }}>
          heel
        </text>

        {/* middle-third band + resultant location (eccentricity check) */}
        <line x1={midThirdA} y1={baseY} x2={midThirdA} y2={baseY + 6} stroke="var(--text-faint)" strokeWidth={1} />
        <line x1={midThirdB} y1={baseY} x2={midThirdB} y2={baseY + 6} stroke="var(--text-faint)" strokeWidth={1} />
        <circle cx={resX} cy={baseY} r={3} fill="var(--warning)" stroke="var(--surface)" strokeWidth={1} />

        {/* factor-of-safety readout (top-right) — absolute coordinates, not a
            translated group, so the text sits where it is measured */}
        <g>
          <text x={W - padR} y={padT + 6} textAnchor="end" fill={fsOk(wall.fsOverturning, 2.0) ? "var(--success, #16a34a)" : "var(--warning)"} style={{ fontSize: 9, fontFamily: MONO }}>
            FS_ot = {wall.fsOverturning ?? "∞"} {fsOk(wall.fsOverturning, 2.0) ? "✓" : "✗"}
          </text>
          <text x={W - padR} y={padT + 6 + 13} textAnchor="end" fill={fsOk(wall.fsSliding, 1.5) ? "var(--success, #16a34a)" : "var(--warning)"} style={{ fontSize: 9, fontFamily: MONO }}>
            FS_sl = {wall.fsSliding ?? "∞"} {fsOk(wall.fsSliding, 1.5) ? "✓" : "✗"}
          </text>
          <text x={W - padR} y={padT + 6 + 26} textAnchor="end" fill="var(--text-muted)" style={{ fontSize: 8, fontFamily: MONO }}>
            e = {fmtTick(wall.e)} {depthUnit} (B/6 = {fmtTick(wall.B / 6)})
          </text>
        </g>
      </svg>
    </figure>
  );
}
