import type { WorkedExample } from "./types";

/**
 * Verifiable example: California Bearing Ratio (module geotech.cbr,
 * BS 1377-4). Every value below is copied from the engine's golden
 * test (services/compute/tests/test_cbr.py) so the fallback shows
 * exactly what the live engine returns for the same specimen.
 *
 * Golden CBR (plunger load 1.0 kN at 2.5 mm, 1.4 kN at 5.0 mm):
 *   CBR_2.5 = 1.0/13.44·100 = 7.44%
 *   CBR_5.0 = 1.4/20.16·100 = 6.94%
 *   the 5.0 mm value is not higher → governing CBR = 7.44% (fair subgrade)
 *   Mr = 10·7.44 = 74.4 MPa (Heukelom & Klomp, EMPIRICAL, CBR ≤ 10)
 *
 */
export const CBR_EXAMPLE: WorkedExample = {
  title: "California Bearing Ratio (BS 1377-4)",
  summary:
    "California Bearing Ratio from a load–penetration test: the plunger loads at 2.5 mm and 5.0 mm penetration as percentages of the standard loads for a standard crushed rock (13.44 kN and 20.16 kN). The 2.5 mm value governs here — the 5.0 mm value is not higher, so no repeat is required — and the resilient modulus follows from the Heukelom & Klomp correlation (empirical, CBR ≤ 10).",
  status: "ok",
  inputs: [
    { label: "Plunger load at 2.5 mm", value: "1.0 kN" },
    { label: "Plunger load at 5.0 mm", value: "1.4 kN" },
  ],
  parameters: [
    { symbol: "P_{2.5}", name: "Plunger load at 2.5 mm penetration", value: "1", unit: "kN", role: "given" },
    { symbol: "P_{5.0}", name: "Plunger load at 5.0 mm penetration", value: "1.4", unit: "kN", role: "given" },
    { symbol: "CBR", name: "Governing CBR — fair subgrade", value: "7.44", unit: "%", role: "derived" },
    { symbol: "M_r", name: "Resilient modulus (Heukelom & Klomp, EMPIRICAL)", value: "74.4", unit: "MPa", role: "derived" },
  ],
  results: [
    { key: "CBR_2_5", symbol: "CBR_{2.5}", label: "CBR at 2.5 mm penetration", value: 7.44, unit: "%", classification: "result" },
    { key: "CBR_5_0", symbol: "CBR_{5.0}", label: "CBR at 5.0 mm penetration", value: 6.94, unit: "%", classification: "result" },
    { key: "CBR", symbol: "CBR", label: "Governing CBR", value: 7.44, unit: "%", classification: "result" },
    { key: "Mr", symbol: "M_r", label: "Resilient modulus Mr (Heukelom & Klomp, EMPIRICAL)", value: 74.4, unit: "MPa", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS 1377-4 — 50 mm plunger, loads read at 2.5 mm and 5.0 mm penetration",
    "standard loads are those for a standard crushed rock: 13.44 kN at 2.5 mm and 20.16 kN at 5.0 mm",
    "the specimen was compacted and soaked as the standard requires; the CBR is the soaked value where soaking was applied",
    "the subgrade description is indicative guidance for the governing CBR, not a standard clause",
  ],
  steps: [
    {
      label: "CBR at 2.5 mm penetration",
      expression: "CBR_{2.5} = \\dfrac{P_{2.5}}{13.44\\,\\mathrm{kN}} \\times 100",
      substituted: "CBR_2.5 = 1/13.44·100 = 7.44%",
      value: 7.44,
      unit: "%",
      formulaId: "cbr_2_5",
      citation: "BS 1377-4",
    },
    {
      label: "CBR at 5.0 mm penetration",
      expression: "CBR_{5.0} = \\dfrac{P_{5.0}}{20.16\\,\\mathrm{kN}} \\times 100",
      substituted: "CBR_5.0 = 1.4/20.16·100 = 6.94%",
      value: 6.94,
      unit: "%",
      formulaId: "cbr_5_0",
      citation: "BS 1377-4",
    },
    {
      label: "Governing CBR (repeat rule)",
      expression: "CBR = CBR_{2.5}\\ \\text{unless the higher}\\ CBR_{5.0}\\ \\text{is confirmed by a repeat}",
      substituted: "CBR_5.0 (6.94%) is not higher than CBR_2.5 (7.44%) → governing CBR = 7.44%",
      value: 7.44,
      unit: "%",
      formulaId: "cbr_governing",
      citation: "BS 1377-4",
    },
    {
      label: "Resilient modulus — EMPIRICAL (Heukelom & Klomp)",
      expression: "M_r = 10 \\times CBR",
      substituted: "M_r = 10·7.44 = 74.4 MPa  (EMPIRICAL — stated for CBR ≤ 10)",
      value: 74.4,
      unit: "MPa",
      formulaId: "cbr_mr",
      citation: "BS 1377-4",
      note: "EMPIRICAL correlation — a rough but standard estimate of the subgrade stiffness; the weakest input in a pavement design.",
    },
  ],
  checks: [
    { name: "repeat_rule", passed: true, detail: "CBR at 2.5 mm (7.44%) governs — the 5.0 mm value (6.94%) is not higher, so no repeat is required" },
  ],
  provenance: {
    moduleKey: "geotech.cbr",
    moduleVersion: "0.1.0",
    formulaId: "cbr_governing",
    formulaLatex: "CBR = CBR_{2.5}\\ \\text{unless the higher}\\ CBR_{5.0}\\ \\text{is confirmed by a repeat}",
    standard: "BS 1377-4",
  },
  plot: {
    kind: "cbr_curve",
    testPoints: [
      {
        penetrationMm: 0.0,
        loadKN: 0.0
      },
      {
        penetrationMm: 2.5,
        loadKN: 1.0
      },
      {
        penetrationMm: 5.0,
        loadKN: 1.4
      }
    ],
    standardPoints: [
      {
        penetrationMm: 0.0,
        loadKN: 0.0
      },
      {
        penetrationMm: 2.5,
        loadKN: 13.44
      },
      {
        penetrationMm: 5.0,
        loadKN: 20.16
      }
    ],
    cbr25: 7.44,
    cbr50: 6.94,
    governing: 7.44,
    governingAt: "2.5 mm",
    mr: 74.4,
    description: "fair subgrade"
  },
};

/**
 * Verifiable example: the CBR repeat rule (module geotech.cbr,
 * BS 1377-4). Every value below is copied from the engine's golden
 * test. The 5.0 mm value (24.80%) is higher than the 2.5 mm value
 * (22.32%), and the repeat confirmed it — so the 5.0 mm value
 * governs. The resilient modulus is withheld: the governing CBR
 * exceeds the Heukelom & Klomp range of CBR ≤ 10.
 */
export const CBR_REPEAT_EXAMPLE: WorkedExample = {
  title: "California Bearing Ratio — repeat-confirmed 5.0 mm value (BS 1377-4)",
  summary:
    "The repeat rule in action: the 5.0 mm CBR (24.80%) is higher than the 2.5 mm CBR (22.32%), and the repeat test confirmed it, so the 5.0 mm value governs — an excellent subgrade. The resilient modulus is not reported here because the governing CBR is above the Heukelom & Klomp correlation's range of CBR ≤ 10.",
  status: "ok",
  inputs: [
    { label: "Plunger load at 2.5 mm", value: "3.0 kN" },
    { label: "Plunger load at 5.0 mm", value: "5.0 kN" },
    { label: "Repeat confirmed", value: "yes" },
  ],
  parameters: [
    { symbol: "P_{2.5}", name: "Plunger load at 2.5 mm penetration", value: "3", unit: "kN", role: "given" },
    { symbol: "P_{5.0}", name: "Plunger load at 5.0 mm penetration", value: "5", unit: "kN", role: "given" },
    { symbol: "CBR", name: "Governing CBR — excellent subgrade", value: "24.80", unit: "%", role: "derived" },
  ],
  results: [
    { key: "CBR_2_5", symbol: "CBR_{2.5}", label: "CBR at 2.5 mm penetration", value: 22.32, unit: "%", classification: "result" },
    { key: "CBR_5_0", symbol: "CBR_{5.0}", label: "CBR at 5.0 mm penetration", value: 24.8, unit: "%", classification: "result" },
    { key: "CBR", symbol: "CBR", label: "Governing CBR", value: 24.8, unit: "%", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS 1377-4 — 50 mm plunger, loads read at 2.5 mm and 5.0 mm penetration",
    "standard loads are those for a standard crushed rock: 13.44 kN at 2.5 mm and 20.16 kN at 5.0 mm",
    "the specimen was compacted and soaked as the standard requires; the CBR is the soaked value where soaking was applied",
    "the subgrade description is indicative guidance for the governing CBR, not a standard clause",
  ],
  steps: [
    {
      label: "CBR at 2.5 mm penetration",
      expression: "CBR_{2.5} = \\dfrac{P_{2.5}}{13.44\\,\\mathrm{kN}} \\times 100",
      substituted: "CBR_2.5 = 3/13.44·100 = 22.32%",
      value: 22.32,
      unit: "%",
      formulaId: "cbr_2_5",
      citation: "BS 1377-4",
    },
    {
      label: "CBR at 5.0 mm penetration",
      expression: "CBR_{5.0} = \\dfrac{P_{5.0}}{20.16\\,\\mathrm{kN}} \\times 100",
      substituted: "CBR_5.0 = 5/20.16·100 = 24.80%",
      value: 24.8,
      unit: "%",
      formulaId: "cbr_5_0",
      citation: "BS 1377-4",
    },
    {
      label: "Governing CBR (repeat rule)",
      expression: "CBR = CBR_{5.0}\\ \\text{if}\\ CBR_{5.0} > CBR_{2.5}\\ \\text{and the repeat confirms it}",
      substituted: "CBR_5.0 (24.80%) > CBR_2.5 (22.32%) and the repeat confirmed it → governing CBR = 24.80%",
      value: 24.8,
      unit: "%",
      formulaId: "cbr_governing",
      citation: "BS 1377-4",
    },
  ],
  checks: [
    { name: "repeat_rule", passed: true, detail: "CBR at 5.0 mm (24.80%) exceeds CBR at 2.5 mm (22.32%) — the test must be repeated and the higher value confirmed before it may govern" },
  ],
  provenance: {
    moduleKey: "geotech.cbr",
    moduleVersion: "0.1.0",
    formulaId: "cbr_governing",
    formulaLatex: "CBR = CBR_{5.0}\\ \\text{if}\\ CBR_{5.0} > CBR_{2.5}\\ \\text{and the repeat confirms it}",
    standard: "BS 1377-4",
  },
  plot: {
    kind: "cbr_curve",
    testPoints: [
      {
        penetrationMm: 0.0,
        loadKN: 0.0
      },
      {
        penetrationMm: 2.5,
        loadKN: 3.0
      },
      {
        penetrationMm: 5.0,
        loadKN: 5.0
      }
    ],
    standardPoints: [
      {
        penetrationMm: 0.0,
        loadKN: 0.0
      },
      {
        penetrationMm: 2.5,
        loadKN: 13.44
      },
      {
        penetrationMm: 5.0,
        loadKN: 20.16
      }
    ],
    cbr25: 22.32,
    cbr50: 24.8,
    governing: 24.8,
    governingAt: "5.0 mm",
    mr: null,
    description: "excellent subgrade"
  },
};
