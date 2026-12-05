import type { Course } from "./learn";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { RC_BEAM_FLEXURE_EXAMPLE } from "@/lib/compute/rc-beam-flexure-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";

/** Integrated design project (500 level, capstone — no track).
 *
 *  A full building designed end to end — structure, foundations and
 *  drainage — the capstone that pulls every level together. No new
 *  worked examples are written here: the project reuses the engine
 *  examples the earlier courses already taught — the portal frame, the
 *  RC beam, the RC column, the bearing capacity and the Manning drain —
 *  on one building, so the student sees how the pieces connect. The
 *  building: a two-storey frame, 6 m bays, on the worked soil, draining
 *  to the worked channel. No track exam bank — capstone courses are
 *  assessed by the project itself.
 */
export const DESIGN_PROJECT_COURSE: Course = {
  id: "design-project",
  title: "Integrated design project",
  level: "Advanced",
  domain: "Design",
  curriculumLevel: 500,
  prerequisites: [
    "reinforced-concrete-beam",
    "rc-column",
    "bearing-capacity",
    "horizontal-vertical-alignment",
  ],
  icon: "award",
  summary:
    "A full building designed end to end — structure, foundations and drainage — the capstone that pulls every level together.",
  outcomes: [
    "Read a brief and turn it into loads, a load path and a design sequence",
    "Analyse the frame and size its beams and columns",
    "Size the foundations on the bearing capacity and drain the site",
    "Present the design as drawings, a bill of quantities and a report",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "brief-site",
      title: "The brief — one building, five disciplines",
      minutes: 8,
      summary:
        "The project: a two-storey frame building, 6 m bays, on the worked soil. The brief, the site, and the order the design is done in.",
      objectives: [
        "Read the brief and list what must be designed",
        "State the design sequence and why it runs in that order",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The brief is a two-storey frame building: 6 m bays, a 10 kN/m load on the beams, founded on the worked soil (the bearing-capacity ground), draining to the worked channel. It is deliberately the same numbers the earlier courses already used — the portal frame from indeterminate structures, the 300 × 450 mm beam, the column, the footing on q_ult = 666.35 kPa, the channel carrying 30.723 m³/s. Nothing new is invented; the project is the connection between what you already know.",
        },
        {
          kind: "prose",
          text: "The design runs in one order, and it cannot run in another. **Loads first** — dead, live, wind — because everything downstream needs them. **Analysis second** — the frame, because the member forces decide the sections. **Member design third** — beams, then columns, because the column loads come from the beams. **Foundations fourth** — because the footing size comes from the column load and the bearing capacity. **Drainage last** — because the site levels come from the building. Skip a step and the next one has no inputs; do them out of order and you design twice.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The capstone is a project, not a test",
          text: "There is no track exam for this course. The assessment is the design itself: the calculations, the drawings, the bill of quantities and the report — the same deliverables a real project produces, judged the way a real reviewer judges them.",
        },
      ],
    },
    {
      id: "frame-analysis",
      title: "Frame analysis — the skeleton's forces",
      minutes: 10,
      summary:
        "The portal frame, fixed at both bases, under its 10 kN/m beam load: three times indeterminate, and the direct stiffness method finds every reaction and member force.",
      objectives: [
        "State the frame's indeterminacy and what makes it indeterminate",
        "Read the reactions and the maximum moment from the analysis",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The building's skeleton is the portal frame: columns A–B and C–D, beam B–C, fixed at both bases, 10 kN/m downward on the 6 m beam. It is indeterminate to the third degree (3m + r − 3j = 9 + 6 − 12 = 3), so equilibrium alone cannot solve it — the direct stiffness method does, member by member. The reactions are R_Ay = 30.0 kN (half the total load, by symmetry), R_Ax = 11.921 kN, M_A = −11.821 kN·m, and the maximum moment in the beam is −23.94 kN·m at the ends, with a maximum deflection of −0.311 mm. The frame is stiff: the deflection is a fraction of a millimetre.",
        },
        {
          kind: "math",
          latex: "3m + r - 3j = 3, \\qquad R_{Ay} = 30.0\\ \\text{kN}, \\qquad M_{max} = -23.94\\ \\text{kN·m}",
          caption: "Indeterminacy, the vertical reaction, and the maximum moment.",
        },
        {
          kind: "prose",
          text: "The signs matter: the negative moments at the beam ends are hogging — tension at the top — so the beam's top steel is heaviest at the supports, not at midspan. The analysis gives the forces; the next lesson turns them into steel.",
        },
        {
          kind: "worked",
          example: FRAME_EXAMPLE,
          note: "Engine example — the same portal frame from the indeterminate-structures course.",
        },
        {
          kind: "checkpoint",
          key: "design-indeterminacy",
          type: "fill-value",
          exampleRef: "design-frame",
          stepIndex: 0,
          prompt: "How many times indeterminate is the portal frame?",
        },
        {
          kind: "checkpoint",
          key: "design-indeterminacy-formula",
          type: "pick-formula",
          exampleRef: "design-frame",
          stepIndex: 0,
          prompt: "Which formula gives the degree of indeterminacy?",
        },
      ],
    },
    {
      id: "beam-column-design",
      title: "Beams and columns — from forces to steel",
      minutes: 12,
      summary:
        "The beam's moment becomes steel; the column's load and moment become an interaction point. The two members, designed from the frame's forces.",
      objectives: [
        "Size the beam's tension steel from its design moment",
        "Read the column's capacity from its interaction diagram",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The beam takes the frame's moment and turns it into steel. The worked beam is 300 mm wide, 450 mm effective depth, C30 concrete, 500 MPa steel: the neutral axis sits at x = 156.65 mm (x/d = 0.3481, under the 0.45 ductility limit), the lever arm is z = 387.34 mm, and the section resists M_Rd = 247.561 kN·m with 1,470 mm² of tension steel (ρ = 1.089%). The ductility check is the point: a section that is strong but brittle is not a design.",
        },
        {
          kind: "math",
          latex: "M_{Rd} = 0.87 f_{yk} A_s z, \\qquad \\frac{x}{d} \\leq 0.45",
          caption: "Moment of resistance, and the ductility limit.",
        },
        {
          kind: "prose",
          text: "The column takes both load and moment, so one number cannot describe it — the **interaction diagram** does. The worked column's squash load is N₀ = 3,778.3 kN (pure axial), its pure-bending capacity is M₀ = 261.7 kN·m, and at the demand N_Ed = 1,107.57 kN it resists M_Rd = 408.04 kN·m — the balanced point, where the extreme steel yields just as the concrete crushes. The column's load comes from the beams it carries: the load path runs slab → beam → column → foundation, and every member's design starts from the one above it.",
        },
        {
          kind: "worked",
          example: RC_BEAM_FLEXURE_EXAMPLE,
          note: "Engine example — the same beam from the reinforced-concrete-beam course.",
        },
        {
          kind: "worked",
          example: RC_COLUMN_EXAMPLE,
          note: "Engine example — the same column from the rc-column course.",
        },
        {
          kind: "checkpoint",
          key: "design-beam-mrd",
          type: "fill-value",
          exampleRef: "design-beam",
          stepIndex: 6,
          prompt: "What is the beam's design moment of resistance, in kN·m?",
        },
        {
          kind: "checkpoint",
          key: "design-column-formula",
          type: "pick-formula",
          exampleRef: "design-column",
          stepIndex: 5,
          prompt: "Which formula gives the column's moment capacity at the axial demand?",
        },
      ],
    },
    {
      id: "foundations-drainage",
      title: "Foundations and drainage — the ground and the water",
      minutes: 10,
      summary:
        "The column's load meets the ground: the footing on q_allow = 222.12 kPa. And the site's water meets the channel: 30.723 m³/s by Manning.",
      objectives: [
        "Size a footing from the column load and the allowable bearing pressure",
        "Check the site drain's capacity by Manning's equation",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The column delivers 1,107.57 kN to the ground, and the ground answers with its allowable bearing pressure: q_allow = 222.12 kPa, from q_ult = 666.35 kPa with a factor of safety of 3. The footing's area is the load divided by the pressure — 1,107.57 ÷ 222.12 ≈ 4.99 m², a 2.24 m square pad — and the same bearing capacity that sized the footing in the foundations course sizes it here, with the column's real load instead of a round number. Settlement, not bearing, usually governs in the end: the footing must not only not fail, it must not settle more than the frame can tolerate.",
        },
        {
          kind: "math",
          latex: "A = \\frac{N_{Ed}}{q_{allow}}, \\qquad Q = \\frac{1}{n} A R^{2/3} S^{1/2}",
          caption: "Footing area, and Manning's discharge.",
        },
        {
          kind: "prose",
          text: "The site's water goes to the worked channel: hydraulic radius R = 1.338 m, velocity V = 1.536 m/s, discharge Q = 30.723 m³/s, Froude number 0.41 — subcritical, tranquil flow. The drain is checked the same way the channel was: if the site's runoff exceeds the channel's capacity, the levels change or the channel grows. The building and its drainage are one design, not two — the finished floor level is set by the drain, and the drain is set by the site.",
        },
        {
          kind: "worked",
          example: BEARING_CAPACITY_EXAMPLE,
          note: "Engine example — the same footing from the bearing-capacity course.",
        },
        {
          kind: "worked",
          example: MANNING_EXAMPLE,
          note: "Engine example — the same channel from the open-channel course.",
        },
        {
          kind: "checkpoint",
          key: "design-qallow",
          type: "fill-value",
          exampleRef: "design-bearing",
          stepIndex: 6,
          prompt: "What is the allowable bearing capacity, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "design-manning-formula",
          type: "pick-formula",
          exampleRef: "design-drain",
          stepIndex: 4,
          prompt: "Which formula gives the channel's discharge?",
        },
      ],
    },
    {
      id: "drawings-report",
      title: "Drawings, quantities and the report",
      minutes: 8,
      summary:
        "A design is not finished when the numbers work. It is finished when someone else can build it: drawings, a bill of quantities, and a report that shows the reasoning.",
      objectives: [
        "List the drawings a design package contains",
        "Explain what the bill of quantities and the design report each do",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The calculations are the design; the **drawings** are how it is built. The package is a general arrangement (plan, sections, elevations), the structural drawings (beam and column schedules, reinforcement details, foundation layout), and the drainage layout with levels. Every drawing carries the same numbers the calculations produced — the beam's 1,470 mm² of steel, the column's section, the 2.24 m footing — and a drawing that contradicts its calculation is worse than no drawing at all.",
        },
        {
          kind: "prose",
          text: "The **bill of quantities** turns the drawings into money: concrete by the cubic metre, steel by the tonne, excavation by the cubic metre, each measured from the drawings by standard rules. The **design report** turns the calculations into an argument: the brief, the assumptions, the load path, the governing checks, the things that were checked and passed, and the things that govern the design. A reviewer reads the report first — if the reasoning is not there, the numbers do not matter.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The governing check is the story",
          text: "Every design has one check that governs it — the beam's ductility, the column's balanced point, the footing's settlement, the drain's capacity. The report names it, because the next engineer to touch the building needs to know what not to change.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "dp-order",
      topic: "brief-site",
      core: true,
      prompt: "The design runs in one order. Which is it?",
      choices: [
        "Foundations, beams, columns, frame, drainage",
        "Loads, analysis, member design, foundations, drainage",
        "Drainage, foundations, members, analysis, loads",
        "Drawings, quantities, calculations, report",
      ],
      answer: 1,
      points: 20,
      explanation: "Loads first, then analysis, then members, then foundations, then drainage — each step needs the one before it.",
    },
    {
      id: "dp-indeterminacy",
      topic: "frame-analysis",
      core: true,
      prompt: "The portal frame is indeterminate to the third degree. What does that mean?",
      choices: [
        "It has three members",
        "Equilibrium alone cannot solve it — the stiffness method is needed",
        "It has three supports",
        "It will fail three times",
      ],
      answer: 1,
      points: 20,
      explanation: "3m + r − 3j = 3 — three more unknowns than equilibrium equations, so the direct stiffness method solves it.",
    },
    {
      id: "dp-hogging",
      topic: "frame-analysis",
      prompt: "The beam's maximum moment is −23.94 kN·m at the ends. The negative sign means:",
      choices: [
        "The beam is in compression",
        "Hogging — tension at the top, so the top steel is heaviest at the supports",
        "The moment is zero",
        "The beam is failing",
      ],
      answer: 1,
      points: 20,
      explanation: "End moments hog: the top is in tension at the supports, the bottom at midspan. The steel follows the tension.",
    },
    {
      id: "dp-beam-mrd",
      topic: "beam-column-design",
      core: true,
      prompt: "The worked beam resists M_Rd = 247.561 kN·m with x/d = 0.3481. The ductility check passes because:",
      choices: [
        "x/d is under 0.45 — the steel yields before the concrete crushes",
        "The moment is large",
        "The steel area is 1,470 mm²",
        "The concrete is C30",
      ],
      answer: 0,
      points: 20,
      explanation: "x/d = 0.3481 ≤ 0.45 — a strong but brittle section is not a design.",
    },
    {
      id: "dp-column-balanced",
      topic: "beam-column-design",
      prompt: "The column's balanced point (N = 1,107.6 kN, M = 408.0 kN·m) is where:",
      choices: [
        "The column carries no load",
        "The extreme steel yields just as the concrete crushes",
        "The column is square",
        "The moment is zero",
      ],
      answer: 1,
      points: 20,
      explanation: "Balanced is the boundary between steel-controlled and concrete-controlled failure — and the demand sits on it.",
    },
    {
      id: "dp-load-path",
      topic: "beam-column-design",
      prompt: "The load path runs:",
      choices: [
        "Foundation → column → beam → slab",
        "Slab → beam → column → foundation",
        "Beam → slab → foundation → column",
        "Column → foundation → beam → slab",
      ],
      answer: 1,
      points: 20,
      explanation: "Slab to beam to column to foundation — every member's design starts from the one above it.",
    },
    {
      id: "dp-tributary-load",
      topic: "beam-column-design",
      prompt:
        "An internal column carries one floor with a tributary area of 24 m², g_k = 6.0 kN/m² and q_k = 3.0 kN/m² (BS 8110). What is its design axial load N_Ed?",
      choices: ["316.8 kN", "216.0 kN", "144.0 kN", "432.0 kN"],
      answer: 0,
      points: 20,
      explanation:
        "Per storey G_k = 6.0×24 = 144 kN and Q_k = 3.0×24 = 72 kN; BS 8110 gives N_Ed = 1.4×144 + 1.6×72 = 201.6 + 115.2 = 316.8 kN. 216 kN is the unfactored total (144 + 72).",
    },
    {
      id: "dp-chain-snapshot",
      topic: "beam-column-design",
      prompt:
        "A beam run gives a support reaction R_A = 36 kN (w = 12 kN/m, L = 6 m). That reaction is carried into a footing design. The beam span is then corrected to 8 m, but the footing is NOT re-run. What load does the footing design still use?",
      choices: [
        "36 kN — the carried value is a snapshot of the old run; the footing must be re-run for the new 48 kN",
        "48 kN — the footing updates itself when the beam changes",
        "36 kN — the span change does not affect reactions",
        "24 kN — the reaction halves when the span grows",
      ],
      answer: 0,
      points: 20,
      explanation:
        "R_A = wL/2 = 12×6/2 = 36 kN was copied as a number, not a live link. At 8 m the true reaction is 12×8/2 = 48 kN — but the footing still holds the 36 kN snapshot until it is re-run, so it is under-designed by 12 kN.",
    },
    {
      id: "dp-footing-area",
      topic: "foundations-drainage",
      core: true,
      prompt: "A column delivers 1,107.57 kN to ground with q_allow = 222.12 kPa. The footing's area is about:",
      choices: ["1.1 m²", "4.99 m² — a 2.24 m square pad", "10 m²", "222 m²"],
      answer: 1,
      points: 20,
      explanation: "A = N/q_allow = 1,107.57 ÷ 222.12 ≈ 4.99 m².",
    },
    {
      id: "dp-settlement",
      topic: "foundations-drainage",
      prompt: "In the end, what usually governs a footing's design?",
      choices: [
        "Bearing failure",
        "Settlement — the footing must not settle more than the frame can tolerate",
        "The concrete strength",
        "The excavation depth",
      ],
      answer: 1,
      points: 20,
      explanation: "Bearing is the failure check; settlement is usually the governing one.",
    },
    {
      id: "dp-froude",
      topic: "foundations-drainage",
      prompt: "The drain's Froude number is 0.41. The flow is:",
      choices: ["Supercritical — fast and unstable", "Subcritical — tranquil", "Critical", "Dry"],
      answer: 1,
      points: 20,
      explanation: "Fr = 0.41 < 1 — subcritical, tranquil flow.",
    },
    {
      id: "dp-drawings",
      topic: "drawings-report",
      prompt: "A drawing that contradicts its calculation is:",
      choices: [
        "A minor issue",
        "Worse than no drawing at all — the builder follows the drawing, not the calculation",
        "Normal practice",
        "Fixed on site",
      ],
      answer: 1,
      points: 20,
      explanation: "Drawings carry the calculation's numbers — the beam's 1,470 mm², the 2.24 m footing — and they must agree.",
    },
    {
      id: "dp-boq",
      topic: "drawings-report",
      prompt: "The bill of quantities turns the drawings into:",
      choices: ["A report", "Money — concrete by the m³, steel by the tonne, measured by standard rules", "A schedule", "A drawing"],
      answer: 1,
      points: 20,
      explanation: "The BoQ is the cost: quantities measured from the drawings, priced by rates.",
    },
    {
      id: "dp-governing",
      topic: "drawings-report",
      core: true,
      prompt: "The design report must name the governing check because:",
      choices: [
        "It is the longest calculation",
        "The next engineer to touch the building needs to know what not to change",
        "It is required by law",
        "It makes the report longer",
      ],
      answer: 1,
      points: 20,
      explanation: "Every design has one governing check. The report names it so the next engineer knows the boundary.",
    },
    {
      id: "order-dp-frame",
      kind: "order-steps",
      topic: "frame-analysis",
      core: true,
      prompt:
        "Solving the portal frame follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: FRAME_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Idealisation and determinacy first, then sections, then equilibrium checks, then reactions, then member forces.",
    },
    {
      id: "order-dp-beam",
      kind: "order-steps",
      topic: "beam-column-design",
      prompt:
        "Designing the beam follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: RC_BEAM_FLEXURE_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Design strengths first, then the stress block, the neutral axis, the ductility check, the lever arm, the resistance, and the steel check.",
    },
    {
      id: "dp-footing-side",
      topic: "foundations-drainage",
      core: true,
      prompt:
        "A column delivers 1,107.57 kN to ground with q_allow = 222.12 kPa, needing about 4.99 m² of footing. How long is the side of a square footing?",
      choices: ["2.25 m", "4.99 m", "1.12 m", "5.00 m"],
      answer: 0,
      points: 20,
      explanation:
        "Side = √4.99 = 2.23 m — say 2.25 m on the drawing. The area comes from the load over the allowable pressure; the side is its square root.",
    },
    {
      id: "dp-beam-util",
      topic: "beam-column-design",
      prompt:
        "The worked beam resists M_Rd = 247.561 kN·m and the demand is M_Ed = 220 kN·m. What is its utilisation?",
      choices: ["0.89 — passes", "1.13 — fails", "0.50 — passes", "1.00 — at the limit"],
      answer: 0,
      points: 20,
      explanation:
        "Utilisation = 220/247.561 = 0.89 — the beam uses 89% of its moment resistance, with its ductility check (x/d = 0.3481) already passed.",
    },
  ],
};
