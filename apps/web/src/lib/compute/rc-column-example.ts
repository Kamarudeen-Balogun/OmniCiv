import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module struct.rc_column (v0.3.0). Every value below is
 * copied from the engine's golden test
 * (services/compute/tests/test_rc_column.py) so this fallback shows exactly what
 * the live engine returns for the same column.
 *
 * The module is general from the start across three axes, all shown by the live
 * wizard:
 *   • code    — EC2 (BS EN 1992-1-1, λ/η stress block) · ACI 318 (Whitney block, φ)
 *   • section — rectangular (b × h, steel by face) · circular (D, n bars on a ring)
 *   • solve_for — moment (capacity M_Rd at a given axial load N_Ed) · check
 *                 (utilisation of a demand pair N_Ed, M_Ed) · biaxial (BS 8110-1
 *                 §3.8.4.5 equivalent-moment check of N_Ed, M_Edx, M_Edy —
 *                 rectangular sections only)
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
      expression: "N_0 = f_{cd}(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 17.000(150000−2940) + 434.783·2940 = 3778.3 kN;  N_t = −434.783·2940 = -1278.3 kN;  max design axial ≈ 3778.3 kN [N₀ (with EC2 minimum-eccentricity to be verified separately)]",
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
      substituted: "c = 277.59 mm → M_Rd = 408.04 kN·m at N_Ed = 1107.57 kN;  at the balanced point;  short-column strength only — slenderness / second-order effects not included",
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
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 408.04)" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.3.0",
    formulaId: "rc_col_capacity",
    formulaLatex: "M_{Rd} = M(c)\\big|_{N(c) = N_{Ed}}",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};

/**
 * The N–M interaction envelope the engine sampled for the BS 8110 example
 * (50 points, pure tension → squash), shared with the plot. Copied verbatim
 * from the engine golden.
 */
const RC_INTERACTION_CURVE_BS8110: { M: number; N: number }[] = [
  { M: 0.45, N: -1286.19 }, { M: 71.06, N: -954.42 }, { M: 238.09, N: -121.06 },
  { M: 308.57, N: 249.04 }, { M: 347.86, N: 482.65 }, { M: 361.56, N: 607.79 },
  { M: 371.36, N: 732.92 }, { M: 377.27, N: 858.06 }, { M: 378.78, N: 985.71 },
  { M: 339.84, N: 1296.16 }, { M: 304.4, N: 1569.59 }, { M: 270.45, N: 1816.1 },
  { M: 236.65, N: 2042.41 }, { M: 202.06, N: 2253.16 }, { M: 166.02, N: 2451.7 },
  { M: 131.99, N: 2620.77 }, { M: 91.7, N: 2801.58 }, { M: 80.37, N: 2856.74 },
  { M: 71.64, N: 2900.42 }, { M: 63.82, N: 2939.51 }, { M: 56.78, N: 2974.69 },
  { M: 50.42, N: 3006.52 }, { M: 44.63, N: 3035.46 }, { M: 39.34, N: 3061.88 },
  { M: 34.5, N: 3086.11 }, { M: 30.04, N: 3108.39 }, { M: 25.93, N: 3128.97 },
  { M: 22.12, N: 3148.02 }, { M: 18.58, N: 3165.71 }, { M: 15.29, N: 3182.18 },
  { M: 12.21, N: 3197.55 }, { M: 9.33, N: 3211.93 }, { M: 6.64, N: 3225.42 },
  { M: 4.1, N: 3238.08 }, { M: 1.72, N: 3250.01 }, { M: 0.0, N: 3258.6 },
  { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 },
  { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 },
  { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 },
  { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 },
  { M: 0.0, N: 3258.6 }, { M: 0.0, N: 3258.6 },
];

/**
 * Verifiable example: the same 300 × 500 column analysed to BS 8110-1:1997
 * §3.8.4 (module struct.rc_column, code = "BS8110"). The simplified stress
 * block (0.67f_cu/γ_m over 0.9x) drives the same strain-compatibility kernel
 * as the EC2 example; the minimum steel is the Table 3.25 0.4% of the gross
 * area, and §3.8.4.3 eq 38 (the lower axial limit for columns without
 * significant moments) is reported alongside the squash load. With
 * N_Ed = 981.69 kN the point sits exactly on the balanced point, so
 * M_Rd = M_bal = 379.28 kN·m. Every value is copied from the engine's golden
 * output.
 */
export const RC_COLUMN_BS8110_EXAMPLE: WorkedExample = {
  title: "RC column N–M interaction (BS 8110-1) — moment capacity at N_Ed",
  summary:
    "Builds the axial–moment (N–M) interaction diagram of a short rectangular RC column to BS 8110-1 §3.8.4 — every point is a different neutral-axis depth found by strain compatibility, with the concrete crushing at ε_cu = 0.0035. It reports the anchor points (squash load N₀, the balanced point, pure bending M₀ and pure tension N_t), then returns the moment capacity M_Rd at the factored axial load N_Ed. Here N_Ed sits exactly on the balanced point, so M_Rd equals the balanced moment.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Section / solve for", value: "rectangular · moment capacity at N_Ed" },
    { label: "Section b × h", value: "300 × 500 mm" },
    { label: "Steel per face A_s", value: "1470 mm² (tension) / 1470 mm² (compression, symmetric)" },
    { label: "Cover to bar centre", value: "50 mm" },
    { label: "Axial demand N_Ed", value: "981.69 kN" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel yield f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "h", name: "Section depth", value: "500", unit: "mm", role: "given" },
    { symbol: "A_{st}", name: "Total longitudinal steel", value: "2940", unit: "mm²", role: "given" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "N_{Ed}", name: "Axial demand", value: "981.69", unit: "kN", role: "given" },
    { symbol: "0.67 f_{cu}/\\gamma_m", name: "Design concrete stress", value: "13.400", unit: "MPa", role: "derived" },
    { symbol: "N_0", name: "Squash load", value: "3258.6", unit: "kN", role: "derived" },
    { symbol: "N_{bal}", name: "Balanced axial load", value: "981.7", unit: "kN", role: "derived" },
    { symbol: "M_{bal}", name: "Balanced moment", value: "379.3", unit: "kN·m", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", value: "379.28", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 379.28, unit: "kN·m", classification: "result" },
    { key: "N_Ed", symbol: "N_{Ed}", label: "Factored axial load", value: 981.69, unit: "kN", classification: "result" },
    { key: "c", symbol: "c", label: "Neutral-axis depth", value: 276.78, unit: "mm", classification: "intermediate" },
    { key: "e", symbol: "e = M/N", label: "Load eccentricity (M/N)", value: 386.4, unit: "mm", classification: "intermediate" },
    { key: "N_0", symbol: "N_0", label: "Squash load (pure axial)", value: 3258.6, unit: "kN", classification: "intermediate" },
    { key: "N_bal", symbol: "N_{bal}", label: "Balanced-point axial load", value: 981.7, unit: "kN", classification: "intermediate" },
    { key: "M_bal", symbol: "M_{bal}", label: "Balanced-point moment", value: 379.3, unit: "kN·m", classification: "intermediate" },
    { key: "M_0", symbol: "M_0", label: "Pure-bending moment capacity", value: 261.7, unit: "kN·m", classification: "intermediate" },
    { key: "N_t", symbol: "N_t", label: "Pure tension capacity", value: -1288.0, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular short RC column, symmetric reinforcement",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "steel elastic–perfectly-plastic to ±f_yd; concrete tensile strength neglected",
    "interaction diagram built by strain compatibility over the neutral-axis depth",
  ],
  steps: [
    {
      label: "Design strengths and simplified stress block (BS 8110-1 §3.8.4.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\varepsilon_{cu}=0.0035",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa over 0.9x;  f_yd = 460/1.05 = 438.095 MPa;  ε_cu = 0.0035",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_col_stress",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Section properties and reinforcement layers",
      expression: "A_g,\\ A_{st},\\ \\text{layers }(A_{si}, d_i),\\ y_c",
      substituted: "rectangular: b×h = 300×500;  A_g = 150000 mm²;  A_st = 2940 mm²;  y_c = 250.0 mm;  [A=1470 mm² @ d=50.0 mm; A=1470 mm² @ d=450.0 mm]",
      value: 2940.0,
      unit: "mm²",
      formulaId: "rc_col_section",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Minimum compression steel (BS 8110-1 Table 3.25)",
      expression: "A_{st} \\ge 0.4\\%\\,A_g",
      substituted: "A_st,min = 0.4%·150000 = 600.0 mm² → A_st = 2940 mm² ≥ A_st,min",
      value: 2940.0,
      unit: "mm²",
      formulaId: "bs8110_col_min_steel",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Squash load and pure-tension anchors",
      expression: "N_0 = \\sigma(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 13.400(150000−2940) + 438.095·2940 = 3258.6 kN;  N_t = −438.095·2940 = -1288.0 kN;  max design axial ≈ 3258.6 kN [N₀ (BS 8110-1 §3.8.4.3 eq 38 gives a lower axial limit for columns without significant moments — apply separately)];  eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y = 2881.9 kN",
      value: 3258.6,
      unit: "kN",
      formulaId: "rc_col_squash",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Balanced point (extreme steel yields as concrete crushes)",
      expression: "c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu}+\\varepsilon_{y}}\\,d",
      substituted: "c_bal = 0.0035/(0.0035+0.00219)·450.0 = 276.78 mm → (M_bal, N_bal) = (379.3 kN·m, 981.7 kN)",
      value: 276.78,
      unit: "mm",
      formulaId: "rc_col_balanced",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Pure-bending capacity (N = 0)",
      expression: "\\text{find } c:\\; N_{d}(c) = 0 \\Rightarrow M_0",
      substituted: "c = 79.01 mm → M₀ = 261.7 kN·m",
      value: 261.7,
      unit: "kN·m",
      formulaId: "rc_col_pure_bending",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Moment capacity at the axial demand",
      expression: "\\text{find } c:\\; N_d(c) = N_{Ed} \\Rightarrow M_{Rd} = M_d(c)",
      substituted: "c = 276.78 mm → M_Rd = 379.28 kN·m at N_Ed = 981.69 kN;  at the balanced point;  short-column strength only — slenderness / second-order effects not included",
      value: 379.28,
      unit: "kN·m",
      formulaId: "rc_col_capacity",
      citation: "BS 8110-1:1997, §3.8.4",
    },
  ],
  plot: {
    kind: "rc_interaction",
    code: "BS8110",
    shape: "rectangular",
    mode: "moment",
    b: 300.0,
    h: 500.0,
    D: null,
    curve: RC_INTERACTION_CURVE_BS8110,
    anchors: {
      squash: { M: 0.0, N: 3258.6 },
      squashNominal: { M: 0.0, N: 3258.6 },
      balanced: { M: 379.28, N: 981.69 },
      pureBending: { M: 261.73, N: 0.0 },
      pureTension: { M: 0.0, N: -1288.0 },
    },
    marker: { M: 379.28, N: 981.69, label: "capacity at N_Ed" },
    momentUnit: "kN·m",
    axialUnit: "kN",
  },
  checks: [
    { name: "minimum_reinforcement", passed: true, detail: "A_st must be ≥ 0.4%·A_g = 600.0 mm² (BS 8110-1 Table 3.25)" },
    { name: "axial_within_capacity", passed: true, detail: "N_Ed lies within the pure-tension … axial-cap window" },
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 379.28)" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.3.0",
    formulaId: "rc_col_capacity",
    formulaLatex: "M_{Rd} = M(c)\\big|_{N(c) = N_{Ed}}",
    standard: "BS 8110-1:1997, §3.8.4",
  },
};

/**
 * Verifiable example: the same 300 × 500 mm EC2 column as RC_COLUMN_EXAMPLE,
 * now CHECKED under a demand pair (N_Ed = 1107.57 kN, M_Ed = 300 kN·m)
 * instead of solved for its moment capacity. The envelope, anchors and
 * capacity steps are identical to the moment example — the check adds the
 * utilisation result (first) and the utilisation step (last): M_Rd = 408.04
 * kN·m at the balanced point, so util = 300/408.04 = 0.735, inside the
 * envelope. Every value is copied from the engine's check-mode output for
 * these inputs (probe-verified against the local engine).
 */
export const RC_COLUMN_CHECK_EXAMPLE: WorkedExample = {
  title: "RC column N–M interaction — checking a section under a given moment",
  summary:
    "Builds the axial–moment (N–M) interaction diagram of a short rectangular RC column from first principles — every point is a different neutral-axis depth found by strain compatibility, with the concrete crushing at ε_cu. It reports the anchor points (squash load N₀, the balanced point, pure bending M₀ and pure tension N_t), then finds the moment capacity M_Rd at the factored axial load N_Ed and checks the demand pair (N_Ed, M_Ed) against the envelope: utilisation util = M_Ed/M_Rd. Here the same 300 × 500 mm column as the moment-capacity example is checked — N_Ed sits exactly on the balanced point, so M_Rd equals the balanced moment, and a 300 kN·m demand sits inside the envelope at util 0.735.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1)" },
    { label: "Section / solve for", value: "rectangular · utilisation check" },
    { label: "Section b × h", value: "300 × 500 mm" },
    { label: "Steel per face A_s", value: "1470 mm² (tension) / 1470 mm² (compression, symmetric)" },
    { label: "Cover to bar centre", value: "50 mm" },
    { label: "Axial demand N_Ed", value: "1107.57 kN" },
    { label: "Moment demand M_Ed", value: "300 kN·m" },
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
    { symbol: "M_{Ed}", name: "Moment demand", value: "300", unit: "kN·m", role: "given" },
    { symbol: "f_{cd}", name: "Design concrete stress", value: "17.000", unit: "MPa", role: "derived" },
    { symbol: "N_0", name: "Squash load", value: "3778.3", unit: "kN", role: "derived" },
    { symbol: "N_{bal}", name: "Balanced axial load", value: "1107.6", unit: "kN", role: "derived" },
    { symbol: "M_{bal}", name: "Balanced moment", value: "408.0", unit: "kN·m", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", value: "408.04", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "utilization", symbol: "M_{Ed}/M_{Rd}", label: "Utilisation ratio (demand ÷ capacity)", value: 0.735, unit: "", classification: "result" },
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
      expression: "N_0 = f_{cd}(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 17.000(150000−2940) + 434.783·2940 = 3778.3 kN;  N_t = −434.783·2940 = -1278.3 kN;  max design axial ≈ 3778.3 kN [N₀ (with EC2 minimum-eccentricity to be verified separately)]",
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
      substituted: "c = 277.59 mm → M_Rd = 408.04 kN·m at N_Ed = 1107.57 kN;  at the balanced point;  short-column strength only — slenderness / second-order effects not included",
      value: 408.04,
      unit: "kN·m",
      formulaId: "rc_col_capacity",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Utilisation against the interaction envelope",
      expression: "\\text{util} = \\dfrac{M_{Ed}}{M_{Rd}} \\le 1",
      substituted: "util = 300/408.04 = 0.735 → INSIDE the envelope (OK)  (demand N_Ed = 1107.57 kN, M_Ed = 300 kN·m)",
      value: 0.735,
      unit: "",
      formulaId: "rc_col_utilization",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
  ],
  plot: {
    kind: "rc_interaction",
    code: "EC2",
    shape: "rectangular",
    mode: "check",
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
    marker: { M: 408.04, N: 1107.57, label: "demand" },
    momentUnit: "kN·m",
    axialUnit: "kN",
  },
  checks: [
    { name: "axial_within_capacity", passed: true, detail: "N_Ed lies within the pure-tension … axial-cap window" },
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 408.04)" },
    { name: "demand_inside_envelope", passed: true, detail: "the factored demand (N_Ed, M_Ed) = (1107.57, 300) must lie inside the interaction envelope" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.3.0",
    formulaId: "rc_col_utilization",
    formulaLatex: "U = \\dfrac{M_{Ed}}{M_{Rd}\\;\\text{at}\\;N_{Ed}}",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};

/**
 * Verifiable example: the same 300 × 500 mm BS 8110 column as
 * RC_COLUMN_BS8110_EXAMPLE, now CHECKED under a demand pair
 * (N_Ed = 981.69 kN, M_Ed = 300 kN·m). The envelope, anchors and capacity
 * steps are identical to the BS 8110 moment example — the check adds the
 * utilisation result (first) and the utilisation step (last): M_Rd = 379.28
 * kN·m at the balanced point, so util = 300/379.28 = 0.791, inside the
 * envelope. Every value is copied from the engine's check-mode output for
 * these inputs (probe-verified against the local engine).
 */
export const RC_COLUMN_BS8110_CHECK_EXAMPLE: WorkedExample = {
  title: "RC column N–M interaction (BS 8110-1) — checking a section under a given moment",
  summary:
    "Builds the axial–moment (N–M) interaction diagram of a short rectangular RC column to BS 8110-1 §3.8.4 — every point is a different neutral-axis depth found by strain compatibility, with the concrete crushing at ε_cu = 0.0035. It reports the anchor points (squash load N₀, the balanced point, pure bending M₀ and pure tension N_t), then finds the moment capacity M_Rd at the factored axial load N_Ed and checks the demand pair (N_Ed, M_Ed) against the envelope: utilisation util = M_Ed/M_Rd. Here the same 300 × 500 mm column as the BS 8110 moment-capacity example is checked — N_Ed sits exactly on the balanced point, so M_Rd equals the balanced moment, and a 300 kN·m demand sits inside the envelope at util 0.791.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Section / solve for", value: "rectangular · utilisation check" },
    { label: "Section b × h", value: "300 × 500 mm" },
    { label: "Steel per face A_s", value: "1470 mm² (tension) / 1470 mm² (compression, symmetric)" },
    { label: "Cover to bar centre", value: "50 mm" },
    { label: "Axial demand N_Ed", value: "981.69 kN" },
    { label: "Moment demand M_Ed", value: "300 kN·m" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel yield f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "h", name: "Section depth", value: "500", unit: "mm", role: "given" },
    { symbol: "A_{st}", name: "Total longitudinal steel", value: "2940", unit: "mm²", role: "given" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "N_{Ed}", name: "Axial demand", value: "981.69", unit: "kN", role: "given" },
    { symbol: "M_{Ed}", name: "Moment demand", value: "300", unit: "kN·m", role: "given" },
    { symbol: "0.67 f_{cu}/\\gamma_m", name: "Design concrete stress", value: "13.400", unit: "MPa", role: "derived" },
    { symbol: "N_0", name: "Squash load", value: "3258.6", unit: "kN", role: "derived" },
    { symbol: "N_{bal}", name: "Balanced axial load", value: "981.7", unit: "kN", role: "derived" },
    { symbol: "M_{bal}", name: "Balanced moment", value: "379.3", unit: "kN·m", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", value: "379.28", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "utilization", symbol: "M_{Ed}/M_{Rd}", label: "Utilisation ratio (demand ÷ capacity)", value: 0.791, unit: "", classification: "result" },
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 379.28, unit: "kN·m", classification: "result" },
    { key: "N_Ed", symbol: "N_{Ed}", label: "Factored axial load", value: 981.69, unit: "kN", classification: "result" },
    { key: "c", symbol: "c", label: "Neutral-axis depth", value: 276.78, unit: "mm", classification: "intermediate" },
    { key: "e", symbol: "e = M/N", label: "Load eccentricity (M/N)", value: 386.4, unit: "mm", classification: "intermediate" },
    { key: "N_0", symbol: "N_0", label: "Squash load (pure axial)", value: 3258.6, unit: "kN", classification: "intermediate" },
    { key: "N_bal", symbol: "N_{bal}", label: "Balanced-point axial load", value: 981.7, unit: "kN", classification: "intermediate" },
    { key: "M_bal", symbol: "M_{bal}", label: "Balanced-point moment", value: 379.3, unit: "kN·m", classification: "intermediate" },
    { key: "M_0", symbol: "M_0", label: "Pure-bending moment capacity", value: 261.7, unit: "kN·m", classification: "intermediate" },
    { key: "N_t", symbol: "N_t", label: "Pure tension capacity", value: -1288.0, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular short RC column, symmetric reinforcement",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "steel elastic–perfectly-plastic to ±f_yd; concrete tensile strength neglected",
    "interaction diagram built by strain compatibility over the neutral-axis depth",
  ],
  steps: [
    {
      label: "Design strengths and simplified stress block (BS 8110-1 §3.8.4.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\varepsilon_{cu}=0.0035",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa over 0.9x;  f_yd = 460/1.05 = 438.095 MPa;  ε_cu = 0.0035",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_col_stress",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Section properties and reinforcement layers",
      expression: "A_g,\\ A_{st},\\ \\text{layers }(A_{si}, d_i),\\ y_c",
      substituted: "rectangular: b×h = 300×500;  A_g = 150000 mm²;  A_st = 2940 mm²;  y_c = 250.0 mm;  [A=1470 mm² @ d=50.0 mm; A=1470 mm² @ d=450.0 mm]",
      value: 2940.0,
      unit: "mm²",
      formulaId: "rc_col_section",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Minimum compression steel (BS 8110-1 Table 3.25)",
      expression: "A_{st} \\ge 0.4\\%\\,A_g",
      substituted: "A_st,min = 0.4%·150000 = 600.0 mm² → A_st = 2940 mm² ≥ A_st,min",
      value: 2940.0,
      unit: "mm²",
      formulaId: "bs8110_col_min_steel",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Squash load and pure-tension anchors",
      expression: "N_0 = \\sigma(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 13.400(150000−2940) + 438.095·2940 = 3258.6 kN;  N_t = −438.095·2940 = -1288.0 kN;  max design axial ≈ 3258.6 kN [N₀ (BS 8110-1 §3.8.4.3 eq 38 gives a lower axial limit for columns without significant moments — apply separately)];  eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y = 2881.9 kN",
      value: 3258.6,
      unit: "kN",
      formulaId: "rc_col_squash",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Balanced point (extreme steel yields as concrete crushes)",
      expression: "c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu}+\\varepsilon_{y}}\\,d",
      substituted: "c_bal = 0.0035/(0.0035+0.00219)·450.0 = 276.78 mm → (M_bal, N_bal) = (379.3 kN·m, 981.7 kN)",
      value: 276.78,
      unit: "mm",
      formulaId: "rc_col_balanced",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Pure-bending capacity (N = 0)",
      expression: "\\text{find } c:\\; N_{d}(c) = 0 \\Rightarrow M_0",
      substituted: "c = 79.01 mm → M₀ = 261.7 kN·m",
      value: 261.7,
      unit: "kN·m",
      formulaId: "rc_col_pure_bending",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Moment capacity at the axial demand",
      expression: "\\text{find } c:\\; N_d(c) = N_{Ed} \\Rightarrow M_{Rd} = M_d(c)",
      substituted: "c = 276.78 mm → M_Rd = 379.28 kN·m at N_Ed = 981.69 kN;  at the balanced point;  short-column strength only — slenderness / second-order effects not included",
      value: 379.28,
      unit: "kN·m",
      formulaId: "rc_col_capacity",
      citation: "BS 8110-1:1997, §3.8.4",
    },
    {
      label: "Utilisation against the interaction envelope",
      expression: "\\text{util} = \\dfrac{M_{Ed}}{M_{Rd}} \\le 1",
      substituted: "util = 300/379.28 = 0.791 → INSIDE the envelope (OK)  (demand N_Ed = 981.69 kN, M_Ed = 300 kN·m)",
      value: 0.791,
      unit: "",
      formulaId: "rc_col_utilization",
      citation: "BS 8110-1:1997, §3.8.4",
    },
  ],
  plot: {
    kind: "rc_interaction",
    code: "BS8110",
    shape: "rectangular",
    mode: "check",
    b: 300.0,
    h: 500.0,
    D: null,
    curve: RC_INTERACTION_CURVE_BS8110,
    anchors: {
      squash: { M: 0.0, N: 3258.6 },
      squashNominal: { M: 0.0, N: 3258.6 },
      balanced: { M: 379.28, N: 981.69 },
      pureBending: { M: 261.73, N: 0.0 },
      pureTension: { M: 0.0, N: -1288.0 },
    },
    marker: { M: 379.28, N: 981.69, label: "demand" },
    momentUnit: "kN·m",
    axialUnit: "kN",
  },
  checks: [
    { name: "minimum_reinforcement", passed: true, detail: "A_st must be ≥ 0.4%·A_g = 600.0 mm² (BS 8110-1 Table 3.25)" },
    { name: "axial_within_capacity", passed: true, detail: "N_Ed lies within the pure-tension … axial-cap window" },
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 379.28)" },
    { name: "demand_inside_envelope", passed: true, detail: "the factored demand (N_Ed, M_Ed) = (981.69, 300) must lie inside the interaction envelope" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.3.0",
    formulaId: "rc_col_utilization",
    formulaLatex: "U = \\dfrac{M_{Ed}}{M_{Rd}\\;\\text{at}\\;N_{Ed}}",
    standard: "BS 8110-1:1997, §3.8.4",
  },
};

/**
 * Verifiable example: the same 300 × 500 mm BS 8110 column as
 * RC_COLUMN_BS8110_EXAMPLE, now checked for BIAXIAL bending to BS 8110-1
 * §3.8.4.5 (solve_for = "biaxial"). The demand is (N_Ed = 981.69 kN,
 * M_Edx = 200 kN·m, M_Edy = 100 kN·m). The uniaxial capacities at that axial
 * load are M_Rx = 379.28 kN·m (the balanced-point capacity, as in the moment
 * example) and M_Ry = 197.29 kN·m (the rotated 500 × 300 section, c_y =
 * 158.23 mm). The axial ratio N/(b·h·f_cu) = 0.218 gives β = 0.748 from Table
 * 3.22 (linear interpolation); h' = 450 mm, b' = 250 mm; M_x/h' = 0.444 ≥
 * M_y/b' = 0.400, so the x-axis governs and eq 40 gives the equivalent
 * moment M_x' = 200 + 0.748·(450/250)·100 = 334.68 kN·m, at util
 * 334.68/379.28 = 0.882 — inside the envelope. The plot is the governing
 * (x-axis) envelope with the equivalent moment marked. Every value is copied
 * from the engine's biaxial-mode output for these inputs.
 */
export const RC_COLUMN_BS8110_BIAXIAL_EXAMPLE: WorkedExample = {
  title: "RC column — biaxial bending (BS 8110-1 §3.8.4.5, equivalent moment)",
  summary:
    "Checks a short rectangular RC column under biaxial bending to BS 8110-1 §3.8.4.5: the two design moments are combined into a single equivalent uniaxial moment about the governing axis (eq 40/41, with the coefficient β from Table 3.22 at N/(b·h·f_cu) and the effective depths h' and b' from Figure 3.22), and that moment is checked against the uniaxial capacity about that axis at the same axial load. Here the x-axis governs, the equivalent moment is 334.68 kN·m against a 379.28 kN·m capacity, and the utilisation is 0.882 — inside the envelope.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Section / solve for", value: "rectangular · biaxial check (BS 8110 §3.8.4.5)" },
    { label: "Section b × h", value: "300 × 500 mm" },
    { label: "Steel per face A_s", value: "1470 mm² (tension) / 1470 mm² (compression, symmetric)" },
    { label: "Cover to bar centre", value: "50 mm" },
    { label: "Axial demand N_Ed", value: "981.69 kN" },
    { label: "Moment demand M_Edx", value: "200 kN·m" },
    { label: "Moment demand M_Edy", value: "100 kN·m" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel yield f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "h", name: "Section depth", value: "500", unit: "mm", role: "given" },
    { symbol: "A_{st}", name: "Total longitudinal steel", value: "2940", unit: "mm²", role: "given" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "N_{Ed}", name: "Axial demand", value: "981.69", unit: "kN", role: "given" },
    { symbol: "M_{Edx}", name: "Moment demand about the x-axis", value: "200", unit: "kN·m", role: "given" },
    { symbol: "M_{Edy}", name: "Moment demand about the y-axis", value: "100", unit: "kN·m", role: "given" },
    { symbol: "0.67 f_{cu}/\\gamma_m", name: "Design concrete stress", value: "13.400", unit: "MPa", role: "derived" },
    { symbol: "N_0", name: "Squash load", value: "3258.6", unit: "kN", role: "derived" },
    { symbol: "N_{bal}", name: "Balanced axial load", value: "981.7", unit: "kN", role: "derived" },
    { symbol: "M_{bal}", name: "Balanced moment", value: "379.3", unit: "kN·m", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", value: "379.28", unit: "kN·m", role: "derived" },
    { symbol: "\\beta", name: "Biaxial coefficient (BS 8110-1 Table 3.22)", value: "0.748", unit: "", role: "derived" },
    { symbol: "h'", name: "Effective depth, x-axis (h − cover)", value: "450.0", unit: "mm", role: "derived" },
    { symbol: "b'", name: "Effective depth, y-axis (b − cover)", value: "250.0", unit: "mm", role: "derived" },
    { symbol: "M_{Rx}", name: "Uniaxial capacity about the x-axis at N_Ed", value: "379.28", unit: "kN·m", role: "derived" },
    { symbol: "M_{Ry}", name: "Uniaxial capacity about the y-axis at N_Ed", value: "197.29", unit: "kN·m", role: "derived" },
    { symbol: "M'_{eq}", name: "Equivalent uniaxial moment (x-axis governs, eq 40)", value: "334.68", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "utilization", symbol: "M'/M_{R,gov}", label: "Utilisation ratio (demand ÷ capacity)", value: 0.882, unit: "", classification: "result" },
    { key: "M_eq", symbol: "M'_{eq}", label: "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)", value: 334.68, unit: "kN·m", classification: "result" },
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 379.28, unit: "kN·m", classification: "result" },
    { key: "M_Rx", symbol: "M_{Rx}", label: "Uniaxial moment capacity about the x-axis at N_Ed", value: 379.28, unit: "kN·m", classification: "intermediate" },
    { key: "M_Ry", symbol: "M_{Ry}", label: "Uniaxial moment capacity about the y-axis at N_Ed", value: 197.29, unit: "kN·m", classification: "intermediate" },
    { key: "beta_biaxial", symbol: "\\beta", label: "Biaxial coefficient (BS 8110-1 Table 3.22)", value: 0.748, unit: "", classification: "intermediate" },
    { key: "N_Ed", symbol: "N_{Ed}", label: "Factored axial load", value: 981.69, unit: "kN", classification: "result" },
    { key: "c", symbol: "c", label: "Neutral-axis depth", value: 276.78, unit: "mm", classification: "intermediate" },
    { key: "c_y", symbol: "c_y", label: "Neutral-axis depth, y-axis", value: 158.23, unit: "mm", classification: "intermediate" },
    { key: "e", symbol: "e = M/N", label: "Load eccentricity (M/N)", value: 386.4, unit: "mm", classification: "intermediate" },
    { key: "N_0", symbol: "N_0", label: "Squash load (pure axial)", value: 3258.6, unit: "kN", classification: "intermediate" },
    { key: "N_bal", symbol: "N_{bal}", label: "Balanced-point axial load", value: 981.7, unit: "kN", classification: "intermediate" },
    { key: "M_bal", symbol: "M_{bal}", label: "Balanced-point moment", value: 379.3, unit: "kN·m", classification: "intermediate" },
    { key: "M_0", symbol: "M_0", label: "Pure-bending moment capacity", value: 261.7, unit: "kN·m", classification: "intermediate" },
    { key: "N_t", symbol: "N_t", label: "Pure tension capacity", value: -1288.0, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular short RC column, symmetric reinforcement",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "steel elastic–perfectly-plastic to ±f_yd; concrete tensile strength neglected",
    "interaction diagram built by strain compatibility over the neutral-axis depth",
    "biaxial check by the BS 8110-1 §3.8.4.5 equivalent-moment method: the two moments are combined into one equivalent moment about the governing axis (β from Table 3.22, h' = h − cover, b' = b − cover); the y-axis capacity is the capacity of the section rotated 90° (same layer areas at the same cover)",
  ],
  steps: [
    {
      label: "Design strengths and simplified stress block (BS 8110-1 §3.8.4.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\varepsilon_{cu}=0.0035",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa over 0.9x;  f_yd = 460/1.05 = 438.095 MPa;  ε_cu = 0.0035",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_col_stress",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Section properties and reinforcement layers",
      expression: "A_g,\\ A_{st},\\ \\text{layers }(A_{si}, d_i),\\ y_c",
      substituted: "rectangular: b×h = 300×500;  A_g = 150000 mm²;  A_st = 2940 mm²;  y_c = 250.0 mm;  [A=1470 mm² @ d=50.0 mm; A=1470 mm² @ d=450.0 mm]",
      value: 2940.0,
      unit: "mm²",
      formulaId: "rc_col_section",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Minimum compression steel (BS 8110-1 Table 3.25)",
      expression: "A_{st} \\ge 0.4\\%\\,A_g",
      substituted: "A_st,min = 0.4%·150000 = 600.0 mm² → A_st = 2940 mm² ≥ A_st,min",
      value: 2940.0,
      unit: "mm²",
      formulaId: "bs8110_col_min_steel",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Squash load and pure-tension anchors",
      expression: "N_0 = \\sigma(A_g-A_{st}) + f_{yd}A_{st},\\quad N_t = -f_{yd}A_{st}",
      substituted: "N₀ = 13.400(150000−2940) + 438.095·2940 = 3258.6 kN;  N_t = −438.095·2940 = -1288.0 kN;  max design axial ≈ 3258.6 kN [N₀ (BS 8110-1 §3.8.4.3 eq 38 gives a lower axial limit for columns without significant moments — apply separately)];  eq 38 (no significant moment): N ≤ 0.4f_cu·A_c + 0.8A_sc·f_y = 2881.9 kN",
      value: 3258.6,
      unit: "kN",
      formulaId: "rc_col_squash",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Balanced point (extreme steel yields as concrete crushes)",
      expression: "c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu}+\\varepsilon_{y}}\\,d",
      substituted: "c_bal = 0.0035/(0.0035+0.00219)·450.0 = 276.78 mm → (M_bal, N_bal) = (379.3 kN·m, 981.7 kN)",
      value: 276.78,
      unit: "mm",
      formulaId: "rc_col_balanced",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Pure-bending capacity (N = 0)",
      expression: "\\text{find } c:\\; N_{d}(c) = 0 \\Rightarrow M_0",
      substituted: "c = 79.01 mm → M₀ = 261.7 kN·m",
      value: 261.7,
      unit: "kN·m",
      formulaId: "rc_col_pure_bending",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Moment capacity at the axial demand",
      expression: "\\text{find } c:\\; N_d(c) = N_{Ed} \\Rightarrow M_{Rd} = M_d(c)",
      substituted: "c = 276.78 mm → M_Rd = 379.28 kN·m at N_Ed = 981.69 kN;  at the balanced point;  short-column strength only — slenderness / second-order effects not included",
      value: 379.28,
      unit: "kN·m",
      formulaId: "rc_col_capacity",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Uniaxial moment capacity about the y-axis at N_Ed",
      expression: "\\text{find } c_y:\\; N_d(c_y) = N_{Ed} \\Rightarrow M_{Ry} = M_d(c_y)",
      substituted: "rotated section 500×300 (b ↔ h, same layers at 50 mm cover): c_y = 158.23 mm → M_Ry = 197.29 kN·m at N_Ed = 981.69 kN",
      value: 197.29,
      unit: "kN·m",
      formulaId: "rc_col_biaxial_mry",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Biaxial coefficient β (BS 8110-1 Table 3.22)",
      expression: "\\beta = \\beta\\left(\\dfrac{N}{b\\,h\\,f_{cu}}\\right),\\quad h' = h - \\mathrm{cover},\\quad b' = b - \\mathrm{cover}",
      substituted: "N/(b·h·f_cu) = 981.69·10³/(300·500·30) = 0.218 → β = 0.748 (Table 3.22, linear interpolation; β = 0.30 at a ratio ≥ 0.6);  h' = 500−50 = 450.0 mm;  b' = 300−50 = 250.0 mm",
      value: 0.748,
      unit: "",
      formulaId: "rc_col_biaxial_beta",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Equivalent uniaxial moment (BS 8110-1 §3.8.4.5)",
      expression: "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; \\text{or} \\;\\; M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x",
      substituted: "M_x/h' = 200/450.0 = 0.4444 kN·m/mm;  M_y/b' = 100/250.0 = 0.4000 kN·m/mm → x-axis governs;  M_x' = M_x + β·(h'/b')·M_y = 200 + 0.748·(450.0/250.0)·100 = 334.68 kN·m (eq 40)",
      value: 334.68,
      unit: "kN·m",
      formulaId: "rc_col_biaxial_equiv",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
    {
      label: "Biaxial utilisation against the governing-axis capacity",
      expression: "\\text{util} = \\dfrac{M'}{M_{R,gov}} \\le 1",
      substituted: "util = 334.68/379.28 = 0.882 → INSIDE the envelope (OK)  (equivalent moment about the x-axis; demand N_Ed = 981.69 kN, M_Edx = 200 kN·m, M_Edy = 100 kN·m)",
      value: 0.882,
      unit: "",
      formulaId: "rc_col_biaxial_utilization",
      citation: "BS 8110-1:1997, §3.8.4.5",
    },
  ],
  plot: {
    kind: "rc_interaction",
    code: "BS8110",
    shape: "rectangular",
    mode: "biaxial",
    b: 300.0,
    h: 500.0,
    D: null,
    curve: RC_INTERACTION_CURVE_BS8110,
    anchors: {
      squash: { M: 0.0, N: 3258.6 },
      squashNominal: { M: 0.0, N: 3258.6 },
      balanced: { M: 379.28, N: 981.69 },
      pureBending: { M: 261.73, N: 0.0 },
      pureTension: { M: 0.0, N: -1288.0 },
    },
    marker: { M: 334.68, N: 981.69, label: "equivalent moment" },
    momentUnit: "kN·m",
    axialUnit: "kN",
  },
  checks: [
    { name: "minimum_reinforcement", passed: true, detail: "A_st must be ≥ 0.4%·A_g = 600.0 mm² (BS 8110-1 Table 3.25)" },
    { name: "axial_within_capacity", passed: true, detail: "N_Ed lies within the pure-tension … axial-cap window" },
    { name: "moment_capacity_nonneg", passed: true, detail: "M_Rd must be ≥ 0 (got 379.28)" },
    { name: "biaxial_within_envelope", passed: true, detail: "the equivalent moment M' = 334.68 kN·m must not exceed the x-axis capacity M_R,gov = 379.28 kN·m at N_Ed = 981.69 kN (BS 8110-1 §3.8.4.5)" },
  ],
  provenance: {
    moduleKey: "struct.rc_column",
    moduleVersion: "0.3.0",
    formulaId: "rc_col_biaxial",
    formulaLatex: "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; \\text{or} \\;\\; M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x",
    standard: "BS 8110-1:1997, §3.8.4.5",
  },
};
