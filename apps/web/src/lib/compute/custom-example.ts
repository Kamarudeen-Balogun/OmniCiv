import type { WorkedExample } from "./types";

/**
 * Fallback worked example for custom.formula — the engine's own output for
 * the sample definition (services/compute/tests/test_custom_formula.py):
 *
 *   w = 10 kN/m, L = 8 m
 *   M = w·L²/8 = 10·64/8 = 80 kN·m
 *   V = w·L/2 = 40 kN
 *   check: M ≤ 100 kN·m — passes
 *
 * Real, hand-checkable data, not mock — copied verbatim from the engine run
 * (input_hash sha256:9267c6eea996301f563bd639a7e979ccc5df4ce6397d9e0bb4d9084fca621502).
 * Shown only when the engine is unreachable; a live run replaces it.
 */
export const CUSTOM_FORMULA_EXAMPLE: WorkedExample = {
  title: "Custom calculation — beam moment (wL²/8)",
  summary:
    "A user-defined formula evaluated by the engine: uniform load and span in, maximum moment and shear out, with the units checked at every step. This worked example is the sample definition — a simply-supported beam under a uniform load.",
  status: "ok",
  inputs: [
    { label: "Uniform load w", value: "10 kN/m" },
    { label: "Span L", value: "8 m" },
  ],
  parameters: [
    { symbol: "w", name: "Uniform load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "L", name: "Span", value: "8", unit: "m", role: "given" },
    { symbol: "M", name: "Maximum moment", value: "80", unit: "kN*m", role: "derived" },
    { symbol: "V", name: "Maximum shear", value: "40", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "M", symbol: "M", label: "Maximum moment", value: 80, unit: "kN*m", classification: "result" },
    { key: "V", symbol: "V", label: "Maximum shear", value: 40, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "Custom formula — the expressions and units are the author's. The engine checks arithmetic and dimensions only; it does not judge whether the formula is the right engineering.",
  ],
  steps: [
    {
      label: "Maximum moment",
      expression: "w * L ** 2 / 8",
      substituted: "10 kN/m × 8 m ^ 2 ÷ 8 = 80 kN⋅m",
      value: 80,
      unit: "kN*m",
      formulaId: "custom_formula",
    },
    {
      label: "Maximum shear",
      expression: "w * L / 2",
      substituted: "10 kN/m × 8 m ÷ 2 = 40 kN",
      value: 40,
      unit: "kN",
      formulaId: "custom_formula",
    },
  ],
  checks: [
    {
      name: "Moment within capacity",
      passed: true,
      detail: "80 kN⋅m ≤ 100 kN⋅m — M must not exceed 100 kN·m",
    },
  ],
  provenance: {
    moduleKey: "custom.formula",
    moduleVersion: "0.1.0",
    formulaId: "custom_formula",
    formulaLatex: "M = \\frac{w\\,L^2}{8}",
    standard: "Custom formula (author-defined)",
  },
};
