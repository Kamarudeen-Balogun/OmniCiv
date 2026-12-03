import type { WorkedExample } from "./types";

/**
 * Verifiable example: concrete mix proportions per cubic metre by the
 * absolute-volume method (module mat.concrete_mix_design, ACI 211.1).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_concrete_mix_design.py) so the fallback
 * shows exactly what the live engine returns for the same mix.
 *
 * Golden mix (f'_c = 30 MPa, s = 4 MPa, w/c = 0.50, water 185 kg/m³,
 * air 2%, SG cement 3.15 / fine 2.65 / coarse 2.70, fine fraction 0.40):
 *   f_cr = max(30 + 1.34·4, 30 + 2.33·4 − 3.45) = 35.87 MPa
 *   cement = 185 / 0.50 = 370.0 kg/m³
 *   V_cement = 0.11746 m³, V_water = 0.185 m³, V_air = 0.020 m³
 *   V_agg = 0.67754 m³ → fine 718.2 kg/m³, coarse 1097.6 kg/m³
 *   total mass 2370.8 kg/m³; ratio 1 : 1.94 : 2.97; volumes sum to 1.000 m³.
 *
 * The w/c ratio, water content, air content and fine-aggregate fraction
 * are engineer-supplied choices — the ACI 211.1 w/c–strength and
 * water-content tables are NOT reproduced. The example carries the
 * mix-proportions plot (1 m³ mass + volume stacks, 2D + 3D), generated from
 * the same engine run as the numbers above.
 */
export const CONCRETE_MIX_DESIGN_EXAMPLE: WorkedExample = {
  title: "Concrete mix design (ACI 211.1 absolute-volume)",
  summary:
    "Proportions a cubic metre of concrete by the ACI 211.1 absolute-volume method: the target mean strength is 35.87 MPa from the 30 MPa characteristic strength, the cement is 370.0 kg/m³ from the supplied water content and w/c ratio, and the remaining volume is aggregate — 718.2 kg/m³ fine and 1097.6 kg/m³ coarse — for a 1 : 1.94 : 2.97 mix by mass. The component volumes sum to exactly 1.000 m³.",
  status: "ok",
  inputs: [
    { label: "Specified characteristic strength f′_c", value: "30 MPa" },
    { label: "Standard deviation s", value: "4 MPa" },
    { label: "Water–cement ratio w/c (supplied)", value: "0.50" },
    { label: "Mixing water (supplied)", value: "185 kg/m³" },
    { label: "Air content", value: "2%" },
    { label: "Specific gravity — cement / fine / coarse", value: "3.15 / 2.65 / 2.70" },
    { label: "Fine aggregate fraction of aggregate volume", value: "0.40" },
  ],
  parameters: [
    { symbol: "f'_c", name: "Specified characteristic strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "s", name: "Standard deviation of past results", value: "4", unit: "MPa", role: "given" },
    { symbol: "f_{cr}", name: "Target mean strength", value: "35.87", unit: "MPa", role: "derived" },
    { symbol: "w/c", name: "Water–cement ratio (supplied)", value: "0.5", unit: "", role: "given" },
    { symbol: "W", name: "Mixing water (supplied)", value: "185", unit: "kg/m³", role: "given" },
    { symbol: "C", name: "Cement content", value: "370", unit: "kg/m³", role: "derived" },
    { symbol: "M_{fine}", name: "Fine aggregate", value: "718.2", unit: "kg/m³", role: "derived" },
    { symbol: "M_{coarse}", name: "Coarse aggregate", value: "1097.6", unit: "kg/m³", role: "derived" },
    { symbol: "M_{tot}", name: "Total mass per m³", value: "2370.8", unit: "kg/m³", role: "derived" },
    { symbol: "1 : fine : coarse", name: "Mix ratio by mass (cement : fine : coarse)", value: "1 : 1.94 : 2.97", unit: "", role: "derived" },
  ],
  results: [
    { key: "f_cr", symbol: "f_{cr}", label: "Target mean strength", value: 35.87, unit: "MPa", classification: "result" },
    { key: "cement_kg_m3", symbol: "C", label: "Cement content", value: 370.0, unit: "kg/m³", classification: "result" },
    { key: "water_kg_m3", symbol: "W", label: "Mixing water", value: 185.0, unit: "kg/m³", classification: "result" },
    { key: "fine_kg_m3", symbol: "M_{fine}", label: "Fine aggregate", value: 718.2, unit: "kg/m³", classification: "result" },
    { key: "coarse_kg_m3", symbol: "M_{coarse}", label: "Coarse aggregate", value: 1097.6, unit: "kg/m³", classification: "result" },
    { key: "total_mass_kg_m3", symbol: "M_{tot}", label: "Total mass per m³", value: 2370.8, unit: "kg/m³", classification: "result" },
    { key: "wc_ratio", symbol: "w/c", label: "Water–cement ratio", value: 0.5, unit: "", classification: "result" },
  ],
  assumptions: [
    "absolute-volume method (ACI 211.1): the component volumes sum to exactly 1.000 m³",
    "target mean strength by the ACI 318 equations f_cr = max(f'_c + 1.34s, f'_c + 2.33s − 3.45)",
    "the w/c ratio, water content, air content and fine-aggregate fraction are engineer-supplied choices, not table look-ups",
    "weights are for dry aggregates at the supplied specific gravities; no moisture correction and no admixture",
  ],
  steps: [
    {
      label: "Target mean strength",
      expression: "f_{cr} = \\max\\left(f'_c + 1.34s,\\ f'_c + 2.33s - 3.45\\right)",
      substituted: "f'_c + 1.34s = 30 + 1.34 × 4 = 35.36 MPa; f'_c + 2.33s − 3.45 = 30 + 2.33 × 4 − 3.45 = 35.87 MPa → f_cr = 35.87 MPa",
      value: 35.87,
      unit: "MPa",
      formulaId: "mix_target_strength",
      citation: "ACI 211.1",
      note: "The larger of the two governs — the mix is designed for the mean, not the characteristic strength.",
    },
    {
      label: "Cement content",
      expression: "C = \\dfrac{W}{w/c}",
      substituted: "C = 185 ÷ 0.5 = 370 kg/m³",
      value: 370.0,
      unit: "kg/m³",
      formulaId: "mix_cement_content",
      citation: "ACI 211.1",
      note: "The w/c ratio is supplied by the engineer (chosen for the target strength and exposure), not looked up from a table.",
    },
    {
      label: "Absolute volumes — cement, water, air",
      expression: "V = \\dfrac{M}{SG \\cdot 1000}",
      substituted: "V_cement = 370 ÷ (3.15 × 1000) = 0.11746 m³; V_water = 185 ÷ 1000 = 0.185 m³; V_air = 2% = 0.02 m³",
      value: 0.11746,
      unit: "m³",
      formulaId: "mix_absolute_volumes",
      citation: "ACI 211.1",
    },
    {
      label: "Aggregate volume and masses",
      expression: "V_{agg} = 1 - V_{cement} - V_{water} - V_{air},\\quad M = V \\cdot SG \\cdot 1000",
      substituted: "V_agg = 1 − 0.11746 − 0.185 − 0.02 = 0.67754 m³; fine (40% of aggregate volume): V = 0.27102 m³ → M = 718.2 kg/m³; coarse: V = 0.40652 m³ → M = 1097.6 kg/m³",
      value: 718.2,
      unit: "kg/m³",
      formulaId: "mix_aggregates",
      citation: "ACI 211.1",
    },
    {
      label: "Yield check and mix ratio",
      expression: "\\sum V = 1.000\\ \\mathrm{m^3},\\quad \\text{ratio} = 1 : \\frac{M_{fine}}{C} : \\frac{M_{coarse}}{C}",
      substituted: "ΣV = 0.11746 + 0.185 + 0.02 + 0.27102 + 0.40652 = 1 m³; total mass = 2370.8 kg/m³; ratio 1 : 1.94 : 2.97 (cement : fine : coarse, by mass)",
      value: 2370.8,
      unit: "kg/m³",
      formulaId: "mix_yield",
      citation: "ACI 211.1",
    },
  ],
  plot: {
    "kind": "mix_proportions",
    "masses": {
      "cement": 370,
      "water": 185,
      "fine": 718.2,
      "coarse": 1097.6
    },
    "volumes": {
      "cement": 0.11746,
      "water": 0.185,
      "air": 0.02,
      "fine": 0.27102,
      "coarse": 0.40652
    },
    "totalMass": 2370.8,
    "fCr": 35.87,
    "wcRatio": 0.5,
    "ratioFine": 1.94,
    "ratioCoarse": 2.97
  },
  checks: [
    { name: "target_above_characteristic", passed: true, detail: "target mean strength 35.87 MPa exceeds the characteristic strength 30 MPa" },
    { name: "yield_is_one_cubic_metre", passed: true, detail: "component volumes sum to 1 m³ — the mix yields exactly 1 m³" },
    { name: "cement_from_wc", passed: true, detail: "cement × w/c = 370 × 0.5 = 185 kg/m³, the supplied water content" },
  ],
  provenance: {
    moduleKey: "mat.concrete_mix_design",
    moduleVersion: "0.1.0",
    formulaId: "mix_target_strength",
    formulaLatex: "f_{cr} = \\max\\left(f'_c + 1.34s,\\ f'_c + 2.33s - 3.45\\right)",
    standard: "ACI 211.1",
  },
};
