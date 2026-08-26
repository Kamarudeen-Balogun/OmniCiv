import type { WorkedExample } from "./types";

/**
 * Flagship verifiable example: consolidated-undrained (CU) triaxial with pore-
 * pressure measurement → BOTH the effective (φ′, c′) and total (φ_cu, c_cu)
 * Mohr-Coulomb envelopes (module geotech.triaxial). Every value below is copied
 * from the engine's golden test (services/compute/tests/test_triaxial.py) so the
 * UI demonstrates real, hand-checkable output — not mock data. The operator
 * enters only RAW bench readings; the engine derives every intermediate.
 *
 *   Specimen geometry D₀ = 50 mm, L₀ = 100 mm; proving ring C = 2.5 N/div.
 *   A₀ = π·50²/4 = 1963.50 mm².
 *   Test 1: σ₃ = 160, R = 180, ΔL = 5, u = 60
 *     εₐ = 0.0500 → A_c = 2066.84 mm²; P = 450 N; q = 217.72; σ₁ = 377.72;
 *     effective σ₃′ = 100, σ₁′ = 317.72
 *   Test 2: σ₃ = 300, R = 305, ΔL = 8, u = 100
 *     εₐ = 0.0800 → A_c = 2134.23 mm²; P = 762.5 N; q = 357.27; σ₁ = 657.27;
 *     effective σ₃′ = 200, σ₁′ = 557.27
 *   Effective fit (s′,t): slope 0.4110, a 23.02 → φ′ = 24.27°, c′ = 25.26 kPa
 *   Total     fit (s ,t): slope 0.3326, a 19.43 → φ_cu = 19.43°, c_cu = 20.61 kPa
 */
export const TRIAXIAL_EXAMPLE: WorkedExample = {
  title: "Triaxial shear strength (CU)",
  summary:
    "Two consolidated-undrained triaxial specimens, reduced from raw bench readings, fit to BOTH the effective and total Mohr-Coulomb failure envelopes with pore-pressure measured at failure.",
  status: "ok",
  inputs: [
    { label: "Specimen — initial Ø / length", value: "D₀ = 50 mm · L₀ = 100 mm" },
    { label: "Proving-ring calibration C", value: "2.5 N/div" },
    { label: "Specimen 1 — σ₃ / R / ΔL / u", value: "σ₃ 160 kPa · R 180 div · ΔL 5 mm · u 60 kPa" },
    { label: "Specimen 2 — σ₃ / R / ΔL / u", value: "σ₃ 300 kPa · R 305 div · ΔL 8 mm · u 100 kPa" },
  ],
  parameters: [
    { symbol: "D_0", name: "Initial specimen diameter", value: "50", unit: "mm", role: "given" },
    { symbol: "L_0", name: "Initial specimen length", value: "100", unit: "mm", role: "given" },
    { symbol: "C", name: "Proving-ring calibration", value: "2.5", unit: "N/div", role: "given" },
    { symbol: "\\sigma_3", name: "Cell (confining) pressure — total", value: "160, 300", unit: "kPa", role: "given" },
    { symbol: "R", name: "Proving-ring reading at failure", value: "180, 305", unit: "div", role: "given" },
    { symbol: "\\Delta L", name: "Axial deformation at failure", value: "5, 8", unit: "mm", role: "given" },
    { symbol: "u", name: "Pore-water pressure at failure", value: "60, 100", unit: "kPa", role: "given" },
    { symbol: "A_0", name: "Initial area, πD₀²/4", value: "1963.50", unit: "mm²", role: "derived" },
    { symbol: "\\varepsilon_a", name: "Axial strain at failure", value: "5.00, 8.00", unit: "%", role: "derived" },
    { symbol: "A_c", name: "Corrected area, A₀/(1−εₐ)", value: "2066.8, 2134.2", unit: "mm²", role: "derived" },
    { symbol: "P", name: "Deviator (axial) force, R·C", value: "450.0, 762.5", unit: "N", role: "derived" },
    { symbol: "q", name: "Deviator stress at failure, P/A_c", value: "217.7, 357.3", unit: "kPa", role: "derived" },
    { symbol: "\\sigma_1", name: "Major principal stress — total, σ₃+q", value: "377.7, 657.3", unit: "kPa", role: "derived" },
    { symbol: "\\sigma_3'", name: "Minor principal stress — effective, σ₃−u", value: "100.0, 200.0", unit: "kPa", role: "derived" },
    { symbol: "\\sigma_1'", name: "Major principal stress — effective, σ₁−u", value: "317.7, 557.3", unit: "kPa", role: "derived" },
    { symbol: "t", name: "Max shear, ½(σ₁−σ₃)", value: "108.9, 178.6", unit: "kPa", role: "derived" },
    { symbol: "s'", name: "Effective mean stress, ½(σ₁′+σ₃′)", value: "208.9, 378.6", unit: "kPa", role: "derived" },
    { symbol: "s", name: "Total mean stress, ½(σ₁+σ₃)", value: "268.9, 478.6", unit: "kPa", role: "derived" },
    { symbol: "\\varphi'", name: "Effective friction angle", value: "24.27", unit: "°", role: "derived" },
    { symbol: "c'", name: "Effective cohesion", value: "25.26", unit: "kPa", role: "derived" },
    { symbol: "\\varphi_{cu}", name: "Total (CU) friction angle", value: "19.43", unit: "°", role: "derived" },
    { symbol: "c_{cu}", name: "Total (CU) cohesion", value: "20.61", unit: "kPa", role: "derived" },
  ],
  results: [
    { key: "phi_prime", symbol: "φ′", label: "Effective friction angle", value: 24.27, unit: "°", classification: "result" },
    { key: "c_prime", symbol: "c′", label: "Effective cohesion", value: 25.26, unit: "kPa", classification: "result" },
    { key: "phi_cu", symbol: "φ_cu", label: "Total (CU) friction angle", value: 19.43, unit: "°", classification: "result" },
    { key: "c_cu", symbol: "c_cu", label: "Total (CU) cohesion", value: 20.61, unit: "kPa", classification: "result" },
  ],
  assumptions: [
    "consolidated-undrained (CU) shear with pore-pressure measurement",
    "saturated specimen (B ≈ 1)",
    "right-cylinder area correction, A_c = A₀/(1 − εₐ)",
    "linear Mohr-Coulomb failure envelope",
  ],
  steps: [
    {
      label: "Initial specimen area",
      expression: "A_0 = \\dfrac{\\pi D_0^2}{4}",
      substituted: "A₀ = π·(50)²/4 = 1963.50 mm²",
      value: 1963.5,
      unit: "mm²",
      formulaId: "specimen_initial_area",
      citation: "BS 1377-8, cl. 4.2",
    },
    // ── Specimen 1 reduction ─────────────────────────────────────────────
    {
      label: "Axial strain at failure (specimen 1)",
      expression: "\\varepsilon_a = \\dfrac{\\Delta L}{L_0}",
      substituted: "εₐ = 5/100 = 0.0500 (5.00 %)",
      value: 0.05,
      unit: null,
      formulaId: "axial_strain",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Corrected area (specimen 1)",
      expression: "A_c = \\dfrac{A_0}{1 - \\varepsilon_a}",
      substituted: "A_c = 1963.50/(1 − 0.0500) = 2066.84 mm²",
      value: 2066.84,
      unit: "mm²",
      formulaId: "corrected_area",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Deviator force (specimen 1)",
      expression: "P = R\\,C",
      substituted: "P = 180 × 2.5 = 450.00 N",
      value: 450,
      unit: "N",
      formulaId: "deviator_force_proving_ring",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Deviator stress (specimen 1)",
      expression: "q = \\dfrac{P}{A_c}",
      substituted: "q = 450.00/2066.84 × 1000 = 217.72 kPa",
      value: 217.72,
      unit: "kPa",
      formulaId: "deviator_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Major principal stress (specimen 1)",
      expression: "\\sigma_1 = \\sigma_3 + q",
      substituted: "σ₁ = 160 + 217.72 = 377.72 kPa",
      value: 377.72,
      unit: "kPa",
      formulaId: "major_principal_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective principal stresses (specimen 1)",
      expression: "\\sigma_3' = \\sigma_3 - u, \\quad \\sigma_1' = \\sigma_1 - u",
      substituted: "σ₃′ = 160 − 60 = 100.00 kPa;  σ₁′ = 377.72 − 60 = 317.72 kPa",
      value: 100,
      unit: "kPa",
      formulaId: "effective_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    // ── Specimen 2 reduction ─────────────────────────────────────────────
    {
      label: "Axial strain at failure (specimen 2)",
      expression: "\\varepsilon_a = \\dfrac{\\Delta L}{L_0}",
      substituted: "εₐ = 8/100 = 0.0800 (8.00 %)",
      value: 0.08,
      unit: null,
      formulaId: "axial_strain",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Corrected area (specimen 2)",
      expression: "A_c = \\dfrac{A_0}{1 - \\varepsilon_a}",
      substituted: "A_c = 1963.50/(1 − 0.0800) = 2134.23 mm²",
      value: 2134.23,
      unit: "mm²",
      formulaId: "corrected_area",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Deviator force (specimen 2)",
      expression: "P = R\\,C",
      substituted: "P = 305 × 2.5 = 762.50 N",
      value: 762.5,
      unit: "N",
      formulaId: "deviator_force_proving_ring",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Deviator stress (specimen 2)",
      expression: "q = \\dfrac{P}{A_c}",
      substituted: "q = 762.50/2134.23 × 1000 = 357.27 kPa",
      value: 357.27,
      unit: "kPa",
      formulaId: "deviator_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Major principal stress (specimen 2)",
      expression: "\\sigma_1 = \\sigma_3 + q",
      substituted: "σ₁ = 300 + 357.27 = 657.27 kPa",
      value: 657.27,
      unit: "kPa",
      formulaId: "major_principal_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective principal stresses (specimen 2)",
      expression: "\\sigma_3' = \\sigma_3 - u, \\quad \\sigma_1' = \\sigma_1 - u",
      substituted: "σ₃′ = 300 − 100 = 200.00 kPa;  σ₁′ = 657.27 − 100 = 557.27 kPa",
      value: 200,
      unit: "kPa",
      formulaId: "effective_stress",
      citation: "BS 1377-8, cl. 4.2",
    },
    // ── Effective-stress envelope (headline φ′, c′) ──────────────────────
    {
      label: "Effective failure envelope fit",
      expression: "t = a + s'\\,\\tan\\alpha",
      substituted: "least-squares over 2 effective points → slope tan(α) = 0.4110, intercept a = 23.0239 kPa",
      value: null,
      unit: null,
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective friction angle",
      expression: "\\varphi' = \\arcsin(\\tan\\alpha)",
      substituted: "φ′ = arcsin(0.4110) = 24.27°",
      value: 24.27,
      unit: "deg",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective cohesion",
      expression: "c' = \\dfrac{a}{\\cos\\varphi'}",
      substituted: "c′ = 23.0239/cos(24.27°) = 25.26 kPa",
      value: 25.26,
      unit: "kPa",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    // ── Total-stress envelope (φ_cu, c_cu) ───────────────────────────────
    {
      label: "Total-stress envelope fit",
      expression: "t = a + s\\,\\tan\\alpha",
      substituted: "least-squares over 2 total points → slope tan(α) = 0.3326, intercept a = 19.4348 kPa",
      value: null,
      unit: null,
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Total (CU) friction angle",
      expression: "\\varphi_{cu} = \\arcsin(\\tan\\alpha)",
      substituted: "φ_cu = arcsin(0.3326) = 19.43°",
      value: 19.43,
      unit: "deg",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Total (CU) cohesion",
      expression: "c_{cu} = \\dfrac{a}{\\cos\\varphi_{cu}}",
      substituted: "c_cu = 19.4348/cos(19.43°) = 20.61 kPa",
      value: 20.61,
      unit: "kPa",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
  ],
  plot: {
    kind: "mohr_circles",
    unit: "kPa",
    // Primary layer = effective stress (the headline φ′, c′).
    circles: [
      { sigma3: 100, sigma1: 317.72, label: "Test 1" },
      { sigma3: 200, sigma1: 557.27, label: "Test 2" },
    ],
    phi: 24.27,
    cohesion: 25.26,
    primaryLabel: "Effective (σ′)",
    // Secondary layer = total stress (φ_cu, c_cu).
    totalCircles: [
      { sigma3: 160, sigma1: 377.72, label: "Test 1" },
      { sigma3: 300, sigma1: 657.27, label: "Test 2" },
    ],
    phiTotal: 19.43,
    cohesionTotal: 20.61,
    secondaryLabel: "Total (σ)",
  },
  checks: [
    { name: "strain_valid[0]", passed: true, detail: "0 ≤ εₐ < 1 (specimen 1)" },
    { name: "deviator_positive[0]", passed: true, detail: "deviator q > 0 (specimen 1)" },
    { name: "eff_sigma3_positive[0]", passed: true, detail: "σ₃′ > 0 (specimen 1)" },
    { name: "strain_valid[1]", passed: true, detail: "0 ≤ εₐ < 1 (specimen 2)" },
    { name: "deviator_positive[1]", passed: true, detail: "deviator q > 0 (specimen 2)" },
    { name: "eff_sigma3_positive[1]", passed: true, detail: "σ₃′ > 0 (specimen 2)" },
    { name: "eff_slope_lt_1", passed: true, detail: "tan(α) < 1 for a real φ′" },
    { name: "phi_prime_range", passed: true, detail: "φ′ within 0–90°" },
    { name: "c_prime_non_negative", passed: true, detail: "c′ ≥ 0" },
    { name: "phi_cu_range", passed: true, detail: "φ_cu within 0–90°" },
    { name: "c_cu_non_negative", passed: true, detail: "c_cu ≥ 0" },
    { name: "effective_ge_total_phi", passed: true, detail: "φ′ ≥ φ_cu (positive failure pore pressure flattens the total envelope)" },
  ],
  provenance: {
    moduleKey: "geotech.triaxial",
    moduleVersion: "0.2.0",
    formulaId: "mohr_coulomb_shear",
    formulaLatex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
    standard: "BS 1377-8, cl. 4.2",
  },
};
