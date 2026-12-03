/**
 * FrameDiagram — a dependency-free, TO-SCALE drawing of a planar rigid-jointed
 * frame (module struct.frame_2d). It renders exactly what the deterministic
 * Python engine returns: the joint geometry (x right, y up), the members, the
 * supports, the applied loads and the solved reactions, plus — per variant —
 * the bending-moment, shear-force or deflection diagram.
 *
 * Nothing is computed here: coordinates, member forces, the reaction vectors
 * and the SFD/BMD/deflection ordinates come straight from the engine. The
 * moment diagram is drawn on the TENSION side of each member (the engine
 * supplies the local +y direction `ny` per member: tension is the local -y
 * side when M > 0, the local +y side when M < 0), so a sagging beam reads
 * below the member and a hogging joint reads above it. Shear plots on the
 * local +y side when positive. Deflection is exaggerated to be visible and
 * the scale is stated on the figure.
 *
 * Defaults render the golden example (fixed-base portal, 6 m beam, UDL
 * 10 kN/m: R = 30 kN each base, M_max = -23.94 kN·m at the rigid joints,
 * beam midspan +21.06 kN·m, δ_max = -0.311 mm).
 */
import type { FramePlot } from "@/lib/compute/types";

const MONO = "JetBrains Mono, monospace";
const MEMBER_COLOR = "var(--text)";
const M_COLOR = "var(--primary)";
const V_COLOR = "var(--accent)";
const D_COLOR = "var(--warning)";
const LOAD_COLOR = "var(--warning)";
const REAC_COLOR = "var(--accent)";

type Pt = { x: number; y: number };

function fmt(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  return a < 10 ? v.toFixed(2) : a < 100 ? v.toFixed(1) : v.toFixed(0);
}

export function FrameDiagram({
  plot,
  variant = "elevation",
  className,
}: {
  plot: FramePlot;
  variant?: "elevation" | "moment" | "shear" | "deflection";
  className?: string;
}) {
  const { joints, members, loads, memberLoads, reactions, displacements } = plot;
  if (!joints.length || !members.length)
    return <p className="text-sm text-muted">No frame geometry available.</p>;

  const W = 640;
  const H = 400;
  const pad = 56;
  const xs = joints.map((j) => j.x);
  const ys = joints.map((j) => j.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
  const ox = (W - spanX * scale) / 2;
  const oy = (H - spanY * scale) / 2;
  const sx = (x: number) => ox + (x - minX) * scale;
  const sy = (y: number) => oy + (maxY - y) * scale;
  const byName = new Map(joints.map((j) => [j.name, j]));
  const pt = (name: string): Pt => {
    const j = byName.get(name)!;
    return { x: sx(j.x), y: sy(j.y) };
  };

  // Arrowhead marker (defined once, reused by load/reaction arrows).
  const arrow = (id: string, color: string) => (
    <marker id={id} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6 Z" fill={color} />
    </marker>
  );

  const arrowFor = (from: Pt, fx: number, fy: number, color: string, id: string, len = 34) => {
    const mag = Math.hypot(fx, fy);
    if (mag < 1e-9) return null;
    const ux = fx / mag;
    const uy = -fy / mag; // screen y is down, so flip the vertical component
    const tip = { x: from.x, y: from.y };
    const tail = { x: from.x - ux * len, y: from.y - uy * len };
    return (
      <line x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} stroke={color} strokeWidth={2} markerEnd={`url(#${id})`} />
    );
  };

  const supportGlyph = (j: FramePlot["joints"][number]) => {
    const p = pt(j.name);
    if (j.support === "pin") {
      return (
        <g key={`sup-${j.name}`}>
          <path d={`M ${p.x - 11} ${p.y + 13} L ${p.x} ${p.y} L ${p.x + 11} ${p.y + 13} Z`} fill="var(--surface-2)" stroke="var(--text)" strokeWidth={1.5} />
          <line x1={p.x - 13} y1={p.y + 13} x2={p.x + 13} y2={p.y + 13} stroke="var(--text)" strokeWidth={1.5} />
        </g>
      );
    }
    if (j.support === "roller") {
      return (
        <g key={`sup-${j.name}`}>
          <path d={`M ${p.x - 11} ${p.y + 9} L ${p.x} ${p.y} L ${p.x + 11} ${p.y + 9} Z`} fill="var(--surface-2)" stroke="var(--text)" strokeWidth={1.5} />
          <circle cx={p.x - 6} cy={p.y + 13} r={2.5} fill="var(--surface)" stroke="var(--text)" strokeWidth={1} />
          <circle cx={p.x + 6} cy={p.y + 13} r={2.5} fill="var(--surface)" stroke="var(--text)" strokeWidth={1} />
          <line x1={p.x - 13} y1={p.y + 17} x2={p.x + 13} y2={p.y + 17} stroke="var(--text)" strokeWidth={1.5} />
        </g>
      );
    }
    if (j.support === "fixed") {
      return (
        <g key={`sup-${j.name}`}>
          <rect x={p.x - 13} y={p.y} width={26} height={7} fill="var(--surface-2)" stroke="var(--text)" strokeWidth={1.5} />
          {[-9, -3, 3, 9].map((dx) => (
            <line key={dx} x1={p.x + dx} y1={p.y + 7} x2={p.x + dx - 4} y2={p.y + 12} stroke="var(--text)" strokeWidth={1} />
          ))}
        </g>
      );
    }
    return null;
  };

  // Per-member diagram polygon: ordinates offset from the member along its
  // local normal. `sign` picks the side (moment: tension side; shear:
  // +y when positive; deflection: the displaced shape itself).
  const memberPolygon = (
    m: FramePlot["members"][number],
    values: number[],
    maxAbs: number,
    maxOffset: number,
    side: (v: number) => number,
  ) => {
    const a = pt(m.start);
    const b = pt(m.end);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Local +y in screen coordinates: global ny = (-cy, cx); screen y is down.
    const nyx = m.ny[0];
    const nyy = -m.ny[1];
    const nLen = Math.hypot(nyx, nyy) || 1;
    const nx = nyx / nLen;
    const ny = nyy / nLen;
    const off = (v: number) => (maxAbs < 1e-12 ? 0 : (v / maxAbs) * maxOffset * side(v));
    const top: Pt[] = values.map((v, i) => {
      const t = m.x[i] / (m.length || 1);
      const base = { x: a.x + ux * (t * len), y: a.y + uy * (t * len) };
      return { x: base.x + nx * off(v), y: base.y + ny * off(v) };
    });
    const baseline = values.map((_, i) => {
      const t = m.x[i] / (m.length || 1);
      return { x: a.x + ux * (t * len), y: a.y + uy * (t * len) };
    });
    const pts = [...top, ...baseline.reverse()];
    return (
      <polygon
        key={`poly-${m.start}${m.end}`}
        points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        fill="currentColor"
        fillOpacity={0.14}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    );
  };

  const maxM = Math.max(0, ...members.flatMap((m) => m.M.map(Math.abs)));
  const maxV = Math.max(0, ...members.flatMap((m) => m.V.map(Math.abs)));
  const maxD = Math.max(0, ...members.flatMap((m) => m.d.map(Math.abs)));

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Frame ${variant} diagram`}>
        <defs>
          {arrow("arr-load", LOAD_COLOR)}
          {arrow("arr-reac", REAC_COLOR)}
        </defs>

        {/* Members */}
        {members.map((m) => {
          const a = pt(m.start);
          const b = pt(m.end);
          return (
            <line key={`${m.start}${m.end}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={MEMBER_COLOR} strokeWidth={3.5} />
          );
        })}

        {/* Diagram overlays */}
        {variant === "moment" && (
          <g style={{ color: M_COLOR }}>
            {members.map((m) => memberPolygon(m, m.M, maxM, 56, (v) => (v >= 0 ? -1 : 1)))}
          </g>
        )}
        {variant === "shear" && (
          <g style={{ color: V_COLOR }}>
            {members.map((m) => memberPolygon(m, m.V, maxV, 44, (v) => (v >= 0 ? 1 : -1)))}
          </g>
        )}
        {variant === "deflection" && (
          <g style={{ color: D_COLOR }}>
            {members.map((m) => memberPolygon(m, m.d, maxD, 44, () => 1))}
          </g>
        )}

        {/* Member UDLs (elevation only, as small arrows along the member) */}
        {variant === "elevation" &&
          memberLoads.map((u, i) => {
            if (!("w_start" in u)) return null;
            const a = byName.get(u.member[0]);
            const b = byName.get(u.member[1]);
            if (!a || !b) return null;
            const pa = pt(a.name);
            const pb = pt(b.name);
            const n = 5;
            return (
              <g key={`udl-${i}`}>
                {Array.from({ length: n }, (_, k) => {
                  const t = (k + 0.5) / n;
                  const x = pa.x + (pb.x - pa.x) * t;
                  const y = pa.y + (pb.y - pa.y) * t;
                  return (
                    <line key={k} x1={x} y1={y - 16} x2={x} y2={y - 2} stroke={LOAD_COLOR} strokeWidth={1.5} markerEnd="url(#arr-load)" />
                  );
                })}
                <text x={(pa.x + pb.x) / 2} y={(pa.y + pb.y) / 2 - 20} textAnchor="middle" fontSize={11} fill={LOAD_COLOR} fontFamily={MONO}>
                  {u.w_start}
                  {u.w_end !== u.w_start ? `→${u.w_end}` : ""} {plot.forceUnit}/m
                </text>
              </g>
            );
          })}

        {/* Member point loads (elevation only) */}
        {variant === "elevation" &&
          memberLoads.map((u, i) => {
            if (!("magnitude" in u)) return null;
            const a = byName.get(u.member[0]);
            const b = byName.get(u.member[1]);
            if (!a || !b) return null;
            const pa = pt(a.name);
            const pb = pt(b.name);
            const mem = members.find((m) => m.start === u.member[0] && m.end === u.member[1]);
            const t = mem ? u.position / (mem.length || 1) : 0.5;
            const x = pa.x + (pb.x - pa.x) * t;
            const y = pa.y + (pb.y - pa.y) * t;
            return (
              <g key={`pl-${i}`}>
                <line x1={x} y1={y - 22} x2={x} y2={y - 2} stroke={LOAD_COLOR} strokeWidth={2} markerEnd="url(#arr-load)" />
                <text x={x + 6} y={y - 14} fontSize={11} fill={LOAD_COLOR} fontFamily={MONO}>
                  {u.magnitude} {plot.forceUnit}
                </text>
              </g>
            );
          })}

        {/* Joint loads (amber) and reactions (green) */}
        {variant === "elevation" &&
          loads.map((l, i) => {
            const j = byName.get(l.joint);
            if (!j) return null;
            return <g key={`ld-${i}`}>{arrowFor(pt(l.joint), l.fx, l.fy, LOAD_COLOR, "arr-load", 30)}</g>;
          })}
        {variant === "elevation" &&
          reactions.map((r, i) => {
            const j = byName.get(r.joint);
            if (!j) return null;
            return <g key={`rx-${i}`}>{arrowFor(pt(r.joint), r.fx, r.fy, REAC_COLOR, "arr-reac", 30)}</g>;
          })}

        {/* Supports */}
        {joints.map((j) => supportGlyph(j))}

        {/* Joint dots + names */}
        {joints.map((j) => {
          const p = pt(j.name);
          return (
            <g key={`jt-${j.name}`}>
              <circle cx={p.x} cy={p.y} r={4} fill="var(--surface)" stroke={MEMBER_COLOR} strokeWidth={2} />
              {/* In the moment variant the end-moment labels sit at p.y − 8
                  on the same baseline as the joint name, so "B"/"C"/"D"
                  overlapped the "−23.9"/"11.8" labels. Raise the name to
                  p.y − 22 there; the other variants keep p.y − 8. */}
              <text x={p.x + 10} y={p.y + (variant === "moment" ? -22 : -8)} fontSize={12} fill="var(--text)" fontFamily={MONO}>
                {j.name}
              </text>
            </g>
          );
        })}

        {/* End-moment labels on the moment diagram */}
        {variant === "moment" &&
          members.map((m) => {
            const a = pt(m.start);
            const b = pt(m.end);
            return (
              <g key={`ml-${m.start}${m.end}`} fontSize={11} fill={M_COLOR} fontFamily={MONO}>
                <text x={a.x - 6} y={a.y - 8} textAnchor="end">
                  {fmt(m.M_i)}
                </text>
                <text x={b.x + 6} y={b.y - 8}>
                  {fmt(m.M_j)}
                </text>
              </g>
            );
          })}
        {variant === "moment" && (
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Bending moment ({plot.forceUnit}·m) — plotted on the tension side; max |M| = {fmt(plot.maxMoment)} {plot.forceUnit}·m
          </text>
        )}
        {variant === "shear" && (
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Shear force ({plot.forceUnit}) — max |V| = {fmt(plot.maxShear)} {plot.forceUnit}
          </text>
        )}
        {variant === "deflection" && (
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Deflection (mm, exaggerated) — max |δ| = {fmt(plot.maxDeflection)} mm
          </text>
        )}
        {variant === "elevation" && (
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--text-faint)">
            Frame elevation — amber arrows are applied loads, green arrows the solved reactions
          </text>
        )}
      </svg>
      <p className="mt-1 text-xs text-faint">
        {variant === "elevation" &&
          `Joints ${joints.map((j) => j.name).join(", ")} · ${members.length} member${members.length === 1 ? "" : "s"} · ` +
            `max deflection ${fmt(plot.maxDeflection)} mm.`}
        {variant === "moment" &&
          `Sagging is +ve (tension on the bottom of a horizontal member). The largest moment by magnitude is ${fmt(plot.maxMoment)} ${plot.forceUnit}·m.`}
        {variant === "shear" &&
          `Shear is +ve when it acts upward on the member's start face. The largest shear by magnitude is ${fmt(plot.maxShear)} ${plot.forceUnit}.`}
        {variant === "deflection" &&
          `Deflection in mm, +ve upward. Joint displacements are also listed on the analysis page; the largest is ${fmt(plot.maxDeflection)} mm by magnitude.`}
      </p>
      <p className="mt-1 text-xs text-faint">
        Joint displacements (mm):{" "}
        {Object.entries(displacements)
          .map(([n, d]) => `${n}: Δx ${fmt(d.dx)}, Δy ${fmt(d.dy)}`)
          .join(" · ")}
      </p>
    </div>
  );
}
