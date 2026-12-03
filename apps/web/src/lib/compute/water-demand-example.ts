import type { WorkedExample } from "./types";

/**
 * Verifiable example: water demand & storage for a town of 10,000 people
 * (module hyd.water_demand). Every value below is copied from the engine's
 * golden test (services/compute/tests/test_water_demand.py) so the fallback
 * shows exactly what the live engine returns for the same town.
 *
 * Golden town (population 10,000, per-capita 150 L/person/day — a DESIGN
 * ASSUMPTION, not a universal constant; peak-day factor 1.5, peak-hour
 * factor 2.5, no losses, storage 0.5 days of peak-day demand + 100 m³
 * fire reserve):
 *   ADD = 10,000 × 150 = 1,500,000 L/day = 1500.0 m³/day = 17.361 L/s
 *   peak-day = 2250.0 m³/day = 26.042 L/s
 *   peak-hour = 3750.0 m³/day = 43.403 L/s
 *   storage = 2250 × 0.5 + 100 = 1225.0 m³
 *
 * The plot below is the demand ladder and the storage stack.
 */
export const WATER_DEMAND_EXAMPLE: WorkedExample = {
  title: "Water demand & storage — town of 10,000",
  summary: "Average and peak water demand for a town of 10,000 people at 150 L/person/day — a stated design assumption, with the WHO guidance ranges (about 20 basic, 50 intermediate, 100+ optimal) carried in the assumptions — and the service-reservoir storage that demand needs: half a day of peak-day demand plus a 100 m³ fire reserve.",
  status: "ok",
  inputs: [
    { label: "Design population P", value: "10,000 persons" },
    { label: "Per-capita use q", value: "150 L/person/day (design assumption)" },
    { label: "Peak-day factor f_day", value: "1.5" },
    { label: "Peak-hour factor f_hour", value: "2.5" },
    { label: "Losses / unaccounted-for water", value: "0%" },
    { label: "Storage held", value: "0.5 days of peak-day demand" },
    { label: "Fire reserve V_fire", value: "100 m³" },
  ],
  parameters: [
    { symbol: "P", name: "Design population", value: "10,000", unit: "persons", role: "given" },
    { symbol: "q", name: "Per-capita water use", value: "150", unit: "L/person/day", role: "given" },
    { symbol: "f_{day}", name: "Peak-day factor", value: "1.5", unit: "", role: "given" },
    { symbol: "f_{hour}", name: "Peak-hour factor", value: "2.5", unit: "", role: "given" },
    { symbol: "losses", name: "Losses / unaccounted-for water", value: "0", unit: "%", role: "given" },
    { symbol: "ADD", name: "Average daily demand", value: "1500.0", unit: "m³/day", role: "derived" },
    { symbol: "ADD_{gross}", name: "Grossed-up average daily demand", value: "1500.0", unit: "m³/day", role: "derived" },
    { symbol: "Q_{peak,day}", name: "Peak-day demand", value: "2250.0", unit: "m³/day", role: "derived" },
    { symbol: "Q_{peak,hour}", name: "Peak-hour demand", value: "3750.0", unit: "m³/day", role: "derived" },
    { symbol: "t_{storage}", name: "Storage held (days of peak-day demand)", value: "0.5", unit: "days", role: "given" },
    { symbol: "V_{fire}", name: "Fire reserve", value: "100", unit: "m³", role: "given" },
    { symbol: "V", name: "Service-reservoir storage", value: "1225.0", unit: "m³", role: "derived" },
  ],
  results: [
    { key: "ADD_m3d", symbol: "ADD", label: "Average daily demand", value: 1500.0, unit: "m³/day", classification: "result" },
    { key: "ADD_Ls", symbol: "ADD", label: "Average daily demand", value: 17.361, unit: "L/s", classification: "result" },
    { key: "ADD_gross_m3d", symbol: "ADD_{gross}", label: "Grossed-up average daily demand", value: 1500.0, unit: "m³/day", classification: "result" },
    { key: "peak_day_m3d", symbol: "Q_{peak,day}", label: "Peak-day demand", value: 2250.0, unit: "m³/day", classification: "result" },
    { key: "peak_day_Ls", symbol: "Q_{peak,day}", label: "Peak-day demand", value: 26.042, unit: "L/s", classification: "result" },
    { key: "peak_hour_m3d", symbol: "Q_{peak,hour}", label: "Peak-hour demand", value: 3750.0, unit: "m³/day", classification: "result" },
    { key: "peak_hour_Ls", symbol: "Q_{peak,hour}", label: "Peak-hour demand", value: 43.403, unit: "L/s", classification: "result" },
    { key: "storage_m3", symbol: "V", label: "Service-reservoir storage", value: 1225.0, unit: "m³", classification: "result" },
  ],
  assumptions: [
    "per-capita use q = 150 L/person/day is a DESIGN ASSUMPTION for this scheme — it is not a universal constant. WHO domestic water quantity guidance puts basic access at about 20 L/person/day, intermediate at about 50, and optimal at 100 and above; the scheme's design figure sits above those minima and must come from its own guideline",
    "peak-day factor 1.5 and peak-hour factor 2.5 are stated design assumptions, not measured values for this scheme — small communities peak harder than large ones, so the factors should come from the scheme's own guideline where one exists",
    "losses / unaccounted-for water 0% is taken as given (0 = no losses assumed)",
    "service storage 0.5 days of peak-day demand plus 100 m³ fire reserve is a stated design assumption — it is balancing + emergency storage for a service reservoir, not a source-yield or treatment-plant sizing",
  ],
  steps: [
    {
      label: "Average daily demand",
      expression: "ADD = P \\cdot q",
      substituted: "ADD = 10,000 × 150 = 1,500,000 L/day = 1500.0 m³/day",
      value: 1500.0,
      unit: "m³/day",
      formulaId: "demand_average",
      citation: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
    },
    {
      label: "Grossed-up average demand (losses)",
      expression: "ADD_{gross} = ADD",
      substituted: "no losses allowed for (losses = 0%) → ADD_gross = ADD = 1500.0 m³/day",
      value: 1500.0,
      unit: "m³/day",
      formulaId: "demand_average",
      citation: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
    },
    {
      label: "Peak-day demand",
      expression: "Q_{peak,day} = ADD_{gross} \\cdot f_{day}",
      substituted: "Q_peak,day = 1500.0·1.5 = 2250.0 m³/day  (26.042 L/s)",
      value: 2250.0,
      unit: "m³/day",
      formulaId: "demand_peak_day",
      citation: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
    },
    {
      label: "Peak-hour demand",
      expression: "Q_{peak,hour} = ADD_{gross} \\cdot f_{hour}",
      substituted: "Q_peak,hour = 1500.0·2.5 = 3750.0 m³/day = 43.403 L/s",
      value: 3750.0,
      unit: "m³/day",
      formulaId: "demand_peak_hour",
      citation: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
    },
    {
      label: "Service-reservoir storage",
      expression: "V = Q_{peak,day} \\cdot t_{storage} + V_{fire}",
      substituted: "V = 2250.0·0.5 + 100 = 1125.0 + 100 = 1225.0 m³",
      value: 1225.0,
      unit: "m³",
      formulaId: "demand_storage",
      citation: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
    },
  ],
  checks: [
    { name: "demand_positive", passed: true, detail: "average demand ADD = 1500.0 m³/day must be positive" },
    { name: "peak_hour_above_average", passed: true, detail: "peak-hour demand 3750.0 m³/day must be at least the average 1500.0 m³/day" },
    { name: "storage_non_negative", passed: true, detail: "storage V = 1225.0 m³ must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "hyd.water_demand",
    moduleVersion: "0.1.0",
    formulaId: "demand_peak_hour",
    formulaLatex: "Q_{peak,hour} = ADD_{gross} \\cdot f_{hour}",
    standard: "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions",
  },
  plot: {
    kind: "water_demand",
    ADDm3d: 1500.0,
    ADDGrossM3d: 1500.0,
    peakDayM3d: 2250.0,
    peakHourM3d: 3750.0,
    storageBalanceM3: 1125.0,
    fireM3: 100.0,
    storageM3: 1225.0,
    storageDays: 0.5,
    demandUnit: "m\u00b3/day",
    volumeUnit: "m\u00b3",
  },
};
