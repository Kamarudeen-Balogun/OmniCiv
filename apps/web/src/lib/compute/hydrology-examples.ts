import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the hydrology course.
 *
 * There is no engine module for hydrology — no rainfall-runoff, unit
 * hydrograph or flood-frequency module exists — so these are worked by
 * hand. Every number below was checked by hand against the stated inputs
 * (and re-checked with a calculator before authoring). Each example says
 * so in its summary, its assumptions and its provenance: they are teaching
 * calculations, not engine runs. The catchment is the same one throughout
 * (2.5 km²), so the lessons build on each other instead of starting over.
 */

export const HYDRO_RATIONAL_EXAMPLE: WorkedExample = {
  title: "The rational method — peak runoff from a small catchment",
  summary:
    "A 2.5 km² catchment, runoff coefficient 0.45, 800 m flow path at 2% slope: Kirpich time of concentration 15.1 minutes, design intensity 80 mm/hr, peak discharge 25.0 m³/s. Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Rational method: small catchment (under ~5 km²), uniform rainfall over the whole catchment, storm duration equal to the time of concentration.",
    "The intensity 80 mm/hr is read from the local IDF curves for a 15-minute duration and the chosen return period — it is an input here, not calculated.",
  ],
  steps: [
    {
      label: "Time of concentration (Kirpich)",
      expression: "T_c = 0.01947\\,L^{0.77}\\,S^{-0.385}",
      substituted: "0.01947 × 800^0.77 × 0.02^(−0.385) = 15.1 min",
      value: 15.1,
      unit: "min",
      formulaId: "kirpich-tc",
      note: "The time for water from the farthest point to reach the outlet — the storm must last this long for the whole catchment to contribute.",
    },
    {
      label: "Design intensity (IDF, duration = Tc)",
      expression: "i = 80\\ \\text{mm/hr}",
      substituted: "IDF curves for a 15-minute duration: i = 80 mm/hr",
      value: 80,
      unit: "mm/hr",
      formulaId: "idf-intensity",
      note: "Short storms are more intense: the 15-minute intensity is far higher than the hourly one.",
    },
    {
      label: "Peak discharge (rational method)",
      expression: "Q_p = \\frac{C\\,i\\,A}{3.6}",
      substituted: "0.45 × 80 × 2.5 ÷ 3.6 = 25.0 m³/s",
      value: 25.0,
      unit: "m³/s",
      formulaId: "rational-method",
      note: "The 3.6 converts mm/hr over km² into m³/s. Only 45% of the rain becomes runoff — the rest infiltrates or ponds.",
    },
    {
      label: "Specific discharge",
      expression: "q = \\frac{Q_p}{A}",
      substituted: "25.0 ÷ 2.5 = 10.0 m³/s per km²",
      value: 10.0,
      unit: "m³/s/km²",
      formulaId: "specific-discharge",
      note: "A sanity scale: 10 m³/s per km² is a steep, mostly-impervious catchment in a hard storm — not a gentle rural one.",
    },
  ],
  checks: [
    {
      name: "Duration equals Tc",
      passed: true,
      detail: "The design storm lasts 15.1 minutes — the time of concentration — so the whole catchment contributes to the peak.",
    },
  ],
  provenance: {
    moduleKey: "hand.hydrology",
    moduleVersion: "1.0",
    formulaId: "rational-method",
    formulaLatex: "Q_p = \\frac{C\\,i\\,A}{3.6}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const HYDRO_HYDROGRAPH_EXAMPLE: WorkedExample = {
  title: "From rainfall excess to a hydrograph peak",
  summary:
    "An 80 mm storm loses 30 mm to infiltration, leaving 50 mm of excess over the same 2.5 km² catchment: 125,000 m³ of runoff, peaking at 11.57 m³/s on a 6-hour triangular hydrograph. Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
    { symbol: "V", name: "Runoff volume", value: "125000", unit: "m³", role: "derived" },
    { symbol: "Q_p", name: "Peak discharge", value: "11.57", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "Pe", symbol: "P_e", label: "Rainfall excess", value: 50, unit: "mm", classification: "result" },
    { key: "V", symbol: "V", label: "Runoff volume", value: 125000, unit: "m³", classification: "result" },
    { key: "Qp", symbol: "Q_p", label: "Peak discharge", value: 11.57, unit: "m³/s", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Triangular hydrograph shape assumed — a simplification; a real hydrograph rises faster than it falls.",
    "Losses are taken as a single 30 mm lump; the infiltration lesson shows how losses actually vary through a storm.",
  ],
  steps: [
    {
      label: "Rainfall excess",
      expression: "P_e = P - L",
      substituted: "80 − 30 = 50 mm",
      value: 50,
      unit: "mm",
      formulaId: "rainfall-excess",
      note: "Only the excess becomes runoff — the losses never reach the channel.",
    },
    {
      label: "Runoff volume",
      expression: "V = P_e\\,A",
      substituted: "0.05 m × 2.5 × 10⁶ m² = 125,000 m³",
      value: 125000,
      unit: "m³",
      formulaId: "runoff-volume",
      note: "50 mm over 2.5 km² — the area under the hydrograph must equal this volume.",
    },
    {
      label: "Peak discharge (triangular hydrograph)",
      expression: "Q_p = \\frac{2V}{T_b}",
      substituted: "2 × 125,000 ÷ (6 × 3,600) = 11.57 m³/s",
      value: 11.57,
      unit: "m³/s",
      formulaId: "triangular-peak",
      note: "A triangle's area is half base times height, so the peak is twice the volume over the base time.",
    },
    {
      label: "Average flow over the hydrograph",
      expression: "Q_{avg} = \\frac{V}{T_b}",
      substituted: "125,000 ÷ 21,600 = 5.79 m³/s",
      value: 5.79,
      unit: "m³/s",
      formulaId: "hydrograph-average",
      note: "Exactly half the peak — as a triangle requires. A check that the shape and the volume agree.",
    },
  ],
  checks: [
    {
      name: "Volume conserved",
      passed: true,
      detail: "The triangular hydrograph's area (½ × 6 hr × 11.57 m³/s) is 125,000 m³ — the runoff volume.",
    },
  ],
  provenance: {
    moduleKey: "hand.hydrology",
    moduleVersion: "1.0",
    formulaId: "triangular-peak",
    formulaLatex: "Q_p = \\frac{2V}{T_b}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const HYDRO_FLOOD_EXAMPLE: WorkedExample = {
  title: "Flood frequency — the 100-year flood by Gumbel",
  summary:
    "Twenty years of annual maximum flows (mean 45 m³/s, standard deviation 12 m³/s) give a 100-year flood of 82.6 m³/s by the Gumbel distribution. Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
    { symbol: "\\beta", name: "Gumbel scale parameter", value: "9.36", unit: "m³/s", role: "derived" },
    { symbol: "u", name: "Gumbel location parameter", value: "39.6", unit: "m³/s", role: "derived" },
    { symbol: "Q_{100}", name: "100-year flood", value: "82.6", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "beta", symbol: "\\beta", label: "Gumbel scale parameter", value: 9.36, unit: "m³/s", classification: "intermediate" },
    { key: "u", symbol: "u", label: "Gumbel location parameter", value: 39.6, unit: "m³/s", classification: "intermediate" },
    { key: "Q100", symbol: "Q_{100}", label: "100-year flood", value: 82.6, unit: "m³/s", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Annual maxima are independent and identically distributed; the Gumbel distribution fits them.",
    "Twenty years of record is short for a 100-year estimate — the result is an extrapolation, and its uncertainty is large.",
  ],
  steps: [
    {
      label: "Gumbel scale parameter",
      expression: "\\beta = s\\,\\frac{\\sqrt{6}}{\\pi}",
      substituted: "12 × 0.7797 = 9.36 m³/s",
      value: 9.36,
      unit: "m³/s",
      formulaId: "gumbel-scale",
      note: "The scale carries the record's spread into the distribution.",
    },
    {
      label: "Gumbel location parameter",
      expression: "u = \\bar{Q} - 0.5772\\,\\beta",
      substituted: "45 − 0.5772 × 9.36 = 39.60 m³/s",
      value: 39.6,
      unit: "m³/s",
      formulaId: "gumbel-location",
      note: "0.5772 is the Euler–Mascheroni constant — the Gumbel mean sits 0.5772 scale units above its location.",
    },
    {
      label: "Reduced variate for T = 100 years",
      expression: "y_T = -\\ln\\left(-\\ln\\left(1 - \\tfrac{1}{T}\\right)\\right)",
      substituted: "−ln(−ln(0.99)) = 4.60",
      value: 4.6,
      unit: "",
      formulaId: "gumbel-variate",
      note: "The variate grows slowly with T: 2.25 for 10 years, 3.90 for 50, 4.60 for 100.",
    },
    {
      label: "100-year flood",
      expression: "Q_{100} = u + \\beta\\,y_{100}",
      substituted: "39.60 + 9.36 × 4.60 = 82.6 m³/s",
      value: 82.6,
      unit: "m³/s",
      formulaId: "gumbel-quantile",
      note: "Nearly twice the mean annual maximum — and a 1% chance in any given year, not once in a century. A 100-year flood can happen twice in a decade.",
    },
  ],
  checks: [
    {
      name: "Exceeds the mean",
      passed: true,
      detail: "Q₁₀₀ = 82.6 > mean 45 m³/s, as a 100-year event must.",
    },
  ],
  provenance: {
    moduleKey: "hand.hydrology",
    moduleVersion: "1.0",
    formulaId: "gumbel-quantile",
    formulaLatex: "Q_T = u + \\beta\\,y_T",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const HYDRO_INFILTRATION_EXAMPLE: WorkedExample = {
  title: "Losses — the Φ-index of a storm",
  summary:
    "A 60 mm storm over 3 hours produces 24 mm of runoff: 36 mm is lost, a steady Φ-index of 12 mm/hr. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Storm rainfall", value: "60 mm over 3 hr" },
    { label: "Runoff (measured)", value: "24 mm" },
    { label: "Storm duration", value: "3 hr" },
  ],
  parameters: [
    { symbol: "P", name: "Storm rainfall", value: "60", unit: "mm", role: "given" },
    { symbol: "R", name: "Runoff depth", value: "24", unit: "mm", role: "given" },
    { symbol: "L", name: "Losses", value: "36", unit: "mm", role: "derived" },
    { symbol: "\\Phi", name: "Φ-index", value: "12.0", unit: "mm/hr", role: "derived" },
  ],
  results: [
    { key: "losses", symbol: "L", label: "Total losses", value: 36, unit: "mm", classification: "result" },
    { key: "phi", symbol: "\\Phi", label: "Φ-index", value: 12.0, unit: "mm/hr", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "The Φ-index spreads the losses evenly over the storm — a simplification: real infiltration is fastest at the start, when the soil is dry.",
    "Losses here lump infiltration, interception and depression storage together.",
  ],
  steps: [
    {
      label: "Storm total",
      expression: "P = 60\\ \\text{mm}",
      substituted: "60 mm of rain fell in 3 hours",
      value: 60,
      unit: "mm",
      formulaId: "storm-total",
      note: "The rain that fell — the starting point for everything downstream.",
    },
    {
      label: "Runoff depth",
      expression: "R = 24\\ \\text{mm}",
      substituted: "24 mm measured as runoff at the outlet",
      value: 24,
      unit: "mm",
      formulaId: "runoff-depth",
      note: "Only 40% of the storm became runoff — the rest never reached the channel.",
    },
    {
      label: "Total losses",
      expression: "L = P - R",
      substituted: "60 − 24 = 36 mm",
      value: 36,
      unit: "mm",
      formulaId: "infiltration-losses",
      note: "Rainfall minus runoff is the water the catchment kept — infiltration, interception and storage.",
    },
    {
      label: "Φ-index",
      expression: "\\Phi = \\frac{L}{t}",
      substituted: "36 ÷ 3 = 12.0 mm/hr",
      value: 12.0,
      unit: "mm/hr",
      formulaId: "phi-index",
      note: "A steady 12 mm/hr of loss: any hour raining harder than 12 mm/hr contributes runoff; any hour at or below it contributes none.",
    },
  ],
  checks: [
    {
      name: "Losses plus runoff equal rainfall",
      passed: true,
      detail: "36 + 24 = 60 mm — the water balance closes.",
    },
  ],
  provenance: {
    moduleKey: "hand.hydrology",
    moduleVersion: "1.0",
    formulaId: "phi-index",
    formulaLatex: "\\Phi = \\frac{L}{t}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
