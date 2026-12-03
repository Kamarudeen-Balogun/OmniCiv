import type { WorkedExample } from "./types";

/**
 * Verifiable example: Webster signal timing for a two-phase
 * intersection (module trn.signal_timing, Webster 1958). Every value
 * below is copied from the engine's golden output
 * (services/compute/tests/test_signal_timing.py) so the fallback shows
 * exactly what the live engine returns for the same intersection.
 *
 * Golden intersection: North–South q = 600 veh/h on s = 1,800 veh/h,
 * East–West q = 450 veh/h on s = 1,800 veh/h, total lost time L = 8 s,
 * pedestrian crossing 14 m at 1.2 m/s on the North–South phase:
 *   y_NS = 600/1800 = 0.3333; y_EW = 450/1800 = 0.2500; Y = 0.5833
 *   C_o  = (1.5·8 + 5)/(1 − 0.5833) = 17/0.4167 = 40.80 s
 *   C    = 45 s (40.80 rounded up to the next 5 s)
 *   g_NS = (0.3333/0.5833)·(45 − 8) = 21.14 s
 *   g_EW = (0.2500/0.5833)·37 = 15.86 s (Σg = 37 = C − L)
 *   t_ped = 14/1.2 = 11.67 s ≤ g_NS = 21.14 s → ADEQUATE
 *   Webster delay: North–South 12.97 s/veh, East–West 16.97 s/veh
 *
 * The example carries the signal-timing plots (cycle timeline + delay bars),
 * generated from the same engine run as the numbers above.
 */
export const SIGNAL_TIMING_EXAMPLE: WorkedExample = {
  title: "Signal timing — Webster optimum cycle (1958)",
  summary:
    "A two-phase intersection (North–South 600 veh/h, East–West 450 veh/h, both on 1,800 veh/h saturation flow, 8 s lost time): the flow ratios sum to Y = 0.5833, Webster's optimum cycle is 40.80 s, the practical cycle is 45 s, and the greens split 21.14 s / 15.86 s in proportion to the flow ratios. A 14 m pedestrian crossing needs 11.67 s of green and the North–South green covers it. Webster average delay is 12.97 s/veh north–south and 16.97 s/veh east–west.",
  status: "ok",
  inputs: [
    { label: "Phase 1 — North-South", value: "q = 600 veh/h, s = 1,800 veh/h" },
    { label: "Phase 2 — East-West", value: "q = 450 veh/h, s = 1,800 veh/h" },
    { label: "Total lost time L", value: "8 s" },
    { label: "Pedestrian phase", value: "North-South, crossing 14 m at 1.2 m/s" },
  ],
  parameters: [
    { symbol: "L", name: "Total lost time per cycle", value: "8", unit: "s", role: "given" },
    { symbol: "Y", name: "Sum of the critical flow ratios", value: "0.5833", unit: "", role: "derived" },
    { symbol: "C_o", name: "Webster optimum cycle length", value: "40.80", unit: "s", role: "derived" },
    { symbol: "C", name: "Practical cycle length", value: "45", unit: "s", role: "derived" },
    { symbol: "q", name: "Demand flow — North-South", value: "600", unit: "veh/h", role: "given" },
    { symbol: "s", name: "Saturation flow — North-South", value: "1800", unit: "veh/h", role: "given" },
    { symbol: "y", name: "Flow ratio — North-South", value: "0.3333", unit: "", role: "derived" },
    { symbol: "g", name: "Effective green — North-South", value: "21.14", unit: "s", role: "derived" },
    { symbol: "q", name: "Demand flow — East-West", value: "450", unit: "veh/h", role: "given" },
    { symbol: "s", name: "Saturation flow — East-West", value: "1800", unit: "veh/h", role: "given" },
    { symbol: "y", name: "Flow ratio — East-West", value: "0.2500", unit: "", role: "derived" },
    { symbol: "g", name: "Effective green — East-West", value: "15.86", unit: "s", role: "derived" },
    { symbol: "t_{ped}", name: "Pedestrian minimum green — North-South", value: "11.67", unit: "s", role: "derived" },
  ],
  results: [
    { key: "Y", symbol: "Y", label: "Sum of flow ratios", value: 0.5833, unit: "", classification: "result" },
    { key: "Co", symbol: "C_o", label: "Webster optimum cycle", value: 40.8, unit: "s", classification: "result" },
    { key: "cycle", symbol: "C", label: "Practical cycle", value: 45.0, unit: "s", classification: "result" },
    { key: "green_1", symbol: "g_1", label: "Effective green — North-South", value: 21.14, unit: "s", classification: "result" },
    { key: "green_2", symbol: "g_2", label: "Effective green — East-West", value: 15.86, unit: "s", classification: "result" },
    { key: "delay_1", symbol: "d_1", label: "Webster delay — North-South", value: 12.97, unit: "s/veh", classification: "result" },
    { key: "delay_2", symbol: "d_2", label: "Webster delay — East-West", value: 16.97, unit: "s/veh", classification: "result" },
    { key: "ped_min_green", symbol: "t_{ped}", label: "Pedestrian minimum green", value: 11.67, unit: "s", classification: "result" },
  ],
  assumptions: [
    "Webster's optimum cycle (1958) for an isolated fixed-time intersection",
    "one critical movement per phase; saturation flows are supplied, not derived from lane geometry",
    "practical cycle is the optimum rounded up to the next 5 s; greens are split on the practical cycle in proportion to the flow ratios",
    "pedestrian walking speed 1.2 m/s (assumed 1.2 m/s unless changed)",
  ],
  steps: [
    {
      label: "Flow ratio — North-South",
      expression: "y = \\dfrac{q}{s}",
      substituted: "y = 600 / 1800 = 0.3333",
      value: 0.3333,
      unit: "",
      formulaId: "sig_flow_ratio",
      citation: "Webster (1958)",
    },
    {
      label: "Flow ratio — East-West",
      expression: "y = \\dfrac{q}{s}",
      substituted: "y = 450 / 1800 = 0.2500",
      value: 0.25,
      unit: "",
      formulaId: "sig_flow_ratio",
      citation: "Webster (1958)",
    },
    {
      label: "Sum of the critical flow ratios",
      expression: "Y = \\sum y_i",
      substituted: "Y = 0.3333 + 0.2500 = 0.5833",
      value: 0.5833,
      unit: "",
      formulaId: "sig_Y",
      citation: "Webster (1958)",
    },
    {
      label: "Webster optimum cycle length",
      expression: "C_o = \\dfrac{1.5\\,L + 5}{1 - Y}",
      substituted: "C_o = (1.5·8 + 5) / (1 − 0.5833) = 17.00 / 0.4167 = 40.80 s",
      value: 40.8,
      unit: "s",
      formulaId: "sig_webster_cycle",
      citation: "Webster (1958)",
    },
    {
      label: "Practical cycle length",
      expression: "C = \\lceil C_o \\rceil_{5\\,\\mathrm{s}}",
      substituted: "C = 45 s (optimum 40.80 s rounded up to the next 5 s — a controller works in whole seconds)",
      value: 45.0,
      unit: "s",
      formulaId: "sig_practical_cycle",
      citation: "Webster (1958)",
    },
    {
      label: "Effective green — North-South",
      expression: "g_i = \\dfrac{y_i}{Y}\\,(C - L)",
      substituted: "g = (0.3333/0.5833)·(45 − 8) = 21.14 s",
      value: 21.14,
      unit: "s",
      formulaId: "sig_green_split",
      citation: "Webster (1958)",
    },
    {
      label: "Effective green — East-West",
      expression: "g_i = \\dfrac{y_i}{Y}\\,(C - L)",
      substituted: "g = (0.2500/0.5833)·(45 − 8) = 15.86 s",
      value: 15.86,
      unit: "s",
      formulaId: "sig_green_split",
      citation: "Webster (1958)",
    },
    {
      label: "Green-time check",
      expression: "\\sum g_i = C - L",
      substituted: "Σg = 21.14 + 15.86 = 37.00 s = C − L = 37.00 s",
      value: 37.0,
      unit: "s",
      formulaId: "sig_green_split",
      citation: "Webster (1958)",
    },
    {
      label: "Pedestrian minimum green — North-South",
      expression: "t_{ped} = \\dfrac{L_{cross}}{v_{walk}}",
      substituted: "t_ped = 14 / 1.2 = 11.67 s; allocated green 21.14 s → ADEQUATE",
      value: 11.67,
      unit: "s",
      formulaId: "sig_ped_green",
      citation: "Webster (1958)",
      note: "walking speed 1.2 m/s (assumed 1.2 m/s unless changed)",
    },
    {
      label: "Webster average delay — North-South",
      expression: "d = \\dfrac{C(1-\\lambda)^2}{2(1-\\lambda x)} + \\dfrac{x^2}{2q(1-x)} - 0.65\\left(\\dfrac{C}{q^2}\\right)^{1/3} x^{2+5\\lambda}",
      substituted: "λ = 0.4698, x = 0.7095, q = 0.1667 veh/s → d = 9.49 + 5.20 − 1.72 = 12.97 s/veh",
      value: 12.97,
      unit: "s/veh",
      formulaId: "sig_webster_delay",
      citation: "Webster (1958)",
    },
    {
      label: "Webster average delay — East-West",
      expression: "d = \\dfrac{C(1-\\lambda)^2}{2(1-\\lambda x)} + \\dfrac{x^2}{2q(1-x)} - 0.65\\left(\\dfrac{C}{q^2}\\right)^{1/3} x^{2+5\\lambda}",
      substituted: "λ = 0.3524, x = 0.7095, q = 0.1250 veh/s → d = 12.58 + 6.93 − 2.54 = 16.97 s/veh",
      value: 16.97,
      unit: "s/veh",
      formulaId: "sig_webster_delay",
      citation: "Webster (1958)",
    },
  ],
  plot: {
    "kind": "signal_timing",
    "cycle": 45,
    "optimumCycle": 40.8,
    "lostTime": 8,
    "phases": [
      {
        "name": "North-South",
        "y": 0.3333,
        "green": 21.14,
        "delay": 12.97
      },
      {
        "name": "East-West",
        "y": 0.25,
        "green": 15.86,
        "delay": 16.97
      }
    ],
    "ped": {
      "phase": "North-South",
      "minGreen": 11.67
    }
  },
  checks: [
    { name: "undersaturated", passed: true, detail: "Y = 0.5833 must be below 1.0 — at Y ≥ 1 no Webster cycle exists" },
    { name: "greens_sum", passed: true, detail: "the effective greens must sum to the practical cycle less the lost time" },
    { name: "ped_green_adequate", passed: true, detail: "the North-South green (21.14 s) must reach the pedestrian minimum (11.67 s)" },
  ],
  provenance: {
    moduleKey: "trn.signal_timing",
    moduleVersion: "0.1.0",
    formulaId: "sig_webster_cycle",
    formulaLatex: "C_o = \\dfrac{1.5\\,L + 5}{1 - Y}",
    standard: "Webster (1958)",
  },
};
