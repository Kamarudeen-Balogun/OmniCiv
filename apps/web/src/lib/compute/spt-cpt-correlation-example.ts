import type { WorkedExample } from "./types";

/**
 * Verifiable example: SPT blow-count corrections (module
 * geotech.spt_cpt_correlation, mode "spt", BS EN ISO 22476-3).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_spt_cpt_correlation.py) so the
 * fallback shows exactly what the live engine returns for the same
 * sounding.
 *
 * Golden SPT (N = 20 blows/300 mm, σ′_v = 100 kPa, ER = 60%,
 * rod 12 m, sampler with liners, borehole 100 mm):
 *   CE = 60/60 = 1.0000;  CR = 1.00 (rod > 10 m);  CS = 1.00;  CB = 1.00
 *   Cn = √(100/100) = 1.0000 (Liao & Whitman 1986, cap 2.0 not reached)
 *   N60 = 20.00;  (N1)60 = 20.00
 *   φ′ = 27.1 + 0.3·20 − 0.00054·20² = 32.9° (Wolff 1989, fit to Peck, Hanson & Thornburn 1974, EMPIRICAL)
 *   Dr = √(20/60) = 57.7% (Skempton 1986, EMPIRICAL, NC quartz sands only)
 *
 */
export const SPT_CORRELATION_EXAMPLE: WorkedExample = {
  title: "SPT corrections & correlations (BS EN ISO 22476-3)",
  summary:
    "Corrects a raw SPT blow count to N60 and to the overburden-normalised (N1)60 — energy, rod length, sampler and borehole corrections (Skempton 1986) and the overburden correction (Liao & Whitman 1986) — then estimates the friction angle (Wolff 1989, fit to Peck, Hanson & Thornburn 1974) and the relative density (Skempton 1986). Both correlations are empirical and are labelled as such; outside their stated ranges they are refused, not extrapolated.",
  status: "ok",
  inputs: [
    { label: "Raw blow count N", value: "20 blows/300 mm" },
    { label: "Effective vertical stress σ′_v", value: "100 kPa" },
    { label: "Hammer energy ratio ER", value: "60%" },
    { label: "Rod length", value: "12 m" },
    { label: "Sampler liners", value: "with liners" },
    { label: "Borehole diameter", value: "100 mm" },
  ],
  parameters: [
    { symbol: "N", name: "Raw SPT blow count", value: "20", unit: "blows/300 mm", role: "given" },
    { symbol: "\\sigma'_v", name: "Effective vertical stress at test depth", value: "100", unit: "kPa", role: "given" },
    { symbol: "ER", name: "Hammer energy ratio", value: "60", unit: "%", role: "given" },
    { symbol: "C_n", name: "Overburden correction (Liao & Whitman 1986)", value: "1.0000", unit: "", role: "derived" },
    { symbol: "N_{60}", name: "Energy-corrected blow count", value: "20.00", unit: "", role: "derived" },
    { symbol: "(N_1)_{60}", name: "Overburden-normalised blow count", value: "20.00", unit: "", role: "derived" },
    { symbol: "\\phi'", name: "Friction angle (Wolff 1989, EMPIRICAL)", value: "32.9", unit: "°", role: "derived" },
    { symbol: "D_r", name: "Relative density (Skempton 1986, EMPIRICAL)", value: "57.7", unit: "%", role: "derived" },
  ],
  results: [
    { key: "N60", symbol: "N_{60}", label: "Energy-corrected blow count N60", value: 20.0, unit: "", classification: "result" },
    { key: "N1_60", symbol: "(N_1)_{60}", label: "Overburden-normalised blow count (N1)60", value: 20.0, unit: "", classification: "result" },
    { key: "phi", symbol: "\\phi'", label: "Friction angle φ′ (Wolff 1989, EMPIRICAL)", value: 32.9, unit: "°", classification: "result" },
    { key: "Dr", symbol: "D_r", label: "Relative density Dr (Skempton 1986, EMPIRICAL)", value: 57.7, unit: "%", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS EN ISO 22476-3 — the standard governs how the test is run, not the correlations below",
    "every correlation in this module is EMPIRICAL: it estimates a soil property from an index test, it does not measure it",
    "SPT blow count is the raw field N per 300 mm of penetration after the seating drive",
    "the overburden correction normalises to pa = 100 kPa; it does not correct for soil type, ageing or cementation",
  ],
  steps: [
    {
      label: "Energy correction (CE = ER/60)",
      expression: "C_E = \\dfrac{ER}{60}",
      substituted: "C_E = 60/60 = 1.0000",
      value: 1.0,
      unit: null,
      formulaId: "spt_n60",
      citation: "BS EN ISO 22476-3",
    },
    {
      label: "Rod-length, sampler and borehole corrections (Skempton 1986)",
      expression: "C_R,\\ C_S,\\ C_B",
      substituted: "C_R = 1.00 (rod > 10 m);  C_S = 1.00 (sampler with liners);  C_B = 1.00 (borehole 65–115 mm)",
      value: 1.0,
      unit: null,
      formulaId: "spt_n60",
      citation: "Skempton (1986)",
    },
    {
      label: "Overburden correction (Liao & Whitman 1986)",
      expression: "C_n = \\sqrt{\\dfrac{p_a}{\\sigma'_v}},\\quad C_n \\le 2.0",
      substituted: "C_n = √(100/100) = 1.0000",
      value: 1.0,
      unit: null,
      formulaId: "spt_cn",
      citation: "Liao & Whitman (1986)",
    },
    {
      label: "Corrected blow count N60",
      expression: "N_{60} = N \\cdot C_E \\cdot C_R \\cdot C_S \\cdot C_B",
      substituted: "N60 = 20·1.0000·1.00·1.00·1.00 = 20.00",
      value: 20.0,
      unit: null,
      formulaId: "spt_n60",
      citation: "BS EN ISO 22476-3",
    },
    {
      label: "Overburden-normalised blow count (N1)60",
      expression: "(N_1)_{60} = N_{60} \\cdot C_n",
      substituted: "(N1)60 = 20.00·1.0000 = 20.00",
      value: 20.0,
      unit: null,
      formulaId: "spt_n1_60",
      citation: "BS EN ISO 22476-3",
    },
    {
      label: "Friction angle — EMPIRICAL (Wolff 1989)",
      expression: "\\phi' = 27.1 + 0.3\\,(N_1)_{60} - 0.00054\\,(N_1)_{60}^{2}",
      substituted: "φ′ = 27.1 + 0.3·20.00 − 0.00054·20.00² = 32.9°  (EMPIRICAL — stated for (N1)60 = 4–50)",
      value: 32.9,
      unit: "°",
      formulaId: "spt_phi_peck",
      citation: "Wolff (1989), fit to Peck, Hanson & Thornburn (1974)",
      note: "EMPIRICAL correlation for sands — an estimate from the blow count, not a measured friction angle.",
    },
    {
      label: "Relative density — EMPIRICAL (Skempton 1986)",
      expression: "D_r = \\sqrt{\\dfrac{(N_1)_{60}}{60}}",
      substituted: "D_r = √(20.00/60) = 0.577 = 57.7%  (EMPIRICAL — normally consolidated quartz sands only)",
      value: 57.7,
      unit: "%",
      formulaId: "spt_dr_skempton",
      citation: "Skempton (1986)",
      note: "EMPIRICAL correlation for normally consolidated quartz sands — an estimate from the blow count, not a measured density.",
    },
  ],
  checks: [
    { name: "phi_correlation_range", passed: true, detail: "the Wolff (1989) friction-angle fit to the Peck, Hanson & Thornburn (1974) chart is stated for (N1)60 = 4–50 (got 20.00)" },
    { name: "dr_correlation_range", passed: true, detail: "the Skempton relative-density correlation is stated for (N1)60 ≤ 60 (got 20.00)" },
  ],
  provenance: {
    moduleKey: "geotech.spt_cpt_correlation",
    moduleVersion: "0.1.0",
    formulaId: "spt_n1_60",
    formulaLatex: "(N_1)_{60} = N_{60} \\cdot C_n",
    standard: "BS EN ISO 22476-3",
  },
  plot: {
    kind: "spt_cpt",
    mode: "spt",
    N: 20.0,
    N60: 20.0,
    N1_60: 20.0,
    CE: 1.0,
    CR: 1.0,
    CS: 1.0,
    CB: 1.0,
    Cn: 1.0,
    soil: null,
    qt: null,
    sigmaV: null,
    sigmaVEff: null,
    fs: null,
    phi: 32.9,
    Dr: 57.7,
    su: null,
    Ic: null,
    Fr: null,
    Qt: null,
    zone: null
  },
};

/**
 * Verifiable example: CPT interpretation in sand (module
 * geotech.spt_cpt_correlation, mode "cpt", BS EN ISO 22476-1).
 * Every value below is copied from the engine's golden test.
 *
 * Golden CPT sand (qc = 8000 kPa, σv = 150 kPa, σ′_v = 100 kPa,
 * fs = 80 kPa, no u2):
 *   qt = qc = 8000 kPa;  qt/σ′_v = 80
 *   φ′ = arctan[0.1 + 0.38·log10(80)] = arctan(0.8232) = 39.5°
 *     (Robertson & Campanella 1983, EMPIRICAL)
 *   Qt = (8000 − 150)/100 = 78.50;  Fr = 80/(8000 − 150)·100 = 1.02%
 *   Ic = √((3.47 − log10 78.5)² + (log10 1.02 + 1.22)²) = 2.00
 *     → Sand — clean sand to silty sand (Robertson 1990)
 */
export const CPT_SAND_EXAMPLE: WorkedExample = {
  title: "CPT interpretation in sand (BS EN ISO 22476-1)",
  summary:
    "Interprets a cone sounding in sand: the corrected cone resistance qt (no pore pressure was supplied, so qt = qc), the friction angle from Robertson & Campanella (1983) — empirical, stated for qt/σ′_v = 10–1000 in uncemented quartz sands — and the Robertson (1990) soil behaviour type index from the sleeve friction, which lands in the sand zone.",
  status: "ok",
  inputs: [
    { label: "Cone resistance qc", value: "8000 kPa" },
    { label: "Total vertical stress σv", value: "150 kPa" },
    { label: "Effective vertical stress σ′_v", value: "100 kPa" },
    { label: "Soil type", value: "sand" },
    { label: "Sleeve friction fs", value: "80 kPa" },
  ],
  parameters: [
    { symbol: "I_c", name: "Soil behaviour type index — Sand — clean sand to silty sand", value: "2.00", unit: "", role: "derived" },
    { symbol: "q_c", name: "Measured cone resistance", value: "8000", unit: "kPa", role: "given" },
    { symbol: "q_t", name: "Corrected total cone resistance", value: "8000.0", unit: "kPa", role: "derived" },
    { symbol: "\\sigma_v", name: "Total vertical stress at test depth", value: "150", unit: "kPa", role: "given" },
    { symbol: "\\sigma'_v", name: "Effective vertical stress at test depth", value: "100", unit: "kPa", role: "given" },
    { symbol: "f_s", name: "Sleeve friction", value: "80", unit: "kPa", role: "given" },
  ],
  results: [
    { key: "qt", symbol: "q_t", label: "Corrected total cone resistance qt", value: 8000.0, unit: "kPa", classification: "result" },
    { key: "phi", symbol: "\\phi'", label: "Friction angle φ′ (Robertson & Campanella 1983, EMPIRICAL)", value: 39.5, unit: "°", classification: "result" },
    { key: "Ic", symbol: "I_c", label: "Soil behaviour type index Ic (Robertson 1990)", value: 2.0, unit: "", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS EN ISO 22476-1 — the standard governs how the test is run, not the correlations below",
    "every correlation in this module is EMPIRICAL: it estimates a soil property from an index test, it does not measure it",
    "the cone sounding is a single reading at one depth — a profile needs a sounding, not a point",
    "qt = qc where no pore pressure u2 was supplied; the correction is applied only when u2 is given",
  ],
  steps: [
    {
      label: "Cone resistance used",
      expression: "q_t = q_c",
      substituted: "no pore pressure u2 supplied, so q_t = q_c = 8000 kPa",
      value: 8000.0,
      unit: "kPa",
      formulaId: "cpt_qt",
      citation: "BS EN ISO 22476-1",
    },
    {
      label: "Friction angle — EMPIRICAL (Robertson & Campanella 1983)",
      expression: "\\phi' = \\tan^{-1}\\!\\left[0.1 + 0.38\\,\\log_{10}\\!\\left(\\dfrac{q_t}{\\sigma'_v}\\right)\\right]",
      substituted: "φ′ = arctan[0.1 + 0.38·log10(8000.0/100)] = arctan(0.8232) = 39.5°  (EMPIRICAL — stated for qt/σ′_v = 10–1000, uncemented predominantly quartz sands)",
      value: 39.5,
      unit: "°",
      formulaId: "cpt_phi_rc",
      citation: "Robertson & Campanella (1983)",
      note: "EMPIRICAL correlation for uncemented quartz sands — an estimate from the cone resistance, not a measured friction angle.",
    },
    {
      label: "Soil behaviour type index (Robertson 1990)",
      expression: "I_c = \\sqrt{(3.47 - \\log_{10} Q_t)^2 + (\\log_{10} F_r + 1.22)^2},\\quad Q_t = \\dfrac{q_t - \\sigma_v}{\\sigma'_v},\\ F_r = \\dfrac{f_s}{q_t - \\sigma_v}\\cdot 100",
      substituted: "Q_t = (8000.0 − 150)/100 = 78.50;  F_r = 80/(8000.0 − 150)·100 = 1.02% → I_c = 2.00 — Sand — clean sand to silty sand",
      value: 2.0,
      unit: null,
      formulaId: "cpt_ic",
      citation: "Robertson (1990)",
    },
  ],
  checks: [
    { name: "phi_correlation_range", passed: true, detail: "the Robertson & Campanella friction-angle correlation is stated for qt/σ′_v = 10–1000 (got 80.0)" },
  ],
  provenance: {
    moduleKey: "geotech.spt_cpt_correlation",
    moduleVersion: "0.1.0",
    formulaId: "cpt_phi_rc",
    formulaLatex: "\\phi' = \\tan^{-1}\\!\\left[0.1 + 0.38\\,\\log_{10}\\!\\left(\\dfrac{q_t}{\\sigma'_v}\\right)\\right]",
    standard: "BS EN ISO 22476-1",
  },
  plot: {
    kind: "spt_cpt",
    mode: "cpt",
    N: null,
    N60: null,
    N1_60: null,
    CE: null,
    CR: null,
    CS: null,
    CB: null,
    Cn: null,
    soil: "sand",
    qt: 8000.0,
    sigmaV: 150.0,
    sigmaVEff: 100.0,
    fs: 80.0,
    phi: 39.5,
    Dr: null,
    su: null,
    Ic: 2.0,
    Fr: 1.02,
    Qt: 78.5,
    zone: "Sand \u2014 clean sand to silty sand"
  },
};

/**
 * Verifiable example: CPT interpretation in clay (module
 * geotech.spt_cpt_correlation, mode "cpt", BS EN ISO 22476-1).
 * Every value below is copied from the engine's golden test.
 *
 * Golden CPT clay (qc = 1200 kPa, σv = 150 kPa, σ′_v = 100 kPa,
 * Nk = 15, no u2, no fs):
 *   qt = qc = 1200 kPa
 *   su = (qt − σv)/Nk = (1200 − 150)/15 = 70.0 kPa (EMPIRICAL)
 */
export const CPT_CLAY_EXAMPLE: WorkedExample = {
  title: "CPT interpretation in clay (BS EN ISO 22476-1)",
  summary:
    "Interprets a cone sounding in clay: the undrained shear strength from su = (qt − σv)/Nk with the cone factor Nk = 15 (usual range 10–20). The strength is empirical — it depends on Nk, which varies with soil plasticity, so Nk is calibrated against laboratory tests where it matters.",
  status: "ok",
  inputs: [
    { label: "Cone resistance qc", value: "1200 kPa" },
    { label: "Total vertical stress σv", value: "150 kPa" },
    { label: "Effective vertical stress σ′_v", value: "100 kPa" },
    { label: "Soil type", value: "clay" },
    { label: "Cone factor Nk", value: "15" },
  ],
  parameters: [
    { symbol: "q_c", name: "Measured cone resistance", value: "1200", unit: "kPa", role: "given" },
    { symbol: "q_t", name: "Corrected total cone resistance", value: "1200.0", unit: "kPa", role: "derived" },
    { symbol: "\\sigma_v", name: "Total vertical stress at test depth", value: "150", unit: "kPa", role: "given" },
    { symbol: "\\sigma'_v", name: "Effective vertical stress at test depth", value: "100", unit: "kPa", role: "given" },
    { symbol: "N_k", name: "Cone factor for su", value: "15", unit: "", role: "given" },
  ],
  results: [
    { key: "qt", symbol: "q_t", label: "Corrected total cone resistance qt", value: 1200.0, unit: "kPa", classification: "result" },
    { key: "su", symbol: "s_u", label: "Undrained shear strength su (EMPIRICAL)", value: 70.0, unit: "kPa", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS EN ISO 22476-1 — the standard governs how the test is run, not the correlations below",
    "every correlation in this module is EMPIRICAL: it estimates a soil property from an index test, it does not measure it",
    "the cone sounding is a single reading at one depth — a profile needs a sounding, not a point",
    "qt = qc where no pore pressure u2 was supplied; the correction is applied only when u2 is given",
  ],
  steps: [
    {
      label: "Cone resistance used",
      expression: "q_t = q_c",
      substituted: "no pore pressure u2 supplied, so q_t = q_c = 1200 kPa",
      value: 1200.0,
      unit: "kPa",
      formulaId: "cpt_qt",
      citation: "BS EN ISO 22476-1",
    },
    {
      label: "Undrained shear strength — EMPIRICAL",
      expression: "s_u = \\dfrac{q_t - \\sigma_v}{N_k}",
      substituted: "s_u = (1200.0 − 150)/15 = 70.0 kPa  (EMPIRICAL — Nk = 15, usual range 10–20)",
      value: 70.0,
      unit: "kPa",
      formulaId: "cpt_su",
      citation: "BS EN ISO 22476-1",
      note: "EMPIRICAL — su depends on the cone factor Nk, which varies with soil plasticity and test conditions; calibrate Nk against laboratory tests where it matters.",
    },
  ],
  checks: [
    { name: "su_positive", passed: true, detail: "undrained strength su = (qt − σv)/Nk must be positive (got 70.0 kPa — qt must exceed σv)" },
  ],
  provenance: {
    moduleKey: "geotech.spt_cpt_correlation",
    moduleVersion: "0.1.0",
    formulaId: "cpt_su",
    formulaLatex: "s_u = \\dfrac{q_t - \\sigma_v}{N_k}",
    standard: "BS EN ISO 22476-1",
  },
  plot: {
    kind: "spt_cpt",
    mode: "cpt",
    N: null,
    N60: null,
    N1_60: null,
    CE: null,
    CR: null,
    CS: null,
    CB: null,
    Cn: null,
    soil: "clay",
    qt: 1200.0,
    sigmaV: 150.0,
    sigmaVEff: 100.0,
    fs: null,
    phi: null,
    Dr: null,
    su: 70.0,
    Ic: null,
    Fr: null,
    Qt: null,
    zone: null
  },
};
