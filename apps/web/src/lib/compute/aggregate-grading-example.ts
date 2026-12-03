import type { WorkedExample } from "./types";

/**
 * Verifiable example: sieve analysis of a fine aggregate
 * (module mat.aggregate_grading, ASTM C136), with the fineness modulus
 * and a check against a user-supplied grading envelope. Every value below
 * is copied from the engine's golden test
 * (services/compute/tests/test_aggregate_grading.py) so the fallback shows
 * exactly what the live engine returns for the same sample.
 *
 * Golden sample (fine aggregate, 1,000 g):
 *   retained: 4.75 mm: 10 g, 2.36 mm: 60 g, 1.18 mm: 150 g,
 *   0.600 mm: 280 g, 0.300 mm: 280 g, 0.150 mm: 150 g, pan: 70 g
 *   total M = 1,000 g; cumulative retained 10, 70, 220, 500, 780, 930 g
 *   percent passing: 99, 93, 78, 50, 22, 7 %
 *   FM = (1+7+22+50+78+93)/100 = 2.51 — inside the ASTM C33 window 2.3–3.1
 *   envelope (user-supplied): 4.75: 95–100, 2.36: 80–100, 1.18: 50–85,
 *   0.600: 25–60, 0.300: 10–30, 0.150: 2–10 — all six pass, worst margin
 *   1.0 percentage point (at 4.75 mm, top side)
 *
 * This is not the soil sieve analysis (geotech.particle_size): no D10/D30/D60
 * are read off, no Cu/Cc, no USCS symbol — an aggregate is judged against
 * its specified envelope and by its fineness modulus. The grading curve
 * reuses the existing grading_curve renderer (dValues null: aggregates do
 * not read D-values off the curve).
 */
export const AGGREGATE_GRADING_EXAMPLE: WorkedExample = {
  title: "Aggregate grading & fineness modulus (ASTM C136)",
  summary:
    "Sieves a 1,000 g fine-aggregate sample, works out the percent passing each sieve, forms the fineness modulus FM = 2.51 (inside the ASTM C33 window 2.3–3.1), and checks the grading against the specified envelope — every sieve passes, with the worst margin 1.0 percentage point at 4.75 mm. The envelope is the job specification quoted by the user; no standard grading table is baked into the module.",
  status: "ok",
  inputs: [
    { label: "Aggregate type", value: "fine" },
    { label: "Sieve stack (retained)", value: "4.75 mm: 10 g, 2.36 mm: 60 g, 1.18 mm: 150 g, 0.600 mm: 280 g, 0.300 mm: 280 g, 0.150 mm: 150 g" },
    { label: "Pan", value: "70 g" },
    { label: "Specified envelope", value: "4.75: 95–100%, 2.36: 80–100%, 1.18: 50–85%, 0.600: 25–60%, 0.300: 10–30%, 0.150: 2–10%" },
  ],
  parameters: [
    { symbol: "type", name: "Aggregate type", value: "fine", unit: "", role: "given" },
    { symbol: "s", name: "Sieve apertures (coarse→fine)", value: "4.75, 2.36, 1.18, 0.6, 0.3, 0.15", unit: "mm", role: "given" },
    { symbol: "m", name: "Mass retained (per sieve)", value: "10, 60, 150, 280, 280, 150", unit: "g", role: "given" },
    { symbol: "m_{pan}", name: "Mass in pan (finer than finest sieve)", value: "70", unit: "g", role: "given" },
    { symbol: "M", name: "Total dry mass", value: "1000", unit: "g", role: "derived" },
    { symbol: "P", name: "Percent passing (per sieve, derived)", value: "99.0, 93.0, 78.0, 50.0, 22.0, 7.0", unit: "%", role: "derived" },
    { symbol: "C", name: "Cumulative percent retained (per sieve, derived)", value: "1.0, 7.0, 22.0, 50.0, 78.0, 93.0", unit: "%", role: "derived" },
    { symbol: "FM", name: "Fineness modulus", value: "2.51", unit: "", role: "derived" },
    { symbol: "envelope", name: "Grading verdict", value: "within the specified envelope at every checked sieve", unit: "", role: "derived" },
  ],
  results: [
    { key: "total_mass", symbol: "M", label: "Total dry mass", value: 1000.0, unit: "g", classification: "result" },
    { key: "FM", symbol: "FM", label: "Fineness modulus", value: 2.51, unit: "", classification: "result" },
    { key: "envelope_margin", symbol: "m", label: "Worst envelope margin", value: 1.0, unit: "%", classification: "result" },
  ],
  assumptions: [
    "single dry sieving run; no loss of material during sieving",
    "the grading envelope, where supplied, is the job specification quoted by the user — no standard grading table is baked into this module",
    "fineness modulus from the standard doubling sieve series (150 µm, 300 µm, 600 µm, 1.18, 2.36, 4.75, 9.5, 19.0, 37.5, 75 mm); only sieves of that series enter the sum",
    "for a fine aggregate the FM is judged against the ASTM C33 window 2.3–3.1; for a coarse aggregate no FM window is asserted unless the user supplies one",
    "the coarse/sand/fines split is read at the 2.0 mm and 0.063 mm boundaries, for the grading curve only",
  ],
  steps: [
    {
      label: "Total dry mass of the sample",
      expression: "M = \\sum m_i + m_{pan}",
      substituted: "10 + 60 + 150 + 280 + 280 + 150 + 70 = 1000 g",
      value: 1000.0,
      unit: "g",
      formulaId: "agg_total_mass",
      citation: "ASTM C136",
    },
    {
      label: "Percent passing each sieve",
      expression: "P_j = 100\\,\\dfrac{M - \\sum_{i \\le j} m_i}{M}",
      substituted: "4.75 mm: 100·(1000−10)/1000 = 99.00%; 2.36 mm: 100·(1000−70)/1000 = 93.00%; 1.18 mm: 100·(1000−220)/1000 = 78.00%; 0.6 mm: 100·(1000−500)/1000 = 50.00%; 0.3 mm: 100·(1000−780)/1000 = 22.00%; 0.15 mm: 100·(1000−930)/1000 = 7.00%",
      value: null,
      unit: null,
      formulaId: "agg_percent_passing",
      citation: "ASTM C136",
    },
    {
      label: "Fineness modulus",
      expression: "FM = \\dfrac{1}{100}\\sum C_i",
      substituted: "1.00 + 7.00 + 22.00 + 50.00 + 78.00 + 93.00 (cumulative % retained on 4.75 mm, 2.36 mm, 1.18 mm, 0.6 mm, 0.3 mm, 0.15 mm) / 100 = 2.51",
      value: 2.51,
      unit: "",
      formulaId: "agg_fineness_modulus",
      citation: "ASTM C136",
    },
    {
      label: "Fineness modulus against the ASTM C33 window (fine aggregate)",
      expression: "2.3 \\le FM \\le 3.1",
      substituted: "FM = 2.51 → within the 2.3–3.1 window",
      value: 2.51,
      unit: "",
      formulaId: "agg_fineness_modulus",
      citation: "ASTM C136",
    },
    {
      label: "Grading against the specified envelope",
      expression: "P_{min} \\le P \\le P_{max}\\quad \\text{at each specified sieve}",
      substituted: "4.75 mm: 99.0% vs 95–100% → OK; 2.36 mm: 93.0% vs 80–100% → OK; 1.18 mm: 78.0% vs 50–85% → OK; 0.6 mm: 50.0% vs 25–60% → OK; 0.3 mm: 22.0% vs 10–30% → OK; 0.15 mm: 7.0% vs 2–10% → OK",
      value: 1.0,
      unit: "%",
      formulaId: "agg_envelope",
      citation: "ASTM C136",
    },
    {
      label: "Coarse / sand / fines split (for the grading curve)",
      expression: "\\text{coarse}=100-P(2),\\; \\text{sand}=P(2)-P(0.063),\\; \\text{fines}=P(0.063)",
      substituted: "coarse = 100 − 89.4 = 10.6%; sand = 89.4 − 7.0 = 82.4%; fines = 7.0%",
      value: null,
      unit: null,
      formulaId: "agg_fractions",
      citation: "ASTM C136",
    },
  ],
  plot: {
    kind: "grading_curve",
    unit: "mm",
    points: [
      { size: 0.15, passing: 7.0 },
      { size: 0.3, passing: 22.0 },
      { size: 0.6, passing: 50.0 },
      { size: 1.18, passing: 78.0 },
      { size: 2.36, passing: 93.0 },
      { size: 4.75, passing: 99.0 },
    ],
    dValues: { d10: null, d30: null, d60: null },
    fractions: { gravel: 10.6, sand: 82.4, fines: 7.0 },
    boundaries: { fines: 0.063, sandGravel: 2.0 },
  },
  checks: [
    { name: "total_mass_positive", passed: true, detail: "total dry mass must be > 0" },
    { name: "passing_bounded", passed: true, detail: "percent passing must be in [0.0, 100.0] (got 99)" },
    { name: "passing_monotonic", passed: true, detail: "percent passing must decrease as the aperture decreases" },
    { name: "fm_astm_c33", passed: true, detail: "fineness modulus FM = 2.51 must lie in the ASTM C33 fine-aggregate window 2.3–3.1" },
    { name: "envelope_4.75mm", passed: true, detail: "percent passing at 4.75 mm (99.0%) must lie in 95–100%" },
    { name: "envelope_2.36mm", passed: true, detail: "percent passing at 2.36 mm (93.0%) must lie in 80–100%" },
    { name: "envelope_1.18mm", passed: true, detail: "percent passing at 1.18 mm (78.0%) must lie in 50–85%" },
    { name: "envelope_0.6mm", passed: true, detail: "percent passing at 0.6 mm (50.0%) must lie in 25–60%" },
    { name: "envelope_0.3mm", passed: true, detail: "percent passing at 0.3 mm (22.0%) must lie in 10–30%" },
    { name: "envelope_0.15mm", passed: true, detail: "percent passing at 0.15 mm (7.0%) must lie in 2–10%" },
    { name: "envelope_within", passed: true, detail: "within the specified envelope at every checked sieve" },
  ],
  provenance: {
    moduleKey: "mat.aggregate_grading",
    moduleVersion: "0.1.0",
    formulaId: "agg_fineness_modulus",
    formulaLatex: "FM = \\dfrac{1}{100}\\sum C_i",
    standard: "ASTM C136",
  },
};
