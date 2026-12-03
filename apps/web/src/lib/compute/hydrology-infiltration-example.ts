import type { WorkedExample } from "./types";

/**
 * Verifiable example: the Φ-index of a storm (module hyd.infiltration,
 * Chow — Applied Hydrology). Every value below is copied from the
 * engine's golden test (services/compute/tests/test_infiltration.py) so
 * the fallback shows exactly what the live engine returns for the same
 * storm.
 *
 * Golden storm (P = 60 mm over 3 hr, runoff 24 mm):
 *   L  = 60 − 24 = 36 mm
 *   Φ  = 36 ÷ 3 = 12.0 mm/hr
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const HYDRO_INFILTRATION_EXAMPLE: WorkedExample = {
  title: "Losses — the Φ-index of a storm",
  summary:
    "A 60 mm storm over 3 hours produces 24 mm of runoff: 36 mm is lost, a steady Φ-index of 12 mm/hr. Engine-computed (module hyd.infiltration).",
  status: "ok",
  inputs: [
    { label: "Storm rainfall", value: "60 mm over 3 hr" },
    { label: "Runoff (measured)", value: "24 mm" },
    { label: "Storm duration", value: "3 hr" },
  ],
  parameters: [
    { symbol: "P", name: "Storm rainfall", value: "60", unit: "mm", role: "given" },
    { symbol: "R", name: "Runoff depth", value: "24", unit: "mm", role: "given" },
    { symbol: "t", name: "Storm duration", value: "3", unit: "hr", role: "given" },
    { symbol: "L", name: "Losses", value: "36", unit: "mm", role: "derived" },
    { symbol: "\\Phi", name: "Φ-index", value: "12.0", unit: "mm/hr", role: "derived" },
  ],
  results: [
    { key: "losses", symbol: "L", label: "Total losses", value: 36, unit: "mm", classification: "result" },
    { key: "phi_index", symbol: "\\Phi", label: "Φ-index", value: 12.0, unit: "mm/hr", classification: "result" },
  ],
  assumptions: [
    "the Φ-index spreads the losses evenly over the storm — a simplification: real infiltration is fastest at the start, when the soil is dry",
    "losses here lump infiltration, interception and depression storage together",
  ],
  steps: [
    {
      label: "Storm total",
      expression: "P\\ \\text{(given)}",
      substituted: "60 mm of rain fell in 3 hours",
      value: 60,
      unit: "mm",
      formulaId: "storm-total",
      citation: "Chow — Applied Hydrology",
      note: "The rain that fell — the starting point for everything downstream.",
    },
    {
      label: "Runoff depth",
      expression: "R\\ \\text{(given)}",
      substituted: "24 mm measured as runoff at the outlet",
      value: 24,
      unit: "mm",
      formulaId: "runoff-depth",
      citation: "Chow — Applied Hydrology",
      note: "The part of the storm that became runoff — the rest never reached the channel.",
    },
    {
      label: "Total losses",
      expression: "L = P - R",
      substituted: "60 − 24 = 36 mm",
      value: 36,
      unit: "mm",
      formulaId: "infiltration-losses",
      citation: "Chow — Applied Hydrology",
      note: "Rainfall minus runoff is the water the catchment kept — infiltration, interception and storage.",
    },
    {
      label: "Φ-index",
      expression: "\\Phi = \\frac{L}{t}",
      substituted: "36 ÷ 3 = 12.0 mm/hr",
      value: 12.0,
      unit: "mm/hr",
      formulaId: "phi-index",
      citation: "Chow — Applied Hydrology",
      note: "A steady loss rate: any hour raining harder than Φ contributes runoff; any hour at or below it contributes none.",
    },
  ],
  checks: [
    { name: "losses_non_negative", passed: true, detail: "total losses L = 36 mm must be ≥ 0" },
    {
      name: "water_balance_closes",
      passed: true,
      detail: "36 + 24 = 60 mm — the water balance closes.",
    },
  ],
  provenance: {
    moduleKey: "hyd.infiltration",
    moduleVersion: "0.1.0",
    formulaId: "phi-index",
    formulaLatex: "\\Phi = \\frac{L}{t}",
    standard: "Chow — Applied Hydrology",
  },
  plot: {
    kind: "infiltration_balance",
    rainfallMm: 60.0,
    runoffMm: 24.0,
    lossesMm: 36.0,
    phiMmHr: 12.0,
    durationHr: 3.0,
  },
};
