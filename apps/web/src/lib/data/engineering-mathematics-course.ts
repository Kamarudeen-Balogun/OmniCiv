import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import {
  MATHS_BEAM_CALCULUS_EXAMPLE,
  MATHS_BEAM_ODE_EXAMPLE,
  MATHS_MATRIX_EXAMPLE,
} from "@/lib/compute/engineering-maths-examples";

/** Engineering mathematics (100 level, Foundations).
 *
 *  Calculus, linear algebra and differential equations as a civil engineer
 *  uses them — the maths every later course stands on. All three worked
 *  examples are the engine's own output: math.beam_calculus (Stewart —
 *  Calculus), math.linear_system_2x2 and math.beam_ode (Kreyszig —
 *  Advanced Engineering Mathematics). Where the engine meets the beam
 *  module — the 6 m beam, R = 30 kN, M_max = 45 kN·m, δ = 8.44 mm — the
 *  numbers are the same ones struct.beam_simply_supported returns for
 *  those inputs (δ_max = 8.437 mm there, 8.44 mm here, to rounding).
 *  No track: this is the foundation every track stands on, not a track
 *  course, so it carries no track-exam questions.
 */
export const ENGINEERING_MATHEMATICS_COURSE: Course = {
  id: "engineering-mathematics",
  title: "Engineering mathematics",
  level: "Beginner",
  domain: "Foundations",
  curriculumLevel: 100,
  prerequisites: [],
  icon: "cpu",
  summary:
    "Calculus, linear algebra and differential equations as a civil engineer uses them — the maths every later course stands on.",
  outcomes: [
    "Differentiate and integrate the polynomials that describe beams — shear from moment, moment from shear",
    "Estimate an area under a curve by the trapezoidal and Simpson rules, and say how far out each one is",
    "Solve simultaneous equations by elimination and by matrices, and check the answer by substitution",
    "Set up and solve the beam deflection equation, fixing the constants from the supports",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "differentiation",
      title: "Differentiation: how moments and shears relate",
      minutes: 9,
      summary:
        "The slope of the moment diagram is the shear — differentiate M(x) and the beam's shear appears.",
      objectives: [
        "Differentiate a polynomial term by term",
        "Use dM/dx = V to get the shear from the moment, and dV/dx = −w to get the load",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A beam's bending moment M(x) and shear force V(x) are not two separate quantities — they are the same curve seen through differentiation. The slope of the moment diagram at any point IS the shear there, and the slope of the shear diagram is the load (with a minus sign). Calculus is the language the beam already speaks.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "x", name: "Distance along the beam from the left support", role: "given", unit: "m" },
            { symbol: "M(x)", name: "Bending moment at x", role: "derived", unit: "kN·m" },
            { symbol: "V(x)", name: "Shear force at x", role: "derived", unit: "kN" },
            { symbol: "w", name: "Uniformly distributed load", role: "given", unit: "kN/m" },
          ],
        },
        {
          kind: "math",
          latex: "V(x) = \\frac{dM}{dx}, \\qquad w = -\\frac{dV}{dx}",
          caption: "Differentiate the moment once for the shear, twice for the load.",
        },
        {
          kind: "prose",
          text: "Take the 6 m simply-supported beam under a full-span UDL of 10 kN/m. Its moment is M(x) = 30x − 5x² kN·m — the 30x is the left reaction times distance, the 5x² is the load's own moment growing with the square of distance. Differentiate term by term: the derivative of 30x is 30, and the derivative of −5x² is −10x. So V(x) = 30 − 10x kN. At the left support V = 30 kN, at the right V = −30 kN — the reactions, recovered by differentiation.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Where the moment is largest",
          text: "A maximum sits where the slope is zero: set V(x) = 0 and 30 − 10x = 0 gives x = 3 m, midspan. M(3) = 90 − 45 = 45 kN·m. The second derivative d²M/dx² = −10 = −w is negative, confirming a maximum — and confirming the load, since the second derivative of the moment is minus the load.",
        },
        {
          kind: "worked",
          example: MATHS_BEAM_CALCULUS_EXAMPLE,
          note: "Engine example — module math.beam_calculus (Stewart — Calculus). The beam numbers also agree with the engine's beam module for the same inputs.",
        },
        {
          kind: "checkpoint",
          key: "diff-formula",
          type: "pick-formula",
          exampleRef: "maths-calculus",
          stepIndex: 0,
          prompt: "Which formula gives the left support reaction of this beam?",
        },
        {
          kind: "checkpoint",
          key: "diff-mmax",
          type: "fill-value",
          exampleRef: "maths-calculus",
          stepIndex: 3,
          prompt: "What is the maximum bending moment of the 6 m beam, in kN·m?",
        },
      ],
    },
    {
      id: "integration",
      title: "Integration: areas under diagrams",
      minutes: 9,
      summary:
        "Integration undoes differentiation — the area under the shear diagram is the change in moment, and the area under the moment diagram is estimated by rules.",
      objectives: [
        "Integrate a polynomial and use the area under V to check a moment",
        "Apply the trapezoidal and Simpson rules and state how far out each one is",
      ],
      blocks: [
        {
          kind: "prose",
          text: "If differentiation goes from moment to shear, integration goes back: the change in moment between two points is the area under the shear diagram between them. Over the whole 6 m span the shear area must come out to zero — the moment starts at zero at the left support and returns to zero at the right, so the positive and negative shear areas cancel exactly. That is a check you can run on any beam by hand.",
        },
        {
          kind: "math",
          latex: "\\int_0^L V\\,dx = M(L) - M(0), \\qquad \\int_0^6 (30 - 10x)\\,dx = 0",
          caption: "The net shear area over the full span is zero — the beam closes.",
        },
        {
          kind: "prose",
          text: "The area under the MOMENT diagram has no such shortcut — it must be integrated or estimated. The exact integral is ∫₀⁶ (30x − 5x²)dx = 180 kN·m². The **trapezoidal rule** joins the ordinates with straight lines: with 1 m spacing the ordinates are 0, 25, 40, 45, 40, 25, 0, giving 175 kN·m² — 2.8% below the exact value, because straight chords sit under a sagging parabola. **Simpson's rule** fits parabolas instead of straight lines and returns exactly 180 kN·m² — it integrates any quadratic exactly, so for a moment diagram under a UDL it cannot miss.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Which rule, when?",
          text: "Trapezoidal needs only ordinates and never pretends to be exact — use it when the curve is irregular or the spacing is uneven. Simpson needs an even number of intervals and a smooth curve, and pays for it with exactness on quadratics. Both are estimates unless the rule's conditions make them exact, and the error should be stated, not hidden.",
        },
        {
          kind: "worked",
          example: MATHS_BEAM_CALCULUS_EXAMPLE,
          note: "The same worked example as the last lesson — this time read the area steps. Engine example — module math.beam_calculus.",
        },
        {
          kind: "checkpoint",
          key: "int-simpson",
          type: "fill-value",
          exampleRef: "maths-calculus",
          stepIndex: 6,
          prompt: "Simpson's rule gives the area under the moment diagram. What is it, in kN·m²?",
        },
        {
          kind: "checkpoint",
          key: "int-trap",
          type: "pick-formula",
          exampleRef: "maths-calculus",
          stepIndex: 5,
          prompt: "Which formula is the trapezoidal rule for the area under the moment diagram?",
        },
      ],
    },
    {
      id: "simultaneous-equations",
      title: "Simultaneous equations & matrices",
      minutes: 10,
      summary:
        "Joint equilibrium and stiffness both land as systems of equations — solve a 2×2 by elimination or by the matrix inverse, and a 3×3 by elimination.",
      objectives: [
        "Solve a 2×2 system by substitution and by the matrix inverse",
        "Solve a 3×3 system by elimination and check the answer by substitution",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Structures rarely hand you one unknown at a time. A truss joint gives two equilibrium equations in two unknowns; a frame's stiffness method gives as many equations as there are free displacements. The tool for all of them is the same: a system of simultaneous equations, solved by elimination or by matrices — and always checked by putting the answer back in.",
        },
        {
          kind: "math",
          latex: "2x + 3y = 13, \\qquad 5x - y = 7",
          caption: "Two equations, two unknowns — the system this lesson solves.",
        },
        {
          kind: "prose",
          text: "By substitution: from the second equation y = 5x − 7, so 2x + 3(5x − 7) = 13 gives 17x = 34, x = 2, then y = 3. By matrices: the coefficient matrix has determinant 2×(−1) − 3×5 = −17 — non-zero, so exactly one solution exists — and the inverse gives the same x = 2, y = 3. Check both: 2(2) + 3(3) = 13 and 5(2) − 3 = 7. A solution that fails the check is not a solution.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "When there is no solution",
          text: "A zero determinant means the equations are not independent — either no solution exists, or infinitely many do. In a structure that is usually a mechanism: the stiffness matrix is singular exactly when the frame can move without resistance. The determinant is the test, not just a step in the arithmetic.",
        },
        {
          kind: "prose",
          text: "Three equations work the same way, one elimination at a time. For x + y + z = 6, 2x − y + z = 3 and x + 2y − z = 2: eliminate z first (z = 6 − x − y), leaving x − 2y = −3 and 2x + 3y = 8; then y = 2, x = 1 and z = 3. Check all three: 1 + 2 + 3 = 6, 2 − 2 + 3 = 3, 1 + 4 − 3 = 2.",
        },
        {
          kind: "worked",
          example: MATHS_MATRIX_EXAMPLE,
          note: "Engine example — module math.linear_system_2x2 (Kreyszig — Advanced Engineering Mathematics).",
        },
        {
          kind: "checkpoint",
          key: "matrix-x",
          type: "fill-value",
          exampleRef: "maths-matrix",
          stepIndex: 1,
          prompt: "What is x in the system 2x + 3y = 13, 5x − y = 7?",
        },
        {
          kind: "checkpoint",
          key: "matrix-y",
          type: "fill-value",
          exampleRef: "maths-matrix",
          stepIndex: 2,
          prompt: "What is y in the same system?",
        },
      ],
    },
    {
      id: "beam-ode",
      title: "Differential equations: the beam equation",
      minutes: 11,
      summary:
        "EI·y″ = M(x) — integrate twice, fix the constants from the supports, and the deflection falls out.",
      objectives: [
        "Write the beam deflection equation and state its order",
        "Integrate it twice and fix both constants from the boundary conditions",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A differential equation relates a function to its own derivatives — and the beam deflection equation is one: EI·y″ = M(x), where y is the deflection, M(x) the moment at each point, and EI the flexural rigidity. It is second-order (the highest derivative is the second), so integrating twice brings two constants — and the supports supply exactly two conditions to fix them.",
        },
        {
          kind: "math",
          latex: "EI\\,y'' = M(x), \\qquad EI\\,y' = \\int M(x)\\,dx + C_1, \\qquad EI\\,y = \\int\\!\\int M(x)\\,dx\\,dx + C_1 x + C_2",
          caption: "Two integrations, two constants — the boundary conditions fix both.",
        },
        {
          kind: "prose",
          text: "For the 6 m beam, M(x) = 30x − 5x². Integrate once: EI·y′ = 15x² − (5/3)x³ + C₁. Integrate again: EI·y = 5x³ − (5/12)x⁴ + C₁x + C₂. The supports do not settle, so y(0) = 0 gives C₂ = 0, and y(6) = 0 gives 1080 − 540 + 6C₁ = 0, so C₁ = −90 kN·m². At midspan, EI·y = 135 − 33.75 − 270 = −168.75, so with the assumed EI = 20,000 kN·m² the deflection is 0.00844 m — 8.44 mm downward.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Watch the sign — it depends on the convention",
          text: "Here y is measured upward and sagging moment is positive, so the sagging deflection comes out negative: −8.44 mm, i.e. 8.44 mm downward. Flip the convention (y downward) and the same beam gives +8.44 mm. The magnitude is the physics; the sign is the convention — state which one you are using, every time.",
        },
        {
          kind: "prose",
          text: "Check it against the standard formula: δ = 5wL⁴/384EI = 5 × 10 × 6⁴ ÷ (384 × 20,000) = 0.00844 m — the same 8.44 mm. The integration and the closed form agree because they are the same mathematics. The slope at the left support is y′(0) = C₁/EI = −0.0045 rad — small, as the small-deflection assumption requires.",
        },
        {
          kind: "worked",
          example: MATHS_BEAM_ODE_EXAMPLE,
          note: "Engine example — module math.beam_ode. EI = 20,000 kN·m² is assumed for this worked example, not measured.",
        },
        {
          kind: "checkpoint",
          key: "ode-delta",
          type: "fill-value",
          exampleRef: "maths-ode",
          stepIndex: 4,
          prompt: "What is the midspan deflection of the 6 m beam, in mm?",
        },
        {
          kind: "checkpoint",
          key: "ode-setup",
          type: "pick-formula",
          exampleRef: "maths-ode",
          stepIndex: 0,
          prompt: "Which equation is the starting point for the beam deflection?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "maths-diff-poly",
      topic: "differentiation",
      core: true,
      prompt: "The derivative of 5x² with respect to x is:",
      choices: ["5x", "10x", "10", "5x³/3"],
      answer: 1,
      points: 20,
      explanation: "Bring the power down: d/dx(5x²) = 5 × 2x = 10x.",
    },
    {
      id: "maths-dmdx",
      topic: "differentiation",
      core: true,
      mathChoices: true,
      prompt: "For a beam, the shear force V(x) is related to the bending moment M(x) by:",
      choices: ["V = \\frac{dM}{dx}", "V = \\int M\\,dx", "V = \\frac{d^2M}{dx^2}", "V = M \\times x"],
      answer: 0,
      points: 20,
      explanation: "Differentiate the moment once and you get the shear — the slope of the moment diagram IS the shear.",
    },
    {
      id: "maths-mmax-where",
      topic: "differentiation",
      prompt: "On the 6 m beam (w = 10 kN/m), the bending moment is largest at:",
      choices: ["x = 0 m, at the left support", "x = 3 m, midspan", "x = 6 m, at the right support", "x = 1.5 m"],
      answer: 1,
      points: 20,
      explanation: "Maximum where V = 0: 30 − 10x = 0 gives x = 3 m, and M(3) = 45 kN·m.",
    },
    {
      id: "maths-second-deriv",
      topic: "differentiation",
      prompt: "d²M/dx² = −10 kN/m for the 6 m beam. The −10 is:",
      choices: [
        "The shear at midspan",
        "Minus the uniform load w — the second derivative of the moment is minus the load",
        "The maximum moment",
        "The left reaction",
      ],
      answer: 1,
      points: 20,
      explanation: "Differentiate twice: d²M/dx² = −w. The negative sign also confirms the moment is a maximum there.",
    },
    {
      id: "maths-shear-area",
      topic: "integration",
      core: true,
      prompt: "The net area under the shear diagram over the full 6 m span is 0 kN·m. What does that prove?",
      choices: [
        "The beam carries no load",
        "The moment returns to zero at the right support — the beam closes",
        "The reactions are unequal",
        "The maximum moment is zero",
      ],
      answer: 1,
      points: 20,
      explanation: "∫V dx = M(L) − M(0) = 0 − 0 = 0 — the positive and negative shear areas cancel exactly.",
    },
    {
      id: "maths-trap-vs-simp",
      topic: "integration",
      prompt: "The trapezoidal rule gave 175 kN·m² and Simpson's rule 180 kN·m² for the area under the moment diagram. The exact value is 180 kN·m² because:",
      choices: [
        "The trapezoidal rule is always wrong",
        "Simpson's rule integrates a quadratic exactly, and the moment diagram under a UDL is a parabola",
        "The spacing of 1 m was too coarse for the trapezoidal rule only",
        "The moment diagram is a straight line",
      ],
      answer: 1,
      points: 20,
      explanation: "Simpson fits parabolas, not straight lines — and M(x) under a UDL IS a parabola, so it cannot miss.",
    },
    {
      id: "maths-trap-sign",
      topic: "integration",
      prompt: "The trapezoidal estimate (175) came out BELOW the exact area (180). For a sagging (concave-down) curve this is expected, because:",
      choices: [
        "Straight chords sit below a concave-down curve, so the trapezoids miss the bulge",
        "The ordinates were read wrongly",
        "Simpson's rule always overestimates",
        "The spacing was uneven",
      ],
      answer: 0,
      points: 20,
      explanation: "Chords cut across the bulge of a concave-down curve — every trapezoid is slightly short, and the shortfall is the 2.8% error.",
    },
    {
      id: "maths-det",
      topic: "simultaneous-equations",
      core: true,
      mathChoices: true,
      prompt: "The determinant of [[2, 3], [5, −1]] is:",
      choices: ["17", "−17", "13", "−13"],
      answer: 1,
      points: 20,
      explanation: "2×(−1) − 3×5 = −2 − 15 = −17. Non-zero, so the system has exactly one solution.",
    },
    {
      id: "maths-no-solution",
      topic: "simultaneous-equations",
      prompt: "A 2×2 system has a zero determinant. What follows?",
      choices: [
        "It has exactly one solution",
        "It has no solution, or infinitely many — the equations are not independent",
        "The solution is x = 0, y = 0",
        "It must be solved by integration instead",
      ],
      answer: 1,
      points: 20,
      explanation: "Zero determinant means no unique inverse — in a structure, usually a mechanism.",
    },
    {
      id: "maths-3x3-check",
      topic: "simultaneous-equations",
      prompt: "The system x + y + z = 6, 2x − y + z = 3, x + 2y − z = 2 is solved as x = 1, y = 2, z = 3. The check on the second equation is:",
      choices: ["2 − 2 + 3 = 3", "1 + 2 + 3 = 6", "1 + 4 − 3 = 2", "2 + 2 + 3 = 7"],
      answer: 0,
      points: 20,
      explanation: "Put the values back: 2(1) − 2 + 3 = 3. A solution that fails the check is not a solution.",
    },
    {
      id: "maths-ode-order",
      topic: "beam-ode",
      core: true,
      prompt: "The beam equation EI·y″ = M(x) is a differential equation of order:",
      choices: ["First order", "Second order", "Third order", "Fourth order"],
      answer: 1,
      points: 20,
      explanation: "The highest derivative is the second — two integrations, two constants, two boundary conditions.",
    },
    {
      id: "maths-ode-constants",
      topic: "beam-ode",
      prompt: "In the beam deflection solution, the constants C₁ and C₂ are fixed by:",
      choices: [
        "The load intensity w",
        "The boundary conditions — the deflection at the supports",
        "The flexural rigidity EI",
        "The maximum moment",
      ],
      answer: 1,
      points: 20,
      explanation: "y(0) = 0 gives C₂ = 0 and y(6) = 0 gives C₁ = −90 kN·m² — the supports do the fixing.",
    },
    {
      id: "order-maths-ode",
      kind: "order-steps",
      topic: "beam-ode",
      core: true,
      prompt:
        "Solving the beam deflection equation follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: MATHS_BEAM_ODE_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Write the equation, integrate twice, fix the constants from the supports, then evaluate the deflection.",
    },
    {
      id: "graph-beam-midspan",
      kind: "read-graph",
      topic: "differentiation",
      prompt:
        "Read the moment diagram of the engine's 8 m worked beam (w = 10 kN/m, central 40 kN load): what is the bending moment at midspan, x = 4 m? Give your answer in kN·m (within 5%).",
      plot: BEAM_EXAMPLE.plot as PlotSpec,
      expected: 160,
      unit: "kN·m",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The diagram peaks at midspan: M_max = 160 kN·m — wL²/8 = 80 from the UDL plus PL/4 = 80 from the point load.",
    },
    {
      id: "maths-det-num",
      topic: "simultaneous-equations",
      core: true,
      prompt:
        "What is the determinant of [[2, 3], [5, −1]]?",
      choices: ["−17", "17", "13", "−2"],
      answer: 0,
      points: 20,
      explanation:
        "det = 2×(−1) − 3×5 = −2 − 15 = −17 — non-zero, so the system has a unique solution.",
    },
    {
      id: "maths-beam-num",
      topic: "differentiation",
      prompt:
        "A simply supported 6 m beam carries a uniform load w = 10 kN/m. What is its maximum bending moment?",
      choices: ["45 kN·m", "90 kN·m", "22.5 kN·m", "60 kN·m"],
      answer: 0,
      points: 20,
      explanation:
        "M_max = wL²/8 = 10×36/8 = 45 kN·m at midspan — where the shear crosses zero, exactly as dM/dx = V predicts.",
    },
  ],
};
