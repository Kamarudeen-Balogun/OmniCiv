import type { WorkedExample } from "./types";

/**
 * Verifiable example: bar bending schedule for a small beam/stirrup set
 * (module general.bar_bending_schedule). Every value below is copied from
 * the engine's golden test (services/compute/tests/test_bar_bending_schedule.py)
 * so the fallback shows exactly what the live engine returns for the same bars.
 *
 * Golden schedule (5% wastage):
 *   B1: 4 No. Y16 straight, 6000 mm → w = 16²/162 = 1.5802 kg/m,
 *       9.481 kg/bar, 37.926 kg
 *   B2: 2 No. Y12 straight, 6000 mm → w = 12²/162 = 0.8889 kg/m,
 *       5.333 kg/bar, 10.667 kg
 *   S1: 20 No. Y8 stirrups, 300+500+300+500 + 160 hook = 1760 mm →
 *       w = 8²/162 = 0.3951 kg/m, 0.695 kg/bar, 13.906 kg
 *   Totals: 26 bars, 71.200 m, net 62.499 kg, with wastage 65.624 kg.
 *
 * Shape codes are labels only (BS 8666 "00"/"51" as drawn) — no geometry
 * is derived from a code; the segment lengths are the geometry.
 * The diagram (2D developed-length schedule) is carried in `plot` below,
 * copied from the engine's own plot output for this run.
 */
export const BAR_BENDING_SCHEDULE_EXAMPLE: WorkedExample = {
  title: "Bar bending schedule — beam bars and stirrups",
  summary:
    "Schedules reinforcement by mark: the cutting length is the sum of the bar's segment lengths plus the hook allowance, the unit weight is d²/162 kg/m, and the mark weight is unit weight × cutting length × number of bars. The schedule totals 26 bars and 71.2 m of bar at 62.499 kg net (65.624 kg with the 5% wastage allowance). Shape codes are carried as labels only — the segment lengths are the geometry.",
  status: "ok",
  inputs: [
    { label: "Mark B1", value: "4 No. Y16, straight, 6000 mm" },
    { label: "Mark B2", value: "2 No. Y12, straight, 6000 mm" },
    { label: "Mark S1", value: "20 No. Y8 stirrups, 300+500+300+500 mm + 160 mm hook allowance" },
    { label: "Wastage / laps allowance", value: "5%" },
  ],
  parameters: [
    { symbol: "p", name: "Wastage / laps allowance", value: "5", unit: "%", role: "given" },
    { symbol: "B1", name: "Mark B1 — 4 No. Y16, shape 00, cutting length 6000 mm", value: "37.926", unit: "kg", role: "derived" },
    { symbol: "B2", name: "Mark B2 — 2 No. Y12, shape 00, cutting length 6000 mm", value: "10.667", unit: "kg", role: "derived" },
    { symbol: "S1", name: "Mark S1 — 20 No. Y8, shape 51, cutting length 1760 mm", value: "13.906", unit: "kg", role: "derived" },
    { symbol: "W_{tot}", name: "Total weight (net)", value: "62.499", unit: "kg", role: "derived" },
    { symbol: "L_{tot}", name: "Total bar length", value: "71.2", unit: "m", role: "derived" },
  ],
  results: [
    { key: "total_weight_kg", symbol: "W_{tot}", label: "Total weight (net)", value: 62.499, unit: "kg", classification: "result" },
    { key: "total_weight_with_waste_kg", symbol: "W_{waste}", label: "Total weight with 5% wastage", value: 65.624, unit: "kg", classification: "result" },
    { key: "total_length_m", symbol: "L_{tot}", label: "Total bar length", value: 71.2, unit: "m", classification: "result" },
    { key: "total_bars", symbol: "n_{tot}", label: "Total number of bars", value: 26, unit: "", classification: "result" },
    { key: "marks_count", symbol: "n_{marks}", label: "Number of marks", value: 3, unit: "", classification: "result" },
  ],
  assumptions: [
    "unit weight w = d²/162 kg/m (steel density 7850 kg/m³) — the conventional bar-weight relation",
    "cutting length is the sum of the stated segment lengths plus the user-supplied hook/bend allowance; no bend deduction is applied",
    "weights are for dry bars as drawn; no allowance for laps unless included in the wastage percentage",
  ],
  steps: [
    {
      label: "Mark B1 — cutting length and weight",
      expression: "L_c = \\sum s_i + h,\\quad w = \\frac{d^2}{162},\\quad W = w\\,L_c\\,n",
      substituted: "L_c = 6000 = 6000 mm = 6 m; w = 16²/162 = 1.5802 kg/m; W = 1.5802 × 6 × 4 = 37.926 kg",
      value: 37.926,
      unit: "kg",
      formulaId: "bbs_mark_weight",
      citation: "BS 8666",
      note: "4 No. Y16, shape code 00 (label only — geometry is the segment lengths); weight per bar 9.481 kg.",
    },
    {
      label: "Mark B2 — cutting length and weight",
      expression: "L_c = \\sum s_i + h,\\quad w = \\frac{d^2}{162},\\quad W = w\\,L_c\\,n",
      substituted: "L_c = 6000 = 6000 mm = 6 m; w = 12²/162 = 0.8889 kg/m; W = 0.8889 × 6 × 2 = 10.667 kg",
      value: 10.667,
      unit: "kg",
      formulaId: "bbs_mark_weight",
      citation: "BS 8666",
      note: "2 No. Y12, shape code 00 (label only — geometry is the segment lengths); weight per bar 5.333 kg.",
    },
    {
      label: "Mark S1 — cutting length and weight",
      expression: "L_c = \\sum s_i + h,\\quad w = \\frac{d^2}{162},\\quad W = w\\,L_c\\,n",
      substituted: "L_c = 300 + 500 + 300 + 500 + 160 (hook allowance) = 1760 mm = 1.76 m; w = 8²/162 = 0.3951 kg/m; W = 0.3951 × 1.76 × 20 = 13.906 kg",
      value: 13.906,
      unit: "kg",
      formulaId: "bbs_mark_weight",
      citation: "BS 8666",
      note: "20 No. Y8, shape code 51 (label only — geometry is the segment lengths); weight per bar 0.695 kg.",
    },
    {
      label: "Schedule total weight",
      expression: "W_{tot} = \\sum W,\\quad W_{waste} = W_{tot}\\left(1 + \\frac{p}{100}\\right)",
      substituted: "W_tot = 37.926 + 10.667 + 13.906 = 62.499 kg; with 5% wastage: 62.499 × 1.05 = 65.624 kg",
      value: 65.624,
      unit: "kg",
      formulaId: "bbs_total_weight",
      citation: "BS 8666",
    },
  ],
  plot: {
    kind: "bbs_schedule",
    rows: [
        { mark: "B1", diameterMm: 16.0, shapeCode: "00", segmentsMm: [6000.0], hookAllowanceMm: 0.0, cuttingLengthMm: 6000.0, unitWeightKgM: 1.5802, weightPerBarKg: 9.481, count: 4, weightKg: 37.926 },
        { mark: "B2", diameterMm: 12.0, shapeCode: "00", segmentsMm: [6000.0], hookAllowanceMm: 0.0, cuttingLengthMm: 6000.0, unitWeightKgM: 0.8889, weightPerBarKg: 5.333, count: 2, weightKg: 10.667 },
        { mark: "S1", diameterMm: 8.0, shapeCode: "51", segmentsMm: [300.0, 500.0, 300.0, 500.0], hookAllowanceMm: 160.0, cuttingLengthMm: 1760.0, unitWeightKgM: 0.3951, weightPerBarKg: 0.695, count: 20, weightKg: 13.906 },
      ],
    totalWeightKg: 62.499,
    totalWeightWithWasteKg: 65.624,
    totalLengthM: 71.2,
    totalBars: 26,
    wastePct: 5.0,
  },
  checks: [
    { name: "total_weight_positive", passed: true, detail: "total weight 62.499 kg is positive" },
    { name: "cutting_lengths_positive", passed: true, detail: "every mark has a positive cutting length" },
  ],
  provenance: {
    moduleKey: "general.bar_bending_schedule",
    moduleVersion: "0.1.0",
    formulaId: "bbs_mark_weight",
    formulaLatex: "W = w\\,L_c\\,n,\\quad w = \\frac{d^2}{162}",
    standard: "BS 8666",
  },
};
