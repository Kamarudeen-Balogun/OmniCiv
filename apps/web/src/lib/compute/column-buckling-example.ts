import type { WorkedExample } from "./types";

/**
 * Verifiable example: elastic critical (Euler) buckling load of an axially
 * loaded column (module struct.column_buckling; Euler theory / BS EN 1993-1-1).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_column_buckling.py) so the fallback shows exactly
 * what the live engine returns for the same column.
 *
 * Golden column — 100×100 mm solid steel, pinned–pinned, L = 3000 mm:
 *   A   = 100·100              = 10 000 mm²
 *   I   = 100·100³/12          = 8 333 333.33 mm⁴
 *   L_e = K·L = 1.0·3000       = 3000 mm
 *   r   = √(I/A) = √833.333     = 28.868 mm
 *   λ   = L_e/r = 3000/28.868   = 103.92        (λ² = 10 800 exactly)
 *   P_cr = π²·E·I/L_e²          = 1827.70 kN
 *   σ_cr = P_cr/A              = 182.77 MPa
 *   cross-check σ_cr = π²·E/λ²  = 182.77 MPa ✓
 * With f_y = 275 MPa: σ_cr 182.77 ≤ 275 ⇒ slender, elastic (Euler) buckling governs.
 */
export const COLUMN_BUCKLING_EXAMPLE: WorkedExample = {
  title: "Column buckling (Euler critical load)",
  summary:
    "Finds the elastic critical (Euler) buckling load of an ideal axially loaded column: the effective length K·L captures the end restraints, the radius of gyration and slenderness follow from the section, and P_cr = π²EI/L_e² gives the critical load and stress. When a yield strength is supplied it reports whether the column is slender enough for elastic buckling to govern, or short enough that it squashes first.",
  status: "ok",
  inputs: [
    { label: "Modulus of elasticity E", value: "200 GPa (steel)" },
    { label: "Second moment of area I", value: "8 333 333.33 mm⁴ (100×100 solid)" },
    { label: "Cross-sectional area A", value: "10 000 mm²" },
    { label: "Unbraced length L", value: "3000 mm" },
    { label: "End restraint", value: "Pinned–pinned (K = 1.0)" },
    { label: "Yield strength f_y", value: "275 MPa" },
  ],
  parameters: [
    { symbol: "E", name: "Modulus of elasticity", value: "200", unit: "GPa", role: "given" },
    { symbol: "I", name: "Second moment of area (buckling axis)", value: "8.33333e+06", unit: "mm⁴", role: "given" },
    { symbol: "A", name: "Cross-sectional area", value: "10000", unit: "mm²", role: "given" },
    { symbol: "L", name: "Unbraced length", value: "3000", unit: "mm", role: "given" },
    { symbol: "K", name: "Effective-length factor (pinned–pinned)", value: "1", unit: "", role: "given" },
    { symbol: "L_e", name: "Effective length", value: "3000.0", unit: "mm", role: "derived" },
    { symbol: "r", name: "Radius of gyration", value: "28.868", unit: "mm", role: "derived" },
    { symbol: "\\lambda", name: "Slenderness ratio", value: "103.92", unit: "", role: "derived" },
    { symbol: "P_{cr}", name: "Euler critical load", value: "1827.70", unit: "kN", role: "derived" },
    { symbol: "\\sigma_{cr}", name: "Critical stress", value: "182.77", unit: "MPa", role: "derived" },
    { symbol: "f_y", name: "Yield strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "\\lambda_1", name: "Limiting slenderness", value: "84.72", unit: "", role: "derived" },
  ],
  results: [
    { key: "P_cr", symbol: "P_{cr}", label: "Euler critical buckling load", value: 1827.7, unit: "kN", classification: "result" },
    { key: "sigma_cr", symbol: "\\sigma_{cr}", label: "Critical (Euler) stress", value: 182.77, unit: "MPa", classification: "result" },
    { key: "lambda", symbol: "\\lambda", label: "Slenderness ratio", value: 103.92, unit: "", classification: "result" },
    { key: "L_e", symbol: "L_e", label: "Effective length", value: 3000.0, unit: "mm", classification: "intermediate" },
    { key: "r", symbol: "r", label: "Radius of gyration", value: 28.868, unit: "mm", classification: "intermediate" },
  ],
  assumptions: [
    "ideal Euler column: initially straight, prismatic, axially and concentrically loaded",
    "linear-elastic material up to buckling (no yielding, no residual stresses)",
    "effective length from the theoretical K for the stated end restraints",
    "buckling about the axis of the supplied second moment of area I",
  ],
  steps: [
    {
      label: "Effective length",
      expression: "L_e = K\\,L",
      substituted: "L_e = 1·3000 = 3000.0 mm  (pinned–pinned, K = 1)",
      value: 3000.0,
      unit: "mm",
      formulaId: "effective_length",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Radius of gyration",
      expression: "r = \\sqrt{\\dfrac{I}{A}}",
      substituted: "r = √(8.33333e+06/10000) = 28.868 mm",
      value: 28.868,
      unit: "mm",
      formulaId: "radius_of_gyration",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Slenderness ratio",
      expression: "\\lambda = \\dfrac{L_e}{r}",
      substituted: "λ = 3000.0/28.868 = 103.92",
      value: 103.92,
      unit: null,
      formulaId: "slenderness",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Euler critical buckling load",
      expression: "P_{cr} = \\dfrac{\\pi^2\\,E\\,I}{L_e^2}",
      substituted: "P_cr = π²·200·8.33333e+06/3000.0² = 1827.70 kN",
      value: 1827.7,
      unit: "kN",
      formulaId: "critical_load",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Critical (Euler) stress",
      expression: "\\sigma_{cr} = \\dfrac{P_{cr}}{A}",
      substituted: "σ_cr = 1827.70×10³/10000 = 182.77 MPa",
      value: 182.77,
      unit: "MPa",
      formulaId: "critical_stress",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Critical stress — cross-check via slenderness",
      expression: "\\sigma_{cr} = \\dfrac{\\pi^2 E}{\\lambda^2}",
      substituted: "σ_cr = π²·200000/103.92² = 182.77 MPa  (agrees with P_cr/A)",
      value: 182.77,
      unit: "MPa",
      formulaId: "critical_stress",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Limiting slenderness & buckling mode",
      expression: "\\lambda_1 = \\pi\\sqrt{\\dfrac{E}{f_y}}",
      substituted: "λ₁ = π·√(200000/275) = 84.72;  λ = 103.92 ≥ λ₁ → slender: elastic (Euler) buckling governs",
      value: 84.72,
      unit: null,
      formulaId: "limiting_slenderness",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
  ],
  // No diagram for this module — the worked derivation of L_e, r, λ, P_cr and
  // σ_cr in the steps above carries every number; a slenderness curve is a later add.
  plot: null,
  checks: [
    { name: "effective_length_positive", passed: true, detail: "effective length must be positive" },
    { name: "radius_positive", passed: true, detail: "radius of gyration must be positive" },
    { name: "critical_load_positive", passed: true, detail: "P_cr must be ≥ 0 (got 1827.7045186471432)" },
    { name: "critical_stress_consistent", passed: true, detail: "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree" },
    { name: "euler_elastic_valid", passed: true, detail: "σ_cr = 182.8 MPa ≤ f_y = 275 MPa — elastic buckling governs" },
  ],
  provenance: {
    moduleKey: "struct.column_buckling",
    moduleVersion: "0.1.0",
    formulaId: "critical_load",
    formulaLatex: "P_{cr} = \\dfrac{\\pi^2\\,E\\,I}{L_e^2}",
    standard: "BS EN 1993-1-1:2005, §6.3",
  },
};
