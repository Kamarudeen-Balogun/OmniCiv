import type { BeamPlot, FramePlot, TrussPlot } from "./types";

/**
 * Map engine member-diagram plots onto the frame plot the interactive 3D view
 * (Frame3DView) renders, so every analysis with members gets the same 2D + 3D
 * treatment — not frame results only. A single beam is a single-member frame;
 * a truss is a frame whose members carry axial force only.
 *
 * Nothing is computed here that the engine has not already solved: the mapper
 * only re-expresses the engine's own sampled V(x)/M(x)/δ(x) (beam) or member
 * forces (truss) as frame members. Where the engine gives no data the view
 * reads zero — a beam has no axial force (N = 0), a truss has no bending,
 * shear or deflection data (M = V = δ = 0) — and the figure captions say so.
 * Returns null when the plot carries nothing to draw members from.
 */

const EPS = 1e-9;

/** Sorted, de-duplicated (1e-9) station positions. */
function dedupeSorted(values: number[]): number[] {
  const out: number[] = [];
  for (const v of [...values].sort((a, b) => a - b)) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > EPS) out.push(v);
  }
  return out;
}

/** Joint names A, B, … Z, A1, B1, … in station order. */
function jointName(i: number): string {
  const letter = String.fromCharCode(65 + (i % 26));
  return i < 26 ? letter : `${letter}${Math.floor(i / 26)}`;
}

/**
 * Sample a curve at x. Duplicate x values are jumps (shear at a point load,
 * moment at a couple): `side` picks the limit — "right" for a member's start,
 * "left" for its end, so each member reads the value on its own side of the
 * jump. Between samples, linear interpolation — the same polyline the 2D
 * diagram draws through the engine's samples, not a new number. Outside the
 * sampled range, the nearest end value.
 */
function sampleCurve(
  points: readonly { x: number; v: number }[],
  x: number,
  side: "left" | "right",
): number | null {
  let found: number | null = null;
  for (const p of points) {
    if (Math.abs(p.x - x) < 1e-6) {
      if (side === "left") {
        if (found === null) found = p.v;
      } else {
        found = p.v;
      }
    }
  }
  if (found !== null) return found;
  let prev: { x: number; v: number } | null = null;
  for (const p of points) {
    if (p.x > x + 1e-6) {
      if (prev === null) return p.v;
      const t = (x - prev.x) / (p.x - prev.x);
      return prev.v + t * (p.v - prev.v);
    }
    prev = p;
  }
  return prev === null ? null : prev.v;
}

function zeroDisplacements(names: string[]): FramePlot["displacements"] {
  const out: FramePlot["displacements"] = {};
  for (const name of names) out[name] = { dx: 0, dy: 0, rz: 0 };
  return out;
}

/**
 * Beam → single-member frame. Members break at every station where the
 * diagrams can jump or bend: supports, point loads, band edges, couples,
 * reactions, and the span ends. Each member's V/M arrays are slices of the
 * engine's sampled curves, so the 3D ribbons are the same SFD/BMD as the 2D
 * diagram. Deflection, when the engine returned it (EI was given), is the
 * engine's δ(x) with the sign flipped — the beam plot stores y
 * downward-positive (mm), the frame view reads d upward-positive.
 */
export function beamPlotToFramePlot(plot: BeamPlot): FramePlot | null {
  if (plot.shear.length === 0 || plot.moment.length === 0) return null;
  const L = plot.length;
  const clamp = (x: number) => Math.min(Math.max(x, 0), L);
  const stations = dedupeSorted(
    [
      0,
      L,
      ...plot.supports.map((s) => s.position),
      ...plot.pointLoads.map((p) => p.position),
      ...(plot.distributedLoads ?? []).flatMap((b) => [b.start, b.end]),
      ...(plot.udl ? [plot.udl.from, plot.udl.to] : []),
      ...(plot.appliedMoments ?? []).map((c) => c.position),
      ...plot.reactions.map((r) => r.position),
    ]
      .filter((x) => x >= -EPS && x <= L + EPS)
      .map(clamp),
  );
  const nameOf = (x: number): string => {
    let best = 0;
    for (let i = 1; i < stations.length; i++) {
      if (Math.abs(stations[i] - x) < Math.abs(stations[best] - x)) best = i;
    }
    return jointName(best);
  };
  const shearPts = plot.shear.map((s) => ({ x: s.x, v: s.v }));
  const momentPts = plot.moment.map((m) => ({ x: m.x, v: m.m }));
  const deflPts = (plot.deflection ?? []).map((d) => ({ x: d.x, v: -d.y }));

  const joints: FramePlot["joints"] = stations.map((x, i) => {
    const support = plot.supports.find((s) => Math.abs(s.position - x) < 1e-6);
    return {
      name: jointName(i),
      x,
      y: 0,
      support: support?.kind ?? "free",
      rollerNormalDeg: 90,
    };
  });

  const members: FramePlot["members"] = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const x0 = stations[i];
    const x1 = stations[i + 1];
    if (x1 - x0 < EPS) continue;
    const grid = dedupeSorted([
      x0,
      x1,
      ...plot.moment.map((m) => m.x).filter((x) => x > x0 + 1e-6 && x < x1 - 1e-6),
    ]);
    const at = (x: number, k: number, pts: readonly { x: number; v: number }[]) =>
      sampleCurve(pts, x, k === grid.length - 1 ? "left" : "right") ?? 0;
    const V = grid.map((x, k) => at(x, k, shearPts));
    const M = grid.map((x, k) => at(x, k, momentPts));
    const d =
      deflPts.length > 0 ? grid.map((x, k) => at(x, k, deflPts)) : grid.map(() => 0);
    members.push({
      start: jointName(i),
      end: jointName(i + 1),
      length: x1 - x0,
      ny: [0, 1],
      x: grid.map((x) => x - x0),
      N: grid.map(() => 0),
      V,
      M,
      d,
      N_i: 0,
      N_j: 0,
      V_i: V[0],
      V_j: V[V.length - 1],
      M_i: M[0],
      M_j: M[M.length - 1],
      M_max: Math.max(...M),
      M_min: Math.min(...M),
      V_max: Math.max(...V.map((v) => Math.abs(v))),
      delta_max: Math.max(...d.map((v) => Math.abs(v))),
    });
  }
  if (members.length === 0) return null;

  return {
    kind: "frame_diagram",
    lengthUnit: plot.lengthUnit,
    forceUnit: plot.forceUnit,
    joints,
    members,
    loads: [
      ...plot.pointLoads.map((p) => ({ joint: nameOf(p.position), fx: 0, fy: -p.magnitude, mz: 0 })),
      ...(plot.appliedMoments ?? []).map((c) => ({ joint: nameOf(c.position), fx: 0, fy: 0, mz: c.magnitude })),
    ],
    // Frame3DView does not render member loads; the distributed loads are
    // drawn in the 2D diagram and their effect is in the M/V ribbons here.
    memberLoads: [],
    reactions: plot.reactions.map((r) => ({
      joint: nameOf(r.position),
      fx: 0,
      fy: r.value,
      mz: r.moment ?? 0,
    })),
    displacements: zeroDisplacements(joints.map((j) => j.name)),
    maxMoment: Math.max(
      Math.abs(plot.maxMoment.m),
      plot.maxHogging ? Math.abs(plot.maxHogging.m) : 0,
    ),
    maxShear: Math.max(...plot.shear.map((s) => Math.abs(s.v))),
    maxDeflection:
      plot.maxDeflection != null ? Math.abs(plot.maxDeflection.y) : 0,
  };
}

/**
 * Truss → frame. Each truss member becomes a frame member with a constant
 * axial force along it and no bending, shear or deflection — exactly what a
 * two-force member is. The axial colour mode is the meaningful one; moment,
 * shear and deflection read zero, and the figure caption says why.
 */
export function trussPlotToFramePlot(plot: TrussPlot): FramePlot | null {
  if (plot.joints.length === 0 || plot.members.length === 0) return null;
  const jointByName = new Map(plot.joints.map((j) => [j.name, j]));
  const members: FramePlot["members"] = [];
  for (const m of plot.members) {
    const a = jointByName.get(m.start);
    const b = jointByName.get(m.end);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = m.length > 0 ? m.length : Math.hypot(dx, dy);
    if (len < EPS) continue;
    const cx = dx / len;
    const cy = dy / len;
    members.push({
      start: m.start,
      end: m.end,
      length: len,
      // Local +y is perpendicular to the member (the tension side is -ny).
      ny: [-cy, cx] as [number, number],
      x: [0, len],
      N: [m.force, m.force],
      V: [0, 0],
      M: [0, 0],
      d: [0, 0],
      N_i: m.force,
      N_j: m.force,
      V_i: 0,
      V_j: 0,
      M_i: 0,
      M_j: 0,
      M_max: 0,
      M_min: 0,
      V_max: 0,
      delta_max: 0,
    });
  }
  if (members.length === 0) return null;
  return {
    kind: "frame_diagram",
    lengthUnit: plot.lengthUnit,
    forceUnit: plot.forceUnit,
    joints: plot.joints.map((j) => ({
      name: j.name,
      x: j.x,
      y: j.y,
      support: j.support,
      rollerNormalDeg: j.rollerNormalDeg ?? 90,
    })),
    members,
    loads: plot.loads.map((l) => ({ joint: l.joint, fx: l.fx, fy: l.fy, mz: 0 })),
    memberLoads: [],
    reactions: plot.reactions.map((r) => ({ joint: r.joint, fx: r.fx, fy: r.fy, mz: 0 })),
    displacements: zeroDisplacements(plot.joints.map((j) => j.name)),
    maxMoment: 0,
    maxShear: 0,
    maxDeflection: 0,
  };
}
