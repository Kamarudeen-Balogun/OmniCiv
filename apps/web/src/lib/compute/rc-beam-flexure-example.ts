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
    moduleVersion: "0.1.0",
    formulaId: "rc_moment_resistance",
    formulaLatex: "M_{Rd} = A_s\\,f_{yd}\\,z",
    standard: "BS EN 1992-1-1:2004, §6.1",
  },
};
