import type { IsoFace, V3 } from "./iso-projection";

/**
 * cylinderX / frustumX — a horizontal cylinder (axis along model x) and a
 * conical frustum (axis along model x, radius r0 → r1) as IsoFaces, the
 * mirror of `cylinderY` for pipes that run horizontally (the Venturi
 * meter). Rings have 12 sides, matching the cylinderY convention.
 */

function norm3(v: V3): V3 {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function ringAt(x: number, r: number, cy: number, cz: number, sides: number): V3[] {
  return Array.from({ length: sides }, (_, j) => {
    const a = (2 * Math.PI * j) / sides;
    return [x, cy + r * Math.cos(a), cz + r * Math.sin(a)] as V3;
  });
}

export function cylinderX(
  x0: number,
  x1: number,
  r: number,
  cy: number,
  cz: number,
  color: string,
  member = -1,
  sides = 12,
): IsoFace[] {
  return frustumX(x0, x1, r, r, cy, cz, color, member, sides);
}

export function frustumX(
  x0: number,
  x1: number,
  r0: number,
  r1: number,
  cy: number,
  cz: number,
  color: string,
  member = -1,
  sides = 12,
): IsoFace[] {
  if (!(r0 > 0) || !(r1 > 0) || !(x1 > x0)) return [];
  const a0 = ringAt(x0, r0, cy, cz, sides);
  const a1 = ringAt(x1, r1, cy, cz, sides);
  const faces: IsoFace[] = [];
  // Slope of the wall: dr/dx. The outward normal at angle a is
  // (−slope, cos a, sin a), normalised (a cylinder's is (0, cos a, sin a)).
  const m = (r1 - r0) / (x1 - x0);
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    const a = (2 * Math.PI * j) / sides;
    faces.push({
      pts: [a0[j], a0[k], a1[k], a1[j]],
      normal: norm3([-m, Math.cos(a), Math.sin(a)]),
      color,
      member,
    });
  }
  faces.push({ pts: [...a1].reverse(), normal: [1, 0, 0], color, member });
  faces.push({ pts: a0, normal: [-1, 0, 0], color, member });
  return faces;
}
