import type { WorkedExample } from "./types";

/**
 * Verifiable example: the rational method on the worked catchment
 * (module hyd.rational_runoff, Chow — Applied Hydrology). Every value
 * below is copied from the engine's golden test
 * (services/compute/tests/test_rational_runoff.py) so the fallback shows
 * exactly what the live engine returns for the same catchment.
 *
 * Golden catchment (A = 2.5 km², C = 0.45, L = 800 m, S = 0.02,
 * i = 80 mm/hr GIVEN from the IDF curves at duration Tc):
 *   Tc = 0.01947 × 800^0.77 × 0.02^(−0.385) = 15.1 min
 *   i  = 80 mm/hr (given — read from the local IDF curves, not calculated)
 *   Qp = 0.45 × 80 × 2.5 ÷ 3.6 = 25.0 m³/s
 *   q  = 25.0 ÷ 2.5 = 10.0 m³/s/km²
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const HYDRO_RATIONAL_EXAMPLE: WorkedExample = {
  title: "The rational method — peak runoff from a small catchment",
  summary:
    "A 2.5 km² catchment, runoff coefficient 0.45, 800 m flow path at 2% slope: Kirpich time of concentration 15.1 minutes, design intensity 80 mm/hr, peak discharge 25.0 m³/s. Engine-computed (module hyd.rational_runoff).",
  status: "ok",
  inputs: [
    { label: "Catchment area A", value: "2.5 km²" },
    { label: "Runoff coefficient C", value: "0.45 (mixed urban–grass)" },
    { label: "Longest flow path L", value: "800 m" },
    { label: "Catchment slope S", value: "0.02 (2%)" },
    { label: "Design intensity i", value: "80 mm/hr (IDF, duration = Tc)" },
  ],
  parameters: [
    { symbol: "A", name: "Catchment area", value: "2.5", unit: "km²", role: "given" },
    { symbol: "C", name: "Runoff coefficient", value: "0.45", unit: "", role: "given" },
    { symbol: "L", name: "Longest flow path", value: "800", unit: "m", role: "given" },
    { symbol: "S", name: "Catchment slope", value: "0.02", unit: "", role: "given" },
    { symbol: "T_c", name: "Time of concentration", value: "15.1", unit: "min", role: "derived" },
    { symbol: "i", name: "Design rainfall intensity", value: "80", unit: "mm/hr", role: "given" },
    { symbol: "Q_p", name: "Peak discharge", value: "25.0", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "Tc", symbol: "T_c", label: "Time of concentration", value: 15.1, unit: "min", classification: "result" },
    { key: "Qp", symbol: "Q_p", label: "Peak discharge", value: 25.0, unit: "m³/s", classification: "result" },
    { key: "q", symbol: "q", label: "Specific discharge", value: 10.0, unit: "m³/s/km²", classification: "result" },
  ],
  assumptions: [
    "rational method: small catchment (under ~5 km²), uniform rainfall over the whole catchment, storm duration equal to the time of concentration",
    "the intensity is read from the local IDF curves for a duration equal to Tc and the chosen return period — it is an input here, not calculated",
  ],
  steps: [
    {
      label: "Time of concentration (Kirpich)",
      expression: "T_c = 0.01947\\,L^{0.77}\\,S^{-0.385}",
      substituted: "0.01947 × 800^0.77 × 0.02^(−0.385) = 15.1 min",
      value: 15.1,
      unit: "min",
      formulaId: "kirpich-tc",
      citation: "Chow — Applied Hydrology",
      note: "The time for water from the farthest point to reach the outlet — the storm must last this long for the whole catchment to contribute.",
    },
    {
      label: "Design intensity (IDF, duration = Tc)",
      expression: "i = i_{IDF}(T_c)",
      substituted: "IDF curves for a 15.1-minute duration: i = 80 mm/hr",
      value: 80,
      unit: "mm/hr",
      formulaId: "idf-intensity",
      citation: "Chow — Applied Hydrology",
      note: "Short storms are more intense: the 15-minute intensity is far higher than the hourly one. The intensity is a given input, read from the local IDF curves — not calculated here.",
    },
    {
      label: "Peak discharge (rational method)",
      expression: "Q_p = \\frac{C\\,i\\,A}{3.6}",
      substituted: "0.45 × 80 × 2.5 ÷ 3.6 = 25.0 m³/s",
      value: 25.0,
      unit: "m³/s",
      formulaId: "rational-method",
      citation: "Chow — Applied Hydrology",
      note: "The 3.6 converts mm/hr over km² into m³/s. Only the C fraction of the rain becomes runoff — the rest infiltrates or ponds.",
    },
    {
      label: "Specific discharge",
      expression: "q = \\frac{Q_p}{A}",
      substituted: "25.0 ÷ 2.5 = 10.0 m³/s/km²",
      value: 10.0,
      unit: "m³/s/km²",
      formulaId: "specific-discharge",
      citation: "Chow — Applied Hydrology",
      note: "Peak discharge per unit catchment area — a sanity scale for the result.",
    },
  ],
  checks: [
    { name: "tc_positive", passed: true, detail: "time of concentration Tc = 15.1 min must be positive" },
    { name: "qp_positive", passed: true, detail: "peak discharge Qp = 25.0 m³/s must be positive" },
    {
      name: "duration_equals_tc",
      passed: true,
      detail: "The design storm lasts 15.1 minutes — the time of concentration — so the whole catchment contributes to the peak.",
    },
  ],
  provenance: {
    moduleKey: "hyd.rational_runoff",
    moduleVersion: "0.1.0",
    formulaId: "rational-method",
    formulaLatex: "Q_p = \\frac{C\\,i\\,A}{3.6}",
    standard: "Chow — Applied Hydrology",
  },
  plot: {
    kind: "rational_profile",
    areaKm2: 2.5,
    runoffCoefficient: 0.45,
    flowPathM: 800.0,
    slope: 0.02,
    dropM: 16.0,
    TcMin: 15.1,
    intensityMmHr: 80.0,
    Qp: 25.0,
    q: 10.0,
    lengthUnit: "m",
    dischargeUnit: "m\u00b3/s",
  },
};
