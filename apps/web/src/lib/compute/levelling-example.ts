import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module svy.levelling (v0.1.0). Every value below
 * reproduces what the live engine returns for the golden two-set-up level book in
 * services/compute/tests/test_levelling.py. It is shown only when the compute
 * engine is unreachable, so the worked calculation always has something honest to
 * display.
 *
 * The module reduces a full level-book run to reduced levels (RLs) by BOTH
 * standard methods and runs every arithmetic check, for any valid sequence of
 * staff readings and any number of instrument set-ups / change points:
 *   • rise & fall            diff = r_{i-1} − r_i (>0 rise, <0 fall), RL_i = RL_{i-1} + diff
 *   • height of collimation  HPC = RL + BS (one per set-up), RL_i = HPC − (IS or FS)
 * with the arithmetic check ΣBS−ΣFS = last−first, the rise/fall check, and the
 * collimation identity Σ RL(reduced) = Σ HPC·nᵢ − Σ(IS+FS) that catches a
 * mis-reduced intermediate sight. A run that closes on a benchmark reports the
 * misclosure and, on request, distributes it (by chainage when distances are
 * given, else equally per set-up) so the last adjusted RL matches the benchmark.
 *
 * Golden book — datum RL(BM) = 100.000 m, two set-ups:
 *   station  BS      IS      FS      | rise/fall  |  RL
 *   BM       2.000                   |            | 100.000  (datum)
 *   A                1.500           | rise 0.500 | 100.500
 *   B                1.000           | rise 0.500 | 101.000
 *   CP1      1.800           0.800   | rise 0.200 | 101.200  (change point)
 *   C                1.200           | rise 0.600 | 101.800
 *   D                        2.500   | fall 1.300 | 100.500
 *   ΣBS = 3.800  ΣFS = 3.300 → +0.500 ; ΣRise = 1.800  ΣFall = 1.300 → +0.500
 *   last − first = 100.500 − 100.000 = +0.500  (all three agree)
 *   HPC₁ = 102.000, HPC₂ = 103.000 ; Σ RL(reduced) = 505.000 = 512.000 − 7.000
 *   closing RL(D) = 100.480 → misclosure = +0.020 m (+20 mm), within 25 mm;
 *   distance-weighted adjustment closes D onto 100.480 exactly.
 */

const CITE = "Schofield & Breach — Engineering Surveying (rise-and-fall / height-of-collimation reduction)";

export const LEVELLING_EXAMPLE: WorkedExample = {
  title: "Reducing a two-set-up level run by rise-and-fall and height of collimation",
  summary:
    "Reduces a full level book to reduced levels by both standard methods and cross-checks every step. From a datum RL of 100.000 m at BM, a run with two intermediate sights, a change point (CP1) and a closing foresight at D gives RLs of 100.500 / 101.000 / 101.200 / 101.800 / 100.500 m. The arithmetic check ΣBS−ΣFS = +0.500 m equals last−first; the rise/fall check (ΣRise 1.800 − ΣFall 1.300) and the collimation identity (Σ RL reduced = 505.000 = 512.000 − 7.000) both agree, and the two methods return identical levels. Closing on a benchmark of 100.480 m the misclosure is +0.020 m (+20 mm, within the 25 mm allowance); distributed by chainage it brings the last adjusted level exactly onto 100.480 m.",
  status: "ok",
  inputs: [
    { label: "Reduction method", value: "Both (rise-and-fall + collimation)" },
    { label: "Datum RL (BM)", value: "100.000 m" },
    { label: "Readings", value: "BM 2.000 (BS) · A 1.500 (IS) · B 1.000 (IS) · CP1 1.800/0.800 (BS/FS) · C 1.200 (IS) · D 2.500 (FS)" },
    { label: "Chainages", value: "0 / 30 / 60 / 100 / 140 / 180 m" },
    { label: "Closing benchmark RL (D)", value: "100.480 m" },
    { label: "Permissible misclosure", value: "25 mm" },
    { label: "Adjust", value: "Yes (distribute the misclosure)" },
  ],
  parameters: [
    { symbol: "\\text{method}", name: "Reduction method", value: "both", unit: "", role: "given" },
    { symbol: "RL_0", name: "Datum reduced level", value: "100", unit: "m", role: "given" },
    { symbol: "n", name: "Number of stations", value: "6", unit: "", role: "given" },
    { symbol: "S", name: "Instrument set-ups", value: "2", unit: "", role: "derived" },
    { symbol: "\\sum BS", name: "Sum of backsights", value: "3.800", unit: "m", role: "derived" },
    { symbol: "\\sum FS", name: "Sum of foresights", value: "3.300", unit: "m", role: "derived" },
    { symbol: "RL_{\\text{known}}", name: "Known closing RL", value: "100.48", unit: "m", role: "given" },
  ],
  results: [
    { key: "last_rl", symbol: "RL_n", label: "Last reduced level", value: 100.5, unit: "m", classification: "result" },
    { key: "misclosure", symbol: "e", label: "Misclosure (computed − known)", value: 0.02, unit: "m", classification: "result" },
    { key: "misclosure_mm", symbol: "e", label: "Misclosure", value: 20.0, unit: "mm", classification: "result" },
    { key: "adjusted_last_rl", symbol: "RL_n'", label: "Adjusted last reduced level", value: 100.48, unit: "m", classification: "result" },
    { key: "total_rise", symbol: "Σrise", label: "Total rise", value: 1.8, unit: "m", classification: "intermediate" },
    { key: "total_fall", symbol: "Σfall", label: "Total fall", value: 1.3, unit: "m", classification: "intermediate" },
    { key: "sum_bs", symbol: "ΣBS", label: "Sum of backsights", value: 3.8, unit: "m", classification: "intermediate" },
    { key: "sum_fs", symbol: "ΣFS", label: "Sum of foresights", value: 3.3, unit: "m", classification: "intermediate" },
    { key: "n_setups", symbol: "S", label: "Instrument set-ups", value: 2, unit: "", classification: "intermediate" },
    { key: "within_permissible", symbol: "≤tol", label: "Within permissible misclosure", value: 1, unit: "", classification: "result" },
  ],
  assumptions: [
    "Differential (spirit) levelling: the line of sight is horizontal, so a staff reading is the vertical drop from the line of collimation to the point.",
    "The first station's reduced level (datum) is known — the first backsight is taken on it.",
    "Each instrument set-up runs BS → (IS…) → FS; a change point carries an FS that closes a set-up and a BS that opens the next.",
    "Rise-and-fall and height-of-collimation reduction give identical reduced levels — they differ only in the arithmetic check.",
    "All readings, reduced levels and chainages share one length unit.",
  ],
  steps: [
    {
      label: "A — reduced level (rise & fall)",
      expression: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      substituted: "BS 2 − IS 1.5 = +0.500 (rise 0.500); RL = 100.000 + 0.500 = 100.500 m",
      value: 100.5,
      unit: "m",
      formulaId: "lvl_rf",
      citation: CITE,
    },
    {
      label: "B — reduced level (rise & fall)",
      expression: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      substituted: "IS 1.5 − IS 1 = +0.500 (rise 0.500); RL = 100.500 + 0.500 = 101.000 m",
      value: 101.0,
      unit: "m",
      formulaId: "lvl_rf",
      citation: CITE,
    },
    {
      label: "CP1 — reduced level (rise & fall)",
      expression: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      substituted: "IS 1 − FS 0.8 = +0.200 (rise 0.200); RL = 101.000 + 0.200 = 101.200 m",
      value: 101.2,
      unit: "m",
      formulaId: "lvl_rf",
      citation: CITE,
    },
    {
      label: "C — reduced level (rise & fall)",
      expression: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      substituted: "BS 1.8 − IS 1.2 = +0.600 (rise 0.600); RL = 101.200 + 0.600 = 101.800 m",
      value: 101.8,
      unit: "m",
      formulaId: "lvl_rf",
      citation: CITE,
    },
    {
      label: "D — reduced level (rise & fall)",
      expression: "RL_i = RL_{i-1} + \\text{rise} - \\text{fall}",
      substituted: "IS 1.2 − FS 2.5 = -1.300 (fall 1.300); RL = 101.800 − 1.300 = 100.500 m",
      value: 100.5,
      unit: "m",
      formulaId: "lvl_rf",
      citation: CITE,
    },
    {
      label: "BM — plane of collimation (set-up 1)",
      expression: "HPC = RL + BS",
      substituted: "HPC = 100.000 + 2 = 102.000 m",
      value: 102.0,
      unit: "m",
      formulaId: "lvl_hpc",
      citation: CITE,
    },
    {
      label: "A — reduced level (collimation)",
      expression: "RL_i = HPC - (\\text{IS or FS})",
      substituted: "RL = 102.000 − IS 1.5 = 100.500 m",
      value: 100.5,
      unit: "m",
      formulaId: "lvl_col",
      citation: CITE,
    },
    {
      label: "B — reduced level (collimation)",
      expression: "RL_i = HPC - (\\text{IS or FS})",
      substituted: "RL = 102.000 − IS 1 = 101.000 m",
      value: 101.0,
      unit: "m",
      formulaId: "lvl_col",
      citation: CITE,
    },
    {
      label: "CP1 — reduced level (collimation)",
      expression: "RL_i = HPC - (\\text{IS or FS})",
      substituted: "RL = 102.000 − FS 0.8 = 101.200 m; new HPC = 101.200 + 1.8 = 103.000 (set-up 2)",
      value: 101.2,
      unit: "m",
      formulaId: "lvl_col",
      citation: CITE,
    },
    {
      label: "C — reduced level (collimation)",
      expression: "RL_i = HPC - (\\text{IS or FS})",
      substituted: "RL = 103.000 − IS 1.2 = 101.800 m",
      value: 101.8,
      unit: "m",
      formulaId: "lvl_col",
      citation: CITE,
    },
    {
      label: "D — reduced level (collimation)",
      expression: "RL_i = HPC - (\\text{IS or FS})",
      substituted: "RL = 103.000 − FS 2.5 = 100.500 m",
      value: 100.5,
      unit: "m",
      formulaId: "lvl_col",
      citation: CITE,
    },
    {
      label: "Arithmetic check — ΣBS − ΣFS = last RL − first RL",
      expression: "\\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}",
      substituted: "ΣBS − ΣFS = 3.800 − 3.300 = +0.500 m;  last − first = 100.500 − 100.000 = +0.500 m",
      value: 0.5,
      unit: "m",
      formulaId: "lvl_arith_check",
      citation: CITE,
    },
    {
      label: "Rise/fall check — ΣRise − ΣFall = last RL − first RL",
      expression: "\\sum \\text{Rise} - \\sum \\text{Fall} = RL_{\\text{last}} - RL_{\\text{first}}",
      substituted: "ΣRise − ΣFall = 1.800 − 1.300 = +0.500 m;  last − first = +0.500 m",
      value: 0.5,
      unit: "m",
      formulaId: "lvl_rf_check",
      citation: CITE,
    },
    {
      label: "Collimation check — Σ RL(reduced) = Σ HPC·nᵢ − Σ(IS + FS)",
      expression: "\\sum RL_{\\text{reduced}} = \\sum HPC\\cdot n_i - \\sum (IS + FS)",
      substituted: "Σ RL(reduced) = 505.000 m;  Σ HPC·nᵢ − Σ(IS+FS) = 512.000 − 7.000 = 505.000 m",
      value: 505.0,
      unit: "m",
      formulaId: "lvl_col_check",
      citation: CITE,
    },
    {
      label: "Misclosure — computed minus known closing level",
      expression: "e = RL_{\\text{computed}} - RL_{\\text{known}}",
      substituted: "e = 100.500 − 100.480 = +0.020 m (+20.0 mm)",
      value: 0.02,
      unit: "m",
      formulaId: "lvl_misclosure",
      citation: CITE,
    },
    {
      label: "Permissible-misclosure check",
      expression: "|e| \\le e_{\\text{allow}}",
      substituted: "|e| = 20.0 mm vs allowable 25 mm → within tolerance",
      value: 1,
      unit: "",
      formulaId: "lvl_permissible",
      citation: CITE,
    },
    {
      label: "Adjustment — distribute -20.0 mm (proportional to chainage)",
      expression: "RL_i' = RL_i - e\\cdot w_i,\\quad \\sum w_i \\text{ to the close} = 1",
      substituted: "correction totals -0.020 m across the run; adjusted last RL = 100.480 m = known 100.480 m",
      value: 100.48,
      unit: "m",
      formulaId: "lvl_adjustment",
      citation: CITE,
    },
  ],
  plot: {
    kind: "level_profile",
    unit: "m",
    xLabel: "Chainage",
    xUnit: "m",
    points: [
      { x: 0, label: "BM", rl: 100.0, adjustedRl: 100.0, kind: "datum" },
      { x: 30, label: "A", rl: 100.5, adjustedRl: 100.4967, kind: "IS" },
      { x: 60, label: "B", rl: 101.0, adjustedRl: 100.9933, kind: "IS" },
      { x: 100, label: "CP1", rl: 101.2, adjustedRl: 101.1889, kind: "CP" },
      { x: 140, label: "C", rl: 101.8, adjustedRl: 101.7844, kind: "IS" },
      { x: 180, label: "D", rl: 100.5, adjustedRl: 100.48, kind: "FS" },
    ],
    datumRl: 100.0,
    closingRl: 100.48,
    adjusted: true,
  },
  checks: [
    { name: "arithmetic_check", passed: true, detail: "ΣBS − ΣFS must equal (last RL − first RL)" },
    { name: "rise_fall_check", passed: true, detail: "ΣRise − ΣFall must equal (last RL − first RL)" },
    { name: "collimation_check", passed: true, detail: "Σ RL(reduced points) must equal Σ(HPC·nᵢ) − Σ(IS + FS)" },
    { name: "methods_agree", passed: true, detail: "rise-and-fall and collimation reductions must give identical reduced levels" },
    { name: "adjustment_closes", passed: true, detail: "adjusted last reduced level must equal the known closing level" },
  ],
  provenance: {
    moduleKey: "svy.levelling",
    moduleVersion: "0.1.0",
    formulaId: "lvl_rf",
    formulaLatex:
      "RL_i = RL_{i-1} + \\text{rise} - \\text{fall};\\quad HPC = RL + BS,\\ RL_i = HPC - (\\text{IS or FS});\\quad \\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}",
    standard: CITE,
  },
};
