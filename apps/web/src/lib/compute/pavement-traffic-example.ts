import type { WorkedExample } from "./types";

/**
 * Verifiable example: design traffic for the worked road (module
 * transport.pavement_traffic, AASHTO 1993 traffic method). Every value
 * below is copied from the engine's golden test
 * (services/compute/tests/test_pavement_traffic.py) so the fallback shows
 * exactly what the live engine returns for the same road.
 *
 * Golden road (AADT 5,000, 8% heavy, DD 0.5, LDF 0.8, TF 1.5, r 3%, n 20):
 *   ESAL_day = 5000 × 0.08 × 0.5 × 0.8 × 1.5 = 240 ESALs/day
 *   G = (1.03²⁰ − 1)/0.03 = (1.8061 − 1)/0.03 = 26.87
 *   W18 = 240 × 365 × 26.87 = 2,353,845 ESALs ≈ 2.35 × 10⁶
 */
export const PAVEMENT_TRAFFIC_EXAMPLE: WorkedExample = {
  title: "Design traffic — from AADT to design ESALs",
  summary:
    "A road with AADT 5,000, 8% heavy vehicles, 3% growth over 20 years: 240 ESALs a day, a growth factor of 26.87, and 2.35 million design ESALs — to the AASHTO 1993 traffic method (module transport.pavement_traffic). Only the heavy vehicles damage the pavement, only half go each way, and only 80% use the design lane.",
  status: "ok",
  inputs: [
    { label: "Design standard", value: "AASHTO 1993 Guide for Design of Pavement Structures" },
    { label: "AADT", value: "5,000 vehicles/day" },
    { label: "Heavy vehicles", value: "8% of AADT" },
    { label: "Directional distribution", value: "0.5 (half the traffic each way)" },
    { label: "Lane distribution factor", value: "0.8 (two lanes each way)" },
    { label: "Truck factor", value: "1.5 ESALs per heavy vehicle" },
    { label: "Growth rate r", value: "3% per year" },
    { label: "Design life n", value: "20 years" },
  ],
  parameters: [
    { symbol: "code", name: "Design standard", value: "AASHTO 1993", unit: "", role: "given" },
    { symbol: "AADT", name: "Annual average daily traffic", value: "5000", unit: "veh/day", role: "given" },
    { symbol: "\\%HV", name: "Heavy vehicles", value: "8", unit: "% of AADT", role: "given" },
    { symbol: "DD", name: "Directional distribution", value: "0.5", unit: "", role: "given" },
    { symbol: "LDF", name: "Lane distribution factor", value: "0.8", unit: "", role: "given" },
    { symbol: "TF", name: "Truck factor", value: "1.5", unit: "ESALs/HV", role: "given" },
    { symbol: "r", name: "Traffic growth rate", value: "3", unit: "%/year", role: "given" },
    { symbol: "n", name: "Design life", value: "20", unit: "years", role: "given" },
    { symbol: "ESAL_{day}", name: "Daily ESALs in the design lane", value: "240.00", unit: "ESALs/day", role: "derived" },
    { symbol: "G", name: "Growth factor over the design life", value: "26.87", unit: "", role: "derived" },
    { symbol: "W_{18}", name: "Design ESALs", value: "2,353,845", unit: "ESALs", role: "derived" },
  ],
  results: [
    { key: "ESAL_day", symbol: "ESAL_{day}", label: "Daily ESALs (design lane)", value: 240, unit: "ESALs/day", classification: "result" },
    { key: "G", symbol: "G", label: "Growth factor", value: 26.87, unit: "", classification: "result" },
    { key: "W18", symbol: "W_{18}", label: "Design ESALs", value: 2353845, unit: "ESALs", classification: "result" },
    { key: "W18_millions", symbol: "W_{18}", label: "Design ESALs (millions)", value: 2.35, unit: "×10⁶ ESALs", classification: "result" },
  ],
  assumptions: [
    "AASHTO 1993 traffic method — ESALs are 80 kN standard-axle passes",
    "growth is compound at a constant rate — a planning assumption, not a measurement",
    "the truck factor converts mixed heavy traffic into standard axles; it is supplied by the user, not derived from a vehicle count here",
    "damage grows with the fourth power of axle load — the truck factor already hides this, so the design ESALs are only as honest as the enforcement behind them",
  ],
  steps: [
    {
      label: "Daily ESALs in the design lane",
      expression: "ESAL_{day} = AADT \\times \\%HV \\times DD \\times LDF \\times TF",
      substituted: "5000 × 0.08 × 0.5 × 0.8 × 1.5 = 240.00 ESALs/day",
      value: 240,
      unit: "ESALs/day",
      formulaId: "traffic-daily-esal",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "Only the heavy vehicles damage the pavement, only half go each way, and only 80% use the design lane — the cars barely count.",
    },
    {
      label: "Growth factor over the design life",
      expression: "G = \\frac{(1 + r)^n - 1}{r}",
      substituted: "((1 + 0.03)^20 − 1) ÷ 0.03 = (1.8061 − 1) ÷ 0.03 = 26.87",
      value: 26.87,
      unit: "",
      formulaId: "traffic-growth",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "20 years at 3% growth is not 20 years of today's traffic — it is 26.87 years' worth.",
    },
    {
      label: "Design ESALs",
      expression: "W_{18} = ESAL_{day} \\times 365 \\times G",
      substituted: "240.00 × 365 × 26.87 = 2,353,845 ESALs ≈ 2.35 × 10⁶",
      value: 2353845,
      unit: "ESALs",
      formulaId: "traffic-design-esals",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The number the pavement is designed for: the standard-axle passes over the whole design life.",
    },
    {
      label: "Design traffic in millions of ESALs",
      expression: "W_{18} = \\dfrac{W_{18}}{10^6}",
      substituted: "2,353,845 ÷ 10⁶ = 2.35 × 10⁶ ESALs — a medium-traffic road (not a lightly-trafficked lane, not a motorway)",
      value: 2.35,
      unit: "×10⁶ ESALs",
      formulaId: "traffic-class",
      citation: "AASHTO 1993 Guide for Design of Pavement Structures",
      note: "The class decides the design method's reliability level and the layer thicknesses that follow.",
    },
  ],
  plot: {
    "kind": "traffic_waterfall",
    "funnel": [
      {
        "label": "AADT",
        "value": 5000
      },
      {
        "label": "after %HV",
        "value": 400
      },
      {
        "label": "after DD",
        "value": 200
      },
      {
        "label": "after LDF",
        "value": 160
      },
      {
        "label": "ESAL/day",
        "value": 240
      }
    ],
    "growthCurve": [
      {
        "year": 0,
        "cumMillions": 0
      },
      {
        "year": 1,
        "cumMillions": 0.0876
      },
      {
        "year": 2,
        "cumMillions": 0.1778
      },
      {
        "year": 3,
        "cumMillions": 0.2708
      },
      {
        "year": 4,
        "cumMillions": 0.3665
      },
      {
        "year": 5,
        "cumMillions": 0.4651
      },
      {
        "year": 6,
        "cumMillions": 0.5666
      },
      {
        "year": 7,
        "cumMillions": 0.6712
      },
      {
        "year": 8,
        "cumMillions": 0.779
      },
      {
        "year": 9,
        "cumMillions": 0.8899
      },
      {
        "year": 10,
        "cumMillions": 1.0042
      },
      {
        "year": 11,
        "cumMillions": 1.122
      },
      {
        "year": 12,
        "cumMillions": 1.2432
      },
      {
        "year": 13,
        "cumMillions": 1.3681
      },
      {
        "year": 14,
        "cumMillions": 1.4968
      },
      {
        "year": 15,
        "cumMillions": 1.6293
      },
      {
        "year": 16,
        "cumMillions": 1.7657
      },
      {
        "year": 17,
        "cumMillions": 1.9063
      },
      {
        "year": 18,
        "cumMillions": 2.0511
      },
      {
        "year": 19,
        "cumMillions": 2.2002
      },
      {
        "year": 20,
        "cumMillions": 2.3538
      }
    ],
    "esalDay": 240,
    "growthFactor": 26.87,
    "w18": 2353845,
    "w18Millions": 2.35,
    "designLife": 20,
    "growthRatePct": 3
  },
  checks: [
    { name: "growth_exceeds_life", passed: true, detail: "growth factor G = 26.87 must be at least the design life n = 20 (compound growth never shrinks the load)" },
    { name: "design_traffic_positive", passed: true, detail: "design ESALs W18 = 2,353,845 must be positive — with no heavy vehicles there is no design traffic" },
  ],
  provenance: {
    moduleKey: "transport.pavement_traffic",
    moduleVersion: "0.1.0",
    formulaId: "traffic-design-esals",
    formulaLatex: "W_{18} = ESAL_{day} \\times 365 \\times G",
    standard: "AASHTO 1993 Guide for Design of Pavement Structures",
  },
};
