import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";

/** Frame analysis — indeterminate structures (300 level, Structural).
 *
 *  The portal frame the engine already solves, taught the way the other
 *  courses teach: the verified worked example is the lesson, checkpoints
 *  check against its trace, and the test uses the new question types
 *  (order-steps + read-graph) alongside multiple choice. Every number below
 *  comes from FRAME_EXAMPLE — nothing is invented. The frame is
 *  indeterminate to the third degree (3m + r − 3j = 3), so equilibrium
 *  alone cannot solve it; the direct stiffness method supplies the missing
 *  conditions. Classical slope-deflection and moment distribution are named
 *  as the hand counterparts, not re-taught: the engine's method is what the
 *  student follows step by step.
 */
export const FRAME_COURSE: Course = {
  id: "indeterminate-structures",
  title: "Frame analysis — indeterminate structures",
  level: "Intermediate",
  domain: "Structural",
  curriculumLevel: 300,
  prerequisites: ["beam-statics", "truss-analysis"],
  icon: "grid",
  summary:
    "A fixed-base portal frame under a beam load cannot be solved by equilibrium alone. Count its indeterminacy, follow the direct stiffness solution, and read its reactions, diagrams and deflection from the verified example.",
  outcomes: [
    "Count the degree of indeterminacy of a planar frame",
    "Explain what the stiffness method adds beyond equilibrium",
    "Read reactions, member forces and deflection from a frame solution",
    "Check a frame result by equilibrium and by symmetry",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "when-statics-is-not-enough",
      title: "When statics is not enough",
      minutes: 7,
      summary:
        "The portal frame and its three redundants — why three equilibrium equations cannot find six reactions.",
      objectives: [
        "Count joints, members and reaction components for a frame",
        "Explain why the determinacy count does not prove stability",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The portal stands on two fixed bases, A and D, with a 6 m beam BC carrying 10 kN/m downward and 3 m columns AB and CD. Equilibrium gives three equations for the whole frame — horizontal, vertical and moment. But each fixed base supplies three reaction components, so six unknowns face three equations. Three conditions are missing, and no rearrangement of equilibrium can supply them.",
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
          kind: "math",
          latex: "3m+r-3j",
          caption:
            "Degree of indeterminacy of a planar frame — members, reactions and joints.",
        },
        {
          kind: "prose",
          text: "For the portal: 3 × 3 + 6 − 3 × 4 = 3. The frame is **indeterminate to the third degree**. The three redundants are not a defect — they are what makes the frame stiff. A fixed base carries moment at its foot, so the beam's ends are held against rotation and the frame resists sway in a way a pinned truss cannot. Note r = 6 here counts each fixed base as 3 — the full count, not the transverse count of the beam course.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Indeterminate is not unstable",
          text: "The count says equilibrium alone cannot finish the job; it says nothing about collapse. Whether the frame is a mechanism is a separate stability check — a count of zero would still leave a frame that sways freely if its supports or geometry allowed it.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Determinate or not — stated, not gated",
          text: "The frame step now says it outright: the simply-supported beam is statically determinate (3m + r − 3j = 0) while the portal is indeterminate to the 3rd degree — indeterminacy is reported, never a gate; only a mechanism is refused. The truss likewise now says when a load case has no zero-force members at all.",
        },
        {
          kind: "prose",
          text: "The missing conditions come from compatibility: joints displace and rotate, members bend and stretch, and the deformed shape must fit together. Classical hand methods — slope-deflection and moment distribution — solve the same problem by writing the joint rotations as unknowns. The engine uses the direct stiffness method, the same compatibility idea assembled as matrices so any frame can be solved the same way. References: Hibbeler — Structural Analysis, slope-deflection and the stiffness method; the frame module's worked example.",
        },
        // Check yourself — the teaching above is what these check.
        {
          kind: "checkpoint",
          key: "indet-formula",
          type: "pick-formula",
          exampleRef: "frame",
          stepIndex: 0,
          prompt: "Which expression gives the degree of indeterminacy of a planar frame?",
        },
        {
          kind: "checkpoint",
          key: "indet-value",
          type: "fill-value",
          exampleRef: "frame",
          stepIndex: 0,
          prompt:
            "The portal has 4 joints, 3 members and 6 reaction components. What is its degree of indeterminacy?",
        },
      ],
    },
    {
      id: "the-stiffness-idea",
      title: "The stiffness idea: Ku = F",
      minutes: 9,
      summary:
        "Each member's stiffness, assembled into one system and solved for the joint displacements.",
      objectives: [
        "State what K, u and F hold in the stiffness equation",
        "Explain how member forces follow from the solved displacements",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Every member resists being stretched and being bent. Axial stiffness scales with EA/L; bending stiffness scales with EI/L (rotational terms 4EI/L and 2EI/L, transverse 12EI/L³). Each member's stiffness is written in its own local axes, rotated into the frame axes, and assembled into one global stiffness matrix K. The known loads F and the unknown joint displacements u then give a single linear system.",
        },
        {
          kind: "math",
          latex: "\\mathbf{K}\\,u = \\mathbf{F}",
          caption:
            "The stiffness equation — one system for the whole frame, solved once.",
        },
        {
          kind: "prose",
          text: "Fixed bases contribute no unknown displacements — their rows are restrained out before solving, which is why a fixed base is stiffer than a pin in the model, not just stronger. The 10 kN/m on the beam enters as equivalent joint loads, with its fixed-end effects carried inside the member solution. Solving gives the joint displacements and rotations; back-substitution into each member's stiffness gives its end forces N, V and M.",
        },
        {
          kind: "figure",
          title: "The portal frame, with solved forces",
          plot: FRAME_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "callout",
          tone: "note",
          title: "First-order only",
          text: "Small displacements — the stiffness is formed on the undeformed frame. Member self-weight is neglected unless entered as loads, and out-of-plane buckling is not assessed. If the frame sways enough for the deformed geometry to matter, this analysis does not cover it.",
        },
        // Check yourself — the teaching above is what this checks.
        {
          kind: "checkpoint",
          key: "stiffness-formula",
          type: "pick-formula",
          exampleRef: "frame",
          stepIndex: 7,
          prompt:
            "Which equation does the stiffness method solve for the joint displacements?",
        },
      ],
    },
    {
      id: "read-the-answer",
      title: "Read the answer: reactions, diagrams, deflection",
      minutes: 9,
      summary:
        "The engine's own trace for the portal — reactions, member forces, diagrams and the deflection, checked by equilibrium and by symmetry.",
      objectives: [
        "Read the reactions and the largest moment off a frame solution",
        "Verify a frame result by equilibrium and by symmetry",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The worked example below is the engine's own trace for the portal — follow it, then check it. The reactions are R_Ax 11.92 kN, R_Ay 30 kN, M_A −11.82 kN·m at A, and the mirror image at D: R_Dx −11.92 kN, R_Dy 30 kN, M_D 11.82 kN·m. The vertical reactions split the 60 kN total load evenly — that is symmetry, and it is the first check on any symmetric frame.",
        },
        {
          kind: "prose",
          text: "The largest moment magnitude is 23.94 kN·m at the beam ends, joints B and C, hogging — the rigid joints pull moment into the columns. Midspan sags at 21.06 kN·m. Compare a simply supported beam under the same load: wL²/8 = 45 kN·m at midspan and no end moment at all. Fixity moves moment to the joints and cuts the midspan moment by more than half.",
        },
        {
          kind: "prose",
          text: "Each column carries 30 kN in compression; the beam carries 11.92 kN axial. The maximum deflection is 0.311 mm downward at the beam — small, as the first-order assumption requires. The trace also verifies itself: the horizontal, vertical and moment equilibrium residuals are all zero once the reactions are found.",
        },
        {
          kind: "worked",
          example: FRAME_EXAMPLE,
          note: "Verified example from the Python frame module. Follow the reactions, member forces and diagrams — switch the figure between elevation, moment, shear and deflection. To use different geometry or loads, run Frame analysis (2D) from the Methods catalog.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "A solved frame is not a designed frame",
          text: "This module does not check buckling, member capacity, connections or deflections against a limit. Those need the design courses and their own inputs — a force diagram is not a pass certificate.",
        },
        // Check yourself — the teaching above is what this checks.
        {
          kind: "checkpoint",
          key: "equilibrium-value",
          type: "fill-value",
          exampleRef: "frame",
          stepIndex: 5,
          prompt:
            "The UDL totals 10 kN/m × 6 m = 60 kN downward, and the two vertical reactions are 30 kN each. What is the vertical equilibrium residual, ΣF_y?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "frame-count",
      topic: "when-statics-is-not-enough",
      core: true,
      prompt:
        "A planar frame has 4 joints, 3 members and 6 reaction components. Its degree of indeterminacy is:",
      choices: [
        "0 — equilibrium alone solves it",
        "1",
        "3",
        "6",
      ],
      answer: 2,
      points: 20,
      explanation: "3m + r − 3j = 9 + 6 − 12 = 3.",
    },
    {
      id: "frame-fixed-base",
      topic: "when-statics-is-not-enough",
      prompt: "A fixed base supplies how many reaction components?",
      choices: [
        "One force",
        "Two forces",
        "Two forces and a moment",
        "Three forces and a moment",
      ],
      answer: 2,
      points: 20,
      explanation:
        "A fixed support restrains two translations and the rotation.",
    },
    {
      id: "frame-why",
      topic: "when-statics-is-not-enough",
      core: true,
      prompt: "Why can equilibrium alone not solve the fixed-base portal?",
      choices: [
        "The frame is a mechanism",
        "There are more unknown reactions than equilibrium equations",
        "The load is not vertical",
        "The members are not two-force members",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Six reaction components against three equilibrium equations — three conditions must come from compatibility and stiffness.",
    },
    {
      id: "frame-KuF",
      topic: "the-stiffness-idea",
      core: true,
      prompt: "In the stiffness equation Ku = F, u holds:",
      choices: [
        "The member end forces",
        "The applied loads",
        "The unknown joint displacements and rotations",
        "The support reactions",
      ],
      answer: 2,
      points: 20,
      explanation:
        "Solve for the displacements first; member forces follow by back-substitution.",
    },
    {
      id: "frame-stiffness",
      topic: "the-stiffness-idea",
      prompt: "A member's bending stiffness depends on:",
      choices: [
        "The applied load only",
        "EI and the member length",
        "The support conditions only",
        "The number of joints",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Bending stiffness terms scale with EI/L — stiffer section or shorter member, stiffer response.",
    },
    {
      id: "frame-symmetry",
      topic: "read-the-answer",
      prompt:
        "The portal, its supports and its load are symmetric. What follows for the reactions?",
      choices: [
        "R_Ay and R_Dy differ",
        "R_Ay = R_Dy = 30 kN and the horizontal reactions are equal and opposite",
        "Both horizontal reactions point the same way",
        "The base moments are both zero",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Symmetry splits the 60 kN evenly and mirrors the sway — 11.92 kN each way, 11.82 kN·m at each base.",
    },
    {
      id: "frame-mmax",
      topic: "read-the-answer",
      core: true,
      prompt:
        "Where is the largest bending-moment magnitude in the worked portal?",
      choices: [
        "Midspan of the beam, 45 kN·m sagging",
        "Beam ends at joints B and C, 23.94 kN·m hogging",
        "Column bases, 11.82 kN·m",
        "Midspan of the beam, 21.06 kN·m sagging",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Fixity pulls moment to the joints; midspan sags at 21.06 kN·m, less than the 45 kN·m a simply supported beam would see.",
    },
    {
      id: "frame-deflection",
      topic: "read-the-answer",
      prompt:
        "The maximum deflection is 0.311 mm downward. The calculation assumes:",
      choices: [
        "Large displacements with the deformed geometry",
        "Small displacements — geometry taken as undeformed",
        "The beam carries its own weight",
        "Out-of-plane buckling is included",
      ],
      answer: 1,
      points: 20,
      explanation:
        "First-order analysis: the stiffness is formed on the undeformed frame.",
    },
    {
      id: "frame-limits",
      topic: "read-the-answer",
      prompt: "A successful frame analysis establishes:",
      choices: [
        "The member forces and displacements for the modeled load case",
        "The buckling capacity of every member",
        "The connection strength",
        "That the deflections pass a code limit",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Capacity, buckling, connections and code checks need additional inputs and the design courses.",
    },
    // Order the steps: reactions first — the member end forces are
    // recovered from the solved displacements, member by member in the
    // order the frame was defined. Labels come straight from the worked
    // example's steps[] — the correct order IS the engine order.
    {
      id: "order-frame-steps",
      kind: "order-steps",
      topic: "read-the-answer",
      core: true,
      prompt:
        "The engine finishes the portal in a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: FRAME_EXAMPLE.steps.slice(7, 11).map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Reactions first — the member end forces are recovered from the solved displacements, member by member in the order the frame was defined.",
    },
    // Read the graph: the moment diagram labels the end moment at every
    // member end — both beam ends read −23.94 kN·m (hogging).
    {
      id: "graph-beam-end-moment",
      kind: "read-graph",
      topic: "read-the-answer",
      prompt:
        "Read the moment diagram: what is the bending moment at the beam end, joint B? Give your answer in kN·m, including the sign (within 5%).",
      plot: FRAME_EXAMPLE.plot as PlotSpec,
      expected: -23.94,
      unit: "kN·m",
      tolerance: 0.05,
      points: 20,
      explanation:
        "Both beam ends read −23.94 kN·m on the moment diagram — hogging at the rigid joints, the largest moment magnitude in the frame.",
    },
    {
      id: "frame-ind-num2",
      topic: "when-statics-is-not-enough",
      core: true,
      prompt:
        "A planar frame has 5 joints, 4 members and 6 reaction components (no internal releases). What is its degree of indeterminacy?",
      choices: ["3", "0", "6", "1"],
      answer: 0,
      points: 20,
      explanation:
        "Degree = 3m + r − 3j = 12 + 6 − 15 = 3 — three redundants, so equilibrium's three equations cannot solve it alone.",
    },
    {
      id: "frame-equilibrium",
      topic: "read-the-answer",
      prompt:
        "The worked portal has R_Ay = R_Dy = 30 kN and a total vertical load of 60 kN. What does ΣF_y give?",
      choices: [
        "0 — equilibrium closes",
        "60 kN",
        "−60 kN",
        "30 kN",
      ],
      answer: 0,
      points: 20,
      explanation:
        "ΣF_y = 30 + 30 − 60 = 0 — the reactions balance the load exactly, the first check on any frame answer.",
    },
    {
      id: "frame-beam-mid",
      topic: "read-the-answer",
      core: true,
      prompt:
        "The portal beam's end moments are −23.94 kN·m (hogging) and its actual midspan moment is 21.06 kN·m sagging. What was the free simply-supported moment?",
      choices: ["45 kN·m", "21.06 kN·m", "23.94 kN·m", "69 kN·m"],
      answer: 0,
      points: 20,
      explanation:
        "M_mid = M_free − M_end, so M_free = 21.06 + 23.94 = 45 kN·m — the rigid joints pull 23.94 kN·m off the midspan.",
    },
    {
      id: "frame-defl-num",
      topic: "read-the-answer",
      prompt:
        "The portal's maximum deflection is 0.311 mm downward over a 6 m span. What is the deflection as a span ratio?",
      choices: ["L/19,300", "L/360", "L/1,930", "L/193"],
      answer: 0,
      points: 20,
      explanation:
        "6,000/0.311 ≈ 19,300 — the frame is enormously stiff against this load, far inside any L/360 serviceability limit.",
    },
    {
      id: "frame-dof",
      topic: "the-stiffness-idea",
      prompt:
        "In the stiffness method, how many degrees of freedom does one planar frame joint have?",
      choices: ["3", "2", "6", "1"],
      answer: 0,
      points: 20,
      explanation:
        "Three: horizontal displacement, vertical displacement and rotation — that is why each joint contributes a 3×3 block to the system matrix.",
    },
    {
      id: "frame-fixed-end",
      topic: "the-stiffness-idea",
      prompt:
        "A fixed-end beam under a uniform load w over span L carries a fixed-end moment of:",
      choices: ["wL²/12", "wL²/8", "wL²/24", "wL²/2"],
      answer: 0,
      points: 20,
      explanation:
        "wL²/12 at each end — the fixed ends restrain the rotation that a simply-supported beam (wL²/8 at midspan) would show.",
    },
  ],
};
