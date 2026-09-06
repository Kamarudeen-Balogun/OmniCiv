import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module struct.rc_column (v0.1.0). Every value below is
 * copied from the engine's golden test
 * (services/compute/tests/test_rc_column.py) so this fallback shows exactly what
 * the live engine returns for the same column.
 *
 * The module is general from the start across three axes, all shown by the live
 * wizard:
 *   • code    — EC2 (BS EN 1992-1-1, λ/η stress block) · ACI 318 (Whitney block, φ)
 *   • section — rectangular (b × h, steel by face) · circular (D, n bars on a ring)
 *   • solve_for — moment (capacity M_Rd at a given axial load N_Ed) · check
 *                 (utilisation of a demand pair N_Ed, M_Ed)
 *
 * Flagship example — EC2 rectangular section sitting exactly on the balanced
 * point, so the capacity M_Rd equals the balanced moment M_bal and c = c_bal:
 *   b = 300, h = 500, cover = 50, As1 = As2 = 1470 mm² (symmetric), f_ck = 30,
 *   f_yk = 500 ⇒ f_cd = 17.0 MPa, f_yd = 434.783 MPa, ε_cu = 0.0035.
 *   Squash N₀ = 17·(150000−2940) + 434.783·2940 = 3778.3 kN
 *   Pure tension N_t = −434.783·2940 = −1278.3 kN
 *   Balanced c_bal = 0.0035/(0.0035+0.00217)·450 = 277.59 mm → M_bal = 408.0 kN·m,
 *     N_bal = 1107.6 kN. With N_Ed = 1107.57 kN the point IS the balanced point.
 */

/**
 * The N–M interaction envelope the engine sampled (50 points, pure tension →
 * squash), shared with the plot. Copied verbatim from the engine golden.
 */
const RC_INTERACTION_CURVE: { M: number; N: number }[] = [
  { M: 0.51, N: -1276.22 }, { M: 75.07, N: -928.72 }, { M: 244.67, N: -86.33 },
  { M: 319.03, N: 299.45 }, { M: 361.04, N: 543.16 }, { M: 378.7, N: 684.68 },
  { M: 392.42, N: 826.21 }, { M: 402.22, N: 967.74 }, { M: 407.59, N: 1111.76 },
  { M: 372.57, N: 1438.06 }, { M: 341.01, N: 1727.46 }, { M: 310.9, N: 1990.01 },
  { M: 280.88, N: 2232.41 }, { M: 250.04, N: 2459.31 }, { M: 217.71, N: 2674.03 },
  { M: 183.4, N: 2879.0 }, { M: 146.74, N: 3076.04 }, { M: 112.47, N: 3241.57 },
  { M: 70.35, N: 3426.65 }, { M: 62.44, N: 3466.1 }, { M: 55.42, N: 3501.18 },
  { M: 49.07, N: 3532.92 }, { M: 43.3, N: 3561.77 }, { M: 38.03, N: 3588.12 },
  { M: 33.2, N: 3612.27 }, { M: 28.76, N: 3634.5 }, { M: 24.65, N: 3655.01 },
  { M: 20.86, N: 3674.0 }, { M: 17.33, N: 3691.64 }, { M: 14.04, N: 3708.07 },
  { M: 10.98, N: 3723.4 }, { M: 8.11, N: 3737.74 }, { M: 5.42, N: 3751.18 },
  { M: 2.89, N: 3763.81 }, { M: 0.52, N: 3775.7 }, { M: 0.0, N: 3778.28 },
  { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 },
  { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 },
  { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 },
  { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 },
  { M: 0.0, N: 3778.28 }, { M: 0.0, N: 3778.28 },
];

export const RC_COLUMN_EXAMPLE: WorkedExample = {
  title: "RC column N–M interaction (moment capacity at N_Ed)",
  summary:
    "Builds the axial–moment (N–M) interaction diagram of a short rectangular RC column from first principles — every point is a different neutral-axis depth found by strain compatibility, with the concrete crushing at ε_cu. It reports the anchor points (squash load N₀, the balanced point, pure bending M₀ and pure tension N_t), then returns the moment capacity M_Rd at the factored axial load N_Ed and where that point sits relative to the balanced point. Here N_Ed sits exactly on the balanced point, so M_Rd equals the balanced moment.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1)" },
    { label: "Section / solve for", value: "rectangular · moment capacity at N_Ed" },
    { label: "Section b × h", value: "300 × 500 mm" },
    { label: "Steel per face A_s", value: "1470 mm² (tension) / 1470 mm² (compression, symmetric)" },
    { label: "Cover to bar centre", value: "50 mm" },
    { label: "Axial demand N_Ed", value: "1107.57 kN" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Steel yield f_yk", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1992-1-1", unit: "", role: "given" },
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "h", name: "Section depth", value: "500", unit: "mm", role: "given" },
    { symbol: "A_{st}", name: "Total longitudinal steel", value: "2940", unit: "mm²", role: "given" },
    { symbol: "f_{ck}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yk}", name: "Steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "N_{Ed}", name: "Axial demand", value: "1107.57", unit: "kN", role: "given" },
    { symbol: "f_{cd}", name: "Design concrete stress", value: "17.000", unit: "MPa", role: "derived" },
    { symbol: "N_0", name: "Squash load", value: "3778.3", unit: "kN", role: "derived" },
    { symbol: "N_{bal}", name: "Balanced axial load", value: "1107.6", unit: "kN", role: "derived" },
    { symbol: "M_{bal}", name: "Balanced moment", value: "408.0", unit: "kN·m", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", value: "408.04", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 408.04, unit: "kN·m", classification: "result" },
    { key: "N_Ed", symbol: "N_{Ed}", label: "Factored axial load", value: 1107.57, unit: "kN", classification: "result" },
    { key: "c", symbol: "c", label: "Neutral-axis depth", value: 277.59, unit: "mm", classification: "intermediate" },
    { key: "e", symbol: "e = M/N", label: "Load eccentricity (M/N)", value: 368.4, unit: "mm", classification: "intermediate" },
    { key: "N_0", symbol: "N_0", label: "Squash load (pure axial)", value: 3778.3, unit: "kN", classification: "intermediate" },
    { key: "N_bal", symbol: "N_{bal}", label: "Balanced-point axial load", value: 1107.6, unit: "kN", classification: "intermediate" },
    { key: "M_bal", symbol: "M_{bal}", label: "Balanced-point moment", value: 408.0, unit: "kN·m", classification: "intermediate" },
    { key: "M_0", symbol: "M_0", label: "Pure-bending moment capacity", value: 261.7, unit: "kN·m", classification: "intermediate" },
    { key: "N_t", symbol: "N_t", label: "Pure tension capacity", value: -1278.3, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular short RC column, symmetric reinforcement",
    "EC2 rectangular concrete stress block; plane sections remain plane",
    "steel elastic–perfectly-plastic to ±f_yd; concrete tensile strength neglected",
    "interaction diagram built by strain compatibility over the neutral-axis depth",
  ],
  steps: [
    {
      label: "Design strengths and stress-block factors (EC2)",
      expression: "f_{cd}=\\dfrac{\\alpha_{cc}f_{ck}}{\\gamma_c},\\ f_{yd}=\\dfrac{f_{yk}}{\\gamma_s},\\ (\\lambda,\\eta,\\varepsilon_{cu})",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa;  f_yd = 500/1.15 = 434.783 MPa;  λ = 0.800, η = 1.000, ε_cu = 0.0035",
      value: 17.0,
      unit: "MPa",
      formulaId: "rc_col_fcd",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Section properties and reinforcement layers",
      expression: "A_g,\\ A_{st},\\ \\text{layers }(A_{si}, d_i),\\ y_c",
      substituted: "rectangular: b×h = 300×500;  A_g = 150000 mm²;  A_st = 2940 mm²;  y_c = 250.0 mm;  [A=1470 mm² @ d=50.0 mm; A=1470 mm² @ d=450.0 mm]",
      value: 2940.0,
      unit: "mm²",
      formulaId: "rc_col_section",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Squash load and pure-tension anchors",
      expression: "N_0 = \\sigma(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 17.000(150000−2940) + 434.783·2940 = 3778.3 kN;  N_t = −434.783·2940 = -1278.3 kN;  max design axial ≈ 3778.3 kN",
      value: 3778.3,
      unit: "kN",
      formulaId: "rc_col_squash",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Balanced point (extreme steel yields as concrete crushes)",
      expression: "c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu}+\\varepsilon_{y}}\\,d",
      substituted: "c_bal = 0.0035/(0.0035+0.00217)·450.0 = 277.59 mm → (M_bal, N_bal) = (408.0 kN·m, 1107.6 kN)",
      value: 277.59,
      unit: "mm",
      formulaId: "rc_col_balanced",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Pure-bending capacity (N = 0)",
      expression: "\\text{find } c:\\; N_{d}(c) = 0 \\Rightarrow M_0",
      substituted: "c = 76.16 mm → M₀ = 261.7 kN·m",
      value: 261.7,
      unit: "kN·m",
      formulaId: "rc_col_pure_bending",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Moment capacity at the axial demand",
      expression: "\\text{find } c:\\; N_d(c) = N_{Ed} \\Rightarrow M_{Rd} = M_d(c)",
      substituted: "c = 277.59 mm → M_Rd = 408.0 kN·m at N_Ed = 1107.57 kN;  at the balanced point",
      value: 408.04,
      unit: "kN·m",
      formulaId: "rc_col_capacity",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
  ],
  plot: {
    kind: "rc_interaction",
    code: "EC2",
    shape: "rectangular",
    mode: "moment",
    b: 300.0,
    h: 500.0,
    D: null,
    curve: RC_INTERACTION_CURVE,
    anchors: {
      squash: { M: 0.0, N: 3778.28 },
      squashNominal: { M: 0.0, N: 3778.28 },
      balanced: { M: 408.04, N: 1107.56 },
      pureBending: { M: 261.72, N: 0.0 },
      pureTension: { M: 0.0, N: -1278.26 },
    },
    marker: { M: 408.04, N: 1107.57, label: "capacity at N_Ed" },
    momentUnit: "kN·m",
    axialUnit: "kN",
  },
  checks: [
    { name: "axial_within_capacity", passed: true, detail: "N_Ed lies within the pure-tension … axial-cap window" },
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 408.0390065440739)" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.1.0",
    formulaId: "rc_col_capacity",
    formulaLatex: "M_{Rd} = M(c)\\big|_{N(c) = N_{Ed}}",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};
