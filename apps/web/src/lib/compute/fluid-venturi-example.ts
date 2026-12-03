import type { WorkedExample } from "./types";

/**
 * Verifiable example: the Venturi meter — continuity meets Bernoulli
 * (module hyd.venturi_meter, White — Fluid Mechanics). Every value
 * below is copied from the engine's golden test
 * (services/compute/tests/test_venturi_meter.py) so the fallback shows
 * exactly what the live engine returns for the same meter.
 *
 * Golden meter (0.3 m pipe narrowing to a 0.15 m throat, Q = 0.1 m³/s,
 * water ρ = 1,000 kg/m³, horizontal, ideal Bernoulli):
 *   A₁ = (π/4)·0.3² = 0.070686 m²;  V₁ = 0.1/0.070686 = 1.4147 m/s
 *   A₂ = (π/4)·0.15² = 0.017671 m²; V₂ = 0.1/0.017671 = 5.6588 m/s
 *   Δp = ½·1,000·(5.6588² − 1.4147²) = 15,010 Pa = 15.01 kPa
 *   Δh = 15,010 ÷ (1,000 × 9.81) = 1.53 m
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly. The upstream
 * velocity is the same flow the engine's pipe-flow example carries
 * (hyd.pipe_flow on Q = 0.1 m³/s through a 0.3 m pipe also returns
 * V = 1.4147 m/s), so the two examples agree on the same water.
 */
export const FLUID_VENTURI_EXAMPLE: WorkedExample = {
  title: "The Venturi meter — continuity meets Bernoulli",
  summary:
    "A 0.3 m pipe narrows to 0.15 m carrying 0.1 m³/s: the velocity doubles twice over, and Bernoulli turns the speed-up into a measurable pressure drop of 15.01 kPa. Engine-computed (module hyd.venturi_meter).",
  status: "ok",
  inputs: [
    { label: "Upstream diameter D₁", value: "0.3 m" },
    { label: "Throat diameter D₂", value: "0.15 m" },
    { label: "Discharge Q", value: "0.1 m³/s" },
    { label: "Fluid", value: "Water, ρ = 1,000 kg/m³" },
    { label: "Assumption", value: "Horizontal meter, no head loss (ideal Bernoulli)" },
  ],
  parameters: [
    { symbol: "Q", name: "Discharge", value: "0.1", unit: "m³/s", role: "given" },
    { symbol: "D_1", name: "Upstream diameter", value: "0.3", unit: "m", role: "given" },
    { symbol: "D_2", name: "Throat diameter", value: "0.15", unit: "m", role: "given" },
    { symbol: "A_1", name: "Upstream area", value: "0.070686", unit: "m²", role: "derived" },
    { symbol: "A_2", name: "Throat area", value: "0.017671", unit: "m²", role: "derived" },
    { symbol: "V_1", name: "Upstream velocity", value: "1.4147", unit: "m/s", role: "derived" },
    { symbol: "V_2", name: "Throat velocity", value: "5.6588", unit: "m/s", role: "derived" },
    { symbol: "\\Delta p", name: "Pressure drop to the throat", value: "15.01", unit: "kPa", role: "derived" },
    { symbol: "\\Delta h", name: "Head difference", value: "1.53", unit: "m", role: "derived" },
  ],
  results: [
    { key: "V1", symbol: "V_1", label: "Upstream velocity", value: 1.4147, unit: "m/s", classification: "intermediate" },
    { key: "V2", symbol: "V_2", label: "Throat velocity", value: 5.6588, unit: "m/s", classification: "result" },
    { key: "dp", symbol: "\\Delta p", label: "Pressure drop", value: 15.01, unit: "kPa", classification: "result" },
    { key: "dh", symbol: "\\Delta h", label: "Head difference", value: 1.53, unit: "m", classification: "result" },
  ],
  assumptions: [
    "horizontal meter (no elevation change); ideal flow with no head loss — a real meter loses a little head and reads slightly less than this",
    "the upstream velocity 1.4147 m/s is the same flow the engine's pipe-flow example carries, so the two examples agree on the same water",
  ],
  steps: [
    {
      label: "Upstream area",
      expression: "A_1 = \\frac{\\pi}{4}D_1^2",
      substituted: "(π/4) × 0.3² = 0.070686 m²",
      value: 0.070686,
      unit: "m²",
      formulaId: "venturi-area",
      citation: "White — Fluid Mechanics",
      note: "Area grows with the square of diameter — halving the diameter quarters the area.",
    },
    {
      label: "Upstream velocity (continuity)",
      expression: "V_1 = \\frac{Q}{A_1}",
      substituted: "0.1 ÷ 0.070686 = 1.4147 m/s",
      value: 1.4147,
      unit: "m/s",
      formulaId: "venturi-velocity",
      citation: "White — Fluid Mechanics",
      note: "Continuity: what flows in must flow out, so the velocity follows the area.",
    },
    {
      label: "Throat area",
      expression: "A_2 = \\frac{\\pi}{4}D_2^2",
      substituted: "(π/4) × 0.15² = 0.017671 m²",
      value: 0.017671,
      unit: "m²",
      formulaId: "venturi-area",
      citation: "White — Fluid Mechanics",
      note: "A quarter of the upstream area — the diameter halved.",
    },
    {
      label: "Throat velocity (continuity)",
      expression: "V_2 = \\frac{Q}{A_2}",
      substituted: "0.1 ÷ 0.017671 = 5.6588 m/s",
      value: 5.6588,
      unit: "m/s",
      formulaId: "venturi-velocity",
      citation: "White — Fluid Mechanics",
      note: "Four times the upstream velocity — the same discharge squeezed through a quarter of the area.",
    },
    {
      label: "Pressure drop (Bernoulli)",
      expression: "\\Delta p = \\tfrac12\\rho\\left(V_2^2 - V_1^2\\right)",
      substituted: "½ × 1000 × (5.6588² − 1.4147²) = 15,010 Pa = 15.01 kPa",
      value: 15.01,
      unit: "kPa",
      formulaId: "venturi-pressure",
      citation: "White — Fluid Mechanics",
      note: "Faster water carries more kinetic energy, so its pressure must fall — that is Bernoulli. The 15.01 kPa drop is what a Venturi meter measures.",
    },
    {
      label: "Head difference",
      expression: "\\Delta h = \\frac{\\Delta p}{\\rho g}",
      substituted: "15,010 ÷ (1000 × 9.81) = 1.53 m",
      value: 1.53,
      unit: "m",
      formulaId: "venturi-head",
      citation: "White — Fluid Mechanics",
      note: "As a head: the throat's piezometric level sits 1.53 m below the upstream level — readable on two standpipes.",
    },
  ],
  checks: [
    {
      name: "continuity_closes",
      passed: true,
      detail: "Q = V₁A₁ = V₂A₂ = 0.1 m³/s at both sections.",
    },
    {
      name: "pressure_falls_where_velocity_rises",
      passed: true,
      detail: "The throat is faster (5.66 vs 1.41 m/s) and lower in pressure by 15.01 kPa — Bernoulli's trade, in the right direction.",
    },
  ],
  provenance: {
    moduleKey: "hyd.venturi_meter",
    moduleVersion: "0.1.0",
    formulaId: "venturi-pressure",
    formulaLatex: "\\Delta p = \\tfrac12\\rho\\left(V_2^2 - V_1^2\\right)",
    standard: "White — Fluid Mechanics",
  },
  plot: {
    kind: "venturi_meter",
    D1: 0.3,
    D2: 0.15,
    Q: 0.1,
    A1: 0.070686,
    A2: 0.017671,
    V1: 1.4147,
    V2: 5.6588,
    dp: 15.01,
    dh: 1.53,
    lengthUnit: "m",
    velocityUnit: "m/s",
    pressureUnit: "kPa",
  },
};
