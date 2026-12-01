import type { Guide } from "./guides";
import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";

export const TRUSS_GUIDE: Guide = {
  slug: "pin-jointed-trusses",
  title: "Pin-jointed trusses — joints & sections",
  domain: "structural",
  icon: "cube",
  status: "grounded",
  minutes: 0,
  summary:
    "Set up a planar truss, interpret its axial forces and check a selected member by section equilibrium.",
  standards: ["Hibbeler — Structural Analysis"],
  methodKey: "struct.truss",
  lessonRef: { courseId: "truss-analysis", lessonId: "model-and-stability" },
  blocks: [
    { kind: "heading", text: "Model the joints and supports" },
    {
      kind: "prose",
      text: "Enter each joint's coordinates, connect members by joint name, and apply loads at the joints. A pin has two reaction components; a roller has one along its specified normal. (Full 2-D counting — the beam chapter counts transverse restraints only, so the same pin counts 1 there.) Coordinates use x right and y up, so a downward load has negative Fy. All coordinates share one length unit and all loads share one force unit.",
    },
    {
      kind: "callout",
      tone: "warn",
      title: "Scope of the idealization",
      text: "Straight two-force members, frictionless pins, joint loads and small displacements are assumed. Self-weight is included only if entered as equivalent joint loads. Member capacity, buckling, connection design and deflection are separate checks.",
    },
    { kind: "heading", text: "Check determinacy and stability" },
    {
      kind: "math",
      latex: "m+r=2j",
      caption:
        "m members, r reaction components, j joints. This count is necessary, not sufficient, for stability.",
    },
    {
      kind: "prose",
      text: "The module accepts statically determinate trusses. Too few restraints leave a mechanism; redundant unknowns require stiffness and compatibility. Even with a balanced count, a singular equilibrium system is rejected as geometrically unstable.",
    },
    { kind: "heading", text: "Read the force solution" },
    {
      kind: "math",
      latex: "\\sum F_x=0,\\qquad \\sum F_y=0",
      caption:
        "Apply both equations at every joint, including loads and reactions.",
    },
    {
      kind: "prose",
      text: "Member forces are positive in tension and negative in compression. Follow the joint walkthrough, or the simultaneous equations where a sequential solution stalls. Read the zero-force labels as a statement about this load case, not as a reason to remove a bar.",
    },
    {
      kind: "worked",
      example: TRUSS_EXAMPLE,
      note: "Verified example computed by the same engine used for your analyses. Use Run this method to enter another geometry or load case.",
    },
    { kind: "heading", text: "Cross-check a member by sections" },
    {
      kind: "prose",
      text: "Cut the truss and consider one part as a rigid body. Include its applied loads and support reactions. Moments about the intersection of two cut members can isolate the third; resolving perpendicular to parallel cut members is another option.",
    },
    {
      kind: "math",
      latex: "\\sum M_O=0,\\qquad \\sum F_{\\perp}=0",
      caption:
        "Choose an equilibrium equation that eliminates the other cut forces.",
    },
    {
      kind: "callout",
      tone: "tip",
      title: "Read the section-check status",
      text: "The automated search considers horizontal and vertical cuts. If your selected member cannot be isolated, the result flags the missing check and keeps the joint solution. Automatic selection is used only when no target was requested.",
    },
    { kind: "heading", text: "References and review" },
    {
      kind: "prose",
      text: "Basis: Hibbeler — Structural Analysis, truss analysis. The open textbook Engineering Statics: Open and Interactive, §§6.3–6.5, also describes the assumptions, zero-force rules, method of joints and method of sections. Review the model, force and moment balance, and any flagged checks before using the results.",
    },
  ],
};
