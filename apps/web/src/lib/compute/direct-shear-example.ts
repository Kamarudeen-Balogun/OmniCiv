import type { WorkedExample } from "./types";

/**
 * Verifiable example: direct shear box → Mohr–Coulomb strength envelope
 * (module geotech.direct_shear). Every value below is copied from the engine's
 * golden test (services/compute/tests/test_direct_shear.py) so the fallback
 * shows exactly what the live engine returns for the same inputs.
 *
 * Entered as RAW bench readings — the operator supplies the applied normal load
 * N and the peak proving-ring reading R per specimen, plus the box side L and the
 * ring calibration C; the engine reduces them to (σₙ, τ), showing every step:
 *
 *   A = L² = 60² = 3600 mm²
 *   σₙ = N/A,  F = R·C,  τ = F/A     (1 N/mm² = 1000 kPa)
 *
 * The four specimens land exactly on τ = 15 + 0.5·σₙ (kPa), so the least-squares
 * fit is exact and both parameters are verifiable by hand:
 *
 *   slope m = 0.5  → φ′ = arctan(0.5) = 26.565° ≈ 26.57°
 *   intercept b    → c′ = 15.0 kPa
 *   R² = 1 − 0/12500 = 1.0000  (perfect fit; mean τ = 140, ΣΔ² = 12500)
 */
export const DIRECT_SHEAR_EXAMPLE: WorkedExample = {
  title: "Direct shear box (φ′, c′ envelope)",
  summary:
    "Reduces the raw bench readings (normal load N and peak proving-ring reading R on a box of side L with ring calibration C) to normal and shear stresses, fits the Mohr–Coulomb failure envelope τ = c′ + σₙ·tan φ′ to the peak stresses by least squares, and reads the angle of shearing resistance off the slope and the cohesion off the intercept.",
  status: "ok",
  inputs: [
    { label: "Shear-box side L", value: "60 mm (A = L² = 3600 mm²)" },
    { label: "Proving-ring calibration C", value: "1.8 N/div" },
    { label: "Specimen 1 — normal load / ring", value: "360 N · R = 130 div" },
    { label: "Specimen 2 — normal load / ring", value: "720 N · R = 230 div" },
    { label: "Specimen 3 — normal load / ring", value: "1080 N · R = 330 div" },
    { label: "Specimen 4 — normal load / ring", value: "1440 N · R = 430 div" },
  ],
  parameters: [
    { symbol: "L", name: "Shear-box side length", value: "60", unit: "mm", role: "given" },
    { symbol: "C", name: "Proving-ring calibration", value: "1.8", unit: "N/div", role: "given" },
    { symbol: "N", name: "Normal load (per specimen)", value: "360, 720, 1080, 1440", unit: "N", role: "given" },
    { symbol: "R", name: "Proving-ring reading at failure (per specimen)", value: "130, 230, 330, 430", unit: "div", role: "given" },
    { symbol: "A", name: "Shear-box plan area", value: "3600.0", unit: "mm²", role: "derived" },
    { symbol: "\\sigma_n", name: "Normal stress (per specimen)", value: "100, 200, 300, 400", unit: "kPa", role: "derived" },
    { symbol: "\\tau", name: "Peak shear stress at failure (per specimen)", value: "65, 115, 165, 215", unit: "kPa", role: "derived" },
    { symbol: "m", name: "Envelope slope (tan φ′)", value: "0.50000", unit: "", role: "derived" },
    { symbol: "\\varphi'", name: "Angle of shearing resistance", value: "26.57", unit: "°", role: "derived" },
    { symbol: "c'", name: "Cohesion intercept", value: "15.000", unit: "kPa", role: "derived" },
    { symbol: "R^2", name: "Coefficient of determination", value: "1.0000", unit: "", role: "derived" },
  ],
  results: [
    { key: "phi", symbol: "\\varphi'", label: "Angle of shearing resistance", value: 26.57, unit: "°", classification: "result" },
    { key: "c", symbol: "c'", label: "Cohesion intercept", value: 15.0, unit: "kPa", classification: "result" },
    { key: "R2", symbol: "R^2", label: "Envelope goodness of fit", value: 1.0, unit: "", classification: "intermediate" },
  ],
  assumptions: [
    "square shear box, so the plan area A = L²",
    "linear proving-ring calibration (shear force F = R·C)",
    "peak (not residual) shear strength",
    "linear Mohr–Coulomb envelope over the tested stress range",
    "drained conditions (effective-stress parameters φ′, c′)",
  ],
  steps: [
    {
      label: "Shear-box plan area",
      expression: "A = L^2",
      substituted: "A = (60)^2 = 3600.0 mm²",
      value: 3600.0,
      unit: "mm²",
      formulaId: "shear_box_area",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 1: normal stress",
      expression: "\\sigma_n = \\dfrac{N}{A}",
      substituted: "σₙ = 360 / 3600.0 = 0.1 N/mm² = 100.00 kPa",
      value: 100.0,
      unit: "kPa",
      formulaId: "normal_stress_from_load",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 1: shear force at failure",
      expression: "F = R\\,C",
      substituted: "F = 130 × 1.8 = 234.00 N",
      value: 234.0,
      unit: "N",
      formulaId: "shear_force_proving_ring",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 1: peak shear stress",
      expression: "\\tau = \\dfrac{F}{A}",
      substituted: "τ = 234.00 / 3600.0 = 0.065 N/mm² = 65.00 kPa",
      value: 65.0,
      unit: "kPa",
      formulaId: "shear_stress_from_force",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 2: normal stress",
      expression: "\\sigma_n = \\dfrac{N}{A}",
      substituted: "σₙ = 720 / 3600.0 = 0.2 N/mm² = 200.00 kPa",
      value: 200.0,
      unit: "kPa",
      formulaId: "normal_stress_from_load",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 2: shear force at failure",
      expression: "F = R\\,C",
      substituted: "F = 230 × 1.8 = 414.00 N",
      value: 414.0,
      unit: "N",
      formulaId: "shear_force_proving_ring",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 2: peak shear stress",
      expression: "\\tau = \\dfrac{F}{A}",
      substituted: "τ = 414.00 / 3600.0 = 0.115 N/mm² = 115.00 kPa",
      value: 115.0,
      unit: "kPa",
      formulaId: "shear_stress_from_force",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 3: normal stress",
      expression: "\\sigma_n = \\dfrac{N}{A}",
      substituted: "σₙ = 1080 / 3600.0 = 0.3 N/mm² = 300.00 kPa",
      value: 300.0,
      unit: "kPa",
      formulaId: "normal_stress_from_load",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 3: shear force at failure",
      expression: "F = R\\,C",
      substituted: "F = 330 × 1.8 = 594.00 N",
      value: 594.0,
      unit: "N",
      formulaId: "shear_force_proving_ring",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 3: peak shear stress",
      expression: "\\tau = \\dfrac{F}{A}",
      substituted: "τ = 594.00 / 3600.0 = 0.165 N/mm² = 165.00 kPa",
      value: 165.0,
      unit: "kPa",
      formulaId: "shear_stress_from_force",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 4: normal stress",
      expression: "\\sigma_n = \\dfrac{N}{A}",
      substituted: "σₙ = 1440 / 3600.0 = 0.4 N/mm² = 400.00 kPa",
      value: 400.0,
      unit: "kPa",
      formulaId: "normal_stress_from_load",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 4: shear force at failure",
      expression: "F = R\\,C",
      substituted: "F = 430 × 1.8 = 774.00 N",
      value: 774.0,
      unit: "N",
      formulaId: "shear_force_proving_ring",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Specimen 4: peak shear stress",
      expression: "\\tau = \\dfrac{F}{A}",
      substituted: "τ = 774.00 / 3600.0 = 0.215 N/mm² = 215.00 kPa",
      value: 215.0,
      unit: "kPa",
      formulaId: "shear_stress_from_force",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Fit the Mohr–Coulomb failure envelope (least squares)",
      expression: "\\tau = m\\,\\sigma_n + b",
      substituted: "fit over 4 specimens → m = 0.50000, b = 15.000 kPa",
      value: null,
      unit: null,
      formulaId: "coulomb_envelope",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Effective angle of shearing resistance",
      expression: "\\varphi' = \\arctan(m)",
      substituted: "φ′ = arctan(0.50000) = 26.57 °",
      value: 26.57,
      unit: "°",
      formulaId: "friction_angle",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Cohesion intercept",
      expression: "c' = b = \\tau\\big|_{\\sigma_n = 0}",
      substituted: "c′ = 15.000 kPa",
      value: 15.0,
      unit: "kPa",
      formulaId: "cohesion_intercept",
      citation: "BS 1377-7:1990, cl. 5",
    },
    {
      label: "Goodness of fit of the envelope",
      expression: "R^2 = 1 - \\dfrac{\\sum (\\tau_i - \\hat\\tau_i)^2}{\\sum (\\tau_i - \\bar\\tau)^2}",
      substituted: "R² = 1 − 0.0000/12500.0000 = 1.0000",
      value: 1.0,
      unit: null,
      formulaId: "coulomb_envelope",
      citation: "BS 1377-7:1990, cl. 5",
    },
  ],
  plot: {
    kind: "shear_envelope",
    unit: "kPa",
    points: [
      { sigma: 100, tau: 65 },
      { sigma: 200, tau: 115 },
      { sigma: 300, tau: 165 },
      { sigma: 400, tau: 215 },
    ],
    fit: { slope: 0.5, intercept: 15 },
  },
  checks: [
    { name: "area_positive", passed: true, detail: "shear-box area must be positive" },
    { name: "slope_positive", passed: true, detail: "envelope slope tan φ′ must be > 0" },
    { name: "phi_physical", passed: true, detail: "φ′ within a typical soil range (0–60°)" },
    { name: "cohesion_non_negative", passed: true, detail: "cohesion intercept should not be materially negative" },
    { name: "fit_quality", passed: true, detail: "R² of the linear envelope (a poor fit suggests non-linearity)" },
  ],
  provenance: {
    moduleKey: "geotech.direct_shear",
    moduleVersion: "0.2.0",
    formulaId: "coulomb_envelope",
    formulaLatex: "\\tau = c' + \\sigma_n\\,\\tan\\varphi'",
    standard: "BS 1377-7:1990, cl. 5",
  },
};
