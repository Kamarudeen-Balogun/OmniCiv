import type { TrussJointInput, TrussMemberInput, TrussLoadInput } from "./run";

/** Editable input data only; forces and stability are resolved by Python. */
export type TrussInputs = {
  trussMethod: "joints" | "sections" | "both";
  trussJoints: TrussJointInput[];
  trussMembers: TrussMemberInput[];
  trussLoads: TrussLoadInput[];
  trussSectionMember: [string, string] | null;
  trussLengthUnit: string;
  trussForceUnit: string;
};

export function defaultTrussInputs(): TrussInputs {
  return {
    trussMethod: "both",
    trussLengthUnit: "m",
    trussForceUnit: "kN",
    trussSectionMember: ["D", "E"],
    trussJoints: [
      { name: "A", x: 0, y: 0, support: "pin" },
      { name: "B", x: 4, y: 0, support: "free" },
      { name: "C", x: 8, y: 0, support: "roller", rollerNormalDeg: 90 },
      { name: "D", x: 0, y: 3, support: "free" },
      { name: "E", x: 4, y: 3, support: "free" },
    ],
    trussMembers: [
      ["A", "B"],
      ["B", "C"],
      ["A", "D"],
      ["D", "E"],
      ["B", "E"],
      ["D", "B"],
      ["E", "C"],
    ].map(([start, end]) => ({ start, end })),
    trussLoads: [{ joint: "E", fx: 0, fy: -9 }],
  };
}

export function trussInputError(b: TrussInputs): string | null {
  const joints = b.trussJoints;
  if (joints.length < 3 || b.trussMembers.length < 3)
    return "Enter at least three joints and three members.";
  const names = joints.map((j) => j.name.trim());
  if (
    names.some((n) => !n || n.length > 16) ||
    new Set(names).size !== names.length
  )
    return "Give each joint a unique name of 1–16 characters.";
  if (
    joints.some(
      (j) =>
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
  for (const m of b.trussMembers) {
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
  }
  if (
    b.trussLoads.some(
      (l) =>
        !names.includes(l.joint.trim()) ||
        !Number.isFinite(l.fx ?? 0) ||
        !Number.isFinite(l.fy ?? 0) ||
        Math.abs(l.fx ?? 0) > 1e7 ||
        Math.abs(l.fy ?? 0) > 1e7,
    )
  )
    return "Loads need an existing joint and finite components between −10,000,000 and 10,000,000.";
  const r = joints.reduce(
    (sum, j) =>
      sum + (j.support === "pin" ? 2 : j.support === "roller" ? 1 : 0),
    0,
  );
  if (r < 3)
    return "Add support restraints: at least three reaction components are needed.";
  if (b.trussMembers.length + r !== 2 * joints.length)
    return "For this statics method, members + reaction components must equal twice the number of joints. Adjust members or supports.";
  if (
    b.trussMethod !== "joints" &&
    b.trussSectionMember &&
    !b.trussMembers.some(
      (m) =>
        (m.start === b.trussSectionMember![0] &&
          m.end === b.trussSectionMember![1]) ||
        (m.end === b.trussSectionMember![0] &&
          m.start === b.trussSectionMember![1]),
    )
  )
    return "Select an existing member for the section check, or choose Automatic.";
  return null;
}

export function trussReviewRows(b: TrussInputs): string[][] {
  return [
    [
      "Analysis",
      b.trussMethod === "joints"
        ? "Method of joints"
        : "Joint equilibrium + section check",
    ],
    [
      "Joints",
      b.trussJoints
        .map(
          (j) =>
            `${j.name} (${j.x}, ${j.y}) ${j.support ?? "free"}${j.support === "roller" ? `, normal ${j.rollerNormalDeg ?? 90}°` : ""}`,
        )
        .join("; "),
    ],
    ["Members", b.trussMembers.map((m) => `${m.start}–${m.end}`).join(", ")],
    [
      "Joint loads",
      b.trussLoads
        .map(
          (l) =>
            `${l.joint}: Fx ${l.fx ?? 0}, Fy ${l.fy ?? 0} ${b.trussForceUnit}`,
        )
        .join("; ") || "No applied loads",
    ],
    ["Coordinate unit", b.trussLengthUnit],
    ...(b.trussMethod !== "joints"
      ? [["Section member", b.trussSectionMember?.join("–") ?? "Automatic"]]
      : []),
  ];
}
