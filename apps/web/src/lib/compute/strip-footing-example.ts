import type { WorkedExample } from "./types";

/**
 * Verifiable example: design of a continuous strip (wall) footing
 * (module struct.strip_footing, BS 8110-1:1997 §3.11 — the default),
 * analysed per 1 m run. Every value below is copied from the engine's
 * golden test (services/compute/tests/test_strip_footing.py) so the
 * fallback shows exactly what the live engine returns for the same strip.
 *
 * Golden strip (BS 8110, f_cu = 30 MPa, f_y = 460 MPa):
 *   N_Ed = 180 kN/m, q_allow = 150 kPa, wall t = 300 mm, d = 350 mm, h = 450 mm
 *   B_req = 180/150 = 1.200 m = 1200 mm (minimum t + 100 = 400 mm, not governing)
 *   q = 180/1.200 = 150.00 kPa (utilisation 1.000 — bearing governs)
 *   l_c = (1200 − 300)/2 = 450 mm;  M = q·l_c²/2 = 15.188 kN·m/m
 *   K = 0.0041 < K′ = 0.1558, z = 0.95d = 332.5 mm → A_s,flex = 104.3 mm²/m
 *   minimum (Table 3.25): 0.13%·1000·450 = 585.0 mm²/m governs
 *   one-way shear: l_v = 450 − 350 = 100 mm → V = 15.0 kN vs V_Rd = 133.9 kN (v_c = 0.3825 MPa)
 *   no punching check — a continuous strip under a uniform line load has no two-way action
 *   governing utilisation: bearing 1.000
 *
 * No strip diagram renderer exists in v0.1.0, so this example carries no plot.
 */
export const STRIP_FOOTING_EXAMPLE: WorkedExample = {
  title: "Strip footing design (BS 8110-1 §3.11)",
  summary:
    "Sizes a continuous wall footing per 1 m run from the wall line load against the allowable bearing pressure, then designs the bottom steel for the bending moment at the wall face and checks one-way (beam) shear at d from the face — to BS 8110-1:1997 §3.11. The minimum steel (Table 3.25) governs the flexure steel here, and the bearing pressure governs the utilisation. No punching check is made: a continuous strip under a uniform line load has no two-way action.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Wall line load N_Ed", value: "180 kN/m" },
    { label: "Allowable bearing pressure q_allow", value: "150 kPa" },
    { label: "Wall thickness t", value: "300 mm" },
    { label: "Effective depth d", value: "350 mm" },
    { label: "Overall depth h", value: "450 mm" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel strength f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "N_{Ed}", name: "Design wall line load", value: "180", unit: "kN/m", role: "given" },
    { symbol: "q_{allow}", name: "Design / allowable bearing pressure", value: "150", unit: "kPa", role: "given" },
    { symbol: "B", name: "Strip width", value: "1200", unit: "mm", role: "derived" },
    { symbol: "t", name: "Wall thickness", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "350", unit: "mm", role: "given" },
    { symbol: "h", name: "Overall depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Required bottom steel per metre run", value: "585.0", unit: "mm²/m", role: "derived" },
    { symbol: "f_{cu}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "q", name: "Applied bearing pressure", value: "150.00", unit: "kPa", role: "derived" },
    { symbol: "M", name: "Moment at the wall face", value: "15.188", unit: "kN·m/m", role: "derived" },
    { symbol: "U", name: "Governing utilisation (bearing)", value: "1.000", unit: "", role: "derived" },
  ],
  results: [
    { key: "B_prov", symbol: "B", label: "Strip width B", value: 1200.0, unit: "mm", classification: "result" },
    { key: "q_applied", symbol: "q", label: "Applied bearing pressure", value: 150.0, unit: "kPa", classification: "result" },
    { key: "M_face", symbol: "M", label: "Moment at the wall face", value: 15.188, unit: "kN·m/m", classification: "result" },
    { key: "A_s_req", symbol: "A_s", label: "Required bottom steel", value: 585.0, unit: "mm²/m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "One-way shear demand", value: 15.0, unit: "kN", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "One-way shear resistance", value: 133.9, unit: "kN", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 1.0, unit: "", classification: "result" },
  ],
  assumptions: [
    "continuous wall footing analysed per 1 m run — all quantities are per metre run unless stated",
    "concentric line load only — no moment, no eccentricity, no inclined load, no concentrated column load on the strip",
    "uniform bearing pressure over the whole base (rigid footing)",
    "footing self-weight not included in N_Ed — add it if it is material",
    "one design load N_Ed is used for both the width sizing and the RC design; strictly, BS 8110 sizes the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads (1.4G_k + 1.6Q_k)",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "no shear reinforcement in the footing — shear is carried by the concrete alone",
    "no punching (two-way shear) check — a continuous strip under a uniform line load has no two-way action",
    "design mode: strip width sized from N/q_allow and rounded up to the next 50 mm (minimum t + 100 mm)",
  ],
  steps: [
    {
      label: "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad \\gamma_m = 1.50",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_fcd",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
      expression: "f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\gamma_m = 1.05",
      substituted: "f_yd = 460/1.05 = 438.095 MPa  (0.95 f_y)",
      value: 438.095,
      unit: "MPa",
      formulaId: "bs8110_fyd",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Required strip width",
      expression: "B_{req} = \\dfrac{N_{Ed}}{q_{allow}}",
      substituted: "B_req = 180/150·1000 = 1200 mm; minimum 400 mm (50 mm past the wall each side) → B = 1200 mm (rounded up to the next 50 mm)",
      value: 1200.0,
      unit: "mm",
      formulaId: "strip_plan_size",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Applied bearing pressure",
      expression: "q = \\dfrac{N_{Ed}}{B}",
      substituted: "q = 180/1.200 = 150.00 kPa  (allowable 150 kPa → utilisation 1.000)",
      value: 150.0,
      unit: "kPa",
      formulaId: "strip_bearing_pressure",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Bending moment at the wall face",
      expression: "M = \\dfrac{q\\,l_c^{2}}{2},\\quad l_c = \\dfrac{B - t}{2}",
      substituted: "l_c = (1200−300)/2 = 450 mm → M = 150.00·0.450²/2 = 15.188 kN·m/m",
      value: 15.188,
      unit: "kN·m/m",
      formulaId: "strip_face_moment",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)",
      expression: "K = \\dfrac{M}{b\\,d^{2}\\,f_{cu}},\\quad z = d\\left[0.5 + \\sqrt{0.25 - \\dfrac{K}{0.9}}\\right] \\le 0.95d,\\quad A_s = \\dfrac{M}{f_{yd}\\,z}",
      substituted: "K = 0.0041 (K′ = 0.1558) → A_s = 104.3 mm²/m (z = 332.5 mm, x/d = 0.0108)",
      value: 104.3,
      unit: "mm²/m",
      formulaId: "strip_design_steel",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Minimum bottom steel (BS 8110-1 Table 3.25)",
      expression: "A_{s,min} = p\\,A_c,\\quad A_c = b\\,h",
      substituted: "p = 0.13% (f_y = 460) → A_s,min = 0.13%·1000·450 = 585.0 mm²/m",
      value: 585.0,
      unit: "mm²/m",
      formulaId: "bs8110_min_steel",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "One-way (beam) shear — critical section at d from the face",
      expression: "V_{Rd} = v_{Rd,c}\\,b\\,d",
      substituted: "l_v = l_c − d = 450 − 350 = 100 mm → V = 150.00·0.100 = 15.0 kN, V_{Rd} = 133.9 kN (100A_s/(b_v d) = 0.167 (≤ 3); (400/d)^(1/4) = 1.034; (f_cu/25)^(1/3) = 1.063; v_c = 0.3825 MPa)",
      value: 133.9,
      unit: "kN",
      formulaId: "bs8110_vc",
      citation: "BS 8110-1:1997, §3.11",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{q}{q_{allow}},\\ \\dfrac{V}{V_{Rd}},\\ \\dfrac{A_{s,req}}{A_{s,prov}}\\right)",
      substituted: "bearing 1.000;  one-way shear 0.112  → governing: bearing (1.000)",
      value: 1.0,
      unit: null,
      formulaId: "strip_bearing_pressure",
      citation: "BS 8110-1:1997, §3.11",
    },
  ],
  checks: [
    { name: "bearing_adequate", passed: true, detail: "applied pressure q = 150.00 kPa must not exceed q_allow = 150 kPa" },
    { name: "section_ductile", passed: true, detail: "x/d = 0.0108 must not exceed 0.5" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s,req = 585.0 mm²/m meets A_s,min = 585.0 mm²/m" },
    { name: "oneway_shear_adequate", passed: true, detail: "one-way shear V = 15.0 kN must not exceed V_Rd = 133.9 kN" },
  ],
  provenance: {
    moduleKey: "struct.strip_footing",
    moduleVersion: "0.1.0",
    formulaId: "strip_face_moment",
    formulaLatex: "M = \\dfrac{q\\,l_c^{2}}{2}",
    standard: "BS 8110-1:1997, §3.11",
  },
};

/**
 * Verifiable example: the same strip designed to EC2 (module
 * struct.strip_footing, code = "EC2") — BS EN 1992-1-1 for the RC design
 * (bending §6.1, one-way shear §6.2.2) with the design bearing resistance
 * under BS EN 1997-1 §6. The width and the moment are identical to the
 * BS 8110 example; the steel differs: the EC2 minimum (527.2 mm²/m)
 * governs over the 105.1 mm²/m the moment needs, and the one-way
 * resistance is set by v_min (156.1 kN). Every value is copied from the
 * engine's golden output.
 */
export const STRIP_FOOTING_EC2_EXAMPLE: WorkedExample = {
  title: "Strip footing design (EC2 / EC7)",
  summary:
    "The same 180 kN/m wall on the same 1200 mm strip, designed to Eurocode 2: the λ/η stress block sizes the flexure steel, the §9.2.1.1 minimum governs it, and the §6.2.2 concrete-alone resistance (floored by v_min) carries the one-way shear. Shown on the same strip as the BS 8110 example, so the two codes can be compared side by side.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC2 (BS EN 1992-1-1 + BS EN 1997-1)" },
    { label: "Wall line load N_Ed", value: "180 kN/m" },
    { label: "Design bearing resistance q_allow", value: "150 kPa" },
    { label: "Wall thickness t", value: "300 mm" },
    { label: "Effective depth d", value: "350 mm" },
    { label: "Overall depth h", value: "450 mm" },
    { label: "Concrete strength f_ck", value: "30 MPa" },
    { label: "Steel strength f_yk", value: "500 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1992-1-1 + BS EN 1997-1", unit: "", role: "given" },
    { symbol: "N_{Ed}", name: "Design wall line load", value: "180", unit: "kN/m", role: "given" },
    { symbol: "q_{allow}", name: "Design / allowable bearing pressure", value: "150", unit: "kPa", role: "given" },
    { symbol: "B", name: "Strip width", value: "1200", unit: "mm", role: "derived" },
    { symbol: "t", name: "Wall thickness", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "350", unit: "mm", role: "given" },
    { symbol: "h", name: "Overall depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Required bottom steel per metre run", value: "527.2", unit: "mm²/m", role: "derived" },
    { symbol: "f_{ck}", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_{yk}", name: "Steel yield strength", value: "500", unit: "MPa", role: "given" },
    { symbol: "q", name: "Applied bearing pressure", value: "150.00", unit: "kPa", role: "derived" },
    { symbol: "M", name: "Moment at the wall face", value: "15.188", unit: "kN·m/m", role: "derived" },
    { symbol: "U", name: "Governing utilisation (bearing)", value: "1.000", unit: "", role: "derived" },
  ],
  results: [
    { key: "B_prov", symbol: "B", label: "Strip width B", value: 1200.0, unit: "mm", classification: "result" },
    { key: "q_applied", symbol: "q", label: "Applied bearing pressure", value: 150.0, unit: "kPa", classification: "result" },
    { key: "M_face", symbol: "M", label: "Moment at the wall face", value: 15.188, unit: "kN·m/m", classification: "result" },
    { key: "A_s_req", symbol: "A_s", label: "Required bottom steel", value: 527.2, unit: "mm²/m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "One-way shear demand", value: 15.0, unit: "kN", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "One-way shear resistance", value: 156.1, unit: "kN", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 1.0, unit: "", classification: "result" },
  ],
  assumptions: [
    "continuous wall footing analysed per 1 m run — all quantities are per metre run unless stated",
    "concentric line load only — no moment, no eccentricity, no inclined load, no concentrated column load on the strip",
    "uniform bearing pressure over the whole base (rigid footing)",
    "footing self-weight not included in N_Ed — add it if it is material",
    "one design load N_Ed is used for both the width sizing and the RC design; split service and factored loads where the code requires it",
    "EC2 rectangular concrete stress block; plane sections remain plane",
    "no shear reinforcement in the footing — shear is carried by the concrete alone",
    "no punching (two-way shear) check — a continuous strip under a uniform line load has no two-way action",
    "design mode: strip width sized from N/q_allow and rounded up to the next 50 mm (minimum t + 100 mm)",
  ],
  steps: [
    {
      label: "Design compressive strength of concrete",
      expression: "f_{cd} = \\dfrac{\\alpha_{cc}\\,f_{ck}}{\\gamma_c}",
      substituted: "f_cd = 0.85·30/1.5 = 17.000 MPa",
      value: 17.0,
      unit: "MPa",
      formulaId: "rc_fcd",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Design yield strength of reinforcement",
      expression: "f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}",
      substituted: "f_yd = 500/1.15 = 434.783 MPa",
      value: 434.783,
      unit: "MPa",
      formulaId: "rc_fyd",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Required strip width",
      expression: "B_{req} = \\dfrac{N_{Ed}}{q_{allow}}",
      substituted: "B_req = 180/150·1000 = 1200 mm; minimum 400 mm (50 mm past the wall each side) → B = 1200 mm (rounded up to the next 50 mm)",
      value: 1200.0,
      unit: "mm",
      formulaId: "strip_plan_size",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Applied bearing pressure",
      expression: "q = \\dfrac{N_{Ed}}{B}",
      substituted: "q = 180/1.200 = 150.00 kPa  (allowable 150 kPa → utilisation 1.000)",
      value: 150.0,
      unit: "kPa",
      formulaId: "strip_bearing_pressure",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Bending moment at the wall face",
      expression: "M = \\dfrac{q\\,l_c^{2}}{2},\\quad l_c = \\dfrac{B - t}{2}",
      substituted: "l_c = (1200−300)/2 = 450 mm → M = 150.00·0.450²/2 = 15.188 kN·m/m",
      value: 15.188,
      unit: "kN·m/m",
      formulaId: "strip_face_moment",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Required bottom steel (flexure, EC2 §6.1)",
      expression: "K = \\dfrac{M}{b\\,d^{2}\\,f_{ck}},\\quad z = \\min\\!\\left(d - \\tfrac{a}{2},\\, 0.95d\\right),\\quad A_s = \\dfrac{M}{f_{yd}\\,z}",
      substituted: "K = 0.0041 (K′ = 0.1673) → A_s = 105.1 mm²/m (z = 332.5 mm, x/d = 0.0096)",
      value: 105.1,
      unit: "mm²/m",
      formulaId: "strip_design_steel",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Minimum bottom steel (EC2 §9.2.1.1)",
      expression: "A_{s,min} = \\max\\!\\left(0.26\\dfrac{f_{ctm}}{f_{yk}},\\, 0.0013\\right) b\\,d",
      substituted: "f_ctm = 2.896 MPa → A_s,min = 527.2 mm²/m",
      value: 527.2,
      unit: "mm²/m",
      formulaId: "rc_min_steel",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "One-way (beam) shear — critical section at d from the face",
      expression: "V_{Rd} = v_{Rd,c}\\,b\\,d",
      substituted: "l_v = l_c − d = 450 − 350 = 100 mm → V = 150.00·0.100 = 15.0 kN, V_{Rd} = 156.1 kN (k = 1.756, ρ_l = 0.0015, v_Rd,c = 0.4461 MPa (v_min = 0.4461 MPa))",
      value: 156.1,
      unit: "kN",
      formulaId: "strip_oneway_shear",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{q}{q_{allow}},\\ \\dfrac{V}{V_{Rd}},\\ \\dfrac{A_{s,req}}{A_{s,prov}}\\right)",
      substituted: "bearing 1.000;  one-way shear 0.096  → governing: bearing (1.000)",
      value: 1.0,
      unit: null,
      formulaId: "strip_bearing_pressure",
      citation: "BS EN 1992-1-1:2004, §6.4",
    },
  ],
  checks: [
    { name: "bearing_adequate", passed: true, detail: "applied pressure q = 150.00 kPa must not exceed q_allow = 150 kPa" },
    { name: "section_ductile", passed: true, detail: "x/d = 0.0096 must not exceed 0.45" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s,req = 527.2 mm²/m meets A_s,min = 527.2 mm²/m" },
    { name: "oneway_shear_adequate", passed: true, detail: "one-way shear V = 15.0 kN must not exceed V_Rd = 156.1 kN" },
  ],
  provenance: {
    moduleKey: "struct.strip_footing",
    moduleVersion: "0.1.0",
    formulaId: "strip_face_moment",
    formulaLatex: "M = \\dfrac{q\\,l_c^{2}}{2}",
    standard: "BS EN 1992-1-1:2004, §6.4",
  },
};

/**
 * Verifiable example: the same strip designed to ACI 318 Chapter 13
 * (module struct.strip_footing, code = "ACI"). The Whitney block sizes the
 * flexure steel (115.1 mm²/m), the §13.3.3.2 minimum (0.0018·b·h =
 * 810.0 mm²/m for Grade 60) governs, and one-way shear uses Table
 * 22.5.5.1(a) with λ_s = 1.0 for footings (§13.2.6.2). Every value is
 * copied from the engine's golden output, so the three codes can be
 * compared side by side.
 */
export const STRIP_FOOTING_ACI_EXAMPLE: WorkedExample = {
  title: "Strip footing design (ACI 318 Ch. 13)",
  summary:
    "The same 180 kN/m wall on the same 1200 mm strip, designed to ACI 318 Chapter 13: the Whitney block sizes the flexure steel, the §13.3.3.2 minimum governs it, and one-way shear is checked at d from the face with φ = 0.75. Shown on the same strip as the BS 8110 and EC2 examples, so the three codes can be compared side by side.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318-19" },
    { label: "Wall line load N_Ed", value: "180 kN/m" },
    { label: "Allowable bearing pressure q_allow", value: "150 kPa" },
    { label: "Wall thickness t", value: "300 mm" },
    { label: "Effective depth d", value: "350 mm" },
    { label: "Overall depth h", value: "450 mm" },
    { label: "Concrete strength f′_c", value: "30 MPa" },
    { label: "Steel strength f_y", value: "420 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ACI 318", unit: "", role: "given" },
    { symbol: "N_{Ed}", name: "Design wall line load", value: "180", unit: "kN/m", role: "given" },
    { symbol: "q_{allow}", name: "Design / allowable bearing pressure", value: "150", unit: "kPa", role: "given" },
    { symbol: "B", name: "Strip width", value: "1200", unit: "mm", role: "derived" },
    { symbol: "t", name: "Wall thickness", value: "300", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth", value: "350", unit: "mm", role: "given" },
    { symbol: "h", name: "Overall depth", value: "450", unit: "mm", role: "given" },
    { symbol: "A_s", name: "Required bottom steel per metre run", value: "810.0", unit: "mm²/m", role: "derived" },
    { symbol: "f'_c", name: "Concrete strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "420", unit: "MPa", role: "given" },
    { symbol: "q", name: "Applied bearing pressure", value: "150.00", unit: "kPa", role: "derived" },
    { symbol: "M", name: "Moment at the wall face", value: "15.188", unit: "kN·m/m", role: "derived" },
    { symbol: "U", name: "Governing utilisation (bearing)", value: "1.000", unit: "", role: "derived" },
  ],
  results: [
    { key: "B_prov", symbol: "B", label: "Strip width B", value: 1200.0, unit: "mm", classification: "result" },
    { key: "q_applied", symbol: "q", label: "Applied bearing pressure", value: 150.0, unit: "kPa", classification: "result" },
    { key: "M_face", symbol: "M", label: "Moment at the wall face", value: 15.188, unit: "kN·m/m", classification: "result" },
    { key: "A_s_req", symbol: "A_s", label: "Required bottom steel", value: 810.0, unit: "mm²/m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "One-way shear demand", value: 15.0, unit: "kN", classification: "result" },
    { key: "V_Rd", symbol: "\\phi V_c", label: "One-way shear resistance", value: 244.4, unit: "kN", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 1.0, unit: "", classification: "result" },
  ],
  assumptions: [
    "continuous wall footing analysed per 1 m run — all quantities are per metre run unless stated",
    "concentric line load only — no moment, no eccentricity, no inclined load, no concentrated column load on the strip",
    "uniform bearing pressure over the whole base (rigid footing)",
    "footing self-weight not included in N_Ed — add it if it is material",
    "one design load N_Ed is used for both the width sizing and the RC design; split service and factored loads where the code requires it",
    "ACI 318 Whitney stress block; plane sections remain plane",
    "no shear reinforcement in the footing — shear is carried by the concrete alone",
    "no punching (two-way shear) check — a continuous strip under a uniform line load has no two-way action",
    "design mode: strip width sized from N/q_allow and rounded up to the next 50 mm (minimum t + 100 mm)",
  ],
  steps: [
    {
      label: "Whitney stress-block factor (ACI 318 §22.2.2.4)",
      expression: "\\beta_1,\\quad \\sigma = 0.85\\,f'_c",
      substituted: "f'_c = 30 MPa → β₁ = 0.8357;  0.85 f'_c = 25.500 MPa",
      value: 0.8357,
      unit: null,
      formulaId: "aci_beta1",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Required strip width",
      expression: "B_{req} = \\dfrac{N_{Ed}}{q_{allow}}",
      substituted: "B_req = 180/150·1000 = 1200 mm; minimum 400 mm (50 mm past the wall each side) → B = 1200 mm (rounded up to the next 50 mm)",
      value: 1200.0,
      unit: "mm",
      formulaId: "strip_plan_size",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Applied bearing pressure",
      expression: "q = \\dfrac{N_{Ed}}{B}",
      substituted: "q = 180/1.200 = 150.00 kPa  (allowable 150 kPa → utilisation 1.000)",
      value: 150.0,
      unit: "kPa",
      formulaId: "strip_bearing_pressure",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Bending moment at the wall face",
      expression: "M = \\dfrac{q\\,l_c^{2}}{2},\\quad l_c = \\dfrac{B - t}{2}",
      substituted: "l_c = (1200−300)/2 = 450 mm → M = 150.00·0.450²/2 = 15.188 kN·m/m",
      value: 15.188,
      unit: "kN·m/m",
      formulaId: "strip_face_moment",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Required bottom steel (flexure, Whitney block)",
      expression: "R_n = \\dfrac{M}{\\phi\\,b\\,d^{2}},\\quad \\rho = \\dfrac{0.85 f'_c}{f_y}\\left(1-\\sqrt{1-\\dfrac{2 R_n}{0.85 f'_c}}\\right),\\quad A_s = \\rho\\,b\\,d",
      substituted: "R_n = 0.1378 MPa → A_s = 115.1 mm²/m (z = 349.1 mm)",
      value: 115.1,
      unit: "mm²/m",
      formulaId: "strip_design_steel",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Minimum bottom steel (ACI 318 §13.3.3.2, Table 24.4.3.2)",
      expression: "A_{s,min} = \\rho_{min}\\,b\\,h",
      substituted: "ρ_min = 0.0018 (Grade 60 — 0.0018 for f_y ≥ 420 MPa, 0.0020 below) → A_s,min = 0.0018·1000·450 = 810.0 mm²/m",
      value: 810.0,
      unit: "mm²/m",
      formulaId: "aci_min_footing_steel",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "One-way (beam) shear — critical section at d from the face",
      expression: "\\phi V_c = \\phi\\cdot 0.17\\lambda_s\\lambda\\sqrt{f'_c}\\,b\\,d",
      substituted: "l_v = l_c − d = 450 − 350 = 100 mm → V = 150.00·0.100 = 15.0 kN, φ V_c = 244.4 kN (v_c = 0.17λ_sλ√f'_c = 0.17·1.0·1.0·√30 = 0.9311 MPa; φV_c with φ = 0.75)",
      value: 244.4,
      unit: "kN",
      formulaId: "strip_oneway_shear",
      citation: "ACI 318-19, Ch. 13",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{q}{q_{allow}},\\ \\dfrac{V}{V_{Rd}},\\ \\dfrac{A_{s,req}}{A_{s,prov}}\\right)",
      substituted: "bearing 1.000;  one-way shear 0.061  → governing: bearing (1.000)",
      value: 1.0,
      unit: null,
      formulaId: "strip_bearing_pressure",
      citation: "ACI 318-19, Ch. 13",
    },
  ],
  checks: [
    { name: "bearing_adequate", passed: true, detail: "applied pressure q = 150.00 kPa must not exceed q_allow = 150 kPa" },
    { name: "tension_controlled", passed: true, detail: "ε_t = 0.4598 ≥ 0.005 (tension-controlled, φ = 0.90)" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s,req = 810.0 mm²/m meets A_s,min = 810.0 mm²/m" },
    { name: "oneway_shear_adequate", passed: true, detail: "one-way shear V = 15.0 kN must not exceed V_Rd = 244.4 kN" },
  ],
  provenance: {
    moduleKey: "struct.strip_footing",
    moduleVersion: "0.1.0",
    formulaId: "strip_face_moment",
    formulaLatex: "M = \\dfrac{q\\,l_c^{2}}{2}",
    standard: "ACI 318-19, Ch. 13",
  },
};
