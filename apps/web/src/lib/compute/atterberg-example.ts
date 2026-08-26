import type { WorkedExample } from "./types";

/**
 * Verifiable example: Atterberg consistency limits → Casagrande classification
 * (module geotech.atterberg). Every value below is copied from the engine's
 * golden test (services/compute/tests/test_atterberg.py) so the fallback shows
 * exactly what the live engine returns for the same inputs — not mock data.
 *
 * Inputs are the RAW tin weighings a bench records; the engine derives every
 * water content itself:  w = (m_tw − m_td)/(m_td − m_c)×100. With m_c = 12 g and
 * m_td = 32 g (20 g of dry soil) the LL waters come out 42/39/36/34 % and the
 * flow line reads:
 *
 *   w_L = 36.90 % (at 25 blows)            w_P = mean(22, 23, 21) = 22.00 %
 *   I_P = 36.90 − 22.00 = 14.90 %          A-line = 0.73(36.90 − 20) = 12.34 %
 *   I_P > A-line and w_L < 50  →  CL (lean clay)
 *   w_n = 30.00 %  →  I_L = (30 − 22.00) / 14.90 = 0.54
 */
export const ATTERBERG_EXAMPLE: WorkedExample = {
  title: "Atterberg limits (LL, PL, PI)",
  summary:
    "Raw tin weighings from Casagrande-cup and thread-rolling trials, reduced to water contents and fit to the flow line to recover the liquid limit, plastic limit and plasticity index, then classified on the plasticity chart.",
  status: "ok",
  inputs: [
    { label: "LL trial 1 — N = 15 blows", value: "tin 12 g · +wet 40.4 g · +dry 32 g" },
    { label: "LL trial 2 — N = 20 blows", value: "tin 12 g · +wet 39.8 g · +dry 32 g" },
    { label: "LL trial 3 — N = 28 blows", value: "tin 12 g · +wet 39.2 g · +dry 32 g" },
    { label: "LL trial 4 — N = 33 blows", value: "tin 12 g · +wet 38.8 g · +dry 32 g" },
    { label: "Plastic-limit trials", value: "tin 12 g · +wet 36.4 / 36.6 / 36.2 g · +dry 32 g" },
    { label: "In-situ (natural) tin", value: "tin 12 g · +wet 38.0 g · +dry 32 g" },
  ],
  parameters: [
    { symbol: "N", name: "Blows to close the groove (per LL trial)", value: "15, 20, 28, 33", unit: "blows", role: "given" },
    { symbol: "m_c", name: "Empty moisture tin — LL trials", value: "12, 12, 12, 12", unit: "g", role: "given" },
    { symbol: "m_{tw}", name: "Tin + wet soil — LL trials", value: "40.4, 39.8, 39.2, 38.8", unit: "g", role: "given" },
    { symbol: "m_{td}", name: "Tin + oven-dry soil — LL trials", value: "32, 32, 32, 32", unit: "g", role: "given" },
    { symbol: "m_c", name: "Empty moisture tin — PL trials", value: "12, 12, 12", unit: "g", role: "given" },
    { symbol: "m_{tw}", name: "Tin + wet soil — PL trials", value: "36.4, 36.6, 36.2", unit: "g", role: "given" },
    { symbol: "m_{td}", name: "Tin + oven-dry soil — PL trials", value: "32, 32, 32", unit: "g", role: "given" },
    { symbol: "m_{c},m_{tw},m_{td}", name: "In-situ moisture tin (empty, +wet, +dry)", value: "12, 38, 32", unit: "g", role: "given" },
    { symbol: "w", name: "Water content — LL trials (derived)", value: "42.00, 39.00, 36.00, 34.00", unit: "%", role: "derived" },
    { symbol: "w_{P,i}", name: "Water content — PL trials (derived)", value: "22.00, 23.00, 21.00", unit: "%", role: "derived" },
    { symbol: "m", name: "Flow-line slope (per log-cycle of blows)", value: "-22.883", unit: "%", role: "derived" },
    { symbol: "w_n", name: "Natural (in-situ) water content (derived)", value: "30.00", unit: "%", role: "derived" },
    { symbol: "I_F", name: "Flow index, |m|", value: "22.883", unit: "%", role: "derived" },
    { symbol: "w_L", name: "Liquid limit", value: "36.90", unit: "%", role: "derived" },
    { symbol: "w_P", name: "Plastic limit", value: "22.00", unit: "%", role: "derived" },
    { symbol: "I_P", name: "Plasticity index", value: "14.90", unit: "%", role: "derived" },
    { symbol: "USCS", name: "Casagrande group symbol", value: "CL — lean clay (low-plasticity clay)", unit: "", role: "derived" },
  ],
  results: [
    { key: "LL", symbol: "w_L", label: "Liquid limit", value: 36.9, unit: "%", classification: "result" },
    { key: "PL", symbol: "w_P", label: "Plastic limit", value: 22.0, unit: "%", classification: "result" },
    { key: "PI", symbol: "I_P", label: "Plasticity index", value: 14.9, unit: "%", classification: "result" },
    { key: "LI", symbol: "I_L", label: "Liquidity index", value: 0.54, unit: "", classification: "result" },
  ],
  assumptions: [
    "Casagrande-cup liquid limit; 3 mm thread-rolling plastic limit",
    "water content by oven-drying (BS 1377-2) from the tin weighings",
    "fraction passing the 425 µm sieve",
    "linear flow line in w–log₁₀(N) space",
  ],
  steps: [
    {
      label: "Water content of each liquid-limit trial",
      expression: "w = \\dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\\times 100",
      substituted:
        "(40.4−32)/(32−12)·100 = 42.00; (39.8−32)/(32−12)·100 = 39.00; (39.2−32)/(32−12)·100 = 36.00; (38.8−32)/(32−12)·100 = 34.00 %",
      value: null,
      unit: "%",
      formulaId: "water_content_gravimetric",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Flow line (least-squares fit)",
      expression: "w = m\\,\\log_{10} N + b",
      substituted: "fit over 4 trials → slope m = -22.8828 %/decade, intercept b = 68.8866 %",
      value: null,
      unit: null,
      formulaId: "atterberg_flow_line",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Liquid limit (at 25 blows)",
      expression: "w_L = m\\,\\log_{10}(25) + b",
      substituted: "w_L = -22.8828·1.39794 + 68.8866 = 36.90 %",
      value: 36.9,
      unit: "%",
      formulaId: "atterberg_flow_line",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Water content of each plastic-limit trial",
      expression: "w_{P,i} = \\dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\\times 100",
      substituted: "(36.4−32)/(32−12)·100 = 22.00; (36.6−32)/(32−12)·100 = 23.00; (36.2−32)/(32−12)·100 = 21.00 %",
      value: null,
      unit: "%",
      formulaId: "water_content_gravimetric",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Plastic limit (mean of trials)",
      expression: "w_P = \\dfrac{1}{n}\\sum w_{P,i}",
      substituted: "w_P = mean(22.00, 23.00, 21.00) = 22.00 %",
      value: 22.0,
      unit: "%",
    },
    {
      label: "Plasticity index",
      expression: "I_P = w_L - w_P",
      substituted: "I_P = 36.90 − 22.00 = 14.90 %",
      value: 14.9,
      unit: "%",
      formulaId: "plasticity_index",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Casagrande classification",
      expression: "I_{P,A} = 0.73\\,(w_L - 20)",
      substituted:
        "A-line I_P = 0.73·(36.90 − 20) = 12.34 %  →  I_P = 14.90 % is above the A-line, w_L < 50  →  CL (lean clay (low-plasticity clay))",
      value: null,
      unit: null,
      formulaId: "casagrande_classification",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Natural (in-situ) water content",
      expression: "w_n = \\dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\\times 100",
      substituted: "(38−32)/(32−12)·100 = 30.00 %",
      value: 30.0,
      unit: "%",
      formulaId: "water_content_gravimetric",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
    {
      label: "Liquidity index",
      expression: "I_L = \\dfrac{w_n - w_P}{I_P}",
      substituted: "I_L = (30.00 − 22.00) / 14.90 = 0.54",
      value: 0.54,
      unit: "",
      formulaId: "liquidity_index",
      citation: "BS 1377-2:1990, cl. 4 & 5",
    },
  ],
  plot: {
    kind: "plasticity_chart",
    unit: "%",
    point: { ll: 36.9, pi: 14.9 },
    classification: "CL",
    description: "lean clay (low-plasticity clay)",
    aLine: { slope: 0.73, ll0: 20.0 },
    uLine: { slope: 0.9, ll0: 8.0 },
    flow: {
      points: [
        { blows: 15, water: 42.0 },
        { blows: 20, water: 39.0 },
        { blows: 28, water: 36.0 },
        { blows: 33, water: 34.0 },
      ],
      fit: { slope: -22.882786129695614, intercept: 68.88656833433397 },
      ll: 36.9,
    },
  },
  checks: [
    { name: "ll_water_content_positive", passed: true, detail: "every LL water content must be > 0" },
    { name: "flow_line_descending", passed: true, detail: "water content must fall as blows rise (m < 0)" },
    { name: "liquid_limit_range", passed: true, detail: "w_L within 0–1000" },
    { name: "pl_water_content_positive", passed: true, detail: "every PL water content must be > 0" },
    { name: "plastic_limit_non_negative", passed: true, detail: "w_P ≥ 0" },
    { name: "liquid_ge_plastic", passed: true, detail: "w_L ≥ w_P (plasticity index must be ≥ 0)" },
    { name: "natural_water_content_positive", passed: true, detail: "w_n must be > 0" },
  ],
  provenance: {
    moduleKey: "geotech.atterberg",
    moduleVersion: "0.1.0",
    formulaId: "atterberg_flow_line",
    formulaLatex: "w_L = m\\,\\log_{10}(25) + b",
    standard: "BS 1377-2:1990, cl. 4 & 5",
  },
};
