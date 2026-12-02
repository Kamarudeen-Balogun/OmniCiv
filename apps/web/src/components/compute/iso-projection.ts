/**
 * iso-projection — the shared isometric projection engine for OmniCiv's 3D
 * views, extracted from `Frame3DView` (which renders frames/beam/truss the
 * same way). Dependency-free SVG orthographic projection: no WebGL, so it
 * works on a low-end phone exactly like the 2D figures.
 *
 * The pipeline, in order:
 *   1. Build faces in model space — `extrudePolygon` (any 2D cross-section
 *      swept along z), `axisBox` (a rectangular block) or `memberBox` (a
 *      beam between two points, as Frame3DView draws its members). Each face
 *      carries its model-space outward normal and a base colour.
 *   2. `projectScene` rotates every normal by the view (yaw about Y, then
 *      pitch about X), culls faces pointing away from the camera, shades the
 *      survivors by how square-on they face the camera, projects them to
 *      screen space, fits them into the viewBox, and sorts them far-first
 *      (painter's order).
 *
 * The constants are Frame3DView's own (back-face cull at 0.02, shade steps
 * 1 / 0.82 / 0.66) — a view built on this helper renders identically to the
 * frame view's boxes. Views only draw from the result payload; nothing here
 * computes an engineering number.
 */

export type V3 = [number, number, number];

export const deg = (d: number) => (d * Math.PI) / 180;

/** Rotate a point (or a direction) by yaw about Y, then pitch about X. */
export function rot(p: V3, yaw: number, pitch: number): V3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const [x, y, z] = p;
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return [x1, y2, z2];
}

export function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

/** Diverging contour colour: blue (negative) -> grey (zero) -> red (positive). t in [-1, 1]. */
export function contourColor(t: number): string {
  const neg: V3 = [37, 99, 235];
  const zero: V3 = [156, 163, 175];
  const pos: V3 = [220, 38, 38];
  const c =
    t >= 0
      ? [lerp(zero[0], pos[0], t), lerp(zero[1], pos[1], t), lerp(zero[2], pos[2], t)]
      : [lerp(zero[0], neg[0], -t), lerp(zero[1], neg[1], -t), lerp(zero[2], neg[2], -t)];
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Darken an rgb() colour string by a factor (face shading). */
export function shade(rgb: string, f: number): string {
  const m = rgb.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (!m) return rgb;
  return `rgb(${Math.round(+m[1] * f)},${Math.round(+m[2] * f)},${Math.round(+m[3] * f)})`;
}

export function fmt(v: number): string {
  const a = Math.abs(v);
  if (a === 0) return "0";
  return a < 10 ? v.toFixed(2) : a < 100 ? v.toFixed(1) : v.toFixed(0);
}

export type IsoFace = {
  pts: V3[]; // model-space corners, in order
  normal: V3; // model-space outward normal
  color: string; // base rgb() colour, shaded at projection time
  member: number; // owning member index, or -1 for scenery
};

function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function norm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/**
 * Sweep a 2D polygon (x, y) along z from z0 to z1. Winding is normalised
 * to anticlockwise, so callers may list points in either order. Returns the
 * front (+z) and back (−z) caps (unless `caps` is false — e.g. an open tube
 * whose interior must stay visible) plus one side quad per edge.
 */
export function extrudePolygon(
  poly: [number, number][],
  z0: number,
  z1: number,
  color: string,
  member = -1,
  caps = true,
): IsoFace[] {
  if (poly.length < 3) return [];
  // Normalise winding to anticlockwise (y up): the side normals below are
  // derived for that order, so a clockwise input would flip them inward.
  const area = poly.reduce(
    (s, [x, y], i) => s + (x * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * y),
    0,
  );
  const pts = area < 0 ? [...poly].reverse() : poly;
  const faces: IsoFace[] = [];
  const front: V3[] = pts.map(([x, y]) => [x, y, z1]);
  const back: V3[] = pts.map(([x, y]) => [x, y, z0]);
  if (caps) {
    faces.push({ pts: front, normal: [0, 0, 1], color, member });
    faces.push({ pts: [...back].reverse(), normal: [0, 0, -1], color, member });
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const edge: V3 = [b[0] - a[0], b[1] - a[1], 0];
    // Outward normal of the edge, in the xy-plane. For a polygon wound
    // anticlockwise (y up) the outward side is to the right of the edge.
    const n = norm([edge[1], -edge[0], 0]);
    faces.push({
      pts: [
        [a[0], a[1], z0],
        [b[0], b[1], z0],
        [b[0], b[1], z1],
        [a[0], a[1], z1],
      ],
      normal: n,
      color,
      member,
    });
  }
  return faces;
}

/** An axis-aligned block from min to max corner (a rect extruded along z). */
export function axisBox(min: V3, max: V3, color: string, member = -1): IsoFace[] {
  return extrudePolygon(
    [
      [min[0], min[1]],
      [max[0], min[1]],
      [max[0], max[1]],
      [min[0], max[1]],
    ],
    min[2],
    max[2],
    color,
    member,
  );
}

/**
 * A rectangular beam between two model points a → b, with a rectangular
 * cross-section: `thick` across the given in-plane `normal`, `depth` along
 * z. The same construction Frame3DView uses for its members (the normal is
 * the local +y direction; the box is centred on the segment).
 */
export function memberBox(
  a: V3,
  b: V3,
  normal: V3,
  thick: number,
  depth: number,
  color: string,
  member = -1,
): IsoFace[] {
  const dir = sub(b, a);
  const L = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const u: V3 = [dir[0] / L, dir[1] / L, dir[2] / L];
  const n = norm(normal);
  const zAxis: V3 = [0, 0, 1];
  // The box's third axis: perpendicular to both the member and the normal.
  const w = norm(cross(u, n));
  const ht = thick / 2;
  const hd = depth / 2;
  const corner = (s: number, av: number, bz: number): V3 => [
    a[0] + u[0] * L * s + n[0] * av * ht + w[0] * bz * hd,
    a[1] + u[1] * L * s + n[1] * av * ht + w[1] * bz * hd,
    a[2] + u[2] * L * s + n[2] * av * ht + w[2] * bz * hd,
  ];
  // corners in Frame3DView's order: [A--, A+-, A++, A-+, B--, B+-, B++, B-+]
  // (a = normal side, b = third-axis side).
  const corners: V3[] = [
    corner(0, -1, -1), corner(0, 1, -1), corner(0, 1, 1), corner(0, -1, 1),
    corner(1, -1, -1), corner(1, 1, -1), corner(1, 1, 1), corner(1, -1, 1),
  ];
  const normals: V3[] = [
    [0, 0, 0], // placeholder, replaced below
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  // Face normals: -w, +w, -n, +n, -u, +u (matching the corner order).
  const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  normals[0] = neg(w);
  normals[1] = w;
  normals[2] = neg(n);
  normals[3] = n;
  normals[4] = neg(u);
  normals[5] = u;
  const quads: [number[], V3][] = [
    [[0, 1, 5, 4], normals[0]],
    [[3, 7, 6, 2], normals[1]],
    [[0, 4, 7, 3], normals[2]],
    [[1, 2, 6, 5], normals[3]],
    [[0, 3, 2, 1], normals[4]],
    [[4, 5, 6, 7], normals[5]],
  ];
  return quads.map(([idx, nrm]) => ({
    pts: idx.map((k) => corners[k]),
    normal: nrm,
    color,
    member,
  }));
}

export type ProjectedFace = {
  screen: { x: number; y: number }[];
  color: string;
  member: number;
};

export type Projector = (p: V3) => { x: number; y: number; z: number };

/**
 * Project a set of model-space faces into screen space for one view
 * (yaw/pitch in degrees, zoom multiplier) and a viewBox of W × H.
 * Back faces are culled, survivors are shaded by facing, and the result is
 * sorted far-first so later polygons paint over earlier ones. `extraPoints`
 * (joint positions, label anchors) join the fit so nothing is clipped.
 * Returns the drawable polygons plus the same `toScreen` the extras use.
 */
export function projectScene(
  faces: IsoFace[],
  opts: {
    yawDeg: number;
    pitchDeg: number;
    zoom: number;
    W: number;
    H: number;
    pad?: number;
    extraPoints?: V3[];
  },
): { drawn: ProjectedFace[]; toScreen: Projector } {
  const { yawDeg, pitchDeg, zoom, W, H } = opts;
  const pad = opts.pad ?? 48;
  const yaw = deg(yawDeg);
  const pitch = deg(pitchDeg);
  const proj = (p: V3): V3 => rot(p, yaw, pitch);

  // Visible faces with their shaded colour.
  const visible: { pts: V3[]; color: string; member: number }[] = [];
  for (const f of faces) {
    const rn = rot(f.normal, yaw, pitch);
    if (rn[2] <= 0.02) continue; // facing away from the camera
    const shadeF = rn[2] > 0.85 ? 1 : rn[2] > 0.4 ? 0.82 : 0.66;
    visible.push({ pts: f.pts, color: shade(f.color, shadeF), member: f.member });
  }

  // Fit everything (faces + extras) into the viewBox.
  const all: [number, number][] = [];
  visible.forEach((f) =>
    f.pts.forEach((p) => {
      const r = proj(p);
      all.push([r[0], r[1]]);
    }),
  );
  (opts.extraPoints ?? []).forEach((p) => {
    const r = proj(p);
    all.push([r[0], r[1]]);
  });
  if (!all.length) {
    const identity: Projector = () => ({ x: W / 2, y: H / 2, z: 0 });
    return { drawn: [], toScreen: identity };
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const loX = Math.min(...xs);
  const hiX = Math.max(...xs);
  const loY = Math.min(...ys);
  const hiY = Math.max(...ys);
  const scale =
    Math.min((W - 2 * pad) / Math.max(hiX - loX, 1e-6), (H - 2 * pad) / Math.max(hiY - loY, 1e-6)) *
    zoom;
  const ox = (W - (hiX - loX) * scale) / 2 - loX * scale;
  const oy = (H - (hiY - loY) * scale) / 2 + hiY * scale;
  const toScreen: Projector = (p) => {
    const r = proj(p);
    return { x: ox + r[0] * scale, y: oy - r[1] * scale, z: r[2] };
  };

  // Painter's order: far faces first.
  const drawn = visible
    .map((f) => ({
      ...f,
      screen: f.pts.map(toScreen),
      avgZ: f.pts.reduce((s, p) => s + proj(p)[2], 0) / f.pts.length,
    }))
    .sort((a, b) => a.avgZ - b.avgZ)
    .map(({ screen, color, member }) => ({ screen, color, member }));

  return { drawn, toScreen };
}
