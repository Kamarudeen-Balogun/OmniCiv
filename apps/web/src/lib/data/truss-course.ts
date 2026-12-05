import type { Course } from "./learn";
import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";

export const TRUSS_COURSE: Course = {
  id: "truss-analysis",
  title: "Pin-jointed trusses — joints & sections",
  level: "Intermediate",
  domain: "Structural",
  curriculumLevel: 200,
  prerequisites: ["beam-statics"],
  icon: "cube",
  summary:
    "Model a planar truss, follow its joint-equilibrium solution and check a member with a section cut. Use the verified example to distinguish tension, compression and zero-force members.",
  outcomes: [
    "State the pin-jointed truss assumptions",
    "Distinguish counting unknowns from checking stability",
    "Read member forces using a consistent sign convention",
    "Choose joint equilibrium or a section cut and check the result",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "model-and-stability",
      title: "The truss model and its stability",
      minutes: 7,
      summary:
        "Joints, two-force members, supports and the limits of a statics-only solution.",
      objectives: [
        "Identify the forces a pin or roller can carry",
        "Explain why the determinacy count does not prove stability",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A planar pin-jointed truss models straight members connected by frictionless pins. Loads act only at the joints. Each member is a **two-force member**: its end forces are equal, opposite and along its axis. Real connections, self-weight and out-of-plane bracing need additional consideration.",
        },
        {
          kind: "params",
          title: "Input model",
          parameters: [
            { symbol: "j", name: "Number of joints", role: "given" },
            { symbol: "m", name: "Number of members", role: "given" },
            {
              symbol: "r",
              name: "Number of reaction components",
              role: "given",
            },
          ],
        },
        {
          kind: "prose",
          text: "A pin supplies two reaction components; a roller supplies one along its surface normal. Every joint supplies two force-equilibrium equations. The count below is necessary for a determinate solution, but a collinear layout or unsuitable supports can still make the system unstable.",
        },
        {
          kind: "math",
          latex: "m+r=2j",
          caption:
            "Match unknown forces to equations, then check geometric stability.",
        },
        {
          kind: "figure",
          title: "Example truss, with solved forces",
          plot: TRUSS_EXAMPLE.plot!,
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Forces are not a capacity check",
          text: "This module does not calculate deflections, member buckling resistance or connection capacity. Indeterminate trusses need deformation compatibility and member stiffness, beyond this statics method.",
        },
      ],
    },
    {
      id: "method-of-joints",
      title: "Resolve the joints",
      minutes: 10,
      summary:
        "Follow equilibrium from the support reactions to each member force.",
      objectives: [
        "Use the tension-positive convention",
        "Follow a sequential or simultaneous joint solution",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Draw the whole-truss free body and include applied loads and reactions. At a joint, assume unknown member forces pull away from the joint. A positive result confirms **tension**; a negative result means **compression**. Transfer that same physical sense to the other end of the member.",
        },
        {
          kind: "math",
          latex: "\\sum F_x=0,\\qquad \\sum F_y=0",
          caption:
            "Resolve all member, applied and reaction forces at each joint.",
        },
        {
          kind: "prose",
          text: "Start at a joint with no more than two independent unknown member forces. Carry its solved forces to neighboring joints. When no such order exists, the full set of joint equations can be solved simultaneously; the worked trace identifies that case.",
        },
        {
          kind: "worked",
          example: TRUSS_EXAMPLE,
          note: "Verified example from the Python truss module. Follow the joint steps and compare the signs with the diagram. To use different geometry or loads, run Pin-jointed truss from the Methods catalog.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Zero-force members depend on the load case",
          text: "At an unloaded joint with only two non-collinear members, both member forces are zero. At an unloaded joint with three members, two collinear, the third is zero. Include support reactions when applying these rules. A member can also be zero because of the wider load balance; its result does not by itself prove an inspection rule applies.",
        },
      ],
    },
    {
      id: "method-of-sections",
      title: "Check a member with a section cut",
      minutes: 8,
      summary:
        "Expose selected internal forces and use equilibrium of a portion of the truss.",
      objectives: [
        "Choose a moment center to eliminate other cut forces",
        "Recognize when the automated section check is unavailable",
      ],
      blocks: [
        {
          kind: "prose",
          text: "An imaginary cut exposes the axial forces in the crossed members. Draw either portion as a free body, including its applied loads and reactions. Choose a cut that exposes enough information to solve the desired member using the available equilibrium equations.",
        },
        {
          kind: "math",
          latex: "\\sum F_x=0,\\quad \\sum F_y=0,\\quad \\sum M_O=0",
          caption:
            "A planar section has three rigid-body equilibrium equations.",
        },
        {
          kind: "prose",
          text: "For a three-member cut, taking moments about the intersection of two cut members eliminates their forces. If those members are parallel, resolving perpendicular to them may isolate the target instead. Compare the result with the force from the joint solution.",
        },
        {
          kind: "figure",
          title: "The worked example's section cut",
          plot: TRUSS_EXAMPLE.plot!,
        },
        {
          kind: "callout",
          tone: "note",
          title: "Automated cut search",
          text: "OmniCiv searches horizontal and vertical cuts. Select a member or let it choose automatically. If it cannot isolate your selected member, it reports that the section check was not performed; it does not substitute a different target. A manual oblique or bent cut may still be possible.",
        },
        {
          kind: "prose",
          text: "References: Hibbeler — Structural Analysis, truss analysis; Engineering Statics: Open and Interactive, §§6.3–6.5. Read the assumptions and equilibrium checks together with the member forces.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "truss-loads",
      topic: "model-and-stability",
      core: true,
      prompt: "In the ideal pin-jointed model, applied loads act:",
      choices: [
        "Only at joints",
        "Anywhere along a member",
        "Only at supports",
        "Only vertically",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Joint loads preserve the two-force-member assumption; loads along a member introduce bending.",
    },
    {
      id: "truss-lump-udl",
      topic: "model-and-stability",
      prompt:
        "A truss top chord has joints A–B–C–D at 2 m panel spacing, carrying a uniform load w = 10 kN/m along the whole chord. What load is lumped to interior joint B?",
      choices: ["20 kN", "10 kN", "40 kN", "60 kN"],
      answer: 0,
      points: 20,
      explanation:
        "Each interior joint takes the load over its full tributary panel: P = w×L_trib = 10×2 = 20 kN. The end joints take half a panel each (10 kN); the four joint loads sum to w×6 = 60 kN, the whole UDL.",
    },
    {
      id: "truss-roller",
      topic: "model-and-stability",
      prompt: "An ideal roller supplies:",
      choices: [
        "Two forces and a moment",
        "One force along its surface normal",
        "One moment",
        "Two independent force components",
      ],
      answer: 1,
      points: 20,
      explanation:
        "A roller has one reaction unknown. Its direction follows the surface normal.",
    },
    {
      id: "truss-count",
      topic: "model-and-stability",
      core: true,
      prompt: "Does m + r = 2j guarantee a stable truss?",
      choices: [
        "Yes, always",
        "Only when loads are vertical",
        "No; geometry and support arrangement must also be checked",
        "Only when every member has the same length",
      ],
      answer: 2,
      points: 20,
      explanation:
        "The count is necessary, but the equilibrium equations can still be dependent for an unstable geometry.",
    },
    {
      id: "truss-sign",
      topic: "method-of-joints",
      core: true,
      prompt:
        "With all unknown forces assumed tensile, a negative member force means:",
      choices: [
        "A failed calculation",
        "Compression",
        "Zero force",
        "A missing support",
      ],
      answer: 1,
      points: 20,
      explanation:
        "The negative sign reverses the assumed tensile direction, so the member is in compression.",
    },
    {
      id: "truss-joint",
      topic: "method-of-joints",
      prompt:
        "How many independent force-equilibrium equations are available at a planar joint?",
      choices: ["One", "Two", "Three", "Six"],
      answer: 1,
      points: 20,
      explanation:
        "The joint gives horizontal and vertical force equilibrium. All forces are concurrent, so moments add no independent equation.",
    },
    {
      id: "truss-zero",
      topic: "method-of-joints",
      prompt: "A member carrying zero force in one load case:",
      choices: [
        "Can always be removed",
        "Has no possible structural purpose",
        "May carry force in another load case",
        "Must be in compression",
      ],
      answer: 2,
      points: 20,
      explanation:
        "A zero force is specific to the current loading. It is not permission to remove the member.",
    },
    {
      id: "truss-section",
      topic: "method-of-sections",
      core: true,
      prompt: "Why take moments at the intersection of two cut-member lines?",
      choices: [
        "Their forces become zero",
        "Their moments about that point are zero",
        "It increases the applied load",
        "It proves the members cannot buckle",
      ],
      answer: 1,
      points: 20,
      explanation:
        "A force whose line passes through the moment center has no moment about that center.",
    },
    {
      id: "truss-cut",
      topic: "method-of-sections",
      prompt: "An unavailable automated section check means:",
      choices: [
        "The target has zero force",
        "A different member was checked instead",
        "The supported cut search could not isolate the target",
        "All joint forces are indeterminate",
      ],
      answer: 2,
      points: 20,
      explanation:
        "The automated search is limited to horizontal and vertical cuts. The joint solution can still be available.",
    },
    {
      id: "truss-capacity",
      topic: "model-and-stability",
      prompt: "A successful force analysis establishes:",
      choices: [
        "The member forces for the modeled load case",
        "The buckling capacity of every bar",
        "The connection strength",
        "The deflected shape",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Member strength, buckling, connections and displacements require additional inputs and checks.",
    },
    {
      id: "truss-react-num",
      topic: "method-of-joints",
      core: true,
      prompt:
        "A simple triangular truss spans 6 m, pin at the left, roller at the right, with a 30 kN vertical load at the apex. What are the support reactions?",
      choices: ["15 kN each", "30 kN each", "10 kN and 20 kN", "0 kN"],
      answer: 0,
      points: 20,
      explanation:
        "Symmetric load on a symmetric truss: each reaction takes half, 30/2 = 15 kN upward.",
    },
    {
      id: "truss-top-num",
      topic: "method-of-joints",
      core: true,
      prompt:
        "In the same truss (apex 3 m above the supports, so the top chords sit at 45°), what is the force in the top chord at the support joint?",
      choices: [
        "21.2 kN compression",
        "15 kN tension",
        "30 kN compression",
        "21.2 kN tension",
      ],
      answer: 0,
      points: 20,
      explanation:
        "At the support joint, ΣFy = 0: 15 + F·sin45° = 0, so F = −15/0.707 = −21.2 kN — the minus sign means compression.",
    },
    {
      id: "truss-bottom-num",
      topic: "method-of-joints",
      prompt:
        "In the same truss, what is the force in the bottom chord at the support joint?",
      choices: [
        "15 kN tension",
        "21.2 kN tension",
        "15 kN compression",
        "30 kN tension",
      ],
      answer: 0,
      points: 20,
      explanation:
        "At the support joint, ΣFx = 0: T + (−21.2)·cos45° = 0, so T = 15 kN tension — the bottom chord ties the two feet together.",
    },
    {
      id: "truss-apex-check",
      topic: "method-of-joints",
      prompt:
        "At the apex joint of that truss, the two top chords each push down with a vertical component of 15 kN. What balances them?",
      choices: [
        "The 30 kN applied load",
        "The bottom chord",
        "The support reactions",
        "Nothing — the joint is unstable",
      ],
      answer: 0,
      points: 20,
      explanation:
        "ΣFy at the apex: 15 + 15 − 30 = 0. The applied load balances the two chord components — the joint check closes, which is how you know the joint solution is right.",
    },
    {
      id: "truss-mr-num",
      topic: "model-and-stability",
      core: true,
      prompt:
        "A truss has j = 6 joints, m = 9 members and r = 3 support reactions. Is it statically determinate by count?",
      choices: [
        "Yes — m + r = 12 = 2j",
        "No — m + r = 12 ≠ 2j",
        "No — m is too small",
        "Yes — but only if the loads are vertical",
      ],
      answer: 0,
      points: 20,
      explanation:
        "m + r = 9 + 3 = 12 and 2j = 12 — the counts match, so it is determinate by count (geometry must still be checked).",
    },
    {
      id: "truss-mr-num2",
      topic: "model-and-stability",
      prompt:
        "A truss has j = 5 joints, m = 7 members and r = 3 support reactions. What does the count say?",
      choices: [
        "m + r = 10 = 2j — determinate by count",
        "m + r = 10 < 2j — a mechanism",
        "m + r = 10 > 2j — indeterminate",
        "m = 7 = 2j — a mechanism",
      ],
      answer: 0,
      points: 20,
      explanation:
        "m + r = 7 + 3 = 10 and 2j = 10 — the counts match. Five joints need ten equilibrium equations, and there are ten unknowns.",
    },
    {
      id: "truss-zero-joint",
      topic: "method-of-joints",
      prompt:
        "At an unloaded joint, three members meet: two are collinear and the third is not. What can you say about the third member?",
      choices: [
        "It carries zero force",
        "All three carry equal force",
        "The collinear members carry zero force",
        "The joint cannot be in equilibrium",
      ],
      answer: 0,
      points: 20,
      explanation:
        "ΣF perpendicular to the collinear pair has only the third member in it, so its force must be zero — the classic zero-force member. (It may still carry force under a different load case.)",
    },
    {
      id: "truss-section-moment",
      topic: "method-of-sections",
      prompt:
        "A section cuts the top chord, a diagonal and the bottom chord. Taking moments about the point where the top chord and diagonal lines cross eliminates:",
      choices: [
        "Both of those members' forces from the equation",
        "The applied loads",
        "The support reactions",
        "The bottom chord force",
      ],
      answer: 0,
      points: 20,
      explanation:
        "A force has no moment about a point on its own line of action, so both cut members drop out — leaving one equation in the bottom chord force alone.",
    },
  ],
};
