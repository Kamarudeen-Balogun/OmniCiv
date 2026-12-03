import type { WorkedExample } from "./types";

/**
 * Verifiable example: phase relationships — one soil, four numbers
 * (module geotech.phase_relationships, Das — Geotechnical Engineering).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_phase_relationships.py) so the fallback
 * shows exactly what the live engine returns for the same soil.
 *
 * Golden soil (e = 0.85, w = 30%, G_s = 2.70, γ_w = 9.81 kN/m³):
 *   n      = 0.85 / 1.85 = 45.9%
 *   S_r    = 0.30 × 2.70 / 0.85 = 95.3%
 *   γ_d    = 2.70 × 9.81 / 1.85 = 14.32 kN/m³
 *   γ      = 14.3173 × 1.30 = 18.61 kN/m³
 *
 * Against the hand example it replaces: identical numbers, with ONE
 * honest note — the hand example printed "14.32 × 1.30 = 18.61 kN/m³",
 * but 14.32 × 1.30 is 18.62. The hand value 18.61 comes from the
 * unrounded dry unit weight (14.3173 × 1.30 = 18.61), which the engine
 * carries and shows in the substituted line.
 */
export const SOIL_PHASE_ENGINE_EXAMPLE: WorkedExample = {
  title: "Phase relationships — one soil, four numbers",
  summary:
    "A soil with void ratio 0.85, water content 30% and specific gravity 2.70: porosity, degree of saturation and both unit weights, from the phase diagram. Engine-computed (module geotech.phase_relationships).",
  status: "ok",
  inputs: [
    { label: "Void ratio e", value: "0.85" },
    { label: "Water content w", value: "30%" },
    { label: "Specific gravity G_s", value: "2.70" },
    { label: "Unit weight of water γ_w", value: "9.81 kN/m³" },
  ],
  parameters: [
    { symbol: "e", name: "Void ratio", value: "0.85", unit: "", role: "given" },
    { symbol: "w", name: "Water content", value: "30", unit: "%", role: "given" },
    { symbol: "G_s", name: "Specific gravity of solids", value: "2.7", unit: "", role: "given" },
    { symbol: "\\gamma_w", name: "Unit weight of water", value: "9.81", unit: "kN/m³", role: "given" },
    { symbol: "n", name: "Porosity", value: "45.9", unit: "%", role: "derived" },
    { symbol: "S_r", name: "Degree of saturation", value: "95.3", unit: "%", role: "derived" },
    { symbol: "\\gamma_d", name: "Dry unit weight", value: "14.32", unit: "kN/m³", role: "derived" },
    { symbol: "\\gamma", name: "Bulk unit weight", value: "18.61", unit: "kN/m³", role: "derived" },
  ],
  results: [
    { key: "porosity", symbol: "n", label: "Porosity", value: 45.9, unit: "%", classification: "result" },
    { key: "Sr", symbol: "S_r", label: "Degree of saturation", value: 95.3, unit: "%", classification: "result" },
    { key: "gamma_d", symbol: "\\gamma_d", label: "Dry unit weight", value: 14.32, unit: "kN/m³", classification: "result" },
    { key: "gamma", symbol: "\\gamma", label: "Bulk unit weight", value: 18.61, unit: "kN/m³", classification: "result" },
  ],
  assumptions: [
    "the soil is a three-phase mixture (solids, water, air); the solids' specific gravity is uniform",
    "water content is the mass of water over the mass of solids; void ratio is the volume of voids over the volume of solids",
  ],
  steps: [
    {
      label: "Porosity",
      expression: "n = \\frac{e}{1 + e}",
      substituted: "0.85 ÷ 1.85 = 0.459 = 45.9%",
      value: 45.9,
      unit: "%",
      formulaId: "porosity",
      citation: "Das — Geotechnical Engineering",
      note: "Nearly half the soil's volume is voids — a loose, open structure.",
    },
    {
      label: "Degree of saturation",
      expression: "S_r = \\frac{w\\,G_s}{e}",
      substituted: "0.30 × 2.7 ÷ 0.85 = 0.953 = 95.3%",
      value: 95.3,
      unit: "%",
      formulaId: "degree-of-saturation",
      citation: "Das — Geotechnical Engineering",
      note: "95.3% of the voids hold water — nearly saturated, but not quite: 4.7% of the voids still hold air.",
    },
    {
      label: "Dry unit weight",
      expression: "\\gamma_d = \\frac{G_s\\,\\gamma_w}{1 + e}",
      substituted: "2.7 × 9.81 ÷ 1.85 = 14.32 kN/m³",
      value: 14.32,
      unit: "kN/m³",
      formulaId: "dry-unit-weight",
      citation: "Das — Geotechnical Engineering",
      note: "The weight of the solids alone, spread over the total volume — the number compaction aims to maximise.",
    },
    {
      label: "Bulk unit weight",
      expression: "\\gamma = \\gamma_d\\,(1 + w)",
      substituted: "14.3173 × 1.30 = 18.61 kN/m³",
      value: 18.61,
      unit: "kN/m³",
      formulaId: "bulk-unit-weight",
      citation: "Das — Geotechnical Engineering",
      note: "Solids plus water: the weight the ground actually carries, and the one overburden stress uses.",
    },
  ],
  checks: [
    {
      name: "saturation_below_100",
      passed: true,
      detail: "S_r = 95.3% < 100% — the soil is nearly saturated, with a little air left in the voids.",
    },
    {
      name: "bulk_exceeds_dry",
      passed: true,
      detail: "γ = 18.61 ≥ γ_d = 14.32 kN/m³, as it must — the water adds weight.",
    },
  ],
  provenance: {
    moduleKey: "geotech.phase_relationships",
    moduleVersion: "0.1.0",
    formulaId: "degree-of-saturation",
    formulaLatex: "S_r = \\frac{w\\,G_s}{e}",
    standard: "Das — Geotechnical Engineering",
  },
  plot: {
    kind: "phase_diagram",
    e: 0.85,
    wPct: 30.0,
    Gs: 2.7,
    gammaW: 9.81,
    nPct: 45.9,
    srPct: 95.3,
    gammaD: 14.32,
    gamma: 18.61,
    Vs: 1.0,
    Vw: 0.81,
    Va: 0.04,
    Vv: 0.85,
    Vt: 1.85,
    Ms: 1.0,
    Mw: 0.3
  },
};
