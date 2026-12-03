import type { WorkedExample } from "./types";

/**
 * Verifiable example: hydrostatic pressure and the force on a vertical
 * gate (module hyd.hydrostatic_pressure, White — Fluid Mechanics).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_hydrostatic_pressure.py) so the fallback
 * shows exactly what the live engine returns for the same gate.
 *
 * Golden gate (water ρ = 1,000 kg/m³, g = 9.81 m/s², gate 2 m tall ×
 * 1 m wide, top edge 2 m below the surface, bottom edge 4 m,
 * atmospheric 101.3 kPa):
 *   p (5 m)  = 1,000 × 9.81 × 5 = 49.05 kPa
 *   h_c      = 2 + 2/2 = 3 m;  p_c = 29.43 kPa
 *   F        = 29.43 × 2 m² = 58.86 kN
 *   p_abs    = 49.05 + 101.3 = 150.35 kPa
 *   head     = 49,050 ÷ (1,000 × 9.81) = 5.0 m
 *
 * Against the hand example it replaces: identical numbers, with ONE
 * honest correction — the hand example printed "49.05 + 101.3 =
 * 150.38 kPa", but that sum is 150.35 kPa (150.38 is what the
 * unrounded standard atmosphere 101.325 kPa gives). The engine
 * reports the sum of the stated inputs, and the lesson + quiz are
 * corrected to match.
 */
export const FLUID_HYDROSTATIC_EXAMPLE: WorkedExample = {
  title: "Hydrostatic pressure — and the force on a gate",
  summary:
    "Water against a vertical gate: pressure growing with depth, the total force from the pressure at the centroid, and gauge versus absolute pressure. Engine-computed (module hyd.hydrostatic_pressure).",
  status: "ok",
  inputs: [
    { label: "Fluid", value: "Water, ρ = 1,000 kg/m³" },
    { label: "Gravity g", value: "9.81 m/s²" },
    { label: "Gate", value: "Vertical, 2 m tall × 1 m wide; top edge 2 m below the surface, bottom edge 4 m" },
    { label: "Atmospheric pressure", value: "101.3 kPa" },
  ],
  parameters: [
    { symbol: "\\rho", name: "Fluid density", value: "1000", unit: "kg/m³", role: "given" },
    { symbol: "g", name: "Gravity", value: "9.81", unit: "m/s²", role: "given" },
    { symbol: "h", name: "Depth below the surface", value: "5", unit: "m", role: "given" },
    { symbol: "h_c", name: "Centroid depth of the gate", value: "3", unit: "m", role: "derived" },
    { symbol: "A", name: "Gate area", value: "2", unit: "m²", role: "derived" },
    { symbol: "p", name: "Gauge pressure at the reported depth", value: "49.05", unit: "kPa", role: "derived" },
    { symbol: "p_c", name: "Pressure at the gate centroid", value: "29.43", unit: "kPa", role: "derived" },
    { symbol: "F", name: "Total hydrostatic force on the gate", value: "58.86", unit: "kN", role: "derived" },
    { symbol: "p_{atm}", name: "Atmospheric pressure", value: "101.3", unit: "kPa", role: "given" },
  ],
  results: [
    { key: "p_gauge", symbol: "p", label: "Gauge pressure at the reported depth", value: 49.05, unit: "kPa", classification: "result" },
    { key: "p_centroid", symbol: "p_c", label: "Pressure at the gate centroid", value: 29.43, unit: "kPa", classification: "result" },
    { key: "F", symbol: "F", label: "Total hydrostatic force on the gate", value: 58.86, unit: "kN", classification: "result" },
    { key: "p_abs", symbol: "p_{abs}", label: "Absolute pressure", value: 150.35, unit: "kPa", classification: "result" },
    { key: "head", symbol: "h", label: "Pressure head", value: 5.0, unit: "m", classification: "result" },
  ],
  assumptions: [
    "still water; atmospheric pressure acts on the dry side of the gate, so gauge pressure drives the force",
    "the gate is vertical, so the centroid depth is the mid-depth",
  ],
  steps: [
    {
      label: "Gauge pressure at 5 m depth",
      expression: "p = \\rho g h",
      substituted: "1000 × 9.81 × 5 = 49,050 Pa = 49.05 kPa",
      value: 49.05,
      unit: "kPa",
      formulaId: "hydrostatic-pressure",
      citation: "White — Fluid Mechanics",
      note: "Pressure grows linearly with depth — 9.81 kPa per metre of water.",
    },
    {
      label: "Total force on the gate",
      expression: "F = p_c A",
      substituted: "centroid at 2 + 2/2 = 3 m; p at the centroid = 1000 × 9.81 × 3 = 29.43 kPa; F = 29.43 × 2 m² = 58.86 kN",
      value: 58.86,
      unit: "kN",
      formulaId: "pressure-force",
      citation: "White — Fluid Mechanics",
      note: "The force is the centroid pressure times the area — the pressure distribution is a triangle, and its average is the pressure at the middle.",
    },
    {
      label: "Absolute pressure at 5 m",
      expression: "p_{abs} = p_{gauge} + p_{atm}",
      substituted: "49.05 + 101.3 = 150.35 kPa",
      value: 150.35,
      unit: "kPa",
      formulaId: "absolute-pressure",
      citation: "White — Fluid Mechanics",
      note: "Gauge pressure is measured from atmospheric; absolute pressure counts from vacuum. The gate feels only the gauge part, because air presses on its dry side too.",
    },
    {
      label: "Pressure head at 5 m",
      expression: "h = \\frac{p}{\\rho g}",
      substituted: "49,050 ÷ (1000 × 9.81) = 5.0 m of water",
      value: 5.0,
      unit: "m",
      formulaId: "pressure-head",
      citation: "White — Fluid Mechanics",
      note: "A pressure and a depth are the same thing in different units — 49.05 kPa IS a 5.0 m head of water.",
    },
  ],
  checks: [
    {
      name: "force_is_centroid_pressure_times_area",
      passed: true,
      detail: "F = 58.86 kN equals the centroid pressure 29.43 kPa times the area 2 m².",
    },
    {
      name: "head_returns_the_depth",
      passed: true,
      detail: "p/ρg = 5.0 m — the pressure head is exactly the depth the pressure came from.",
    },
  ],
  provenance: {
    moduleKey: "hyd.hydrostatic_pressure",
    moduleVersion: "0.1.0",
    formulaId: "hydrostatic-pressure",
    formulaLatex: "p = \\rho g h",
    standard: "White — Fluid Mechanics",
  },
  plot: {
    kind: "hydrostatic_pressure",
    rho: 1000.0,
    g: 9.81,
    depth: 5.0,
    topDepth: 2.0,
    gateHeight: 2.0,
    gateWidth: 1.0,
    area: 2.0,
    pTop: 19.62,
    pBottom: 39.24,
    pCentroid: 29.43,
    centroidDepth: 3.0,
    force: 58.86,
    pGauge: 49.05,
    pAbs: 150.35,
    head: 5.0,
    lengthUnit: "m",
    pressureUnit: "kPa",
    forceUnit: "kN",
  },
};
