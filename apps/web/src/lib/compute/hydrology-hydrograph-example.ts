import type { WorkedExample } from "./types";

/**
 * Verifiable example: rainfall excess to a hydrograph peak on the worked
 * catchment (module hyd.unit_hydrograph, Chow — Applied Hydrology).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_unit_hydrograph.py) so the fallback shows
 * exactly what the live engine returns for the same storm.
 *
 * Golden storm (P = 80 mm, losses 30 mm, A = 2.5 km², T_b = 6 hr,
 * triangular shape):
 *   P_e  = 80 − 30 = 50 mm
 *   V    = 0.05 m × 2.5 × 10⁶ m² = 125,000 m³
 *   Qp   = 2 × 125,000 ÷ (6 × 3,600) = 11.57 m³/s
 *   Qavg = 125,000 ÷ 21,600 = 5.79 m³/s (exactly half the peak)
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const HYDRO_HYDROGRAPH_EXAMPLE: WorkedExample = {
  title: "From rainfall excess to a hydrograph peak",
  summary:
    "An 80 mm storm loses 30 mm to infiltration, leaving 50 mm of excess over the same 2.5 km² catchment: 125,000 m³ of runoff, peaking at 11.57 m³/s on a 6-hour triangular hydrograph. Engine-computed (module hyd.unit_hydrograph).",
  status: "ok",
  inputs: [
    { label: "Storm rainfall", value: "80 mm" },
    { label: "Losses (infiltration + storage)", value: "30 mm" },
    { label: "Catchment area A", value: "2.5 km²" },
    { label: "Hydrograph base time T_b", value: "6 hr (triangular shape assumed)" },
  ],
  parameters: [
    { symbol: "P", name: "Storm rainfall", value: "80", unit: "mm", role: "given" },
    { symbol: "L", name: "Losses", value: "30", unit: "mm", role: "given" },
    { symbol: "P_e", name: "Rainfall excess", value: "50", unit: "mm", role: "derived" },
    { symbol: "A", name: "Catchment area", value: "2.5", unit: "km²", role: "given" },
    { symbol: "T_b", name: "Hydrograph base time", value: "6", unit: "hr", role: "given" },
    { symbol: "V", name: "Runoff volume", value: "125,000", unit: "m³", role: "derived" },
    { symbol: "Q_p", name: "Peak discharge", value: "11.57", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "Pe", symbol: "P_e", label: "Rainfall excess", value: 50, unit: "mm", classification: "result" },
    { key: "runoff_volume", symbol: "V", label: "Runoff volume", value: 125000, unit: "m³", classification: "result" },
    { key: "Qp", symbol: "Q_p", label: "Peak discharge", value: 11.57, unit: "m³/s", classification: "result" },
    { key: "Qavg", symbol: "Q_{avg}", label: "Average flow", value: 5.79, unit: "m³/s", classification: "result" },
  ],
  assumptions: [
    "triangular hydrograph shape assumed — a simplification; a real hydrograph rises faster than it falls",
    "losses are taken as a single lump; the infiltration lesson shows how losses actually vary through a storm",
  ],
  steps: [
    {
      label: "Rainfall excess",
      expression: "P_e = P - L",
      substituted: "80 − 30 = 50 mm",
      value: 50,
      unit: "mm",
      formulaId: "rainfall-excess",
      citation: "Chow — Applied Hydrology",
      note: "Only the excess becomes runoff — the losses never reach the channel.",
    },
    {
      label: "Runoff volume",
      expression: "V = P_e\\,A",
      substituted: "0.05 m × 2.5 × 10⁶ m² = 125,000 m³",
      value: 125000,
      unit: "m³",
      formulaId: "runoff-volume",
      citation: "Chow — Applied Hydrology",
      note: "The area under the hydrograph must equal this volume.",
    },
    {
      label: "Peak discharge (triangular hydrograph)",
      expression: "Q_p = \\frac{2V}{T_b}",
      substituted: "2 × 125,000 ÷ (6 × 3,600) = 11.57 m³/s",
      value: 11.57,
      unit: "m³/s",
      formulaId: "triangular-peak",
      citation: "Chow — Applied Hydrology",
      note: "A triangle's area is half base times height, so the peak is twice the volume over the base time.",
    },
    {
      label: "Average flow over the hydrograph",
      expression: "Q_{avg} = \\frac{V}{T_b}",
      substituted: "125,000 ÷ 21,600 = 5.79 m³/s",
      value: 5.79,
      unit: "m³/s",
      formulaId: "hydrograph-average",
      citation: "Chow — Applied Hydrology",
      note: "Exactly half the peak — as a triangle requires. A check that the shape and the volume agree.",
    },
  ],
  checks: [
    { name: "excess_positive", passed: true, detail: "rainfall excess Pe = 50 mm must be positive" },
    { name: "qp_positive", passed: true, detail: "peak discharge Qp = 11.57 m³/s must be positive" },
    {
      name: "volume_conserved",
      passed: true,
      detail: "The triangular hydrograph's area (½ × 6 hr × 11.57 m³/s) is 125,000 m³ — the runoff volume.",
    },
  ],
  provenance: {
    moduleKey: "hyd.unit_hydrograph",
    moduleVersion: "0.1.0",
    formulaId: "triangular-peak",
    formulaLatex: "Q_p = \\frac{2V}{T_b}",
    standard: "Chow — Applied Hydrology",
  },
  plot: {
    kind: "unit_hydrograph",
    rainfallMm: 80.0,
    lossesMm: 30.0,
    rainfallExcessMm: 50.0,
    areaKm2: 2.5,
    baseTimeHr: 6.0,
    peakTimeHr: 3.0,
    runoffVolumeM3: 125000.0,
    Qp: 11.57,
    Qavg: 5.79,
    dischargeUnit: "m\u00b3/s",
  },
};
