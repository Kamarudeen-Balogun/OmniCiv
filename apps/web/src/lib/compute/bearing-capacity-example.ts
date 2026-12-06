import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module geotech.bearing_capacity (v0.1.0). Every value
 * below reproduces what the live engine returns for the same footing — the
 * flagship golden case in services/compute/tests/test_bearing_capacity.py
 * (Meyerhof, strip, drained). It is shown only when the compute engine is
 * unreachable, so the worked calculation always has something honest to display.
 *
 * The module is general from the start across four axes, all driven by the live
 * wizard:
 *   • method   — terzaghi (1943) · meyerhof (1963) · ec7 (BS EN 1997-1 Annex D)
 *   • shape    — strip · square · circular · rectangular
 *   • drainage — drained (c′, φ′) · undrained (φ = 0, c = c_u)
 *   • solve_for — capacity (of a given footing) · footing_size (least B for a load)
 *
 * Flagship example — Meyerhof, strip footing, drained, B = 2 m, D_f = 1 m,
 * γ = 18 kN/m³, c′ = 0, φ′ = 30°:
 *   N_q = e^{π tan30}·tan²60 = 18.40 ; N_c = (N_q−1)cot30 = 30.14 ; N_γ = (N_q−1)tan42 = 15.67
 *   depth (√Kp = √3): d_q = d_γ = 1 + 0.1·1.732·(1/2) = 1.087 ; d_c = 1.173
 *   q = γ·D_f = 18 kPa
 *   q_ult = 0 + 18·18.40·1.087 + ½·18·2·15.67·1.087 = 359.90 + 306.45 = 666.35 kPa
 *   q_net = 666.35 − 18 = 648.35 ; q_all = 666.35/3 = 222.12 ; Q_all = 222.12·2 = 444.24 kN/m
 */

const CITE = "Meyerhof (1963), Can. Geotech. J. 1(1)";

/**
 * q_ult(B) as the footing width grows, over B ∈ [0.8, 4.0] m (the engine samples
 * 41 points; a representative subset is bundled here). Only the surcharge-depth
 * and self-weight terms move with B, so the curve rises steadily. Shared with the
 * plot. q_ult ≈ 355.61 + 57.40/B + 141.02·B for this case (c′ = 0, B ≥ 1 m so
 * D_f/B ≤ 1 — at B = 0.8 m the arctan depth form applies and the point sits
 * below this fit, at 512.94 kPa).
 */
const BEARING_CAPACITY_CURVE: { b: number; qUlt: number }[] = [
  { b: 0.8, qUlt: 512.94 },
  { b: 1.0, qUlt: 554.03 },
  { b: 1.2, qUlt: 572.67 },
  { b: 1.4, qUlt: 594.04 },
  { b: 1.6, qUlt: 617.12 },
  { b: 1.8, qUlt: 641.34 },
  { b: 2.0, qUlt: 666.35 },
  { b: 2.2, qUlt: 691.95 },
  { b: 2.4, qUlt: 717.98 },
  { b: 2.6, qUlt: 744.34 },
  { b: 2.8, qUlt: 770.97 },
  { b: 3.0, qUlt: 797.8 },
  { b: 3.2, qUlt: 824.81 },
  { b: 3.4, qUlt: 851.96 },
  { b: 3.6, qUlt: 879.22 },
  { b: 3.8, qUlt: 906.59 },
  { b: 4.0, qUlt: 934.04 },
];

export const BEARING_CAPACITY_EXAMPLE: WorkedExample = {
  title: "Bearing capacity of a strip footing (Meyerhof, drained)",
  summary:
    "Builds the ultimate bearing capacity of a shallow footing from the classic three-term equation q_ult = c·N_c + q·N_q + ½γB·N_γ, each term corrected for footing shape, embedment depth and load inclination. Here a 2 m strip footing founded 1 m deep in a drained sand (φ′ = 30°) is analysed by Meyerhof's method: it reports the bearing-capacity factors, the ultimate, net-ultimate and allowable bearing pressures and the allowable load per metre, and sweeps q_ult against the footing width so you can see how capacity grows with size.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Meyerhof (1963)" },
    { label: "Footing / analysis", value: "strip · drained (c′, φ′) · bearing capacity of a footing" },
    { label: "Width B", value: "2 m" },
    { label: "Founding depth D_f", value: "1 m" },
    { label: "Unit weight γ", value: "18 kN/m³" },
    { label: "Cohesion c′", value: "0 kPa" },
    { label: "Friction angle φ′", value: "30°" },
    { label: "Factor of safety", value: "3" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Meyerhof (1963)", unit: "", role: "given" },
    { symbol: "shape", name: "Footing shape", value: "strip", unit: "", role: "given" },
    { symbol: "drainage", name: "Drainage", value: "drained", unit: "", role: "given" },
    { symbol: "B", name: "Footing width/diameter", value: "2", unit: "m", role: "given" },
    { symbol: "D_f", name: "Founding depth", value: "1", unit: "m", role: "given" },
    { symbol: "\\gamma", name: "Unit weight", value: "18", unit: "kN/m³", role: "given" },
    { symbol: "c'", name: "Cohesion", value: "0", unit: "kPa", role: "given" },
    { symbol: "\\varphi'", name: "Friction angle", value: "30", unit: "°", role: "given" },
    { symbol: "N_c", name: "Bearing factor N_c", value: "30.14", unit: "", role: "derived" },
    { symbol: "N_q", name: "Bearing factor N_q", value: "18.40", unit: "", role: "derived" },
    { symbol: "N_\\gamma", name: "Bearing factor N_γ", value: "15.67", unit: "", role: "derived" },
    { symbol: "q_{ult}", name: "Ultimate bearing capacity", value: "666.35", unit: "kPa", role: "derived" },
  ],
  results: [
    { key: "q_ult", symbol: "q_{ult}", label: "Ultimate bearing capacity", value: 666.35, unit: "kPa", classification: "result" },
    { key: "q_net_ult", symbol: "q_{net,ult}", label: "Net ultimate bearing capacity", value: 648.35, unit: "kPa", classification: "result" },
    { key: "q_allow", symbol: "q_{all}", label: "Allowable bearing pressure", value: 222.12, unit: "kPa", classification: "result" },
    { key: "Q_allow", symbol: "Q_{all}", label: "Allowable load", value: 444.24, unit: "kN/m", classification: "result" },
    { key: "Nc", symbol: "N_c", label: "Bearing factor (cohesion)", value: 30.14, unit: "", classification: "intermediate" },
    { key: "Nq", symbol: "N_q", label: "Bearing factor (surcharge)", value: 18.4, unit: "", classification: "intermediate" },
    { key: "Ngamma", symbol: "N_\\gamma", label: "Bearing factor (self-weight)", value: 15.67, unit: "", classification: "intermediate" },
  ],
  assumptions: [
    "Meyerhof (1963) bearing-capacity theory; general (not local) shear failure",
    "homogeneous soil for ≳ B below the base; rigid footing; uniform contact pressure",
    "effective-stress parameters c′, φ′ (drained)",
  ],
  steps: [
    {
      label: "Bearing-capacity factors (Meyerhof (1963))",
      expression: "N_q=e^{\\pi\\tan\\varphi}\\tan^2(45+\\varphi/2),\\ N_c=(N_q-1)\\cot\\varphi,\\ N_\\gamma=(N_q-1)\\tan(1.4\\varphi)",
      substituted: "φ′ = 30.00° → N_c = 30.14, N_q = 18.40, N_γ = 15.67",
      value: 30.14,
      unit: "",
      formulaId: "bc_factors",
      citation: CITE,
    },
    {
      label: "Footing geometry and founding depth",
      expression: "B,\\ L,\\ D_f,\\ A",
      substituted: "strip: B = 2.000 m;  D_f = 1 m;  A = 2.000 m²/m",
      value: 2.0,
      unit: "m²/m",
      formulaId: "bc_geometry",
      citation: CITE,
    },
    {
      label: "Correction factors (shape, depth, inclination)",
      expression: "s_{c,q,\\gamma},\\ d_{c,q,\\gamma},\\ i_{c,q,\\gamma}",
      substituted: "shape s_c=1.000, s_q=1.000, s_γ=1.000;  depth d_c=1.173, d_q=1.087, d_γ=1.087",
      value: 1.0,
      unit: "",
      formulaId: "bc_correction",
      citation: CITE,
    },
    {
      label: "Surcharge at founding level (and water table)",
      expression: "q = \\gamma\\,D_f",
      substituted: "q = 18.00 kPa;  effective γ for the ½γB term = 18.00 kN/m³  [water table deep (≥ D_f + B): no effect]",
      value: 18.0,
      unit: "kPa",
      formulaId: "bc_surcharge",
      citation: CITE,
    },
    {
      label: "Ultimate bearing capacity (three-term sum)",
      expression: "q_{ult}=c\\,N_c s_c d_c i_c + q\\,N_q s_q d_q i_q + \\tfrac12\\gamma B\\,N_\\gamma s_\\gamma d_\\gamma i_\\gamma",
      substituted: "cohesion 0.00 + surcharge 359.90 + self-weight 306.45 = 666.35 kPa",
      value: 666.35,
      unit: "kPa",
      formulaId: "bc_meyerhof_general",
      citation: CITE,
    },
    {
      label: "Net ultimate bearing capacity",
      expression: "q_{net,ult}=q_{ult}-q",
      substituted: "q_net,ult = 666.35 − 18.00 = 648.35 kPa",
      value: 648.35,
      unit: "kPa",
      formulaId: "bc_net",
      citation: CITE,
    },
    {
      label: "Allowable bearing capacity and load",
      expression: "q_{all}=q_{ult}/FS,\\quad Q_{all}=q_{all}\\,A",
      substituted: "q_all = 666.35/3 = 222.12 kPa;  net q_all = 216.12 kPa;  Q_all = 222.12×2.000 = 444.24 kN/m",
      value: 222.12,
      unit: "kPa",
      formulaId: "bc_allowable",
      citation: CITE,
    },
  ],
  plot: {
    kind: "bearing_capacity",
    method: "meyerhof",
    shape: "strip",
    mode: "capacity",
    B: 2.0,
    Df: 1.0,
    L: 2.0,
    curve: BEARING_CAPACITY_CURVE,
    marker: { b: 2.0, qUlt: 666.35, label: "given B" },
    terms: { cohesion: 0.0, surcharge: 359.9, selfWeight: 306.45 },
    qUnit: "kPa",
    bUnit: "m",
  },
  checks: [
    { name: "Nc_positive", passed: true, detail: "N_c must be positive" },
    { name: "q_ult_nonneg", passed: true, detail: "q_ult must be ≥ 0 (got 666.35)" },
    { name: "FS_gt_1", passed: true, detail: "the factor of safety must exceed 1" },
  ],
  provenance: {
    moduleKey: "geotech.bearing_capacity",
    moduleVersion: "0.1.0",
    formulaId: "bc_meyerhof_general",
    formulaLatex: "q_{ult} = c\\,N_c s_c d_c i_c + q\\,N_q s_q d_q i_q + \\tfrac12\\,\\gamma B\\,N_\\gamma s_\\gamma d_\\gamma i_\\gamma",
    standard: CITE,
  },
};
