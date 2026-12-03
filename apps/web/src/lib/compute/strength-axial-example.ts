import type { WorkedExample } from "./types";

/**
 * Verifiable example: axial load on a steel bar (module
 * struct.axial_stress, Gere & Goodno — Mechanics of Materials). Every
 * value below is copied from the engine's golden test
 * (services/compute/tests/test_axial_stress.py) so the fallback shows
 * exactly what the live engine returns for the same bar.
 *
 * Golden bar (P = 120 kN tension, A = 600 mm², E = 200 GPa, L = 2 m,
 * f_y = 275 MPa S275):
 *   σ = P/A = 120,000 / 600 = 200 MPa
 *   ε = σ/E = 200 / 200,000 = 0.001
 *   δ = εL = 0.001 × 2,000 = 2.0 mm
 *   δ = PL/AE = 120,000 × 2,000 / (600 × 200,000) = 2.0 mm — agrees
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly. The one difference
 * is the yield strength: the hand example stated "below yield" with no
 * number to check against, so the engine example takes f_y = 275 MPa
 * (S275 structural steel) as a given input and the check is real.
 */
export const SOM_AXIAL_ENGINE_EXAMPLE: WorkedExample = {
  title: "Axial load — stress, strain and extension",
  summary:
    "A steel bar in tension: stress from P/A, strain from Hooke's law, extension from strain times length, with the PL/AE check — and the stress checked against the S275 yield strength. Engine-computed (module struct.axial_stress).",
  status: "ok",
  inputs: [
    { label: "Axial load P", value: "120 kN (tension)" },
    { label: "Cross-sectional area A", value: "600 mm²" },
    { label: "Modulus of elasticity E", value: "200 GPa (steel)" },
    { label: "Bar length L", value: "2 m" },
    { label: "Yield strength f_y", value: "275 MPa (S275 steel)" },
  ],
  parameters: [
    { symbol: "P", name: "Axial load", value: "120", unit: "kN", role: "given" },
    { symbol: "A", name: "Cross-sectional area", value: "600", unit: "mm²", role: "given" },
    { symbol: "E", name: "Modulus of elasticity", value: "200", unit: "GPa", role: "given" },
    { symbol: "L", name: "Bar length", value: "2", unit: "m", role: "given" },
    { symbol: "f_y", name: "Yield strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "\\sigma", name: "Axial stress", value: "200.0", unit: "MPa", role: "derived" },
    { symbol: "\\epsilon", name: "Axial strain", value: "0.001", unit: "", role: "derived" },
    { symbol: "\\delta", name: "Extension", value: "2.0", unit: "mm", role: "derived" },
  ],
  results: [
    { key: "sigma", symbol: "\\sigma", label: "Axial stress", value: 200, unit: "MPa", classification: "result" },
    { key: "epsilon", symbol: "\\epsilon", label: "Axial strain", value: 0.001, unit: "", classification: "result" },
    { key: "extension", symbol: "\\delta", label: "Extension", value: 2.0, unit: "mm", classification: "result" },
  ],
  assumptions: [
    "uniform stress over the cross-section; load applied concentrically",
    "linear-elastic behaviour: the stress is below the yield strength of the material, so Hooke's law applies",
  ],
  steps: [
    {
      label: "Axial stress",
      expression: "\\sigma = \\frac{P}{A}",
      substituted: "120000 N ÷ 600 mm² = 200.0 N/mm² = 200.0 MPa",
      value: 200,
      unit: "MPa",
      formulaId: "axial-stress",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Tension positive. 1 N/mm² is exactly 1 MPa.",
    },
    {
      label: "Axial strain (Hooke's law)",
      expression: "\\epsilon = \\frac{\\sigma}{E}",
      substituted: "200.0 ÷ 200000 = 0.001",
      value: 0.001,
      unit: "",
      formulaId: "hookes-law",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Strain has no units — millimetres per millimetre.",
    },
    {
      label: "Extension",
      expression: "\\delta = \\epsilon L",
      substituted: "0.001 × 2000 mm = 2.0 mm",
      value: 2.0,
      unit: "mm",
      formulaId: "axial-deformation",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "The bar gets 2.0 mm longer under the 120 kN pull.",
    },
    {
      label: "Check — PL/AE in one step",
      expression: "\\delta = \\frac{PL}{AE}",
      substituted: "120000 × 2000 ÷ (600 × 200000) = 2.0 mm — agrees",
      value: 2.0,
      unit: "mm",
      formulaId: "axial-deformation-check",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Two routes to the same extension — the arithmetic closes.",
    },
  ],
  plot: {
    kind: "axial_bar",
    P: 120.0,
    A: 600.0,
    E: 200.0,
    L: 2.0,
    sigma: 200.0,
    epsilon: 0.001,
    delta: 2.0,
    sideMm: 24.49,
    tension: true,
    lengthUnit: "m",
    forceUnit: "kN",
    stressUnit: "MPa"
  },
  checks: [
    {
      name: "two_routes_agree",
      passed: true,
      detail: "εL and PL/AE both give 2.0 mm.",
    },
    {
      name: "below_yield",
      passed: true,
      detail: "σ = 200.0 MPa is below the yield strength f_y = 275 MPa, so Hooke's law applies.",
    },
  ],
  provenance: {
    moduleKey: "struct.axial_stress",
    moduleVersion: "0.1.0",
    formulaId: "axial-stress",
    formulaLatex: "\\sigma = \\frac{P}{A}",
    standard: "Gere & Goodno — Mechanics of Materials",
  },
};
