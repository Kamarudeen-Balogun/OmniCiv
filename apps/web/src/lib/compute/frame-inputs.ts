import type {
  FrameJointInput,
  FrameJointLoadInput,
  FrameMemberInput,
  FrameMemberPointLoadInput,
  FrameMemberUDLInput,
} from "./run";

/** Editable input data only; forces and stability are resolved by Python. */
export type FrameInputs = {
  frameJoints: FrameJointInput[];
  frameMembers: FrameMemberInput[];
  frameJointLoads: FrameJointLoadInput[];
  frameMemberUDLs: FrameMemberUDLInput[];
  frameMemberPointLoads: FrameMemberPointLoadInput[];
  frameLengthUnit: string;
  frameForceUnit: string;
};

export const FRAME_PROFILE_FAMILIES = ["IPE", "HEA", "HEB", "HEM", "CHS", "RHS", "SHS"] as const;

export function defaultFrameInputs(): FrameInputs {
  return {
    frameLengthUnit: "m",
    frameForceUnit: "kN",
    frameJoints: [
      { name: "A", x: 0, y: 0, support: "fixed" },
      { name: "B", x: 0, y: 3, support: "free" },
      { name: "C", x: 6, y: 3, support: "free" },
      { name: "D", x: 6, y: 0, support: "fixed" },
    ],
    frameMembers: [
      { start: "A", end: "B", E: 200, A: 0.08, I: 0.001 },
      { start: "B", end: "C", E: 200, A: 0.08, I: 0.001 },
      { start: "C", end: "D", E: 200, A: 0.08, I: 0.001 },
    ],
    frameJointLoads: [],
    frameMemberUDLs: [{ member: ["B", "C"], w_start: -10, direction: "Fy" }],
    frameMemberPointLoads: [],
  };
}

export function frameInputError(b: FrameInputs): string | null {
  const joints = b.frameJoints;
  if (joints.length < 2 || b.frameMembers.length < 1)
    return "Enter at least two joints and one member.";
  const names = joints.map((j) => j.name.trim());
  if (
    names.some((n) => !n || n.length > 16) ||
    new Set(names).size !== names.length
  )
    return "Give each joint a unique name of 1–16 characters.";
  if (
    joints.some(
      (j) =>
        j.x == null ||
        j.y == null ||
        !Number.isFinite(j.x) ||
        !Number.isFinite(j.y) ||
        Math.abs(j.x) > 1e6 ||
        Math.abs(j.y) > 1e6,
    )
  )
    return "Enter finite joint coordinates between −1,000,000 and 1,000,000.";
  if (
    joints.some(
      (j) =>
        j.support === "roller" &&
        (!Number.isFinite(j.rollerNormalDeg ?? 90) ||
          (j.rollerNormalDeg ?? 90) < 0 ||
          (j.rollerNormalDeg ?? 90) > 360),
    )
  )
    return "Roller normal angles must be between 0° and 360°.";
  const members = new Set<string>();
  for (const m of b.frameMembers) {
    const a = names.indexOf(m.start.trim()),
      c = names.indexOf(m.end.trim());
    if (a < 0 || c < 0 || a === c)
      return "Each member must join two different existing joints.";
    const key = [a, c].sort((x, y) => x - y).join(":");
    if (members.has(key))
      return "Remove duplicate members (including reversed endpoints).";
    members.add(key);
    if (joints[a].x === joints[c].x && joints[a].y === joints[c].y)
      return "A member cannot have coincident endpoints.";
    const hasProfile = m.profileFamily != null || m.profileName != null;
    const hasExplicit = m.A != null || m.I != null;
    if (hasProfile && hasExplicit)
      return "Give each member either an explicit area and second moment or a steel profile, not both.";
    if (hasProfile) {
      if (
        m.profileFamily == null ||
        m.profileName == null ||
        !(FRAME_PROFILE_FAMILIES as readonly string[]).includes(m.profileFamily)
      )
        return "A steel profile needs a family (IPE, HEA, HEB, HEM, CHS, RHS, SHS) and a size.";
      if (m.E != null && (!Number.isFinite(m.E) || m.E <= 0))
        return "Young's modulus must be positive (200 GPa for steel).";
    } else if (m.A == null || m.I == null) {
      return "Each member needs an explicit area and second moment, or a steel profile.";
    } else if (
      !Number.isFinite(m.A) ||
      !Number.isFinite(m.I) ||
      m.A <= 0 ||
      m.I <= 0
    ) {
      return "Area and second moment must be positive numbers.";
    }
    if (m.E != null && (!Number.isFinite(m.E) || m.E <= 0))
      return "Young's modulus must be positive (200 GPa for steel, ~30 GPa for concrete).";
  }
  if (
    b.frameJointLoads.some(
      (l) =>
        !names.includes(l.joint.trim()) ||
        !Number.isFinite(l.fx ?? 0) ||
        !Number.isFinite(l.fy ?? 0) ||
        !Number.isFinite(l.mz ?? 0) ||
        Math.abs(l.fx ?? 0) > 1e7 ||
        Math.abs(l.fy ?? 0) > 1e7 ||
        Math.abs(l.mz ?? 0) > 1e8,
    )
  )
    return "Joint loads need an existing joint and finite values (forces within ±10,000,000, couples within ±100,000,000).";
  const memberPairs = new Set(
    b.frameMembers.map((m) => [m.start.trim(), m.end.trim()].sort().join(":")),
  );
  for (const u of b.frameMemberUDLs) {
    if (!memberPairs.has([u.member[0].trim(), u.member[1].trim()].sort().join(":")))
      return "Distributed loads must act on an existing member.";
    if (
      !Number.isFinite(u.w_start) ||
      u.w_start == null ||
      Math.abs(u.w_start) > 1e7 ||
      (u.w_end != null && (!Number.isFinite(u.w_end) || Math.abs(u.w_end) > 1e7))
    )
      return "Distributed load intensities must be finite and within ±10,000,000.";
  }
  for (const p of b.frameMemberPointLoads) {
    if (!memberPairs.has([p.member[0].trim(), p.member[1].trim()].sort().join(":")))
      return "Point loads must act on an existing member.";
    if (
      p.magnitude == null ||
      !Number.isFinite(p.magnitude) ||
      Math.abs(p.magnitude) > 1e7 ||
      p.position == null ||
      !Number.isFinite(p.position) ||
      p.position < 0
    )
      return "Point loads need a finite magnitude within ±10,000,000 and a position on the member (≥ 0).";
  }
  const r = joints.reduce(
    (sum, j) =>
      sum +
      (j.support === "pin" ? 2 : j.support === "roller" ? 1 : j.support === "fixed" ? 3 : 0),
    0,
  );
  if (r < 3)
    return "Add support restraints: at least three in-plane reaction components are needed (a pin gives 2, a roller 1, a fixed support 3).";
  const connected = new Set<string>();
  for (const m of b.frameMembers) {
    connected.add(m.start.trim());
    connected.add(m.end.trim());
  }
  if (names.some((n) => !connected.has(n)))
    return "Every joint must be attached to a member.";
  if (
    b.frameJointLoads.length === 0 &&
    b.frameMemberUDLs.length === 0 &&
    b.frameMemberPointLoads.length === 0
  )
    return "A frame analysis needs at least one load (joint, distributed or point).";
  return null;
}

export function frameReviewRows(b: FrameInputs): string[][] {
  const fu = b.frameForceUnit || "kN";
  const rows: string[][] = [
    [
      "Joints",
      b.frameJoints
        .map(
          (j) =>
            `${j.name} (${j.x ?? ""}, ${j.y ?? ""}) ${j.support ?? "free"}${j.support === "roller" ? `, normal ${j.rollerNormalDeg ?? 90}°` : ""}`,
        )
        .join("; "),
    ],
    [
      "Members",
      b.frameMembers
        .map(
          (m) =>
            `${m.start}–${m.end} (${
              m.profileFamily && m.profileName
                ? `${m.profileFamily} ${m.profileName}`
                : `E ${m.E ?? "?"} GPa, A ${m.A ?? "?"} m², I ${m.I ?? "?"} m⁴`
            })`,
        )
        .join("; "),
    ],
  ];
  if (b.frameJointLoads.length) {
    rows.push([
      "Joint loads",
      b.frameJointLoads
        .map(
          (l) =>
            `${l.joint}: Fx ${l.fx ?? 0}, Fy ${l.fy ?? 0}${l.mz ? `, Mz ${l.mz}` : ""} ${fu}`,
        )
        .join("; "),
    ]);
  }
  if (b.frameMemberUDLs.length) {
    rows.push([
      "Distributed loads",
      b.frameMemberUDLs
        .map(
          (u) =>
            `${u.member[0]}–${u.member[1]}: ${u.w_start ?? ""}${u.w_end != null && u.w_end !== u.w_start ? `→${u.w_end}` : ""} ${fu}/m ${u.direction ?? "Fy"}`,
        )
        .join("; "),
    ]);
  }
  if (b.frameMemberPointLoads.length) {
    rows.push([
      "Point loads",
      b.frameMemberPointLoads
        .map(
          (p) => `${p.member[0]}–${p.member[1]}: ${p.magnitude ?? ""} ${fu} at ${p.position ?? ""} m (${p.direction ?? "Fy"})`,
        )
        .join("; "),
    ]);
  }
  rows.push(["Coordinate unit", b.frameLengthUnit]);
  return rows;
}
