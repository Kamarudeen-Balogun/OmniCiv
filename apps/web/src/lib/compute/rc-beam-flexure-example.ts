import type { WorkedExample } from "./types";

/**
 * Verifiable example: ultimate moment of resistance of a singly-reinforced
 * rectangular RC section (module struct.rc_beam_flexure, EC2 / BS EN 1992-1-1).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_rc_beam_flexure.py) so the fallback shows exactly
 * what the live engine returns for the same section.
 *
 * Golden section (EC2 defaults α_cc = 0.85, γ_c = 1.5, γ_s = 1.15):
 *   b = 300 mm, d = 450 mm, A_s = 1470 mm², f_ck = 30 MPa, f_yk = 500 MPa
 *   f_cd = 0.85·30/1.5 = 17.000 MPa ;  f_yd = 500/1.15 = 434.783 MPa
 *   x = A_s·f_yd/(η·f_cd·b·λ) = (1470·434.783)/(1·17·300·0.8) = 156.65 mm
 *   x/d = 0.348  (≤ 0.45 → ductile) ;  z = d − 0.4x = 387.34 mm
 *   M_Rd = A_s·f_yd·z = 247.56 kN·m
 */
export const RC_BEAM_FLEXURE_EXAMPLE: WorkedExample = {
  title: "RC beam flexure (M_Rd, EC2)",
  summary:
    "Solves the ultimate moment of resistance of a singly-reinforced rectangular section with the EC2 rectangular concrete stress block: the neutral-axis depth comes from horizontal equilibrium of the internal couple, the section is checked for ductility, and M_Rd is the steel force acting over the lever arm.",
  status: "ok",
  inputs: [
    { label: "Section width b", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Tension steel A_s", value: "1470 mm²" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Steel strength f_yk", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth to tension steel", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Area of tension reinforcement", value: "1470", unit: "mm²", role: "given" },
    { symbol: "f_{ck}", name: "Characteristic concrete cylinder strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yk}", name: "Characteristic steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\alpha_{cc}", name: "Concrete long-term coefficient", value: "0.85", unit: "", role: "given" },
    { symbol: "\\gamma_c", name: "Partial factor, concrete", value: "1.5", unit: "", role: "given" },
    { symbol: "\\gamma_s", name: "Partial factor, steel", value: "1.15", unit: "", role: "given" },
    { symbol: "f_{cd}", name: "Design concrete strength", value: "17.000", unit: "MPa", role: "derived" },
    { symbol: "f_{yd}", name: "Design steel strength", value: "434.783", unit: "MPa", role: "derived" },
    { symbol: "\\lambda", name: "Stress-block depth factor", value: "0.8000", unit: "", role: "derived" },
    { symbol: "\\eta", name: "Stress-block intensity factor", value: "1.0000", unit: "", role: "derived" },
    { symbol: "x", name: "Neutral-axis depth", value: "156.650", unit: "mm", role: "derived" },
    { symbol: "z", name: "Lever arm", value: "387.340", unit: "mm", role: "derived" },
    { symbol: "M_{Rd}", name: "Design moment of resistance", value: "247.561", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 247.561, unit: "kN·m", classification: "result" },
    { key: "x", symbol: "x", label: "Neutral-axis depth", value: 156.65, unit: "mm", classification: "result" },
    { key: "z", symbol: "z", label: "Lever arm", value: 387.34, unit: "mm", classification: "result" },
    { key: "x_over_d", symbol: "x/d", label: "Neutral-axis depth ratio", value: 0.3481, unit: "", classification: "intermediate" },
    { key: "rho", symbol: "\\rho", label: "Tension reinforcement ratio", value: 1.089, unit: "%", classification: "intermediate" },
  ],
  assumptions: [
    "singly-reinforced rectangular section (no compression steel)",
    "EC2 rectangular concrete stress block; plane sections remain plane",
    "tension steel has yielded at the ultimate limit state (verified)",
    "concrete tensile strength neglected in flexure",
  ],
  steps: [
    {
      label: "Design compressive strength of concrete",
      expression: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c}",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa",
      value: 17.0,
      unit: "MPa",
      formulaId: "rc_fcd",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Design yield strength of reinforcement",
      expression: "f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}",
      substituted: "f_yd = 500/1.15 = 434.783 MPa",
      value: 434.783,
      unit: "MPa",
      formulaId: "rc_fyd",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Rectangular stress-block factors",
      expression: "\\lambda,\\ \\eta \\ \\text{(EC2 §3.1.7)}",
      substituted: "f_ck = 30 MPa → λ = 0.8000, η = 1.0000, ε_cu = 0.0035",
      value: 0.8,
      unit: null,
      formulaId: "rc_neutral_axis",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Neutral-axis depth (force equilibrium)",
      expression: "x = \\dfrac{A_s\\,f_{yd}}{\\eta\\,f_{cd}\\,b\\,\\lambda}",
      substituted: "x = (1470·434.783)/(1·17.000·300·0.8) = 156.650 mm",
      value: 156.65,
      unit: "mm",
      formulaId: "rc_neutral_axis",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Ductility check (limit on x/d)",
      expression: "\\dfrac{x}{d} \\le \\left(\\dfrac{x}{d}\\right)_{lim}",
      substituted: "x/d = 0.3481 ≤ 0.45 → ductile",
      value: 0.3481,
      unit: null,
      formulaId: "rc_neutral_axis",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Lever arm of the internal couple",
      expression: "z = \\min\\!\\left(d - \\tfrac{\\lambda x}{2},\\; 0.95\\,d\\right)",
      substituted: "z = min(450 − 0.8·156.650/2, 0.95·450) = min(387.340, 427.500) = 387.340 mm",
      value: 387.34,
      unit: "mm",
      formulaId: "rc_lever_arm",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Design moment of resistance",
      expression: "M_{Rd} = A_s\\,f_{yd}\\,z",
      substituted: "M_Rd = 1470·434.783·387.340 = 247.561 kN·m",
      value: 247.561,
      unit: "kN·m",
      formulaId: "rc_moment_resistance",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Reinforcement ratio and minimum-steel check",
      expression:
        "\\rho = \\dfrac{A_s}{b\\,d}, \\quad A_{s,min} = \\max\\!\\left(0.26\\dfrac{f_{ctm}}{f_{yk}}b d,\\ 0.0013\\,b d\\right)",
      substituted: "ρ = 1470/(300·450) = 1.089 %;  A_s,min = 203.3 mm² → A_s = 1470 mm² ≥ A_s,min",
      value: 1.089,
      unit: "%",
      formulaId: "rc_moment_resistance",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
  ],
  plot: {
    kind: "rc_section",
    shape: "rectangular",
    code: "EC2",
    b: 300,
    d: 450,
    x: 156.65,
    lambdaX: 125.32,
    z: 387.34,
    fcd: 17.0,
    etaFcd: 17.0,
    Fc: 639.13,
    Fs: 639.13,
    epsCu: 0.0035,
    epsS: 0.00655,
    epsYd: 0.00217,
    lengthUnit: "mm",
    stressUnit: "MPa",
    forceUnit: "kN",
  },
  checks: [
    { name: "neutral_axis_in_section", passed: true, detail: "neutral axis must lie within the effective depth (0 < x < d)" },
    { name: "section_ductile", passed: true, detail: "x/d must be ≤ 0.45 for a singly-reinforced (ductile) section; otherwise compression steel is required" },
    { name: "tension_steel_yields", passed: true, detail: "tension steel strain ε_s = 0.00655 must reach yield ε_yd = 0.00217" },
    { name: "moment_positive", passed: true, detail: "M_Rd must be ≥ 0" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s must be ≥ A_s,min = 203.3 mm² (EC2 §9.2.1.1)" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_flexure",
    moduleVersion: "0.3.0",
    formulaId: "rc_moment_resistance",
    formulaLatex: "M_{Rd} = A_s\\,f_{yd}\\,z",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};

/**
 * Verifiable example: the *design* problem (module struct.rc_beam_flexure,
 * solve_for = "steel", EC2). It is the exact inverse of the flagship example —
 * the same 300 × 450 C30/500 section, but now the design moment M_Ed = 247.561
 * kN·m is given and the required tension steel A_s is the unknown. The K-method
 * confirms K = 0.1358 < K′ = 0.1673, so the section is singly-reinforced, and
 * A_s = M/(f_yd·z) recovers 1470 mm² — closing the loop. Every value is copied
 * from the engine's golden output.
 */
export const RC_BEAM_FLEXURE_DESIGN_EXAMPLE: WorkedExample = {
  title: "RC beam flexure — design for required steel (EC2)",
  summary:
    "The design (inverse) problem: given the design moment M_Ed, size the tension steel. The demand ratio K is compared with the balanced limit K′ to confirm a singly-reinforced section suffices, the lever arm follows from the required block depth, and A_s = M_Ed/(f_yd·z). It is the exact inverse of the moment-capacity example on the same section.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1)" },
    { label: "Section width b", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Design moment M_Ed", value: "247.561 kN·m" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Steel strength f_yk", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "f_{ck}", name: "Characteristic concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yk}", name: "Characteristic steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "M_{Ed}", name: "Design moment (demand)", value: "247.561", unit: "kN·m", role: "given" },
    { symbol: "f_{cd}", name: "Design concrete strength", value: "17.000", unit: "MPa", role: "derived" },
    { symbol: "K", name: "Demand ratio", value: "0.1358", unit: "", role: "derived" },
    { symbol: "K'", name: "Balanced (singly-reinforced) limit", value: "0.1673", unit: "", role: "derived" },
    { symbol: "z", name: "Lever arm", value: "387.340", unit: "mm", role: "derived" },
    { symbol: "A_s", name: "Required tension reinforcement", value: "1470.0", unit: "mm²", role: "derived" },
  ],
  results: [
    { key: "A_s_req", symbol: "A_s", label: "Required tension steel", value: 1470.0, unit: "mm²", classification: "result" },
    { key: "M_Rd", symbol: "M_{Rd}", label: "Provided moment capacity", value: 247.561, unit: "kN·m", classification: "result" },
    { key: "x", symbol: "x", label: "Neutral-axis depth", value: 156.65, unit: "mm", classification: "result" },
    { key: "z", symbol: "z", label: "Lever arm", value: 387.34, unit: "mm", classification: "result" },
    { key: "x_over_d", symbol: "x/d", label: "Neutral-axis depth ratio", value: 0.3481, unit: "", classification: "intermediate" },
    { key: "rho", symbol: "\\rho", label: "Tension reinforcement ratio", value: 1.089, unit: "%", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section, singly-reinforced",
    "EC2 rectangular concrete stress block; plane sections remain plane",
    "tension steel has yielded at the ultimate limit state (verified)",
    "concrete tensile strength neglected in flexure",
    "design mode: A_s (and A_s' when needed) sized so the section resists M_Ed; provide/adjust bar sizes to suit",
  ],
  steps: [
    {
      label: "Design compressive strength of concrete",
      expression: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c}",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa",
      value: 17.0,
      unit: "MPa",
      formulaId: "rc_fcd",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Design yield strength of reinforcement",
      expression: "f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}",
      substituted: "f_yd = 500/1.15 = 434.783 MPa",
      value: 434.783,
      unit: "MPa",
      formulaId: "rc_fyd",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Rectangular stress-block factors (EC2 §3.1.7)",
      expression: "\\lambda,\\ \\eta,\\ \\varepsilon_{cu}",
      substituted: "f_ck = 30 MPa → λ = 0.8000, η = 1.0000, ε_cu = 0.0035",
      value: 0.8,
      unit: null,
      formulaId: "rc_stress_block",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Demand ratio K and balanced limit K'",
      expression: "K = \\dfrac{M_{Ed}}{b\\,d^{2}\\,f_{ck}},\\quad K' \\text{ at } (x/d)_{lim}",
      substituted: "K = 247.561·10⁶/(300·450²·30) = 0.1358;  K' = 0.1673 → singly-reinforced",
      value: 0.1358,
      unit: null,
      formulaId: "rc_design_K",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Lever arm of the internal couple",
      expression: "z = d - \\tfrac{a}{2}\\le 0.95 d",
      substituted: "a = 125.320 mm → z = 387.340 mm",
      value: 387.34,
      unit: "mm",
      formulaId: "rc_lever_arm",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Required tension steel",
      expression: "A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z}",
      substituted: "A_s = 247.561·10⁶/(434.783·387.340) = 1470.0 mm²",
      value: 1470.0,
      unit: "mm²",
      formulaId: "rc_design_steel",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
    {
      label: "Reinforcement ratio and minimum-steel check",
      expression:
        "\\rho = \\dfrac{A_s}{b_t\\,d};\\quad A_{s,min} = \\max\\!\\left(0.26\\dfrac{f_{ctm}}{f_{yk}}b_t d,\\ 0.0013\\,b_t d\\right)",
      substituted: "ρ = 1470/(300·450) = 1.089 %;  A_s,min = 203.3 mm² → A_s = 1470 mm² ≥ A_s,min",
      value: 1.089,
      unit: "%",
      formulaId: "rc_min_steel",
      citation: "BS EN 1992-1-1:2004, §6.1",
    },
  ],
  plot: {
    kind: "rc_section",
    shape: "rectangular",
    code: "EC2",
    mode: "steel",
    b: 300,
    d: 450,
    x: 156.65,
    lambdaX: 125.32,
    z: 387.34,
    fcd: 17.0,
    etaFcd: 17.0,
    Fc: 639.131,
    Fs: 639.131,
    epsCu: 0.0035,
    epsS: 0.00655,
    epsYd: 0.00217,
    lengthUnit: "mm",
    stressUnit: "MPa",
    forceUnit: "kN",
  },
  checks: [
    { name: "neutral_axis_in_section", passed: true, detail: "neutral axis must lie within the effective depth" },
    { name: "resists_design_moment", passed: true, detail: "designed capacity 247.561 kN·m must reach the demand 247.561 kN·m" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s must be ≥ A_s,min = 203.3 mm² (EC2 §9.2.1.1)" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_flexure",
    moduleVersion: "0.3.0",
    formulaId: "rc_design_steel",
    formulaLatex: "A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z}",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};

/**
 * Verifiable example: the same 300 × 450 section analysed to ACI 318 instead of
 * EC2 (module struct.rc_beam_flexure, code = "ACI"). ACI uses the Whitney block
 * (0.85 f′_c over depth a = β₁c) and a strength-reduction factor φ. The section
 * is tension-controlled (ε_t = 0.00874 ≥ 0.005) so φ = 0.90, and the design
 * flexural strength φM_n = 265.9 kN·m — higher than the EC2 M_Rd because ACI's
 * material factors are applied differently. Every value is copied from the
 * engine's golden output, so the two codes can be compared side by side.
 */
export const RC_BEAM_FLEXURE_ACI_EXAMPLE: WorkedExample = {
  title: "RC beam flexure — moment capacity (ACI 318)",
  summary:
    "The same singly-reinforced section analysed to ACI 318: the Whitney rectangular stress block 0.85 f′_c acts over depth a = β₁c, equilibrium fixes the neutral axis, the net tensile strain ε_t sets the strength-reduction factor φ, and the design strength is φM_n = φ·F_c·z. Shown on the same 300 × 450 C30/500 section, so the two codes can be compared side by side.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318" },
    { label: "Section width b", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Tension steel A_s", value: "1470 mm²" },
    { label: "Concrete strength f′_c", value: "30 MPa" },
    { label: "Steel strength f_y", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Area of tension reinforcement", value: "1470", unit: "mm²", role: "given" },
    { symbol: "f'_c", name: "Specified concrete cylinder strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Specified steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "\\beta_1", name: "Whitney stress-block factor", value: "0.8357", unit: "", role: "derived" },
    { symbol: "0.85 f'_c", name: "Design concrete stress", value: "25.500", unit: "MPa", role: "derived" },
    { symbol: "c", name: "Neutral-axis depth", value: "114.966", unit: "mm", role: "derived" },
    { symbol: "\\varepsilon_t", name: "Net tensile strain in steel", value: "0.00874", unit: "", role: "derived" },
    { symbol: "\\phi", name: "Strength-reduction factor (tension-controlled)", value: "0.900", unit: "", role: "derived" },
    { symbol: "z", name: "Lever arm", value: "401.961", unit: "mm", role: "derived" },
    { symbol: "\\phi M_n", name: "Design flexural strength", value: "265.897", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "M_Rd", symbol: "\\phi M_n", label: "Design flexural strength", value: 265.897, unit: "kN·m", classification: "result" },
    { key: "x", symbol: "c", label: "Neutral-axis depth", value: 114.966, unit: "mm", classification: "result" },
    { key: "z", symbol: "z", label: "Lever arm", value: 401.961, unit: "mm", classification: "result" },
    { key: "x_over_d", symbol: "c/d", label: "Neutral-axis depth ratio", value: 0.2555, unit: "", classification: "intermediate" },
    { key: "rho", symbol: "\\rho", label: "Tension reinforcement ratio", value: 1.089, unit: "%", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section, singly-reinforced",
    "ACI 318 Whitney stress block; plane sections remain plane",
    "tension steel has yielded at the ultimate limit state (verified)",
    "concrete tensile strength neglected in flexure",
  ],
  steps: [
    {
      label: "Whitney stress-block factor (ACI 318 §22.2.2.4)",
      expression: "\\beta_1,\\quad \\sigma = 0.85\\,f'_c",
      substituted: "f'_c = 30 MPa → β₁ = 0.8357;  0.85 f'_c = 25.500 MPa",
      value: 0.8357,
      unit: null,
      formulaId: "aci_beta1",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Neutral-axis depth from horizontal equilibrium",
      expression: "F_c = \\sigma\\,A_{c}(a) = A_s\\,f_{yd},\\quad a = \\beta\\,x",
      substituted: "F_s = 1470·500.000 = 735.0 kN → block depth a = 96.078 mm (width b = 300); x = a/β = 114.966 mm",
      value: 114.966,
      unit: "mm",
      formulaId: "rc_neutral_axis",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Net tensile strain and strength-reduction factor",
      expression: "\\varepsilon_t = \\varepsilon_{cu}\\dfrac{d-c}{c},\\quad \\phi(\\varepsilon_t)",
      substituted: "ε_t = 0.00874 → tension-controlled, φ = 0.900  (c/d = 0.2555)",
      value: 0.00874,
      unit: null,
      formulaId: "aci_phi_factor",
      citation: "ACI 318, §21.2",
    },
    {
      label: "Lever arm of the internal couple",
      expression: "z = d - \\bar{y}_c",
      substituted: "z = 450 − 48.039 = 401.961 mm",
      value: 401.961,
      unit: "mm",
      formulaId: "rc_lever_arm",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Design flexural strength",
      expression: "\\phi M_n = \\phi\\,F_c\\,z",
      substituted: "φM_n = 0.900·295.441 = 265.897 kN·m",
      value: 265.897,
      unit: "kN·m",
      formulaId: "aci_moment_nominal",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Reinforcement ratio and minimum-steel check",
      expression:
        "\\rho = \\dfrac{A_s}{b_t\\,d};\\quad A_{s,min} = \\max\\!\\left(\\dfrac{0.25\\sqrt{f'_c}}{f_y},\\dfrac{1.4}{f_y}\\right) b_w d",
      substituted: "ρ = 1470/(300·450) = 1.089 %;  A_s,min = 378.0 mm² → A_s = 1470 mm² ≥ A_s,min",
      value: 1.089,
      unit: "%",
      formulaId: "rc_min_steel",
      citation: "ACI 318, §9.6",
    },
  ],
  plot: {
    kind: "rc_section",
    shape: "rectangular",
    code: "ACI",
    mode: "moment",
    b: 300,
    d: 450,
    x: 114.966,
    lambdaX: 96.078,
    z: 401.961,
    fcd: 25.5,
    etaFcd: 25.5,
    Fc: 735.0,
    Fs: 735.0,
    phi: 0.9,
    epsCu: 0.003,
    epsS: 0.00874,
    epsYd: 0.0025,
    lengthUnit: "mm",
    stressUnit: "MPa",
    forceUnit: "kN",
  },
  checks: [
    { name: "neutral_axis_in_section", passed: true, detail: "neutral axis must lie within the effective depth (0 < x < d)" },
    { name: "tension_steel_yields", passed: true, detail: "tension steel strain ε_t = 0.00874 must reach yield ε_ty = 0.00250" },
    { name: "section_ductile", passed: true, detail: "section must be under-reinforced / tension-controlled" },
    { name: "moment_positive", passed: true, detail: "M_Rd must be ≥ 0" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s must be ≥ A_s,min = 378.0 mm² (ACI 318 §9.6)" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_flexure",
    moduleVersion: "0.3.0",
    formulaId: "aci_moment_nominal",
    formulaLatex: "\\phi M_n = \\phi\\,F_c\\,z",
    standard: "ACI 318",
  },
};

/**
 * Verifiable example: the *design* problem to ACI 318 (module
 * struct.rc_beam_flexure, solve_for = "steel", code = "ACI"). It is the
 * exact inverse of the ACI moment-capacity example — the same 300 × 450
 * C30/500 section, but now the factored moment M_u = 265.897 kN·m is given
 * and the required tension steel A_s is the unknown. With φ = 0.90
 * (tension-controlled) the required resistance factor is
 * R_n = M_u/(φ·b·d²) = 4.8632 MPa, the Whitney block is a = 96.078 mm
 * (β₁ = 0.8357), the lever arm is z = 401.961 mm, and
 * A_s = M_u/(φ·f_y·z) recovers 1470 mm² — closing the loop. Every value is
 * copied from the engine's golden output (local probe, 2026-12-02).
 */
export const RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE: WorkedExample = {
  title: "RC beam flexure — design for required steel (ACI 318)",
  summary:
    "The design (inverse) problem to ACI 318: given the factored moment M_u, size the tension steel. With φ = 0.90 (tension-controlled) the required resistance factor R_n = M_u/(φ·b·d²) fixes the Whitney-block depth a, the lever arm follows as z = d − a/2, and A_s recovers 1470 mm². It is the exact inverse of the ACI moment-capacity example on the same section.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318" },
    { label: "Section width b", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Design moment M_Ed", value: "265.897 kN·m" },
    { label: "Concrete strength f′_c", value: "30 MPa" },
    { label: "Steel strength f_y", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "f'_c", name: "Specified concrete cylinder strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Specified steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "M_{Ed}", name: "Design moment (demand)", value: "265.897", unit: "kN·m", role: "given" },
    { symbol: "\\phi", name: "Strength-reduction factor (tension-controlled)", value: "0.900", unit: "", role: "derived" },
    { symbol: "0.85 f'_c", name: "Design concrete stress", value: "25.500", unit: "MPa", role: "derived" },
    { symbol: "\\beta_1", name: "Whitney stress-block factor", value: "0.8357", unit: "", role: "derived" },
    { symbol: "R_n", name: "Required flexural resistance factor", value: "4.8632", unit: "MPa", role: "derived" },
    { symbol: "c", name: "Neutral-axis depth", value: "114.966", unit: "mm", role: "derived" },
    { symbol: "z", name: "Lever arm", value: "401.961", unit: "mm", role: "derived" },
    { symbol: "A_s", name: "Required tension reinforcement", value: "1470.0", unit: "mm²", role: "derived" },
  ],
  results: [
    { key: "A_s_req", symbol: "A_s", label: "Required tension steel", value: 1470.0, unit: "mm²", classification: "result" },
    { key: "M_Rd", symbol: "\\phi M_n", label: "Design flexural strength", value: 265.897, unit: "kN·m", classification: "result" },
    { key: "x", symbol: "c", label: "Neutral-axis depth", value: 114.966, unit: "mm", classification: "result" },
    { key: "z", symbol: "z", label: "Lever arm", value: 401.961, unit: "mm", classification: "result" },
    { key: "x_over_d", symbol: "c/d", label: "Neutral-axis depth ratio", value: 0.2555, unit: "", classification: "intermediate" },
    { key: "rho", symbol: "\\rho", label: "Tension reinforcement ratio", value: 1.089, unit: "%", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section, singly-reinforced",
    "ACI 318 Whitney stress block; plane sections remain plane",
    "tension steel has yielded at the ultimate limit state (verified)",
    "concrete tensile strength neglected in flexure",
    "design mode: A_s (and A_s' when needed) sized so the section resists M_Ed; provide/adjust bar sizes to suit",
  ],
  steps: [
    {
      label: "Whitney stress-block factor (ACI 318 §22.2.2.4)",
      expression: "\\beta_1,\\quad \\sigma = 0.85\\,f'_c",
      substituted: "f′_c = 30 MPa → β₁ = 0.8357;  0.85 f′_c = 25.500 MPa",
      value: 0.8357,
      unit: null,
      formulaId: "aci_beta1",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Required flexural resistance factor R_n",
      expression: "R_n = \\dfrac{M_u}{\\phi\\,b\\,d^{2}}",
      substituted: "R_n = 265.897·10⁶/(0.9·300·450²) = 4.8632 MPa",
      value: 4.8632,
      unit: "MPa",
      formulaId: "aci_rho_required",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Lever arm of the internal couple",
      expression: "z = d - \\tfrac{a}{2}",
      substituted: "a = 96.078 mm → z = 401.961 mm",
      value: 401.961,
      unit: "mm",
      formulaId: "rc_lever_arm",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Required tension steel",
      expression: "A_s = \\dfrac{M}{f_{yd}\\,z}",
      substituted: "A_s = 295.441·10⁶/(500·401.961) = 1470.0 mm²",
      value: 1470.0,
      unit: "mm²",
      formulaId: "rc_design_steel",
      citation: "ACI 318, §22.2",
    },
    {
      label: "Reinforcement ratio and minimum-steel check",
      expression:
        "\\rho = \\dfrac{A_s}{b_t\\,d};\\quad A_{s,min} = \\max\\!\\left(\\dfrac{0.25\\sqrt{f'_c}}{f_y},\\dfrac{1.4}{f_y}\\right) b_w d",
      substituted: "ρ = 1470/(300·450) = 1.089 %;  A_s,min = 378.0 mm² → A_s = 1470 mm² ≥ A_s,min",
      value: 1.089,
      unit: "%",
      formulaId: "rc_min_steel",
      citation: "ACI 318, §9.6",
    },
  ],
  plot: {
    kind: "rc_section",
    shape: "rectangular",
    code: "ACI",
    mode: "steel",
    b: 300,
    d: 450,
    x: 114.966,
    lambdaX: 96.078,
    z: 401.961,
    fcd: 25.5,
    etaFcd: 25.5,
    Fc: 735.0,
    Fs: 735.0,
    phi: 0.9,
    epsCu: 0.003,
    epsS: 0.00874,
    epsYd: 0.0025,
    lengthUnit: "mm",
    stressUnit: "MPa",
    forceUnit: "kN",
  },
  checks: [
    { name: "neutral_axis_in_section", passed: true, detail: "neutral axis must lie within the effective depth" },
    { name: "resists_design_moment", passed: true, detail: "designed capacity 265.897 kN·m must reach the demand 265.897 kN·m" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s must be ≥ A_s,min = 378.0 mm² (ACI 318 §9.6)" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_flexure",
    moduleVersion: "0.3.0",
    formulaId: "rc_design_steel",
    formulaLatex: "A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z}",
    standard: "ACI 318",
  },
};

/**
 * Verifiable example: the same 300 × 450 section analysed to BS 8110-1:1997
 * (module struct.rc_beam_flexure, code = "BS8110"). BS 8110 uses the
 * simplified stress block — 0.67f_cu/γ_m over 0.9x, γ_m = 1.50 for concrete
 * and 1.15 for reinforcement (Table 2.2, final amended text) — with the ductility limit x ≤ d/2
 * (K′ = 0.156, §3.4.4.4) and the Table 3.25 minimum steel (0.13% of the gross
 * area for f_y = 460). On the same section as the EC2/ACI examples, with
 * f_cu = 30 MPa and f_y = 460 MPa: M_Rd = 221.597 kN·m. Every value is copied
 * from the engine's golden output, so the three codes can be compared side
 * by side.
 */
export const RC_BEAM_FLEXURE_BS8110_EXAMPLE: WorkedExample = {
  title: "RC beam flexure — moment capacity (BS 8110-1)",
  summary:
    "The same singly-reinforced section analysed to BS 8110-1:1997: the simplified stress block 0.67f_cu/γ_m acts over 0.9x, equilibrium fixes the neutral axis, the ductility limit x ≤ d/2 is checked, and the moment of resistance follows as the steel force over the lever arm. Shown on the same 300 × 450 section, so the three codes can be compared side by side.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Section width b", value: "300 mm" },
    { label: "Effective depth d", value: "450 mm" },
    { label: "Overall depth h", value: "500 mm" },
    { label: "Tension steel A_s", value: "1470 mm²" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel strength f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Area of tension reinforcement", value: "1470", unit: "mm²", role: "given" },
    { symbol: "f_{cu}", name: "Characteristic concrete cube strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Characteristic steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "0.67 f_{cu}/\\gamma_m", name: "Design concrete stress", value: "13.400", unit: "MPa", role: "derived" },
    { symbol: "x", name: "Neutral-axis depth", value: "162.521", unit: "mm", role: "derived" },
    { symbol: "z", name: "Lever arm", value: "376.866", unit: "mm", role: "derived" },
    { symbol: "M_{Rd}", name: "Design moment capacity", value: "221.597", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "M_Rd", symbol: "M_{Rd}", label: "Design moment of resistance", value: 221.597, unit: "kN·m", classification: "result" },
    { key: "x", symbol: "x", label: "Neutral-axis depth", value: 162.521, unit: "mm", classification: "result" },
    { key: "z", symbol: "z", label: "Lever arm", value: 376.866, unit: "mm", classification: "result" },
    { key: "x_over_d", symbol: "x/d", label: "Neutral-axis depth ratio", value: 0.3612, unit: "", classification: "intermediate" },
    { key: "rho", symbol: "\\rho", label: "Tension reinforcement ratio", value: 1.089, unit: "%", classification: "intermediate" },
  ],
  assumptions: [
    "rectangular section, singly-reinforced",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "tension steel has yielded at the ultimate limit state (verified)",
    "concrete tensile strength neglected in flexure",
  ],
  steps: [
    {
      label: "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad \\gamma_m = 1.50",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa  (Fig 3.3 rounds this to 0.45f_cu)",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_fcd",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
      expression: "f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\gamma_m = 1.15",
      substituted: "f_yd = 460/1.15 = 400.000 MPa  (0.87 f_y)",
      value: 400.0,
      unit: "MPa",
      formulaId: "bs8110_fyd",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Simplified stress block (BS 8110-1 §3.4.4.1, Fig 3.3)",
      expression: "\\sigma \\text{ over } 0.9x,\\quad \\varepsilon_{cu} = 0.0035",
      substituted: "f_cu = 30 MPa → σ = 13.400 MPa over 0.9x;  ε_cu = 0.0035",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_stress_block",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Neutral-axis depth from horizontal equilibrium",
      expression: "F_c = \\sigma\\,A_{c}(a) = A_s\\,f_{yd},\\quad a = \\beta\\,x",
      substituted: "F_s = 1470·400.000 = 588.0 kN → block depth a = 146.269 mm (width b = 300); x = a/β = 162.521 mm",
      value: 162.521,
      unit: "mm",
      formulaId: "rc_neutral_axis",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Ductility check (limit on x/d)",
      expression: "\\dfrac{x}{d} \\le 0.5",
      substituted: "x/d = 0.3612 ≤ 0.5 → ductile  (BS 8110-1 §3.4.4.4: x ≤ d/2, K′ = 0.156)",
      value: 0.3612,
      unit: null,
      formulaId: "bs8110_ductility",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Lever arm of the internal couple",
      expression: "z = d - \\bar{y}_c \\le 0.95\\,d",
      substituted: "z = 450 − 73.134 = 376.866 mm",
      value: 376.866,
      unit: "mm",
      formulaId: "rc_lever_arm",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Design moment of resistance",
      expression: "M = F_c\\,z = A_s\\,f_{yd}\\,z",
      substituted: "M = 588.0·0.3769 = 221.597 kN·m",
      value: 221.597,
      unit: "kN·m",
      formulaId: "rc_moment_resistance",
      citation: "BS 8110-1:1997, §3.4.4",
    },
    {
      label: "Reinforcement ratio and minimum-steel check",
      expression:
        "\\rho = \\dfrac{A_s}{b_t\\,d};\\quad A_{s,min},\\ A_{s,max} = 0.04\\,A_c",
      substituted: "ρ = 1470/(300·450) = 1.089 %;  A_s,min = 0.13%·A_c = 195.0 mm² (rectangular) → A_s = 1470 mm² ≥ A_s,min;  A_s,max = 4%·A_c = 6000.0 mm² → A_s = 1470 mm² ≤ A_s,max",
      value: 1.089,
      unit: "%",
      formulaId: "bs8110_min_steel",
      citation: "BS 8110-1:1997, §3.4.4",
      note: "Minimum steel — BS 8110-1 Table 3.25; maximum steel — §3.12.6.1",
    },
  ],
  plot: {
    kind: "rc_section",
    shape: "rectangular",
    code: "BS8110",
    mode: "moment",
    b: 300,
    d: 450,
    x: 162.521,
    lambdaX: 146.269,
    z: 376.866,
    fcd: 13.4,
    etaFcd: 13.4,
    Fc: 588.0,
    Fs: 588.0,
    epsCu: 0.0035,
    epsS: 0.00619,
    epsYd: 0.00200,
    lengthUnit: "mm",
    stressUnit: "MPa",
    forceUnit: "kN",
  },
  checks: [
    { name: "neutral_axis_in_section", passed: true, detail: "neutral axis must lie within the effective depth (0 < x < d)" },
    { name: "tension_steel_yields", passed: true, detail: "tension steel strain ε_s = 0.00619 must reach yield ε_yd = 0.00200" },
    { name: "section_ductile", passed: true, detail: "section must be under-reinforced / tension-controlled" },
    { name: "moment_positive", passed: true, detail: "M_Rd must be ≥ 0 (got 221.6)" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s must be ≥ A_s,min = 195.0 mm²" },
    { name: "maximum_reinforcement", passed: true, detail: "A_s and A'_s must each be ≤ A_s,max = 6000.0 mm²" },
  ],
  provenance: {
    moduleKey: "struct.rc_beam_flexure",
    moduleVersion: "0.3.0",
    formulaId: "rc_moment_resistance",
    formulaLatex: "M_{Rd} = A_s\\,f_{yd}\\,z",
    standard: "BS 8110-1:1997, §3.4.4",
  },
};
