import type { IsoFace, V3 } from "./iso-projection";

/**
 * cylinderY — a vertical cylinder (axis along model y) as IsoFaces:
 * side quads with radial outward normals, plus top (+y) and bottom
 * (−y) caps. Shared by the Group C 3D views that draw circular
 * sections upright (permeability specimen, piles). The ring has 12
 * sides, matching the bolt cylinders' convention.
 */
export function cylinderY(
  cx: number,
  y0: number,
  y1: number,
  r: number,
  cz: number,
  color: string,
  member = -1,
  sides = 12,
): IsoFace[] {
  if (!(r > 0) || !(y1 > y0)) return [];
  const ring = (y: number): V3[] =>
    Array.from({ length: sides }, (_, j) => {
      const a = (2 * Math.PI * j) / sides;
      return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as V3;
    });
  const bot = ring(y0);
  const top = ring(y1);
  const faces: IsoFace[] = [];
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    const a = (2 * Math.PI * j) / sides;
    faces.push({
      pts: [bot[j], bot[k], top[k], top[j]],
      normal: [Math.cos(a), 0, Math.sin(a)],
      color,
      member,
    });
  }
  faces.push({ pts: [...top].reverse(), normal: [0, 1, 0], color, member });
  faces.push({ pts: bot, normal: [0, -1, 0], color, member });
  return faces;
}

/**
 * frustumY — a vertical conical frustum (axis along model y, radius
 * rBottom at y0 → rTop at y1) as IsoFaces: the cylinderY construction
 * with a different radius per ring, side normals tilted by the wall
 * slope. Shared by the slump 3D view (the BS EN 12350-2 cone).
 */
export function frustumY(
  cx: number,
  y0: number,
  y1: number,
  rBottom: number,
  rTop: number,
  cz: number,
  color: string,
  member = -1,
  sides = 12,
): IsoFace[] {
  if (!(rBottom > 0) || !(rTop > 0) || !(y1 > y0)) return [];
  const ring = (y: number, r: number): V3[] =>
    Array.from({ length: sides }, (_, j) => {
      const a = (2 * Math.PI * j) / sides;
      return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as V3;
    });
  const bot = ring(y0, rBottom);
  const top = ring(y1, rTop);
  const slope = (rTop - rBottom) / (y1 - y0);
  const faces: IsoFace[] = [];
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    const a = (2 * Math.PI * j) / sides;
    const n = Math.hypot(Math.cos(a), slope, Math.sin(a)) || 1;
    faces.push({
      pts: [bot[j], bot[k], top[k], top[j]],
      normal: [Math.cos(a) / n, -slope / n, Math.sin(a) / n],
      color,
      member,
    });
  }
  faces.push({ pts: [...top].reverse(), normal: [0, 1, 0], color, member });
  faces.push({ pts: bot, normal: [0, -1, 0], color, member });
  return faces;
}
