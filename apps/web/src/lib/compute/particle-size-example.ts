import type { WorkedExample } from "./types";

/**
 * Verifiable example: particle-size distribution by sieving (module
 * geotech.particle_size). Every value below is copied from the engine's golden
 * test (services/compute/tests/test_particle_size.py) so the fallback shows
 * exactly what the live engine returns for the same inputs.
 *
 * The retained masses (total 500 g) are chosen so the percent-passing curve hits
 * exactly 60 % at 2.0 mm, 30 % at 0.6 mm and 10 % at 0.15 mm — all read by hand:
 *
 *   sieve  ret  cum   P = 100(500−cum)/500
 *   10.0    40   40    92
 *    6.3    35   75    85
 *    3.35   75  150    70
 *    2.0    50  200    60   ← D60 = 2.0 mm
 *    1.18   60  260    48
 *    0.6    90  350    30   ← D30 = 0.6 mm
 *    0.3    60  410    18
 *    0.15   40  450    10   ← D10 = 0.15 mm
 *    0.063  30  480     4   (fines)
 *    pan    20  500     0
 *
 *   Cu = D60/D10 = 2.0/0.15 = 13.33;  Cc = D30²/(D10·D60) = 0.36/0.30 = 1.20
 *   gravel = 100 − 60 = 40 %; sand = 60 − 4 = 56 %; fines = 4 %  → clean, well-graded sand (SW).
 *
 * Citation is "BS 1377-2, cl. 9" (no year) so it resolves against the standards
 * table, whose codes are stored without the edition year.
 */
export const PARTICLE_SIZE_EXAMPLE: WorkedExample = {
  title: "Particle-size distribution (sieve analysis)",
  summary:
    "Reduces a sieve stack to the percent passing each aperture, builds the grading curve, reads off the characteristic sizes D₁₀/D₃₀/D₆₀, and reports the uniformity and curvature coefficients with a gravel/sand/fines split and grading verdict.",
  status: "ok",
  inputs: [
    { label: "Sieve 10.0 mm — retained", value: "40 g" },
    { label: "Sieve 6.3 mm — retained", value: "35 g" },
    { label: "Sieve 3.35 mm — retained", value: "75 g" },
    { label: "Sieve 2.0 mm — retained", value: "50 g" },
    { label: "Sieve 1.18 mm — retained", value: "60 g" },
    { label: "Sieve 0.6 mm — retained", value: "90 g" },
    { label: "Sieve 0.3 mm — retained", value: "60 g" },
    { label: "Sieve 0.15 mm — retained", value: "40 g" },
    { label: "Sieve 0.063 mm — retained", value: "30 g" },
    { label: "Pan (finer than 0.063 mm)", value: "20 g" },
  ],
  parameters: [
    { symbol: "s", name: "Sieve apertures (coarse→fine)", value: "10, 6.3, 3.35, 2, 1.18, 0.6, 0.3, 0.15, 0.063", unit: "mm", role: "given" },
    { symbol: "m", name: "Mass retained (per sieve)", value: "40, 35, 75, 50, 60, 90, 60, 40, 30", unit: "g", role: "given" },
    { symbol: "m_{pan}", name: "Mass in pan (finer than finest sieve)", value: "20", unit: "g", role: "given" },
    { symbol: "M", name: "Total dry mass", value: "500", unit: "g", role: "derived" },
    { symbol: "P", name: "Percent passing (per sieve, derived)", value: "92.0, 85.0, 70.0, 60.0, 48.0, 30.0, 18.0, 10.0, 4.0", unit: "%", role: "derived" },
    { symbol: "D_{10}", name: "Effective size", value: "0.1500", unit: "mm", role: "derived" },
    { symbol: "D_{30}", name: "Thirty-percent size", value: "0.6000", unit: "mm", role: "derived" },
    { symbol: "D_{60}", name: "Sixty-percent size", value: "2.0000", unit: "mm", role: "derived" },
    { symbol: "C_u", name: "Uniformity coefficient", value: "13.33", unit: "", role: "derived" },
    { symbol: "C_c", name: "Coefficient of curvature", value: "1.20", unit: "", role: "derived" },
    { symbol: "F_{gravel}", name: "Gravel fraction", value: "40.0", unit: "%", role: "derived" },
    { symbol: "F_{sand}", name: "Sand fraction", value: "56.0", unit: "%", role: "derived" },
    { symbol: "F_{fines}", name: "Fines fraction (silt + clay)", value: "4.0", unit: "%", role: "derived" },
    { symbol: "USCS", name: "Grading classification", value: "SW — Well-graded sand with gravel.", unit: "", role: "derived" },
  ],
  results: [
    { key: "D10", symbol: "D_{10}", label: "Effective size", value: 0.15, unit: "mm", classification: "result" },
    { key: "D30", symbol: "D_{30}", label: "Thirty-percent size", value: 0.6, unit: "mm", classification: "result" },
    { key: "D60", symbol: "D_{60}", label: "Sixty-percent size", value: 2.0, unit: "mm", classification: "result" },
    { key: "Cu", symbol: "C_u", label: "Uniformity coefficient", value: 13.33, unit: "", classification: "result" },
    { key: "Cc", symbol: "C_c", label: "Coefficient of curvature", value: 1.2, unit: "", classification: "result" },
  ],
  assumptions: [
    "single dry sieving run; no loss of material during sieving/washing",
    "sand/fines boundary at 0.063 mm, sand/gravel boundary at 2 mm",
    "grading verdict is for a clean coarse soil; a plastic-fines soil needs the Atterberg limits for a full USCS symbol",
  ],
  steps: [
    {
      label: "Total dry mass of the specimen",
      expression: "M = \\sum m_i + m_{pan}",
      substituted: "40 + 35 + 75 + 50 + 60 + 90 + 60 + 40 + 30 + 20 = 500 g",
      value: 500,
      unit: "g",
      formulaId: "psd_percent_passing",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Percent passing each sieve",
      expression: "P_j = 100\\,\\dfrac{M - \\sum_{i \\le j} m_i}{M}",
      substituted:
        "10 mm: 100·(500−40)/500 = 92.00%; 6.3 mm: 100·(500−75)/500 = 85.00%; 3.35 mm: 100·(500−150)/500 = 70.00%; 2 mm: 100·(500−200)/500 = 60.00%; 1.18 mm: 100·(500−260)/500 = 48.00%; 0.6 mm: 100·(500−350)/500 = 30.00%; 0.3 mm: 100·(500−410)/500 = 18.00%; 0.15 mm: 100·(500−450)/500 = 10.00%; 0.063 mm: 100·(500−480)/500 = 4.00%",
      value: null,
      unit: null,
      formulaId: "psd_percent_passing",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Characteristic sizes (log-linear interpolation of the grading curve)",
      expression:
        "\\log_{10} D_n = \\log_{10} s_{lo} + \\dfrac{n - P_{lo}}{P_{hi} - P_{lo}}\\,(\\log_{10} s_{hi} - \\log_{10} s_{lo})",
      substituted: "D10 = 0.1500 mm; D30 = 0.6000 mm; D60 = 2.0000 mm",
      value: null,
      unit: null,
      formulaId: "psd_d_value",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Uniformity coefficient",
      expression: "C_u = \\dfrac{D_{60}}{D_{10}}",
      substituted: "C_u = 2.0000 / 0.1500 = 13.33",
      value: 13.33,
      unit: "",
      formulaId: "uniformity_coefficient",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Coefficient of curvature",
      expression: "C_c = \\dfrac{D_{30}^2}{D_{10}\\,D_{60}}",
      substituted: "C_c = 0.6000² / (0.1500·2.0000) = 1.20",
      value: 1.2,
      unit: "",
      formulaId: "coefficient_of_curvature",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Gravel / sand / fines fractions",
      expression:
        "\\text{gravel}=100-P(2),\\; \\text{sand}=P(2)-P(0.063),\\; \\text{fines}=P(0.063)",
      substituted: "gravel = 100 − 60.0 = 40.0%; sand = 60.0 − 4.0 = 56.0%; fines = 4.0%",
      value: null,
      unit: null,
      formulaId: "psd_fractions",
      citation: "BS 1377-2, cl. 9",
    },
    {
      label: "Grading verdict",
      expression: "\\text{well-graded} \\iff C_u \\ge 6\\ \\text{and}\\ 1 \\le C_c \\le 3",
      substituted: "sand-dominant; Cu = 13.33 (≥6? yes), Cc = 1.20 (1–3? yes) → SW",
      value: null,
      unit: null,
      formulaId: "coefficient_of_curvature",
      citation: "BS 1377-2, cl. 9",
    },
  ],
  plot: {
    kind: "grading_curve",
    unit: "mm",
    points: [
      { size: 0.063, passing: 4.0 },
      { size: 0.15, passing: 10.0 },
      { size: 0.3, passing: 18.0 },
      { size: 0.6, passing: 30.0 },
      { size: 1.18, passing: 48.0 },
      { size: 2.0, passing: 60.0 },
      { size: 3.35, passing: 70.0 },
      { size: 6.3, passing: 85.0 },
      { size: 10.0, passing: 92.0 },
    ],
    dValues: { d10: 0.15, d30: 0.6, d60: 2.0 },
    fractions: { gravel: 40.0, sand: 56.0, fines: 4.0 },
    boundaries: { fines: 0.063, sandGravel: 2.0 },
  },
  checks: [
    { name: "total_mass_positive", passed: true, detail: "total dry mass must be > 0" },
    { name: "passing_bounded", passed: true, detail: "percent passing must be in [0.0, 100.0] (got 92.0)" },
    { name: "passing_monotonic", passed: true, detail: "percent passing must decrease as the aperture decreases" },
    { name: "d_values_within_range", passed: true, detail: "D10/D30/D60 require the 10/30/60 % passing levels to fall within the sieve range" },
    { name: "cu_ge_one", passed: true, detail: "Cu must be ≥ 1" },
    { name: "cc_positive", passed: true, detail: "Cc must be > 0" },
    { name: "fractions_sum", passed: true, detail: "gravel+sand+fines must be in [99.0, 101.0] (got 100.0)" },
  ],
  provenance: {
    moduleKey: "geotech.particle_size",
    moduleVersion: "0.1.0",
    formulaId: "uniformity_coefficient",
    formulaLatex: "C_u = \\dfrac{D_{60}}{D_{10}}",
    standard: "BS 1377-2, cl. 9",
  },
};
