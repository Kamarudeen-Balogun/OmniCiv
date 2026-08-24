import type { WorkedExample } from "./types";

/**
 * Flagship verifiable example: consolidated-drained triaxial → Mohr-Coulomb
 * shear strength (module geotech.triaxial). Every value below is copied from
 * the engine's golden test (services/compute/tests/test_triaxial.py) so the UI
 * demonstrates real, hand-checkable output — not mock data.
 *
 *   Test 1: σ₃ = 100 kPa, σ₁f = 320 kPa  → s = 210, t = 110
 *   Test 2: σ₃ = 200 kPa, σ₁f = 560 kPa  → s = 380, t = 180
 *   Fit:    t = a + s·tan(α)  → tan(α) = 0.4118, a = 23.5294 kPa
 *   φ′ = arcsin(0.4118) = 24.32°     c′ = 23.5294 / cos(24.32°) = 25.82 kPa
 */
export const TRIAXIAL_EXAMPLE: WorkedExample = {
  title: "Triaxial shear strength (CD)",
  summary:
    "Two consolidated-drained triaxial specimens fit to a Mohr-Coulomb failure envelope to recover the effective friction angle and cohesion.",
  status: "ok",
  inputs: [
    { label: "Test 1 — confining σ₃", value: "100 kPa" },
    { label: "Test 1 — failure σ₁", value: "320 kPa" },
    { label: "Test 2 — confining σ₃", value: "200 kPa" },
    { label: "Test 2 — failure σ₁", value: "560 kPa" },
    { label: "Drainage", value: "Drained (effective stress)" },
  ],
  parameters: [
    { symbol: "\\sigma_3", name: "Confining (cell) pressure", value: "100, 200", unit: "kPa", role: "given" },
    { symbol: "\\sigma_1", name: "Major principal stress at failure", value: "320, 560", unit: "kPa", role: "given" },
    { symbol: "s", name: "Mean stress, ½(σ₁+σ₃)", value: "210, 380", unit: "kPa", role: "derived" },
    { symbol: "t", name: "Max shear stress, ½(σ₁−σ₃)", value: "110, 180", unit: "kPa", role: "derived" },
    { symbol: "a", name: "Kf-line intercept", value: "23.53", unit: "kPa", role: "derived" },
    { symbol: "\\varphi'", name: "Effective friction angle", value: "24.32", unit: "°", role: "derived" },
    { symbol: "c'", name: "Effective cohesion", value: "25.82", unit: "kPa", role: "derived" },
  ],
  results: [
    {
      key: "phi_prime",
      symbol: "φ′",
      label: "Effective friction angle",
      value: 24.32,
      unit: "°",
      classification: "result",
    },
    {
      key: "c_prime",
      symbol: "c′",
      label: "Effective cohesion",
      value: 25.82,
      unit: "kPa",
      classification: "result",
    },
  ],
  assumptions: [
    "drained (effective-stress) conditions",
    "saturated specimen",
    "linear Mohr-Coulomb failure envelope",
  ],
  steps: [
    {
      label: "Stress point (test 1)",
      expression: "s = \\dfrac{\\sigma_1 + \\sigma_3}{2}, \\quad t = \\dfrac{\\sigma_1 - \\sigma_3}{2}",
      substituted: "s = (320 + 100)/2 = 210 kPa;  t = (320 − 100)/2 = 110 kPa",
      value: 110,
      unit: "kPa",
    },
    {
      label: "Stress point (test 2)",
      expression: "s = \\dfrac{\\sigma_1 + \\sigma_3}{2}, \\quad t = \\dfrac{\\sigma_1 - \\sigma_3}{2}",
      substituted: "s = (560 + 200)/2 = 380 kPa;  t = (560 − 200)/2 = 180 kPa",
      value: 180,
      unit: "kPa",
    },
    {
      label: "Failure envelope fit",
      expression: "t = a + s\\,\\tan\\alpha",
      substituted:
        "least-squares fit over 2 points → slope tan(α) = 0.4118, intercept a = 23.5294 kPa",
      value: null,
      unit: null,
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective friction angle",
      expression: "\\varphi' = \\arcsin(\\tan\\alpha)",
      substituted: "φ′ = arcsin(0.4118)",
      value: 24.32,
      unit: "deg",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
    {
      label: "Effective cohesion",
      expression: "c' = \\dfrac{a}{\\cos\\varphi'}",
      substituted: "c′ = 23.5294 / cos(24.32°)",
      value: 25.82,
      unit: "kPa",
      formulaId: "mohr_coulomb_shear",
      citation: "BS 1377-8, cl. 4.2",
    },
  ],
  plot: {
    kind: "mohr_circles",
    unit: "kPa",
    circles: [
      { sigma3: 100, sigma1: 320, label: "Test 1" },
      { sigma3: 200, sigma1: 560, label: "Test 2" },
    ],
    phi: 24.32,
    cohesion: 25.82,
  },
  checks: [
    { name: "sigma1_ge_sigma3[0]", passed: true, detail: "σ₁ ≥ σ₃ (test 1)" },
    { name: "sigma1_ge_sigma3[1]", passed: true, detail: "σ₁ ≥ σ₃ (test 2)" },
    { name: "slope_lt_1", passed: true, detail: "tan(α) must be < 1 for a real φ′" },
    { name: "phi_range", passed: true, detail: "φ′ within 0–90°" },
    { name: "cohesion_non_negative", passed: true, detail: "c′ ≥ 0" },
  ],
  provenance: {
    moduleKey: "geotech.triaxial",
    moduleVersion: "0.1.0",
    formulaId: "mohr_coulomb_shear",
    formulaLatex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
    standard: "BS 1377-8, cl. 4.2",
  },
};
