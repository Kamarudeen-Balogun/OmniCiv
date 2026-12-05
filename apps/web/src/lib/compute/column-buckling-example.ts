import type { WorkedExample } from "./types";

/**
 * Verifiable examples for module struct.column_buckling (v0.2.0). Every value
 * below is copied from the engine's golden tests
 * (services/compute/tests/test_column_buckling.py) so each fallback shows exactly
 * what the live engine returns for the same column.
 *
 * The module now spans three generalization axes, all defaulting to the original
 * ideal-Euler path (which the goldens still pin byte-for-byte):
 *   • method  — euler (ideal elastic) · ec3 (BS EN 1993-1-1 §6.3.1) · aisc (AISC 360 §E3)
 *   • section — custom (I & A direct) · rectangular · solid/hollow circular
 *   • solve_for — capacity (load at a given length) · max_length (design inverse)
 *
 * Three examples are exported: the flagship Euler load, the EC3 design buckling
 * resistance, and the AISC 360 §E3 design compressive strength — all for the same
 * 100×100 mm solid steel column so a learner reads the three answers side by side.
 */

/**
 * Ideal Euler branch, sampled 0.05 → 2.50 in λ̄ (50 points): χ = 1/λ̄² capped at
 * the plot ceiling 1.5. Identical for every run of this column, so it is shared
 * by all three examples rather than repeated. Copied verbatim from the engine.
 */
const EULER_BRANCH: { x: number; y: number }[] = [
  { x: 0.05, y: 1.5 }, { x: 0.1, y: 1.5 }, { x: 0.15, y: 1.5 }, { x: 0.2, y: 1.5 },
  { x: 0.25, y: 1.5 }, { x: 0.3, y: 1.5 }, { x: 0.35, y: 1.5 }, { x: 0.4, y: 1.5 },
  { x: 0.45, y: 1.5 }, { x: 0.5, y: 1.5 }, { x: 0.55, y: 1.5 }, { x: 0.6, y: 1.5 },
  { x: 0.65, y: 1.5 }, { x: 0.7, y: 1.5 }, { x: 0.75, y: 1.5 }, { x: 0.8, y: 1.5 },
  { x: 0.85, y: 1.3841 }, { x: 0.9, y: 1.2346 }, { x: 0.95, y: 1.108 }, { x: 1.0, y: 1.0 },
  { x: 1.05, y: 0.907 }, { x: 1.1, y: 0.8264 }, { x: 1.15, y: 0.7561 }, { x: 1.2, y: 0.6944 },
  { x: 1.25, y: 0.64 }, { x: 1.3, y: 0.5917 }, { x: 1.35, y: 0.5487 }, { x: 1.4, y: 0.5102 },
  { x: 1.45, y: 0.4756 }, { x: 1.5, y: 0.4444 }, { x: 1.55, y: 0.4162 }, { x: 1.6, y: 0.3906 },
  { x: 1.65, y: 0.3673 }, { x: 1.7, y: 0.346 }, { x: 1.75, y: 0.3265 }, { x: 1.8, y: 0.3086 },
  { x: 1.85, y: 0.2922 }, { x: 1.9, y: 0.277 }, { x: 1.95, y: 0.263 }, { x: 2.0, y: 0.25 },
  { x: 2.05, y: 0.238 }, { x: 2.1, y: 0.2268 }, { x: 2.15, y: 0.2163 }, { x: 2.2, y: 0.2066 },
  { x: 2.25, y: 0.1975 }, { x: 2.3, y: 0.189 }, { x: 2.35, y: 0.1811 }, { x: 2.4, y: 0.1736 },
  { x: 2.45, y: 0.1666 }, { x: 2.5, y: 0.16 },
];

/** EC3 curve c (α = 0.49) reduction χ over the same 0.05 → 2.50 λ̄ sweep. */
const EC3_CURVE_C: { x: number; y: number }[] = [
  { x: 0.05, y: 1.0 }, { x: 0.1, y: 1.0 }, { x: 0.15, y: 1.0 }, { x: 0.2, y: 1.0 },
  { x: 0.25, y: 0.9746 }, { x: 0.3, y: 0.9491 }, { x: 0.35, y: 0.9235 }, { x: 0.4, y: 0.8973 },
  { x: 0.45, y: 0.8705 }, { x: 0.5, y: 0.843 }, { x: 0.55, y: 0.8146 }, { x: 0.6, y: 0.7854 },
  { x: 0.65, y: 0.7554 }, { x: 0.7, y: 0.7247 }, { x: 0.75, y: 0.6935 }, { x: 0.8, y: 0.6622 },
  { x: 0.85, y: 0.6308 }, { x: 0.9, y: 0.5998 }, { x: 0.95, y: 0.5695 }, { x: 1.0, y: 0.5399 },
  { x: 1.05, y: 0.5115 }, { x: 1.1, y: 0.4842 }, { x: 1.15, y: 0.4583 }, { x: 1.2, y: 0.4338 },
  { x: 1.25, y: 0.4106 }, { x: 1.3, y: 0.3888 }, { x: 1.35, y: 0.3684 }, { x: 1.4, y: 0.3492 },
  { x: 1.45, y: 0.3313 }, { x: 1.5, y: 0.3145 }, { x: 1.55, y: 0.2989 }, { x: 1.6, y: 0.2842 },
  { x: 1.65, y: 0.2705 }, { x: 1.7, y: 0.2577 }, { x: 1.75, y: 0.2457 }, { x: 1.8, y: 0.2345 },
  { x: 1.85, y: 0.224 }, { x: 1.9, y: 0.2141 }, { x: 1.95, y: 0.2049 }, { x: 2.0, y: 0.1962 },
  { x: 2.05, y: 0.188 }, { x: 2.1, y: 0.1803 }, { x: 2.15, y: 0.1731 }, { x: 2.2, y: 0.1662 },
  { x: 2.25, y: 0.1598 }, { x: 2.3, y: 0.1537 }, { x: 2.35, y: 0.148 }, { x: 2.4, y: 0.1425 },
  { x: 2.45, y: 0.1374 }, { x: 2.5, y: 0.1325 },
];

/** AISC 360 §E3 nominal F_cr/F_y over the same 0.05 → 2.50 λ̄ sweep. */
const AISC_CURVE: { x: number; y: number }[] = [
  { x: 0.05, y: 0.999 }, { x: 0.1, y: 0.9958 }, { x: 0.15, y: 0.9906 }, { x: 0.2, y: 0.9834 },
  { x: 0.25, y: 0.9742 }, { x: 0.3, y: 0.963 }, { x: 0.35, y: 0.95 }, { x: 0.4, y: 0.9352 },
  { x: 0.45, y: 0.9187 }, { x: 0.5, y: 0.9007 }, { x: 0.55, y: 0.8811 }, { x: 0.6, y: 0.8601 },
  { x: 0.65, y: 0.8379 }, { x: 0.7, y: 0.8146 }, { x: 0.75, y: 0.7902 }, { x: 0.8, y: 0.765 },
  { x: 0.85, y: 0.739 }, { x: 0.9, y: 0.7125 }, { x: 0.95, y: 0.6854 }, { x: 1.0, y: 0.658 },
  { x: 1.05, y: 0.6304 }, { x: 1.1, y: 0.6026 }, { x: 1.15, y: 0.5749 }, { x: 1.2, y: 0.5473 },
  { x: 1.25, y: 0.52 }, { x: 1.3, y: 0.4929 }, { x: 1.35, y: 0.4664 }, { x: 1.4, y: 0.4403 },
  { x: 1.45, y: 0.4148 }, { x: 1.5, y: 0.3899 }, { x: 1.55, y: 0.365 }, { x: 1.6, y: 0.3426 },
  { x: 1.65, y: 0.3221 }, { x: 1.7, y: 0.3035 }, { x: 1.75, y: 0.2864 }, { x: 1.8, y: 0.2707 },
  { x: 1.85, y: 0.2562 }, { x: 1.9, y: 0.2429 }, { x: 1.95, y: 0.2306 }, { x: 2.0, y: 0.2193 },
  { x: 2.05, y: 0.2087 }, { x: 2.1, y: 0.1989 }, { x: 2.15, y: 0.1897 }, { x: 2.2, y: 0.1812 },
  { x: 2.25, y: 0.1732 }, { x: 2.3, y: 0.1658 }, { x: 2.35, y: 0.1588 }, { x: 2.4, y: 0.1523 },
  { x: 2.45, y: 0.1461 }, { x: 2.5, y: 0.1403 },
];

/**
 * EULER — elastic critical (Euler) buckling load of an ideal axially loaded
 * column (Euler theory / BS EN 1993-1-1).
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
 * The slenderness curve places this column at (λ̄ = 1.227, χ = 1/λ̄² = 0.665) on
 * the ideal Euler branch — the ceiling the EC3 and AISC examples reduce below.
 */
export const COLUMN_BUCKLING_EXAMPLE: WorkedExample = {
  title: "Column buckling (Euler critical load)",
  summary:
    "Finds the elastic critical (Euler) buckling load of an ideal axially loaded column: the effective length K·L captures the end restraints, the radius of gyration and slenderness follow from the section, and P_cr = π²EI/L_e² gives the critical load and stress. When a yield strength is supplied it reports whether the column is slender enough for elastic buckling to govern, or short enough that it squashes first.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Euler (ideal elastic critical load)" },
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
  // Slenderness curve: this column sits at (λ̄ = 1.227, χ = 0.665) on the ideal
  // Euler branch — no code reduction (pure elastic theory), so codeCurve is null.
  plot: {
    kind: "column_curve",
    title: "Reduction χ vs non-dimensional slenderness λ̄",
    curve: "euler",
    normalized: true,
    xLabel: "non-dimensional slenderness λ̄",
    yLabel: "reduction χ = N / N_pl",
    eulerCurve: EULER_BRANCH,
    codeCurve: null,
    yieldCut: 1.0,
    marker: { x: 1.227, y: 0.6646, label: "this column" },
    shape: "custom",
    diameter: null,
  },
  checks: [
    { name: "effective_length_positive", passed: true, detail: "effective length must be positive" },
    { name: "radius_positive", passed: true, detail: "radius of gyration must be positive" },
    { name: "critical_load_positive", passed: true, detail: "P_cr must be ≥ 0 (got 1827.7)" },
    { name: "critical_stress_consistent", passed: true, detail: "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree" },
    { name: "euler_elastic_valid", passed: true, detail: "σ_cr = 182.8 MPa ≤ f_y = 275 MPa — elastic buckling governs" },
  ],
  provenance: {
    moduleKey: "struct.column_buckling",
    moduleVersion: "0.2.0",
    formulaId: "critical_load",
    formulaLatex: "P_{cr} = \\dfrac{\\pi^2\\,E\\,I}{L_e^2}",
    standard: "BS EN 1993-1-1:2005, §6.3",
  },
};

/**
 * EC3 — design buckling resistance N_b,Rd of the SAME column to BS EN 1993-1-1
 * §6.3.1. The Euler load (N_cr = 1827.70 kN) is only the ideal ceiling; the real
 * design resistance folds in imperfections and yielding through the reduction χ:
 *   N_pl = A·f_y = 10 000·275   = 2750.0 kN
 *   λ̄   = √(N_pl/N_cr)          = √(2750.0/1827.70) = 1.227
 *   curve c → α = 0.49
 *   Φ    = 0.5[1 + 0.49(1.227−0.2) + 1.227²] = 1.5038
 *   χ    = 1/(Φ + √(Φ²−λ̄²))    = 0.4213   (≤ 1)
 *   N_b,Rd = χ·A·f_y/γ_M1       = 0.4213·2750.0/1.0 = 1158.46 kN
 * So the code resistance is 1158.5 kN — 63 % of the ideal Euler load — and the
 * curve marker drops from the Euler branch (0.665) onto the EC3 curve (0.421).
 */
export const COLUMN_BUCKLING_EC3_EXAMPLE: WorkedExample = {
  title: "Column buckling — EC3 design resistance (BS EN 1993-1-1 §6.3.1)",
  summary:
    "Takes the same 100×100 solid steel column and returns its real design buckling resistance N_b,Rd to Eurocode 3. The Euler critical load fixes the non-dimensional slenderness λ̄; buckling curve c gives the imperfection factor α; and the reduction factor χ folds imperfections and yielding into N_b,Rd = χ·A·f_y/γ_M1 — well below the ideal elastic load. The slenderness curve shows this column sitting on the EC3 reduction curve, tucked under both the Euler branch and the yield cap χ = 1.",
  status: "ok",
  inputs: [
    { label: "Method", value: "EC3 §6.3.1 (design buckling resistance)" },
    { label: "Modulus of elasticity E", value: "200 GPa (steel)" },
    { label: "Second moment of area I", value: "8 333 333.33 mm⁴ (100×100 solid)" },
    { label: "Cross-sectional area A", value: "10 000 mm²" },
    { label: "Unbraced length L", value: "3000 mm" },
    { label: "End restraint", value: "Pinned–pinned (K = 1.0)" },
    { label: "Yield strength f_y", value: "275 MPa" },
    { label: "Buckling curve", value: "c (α = 0.49)" },
    { label: "Partial factor γ_M1", value: "1.0" },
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
    { symbol: "\\bar{\\lambda}", name: "Non-dimensional slenderness", value: "1.227", unit: "", role: "derived" },
    { symbol: "\\chi", name: "Reduction factor (curve c)", value: "0.4213", unit: "", role: "derived" },
    { symbol: "\\gamma_{M1}", name: "Partial factor", value: "1", unit: "", role: "given" },
    { symbol: "N_{b,Rd}", name: "Design buckling resistance", value: "1158.46", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "N_b_Rd", symbol: "N_{b,Rd}", label: "Design buckling resistance", value: 1158.46, unit: "kN", classification: "result" },
    { key: "chi", symbol: "\\chi", label: "Buckling reduction factor", value: 0.4213, unit: "", classification: "result" },
    { key: "lambda_bar", symbol: "\\bar{\\lambda}", label: "Non-dimensional slenderness", value: 1.227, unit: "", classification: "result" },
    { key: "P_cr", symbol: "N_{cr}", label: "Elastic critical (Euler) load", value: 1827.7, unit: "kN", classification: "intermediate" },
    { key: "lambda", symbol: "\\lambda", label: "Slenderness ratio", value: 103.92, unit: "", classification: "intermediate" },
    { key: "L_e", symbol: "L_e", label: "Effective length", value: 3000.0, unit: "mm", classification: "intermediate" },
    { key: "r", symbol: "r", label: "Radius of gyration", value: 28.868, unit: "mm", classification: "intermediate" },
  ],
  assumptions: [
    "ideal Euler column: initially straight, prismatic, axially and concentrically loaded",
    "linear-elastic material up to buckling (the code methods add the imperfection/yield reduction on top)",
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
      label: "Non-dimensional slenderness",
      expression: "\\bar{\\lambda} = \\sqrt{\\dfrac{A\\,f_y}{N_{cr}}} = \\sqrt{\\dfrac{N_{pl}}{N_{cr}}}",
      substituted: "N_pl = A·f_y = 10000·275 = 2750.0 kN;  N_cr = 1827.70 kN;  λ̄ = √(2750.0/1827.70) = 1.227",
      value: 1.227,
      unit: null,
      formulaId: "ec3_lambda_bar",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Imperfection factor Φ (curve c, α = 0.49)",
      expression: "\\Phi = 0.5\\left[1 + \\alpha(\\bar{\\lambda}-0.2) + \\bar{\\lambda}^2\\right]",
      substituted: "Φ = 0.5[1 + 0.49(1.227−0.2) + 1.227²] = 1.5038",
      value: 1.5038,
      unit: null,
      formulaId: "ec3_phi",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Reduction factor χ",
      expression: "\\chi = \\dfrac{1}{\\Phi + \\sqrt{\\Phi^2 - \\bar{\\lambda}^2}} \\le 1",
      substituted: "χ = 1/(1.5038 + √(1.5038²−1.227²)) = 0.4213",
      value: 0.4213,
      unit: null,
      formulaId: "ec3_chi",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
    {
      label: "Design buckling resistance",
      expression: "N_{b,Rd} = \\dfrac{\\chi\\,A\\,f_y}{\\gamma_{M1}}",
      substituted: "N_b,Rd = 0.4213·2750.0/1 = 1158.46 kN",
      value: 1158.46,
      unit: "kN",
      formulaId: "ec3_nbrd",
      citation: "BS EN 1993-1-1:2005, §6.3",
    },
  ],
  // Slenderness curve: the EC3 reduction curve (solid), tucked under the faint
  // dashed Euler branch and the yield cap χ = 1, with this column marked at
  // (λ̄ = 1.227, χ = 0.421) — the design point.
  plot: {
    kind: "column_curve",
    title: "Reduction χ vs non-dimensional slenderness λ̄",
    curve: "ec3",
    normalized: true,
    xLabel: "non-dimensional slenderness λ̄",
    yLabel: "reduction χ = N / N_pl",
    eulerCurve: EULER_BRANCH,
    codeCurve: EC3_CURVE_C,
    yieldCut: 1.0,
    marker: { x: 1.227, y: 0.4213, label: "this column" },
    shape: "custom",
    diameter: null,
  },
  checks: [
    { name: "effective_length_positive", passed: true, detail: "effective length must be positive" },
    { name: "radius_positive", passed: true, detail: "radius of gyration must be positive" },
    { name: "critical_load_positive", passed: true, detail: "P_cr must be ≥ 0 (got 1827.7)" },
    { name: "critical_stress_consistent", passed: true, detail: "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree" },
    { name: "buckling_resistance_positive", passed: true, detail: "N_b,Rd must be ≥ 0 (got 1158.5)" },
  ],
  provenance: {
    moduleKey: "struct.column_buckling",
    moduleVersion: "0.2.0",
    formulaId: "ec3_nbrd",
    formulaLatex: "N_{b,Rd} = \\dfrac{\\chi\\,A\\,f_y}{\\gamma_{M1}}",
    standard: "BS EN 1993-1-1:2005, §6.3",
  },
};

/**
 * AISC — design compressive strength φ_c·P_n of the SAME column to AISC 360 §E3
 * (LRFD). The elastic buckling stress F_e comes from the slenderness; because
 * L_e/r = 103.92 ≤ 4.71√(E/F_y) = 127.02 the column is INELASTIC, so the
 * transition (0.658^…) formula governs:
 *   F_e  = π²E/(L_e/r)²         = 182.77 MPa
 *   F_cr = 0.658^(F_y/F_e)·F_y  = 0.658^(275/182.77)·275 = 146.50 MPa
 *   P_n  = F_cr·A_g             = 146.50·10 000/10³ = 1464.98 kN
 *   φ_c·P_n = 0.90·P_n          = 1318.48 kN
 * The AISC nominal curve F_cr/F_y = 146.50/275 = 0.533 places the marker between
 * the Euler branch and the EC3 curve — the same column, three code answers.
 */
export const COLUMN_BUCKLING_AISC_EXAMPLE: WorkedExample = {
  title: "Column buckling — AISC 360 §E3 design strength (LRFD)",
  summary:
    "Takes the same 100×100 solid steel column and returns its design compressive strength φ_c·P_n to AISC 360 §E3. The slenderness L_e/r is compared against the 4.71√(E/F_y) limit to pick the inelastic (0.658^…) or elastic (0.877 F_e) branch; here the column is inelastic, so F_cr = 0.658^(F_y/F_e)·F_y, P_n = F_cr·A_g, and φ_c·P_n applies the LRFD resistance factor 0.90. P_n is reported too, so an ASD check is just P_n/Ω_c. The slenderness curve marks this column on the AISC nominal curve.",
  status: "ok",
  inputs: [
    { label: "Method", value: "AISC 360 §E3 (LRFD design strength)" },
    { label: "Modulus of elasticity E", value: "200 GPa (steel)" },
    { label: "Second moment of area I", value: "8 333 333.33 mm⁴ (100×100 solid)" },
    { label: "Cross-sectional area A", value: "10 000 mm²" },
    { label: "Unbraced length L", value: "3000 mm" },
    { label: "End restraint", value: "Pinned–pinned (K = 1.0)" },
    { label: "Yield strength F_y", value: "275 MPa" },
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
    { symbol: "F_{cr}", name: "Critical stress", value: "146.50", unit: "MPa", role: "derived" },
    { symbol: "P_n", name: "Nominal compressive strength", value: "1464.98", unit: "kN", role: "derived" },
    { symbol: "\\phi_c P_n", name: "Design compressive strength (LRFD)", value: "1318.48", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "phi_Pn", symbol: "\\phi_c P_n", label: "Design compressive strength (LRFD)", value: 1318.48, unit: "kN", classification: "result" },
    { key: "P_n", symbol: "P_n", label: "Nominal compressive strength", value: 1464.98, unit: "kN", classification: "result" },
    { key: "F_cr", symbol: "F_{cr}", label: "Critical stress", value: 146.5, unit: "MPa", classification: "result" },
    { key: "lambda", symbol: "\\lambda", label: "Slenderness ratio", value: 103.92, unit: "", classification: "intermediate" },
    { key: "L_e", symbol: "L_e", label: "Effective length", value: 3000.0, unit: "mm", classification: "intermediate" },
    { key: "r", symbol: "r", label: "Radius of gyration", value: 28.868, unit: "mm", classification: "intermediate" },
  ],
  assumptions: [
    "ideal Euler column: initially straight, prismatic, axially and concentrically loaded",
    "linear-elastic material up to buckling (the code methods add the imperfection/yield reduction on top)",
    "effective length from the AISC recommended design K (Table C-A-7.1) for the stated end restraints",
    "buckling about the axis of the supplied second moment of area I",
  ],
  steps: [
    {
      label: "Effective length",
      expression: "L_e = K\\,L",
      substituted: "L_e = 1·3000 = 3000.0 mm  (pinned–pinned, K = 1; theoretical and design K agree for pinned ends)",
      value: 3000.0,
      unit: "mm",
      formulaId: "effective_length",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Radius of gyration",
      expression: "r = \\sqrt{\\dfrac{I}{A}}",
      substituted: "r = √(8.33333e+06/10000) = 28.868 mm",
      value: 28.868,
      unit: "mm",
      formulaId: "radius_of_gyration",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Slenderness ratio",
      expression: "\\lambda = \\dfrac{L_e}{r}",
      substituted: "λ = 3000.0/28.868 = 103.92",
      value: 103.92,
      unit: null,
      formulaId: "slenderness",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Euler critical buckling load",
      expression: "P_{cr} = \\dfrac{\\pi^2\\,E\\,I}{L_e^2}",
      substituted: "P_cr = π²·200·8.33333e+06/3000.0² = 1827.70 kN",
      value: 1827.7,
      unit: "kN",
      formulaId: "critical_load",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Critical (Euler) stress",
      expression: "\\sigma_{cr} = \\dfrac{P_{cr}}{A}",
      substituted: "σ_cr = 1827.70×10³/10000 = 182.77 MPa",
      value: 182.77,
      unit: "MPa",
      formulaId: "critical_stress",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Critical stress — cross-check via slenderness",
      expression: "\\sigma_{cr} = \\dfrac{\\pi^2 E}{\\lambda^2}",
      substituted: "σ_cr = π²·200000/103.92² = 182.77 MPa  (agrees with P_cr/A)",
      value: 182.77,
      unit: "MPa",
      formulaId: "critical_stress",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Elastic buckling stress",
      expression: "F_e = \\dfrac{\\pi^2 E}{(L_e/r)^2}",
      substituted: "F_e = π²·200000/103.92² = 182.77 MPa",
      value: 182.77,
      unit: "MPa",
      formulaId: "aisc_fe",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Critical stress (AISC 360 §E3)",
      expression: "F_{cr} = \\left[0.658^{\\,F_y/F_e}\\right] F_y",
      substituted: "F_cr = 0.658^(275/182.77)·275 = 146.50 MPa  (λ = 103.92 ≤ 4.71√(E/F_y) = 127.02 → inelastic)",
      value: 146.5,
      unit: "MPa",
      formulaId: "aisc_fcr",
      citation: "AISC 360-16, §E3",
    },
    {
      label: "Nominal & design compressive strength (LRFD)",
      expression: "P_n = F_{cr} A_g,\\qquad \\phi_c P_n\\ \\ (\\phi_c = 0.90)",
      substituted: "P_n = 146.50·10000/10³ = 1464.98 kN;  φ_c·P_n = 0.90·1464.98 = 1318.48 kN",
      value: 1318.48,
      unit: "kN",
      formulaId: "aisc_phi_pn",
      citation: "AISC 360-16, §E3",
    },
  ],
  // Slenderness curve: the AISC nominal curve (solid), under the faint dashed
  // Euler branch and the yield cap χ = 1, with this column marked at its nominal
  // reduction F_cr/F_y = 0.533 (λ̄ = 1.227).
  plot: {
    kind: "column_curve",
    title: "Reduction χ vs non-dimensional slenderness λ̄",
    curve: "aisc",
    normalized: true,
    xLabel: "non-dimensional slenderness λ̄",
    yLabel: "reduction χ = N / N_pl",
    eulerCurve: EULER_BRANCH,
    codeCurve: AISC_CURVE,
    yieldCut: 1.0,
    marker: { x: 1.227, y: 0.5327, label: "this column" },
    shape: "custom",
    diameter: null,
  },
  checks: [
    { name: "effective_length_positive", passed: true, detail: "effective length must be positive" },
    { name: "radius_positive", passed: true, detail: "radius of gyration must be positive" },
    { name: "critical_load_positive", passed: true, detail: "P_cr must be ≥ 0 (got 1827.7)" },
    { name: "critical_stress_consistent", passed: true, detail: "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree" },
    { name: "design_strength_positive", passed: true, detail: "phi_Pn must be ≥ 0 (got 1318.5)" },
  ],
  provenance: {
    moduleKey: "struct.column_buckling",
    moduleVersion: "0.2.0",
    formulaId: "aisc_phi_pn",
    formulaLatex: "P_n = F_{cr} A_g,\\quad \\phi_c P_n\\ (\\phi_c = 0.90)",
    standard: "AISC 360-16, §E3",
  },
};
