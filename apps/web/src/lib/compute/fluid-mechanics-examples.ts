import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the fluid-mechanics course.
 *
 * There is no engine module for hydrostatics or the Venturi meter, so
 * these are worked by hand — every number below was checked by hand
 * against the stated inputs (and re-checked with a calculator before
 * authoring). Each example says so in its summary, its assumptions and
 * its provenance: they are teaching calculations, not engine runs. The
 * pipe-flow, Manning and hydraulic-jump lessons reuse the engine's own
 * PIPE_FLOW_EXAMPLE, MANNING_EXAMPLE and HYDRAULIC_JUMP_EXAMPLE instead.
 * The Venturi numbers deliberately reuse the pipe example's flow
 * (Q = 0.1 m³/s through a 0.3 m pipe), so the hand work and the engine
 * work meet on the same flow.
 */

export const FLUID_PRESSURE_EXAMPLE: WorkedExample = {
  title: "Hydrostatic pressure — and the force on a gate",
  summary:
    "Water against a vertical gate: pressure growing with depth, the total force from the pressure at the centroid, and gauge versus absolute pressure. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Fluid", value: "Water, ρ = 1,000 kg/m³" },
    { label: "Gravity g", value: "9.81 m/s²" },
    { label: "Gate", value: "Vertical, 2 m tall × 1 m wide; top edge 2 m below the surface, bottom edge 4 m" },
    { label: "Atmospheric pressure", value: "101.3 kPa" },
  ],
  parameters: [
    { symbol: "\\rho", name: "Density of water", value: "1000", unit: "kg/m³", role: "given" },
    { symbol: "h", name: "Depth below the surface", value: "5", unit: "m", role: "given" },
    { symbol: "p", name: "Gauge pressure at 5 m depth", value: "49.05", unit: "kPa", role: "derived" },
    { symbol: "F", name: "Total hydrostatic force on the gate", value: "58.86", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "p_5m", symbol: "p", label: "Gauge pressure at 5 m depth", value: 49.05, unit: "kPa", classification: "result" },
    { key: "F", symbol: "F", label: "Total force on the gate", value: 58.86, unit: "kN", classification: "result" },
    { key: "p_abs", symbol: "p_{abs}", label: "Absolute pressure at 5 m depth", value: 150.38, unit: "kPa", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Still water; atmospheric pressure acts on the dry side of the gate, so gauge pressure drives the force.",
    "The gate is vertical, so the centroid depth is the mid-depth, 3 m.",
  ],
  steps: [
    {
      label: "Gauge pressure at 5 m depth",
      expression: "p = \\rho g h",
      substituted: "1,000 × 9.81 × 5 = 49,050 Pa = 49.05 kPa",
      value: 49.05,
      unit: "kPa",
      formulaId: "hydrostatic-pressure",
      note: "Pressure grows linearly with depth — 9.81 kPa per metre of water.",
    },
    {
      label: "Total force on the gate",
      expression: "F = p_c A",
      substituted: "p at the centroid (3 m) = 29.43 kPa; F = 29.43 × 2 m² = 58.86 kN",
      value: 58.86,
      unit: "kN",
      formulaId: "pressure-force",
      note: "The force is the centroid pressure times the area — the pressure distribution is a triangle, and its average is the pressure at the middle.",
    },
    {
      label: "Absolute pressure at 5 m",
      expression: "p_{abs} = p_{gauge} + p_{atm}",
      substituted: "49.05 + 101.3 = 150.38 kPa",
      value: 150.38,
      unit: "kPa",
      formulaId: "absolute-pressure",
      note: "Gauge pressure is measured from atmospheric; absolute pressure counts from vacuum. The gate feels only the gauge part, because air presses on its dry side too.",
    },
    {
      label: "Pressure head at 5 m",
      expression: "h = \\frac{p}{\\rho g}",
      substituted: "49,050 ÷ (1,000 × 9.81) = 5.0 m of water",
      value: 5.0,
      unit: "m",
      formulaId: "pressure-head",
      note: "A pressure and a depth are the same thing in different units — 49.05 kPa IS a 5 m head of water.",
    },
  ],
  checks: [
    {
      name: "Head returns the depth",
      passed: true,
      detail: "p/ρg = 5.0 m — the pressure head is exactly the depth the pressure came from.",
    },
  ],
  provenance: {
    moduleKey: "hand.fluid-mechanics",
    moduleVersion: "1.0",
    formulaId: "hydrostatic-pressure",
    formulaLatex: "p = \\rho g h",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const FLUID_VENTURI_EXAMPLE: WorkedExample = {
  title: "The Venturi meter — continuity meets Bernoulli",
  summary:
    "A 0.3 m pipe narrows to 0.15 m carrying 0.1 m³/s: the velocity doubles twice over, and Bernoulli turns the speed-up into a measurable pressure drop of 15.01 kPa. Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
    { symbol: "V_1", name: "Upstream velocity", value: "1.4147", unit: "m/s", role: "derived" },
    { symbol: "V_2", name: "Throat velocity", value: "5.6588", unit: "m/s", role: "derived" },
    { symbol: "\\Delta p", name: "Pressure drop to the throat", value: "15.01", unit: "kPa", role: "derived" },
  ],
  results: [
    { key: "V1", symbol: "V_1", label: "Upstream velocity", value: 1.4147, unit: "m/s", classification: "intermediate" },
    { key: "V2", symbol: "V_2", label: "Throat velocity", value: 5.6588, unit: "m/s", classification: "result" },
    { key: "dp", symbol: "\\Delta p", label: "Pressure drop", value: 15.01, unit: "kPa", classification: "result" },
    { key: "dh", symbol: "\\Delta h", label: "Head difference", value: 1.53, unit: "m", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Horizontal meter (no elevation change); ideal flow with no head loss — a real meter loses a little head and reads slightly less than this.",
    "The upstream velocity 1.4147 m/s is the same flow the engine's pipe-flow example carries, so the two examples agree on the same water.",
  ],
  steps: [
    {
      label: "Upstream area",
      expression: "A_1 = \\frac{\\pi}{4}D_1^2",
      substituted: "(π/4) × 0.3² = 0.070686 m²",
      value: 0.070686,
      unit: "m²",
      formulaId: "venturi-area",
      note: "Area grows with the square of diameter — halving the diameter quarters the area.",
    },
    {
      label: "Upstream velocity (continuity)",
      expression: "V_1 = \\frac{Q}{A_1}",
      substituted: "0.1 ÷ 0.070686 = 1.4147 m/s",
      value: 1.4147,
      unit: "m/s",
      formulaId: "venturi-velocity",
      note: "Continuity: what flows in must flow out, so the velocity follows the area.",
    },
    {
      label: "Throat area",
      expression: "A_2 = \\frac{\\pi}{4}D_2^2",
      substituted: "(π/4) × 0.15² = 0.017671 m²",
      value: 0.017671,
      unit: "m²",
      formulaId: "venturi-area",
      note: "A quarter of the upstream area — the diameter halved.",
    },
    {
      label: "Throat velocity (continuity)",
      expression: "V_2 = \\frac{Q}{A_2}",
      substituted: "0.1 ÷ 0.017671 = 5.6588 m/s",
      value: 5.6588,
      unit: "m/s",
      formulaId: "venturi-velocity",
      note: "Four times the upstream velocity — the same 0.1 m³/s squeezed through a quarter of the area.",
    },
    {
      label: "Pressure drop (Bernoulli)",
      expression: "\\Delta p = \\tfrac12\\rho\\left(V_2^2 - V_1^2\\right)",
      substituted: "½ × 1,000 × (5.6588² − 1.4147²) = 15,010 Pa = 15.01 kPa",
      value: 15.01,
      unit: "kPa",
      formulaId: "venturi-pressure",
      note: "Faster water carries more kinetic energy, so its pressure must fall — that is Bernoulli. The 15.01 kPa drop is what a Venturi meter measures.",
    },
    {
      label: "Head difference",
      expression: "\\Delta h = \\frac{\\Delta p}{\\rho g}",
      substituted: "15,010 ÷ (1,000 × 9.81) = 1.53 m",
      value: 1.53,
      unit: "m",
      formulaId: "venturi-head",
      note: "As a head: the throat's piezometric level sits 1.53 m below the upstream level — readable on two standpipes.",
    },
  ],
  checks: [
    {
      name: "Continuity closes",
      passed: true,
      detail: "Q = V₁A₁ = V₂A₂ = 0.1 m³/s at both sections.",
    },
    {
      name: "Pressure falls where velocity rises",
      passed: true,
      detail: "The throat is faster (5.66 vs 1.41 m/s) and lower in pressure by 15.01 kPa — Bernoulli's trade, in the right direction.",
    },
  ],
  provenance: {
    moduleKey: "hand.fluid-mechanics",
    moduleVersion: "1.0",
    formulaId: "venturi-pressure",
    formulaLatex: "\\Delta p = \\tfrac12\\rho\\left(V_2^2 - V_1^2\\right)",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
