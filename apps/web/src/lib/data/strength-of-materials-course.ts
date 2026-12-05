import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import {
  SOM_AXIAL_EXAMPLE,
  SOM_BENDING_EXAMPLE,
  SOM_SHEAR_EXAMPLE,
  SOM_TORSION_EXAMPLE,
} from "@/lib/compute/strength-of-materials-examples";

/** Strength of materials (200 level, Structures & Concrete track).
 *
 *  Stress and strain, axial load, bending stress, shear stress, torsion
 *  and deflection — how materials behave under load, behind every structure
 *  course. The axial, bending, shear and torsion examples are the
 *  engine's own output (modules struct.axial_stress,
 *  struct.bending_stress, struct.shear_stress and struct.torsion — Gere
 *  & Goodno, Mechanics of Materials); no hand-verified example remains
 *  for this course. The buckling lesson reuses the engine's own
 *  COLUMN_BUCKLING_EXAMPLE. Track-exam values in
 *  exam-questions-structures.ts come only from this course's worked
 *  examples.
 */
export const STRENGTH_OF_MATERIALS_COURSE: Course = {
  id: "strength-of-materials",
  title: "Strength of materials",
  level: "Intermediate",
  domain: "Structural",
  curriculumLevel: 200,
  prerequisites: ["beam-statics"],
  icon: "cube",
  summary:
    "Stress and strain, axial load, bending stress, shear stress, torsion and deflection — how materials behave under load, behind every structure course.",
  outcomes: [
    "Calculate axial stress, strain and extension from P, A, E and L",
    "Find the maximum bending stress in a section from M/Z or My/I",
    "Work out where shear stress peaks in a beam — and why the 1.5 factor belongs to rectangles only",
    "Size a shaft for torsion and decide whether a column buckles or squashes",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "stress-strain",
      title: "Stress, strain and Hooke's law",
      minutes: 9,
      summary:
        "Load spread over area is stress; stretch per unit length is strain; for elastic materials the two are proportional.",
      objectives: [
        "Calculate axial stress from P/A and strain from δ/L",
        "Use Hooke's law σ = Eε and the extension δ = PL/AE",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Pull a bar and two things happen at once: the material resists with a force per unit area — **stress**, σ = P/A — and it stretches by a fraction of its length — **strain**, ε = δ/L. Stress has units (N/mm², which is exactly MPa); strain has none, it is millimetres per millimetre. A 120 kN pull on a 600 mm² bar is 200 MPa, whether the bar is steel or timber — the load and the area decide the stress, the material decides how far it stretches.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "P", name: "Axial load (tension positive)", role: "given", unit: "kN" },
            { symbol: "A", name: "Cross-sectional area", role: "given", unit: "mm²" },
            { symbol: "\\sigma", name: "Axial stress", role: "derived", unit: "MPa" },
            { symbol: "\\epsilon", name: "Axial strain", role: "derived", unit: "—" },
            { symbol: "E", name: "Modulus of elasticity", role: "given", unit: "GPa" },
            { symbol: "\\delta", name: "Extension (or shortening)", role: "derived", unit: "mm" },
          ],
        },
        {
          kind: "math",
          latex: "\\sigma = \\frac{P}{A}, \\qquad \\epsilon = \\frac{\\delta}{L}, \\qquad \\sigma = E\\epsilon",
          caption: "Hooke's law: within the elastic range, stress is proportional to strain.",
        },
        {
          kind: "prose",
          text: "Hooke's law is the bridge: σ = Eε, where E is the material's stiffness — about 200 GPa for steel, 10–15 GPa for timber along the grain, 25–30 GPa for concrete. The steel bar in the worked example stretches 2.0 mm over 2 m under 120 kN — strain 0.001, one part in a thousand. The same load on the same area in timber would stretch roughly fifteen times further, because E is fifteen times smaller. Stress is about the load; strain is about the material.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Hooke's law stops at yield",
          text: "σ = Eε holds only while the material is elastic. Past the yield strength the strain grows far faster than the stress, and none of the formulas in this course apply. The worked example's 200 MPa is below its given yield strength f_y = 275 MPa (S275 steel) — that condition is what makes the calculation valid, and the engine checks it.",
        },
        {
          kind: "worked",
          example: SOM_AXIAL_EXAMPLE,
          note: "Engine example — module struct.axial_stress v0.1.0, Gere & Goodno — Mechanics of Materials.",
        },
        {
          kind: "checkpoint",
          key: "axial-sigma",
          type: "fill-value",
          exampleRef: "som-axial",
          stepIndex: 0,
          prompt: "What is the axial stress in the steel bar, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "axial-hooke",
          type: "pick-formula",
          exampleRef: "som-axial",
          stepIndex: 1,
          prompt: "Which formula gives the strain from the stress?",
        },
      ],
    },
    {
      id: "bending-stress",
      title: "Bending stress — the flexure formula",
      minutes: 10,
      summary:
        "Bending stress grows linearly from zero at the neutral axis to its maximum at the outer fibres: σ = My/I.",
      objectives: [
        "Calculate the second moment of area and section modulus of a rectangle",
        "Find the maximum bending stress from M/Z, and check it with My/I",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Bend a beam and the fibres on one side stretch while the fibres on the other side shorten. The stress at any depth is proportional to its distance from the **neutral axis** — zero at the axis itself, maximum at the outer fibres. The formula is σ = My/I: M the moment, y the distance from the neutral axis, I the second moment of area. For a rectangle I = bd³/12, and the section modulus Z = I/y_max = bd²/6 folds the geometry into one number so that σ_max = M/Z.",
        },
        {
          kind: "math",
          latex: "\\sigma = \\frac{My}{I}, \\qquad I = \\frac{bd^3}{12}, \\qquad \\sigma_{max} = \\frac{M}{Z}",
          caption: "The flexure formula — stress is linear with distance from the neutral axis.",
        },
        {
          kind: "prose",
          text: "Depth matters cubed: doubling a rectangular section's depth multiplies I by eight and Z by four, so the stress under the same moment quarters. That is why beams are deep and narrow, not square — the material furthest from the neutral axis does the most work. The worked example's 100 × 200 mm section under 20 kN·m reaches 30 MPa at the outer fibres, tension at the bottom and compression at the top for a sagging moment.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Sagging or hogging decides the sign",
          text: "A sagging moment puts tension at the bottom and compression at the top; a hogging moment (over a support) reverses both. The magnitude σ_max = M/Z is the same either way — but which face is in tension changes, and for concrete, which face needs the steel, that is everything.",
        },
        {
          kind: "worked",
          example: SOM_BENDING_EXAMPLE,
          note: "Engine example — module struct.bending_stress v0.1.0, Gere & Goodno — Mechanics of Materials.",
        },
        {
          kind: "checkpoint",
          key: "bend-sigma",
          type: "fill-value",
          exampleRef: "som-bending",
          stepIndex: 2,
          prompt: "What is the maximum bending stress in the 100 × 200 mm section, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "bend-inertia",
          type: "pick-formula",
          exampleRef: "som-bending",
          stepIndex: 0,
          prompt: "Which formula gives the second moment of area of the rectangle?",
        },
      ],
    },
    {
      id: "shear-stress",
      title: "Shear stress in beams",
      minutes: 8,
      summary:
        "Shear stress peaks at the neutral axis and vanishes at the outer fibres — for a rectangle, exactly 1.5 times the average.",
      objectives: [
        "State where shear stress is largest in a beam and why",
        "Calculate the maximum shear stress in a rectangular section",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Where bending stress is largest at the outer fibres, shear stress is largest at the **neutral axis** — the two profiles are mirror images. Shear stress is τ = VQ/Ib: V the shear force, Q the first moment of the area above (or below) the point, I the second moment of area, b the width at that depth. At the top and bottom faces there is no material beyond the face to carry shear, so τ is zero there; at the neutral axis Q is largest and τ peaks.",
        },
        {
          kind: "prose",
          text: "For a rectangle the distribution is a parabola and the peak is exactly 1.5 times the average shear V/A — the worked example's 30 kN on 100 × 200 mm gives 2.25 MPa at the neutral axis against a 1.5 MPa average. But the 1.5 is a property of the rectangle, not a general rule: in an I-beam the thin web carries nearly all the shear, the flanges almost none, and the peak is close to V divided by the web area alone. Using 1.5 on an I-beam would be wrong by a wide margin. The worked example carries the VQ/Ib check as a fourth step — Q = 500,000 mm³ and I = 66.67 × 10⁶ mm⁴ at the neutral axis give the same 2.25 MPa — which is where the 1.5 comes from.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The 1.5 factor is rectangle-only",
          text: "τ_max = 1.5·V/A holds for a solid rectangle and for nothing else. For any other section, use τ = VQ/Ib at the neutral axis — or, for an I-beam, the web-area approximation. The condition is stated in the worked example's assumptions.",
        },
        {
          kind: "worked",
          example: SOM_SHEAR_EXAMPLE,
          note: "Engine example — module struct.shear_stress v0.1.0, Gere & Goodno — Mechanics of Materials.",
        },
        {
          kind: "checkpoint",
          key: "shear-tmax",
          type: "fill-value",
          exampleRef: "som-shear",
          stepIndex: 1,
          prompt: "What is the maximum shear stress in the rectangular beam, in MPa?",
        },
      ],
    },
    {
      id: "torsion",
      title: "Torsion — twisting shafts",
      minutes: 9,
      summary:
        "Twist a shaft and the shear stress grows from zero at the centre to its maximum at the surface: τ = Tr/J.",
      objectives: [
        "Calculate the polar second moment of area of a solid shaft",
        "Find the maximum torsional shear stress and the angle of twist",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Torsion is bending's twin: where bending stress is My/I, torsional shear stress is τ = Tr/J — torque T, radius r, and the polar second moment J = πd⁴/32 for a solid circle. The stress is zero at the centre and maximum at the outer surface, growing linearly with radius, exactly as bending stress grows with distance from the neutral axis. The worked example's 50 mm shaft under 1 kN·m reaches 40.7 MPa at the surface.",
        },
        {
          kind: "math",
          latex: "\\tau = \\frac{Tr}{J}, \\qquad J = \\frac{\\pi d^4}{32}, \\qquad \\phi = \\frac{TL}{GJ}",
          caption: "Stress from Tr/J; twist from TL/GJ.",
        },
        {
          kind: "prose",
          text: "The angle of twist φ = TL/GJ behaves like the axial extension δ = PL/AE with torque in place of force, shear modulus G in place of E, and J in place of A. The 1.5 m shaft twists 1.77° — small, but a long driveshaft twists visibly, and the twist is what a coupling or a gearbox must accommodate. Doubling the diameter multiplies J by sixteen, so the stress falls sixteen-fold and the twist with it: diameter is the cheapest way to beat torsion.",
        },
        {
          kind: "worked",
          example: SOM_TORSION_EXAMPLE,
          note: "Engine example — module struct.torsion v0.1.0, Gere & Goodno — Mechanics of Materials.",
        },
        {
          kind: "checkpoint",
          key: "tors-tau",
          type: "fill-value",
          exampleRef: "som-torsion",
          stepIndex: 1,
          prompt: "What is the maximum shear stress in the 50 mm shaft, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "tors-twist",
          type: "pick-formula",
          exampleRef: "som-torsion",
          stepIndex: 3,
          prompt: "Which formula gives the angle of twist?",
        },
      ],
    },
    {
      id: "buckling",
      title: "Column buckling — Euler",
      minutes: 10,
      summary:
        "A long slender column fails by buckling sideways at a load below its squash load: P_cr = π²EI/L_e².",
      objectives: [
        "Calculate the effective length, slenderness and Euler critical load",
        "Decide whether elastic buckling or squashing governs",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A short column squashes: it fails when the stress reaches yield, P = f_y·A. A long column never gets there — it buckles sideways first, at the Euler critical load P_cr = π²EI/L_e². The effective length L_e = K·L captures the end restraints: K = 1.0 pinned–pinned, 0.5 fixed–fixed, 0.7 fixed–pinned, 2.0 fixed–free. Halving the effective length quadruples the critical load — bracing is the cheapest strengthening there is.",
        },
        {
          kind: "figure",
          title: "Euler slenderness curve",
          caption: "The worked column sits at λ̄ = 1.23, χ = 0.66 on the ideal Euler branch — slender enough for elastic buckling to govern.",
          plot: COLUMN_BUCKLING_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "prose",
          text: "Whether buckling or squashing governs is decided by the slenderness λ = L_e/r against the limiting slenderness λ₁ = π√(E/f_y). The worked column — 100 × 100 mm, 3 m, pinned–pinned, steel — has λ = 103.9 against λ₁ = 84.7: slender, so Euler governs and P_cr = 1,827.7 kN at a critical stress of 182.8 MPa, well below the 275 MPa yield. A shorter column with λ below λ₁ would squash first, and Euler's formula would overstate its strength — the formula is valid only in the slender range, and the worked example checks that condition.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Euler is an ideal — real columns buckle earlier",
          text: "Euler assumes a perfectly straight, concentrically loaded column. Real columns have initial bow, residual stresses and load eccentricity, so design codes (EC3, AISC) reduce the Euler load with a buckling curve. The engine's EC3 and AISC examples in the column-buckling course show the reduction; this lesson is the elastic theory they stand on.",
        },
        {
          kind: "worked",
          example: COLUMN_BUCKLING_EXAMPLE,
          note: "Engine example — module struct.column_buckling v0.2.0, BS EN 1993-1-1 §6.3.",
        },
        {
          kind: "checkpoint",
          key: "buck-pcr",
          type: "fill-value",
          exampleRef: "som-buckling",
          stepIndex: 3,
          prompt: "What is the Euler critical buckling load of the worked column, in kN?",
        },
        {
          kind: "checkpoint",
          key: "buck-formula",
          type: "pick-formula",
          exampleRef: "som-buckling",
          stepIndex: 3,
          prompt: "Which formula gives the Euler critical buckling load?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "som-sigma-def",
      topic: "stress-strain",
      core: true,
      prompt: "A bar carries an axial load P over cross-sectional area A. The axial stress is:",
      choices: ["σ = P × A", "σ = P / A", "σ = A / P", "σ = P + A"],
      answer: 1,
      points: 20,
      explanation: "Stress is load spread over area: σ = P/A. 120 kN on 600 mm² is 200 MPa.",
    },
    {
      id: "som-hooke",
      topic: "stress-strain",
      core: true,
      mathChoices: true,
      prompt: "Hooke's law for a linear-elastic material states:",
      choices: ["\\sigma = E\\epsilon", "\\epsilon = E\\sigma", "\\sigma = E / \\epsilon", "\\delta = E \\times P"],
      answer: 0,
      points: 20,
      explanation: "σ = Eε — stress is proportional to strain while the material is elastic.",
    },
    {
      id: "som-strain-units",
      topic: "stress-strain",
      prompt: "Strain ε = δ/L has which units?",
      choices: ["MPa", "mm", "No units — it is a ratio of two lengths", "kN"],
      answer: 2,
      points: 20,
      explanation: "Strain is millimetres per millimetre — a pure number. The worked bar's strain is 0.001.",
    },
    {
      id: "som-e-meaning",
      topic: "stress-strain",
      prompt: "The modulus of elasticity E measures:",
      choices: [
        "How strong the material is before it breaks",
        "How stiff the material is — how much stress it takes to produce a given strain",
        "How heavy the material is",
        "How much the material expands when heated",
      ],
      answer: 1,
      points: 20,
      explanation: "E is stiffness, not strength: steel at 200 GPa stretches far less than timber under the same stress.",
    },
    {
      id: "som-bend-max-where",
      topic: "bending-stress",
      core: true,
      prompt: "In a beam under a sagging moment, the maximum bending stress occurs:",
      choices: [
        "At the neutral axis",
        "At the outer fibres — tension at the bottom, compression at the top",
        "Uniformly across the whole depth",
        "Only at the supports",
      ],
      answer: 1,
      points: 20,
      explanation: "σ = My/I grows with distance from the neutral axis — zero at the axis, maximum at the outer fibres.",
    },
    {
      id: "som-depth-effect",
      topic: "bending-stress",
      prompt: "Doubling the depth of a rectangular section, with the same width and moment, changes the maximum bending stress by:",
      choices: ["It doubles", "It halves", "It quarters — Z grows with d²", "It stays the same"],
      answer: 2,
      points: 20,
      explanation: "Z = bd²/6 grows four-fold when d doubles, so σ = M/Z quarters.",
    },
    {
      id: "som-rect-I",
      topic: "bending-stress",
      prompt: "A rectangular section is 200 mm wide and 400 mm deep. What is its second moment of area I about the bending axis?",
      choices: ["1.067×10⁹ mm⁴", "1.067×10⁸ mm⁴", "2.133×10⁹ mm⁴", "5.333×10⁸ mm⁴"],
      answer: 0,
      points: 20,
      explanation:
        "I = bh³/12 = 200×400³/12 = 200×64,000,000/12 = 1,066,666,667 ≈ 1.067×10⁹ mm⁴. The depth is cubed — doubling h multiplies I by eight.",
    },
    {
      id: "som-mz-vs-myi",
      topic: "bending-stress",
      prompt: "σ = M/Z and σ = My/I give:",
      choices: [
        "Different answers — Z is an approximation",
        "The same answer — Z is just I/y_max, so M/Z is My/I at the outer fibre",
        "The same answer only for circular sections",
        "Different answers for sagging and hogging",
      ],
      answer: 1,
      points: 20,
      explanation: "The worked example checks both: 30 MPa either way.",
    },
    {
      id: "som-shear-max-where",
      topic: "shear-stress",
      prompt: "In a rectangular beam, the shear stress is largest:",
      choices: ["At the top and bottom fibres", "At the neutral axis", "At the supports only", "Uniformly across the depth"],
      answer: 1,
      points: 20,
      explanation: "τ = VQ/Ib peaks where Q is largest — at the neutral axis — and is zero at the outer fibres.",
    },
    {
      id: "som-shear-15",
      topic: "shear-stress",
      prompt: "τ_max = 1.5·V/A for a rectangular beam. The 1.5 factor:",
      choices: [
        "Applies to every section shape",
        "Applies to rectangles only — an I-beam's web carries nearly all the shear, so its peak is close to V over the web area",
        "Is a safety factor, not a property of the section",
        "Applies only when the shear is at a support",
      ],
      answer: 1,
      points: 20,
      explanation: "The 1.5 is the parabola of a rectangle's shear distribution. For any other section, use VQ/Ib.",
    },
    {
      id: "som-torsion-profile",
      topic: "torsion",
      prompt: "In a solid circular shaft under torque, the shear stress is:",
      choices: [
        "Uniform across the whole cross-section",
        "Zero at the centre and maximum at the outer surface",
        "Maximum at the centre and zero at the surface",
        "Zero everywhere except at the ends",
      ],
      answer: 1,
      points: 20,
      explanation: "τ = Tr/J grows linearly with radius — the centre carries nothing, the surface carries the most.",
    },
    {
      id: "som-torsion-diameter",
      topic: "torsion",
      prompt: "Doubling a solid shaft's diameter, under the same torque, changes the maximum shear stress by:",
      choices: ["It halves", "It quarters", "It falls sixteen-fold — J grows with d⁴", "It stays the same"],
      answer: 2,
      points: 20,
      explanation: "J = πd⁴/32 grows sixteen-fold when d doubles, and τ = Tr/J falls sixteen-fold (r only doubles).",
    },
    {
      id: "som-euler",
      topic: "buckling",
      core: true,
      mathChoices: true,
      prompt: "The Euler critical buckling load of a column is:",
      choices: [
        "P_{cr} = \\frac{\\pi^2 EI}{L_e^2}",
        "P_{cr} = \\frac{\\pi EI}{L_e}",
        "P_{cr} = f_y A",
        "P_{cr} = \\frac{\\pi^2 EA}{L_e^2}",
      ],
      answer: 0,
      points: 20,
      explanation: "P_cr = π²EI/L_e² — the elastic buckling load. f_y·A is the squash load, the other failure mode.",
    },
    {
      id: "som-k-pinned",
      topic: "buckling",
      prompt: "The effective-length factor K for a column pinned at both ends is:",
      choices: ["0.5", "0.7", "1.0", "2.0"],
      answer: 2,
      points: 20,
      explanation: "Pinned–pinned K = 1.0, so L_e = L. Fixed–fixed is 0.5, fixed–free is 2.0.",
    },
    {
      id: "som-slender-means",
      topic: "buckling",
      prompt: "A column has slenderness λ = 103.9 against a limiting slenderness λ₁ = 84.7. What follows?",
      choices: [
        "It squashes before it buckles — Euler overstates its strength",
        "It is slender: elastic (Euler) buckling governs, and P_cr is below the squash load",
        "It cannot buckle at all",
        "Its critical load equals its squash load",
      ],
      answer: 1,
      points: 20,
      explanation: "λ ≥ λ₁ means slender — the worked column buckles at 1,827.7 kN, below its 2,750 kN squash load.",
    },
    {
      id: "order-som-buckling",
      kind: "order-steps",
      topic: "buckling",
      core: true,
      prompt:
        "Finding the Euler critical load follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: COLUMN_BUCKLING_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Effective length first, then radius of gyration and slenderness, then the critical load and stress, then the check against the limiting slenderness.",
    },
    {
      id: "graph-column-curve",
      kind: "read-graph",
      topic: "buckling",
      prompt:
        "Read the Euler slenderness curve of the worked column: at a non-dimensional slenderness λ̄ of about 1.23, what is the reduction factor χ? Give your answer as a decimal (within 5%).",
      plot: COLUMN_BUCKLING_EXAMPLE.plot as PlotSpec,
      expected: 0.66,
      unit: "",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The marker sits at λ̄ = 1.23, χ = 0.66 — the column keeps about two-thirds of its squash load before buckling governs.",
    },
  ],
};
