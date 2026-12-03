import type { WorkedExample } from "./types";

/**
 * Verifiable example for module struct.load_combinations (v0.1.0). Every value
 * below is copied from the engine's golden tests
 * (services/compute/tests/test_load_combinations.py) so the fallback shows
 * exactly what the live engine returns for the same load cases.
 *
 * Golden case — one effect (bending moment at midspan, kN·m), EN 1990, imposed
 * category A (domestic/residential, ψ0/ψ1/ψ2 = 0.7/0.5/0.3; wind 0.6/0.2/0):
 *   G (dead)    = 100 kN·m
 *   Q (imposed) =  60 kN·m
 *   W (wind)    =  40 kN·m
 * ULS 6.10 (γG = 1.35, γQ = 1.5): Q leading 261, W leading 258; with γG = 1.0:
 * 226 and 223 — governing 261. SLS characteristic: 184 (Q) / 182 (W);
 * frequent: 130 / 126; quasi-permanent: 118.
 */
export const LOAD_COMBINATIONS_EXAMPLE: WorkedExample = {
  title: "Load combinations — EN 1990 (ULS + SLS)",
  summary:
    "Combines the characteristic effects of three load cases — dead, imposed and wind — into the EN 1990 design combinations for one effect (bending moment at midspan). Each variable action is taken as leading in turn, with γG = 1.35 (and the favourable 1.0 variant) for ULS Eq. 6.10 and the ψ factors of Table A1.1 for the SLS sets. The governing ULS value is 261 kN·m (imposed leading); the governing SLS characteristic value is 184 kN·m.",
  status: "ok",
  inputs: [
    { label: "Code", value: "EN 1990 (Eurocode — Basis of structural design)" },
    { label: "Effect", value: "Bending moment at midspan" },
    { label: "Effect unit", value: "kN·m" },
    { label: "Imposed-load category", value: "A — domestic / residential (ψ0 0.7, ψ1 0.5, ψ2 0.3)" },
    { label: "Dead load (G)", value: "100 kN·m" },
    { label: "Imposed load (Q)", value: "60 kN·m" },
    { label: "Wind load (W)", value: "40 kN·m" },
  ],
  parameters: [
    { symbol: "G_k", name: "Characteristic dead effect", value: "100", unit: "kN·m", role: "given" },
    { symbol: "Q_k", name: "Characteristic imposed effect", value: "60", unit: "kN·m", role: "given" },
    { symbol: "W_k", name: "Characteristic wind effect", value: "40", unit: "kN·m", role: "given" },
    { symbol: "\\gamma_G", name: "Partial factor, permanent (unfavourable)", value: "1.35", unit: "", role: "given" },
    { symbol: "\\gamma_Q", name: "Partial factor, variable", value: "1.5", unit: "", role: "given" },
    { symbol: "\\psi_{0,Q}", name: "Combination factor, imposed (category A)", value: "0.7", unit: "", role: "given" },
    { symbol: "\\psi_{0,W}", name: "Combination factor, wind", value: "0.6", unit: "", role: "given" },
    { symbol: "\\psi_{1,Q}", name: "Frequent factor, imposed (category A)", value: "0.5", unit: "", role: "given" },
    { symbol: "\\psi_{1,W}", name: "Frequent factor, wind", value: "0.2", unit: "", role: "given" },
    { symbol: "\\psi_{2,Q}", name: "Quasi-permanent factor, imposed (category A)", value: "0.3", unit: "", role: "given" },
    { symbol: "\\psi_{2,W}", name: "Quasi-permanent factor, wind", value: "0", unit: "", role: "given" },
  ],
  results: [
    { key: "governing_uls", symbol: "E_{d,ULS}", label: "Governing ULS design effect", value: 261, unit: "kN·m", classification: "result" },
    { key: "governing_sls_characteristic", symbol: "E_{d,char}", label: "Governing SLS characteristic effect", value: 184, unit: "kN·m", classification: "result" },
    { key: "governing_sls_frequent", symbol: "E_{d,freq}", label: "Governing SLS frequent effect", value: 130, unit: "kN·m", classification: "result" },
    { key: "sls_quasi_permanent", symbol: "E_{d,qp}", label: "SLS quasi-permanent effect", value: 118, unit: "kN·m", classification: "result" },
    { key: "uls_610_imposed_leading_g135", symbol: "E_d", label: "ULS 6.10 — imposed leading, γG = 1.35", value: 261, unit: "kN·m", classification: "result" },
    { key: "uls_610_wind_leading_g135", symbol: "E_d", label: "ULS 6.10 — wind leading, γG = 1.35", value: 258, unit: "kN·m", classification: "result" },
    { key: "uls_610_imposed_leading_g100", symbol: "E_d", label: "ULS 6.10 — imposed leading, γG = 1.0", value: 226, unit: "kN·m", classification: "result" },
    { key: "uls_610_wind_leading_g100", symbol: "E_d", label: "ULS 6.10 — wind leading, γG = 1.0", value: 223, unit: "kN·m", classification: "result" },
    { key: "sls_char_imposed_leading", symbol: "E_d", label: "SLS characteristic — imposed leading", value: 184, unit: "kN·m", classification: "result" },
    { key: "sls_char_wind_leading", symbol: "E_d", label: "SLS characteristic — wind leading", value: 182, unit: "kN·m", classification: "result" },
    { key: "sls_freq_imposed_leading", symbol: "E_d", label: "SLS frequent — imposed leading", value: 130, unit: "kN·m", classification: "result" },
    { key: "sls_freq_wind_leading", symbol: "E_d", label: "SLS frequent — wind leading", value: 126, unit: "kN·m", classification: "result" },
  ],
  assumptions: [
    "one effect at a time: every case value is the same effect in the same unit, so the values add directly",
    "EN 1990 Eq. 6.10 only — the 6.10a/6.10b twin expressions are not evaluated in v0.1.0",
    "ψ factors from EN 1990 Table A1.1 for imposed category A; wind ψ0/ψ1/ψ2 = 0.6/0.2/0, snow 0.5/0.2/0 (altitude ≤ 1000 m)",
    "γG = 1.35 unfavourable and γG = 1.0 favourable are both evaluated for ULS; the governing value is the largest",
    "all three cases act on the same member/section — the module does not check that for you",
  ],
  steps: [
    {
      label: "ULS 6.10 — imposed leading, γG = 1.35",
      expression: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\gamma_Q\\,\\psi_{0,W}\\,W_k",
      substituted: "E_d = 1.35·100 + 1.5·60 + 1.5·0.6·40 = 261.00 kN·m",
      value: 261,
      unit: "kN·m",
      formulaId: "ec0_uls_610",
      citation: "EN 1990:2002, §6.4.3.2 (Eq. 6.10)",
    },
    {
      label: "ULS 6.10 — wind leading, γG = 1.35",
      expression: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,W_{k,1} + \\gamma_Q\\,\\psi_{0,Q}\\,Q_k",
      substituted: "E_d = 1.35·100 + 1.5·40 + 1.5·0.7·60 = 258.00 kN·m",
      value: 258,
      unit: "kN·m",
      formulaId: "ec0_uls_610",
      citation: "EN 1990:2002, §6.4.3.2 (Eq. 6.10)",
    },
    {
      label: "ULS 6.10 — imposed leading, γG = 1.0",
      expression: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\gamma_Q\\,\\psi_{0,W}\\,W_k",
      substituted: "E_d = 1.0·100 + 1.5·60 + 1.5·0.6·40 = 226.00 kN·m",
      value: 226,
      unit: "kN·m",
      formulaId: "ec0_uls_610",
      citation: "EN 1990:2002, §6.4.3.2 (Eq. 6.10)",
    },
    {
      label: "ULS 6.10 — wind leading, γG = 1.0",
      expression: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,W_{k,1} + \\gamma_Q\\,\\psi_{0,Q}\\,Q_k",
      substituted: "E_d = 1.0·100 + 1.5·40 + 1.5·0.7·60 = 223.00 kN·m",
      value: 223,
      unit: "kN·m",
      formulaId: "ec0_uls_610",
      citation: "EN 1990:2002, §6.4.3.2 (Eq. 6.10)",
    },
    {
      label: "SLS characteristic — imposed leading",
      expression: "E_d = G_k + Q_{k,1} + \\psi_{0,W}\\,W_k",
      substituted: "E_d = 100 + 60 + 0.6·40 = 184.00 kN·m",
      value: 184,
      unit: "kN·m",
      formulaId: "ec0_sls_characteristic",
      citation: "EN 1990:2002, §6.5.3 (Eq. 6.14b)",
    },
    {
      label: "SLS characteristic — wind leading",
      expression: "E_d = G_k + W_{k,1} + \\psi_{0,Q}\\,Q_k",
      substituted: "E_d = 100 + 40 + 0.7·60 = 182.00 kN·m",
      value: 182,
      unit: "kN·m",
      formulaId: "ec0_sls_characteristic",
      citation: "EN 1990:2002, §6.5.3 (Eq. 6.14b)",
    },
    {
      label: "SLS frequent — imposed leading",
      expression: "E_d = G_k + \\psi_{1,Q}\\,Q_{k,1} + \\psi_{2,W}\\,W_k",
      substituted: "E_d = 100 + 0.5·60 + 0·40 = 130.00 kN·m",
      value: 130,
      unit: "kN·m",
      formulaId: "ec0_sls_frequent",
      citation: "EN 1990:2002, §6.5.3 (Eq. 6.15b)",
    },
    {
      label: "SLS frequent — wind leading",
      expression: "E_d = G_k + \\psi_{1,W}\\,W_{k,1} + \\psi_{2,Q}\\,Q_k",
      substituted: "E_d = 100 + 0.2·40 + 0.3·60 = 126.00 kN·m",
      value: 126,
      unit: "kN·m",
      formulaId: "ec0_sls_frequent",
      citation: "EN 1990:2002, §6.5.3 (Eq. 6.15b)",
    },
    {
      label: "SLS quasi-permanent",
      expression: "E_d = G_k + \\psi_{2,Q}\\,Q_k + \\psi_{2,W}\\,W_k",
      substituted: "E_d = 100 + 0.3·60 + 0·40 = 118.00 kN·m",
      value: 118,
      unit: "kN·m",
      formulaId: "ec0_sls_quasi_permanent",
      citation: "EN 1990:2002, §6.5.3 (Eq. 6.16b)",
    },
  ],
  plot: {
    kind: "load_combinations",
    code: "EC0",
    effectLabel: "Bending moment at midspan",
    effectUnit: "kN\u00b7m",
    groups: [
      {
        label: "ULS 6.10",
        bars: [
          {
            label: "imposed leading, \u03b3G = 1.35",
            value: 261.0,
            governing: true
          },
          {
            label: "imposed leading, \u03b3G = 1",
            value: 226.0,
            governing: false
          },
          {
            label: "wind leading, \u03b3G = 1.35",
            value: 258.0,
            governing: false
          },
          {
            label: "wind leading, \u03b3G = 1",
            value: 223.0,
            governing: false
          }
        ]
      },
      {
        label: "SLS characteristic",
        bars: [
          {
            label: "imposed leading",
            value: 184.0,
            governing: true
          },
          {
            label: "wind leading",
            value: 182.0,
            governing: false
          }
        ]
      },
      {
        label: "SLS frequent",
        bars: [
          {
            label: "imposed leading",
            value: 130.0,
            governing: true
          },
          {
            label: "wind leading",
            value: 126.0,
            governing: false
          }
        ]
      },
      {
        label: "SLS quasi-permanent",
        bars: [
          {
            label: "SLS quasi-permanent",
            value: 118.0,
            governing: true
          }
        ]
      }
    ]
  },
  checks: [
    { name: "cases_finite", passed: true, detail: "every case value is finite" },
    { name: "cases_present", passed: true, detail: "3 load cases supplied (dead, imposed, wind)" },
    { name: "governing_identified", passed: true, detail: "governing ULS is 261 kN·m (imposed leading, γG = 1.35)" },
    { name: "psi_from_table", passed: true, detail: "ψ factors from EN 1990 Table A1.1, imposed category A" },
  ],
  provenance: {
    moduleKey: "struct.load_combinations",
    moduleVersion: "0.2.0",
    formulaId: "ec0_uls_610",
    formulaLatex: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\sum \\gamma_Q\\,\\psi_{0,i}\\,Q_{k,i}",
    standard: "EN 1990:2002, §6.4.3.2",
  },
};

/**
 * Verifiable example for module struct.load_combinations (BS 8110-1:1997
 * Table 2.1). Every value below is copied from the engine's golden tests
 * (services/compute/tests/test_load_combinations.py) so the fallback shows
 * exactly what the live engine returns for the same load cases.
 *
 * Golden case — one effect (bending moment at midspan, kN·m), BS 8110-1:
 *   G (dead)    = 100 kN·m
 *   Q (imposed) =  60 kN·m
 *   W (wind)    =  40 kN·m
 * ULS Table 2.1: combination 1 (1.4G + 1.6Q) = 236, (1.0G + 1.6Q) = 196;
 * combination 2 (1.4G + 1.4W) = 196, (1.0G + 1.4W) = 156; combination 3
 * (1.2G + 1.2Q + 1.2W) = 240 — governing ULS 240. SLS is the unfactored
 * characteristic combination (§2.4.5): 100 + 60 + 40 = 200. BS 8110 has no ψ
 * factors, so there are no frequent or quasi-permanent sets.
 */
export const LOAD_COMBINATIONS_BS8110_EXAMPLE: WorkedExample = {
  title: "Load combinations — BS 8110-1 Table 2.1 (ULS + SLS)",
  summary:
    "Combines the characteristic effects of three load cases — dead, imposed and wind — into the BS 8110-1 Table 2.1 design combinations for one effect (bending moment at midspan). ULS combinations 1–3 carry the γ_f factors (1.4/1.6, 1.4/1.4 and 1.2/1.2/1.2), each with its favourable-permanent 1.0G variant, and SLS is the unfactored characteristic combination. The governing ULS value is 240 kN·m (combination 3); the SLS characteristic value is 200 kN·m.",
  status: "ok",
  inputs: [
    { label: "Code", value: "BS 8110-1:1997, Table 2.1" },
    { label: "Effect", value: "Bending moment at midspan" },
    { label: "Effect unit", value: "kN·m" },
    { label: "Dead load (G)", value: "100 kN·m" },
    { label: "Imposed load (Q)", value: "60 kN·m" },
    { label: "Wind load (W)", value: "40 kN·m" },
  ],
  parameters: [
    { symbol: "G", name: "Permanent (dead) effect, Σ dead cases", value: "100", unit: "kN·m", role: "derived" },
    { symbol: "Q", name: "Imposed effect (imposed + snow + roof live)", value: "60", unit: "kN·m", role: "derived" },
    { symbol: "W", name: "Wind effect, Σ wind cases", value: "40", unit: "kN·m", role: "derived" },
    { symbol: "Dead load", name: "Dead load (dead)", value: "100", unit: "kN·m", role: "given" },
    { symbol: "Imposed load", name: "Imposed load (imposed)", value: "60", unit: "kN·m", role: "given" },
    { symbol: "Wind load", name: "Wind load (wind)", value: "40", unit: "kN·m", role: "given" },
  ],
  results: [
    { key: "governing_uls", symbol: "E_{d,ULS}", label: "Governing ULS design effect", value: 240, unit: "kN·m", classification: "result" },
    { key: "governing_sls_characteristic", symbol: "E_{d,char}", label: "Governing SLS characteristic effect", value: 200, unit: "kN·m", classification: "result" },
    { key: "uls_bs8110_1_g140", symbol: "E_d", label: "ULS 1 — 1.4G + 1.6Q", value: 236, unit: "kN·m", classification: "result" },
    { key: "uls_bs8110_1_g100", symbol: "E_d", label: "ULS 1 — 1.0G + 1.6Q", value: 196, unit: "kN·m", classification: "result" },
    { key: "uls_bs8110_2_g140", symbol: "E_d", label: "ULS 2 — 1.4G + 1.4W", value: 196, unit: "kN·m", classification: "result" },
    { key: "uls_bs8110_2_g100", symbol: "E_d", label: "ULS 2 — 1.0G + 1.4W", value: 156, unit: "kN·m", classification: "result" },
    { key: "uls_bs8110_3", symbol: "E_d", label: "ULS 3 — 1.2G + 1.2Q + 1.2W", value: 240, unit: "kN·m", classification: "result" },
    { key: "sls_char_bs8110", symbol: "E", label: "SLS characteristic — unfactored", value: 200, unit: "kN·m", classification: "result" },
  ],
  assumptions: [
    "all load cases are the same effect in the same unit, so their values are directly additive",
    "BS 8110-1:1997 Table 2.1 (§2.4.3.1) — ULS combinations 1–3 with γ_f; SLS unfactored (§2.4.5)",
    "snow and roof live are treated as imposed loads (they join Q); BS 8110 has no ψ factors, so there are no frequent or quasi-permanent combinations",
    "the favourable-permanent γ_f = 1.0 IS evaluated, as the 1.0G variant of combinations 1 and 2",
  ],
  steps: [
    {
      label: "ULS 1 — 1.4G + 1.6Q",
      expression: "E_d = 1.4\\,G + 1.6\\,Q",
      substituted: "1.4·100 + 1.6·60 = 236 kN·m",
      value: 236,
      unit: "kN·m",
      formulaId: "bs8110_uls_table21",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
    {
      label: "ULS 1 — 1.0G + 1.6Q",
      expression: "E_d = 1.0\\,G + 1.6\\,Q",
      substituted: "1.0·100 + 1.6·60 = 196 kN·m",
      value: 196,
      unit: "kN·m",
      formulaId: "bs8110_uls_table21",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
    {
      label: "ULS 2 — 1.4G + 1.4W",
      expression: "E_d = 1.4\\,G + 1.4\\,W",
      substituted: "1.4·100 + 1.4·40 = 196 kN·m",
      value: 196,
      unit: "kN·m",
      formulaId: "bs8110_uls_table21",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
    {
      label: "ULS 2 — 1.0G + 1.4W",
      expression: "E_d = 1.0\\,G + 1.4\\,W",
      substituted: "1.0·100 + 1.4·40 = 156 kN·m",
      value: 156,
      unit: "kN·m",
      formulaId: "bs8110_uls_table21",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
    {
      label: "ULS 3 — 1.2G + 1.2Q + 1.2W",
      expression: "E_d = 1.2\\,G + 1.2\\,Q + 1.2\\,W",
      substituted: "1.2·100 + 1.2·60 + 1.2·40 = 240 kN·m",
      value: 240,
      unit: "kN·m",
      formulaId: "bs8110_uls_table21",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
    {
      label: "SLS characteristic — unfactored (BS 8110-1 §2.4.5)",
      expression: "E = G + Q + W",
      substituted: "100 + 60 + 40 = 200 kN·m",
      value: 200,
      unit: "kN·m",
      formulaId: "bs8110_sls_characteristic",
      citation: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    },
  ],
  plot: {
    kind: "load_combinations",
    code: "BS8110",
    effectLabel: "Bending moment at midspan",
    effectUnit: "kN\u00b7m",
    groups: [
      {
        label: "ULS",
        bars: [
          {
            label: "ULS 1 \u2014 1.4G + 1.6Q",
            value: 236.0,
            governing: false
          },
          {
            label: "ULS 1 \u2014 1.0G + 1.6Q",
            value: 196.0,
            governing: false
          },
          {
            label: "ULS 2 \u2014 1.4G + 1.4W",
            value: 196.0,
            governing: false
          },
          {
            label: "ULS 2 \u2014 1.0G + 1.4W",
            value: 156.0,
            governing: false
          },
          {
            label: "ULS 3 \u2014 1.2G + 1.2Q + 1.2W",
            value: 240.0,
            governing: true
          }
        ]
      },
      {
        label: "SLS characteristic",
        bars: [
          {
            label: "unfactored",
            value: 200.0,
            governing: true
          }
        ]
      }
    ]
  },
  checks: [
    { name: "at_least_one_case", passed: true, detail: "3 load case(s) supplied" },
    { name: "values_finite", passed: true, detail: "every combination value is finite" },
    { name: "governing_identified", passed: true, detail: "each governing value is the maximum of its combination set" },
  ],
  provenance: {
    moduleKey: "struct.load_combinations",
    moduleVersion: "0.2.0",
    formulaId: "bs8110_uls_table21",
    formulaLatex: "E_d = 1.2\\,G + 1.2\\,Q + 1.2\\,W",
    standard: "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
  },
};
