import type { WorkedExample } from "./types";

/**
 * Hand-verified worked example for the soil-index-properties course.
 *
 * There is no engine module for soil phase relationships, so this is
 * worked by hand — every number below was checked by hand against the
 * stated inputs (and re-checked with a calculator before authoring). It
 * says so in its summary, its assumptions and its provenance: it is a
 * teaching calculation, not an engine run. The Atterberg, particle-size
 * and compaction lessons reuse the engine's own ATTERBERG_EXAMPLE,
 * PARTICLE_SIZE_EXAMPLE and COMPACTION_EXAMPLE instead.
 */

export const SOIL_PHASE_EXAMPLE: WorkedExample = {
  title: "Phase relationships — one soil, four numbers",
  summary:
    "A soil with void ratio 0.85, water content 30% and specific gravity 2.70: porosity, degree of saturation and both unit weights, from the phase diagram. Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
    { symbol: "G_s", name: "Specific gravity of solids", value: "2.70", unit: "", role: "given" },
    { symbol: "n", name: "Porosity", value: "45.9", unit: "%", role: "derived" },
    { symbol: "S_r", name: "Degree of saturation", value: "95.3", unit: "%", role: "derived" },
    { symbol: "\\gamma_d", name: "Dry unit weight", value: "14.32", unit: "kN/m³", role: "derived" },
    { symbol: "\\gamma", name: "Bulk unit weight", value: "18.61", unit: "kN/m³", role: "derived" },
  ],
  results: [
    { key: "n", symbol: "n", label: "Porosity", value: 45.9, unit: "%", classification: "result" },
    { key: "Sr", symbol: "S_r", label: "Degree of saturation", value: 95.3, unit: "%", classification: "result" },
    { key: "gamma_d", symbol: "\\gamma_d", label: "Dry unit weight", value: 14.32, unit: "kN/m³", classification: "result" },
    { key: "gamma", symbol: "\\gamma", label: "Bulk unit weight", value: 18.61, unit: "kN/m³", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "The soil is a three-phase mixture (solids, water, air); the solids' specific gravity is 2.70, typical for a clayey soil.",
    "Water content is the mass of water over the mass of solids; void ratio is the volume of voids over the volume of solids.",
  ],
  steps: [
    {
      label: "Porosity",
      expression: "n = \\frac{e}{1 + e}",
      substituted: "0.85 ÷ 1.85 = 0.459 = 45.9%",
      value: 45.9,
      unit: "%",
      formulaId: "porosity",
      note: "Nearly half the soil's volume is voids — a loose, open structure.",
    },
    {
      label: "Degree of saturation",
      expression: "S_r = \\frac{w\\,G_s}{e}",
      substituted: "0.30 × 2.70 ÷ 0.85 = 0.953 = 95.3%",
      value: 95.3,
      unit: "%",
      formulaId: "degree-of-saturation",
      note: "95.3% of the voids hold water — nearly saturated, but not quite: 4.7% of the voids still hold air.",
    },
    {
      label: "Dry unit weight",
      expression: "\\gamma_d = \\frac{G_s\\,\\gamma_w}{1 + e}",
      substituted: "2.70 × 9.81 ÷ 1.85 = 14.32 kN/m³",
      value: 14.32,
      unit: "kN/m³",
      formulaId: "dry-unit-weight",
      note: "The weight of the solids alone, spread over the total volume — the number compaction aims to maximise.",
    },
    {
      label: "Bulk unit weight",
      expression: "\\gamma = \\gamma_d\\,(1 + w)",
      substituted: "14.32 × 1.30 = 18.61 kN/m³",
      value: 18.61,
      unit: "kN/m³",
      formulaId: "bulk-unit-weight",
      note: "Solids plus water: the weight the ground actually carries, and the one overburden stress uses.",
    },
  ],
  checks: [
    {
      name: "Saturation below 100%",
      passed: true,
      detail: "S_r = 95.3% < 100% — the soil is nearly saturated, with a little air left in the voids.",
    },
    {
      name: "Bulk exceeds dry",
      passed: true,
      detail: "γ = 18.61 > γ_d = 14.32 kN/m³, as it must — the water adds weight.",
    },
  ],
  provenance: {
    moduleKey: "hand.soil-index-properties",
    moduleVersion: "1.0",
    formulaId: "degree-of-saturation",
    formulaLatex: "S_r = \\frac{w\\,G_s}{e}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
