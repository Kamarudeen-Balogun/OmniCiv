import type { WorkedExample } from "./types";

/**
 * Verifiable example: rapid sand filtration for the worked plant (module
 * env.water_filtration, Ten States Standards practice). Every value below
 * is copied from the engine's golden test
 * (services/compute/tests/test_water_filtration.py) so the fallback shows
 * exactly what the live engine returns for the same plant.
 *
 * Golden plant (Q = 10,000 m³/day, v = 5 m/h, n = 4 beds, backwash
 * 30 m/h for 10 minutes, one backwash per bed per day):
 *   Q_h = 10,000 ÷ 24 = 416.67 m³/h
 *   A = 416.67 ÷ 5 = 83.33 m²
 *   A_f = 83.33 ÷ 4 = 20.83 m² — rounded UP to 21 m² each
 *   A_prov = 4 × 21 = 84 m²
 *   v_actual = 416.67 ÷ 84 = 4.96 m/h (under the 5 m/h design rate)
 *   v_one_out = 416.67 ÷ (3 × 21) = 6.61 m/h — ABOVE the design rate:
 *     with one bed out for backwash the remaining three carry the whole
 *     flow faster. A limitation, not a failure: the plant runs faster
 *     during backwash, or carries a standby bed.
 *   V_bw = 30 × (10/60) × 21 × 4 × 1 = 420 m³/day = 4.2% of production
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified sizing exactly, and adds the one-out rate
 * the hand example's "one bed out" assumption glossed over.
 */
export const WATER_FILTRATION_EXAMPLE: WorkedExample = {
  title: "Rapid sand filtration — sizing the filter beds",
  summary:
    "A 10,000 m³/day plant at a filtration rate of 5 m/h needs 83.33 m² of filter area: four beds of 21 m² each, running at 4.96 m/h, with backwash taking 4.2% of production. With one bed out for backwash the rate on the remaining three rises to 6.61 m/h — above the design rate, so the plant runs faster during backwash or carries a standby bed. Ten States Standards practice (module env.water_filtration).",
  status: "ok",
  inputs: [
    { label: "Mode", value: "Design — size the beds from flow and rate" },
    { label: "Design flow Q", value: "10,000 m³/day" },
    { label: "Filtration rate v", value: "5 m/h" },
    { label: "Number of filter beds", value: "4" },
    { label: "Backwash rate", value: "30 m/h for 10 minutes" },
    { label: "Backwashes per bed per day", value: "1" },
  ],
  parameters: [
    { symbol: "solve\\_for", name: "Mode", value: "design", unit: "", role: "given" },
    { symbol: "Q", name: "Design flow", value: "10,000", unit: "m³/day", role: "given" },
    { symbol: "v", name: "Filtration rate", value: "5", unit: "m/h", role: "given" },
    { symbol: "n", name: "Number of filter beds", value: "4", unit: "", role: "given" },
    { symbol: "v_{bw}", name: "Backwash rate", value: "30", unit: "m/h", role: "given" },
    { symbol: "t_{bw}", name: "Backwash duration", value: "10", unit: "min", role: "given" },
    { symbol: "N_{bw}", name: "Backwashes per bed per day", value: "1", unit: "", role: "given" },
    { symbol: "Q_h", name: "Design flow (hourly)", value: "416.67", unit: "m³/h", role: "derived" },
    { symbol: "A", name: "Total filter area", value: "83.33", unit: "m²", role: "derived" },
    { symbol: "A_f", name: "Area per filter", value: "21", unit: "m²", role: "derived" },
    { symbol: "A_{prov}", name: "Area provided", value: "84.00", unit: "m²", role: "derived" },
    { symbol: "v_{actual}", name: "Actual filtration rate", value: "4.96", unit: "m/h", role: "derived" },
    { symbol: "V_{bw}", name: "Backwash water per day", value: "420.00", unit: "m³/day", role: "derived" },
    { symbol: "%_{bw}", name: "Backwash share of production", value: "4.20", unit: "%", role: "derived" },
    { symbol: "v_{one\\ out}", name: "Rate with one bed out of service", value: "6.61", unit: "m/h", role: "derived" },
  ],
  results: [
    { key: "Q_m3_h", symbol: "Q_h", label: "Design flow (hourly)", value: 416.67, unit: "m³/h", classification: "intermediate" },
    { key: "filter_area", symbol: "A", label: "Total filter area", value: 83.33, unit: "m²", classification: "result" },
    { key: "bed_area", symbol: "A_f", label: "Area per filter", value: 21, unit: "m²", classification: "result" },
    { key: "area_provided", symbol: "A_{prov}", label: "Area provided", value: 84, unit: "m²", classification: "result" },
    { key: "v_actual", symbol: "v_{actual}", label: "Actual filtration rate", value: 4.96, unit: "m/h", classification: "result" },
    { key: "backwash_m3_day", symbol: "V_{bw}", label: "Backwash water per day", value: 420, unit: "m³/day", classification: "result" },
    { key: "backwash_pct", symbol: "%_{bw}", label: "Backwash share of production", value: 4.2, unit: "%", classification: "result" },
    { key: "v_one_out", symbol: "v_{one\\ out}", label: "Rate with one bed out of service", value: 6.61, unit: "m/h", classification: "result" },
  ],
  assumptions: [
    "rapid sand filtration at the given design rate — the rate is a design input, not looked up from a table",
    "bed area rounded UP to whole m² in design mode, so the actual rate stays at or under the design rate",
    "one backwash per bed per day by default — the backwash volume scales with the backwashes-per-day input",
    "the backwash share is reported, not judged — the plant is sized on net, not gross, production",
  ],
  steps: [
    {
      label: "Design flow in m³ per hour",
      expression: "Q_h = Q \\div 24",
      substituted: "10,000 ÷ 24 = 416.67 m³/h",
      value: 416.67,
      unit: "m³/h",
      formulaId: "filter-flow",
      citation: "Ten States Standards — Recommended Standards for Water Works",
      note: "Filtration rates are per hour, so the daily flow has to come down to an hourly rate first.",
    },
    {
      label: "Total filter area",
      expression: "A = \\frac{Q_h}{v}",
      substituted: "416.67 ÷ 5 = 83.33 m²",
      value: 83.33,
      unit: "m²",
      formulaId: "filter-area",
      citation: "Ten States Standards — Recommended Standards for Water Works",
      note: "The whole sizing: area is flow divided by rate. Slower filtration means a bigger plant.",
    },
    {
      label: "Area per bed",
      expression: "A_f = \\frac{A}{n}",
      substituted: "83.33 ÷ 4 = 20.83 m² — rounded UP to 21 m² each",
      value: 21,
      unit: "m²",
      formulaId: "filter-per-bed",
      citation: "Ten States Standards — Recommended Standards for Water Works",
      note: "4 beds of 21 m² give 84 m² in total. Rounded UP — rounding down would leave the actual rate above the design rate.",
    },
    {
      label: "Actual filtration rate",
      expression: "v_{actual} = \\frac{Q_h}{A_{prov}}",
      substituted: "416.67 ÷ 84.00 = 4.96 m/h (design rate 5 m/h)",
      value: 4.96,
      unit: "m/h",
      formulaId: "filter-actual-rate",
      citation: "Ten States Standards — Recommended Standards for Water Works",
      note: "The rate the water really filters at, on the beds as built — under the design rate when the beds were rounded up.",
    },
    {
      label: "Backwash water per day",
      expression: "V_{bw} = v_{bw}\\,t_{bw}\\,A_f \\times n \\times N_{bw}",
      substituted: "30 × (10/60) × 21 × 4 × 1 = 420.00 m³/day — 4.20% of production",
      value: 420,
      unit: "m³/day",
      formulaId: "filter-backwash",
      citation: "Ten States Standards — Recommended Standards for Water Works",
      note: "Backwash is not free water: it goes back through the filters. It is why the plant is sized on net, not gross, production.",
    },
  ],
  checks: [
    { name: "area_positive", passed: true, detail: "total filter area A = 83.33 m² must be positive" },
    { name: "actual_rate_under_design", passed: true, detail: "actual filtration rate 4.96 m/h must not exceed the design rate 5 m/h" },
    { name: "backwash_non_negative", passed: true, detail: "backwash water 420.00 m³/day must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "env.water_filtration",
    moduleVersion: "0.1.0",
    formulaId: "filter-area",
    formulaLatex: "A = \\frac{Q_h}{v}",
    standard: "Ten States Standards — Recommended Standards for Water Works",
  },
  plot: {
    kind: "filter_beds",
    nBeds: 4,
    bedArea: 21,
    bedSideM: 4.58,
    totalArea: 83.33,
    areaProvided: 84,
    filtrationRate: 5.0,
    vActual: 4.96,
    vOneOut: 6.61,
    Qm3h: 416.67,
    backwashM3Day: 420.0,
    backwashPct: 4.2,
    lengthUnit: "m",
  },
};
