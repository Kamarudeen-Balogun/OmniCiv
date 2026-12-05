import type { WorkedExample } from "./types";

/**
 * Verifiable example: required shear links of a rectangular RC section by the
 * EC2 variable-strut-inclination truss (module struct.rc_beam_shear,
 * BS EN 1992-1-1 §6.2). Every value below is copied from the engine's golden
 * output so the fallback shows exactly what the live engine returns.
 *
 * Golden section (EC2 γ_c = 1.5, γ_s = 1.15, α_cc = 0.85 (UK National Annex),
 * α_cw = 1.0):
 *   b_w = 300 mm, d = 450 mm (500 mm total depth less 50 mm cover),
 *   V_Ed = 400 kN, f_ck = 30 MPa, f_ywk = 500 MPa,
 *   A_sl = 1470 mm² (for the concrete-alone check V_Rd,c)
 *   z = 0.9d = 405 mm ;  f_cd = 0.85·30/1.5 = 17.000 ;  f_ywd = 500/1.15 = 434.783
 *   ν₁ = 0.6(1 − 30/250) = 0.528
 *   V_Rd,max(cot θ = 2.5) = 300·405·0.528·17.0/2.9 = 376.06 kN
 *   V_Ed = 400 > 376.06, so the flattest strut cannot carry the demand — the
 *   strut steepens to θ = 23.59° (cot θ = 2.290)
 *   A_sw/s = 400·10³/(405·434.783·2.290) = 0.9921 mm²/mm  (≥ minimum 0.2629)
 */
export const RC_BEAM_SHEAR_EXAMPLE: WorkedExample = {
  title: "RC beam shear — required links (EC2)",
  summary:
    "Sizes the shear links of a rectangular section by the EC2 variable-strut-inclination truss. The flattest strut (θ = 21.8°, cot θ = 2.5) is used whenever the web-crushing limit V_Rd,max allows, minimising the links; the required link intensity A_sw/s then follows from the truss tie equation and is checked against the code minimum. Solving for the demand V_Ed = 400 kN on a 300 × 500 C30 section (d = 450 mm).",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1)" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Design shear V_Ed", value: "400 kN" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Link yield f_ywk", value: "500 MPa" },
    { label: "Long-term coefficient α_cc", value: "0.85" },
    { label: "Longitudinal steel A_sl", value: "1470 mm²" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1992-1-1", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "V_{Ed}", name: "Design shear (demand)", value: "400", unit: "kN", role: "given" },
    { symbol: "A_{sw}/s", name: "Link intensity", value: "0.9921", unit: "mm²/mm", role: "derived" },
    { symbol: "f_{ck}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{ywk}", name: "Link yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\alpha_{cc}", name: "Concrete long-term coefficient", value: "0.85", unit: "", role: "given" },
    { symbol: "z", name: "Lever arm for shear", value: "405.000", unit: "mm", role: "derived" },
    { symbol: "\\theta", name: "Strut inclination", value: "23.59", unit: "°", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "400.00", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Required link intensity", value: 0.9921, unit: "mm²/mm", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 400.0, unit: "kN", classification: "result" },
    { key: "V_Rd_max", symbol: "V_{Rd,max}", label: "Web-crushing limit", value: 376.06, unit: "kN", classification: "intermediate" },
    { key: "theta", symbol: "\\theta", label: "Strut inclination", value: 23.59, unit: "°", classification: "intermediate" },
    { key: "V_Rd_c", symbol: "V_{Rd,c}", label: "Concrete-alone resistance", value: 86.31, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "EC2 variable-strut-inclination truss (21.8° ≤ θ ≤ 45°)",
    "vertical shear links (α = 90°); links fully anchored and yielding",
    "design mode: A_sw/s sized so the section resists the design shear; choose bar size + spacing to suit",
  ],
  steps: [
    {
      label: "Lever arm for shear",
      expression: "z \\approx 0.9\\,d",
      substituted: "z = 0.9·450 = 405.000 mm",
      value: 405.0,
      unit: "mm",
      formulaId: "rcs_lever_arm",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Design concrete strength and strength-reduction factor",
      expression: "f_{cd} = \\dfrac{\\alpha_{cc} f_{ck}}{\\gamma_c},\\quad \\nu_1 = 0.6\\left(1-\\dfrac{f_{ck}}{250}\\right)",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa;  ν₁ = 0.6(1−30/250) = 0.5280",
      value: 17.0,
      unit: "MPa",
      formulaId: "rcs_nu1",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Design yield strength of the links",
      expression: "f_{ywd} = \\dfrac{f_{ywk}}{\\gamma_s}",
      substituted: "f_ywd = 500/1.15 = 434.783 MPa",
      value: 434.783,
      unit: "MPa",
      formulaId: "rcs_fywd",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Concrete-alone shear resistance",
      expression: "V_{Rd,c} = \\left[C_{Rd,c}\\,k\\,(100\\rho_l f_{ck})^{1/3} + 0.15\\sigma_{cp}\\right] b_w d",
      substituted: "k = 1.667, ρ_l = 0.0109 → V_Rd,c = 86.31 kN",
      value: 86.31,
      unit: "kN",
      formulaId: "rcs_vrd_c",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Web-crushing limits at the strut-angle bounds",
      expression: "V_{Rd,max}(\\cot\\theta{=}2.5)\\ \\text{and}\\ V_{Rd,max}(\\cot\\theta{=}1.0)",
      substituted: "V_Rd,max = 376.06 kN (θ=21.8°) … 545.29 kN (θ=45°)",
      value: 376.06,
      unit: "kN",
      formulaId: "rcs_vrd_max",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Strut angle (steepened so the strut just resists V_Ed)",
      expression: "\\cot\\theta + \\tan\\theta = \\dfrac{\\alpha_{cw} b_w z \\nu_1 f_{cd}}{V_{Ed}}",
      substituted: "cot θ + tan θ = 2.726 → θ = 23.59° (cot θ = 2.290)",
      value: 23.59,
      unit: "°",
      formulaId: "rcs_strut_angle",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Required link intensity",
      expression: "\\dfrac{A_{sw}}{s} = \\dfrac{V_{Ed}}{z\\,f_{ywd}\\,\\cot\\theta}",
      substituted: "A_sw/s = 400·10³/(405.0·434.78·2.290) = 0.9921 mm²/mm",
      value: 0.9921,
      unit: "mm²/mm",
      formulaId: "rcs_asw_req",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Minimum shear reinforcement",
      expression: "\\left(\\dfrac{A_{sw}}{s}\\right)_{min} = \\dfrac{0.08\\sqrt{f_{ck}}}{f_{ywk}}\\,b_w",
      substituted: "ρ_w,min = 0.08√30/500 → (A_sw/s)_min = 0.2629 mm²/mm",
      value: 0.2629,
      unit: "mm²/mm",
      formulaId: "rcs_min_links",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
  ],
  plot: {
    kind: "shear_truss",
    code: "EC2",
    shape: "rectangular",
    bw: 300,
    d: 450,
    z: 405,
    thetaDeg: 23.59,
    VRd: 400.0,
    VEd: 400.0,
    aswS: 0.9921,
    mode: "links",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "resists_design_shear", passed: true, detail: "designed links resist 400.00 kN ≥ demand 400 kN" },
    { name: "links_above_minimum", passed: true, detail: "links must meet the code minimum" },
    { name: "web_not_crushed", passed: true, detail: "web must not crush" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "rcs_asw_req",
    formulaLatex: "\\dfrac{A_{sw}}{s} = \\dfrac{V_{Ed}}{z\\,f_{ywd}\\,\\cot\\theta}",
    standard: "BS EN 1992-1-1:2004, §6.2",
  },
};

/**
 * Verifiable example: shear *capacity* (analysis) of the same section with a
 * given set of links (module struct.rc_beam_shear, solve_for = "capacity", EC2).
 * The provided links A_sw = 157 mm² at s = 200 mm give A_sw/s = 0.785 mm²/mm; at
 * the flattest strut θ = 21.8° the tie resistance V_Rd,s = 345.60 kN governs over
 * the web-crushing limit V_Rd,max = 376.04 kN, so V_Rd = 345.60 kN. Every value
 * is copied from the engine's golden output.
 */
export const RC_BEAM_SHEAR_CAPACITY_EXAMPLE: WorkedExample = {
  title: "RC beam shear — capacity of a section with links (EC2)",
  summary:
    "The analysis (forward) problem: given the shear links, find the shear resistance V_Rd. The links act as the truss ties (resistance V_Rd,s) while the web concrete forms the struts (crushing limit V_Rd,max); V_Rd is the smaller of the two. It is the inverse of the design example — the same 300 × 500 C30 section (d = 450 mm), links supplied.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1)" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Link area A_sw", value: "157 mm²" },
    { label: "Link spacing s", value: "200 mm" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Link yield f_ywk", value: "500 MPa" },
    { label: "Long-term coefficient α_cc", value: "0.85" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1992-1-1", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_{sw}", name: "Link area per set", value: "157", unit: "mm²", role: "given" },
    { symbol: "s", name: "Link spacing", value: "200", unit: "mm", role: "given" },
    { symbol: "A_{sw}/s", name: "Link intensity", value: "0.7850", unit: "mm²/mm", role: "given" },
    { symbol: "f_{ck}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{ywk}", name: "Link yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\alpha_{cc}", name: "Concrete long-term coefficient", value: "0.85", unit: "", role: "given" },
    { symbol: "z", name: "Lever arm for shear", value: "405.000", unit: "mm", role: "derived" },
    { symbol: "\\theta", name: "Strut inclination", value: "21.80", unit: "°", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "345.60", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Link intensity", value: 0.785, unit: "mm²/mm", classification: "intermediate" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 345.6, unit: "kN", classification: "result" },
    { key: "V_Rd_max", symbol: "V_{Rd,max}", label: "Web-crushing limit", value: 376.04, unit: "kN", classification: "intermediate" },
    { key: "theta", symbol: "\\theta", label: "Strut inclination", value: 21.8, unit: "°", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "EC2 variable-strut-inclination truss (21.8° ≤ θ ≤ 45°)",
    "vertical shear links (α = 90°); links fully anchored and yielding",
  ],
  steps: [
    {
      label: "Lever arm for shear",
      expression: "z \\approx 0.9\\,d",
      substituted: "z = 0.9·450 = 405.000 mm",
      value: 405.0,
      unit: "mm",
      formulaId: "rcs_lever_arm",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Design concrete strength and strength-reduction factor",
      expression: "f_{cd} = \\dfrac{\\alpha_{cc} f_{ck}}{\\gamma_c},\\quad \\nu_1 = 0.6\\left(1-\\dfrac{f_{ck}}{250}\\right)",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa;  ν₁ = 0.6(1−30/250) = 0.5280",
      value: 17.0,
      unit: "MPa",
      formulaId: "rcs_nu1",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Design yield strength of the links",
      expression: "f_{ywd} = \\dfrac{f_{ywk}}{\\gamma_s}",
      substituted: "f_ywd = 500/1.15 = 434.783 MPa",
      value: 434.783,
      unit: "MPa",
      formulaId: "rcs_fywd",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Strut angle and link tie resistance",
      expression: "V_{Rd,s} = \\dfrac{A_{sw}}{s}\\,z\\,f_{ywd}\\,\\cot\\theta",
      substituted: "θ = 21.8° (cot θ = 2.500); A_sw/s = 157/200 = 0.7850 mm²/mm → V_Rd,s = 345.60 kN",
      value: 345.6,
      unit: "kN",
      formulaId: "rcs_vrd_s",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Web-crushing (strut) limit",
      expression: "V_{Rd,max} = \\dfrac{\\alpha_{cw}\\,b_w\\,z\\,\\nu_1\\,f_{cd}}{\\cot\\theta + \\tan\\theta}",
      substituted: "V_Rd,max = (1·300·405.0·0.5280·17.00)/(2.500+0.400) = 376.04 kN",
      value: 376.04,
      unit: "kN",
      formulaId: "rcs_vrd_max",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
    {
      label: "Shear resistance",
      expression: "V_{Rd} = \\min(V_{Rd,s},\\ V_{Rd,max})",
      substituted: "V_Rd = min(345.60, 376.04) = 345.60 kN  (links (V_Rd,s) governs)",
      value: 345.6,
      unit: "kN",
      formulaId: "rcs_vrd_s",
      citation: "BS EN 1992-1-1:2004, §6.2",
    },
  ],
  plot: {
    kind: "shear_truss",
    code: "EC2",
    shape: "rectangular",
    bw: 300,
    d: 450,
    z: 405,
    thetaDeg: 21.8,
    VRd: 345.6,
    VEd: null,
    aswS: 0.785,
    mode: "capacity",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "web_not_crushed", passed: true, detail: "the provided links must not exceed the web-crushing limit V_Rd,max" },
    { name: "links_above_minimum", passed: true, detail: "A_sw/s = 0.7850 must meet the minimum 0.2629 mm²/mm" },
    { name: "resistance_positive", passed: true, detail: "V_Rd must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "rcs_vrd_s",
    formulaLatex: "V_{Rd,s} = \\dfrac{A_{sw}}{s}\\,z\\,f_{ywd}\\,\\cot\\theta",
    standard: "BS EN 1992-1-1:2004, §6.2",
  },
};

/**
 * Verifiable example: the same 300 × 500 section (d = 450 mm) designed to ACI 318
 * instead of EC2 (module struct.rc_beam_shear, code = "ACI"). ACI uses
 * V_n = V_c + V_s with φ = 0.75: the concrete term
 * V_c = 0.17√f′_c·b_w·d = 125.70 kN, the required stirrup term
 * V_s = V_u/φ − V_c = 407.63 kN, and A_v/s = V_s/(f_yt·d) = 1.8117 mm²/mm.
 * Shown on the same section as the EC2 example for a direct comparison.
 * Every value is copied from the engine's golden output.
 */
export const RC_BEAM_SHEAR_ACI_EXAMPLE: WorkedExample = {
  title: "RC beam shear — required stirrups (ACI 318)",
  summary:
    "The same section designed to ACI 318: the nominal shear strength is V_n = V_c + V_s, reduced by φ = 0.75. The concrete carries V_c = 0.17√f′_c·b_w·d; the stirrups make up the balance V_s = V_u/φ − V_c, giving the required intensity A_v/s = V_s/(f_yt·d), checked against both the code minimum and the web-crushing ceiling 0.66√f′_c·b_w·d.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Design shear V_u", value: "400 kN" },
    { label: "Concrete strength f′_c", value: "30 MPa" },
    { label: "Stirrup yield f_yt", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ACI 318", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "V_{Ed}", name: "Design shear (demand)", value: "400", unit: "kN", role: "given" },
    { symbol: "A_{sw}/s", name: "Stirrup intensity", value: "1.8117", unit: "mm²/mm", role: "derived" },
    { symbol: "f'_c", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yt}", name: "Stirrup yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\phi", name: "Strength-reduction factor (shear)", value: "0.750", unit: "", role: "given" },
    { symbol: "V_c", name: "Concrete shear contribution", value: "125.70", unit: "kN", role: "derived" },
    { symbol: "\\phi V_n", name: "Shear resistance", value: "400.00", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Required stirrup intensity", value: 1.8117, unit: "mm²/mm", classification: "result" },
    { key: "V_Rd", symbol: "\\phi V_n", label: "Design shear strength", value: 400.0, unit: "kN", classification: "result" },
    { key: "V_c", symbol: "V_c", label: "Concrete contribution", value: 125.7, unit: "kN", classification: "intermediate" },
    { key: "V_s", symbol: "V_s", label: "Stirrup contribution", value: 407.63, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "ACI 318 V_n = V_c + V_s, φ = 0.75",
    "vertical shear links (α = 90°); links fully anchored and yielding",
    "design mode: A_sw/s sized so the section resists the design shear; choose bar size + spacing to suit",
  ],
  steps: [
    {
      label: "Concrete shear contribution",
      expression: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d",
      substituted: "V_c = 0.17·1.0·√30·300·450 = 125.70 kN",
      value: 125.7,
      unit: "kN",
      formulaId: "aci_vc",
      citation: "ACI 318-19, §22.5",
    },
    {
      label: "Required nominal and stirrup shear",
      expression: "V_n = \\dfrac{V_u}{\\phi},\\quad V_s = V_n - V_c",
      substituted: "V_n = 400/0.75 = 533.33 kN;  V_s = 533.33 − 125.70 = 407.63 kN",
      value: 407.63,
      unit: "kN",
      formulaId: "aci_vs_required",
      citation: "ACI 318-19, §22.5",
    },
    {
      label: "Required stirrup intensity",
      expression: "\\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}",
      substituted: "A_v/s = 407.6·10³/(500·450) = 1.8117 mm²/mm",
      value: 1.8117,
      unit: "mm²/mm",
      formulaId: "aci_av_required",
      citation: "ACI 318-19, §22.5",
    },
    {
      label: "Minimum stirrups",
      expression: "\\left(\\dfrac{A_v}{s}\\right)_{min} = \\max\\!\\left(\\dfrac{0.062\\sqrt{f'_c}}{f_{yt}},\\dfrac{0.35}{f_{yt}}\\right) b_w",
      substituted: "(A_v/s)_min = 0.2100 mm²/mm",
      value: 0.21,
      unit: "mm²/mm",
      formulaId: "aci_min_stirrups",
      citation: "ACI 318-19, §22.5",
    },
  ],
  plot: {
    kind: "shear_truss",
    code: "ACI",
    shape: "rectangular",
    bw: 300,
    d: 450,
    z: 450,
    thetaDeg: null,
    VRd: 400.0,
    VEd: 400.0,
    aswS: 1.8117,
    mode: "links",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "resists_design_shear", passed: true, detail: "designed φV_n = 400.00 kN ≥ demand V_u = 400 kN" },
    { name: "stirrups_above_minimum", passed: true, detail: "stirrups must meet the code minimum" },
    { name: "stirrups_within_limit", passed: true, detail: "V_s must be within the ACI upper limit" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "aci_av_required",
    formulaLatex: "\\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}",
    standard: "ACI 318-19, §22.5",
  },
};

/**
 * Verifiable example: shear *capacity* (analysis) of the same section with a
 * given set of stirrups, to ACI 318 (module struct.rc_beam_shear,
 * solve_for = "capacity", code = "ACI"). The provided stirrups
 * A_sw = 157 mm² at s = 200 mm give A_v/s = 0.785 mm²/mm; the concrete
 * carries V_c = 125.70 kN, the stirrups add V_s = 176.62 kN, and
 * φV_n = 0.75·(125.70 + 176.62) = 226.75 kN — below the ACI upper limit
 * 0.66√f′_c·b_w·d = 488.02 kN and above the minimum 0.2100 mm²/mm.
 * It is the inverse of the ACI design example on the same 300 × 500 C30
 * section (d = 450 mm). Every value is copied from the engine's golden
 * output (local probe, 2026-12-02).
 */
export const RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE: WorkedExample = {
  title: "RC beam shear — capacity of a section with stirrups (ACI 318)",
  summary:
    "The analysis (forward) problem to ACI 318: given the stirrups, find the design shear strength φV_n. The concrete carries V_c = 0.17√f′_c·b_w·d; the stirrups add V_s = A_v·f_yt·d/s; φV_n = φ(V_c + V_s) with φ = 0.75. It is the inverse of the ACI design example — the same 300 × 500 C30 section (d = 450 mm), stirrups supplied.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Link area A_sw", value: "157 mm²" },
    { label: "Link spacing s", value: "200 mm" },
    { label: "Concrete strength f′_c", value: "30 MPa" },
    { label: "Stirrup yield f_yt", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ACI 318", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_{sw}", name: "Link area per set", value: "157", unit: "mm²", role: "given" },
    { symbol: "s", name: "Link spacing", value: "200", unit: "mm", role: "given" },
    { symbol: "A_{sw}/s", name: "Link intensity", value: "0.7850", unit: "mm²/mm", role: "given" },
    { symbol: "f'_c", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yt}", name: "Stirrup yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\phi", name: "Strength-reduction factor (shear)", value: "0.750", unit: "", role: "given" },
    { symbol: "V_c", name: "Concrete shear contribution", value: "125.70", unit: "kN", role: "derived" },
    { symbol: "\\phi V_n", name: "Shear resistance", value: "226.75", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Stirrup intensity", value: 0.785, unit: "mm²/mm", classification: "intermediate" },
    { key: "V_Rd", symbol: "\\phi V_n", label: "Design shear strength", value: 226.75, unit: "kN", classification: "result" },
    { key: "V_c", symbol: "V_c", label: "Concrete contribution", value: 125.7, unit: "kN", classification: "intermediate" },
    { key: "V_s", symbol: "V_s", label: "Stirrup contribution", value: 176.62, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "ACI 318 V_n = V_c + V_s, φ = 0.75",
    "vertical shear links (α = 90°); links fully anchored and yielding",
  ],
  steps: [
    {
      label: "Concrete shear contribution",
      expression: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d",
      substituted: "V_c = 0.17·1.0·√30·300·450 = 125.70 kN",
      value: 125.7,
      unit: "kN",
      formulaId: "aci_vc",
      citation: "ACI 318-19, §22.5",
    },
    {
      label: "Stirrup shear contribution",
      expression: "V_s = \\dfrac{A_v\\,f_{yt}\\,d}{s}",
      substituted: "V_s = (157·500·450)/200 = 176.62 kN",
      value: 176.62,
      unit: "kN",
      formulaId: "aci_vs",
      citation: "ACI 318-19, §22.5",
    },
    {
      label: "Design shear strength",
      expression: "\\phi V_n = \\phi\\,(V_c + V_s)",
      substituted: "φV_n = 0.75·(125.70 + 176.62) = 226.75 kN",
      value: 226.75,
      unit: "kN",
      formulaId: "aci_vn",
      citation: "ACI 318-19, §22.5",
    },
  ],
  plot: {
    kind: "shear_truss",
    code: "ACI",
    shape: "rectangular",
    bw: 300,
    d: 450,
    z: 450,
    thetaDeg: null,
    VRd: 226.75,
    VEd: null,
    aswS: 0.785,
    mode: "capacity",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "stirrups_within_limit", passed: true, detail: "V_s = 176.62 kN must not exceed 0.66√f′_c·b_w·d = 488.02 kN" },
    { name: "stirrups_above_minimum", passed: true, detail: "A_v/s = 0.7850 must meet the minimum 0.2100 mm²/mm" },
    { name: "resistance_positive", passed: true, detail: "φV_n must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "aci_vn",
    formulaLatex: "\\phi V_n = \\phi\\,(V_c + V_s)",
    standard: "ACI 318-19, §22.5",
  },
};

/**
 * Verifiable example: required shear links of a rectangular RC section to
 * BS 8110-1:1997 §3.4.5 (module struct.rc_beam_shear, code = "BS8110"). The
 * concrete shear stress v_c comes from Table 3.8 (it needs the longitudinal
 * steel A_sl), the shear band from Table 3.7 decides between minimum links
 * and designed links, and the shear stress is capped at min(0.8f_cu, 5)
 * N/mm². On a 300 × 500 section (d = 500 mm) with V_Ed = 400 kN, f_cu = 30
 * MPa, f_yv = 460 MPa and A_sl = 1470 mm²: v = 2.6667 N/mm² > v_c + 0.4, so
 * designed links A_sw/s = 1.3727 mm²/mm. Every value is copied from the
 * engine's golden output.
 */
export const RC_BEAM_SHEAR_BS8110_EXAMPLE: WorkedExample = {
  title: "RC beam shear — required links (BS 8110-1)",
  summary:
    "Sizes the shear links of a rectangular section to BS 8110-1 §3.4.5. The concrete shear stress v_c comes from Table 3.8 (it needs the longitudinal steel A_sl), the Table 3.7 band decides between minimum links and designed links, and the shear stress is capped at min(0.8f_cu, 5) N/mm². Solving for the demand V_Ed = 400 kN on a 300 × 500 C30 section (d = 500 mm, f_yv = 460 MPa).",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "500 mm" },
    { label: "Design shear V_Ed", value: "400 kN" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Link yield f_yv", value: "460 MPa" },
    { label: "Longitudinal steel A_sl", value: "1470 mm²" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "500", unit: "mm", role: "given" },
    { symbol: "V_{Ed}", name: "Design shear (demand)", value: "400", unit: "kN", role: "given" },
    { symbol: "A_{sw}/s", name: "Link intensity", value: "1.3727", unit: "mm²/mm", role: "derived" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Link yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "f_{yv}", name: "Design link strength (f_yv ≤ 460, §3.4.5.1)", value: "460", unit: "MPa", role: "derived" },
    { symbol: "V_c", name: "Concrete shear contribution (Table 3.8)", value: "100.06", unit: "kN", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "400.00", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Required link intensity", value: 1.3727, unit: "mm²/mm", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 400.0, unit: "kN", classification: "result" },
    { key: "V_Rd_max", symbol: "V_{Rd,max}", label: "Shear-stress limit", value: 750.0, unit: "kN", classification: "intermediate" },
    { key: "V_c", symbol: "V_c", label: "Concrete shear contribution", value: 100.06, unit: "kN", classification: "intermediate" },
    { key: "V_s", symbol: "V_s", label: "Link shear contribution", value: 299.94, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "BS 8110-1 §3.4.5: v = V/(b_v d), v_c from Table 3.8, links from Table 3.7",
    "vertical shear links (α = 90°); links fully anchored and yielding",
    "design mode: A_sw/s sized so the section resists the design shear; choose bar size + spacing to suit",
  ],
  steps: [
    {
      label: "Design link strength and shear-stress limit",
      expression: "f_{yv} = \\min(f_y, 460),\\quad v \\le \\min(0.8 f_{cu}, 5)",
      substituted: "f_yv = 460 MPa;  v_max = min(0.8·30, 5) = 5.00 N/mm² → V_Rd,max = 750.00 kN",
      value: 5.0,
      unit: "MPa",
      formulaId: "bs8110_vrd_max",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Design shear stress",
      expression: "v = \\dfrac{V_{Ed}}{b_v\\,d}",
      substituted: "v = 400·10³/(300·500) = 2.6667 N/mm²  (limit 5.00 N/mm²)",
      value: 2.6667,
      unit: "MPa",
      formulaId: "bs8110_vrd",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Design concrete shear stress (BS 8110-1 Table 3.8)",
      expression: "v_c = \\dfrac{0.79}{1.25}\\left(\\dfrac{100 A_s}{b_v d}\\right)^{1/3}\\left(\\dfrac{400}{d}\\right)^{1/4}\\left(\\dfrac{f_{cu}}{25}\\right)^{1/3}",
      substituted: "100A_s/(b_v d) = 0.980 (≤ 3);  (400/d)^(1/4) = 1.000 (floored at 1.0 — links provide ≥ 0.4 N/mm²);  (f_cu/25)^(1/3) = 1.063  → v_c = 0.6671 N/mm² → V_c = 100.06 kN",
      value: 0.6671,
      unit: "MPa",
      formulaId: "bs8110_vc",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Shear band (BS 8110-1 Table 3.7)",
      expression: "v \\text{ against } 0.5v_c \\text{ and } v_c + 0.4",
      substituted: "v = 2.6667 N/mm², 0.5v_c = 0.3335, v_c + 0.4 = 1.0671 → v > v_c + 0.4 — designed links (Table 3.7)",
      value: 2.6667,
      unit: "MPa",
      formulaId: "bs8110_band",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Required link intensity",
      expression: "\\dfrac{A_{sw}}{s} = \\dfrac{b_v\\,(v - v_c)}{0.95\\,f_{yv}}",
      substituted: "A_sw/s = 1.3727 mm²/mm  (designed links govern)",
      value: 1.3727,
      unit: "mm²/mm",
      formulaId: "bs8110_asw_req",
      citation: "BS 8110-1:1997, §3.4.5",
      note: "A_sw/s is the larger of this formula and the BS 8110-1 Table 3.7 minimum",
    },
    {
      label: "Minimum shear reinforcement",
      expression: "\\left(\\dfrac{A_{sw}}{s}\\right)_{min} = \\dfrac{0.4\\,b_v}{0.95\\,f_{yv}}",
      substituted: "(A_sw/s)_min = 0.4·300/(0.95·460) = 0.2746 mm²/mm",
      value: 0.2746,
      unit: "mm²/mm",
      formulaId: "bs8110_min_links",
      citation: "BS 8110-1:1997, §3.4.5",
    },
  ],
  plot: {
    kind: "shear_stirrups",
    code: "BS8110",
    shape: "rectangular",
    bw: 300,
    d: 500,
    VRd: 400.0,
    VEd: 400.0,
    aswS: 1.3727,
    vc: 0.6671,
    Vc: 100.07,
    Vs: 299.93,
    VRdMax: 750.0,
    s: 114.4,
    sSource: "display",
    asw: 157,
    sMax: 375,
    sExceedsMax: false,
    mode: "links",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "resists_design_shear", passed: true, detail: "designed V_Rd = 400.00 kN ≥ demand V_Ed = 400 kN" },
    { name: "links_above_minimum", passed: true, detail: "links must meet the code minimum" },
    { name: "web_not_crushed", passed: true, detail: "v must not exceed min(0.8f_cu, 5) N/mm²" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "bs8110_asw_req",
    formulaLatex: "\\dfrac{A_{sw}}{s} = \\dfrac{b_v\\,(v - v_c)}{0.95\\,f_{yv}}",
    standard: "BS 8110-1:1997, §3.4.5",
  },
};

/**
 * Verifiable example: shear *capacity* (analysis) of a rectangular RC
 * section with a given set of links, to BS 8110-1:1997 §3.4.5 (module
 * struct.rc_beam_shear, code = "BS8110", solve_for = "capacity"). The
 * provided links A_sw = 157 mm² at s = 200 mm give A_sw/s = 0.7850 mm²/mm;
 * the concrete carries v_c = 0.6909 N/mm² (Table 3.8) → V_c = 93.28 kN, the
 * links add V_s = 154.37 kN (v_s = 1.1435 N/mm²), and
 * V_Rd = min(93.28 + 154.37, 675.00) = 247.65 kN — below the shear-stress
 * limit V_Rd,max = 5·300·450/10³ = 675.00 kN and above the minimum
 * 0.2746 mm²/mm, with s = 200 mm inside the 0.75d = 337.5 mm spacing limit.
 * It is the inverse of the BS 8110 design example — the links are supplied
 * and V_Rd is the answer, instead of a demand V_Ed sizing the links.
 * Every value is copied from the engine's golden output (local probe,
 * 2026-12-03).
 */
export const RC_BEAM_SHEAR_BS8110_CAPACITY_EXAMPLE: WorkedExample = {
  title: "RC beam shear — capacity of a section with links (BS 8110-1)",
  summary:
    "The analysis (forward) problem to BS 8110-1 §3.4.5: given the shear links, find the shear resistance V_Rd. The concrete carries V_c from Table 3.8 (it needs the longitudinal steel A_sl); the links add V_s = (A_sw/s)·0.95·f_yv·d; V_Rd = min(V_c + V_s, V_Rd,max) with V_Rd,max from the shear-stress limit min(0.8f_cu, 5) N/mm². It is the inverse of the BS 8110 design example — the links are supplied and V_Rd is the answer, instead of a demand V_Ed sizing the links.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Web width b_w", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Link area A_sw", value: "157 mm²" },
    { label: "Link spacing s", value: "200 mm" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Link yield f_yv", value: "460 MPa" },
    { label: "Longitudinal steel A_sl", value: "1470 mm²" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "b_w", name: "Web width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_{sw}", name: "Link area per set", value: "157", unit: "mm²", role: "given" },
    { symbol: "s", name: "Link spacing", value: "200", unit: "mm", role: "given" },
    { symbol: "A_{sw}/s", name: "Link intensity", value: "0.7850", unit: "mm²/mm", role: "given" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Link yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "f_{yv}", name: "Design link strength (f_yv ≤ 460, §3.4.5.1)", value: "460", unit: "MPa", role: "derived" },
    { symbol: "V_c", name: "Concrete shear contribution (Table 3.8)", value: "93.28", unit: "kN", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "247.65", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "asw_s", symbol: "A_{sw}/s", label: "Link intensity", value: 0.785, unit: "mm²/mm", classification: "intermediate" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 247.65, unit: "kN", classification: "result" },
    { key: "V_Rd_max", symbol: "V_{Rd,max}", label: "Shear-stress limit", value: 675.0, unit: "kN", classification: "intermediate" },
    { key: "V_c", symbol: "V_c", label: "Concrete shear contribution", value: 93.28, unit: "kN", classification: "intermediate" },
    { key: "V_s", symbol: "V_s", label: "Link shear contribution", value: 154.37, unit: "kN", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section — shear carried by the web (b_w = 300 mm)",
    "BS 8110-1 §3.4.5: v = V/(b_v d), v_c from Table 3.8, links from Table 3.7",
    "vertical shear links (α = 90°); links fully anchored and yielding",
  ],
  steps: [
    {
      label: "Design link strength and shear-stress limit",
      expression: "f_{yv} = \\min(f_y, 460),\\quad v \\le \\min(0.8 f_{cu}, 5)",
      substituted: "f_yv = 460 MPa;  v_max = min(0.8·30, 5) = 5.00 N/mm² → V_Rd,max = 675.00 kN",
      value: 5.0,
      unit: "MPa",
      formulaId: "bs8110_vrd_max",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Design concrete shear stress (BS 8110-1 Table 3.8)",
      expression: "v_c = \\dfrac{0.79}{1.25}\\left(\\dfrac{100 A_s}{b_v d}\\right)^{1/3}\\left(\\dfrac{400}{d}\\right)^{1/4}\\left(\\dfrac{f_{cu}}{25}\\right)^{1/3}",
      substituted: "100A_s/(b_v d) = 1.089 (≤ 3);  (400/d)^(1/4) = 1.000  (floored at 1.0 — the links provide ≥ 0.4 N/mm²);  (f_cu/25)^(1/3) = 1.063  → v_c = 0.6909 N/mm² → V_c = 93.28 kN",
      value: 0.6909,
      unit: "MPa",
      formulaId: "bs8110_vc",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Link shear contribution",
      expression: "V_s = \\dfrac{A_{sw}}{s}\\cdot 0.95 f_{yv}\\cdot d",
      substituted: "V_s = 0.7850·0.95·460·450/10³ = 154.37 kN  (v_s = 1.1435 N/mm²)",
      value: 154.37,
      unit: "kN",
      formulaId: "bs8110_vrd",
      citation: "BS 8110-1:1997, §3.4.5",
    },
    {
      label: "Shear resistance",
      expression: "V_{Rd} = \\min(V_c + V_s,\\ V_{Rd,max})",
      substituted: "V_Rd = min(93.28 + 154.37, 675.00) = 247.65 kN",
      value: 247.65,
      unit: "kN",
      formulaId: "bs8110_vrd",
      citation: "BS 8110-1:1997, §3.4.5",
    },
  ],
  plot: {
    kind: "shear_stirrups",
    code: "BS8110",
    shape: "rectangular",
    bw: 300,
    d: 450,
    VRd: 247.65,
    VEd: null,
    aswS: 0.785,
    vc: 0.6909,
    Vc: 93.28,
    Vs: 154.37,
    VRdMax: 675.0,
    s: 200,
    sSource: "input",
    asw: 157,
    sMax: 337.5,
    sExceedsMax: false,
    mode: "capacity",
    lengthUnit: "mm",
    forceUnit: "kN",
  },
  checks: [
    { name: "links_spacing_ok", passed: true, detail: "link spacing s = 200 mm must not exceed 0.75d = 337.5 mm (BS 8110-1 §3.4.5.5)" },
    { name: "links_above_minimum", passed: true, detail: "A_sw/s = 0.7850 must meet the minimum 0.2746 mm²/mm" },
    { name: "resistance_positive", passed: true, detail: "V_Rd must be ≥ 0" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_shear",
    moduleVersion: "0.2.0",
    formulaId: "bs8110_vrd",
    formulaLatex: "V_{Rd} = \\min(V_c + V_s,\\ V_{Rd,max})",
    standard: "BS 8110-1:1997, §3.4.5",
  },
};
