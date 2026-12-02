import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the engineering-maths course.
 *
 * There is no engine module for pure mathematics, so these are worked by
 * hand — every number below was checked by hand against the stated inputs
 * (and re-checked with a calculator before authoring). Each example says so
 * in its summary, its assumptions and its provenance: they are teaching
 * calculations, not engine runs. The beam numbers agree with the engine's
 * own beam example where they overlap (a 6 m beam, w = 10 kN/m, R = 30 kN,
 * M_max = 45 kN·m — the same values the beam module returns for those
 * inputs), so the hand work and the engine work meet on the same beam.
 */

export const MATHS_BEAM_CALCULUS_EXAMPLE: WorkedExample = {
  title: "Beam calculus — from load to moment to area",
  summary:
    "A 6 m simply-supported beam under a full-span UDL of 10 kN/m, worked by differentiation and integration: shear from moment, the maximum moment, and the areas under both diagrams. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Span L", value: "6 m" },
    { label: "Uniform load w", value: "10 kN/m (full span)" },
    { label: "Supports", value: "Pin (A) + roller (B)" },
  ],
  parameters: [
    { symbol: "L", name: "Span between supports", value: "6", unit: "m", role: "given" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "R_A", name: "Left support reaction", value: "30", unit: "kN", role: "derived" },
    { symbol: "R_B", name: "Right support reaction", value: "30", unit: "kN", role: "derived" },
    { symbol: "M_{max}", name: "Maximum sagging moment", value: "45", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "R_A", symbol: "R_A", label: "Left reaction", value: 30, unit: "kN", classification: "result" },
    { key: "M_max", symbol: "M_{max}", label: "Max bending moment", value: 45, unit: "kN·m", classification: "result" },
    { key: "area_V", symbol: "\\int V\\,dx", label: "Net area under the shear diagram", value: 0, unit: "kN·m", classification: "result" },
    { key: "area_M", symbol: "\\int M\\,dx", label: "Area under the moment diagram (exact)", value: 180, unit: "kN·m²", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Simply supported (pin + roller), statically determinate; downward load; self-weight excluded.",
    "Sign convention: sagging moment positive, shear positive upward on the left.",
  ],
  steps: [
    {
      label: "Support reaction",
      expression: "R_A = \\frac{wL}{2}",
      substituted: "10 kN/m × 6 m ÷ 2 = 30 kN",
      value: 30,
      unit: "kN",
      formulaId: "beam-reactions",
      note: "Symmetry: the two reactions split the 60 kN total load evenly.",
    },
    {
      label: "Shear at midspan",
      expression: "V(x) = R_A - wx",
      substituted: "V(3) = 30 − 10 × 3 = 0 kN",
      value: 0,
      unit: "kN",
      formulaId: "shear-function",
      note: "Shear is zero where the moment is largest — the derivative test in action.",
    },
    {
      label: "Where the moment is largest",
      expression: "x = \\frac{L}{2}",
      substituted: "6 ÷ 2 = 3 m",
      value: 3,
      unit: "m",
      formulaId: "max-moment-location",
      note: "dM/dx = V = 0 at x = 3 m, so the maximum sits at midspan.",
    },
    {
      label: "Maximum moment",
      expression: "M_{max} = \\frac{wL^2}{8}",
      substituted: "10 × 6² ÷ 8 = 45 kN·m",
      value: 45,
      unit: "kN·m",
      formulaId: "max-moment",
      note: "Check by substitution: M(3) = 30 × 3 − 5 × 3² = 90 − 45 = 45 kN·m.",
    },
    {
      label: "Net area under the shear diagram",
      expression: "\\int_0^L V\\,dx = \\left[30x - 5x^2\\right]_0^6",
      substituted: "(180 − 180) − 0 = 0 kN·m",
      value: 0,
      unit: "kN·m",
      formulaId: "shear-area",
      note: "The positive and negative shear areas cancel exactly — the beam closes.",
    },
    {
      label: "Area under the moment diagram (trapezoidal, h = 1 m)",
      expression: "A \\approx h\\left(\\tfrac12 M_0 + M_1 + \\cdots + M_5 + \\tfrac12 M_6\\right)",
      substituted: "1 × (0 + 25 + 40 + 45 + 40 + 25 + 0) = 175 kN·m²",
      value: 175,
      unit: "kN·m²",
      formulaId: "trapezoidal",
      note: "2.8% below the exact 180 — straight chords sit under a sagging (concave-down) parabola.",
    },
    {
      label: "Area under the moment diagram (Simpson)",
      expression: "A \\approx \\frac{h}{3}\\left(M_0 + 4M_1 + 2M_2 + 4M_3 + 2M_4 + 4M_5 + M_6\\right)",
      substituted: "⅓ × (0 + 100 + 80 + 180 + 80 + 100 + 0) = 180 kN·m²",
      value: 180,
      unit: "kN·m²",
      formulaId: "simpson",
      note: "Exact here — Simpson's rule integrates a quadratic exactly.",
    },
  ],
  checks: [
    {
      name: "Shear area closes",
      passed: true,
      detail: "∫V dx = 0 over the full span — the positive and negative areas cancel.",
    },
    {
      name: "Simpson matches the exact integral",
      passed: true,
      detail: "180 kN·m² by Simpson's rule and by direct integration — a quadratic is integrated exactly.",
    },
  ],
  provenance: {
    moduleKey: "hand.engineering-maths",
    moduleVersion: "1.0",
    formulaId: "beam-calculus",
    formulaLatex: "M_{max} = \\frac{wL^2}{8}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const MATHS_MATRIX_EXAMPLE: WorkedExample = {
  title: "Solving two equations — elimination and matrices",
  summary:
    "The system 2x + 3y = 13 and 5x − y = 7, solved by substitution and by the matrix inverse, with both answers checked by putting them back into the original equations. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Equation (1)", value: "2x + 3y = 13" },
    { label: "Equation (2)", value: "5x − y = 7" },
  ],
  parameters: [
    { symbol: "x", name: "First unknown", value: "2", unit: "", role: "derived" },
    { symbol: "y", name: "Second unknown", value: "3", unit: "", role: "derived" },
    { symbol: "\\det A", name: "Determinant of the coefficient matrix", value: "−17", unit: "", role: "derived" },
  ],
  results: [
    { key: "x", symbol: "x", label: "First unknown", value: 2, unit: "", classification: "result" },
    { key: "y", symbol: "y", label: "Second unknown", value: 3, unit: "", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "A unique solution exists exactly when the determinant is not zero.",
  ],
  steps: [
    {
      label: "Determinant of the coefficient matrix",
      expression: "\\det A = 2(-1) - 3(5)",
      substituted: "−2 − 15 = −17",
      value: -17,
      unit: "",
      formulaId: "matrix-determinant",
      note: "Non-zero, so the system has exactly one solution.",
    },
    {
      label: "Solve for x (Cramer's rule)",
      expression: "x = \\frac{\\det\\begin{pmatrix}13 & 3\\\\ 7 & -1\\end{pmatrix}}{\\det A}",
      substituted: "(13 × −1 − 3 × 7) ÷ −17 = (−13 − 21) ÷ −17 = 2",
      value: 2,
      unit: "",
      formulaId: "matrix-solve",
      note: "Or by substitution: y = 5x − 7, so 2x + 3(5x − 7) = 13 gives 17x = 34.",
    },
    {
      label: "Solve for y",
      expression: "y = 5x - 7",
      substituted: "5 × 2 − 7 = 3",
      value: 3,
      unit: "",
      formulaId: "matrix-solve",
      note: "Check: 2(2) + 3(3) = 13 and 5(2) − 3 = 7 — both original equations hold.",
    },
  ],
  checks: [
    {
      name: "Substitution check",
      passed: true,
      detail: "x = 2, y = 3 satisfies both equations: 4 + 9 = 13 and 10 − 3 = 7.",
    },
  ],
  provenance: {
    moduleKey: "hand.engineering-maths",
    moduleVersion: "1.0",
    formulaId: "matrix-solve",
    formulaLatex: "x = A^{-1}b",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const MATHS_BEAM_ODE_EXAMPLE: WorkedExample = {
  title: "The beam equation — integrating to the deflection",
  summary:
    "The same 6 m beam, solved as a differential equation: EI·y″ = M(x), integrated twice, constants fixed by the supports, giving the midspan deflection 8.44 mm for an assumed EI of 20,000 kN·m². Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Span L", value: "6 m" },
    { label: "Uniform load w", value: "10 kN/m (full span)" },
    { label: "Flexural rigidity EI", value: "20,000 kN·m² (assumed for this worked example)" },
    { label: "Supports", value: "Pin (A) + roller (B) — deflection zero at both ends" },
  ],
  parameters: [
    { symbol: "L", name: "Span between supports", value: "6", unit: "m", role: "given" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "EI", name: "Flexural rigidity (assumed)", value: "20000", unit: "kN·m²", role: "given" },
    { symbol: "C_1", name: "First integration constant", value: "−90", unit: "kN·m²", role: "derived" },
    { symbol: "\\delta_{mid}", name: "Midspan deflection (downward)", value: "8.44", unit: "mm", role: "derived" },
  ],
  results: [
    { key: "delta_mid", symbol: "\\delta_{mid}", label: "Midspan deflection", value: 8.44, unit: "mm", classification: "result" },
    { key: "slope_A", symbol: "y'(0)", label: "Slope at the left support", value: -0.0045, unit: "rad", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Small deflections; prismatic, linear-elastic beam; EI constant along the span.",
    "Sign convention: y measured upward, sagging moment positive — so the sagging deflection comes out negative (downward 8.44 mm).",
    "EI = 20,000 kN·m² is assumed for this worked example, not measured.",
  ],
  steps: [
    {
      label: "The beam equation",
      expression: "EI\\,y'' = M(x) = 30x - 5x^2",
      substituted: "M(x) = 30x − 5x² kN·m from the calculus lesson",
      formulaId: "beam-ode-setup",
      note: "Second-order: two integrations, two constants, two boundary conditions.",
    },
    {
      label: "First integration — the slope",
      expression: "EI\\,y' = 15x^2 - \\tfrac53 x^3 + C_1",
      substituted: "∫(30x − 5x²)dx = 15x² − (5/3)x³ + C₁",
      formulaId: "beam-ode-slope",
      note: "One constant of integration appears; the supports will fix it.",
    },
    {
      label: "Second integration — the deflection",
      expression: "EI\\,y = 5x^3 - \\tfrac{5}{12}x^4 + C_1 x + C_2",
      substituted: "∫(15x² − (5/3)x³ + C₁)dx = 5x³ − (5/12)x⁴ + C₁x + C₂",
      formulaId: "beam-ode-deflection",
      note: "Two constants now — one per integration.",
    },
    {
      label: "Constants from the boundary conditions",
      expression: "y(0) = 0,\\quad y(6) = 0",
      substituted: "y(0) = 0 gives C₂ = 0; y(6) = 0 gives 1080 − 540 + 6C₁ = 0, so C₁ = −90 kN·m²",
      value: -90,
      unit: "kN·m²",
      formulaId: "beam-ode-constants",
      note: "The supports do not settle — that is what fixes both constants.",
    },
    {
      label: "Midspan deflection",
      expression: "\\delta_{mid} = \\frac{168.75}{EI}",
      substituted: "168.75 ÷ 20,000 = 0.00844 m = 8.44 mm downward",
      value: 8.44,
      unit: "mm",
      formulaId: "beam-ode-value",
      note: "Check: 5wL⁴/384EI = 5 × 10 × 6⁴ ÷ (384 × 20,000) = 0.00844 m — the same answer by the standard formula.",
    },
  ],
  checks: [
    {
      name: "Matches the standard deflection formula",
      passed: true,
      detail: "5wL⁴/384EI gives 8.44 mm — the integration and the closed form agree.",
    },
    {
      name: "Deflection zero at both supports",
      passed: true,
      detail: "y(0) = y(6) = 0 by construction — the boundary conditions hold.",
    },
  ],
  provenance: {
    moduleKey: "hand.engineering-maths",
    moduleVersion: "1.0",
    formulaId: "beam-ode",
    formulaLatex: "EI\\,y'' = M(x)",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
