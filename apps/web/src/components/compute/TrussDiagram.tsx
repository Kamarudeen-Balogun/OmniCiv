/**
 * TrussDiagram — a dependency-free, TO-SCALE drawing of a planar pin-jointed
 * truss (module struct.truss). It renders exactly what the deterministic Python
 * engine returns: the joint geometry (x right, y up), every member coloured and
 * weighted by its axial force, the supports, the applied joint loads and the
 * solved reactions, and — when the method of sections was used — the cut line and
 * the free-body it isolated.
 *
 * Nothing is computed here: joint coordinates, member forces/states, the reaction
 * vectors and the section come straight from the engine. Members are drawn on one
 * uniform scale (a 3-4-5 panel reads as a right triangle), colour-coded
 *   tension  → red   (a member pulled apart),
 *   compression → blue (a member pushed together),
 *   zero-force → faint dashed,
 * with the line weight growing with |force| so the load path is legible at a
 * glance. Each member is labelled with its force and a T / C tag.
 *
 * Defaults render the golden example (a determinate Pratt truss: R = 4.5 kN each
 * support, max tension DB = 7.5 kN, max compression EC = −7.5 kN, AB a zero-force
 * member).
 */
type Joint = {
  name: string;
  x: number;
  y: number;
  support: "free" | "pin" | "roller";
  rollerNormalDeg: number;
};
type Member = {
  start: string;
  end: string;
  force: number;
  state: "tension" | "compression" | "zero";
  length: number;
};
type Load = { joint: string; fx: number; fy: number };
type Reaction = { joint: string; fx: number; fy: number };
type Section = {
  cut: [string, string][];
  side: string[];
  line?: { x: number; y: number }[];
} | null;

const MONO = "JetBrains Mono, monospace";
const T_COLOR = "var(--danger)"; // tension — member pulled apart
const C_COLOR = "var(--primary)"; // compression — member pushed together
const Z_COLOR = "var(--text-faint)"; // zero-force member
const LOAD_COLOR = "var(--warning)"; // applied joint load
const REAC_COLOR = "var(--accent)"; // solved support reaction

const DEFAULT_JOINTS: Joint[] = [
  { name: "A", x: 0, y: 0, support: "pin", rollerNormalDeg: 90 },
  { name: "B", x: 4, y: 0, support: "free", rollerNormalDeg: 90 },
  { name: "C", x: 8, y: 0, support: "roller", rollerNormalDeg: 90 },
  { name: "D", x: 0, y: 3, support: "free", rollerNormalDeg: 90 },
  { name: "E", x: 4, y: 3, support: "free", rollerNormalDeg: 90 },
];
const DEFAULT_MEMBERS: Member[] = [
  { start: "A", end: "B", force: 0, state: "zero", length: 4 },
  { start: "B", end: "C", force: 6, state: "tension", length: 4 },
  { start: "A", end: "D", force: -4.5, state: "compression", length: 3 },
  { start: "D", end: "E", force: -6, state: "compression", length: 4 },
  { start: "B", end: "E", force: -4.5, state: "compression", length: 3 },
  { start: "D", end: "B", force: 7.5, state: "tension", length: 5 },
  { start: "E", end: "C", force: -7.5, state: "compression", length: 5 },
];

function memColor(state: Member["state"]): string {
  return state === "tension"
    ? T_COLOR
    : state === "compression"
      ? C_COLOR
      : Z_COLOR;
}
/** Compact force label: "7.5 T", "4.5 C", or "0". */
function fmtForce(force: number, state: Member["state"]): string {
  if (state === "zero") return "0";
  const mag = Math.abs(force);
  const s = Number.isInteger(mag) ? String(mag) : mag.toFixed(mag < 10 ? 2 : 1);
  return `${s} ${state === "tension" ? "T" : "C"}`;
}

export function TrussDiagram({
  joints = DEFAULT_JOINTS,
  members = DEFAULT_MEMBERS,
  loads = [{ joint: "E", fx: 0, fy: -9 }],
  reactions = [
    { joint: "A", fx: 0, fy: 4.5 },
    { joint: "C", fx: 0, fy: 4.5 },
  ],
  maxForce = 7.5,
  section = {
    cut: [
      ["A", "B"],
      ["D", "E"],
      ["D", "B"],
    ],
    side: ["A", "D"],
    line: [
      { x: 2, y: 0 },
      { x: 2, y: 3 },
    ],
  },
  lengthUnit = "m",
  forceUnit = "kN",
  className,
}: {
  joints?: Joint[];
  members?: Member[];
  loads?: Load[];
  reactions?: Reaction[];
  maxForce?: number;
  section?: Section;
  lengthUnit?: string;
  forceUnit?: string;
  className?: string;
}) {
  if (!joints.length)
    return <p className="text-sm text-muted">No truss geometry available.</p>;
  const W = 400;
  const H = 300;
  const padL = 30;
  const padR = 30;
  const padT = 44; // room for the legend strip
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const posOf = (name: string) => {
    const jt = joints.find((j) => j.name === name);
    return jt ? { x: jt.x, y: jt.y } : { x: 0, y: 0 };
  };

  // Uniform-scale domain over all joints so geometry is true (a right angle in the
  // structure reads as a right angle), with a margin for labels/arrows.
  const xs = joints.map((j) => j.x);
  const ys = joints.map((j) => j.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const s = Math.min(plotW / (spanX * 1.16), plotH / (spanY * 1.28)); // px per unit, uniform
  const drawnW = spanX * s;
  const drawnH = spanY * s;
  const offX = padL + (plotW - drawnW) / 2;
  const offYtop = padT + (plotH - drawnH) / 2;
  const px = (x: number) => offX + (x - minX) * s;
  const py = (y: number) => offYtop + drawnH - (y - minY) * s; // y up

  // Screen-space centroid, to push joint labels outward, away from the members.
  const csx =
    joints.reduce((a, j) => a + px(j.x), 0) / Math.max(1, joints.length);
  const csy =
    joints.reduce((a, j) => a + py(j.y), 0) / Math.max(1, joints.length);

  const maxAbs = Math.max(
    maxForce,
    ...members.map((m) => Math.abs(m.force)),
    1e-6,
  );
  const strokeFor = (f: number) => 1.4 + 3.4 * (Math.abs(f) / maxAbs);

  // A fixed-length arrow (tail → head at the joint) in a model vector's direction.
  const ARROW = 30;
  function arrow(
    joint: string,
    fx: number,
    fy: number,
    color: string,
    key: string,
    label: string,
  ) {
    if (fx === 0 && fy === 0) return null;
    const p = posOf(joint);
    const hx = px(p.x);
    const hy = py(p.y);
    const dxs = fx; // screen dx follows model x
    const dys = -fy; // screen y is flipped
    const len = Math.hypot(dxs, dys) || 1;
    const ux = dxs / len;
    const uy = dys / len;
    const tx = hx - ux * ARROW;
    const ty = hy - uy * ARROW;
    // arrowhead at the joint
    const ax = hx;
    const ay = hy;
    const back = 7;
    const wing = 3.4;
    const bx = ax - ux * back;
    const by = ay - uy * back;
    const nx = -uy;
    const ny = ux;
    return (
      <g key={key}>
        <line
          x1={tx}
          y1={ty}
          x2={ax}
          y2={ay}
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <polygon
          points={`${ax},${ay} ${bx + nx * wing},${by + ny * wing} ${bx - nx * wing},${by - ny * wing}`}
          fill={color}
        />
        <text
          x={tx - ux * 3}
          y={ty - uy * 3 + (uy < 0 ? -3 : 9)}
          textAnchor="middle"
          fill={color}
          style={{ fontSize: 8.5, fontFamily: MONO }}
        >
          {label}
        </text>
      </g>
    );
  }

  // Support glyphs sit just "below" the joint along the support's reaction normal.
  function support(jt: Joint, key: string) {
    if (jt.support === "free") return null;
    const cx = px(jt.x);
    const cy = py(jt.y);
    const ang = (jt.rollerNormalDeg * Math.PI) / 180;
    // outward normal in screen space (model normal (cos,sin), y flipped)
    const nx = Math.cos(ang);
    const ny = -Math.sin(ang);
    const baseX = cx - nx * 13;
    const baseY = cy - ny * 13;
    const perpx = -ny;
    const perpy = nx;
    const tri = `${cx},${cy} ${baseX + perpx * 8},${baseY + perpy * 8} ${baseX - perpx * 8},${baseY - perpy * 8}`;
    return (
      <g key={key}>
        <polygon
          points={tri}
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth={1.4}
        />
        {jt.support === "pin" ? (
          // hatched ground line under the pin
          <line
            x1={baseX + perpx * 11}
            y1={baseY + perpy * 11}
            x2={baseX - perpx * 11}
            y2={baseY - perpy * 11}
            stroke="var(--text-muted)"
            strokeWidth={1.4}
          />
        ) : (
          // roller: two little wheels between the triangle and the ground line
          <>
            <circle
              cx={baseX - nx * 3 + perpx * 4}
              cy={baseY - ny * 3 + perpy * 4}
              r={2}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth={1.2}
            />
            <circle
              cx={baseX - nx * 3 - perpx * 4}
              cy={baseY - ny * 3 - perpy * 4}
              r={2}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth={1.2}
            />
            <line
              x1={baseX - nx * 5 + perpx * 11}
              y1={baseY - ny * 5 + perpy * 11}
              x2={baseX - nx * 5 - perpx * 11}
              y2={baseY - ny * 5 - perpy * 11}
              stroke="var(--text-muted)"
              strokeWidth={1.4}
            />
          </>
        )}
      </g>
    );
  }

  // The engine supplies the actual horizontal/vertical cutting line.
  const cutPts = section?.line
    ? section.line.map((p) => ({ x: px(p.x), y: py(p.y) }))
    : [];
  const sideSet = new Set(section?.side ?? []);

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Truss diagram: ${joints.length} joints, ${members.length} members; tension red, compression blue`}
      >
        {/* legend */}
        <g>
          <line
            x1={padL}
            x2={padL + 16}
            y1={12}
            y2={12}
            stroke={T_COLOR}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <text
            x={padL + 20}
            y={15}
            fill="var(--text-muted)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            tension
          </text>
          <line
            x1={padL + 74}
            x2={padL + 90}
            y1={12}
            y2={12}
            stroke={C_COLOR}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <text
            x={padL + 94}
            y={15}
            fill="var(--text-muted)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            compression
          </text>
          <line
            x1={padL + 168}
            x2={padL + 184}
            y1={12}
            y2={12}
            stroke={Z_COLOR}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <text
            x={padL + 188}
            y={15}
            fill="var(--text-muted)"
            style={{ fontSize: 8.5, fontFamily: MONO }}
          >
            zero-force
          </text>
          <text
            x={W - padR}
            y={15}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            {lengthUnit} · {forceUnit}
          </text>
          <text
            x={W - padR}
            y={27}
            textAnchor="end"
            fill="var(--text-faint)"
            style={{ fontSize: 8, fontFamily: MONO }}
          >
            widths ∝ |force|
          </text>
        </g>

        {/* free-body shading of the sectioned side (very light) */}
        {section
          ? joints
              .filter((j) => sideSet.has(j.name))
              .map((j) => (
                <circle
                  key={`fb${j.name}`}
                  cx={px(j.x)}
                  cy={py(j.y)}
                  r={11}
                  fill="var(--warning)"
                  fillOpacity={0.1}
                />
              ))
          : null}

        {/* section cut line */}
        {cutPts.length >= 2 ? (
          <>
            <path
              d={cutPts
                .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
                .join(" ")}
              fill="none"
              stroke="var(--warning)"
              strokeWidth={1.4}
              strokeDasharray="5 3"
            />
            <text
              x={cutPts[0].x}
              y={cutPts[0].y - 5}
              textAnchor="middle"
              fill="var(--warning)"
              style={{ fontSize: 8, fontFamily: MONO }}
            >
              section
            </text>
          </>
        ) : null}

        {/* members */}
        {members.map((mm, i) => {
          const pa = posOf(mm.start);
          const pb = posOf(mm.end);
          const x1 = px(pa.x);
          const y1 = py(pa.y);
          const x2 = px(pb.x);
          const y2 = py(pb.y);
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          // offset the label perpendicular to the member so it clears the line
          const ddx = x2 - x1;
          const ddy = y2 - y1;
          const dl = Math.hypot(ddx, ddy) || 1;
          const ox = (-ddy / dl) * 9;
          const oy = (ddx / dl) * 9;
          const color = memColor(mm.state);
          return (
            <g key={`m${i}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={strokeFor(mm.force)}
                strokeDasharray={mm.state === "zero" ? "4 3" : undefined}
                strokeLinecap="round"
              />
              <text
                x={mx + ox}
                y={my + oy + 3}
                textAnchor="middle"
                fill={color}
                style={{ fontSize: 8.5, fontFamily: MONO }}
              >
                {fmtForce(mm.force, mm.state)}
              </text>
            </g>
          );
        })}

        {/* supports */}
        {joints.map((jt) => support(jt, `sup${jt.name}`))}

        {/* reactions (green) and applied loads (amber) */}
        {reactions.flatMap((r, i) => [
          arrow(r.joint, r.fx, 0, REAC_COLOR, `rx${i}`, `${Math.abs(r.fx)}`),
          arrow(r.joint, 0, r.fy, REAC_COLOR, `ry${i}`, `${Math.abs(r.fy)}`),
        ])}
        {loads.flatMap((l, i) => [
          arrow(l.joint, l.fx, 0, LOAD_COLOR, `lx${i}`, `${Math.abs(l.fx)}`),
          arrow(l.joint, 0, l.fy, LOAD_COLOR, `ly${i}`, `${Math.abs(l.fy)}`),
        ])}

        {/* joints + outward name labels */}
        {joints.map((jt) => {
          const jx = px(jt.x);
          const jy = py(jt.y);
          const dx = jx - csx;
          const dy = jy - csy;
          const len = Math.hypot(dx, dy) || 1;
          const lx = jx + (dx / len) * 13;
          const ly = jy + (dy / len) * 13;
          return (
            <g key={`j${jt.name}`}>
              <circle
                cx={jx}
                cy={jy}
                r={3.4}
                fill="var(--surface)"
                stroke="var(--text)"
                strokeWidth={1.5}
              />
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                fill="var(--text)"
                style={{ fontSize: 9.5, fontFamily: MONO, fontWeight: 600 }}
              >
                {jt.name}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
