import type { WorkedExample } from "./types";

/**
 * Verifiable example: solving two equations — elimination and matrices
 * (module math.linear_system_2x2, Kreyszig — Advanced Engineering
 * Mathematics). Every value below is copied from the engine's golden test
 * (services/compute/tests/test_linear_system_2x2.py) so the fallback shows
 * exactly what the live engine returns for the same system.
 *
 * Golden system (2x + 3y = 13, 5x − y = 7):
 *   det A = 2×(−1) − 3×5 = −2 − 15 = −17 (non-zero: one solution)
 *   x = det[[13, 3], [7, −1]] / det A = (−13 − 21) / −17 = 2 (Cramer)
 *   y = 5x − 7 = 3 (substitution from equation (2))
 *   check: 2(2) + 3(3) = 13 and 5(2) − 3 = 7 — both hold.
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const MATHS_MATRIX_ENGINE_EXAMPLE: WorkedExample = {
  title: "Solving two equations — elimination and matrices",
  summary:
    "The system 2x + 3y = 13 and 5x − y = 7, solved by Cramer's rule and by substitution, with both answers checked by putting them back into the original equations. Engine-computed (module math.linear_system_2x2).",
  status: "ok",
  inputs: [
    { label: "Equation (1)", value: "2x + 3y = 13" },
    { label: "Equation (2)", value: "5x − y = 7" },
  ],
  parameters: [
    { symbol: "a_1", name: "Coefficient of x in equation (1)", value: "2", unit: "", role: "given" },
    { symbol: "b_1", name: "Coefficient of y in equation (1)", value: "3", unit: "", role: "given" },
    { symbol: "c_1", name: "Right-hand side of equation (1)", value: "13", unit: "", role: "given" },
    { symbol: "a_2", name: "Coefficient of x in equation (2)", value: "5", unit: "", role: "given" },
    { symbol: "b_2", name: "Coefficient of y in equation (2)", value: "-1", unit: "", role: "given" },
    { symbol: "c_2", name: "Right-hand side of equation (2)", value: "7", unit: "", role: "given" },
    { symbol: "\\det A", name: "Determinant of the coefficient matrix", value: "-17", unit: "", role: "derived" },
    { symbol: "x", name: "First unknown", value: "2", unit: "", role: "derived" },
    { symbol: "y", name: "Second unknown", value: "3", unit: "", role: "derived" },
  ],
  results: [
    { key: "det", symbol: "\\det A", label: "Determinant of the coefficient matrix", value: -17, unit: "", classification: "intermediate" },
    { key: "x_sol", symbol: "x", label: "First unknown", value: 2, unit: "", classification: "result" },
    { key: "y_sol", symbol: "y", label: "Second unknown", value: 3, unit: "", classification: "result" },
  ],
  assumptions: [
    "a unique solution exists exactly when the determinant is not zero",
    "x is found by Cramer's rule; y by substitution from one of the original equations; both are then checked by substitution into both equations",
  ],
  steps: [
    {
      label: "Determinant of the coefficient matrix",
      expression: "\\det A = a_1 b_2 - b_1 a_2",
      substituted: "2 × −1 − 3 × 5 = −2 − 15 = −17",
      value: -17,
      unit: "",
      formulaId: "matrix-determinant",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Non-zero, so the system has exactly one solution.",
    },
    {
      label: "Solve for x (Cramer's rule)",
      expression: "x = \\frac{\\det\\begin{pmatrix}c_1 & b_1\\\\ c_2 & b_2\\end{pmatrix}}{\\det A}",
      substituted: "(13 × −1 − 3 × 7) ÷ −17 = (−13 − 21) ÷ −17 = 2",
      value: 2,
      unit: "",
      formulaId: "cramer-rule",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Or by substitution: rearrange one equation for one unknown, put it in the other, and the same x comes out.",
    },
    {
      label: "Solve for y",
      expression: "y = \\frac{c_2 - a_2 x}{b_2}",
      substituted: "(7 − 5 × 2) ÷ −1 = 3",
      value: 3,
      unit: "",
      formulaId: "matrix-substitute",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Check: 2(2) + 3(3) = 13 and 5(2) − 1(3) = 7 — both original equations hold.",
    },
  ],
  plot: {
    "kind": "linear_system",
    "lines": [
      {
        "eq": 1,
        "x0": -1,
        "y0": 5,
        "x1": 5,
        "y1": 1
      },
      {
        "eq": 2,
        "x0": -1,
        "y0": -12,
        "x1": 5,
        "y1": 18
      }
    ],
    "xSol": 2,
    "ySol": 3,
    "det": -17,
    "xMin": -1,
    "xMax": 5,
    "yMin": -12,
    "yMax": 18
  },
  checks: [
    {
      name: "substitution_check",
      passed: true,
      detail: "x = 2, y = 3 satisfies both equations: 2(2) + 3(3) = 13 and 5(2) − 1(3) = 7.",
    },
  ],
  provenance: {
    moduleKey: "math.linear_system_2x2",
    moduleVersion: "0.1.0",
    formulaId: "cramer-rule",
    formulaLatex: "x = \\frac{\\det\\begin{pmatrix}c_1 & b_1\\\\ c_2 & b_2\\end{pmatrix}}{\\det A}",
    standard: "Kreyszig — Advanced Engineering Mathematics",
  },
};
