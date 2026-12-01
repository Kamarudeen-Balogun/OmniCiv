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
  checks: [
    { name: "cases_finite", passed: true, detail: "every case value is finite" },
    { name: "cases_present", passed: true, detail: "3 load cases supplied (dead, imposed, wind)" },
    { name: "governing_identified", passed: true, detail: "governing ULS is 261 kN·m (imposed leading, γG = 1.35)" },
    { name: "psi_from_table", passed: true, detail: "ψ factors from EN 1990 Table A1.1, imposed category A" },
  ],
  provenance: {
    moduleKey: "struct.load_combinations",
    moduleVersion: "0.1.0",
    formulaId: "ec0_uls_610",
    formulaLatex: "E_d = \\gamma_G\\,G_k + \\gamma_Q\\,Q_{k,1} + \\sum \\gamma_Q\\,\\psi_{0,i}\\,Q_{k,i}",
    standard: "EN 1990:2002, §6.4.3.2",
  },
};
