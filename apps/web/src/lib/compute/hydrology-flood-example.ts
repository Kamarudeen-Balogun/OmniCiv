import type { WorkedExample } from "./types";

/**
 * Verifiable example: the 100-year flood by Gumbel (module
 * hyd.flood_frequency, Chow — Applied Hydrology). Every value below is
 * copied from the engine's golden test
 * (services/compute/tests/test_flood_frequency.py) so the fallback shows
 * exactly what the live engine returns for the same record.
 *
 * Golden record (20 years of annual maxima, mean 45 m³/s, standard
 * deviation 12 m³/s, T = 100 years):
 *   β    = 12 × √6/π = 9.36 m³/s
 *   u    = 45 − 0.5772 × 9.36 = 39.60 m³/s
 *   y100 = −ln(−ln(0.99)) = 4.60
 *   Q100 = 39.5995 + 9.3564 × 4.6001 = 82.6 m³/s (unrounded chain —
 *          rounding never happens mid-chain)
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const HYDRO_FLOOD_EXAMPLE: WorkedExample = {
  title: "Flood frequency — the 100-year flood by Gumbel",
  summary:
    "Twenty years of annual maximum flows (mean 45 m³/s, standard deviation 12 m³/s) give a 100-year flood of 82.6 m³/s by the Gumbel distribution. Engine-computed (module hyd.flood_frequency).",
  status: "ok",
  inputs: [
    { label: "Annual maxima record", value: "20 years" },
    { label: "Mean annual maximum", value: "45 m³/s" },
    { label: "Standard deviation", value: "12 m³/s" },
    { label: "Return period T", value: "100 years" },
  ],
  parameters: [
    { symbol: "\\bar{Q}", name: "Mean annual maximum", value: "45", unit: "m³/s", role: "given" },
    { symbol: "s", name: "Standard deviation", value: "12", unit: "m³/s", role: "given" },
    { symbol: "n", name: "Record length", value: "20", unit: "years", role: "given" },
    { symbol: "T", name: "Return period", value: "100", unit: "years", role: "given" },
    { symbol: "\\beta", name: "Gumbel scale parameter", value: "9.36", unit: "m³/s", role: "derived" },
    { symbol: "u", name: "Gumbel location parameter", value: "39.6", unit: "m³/s", role: "derived" },
    { symbol: "y_T", name: "Reduced variate", value: "4.6", unit: "", role: "derived" },
    { symbol: "Q_T", name: "100-year flood", value: "82.6", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "beta", symbol: "\\beta", label: "Gumbel scale parameter", value: 9.36, unit: "m³/s", classification: "intermediate" },
    { key: "gumbel_location", symbol: "u", label: "Gumbel location parameter", value: 39.6, unit: "m³/s", classification: "intermediate" },
    { key: "y_T", symbol: "y_T", label: "Reduced variate", value: 4.6, unit: "", classification: "intermediate" },
    { key: "Q_T", symbol: "Q_T", label: "T-year flood", value: 82.6, unit: "m³/s", classification: "result" },
  ],
  assumptions: [
    "annual maxima are independent and identically distributed; the Gumbel distribution fits them",
    "20 years of record is short for a 100-year estimate — the result is an extrapolation, and its uncertainty is large",
  ],
  steps: [
    {
      label: "Gumbel scale parameter",
      expression: "\\beta = s\\,\\frac{\\sqrt{6}}{\\pi}",
      substituted: "12 × 0.7797 = 9.36 m³/s",
      value: 9.36,
      unit: "m³/s",
      formulaId: "gumbel-scale",
      citation: "Chow — Applied Hydrology",
      note: "The scale carries the record's spread into the distribution.",
    },
    {
      label: "Gumbel location parameter",
      expression: "u = \\bar{Q} - 0.5772\\,\\beta",
      substituted: "45 − 0.5772 × 9.36 = 39.6 m³/s",
      value: 39.6,
      unit: "m³/s",
      formulaId: "gumbel-location",
      citation: "Chow — Applied Hydrology",
      note: "0.5772 is the Euler–Mascheroni constant — the Gumbel mean sits 0.5772 scale units above its location.",
    },
    {
      label: "Reduced variate for T = 100 years",
      expression: "y_T = -\\ln\\left(-\\ln\\left(1 - \\tfrac{1}{T}\\right)\\right)",
      substituted: "−ln(−ln(0.99)) = 4.6",
      value: 4.6,
      unit: "",
      formulaId: "gumbel-variate",
      citation: "Chow — Applied Hydrology",
      note: "The variate grows slowly with T: 2.25 for 10 years, 3.90 for 50, 4.60 for 100.",
    },
    {
      label: "100-year flood",
      expression: "Q_T = u + \\beta\\,y_T",
      substituted: "39.5995 + 9.3564 × 4.6001 = 82.6 m³/s",
      value: 82.6,
      unit: "m³/s",
      formulaId: "gumbel-quantile",
      citation: "Chow — Applied Hydrology",
      note: "A 100-year flood has a 1-in-100 chance of being equalled or exceeded in any single year — not once in 100 years. A 100-year flood can happen twice in a decade.",
    },
  ],
  checks: [
    { name: "beta_positive", passed: true, detail: "Gumbel scale β = 9.36 m³/s must be positive" },
    {
      name: "exceeds_mean",
      passed: true,
      detail: "Q_T = 82.6 > mean 45 m³/s, as a 100-year event must.",
    },
  ],
  provenance: {
    moduleKey: "hyd.flood_frequency",
    moduleVersion: "0.1.0",
    formulaId: "gumbel-quantile",
    formulaLatex: "Q_T = u + \\beta\\,y_T",
    standard: "Chow — Applied Hydrology",
  },
  plot: {
    kind: "flood_frequency",
    mean: 45.0,
    stdDev: 12.0,
    nYears: 20,
    returnPeriod: 100.0,
    beta: 9.36,
    location: 39.6,
    yT: 4.6,
    QT: 82.6,
    curve: [
      {
        T: 2.0,
        Q: 43.0,
      },
      {
        T: 5.0,
        Q: 53.6,
      },
      {
        T: 10.0,
        Q: 60.7,
      },
      {
        T: 25.0,
        Q: 69.5,
      },
      {
        T: 50.0,
        Q: 76.1,
      },
      {
        T: 100.0,
        Q: 82.6,
      },
      {
        T: 200.0,
        Q: 89.1,
      },
      {
        T: 500.0,
        Q: 97.7,
      },
    ],
    dischargeUnit: "m\u00b3/s",
  },
};
