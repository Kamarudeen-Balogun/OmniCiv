import type { WorkedExample } from "./types";

/**
 * Verifiable example: design of a two-way spanning solid RC slab by the
 * BS 8110-1:1997 coefficient tables (module struct.rc_slab_two_way, BS 8110
 * ONLY — EC2 and ACI 318 do not codify two-way moments the same way).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_rc_slab_two_way.py) so the fallback shows
 * exactly what the live engine returns for the same panel.
 *
 * Golden panel (interior — four edges continuous, BS 8110, f_cu = 30 MPa,
 * f_y = 460 MPa): 5000 × 5000 mm, w_Ed = 20 kN/m² (total, including
 * self-weight), d = 150 mm, h = 175 mm, ly/lx = 1.000
 *   Table 3.14 coefficients: β_sx,neg 0.031, β_sx,pos 0.024,
 *   β_sy,neg 0.032, β_sy,pos 0.024
 *   n·l_x² = 500 kN·m/m → m_sx,sup 15.5, m_sx,span 12.0,
 *   m_sy,sup 16.0, m_sy,span 12.0 kN·m/m
 *   steel (f_yd = 460/1.15 = 400.000 MPa, z capped at 0.95d = 142.5 mm):
 *   A_sx 271.9, A_sy 280.7 mm²/m (flexure governs; minimum Table 3.25
 *   0.13%·1000·175 = 227.5 mm²/m)
 *   shear (Table 3.15): β_vx = β_vy = 0.33 → V_Ed = 33.0 kN/m;
 *   v_c,x = 0.4857 MPa → V_Rd,x = 72.9 kN/m
 *   deflection (§3.5.7, Tables 3.9/3.10): basic 26, f_s = 266.0 MPa,
 *   M/bd² = 0.5333 → MF = 1.7765 → allowable l_x/d = 46.19 vs actual
 *   33.33 (utilisation 0.722, governing); d_req = 127.2 mm (bisection
 *   root of l_x/d = 26·MF(d))
 *
 * Two published cross-checks are in the engine tests, not in this file:
 * a simply supported 4000 × 5000 mm panel whose moments (17.11 / 11.02
 * kN·m/m) match the published worked example exactly, and a two-adjacent-
 * edges 7200 × 9000 mm panel whose interpolated moments (63.3 / 47.0 /
 * 43.2 / 32.6 kN·m/m) sit ~4% below Brooker's rounded-up 1.3-column
 * values (66.2 / 48.9) — same Table 3.14, different between-table rule.
 * Both examples size steel with 0.87·f_y, as does this module (BS
 * 8110-1:1997, final amended text, Amd 3, 2005 — γ_m = 1.15); the
 * simply-supported panel's steels now match the published worked
 * example (285.6 / 197.6 mm²/m).
 */
export const RC_SLAB_TWO_WAY_EXAMPLE: WorkedExample = {
  title: "RC slab design — two-way slab, coefficient tables (BS 8110-1 §3.5.3)",
  summary:
    "Designs a two-way spanning solid RC slab to BS 8110-1:1997 §3.5.3 by the coefficient tables: the Table 3.14 bending moment coefficients for the panel's edge condition, linearly interpolated between the tabulated ly/lx ratios, give the midspan and support moments in both directions (m = β·n·l_x², middle strips only, no redistribution); the K-method sizes the steel per moment, Table 3.25 sets the minimum, Table 3.15 gives the shear, and §3.5.7 checks deflection by the span/effective-depth ratio on the shorter span. The deflection check governs the utilisation here, and the required depth (127.2 mm) is the bisection root of l_x/d = 26·MF(d).",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8110-1:1997" },
    { label: "Edge condition", value: "Interior panel — four edges continuous" },
    { label: "Short span l_x", value: "5000 mm" },
    { label: "Long span l_y", value: "5000 mm" },
    { label: "Total design load w_Ed (incl. self-weight)", value: "20 kN/m²" },
    { label: "Effective depth d", value: "150 mm" },
    { label: "Overall depth h", value: "175 mm" },
    { label: "Concrete cube strength f_cu", value: "30 MPa" },
    { label: "Steel strength f_y", value: "460 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8110-1", unit: "", role: "given" },
    { symbol: "panel", name: "Edge condition", value: "interior panel — four edges continuous", unit: "", role: "given" },
    { symbol: "l_x", name: "Effective span, short direction", value: "5000", unit: "mm", role: "given" },
    { symbol: "l_y", name: "Effective span, long direction", value: "5000", unit: "mm", role: "given" },
    { symbol: "l_y/l_x", name: "Span ratio", value: "1.000", unit: "", role: "derived" },
    { symbol: "n", name: "Total design load (incl. self-weight)", value: "20", unit: "kN/m²", role: "given" },
    { symbol: "d", name: "Effective depth (short-span steel)", value: "150", unit: "mm", role: "given" },
    { symbol: "h", name: "Overall depth", value: "175", unit: "mm", role: "given" },
    { symbol: "m_{sx,sup}", name: "Design support moment, short span (hogging)", value: "15.500", unit: "kN·m/m", role: "derived" },
    { symbol: "m_{sx,span}", name: "Design span moment, short span (sagging)", value: "12.000", unit: "kN·m/m", role: "derived" },
    { symbol: "m_{sy,sup}", name: "Design support moment, long span (hogging)", value: "16.000", unit: "kN·m/m", role: "derived" },
    { symbol: "m_{sy,span}", name: "Design span moment, long span (sagging)", value: "12.000", unit: "kN·m/m", role: "derived" },
    { symbol: "A_{sx,sup}", name: "Required top steel, short span (flexure)", value: "271.9", unit: "mm²/m", role: "derived" },
    { symbol: "A_{sx,span}", name: "Required bottom steel, short span (flexure)", value: "210.5", unit: "mm²/m", role: "derived" },
    { symbol: "A_{sy,sup}", name: "Required top steel, long span (flexure)", value: "280.7", unit: "mm²/m", role: "derived" },
    { symbol: "A_{sy,span}", name: "Required bottom steel, long span (flexure)", value: "210.5", unit: "mm²/m", role: "derived" },
    { symbol: "A_{sx}", name: "Required steel, short direction (governing)", value: "271.9", unit: "mm²/m", role: "derived" },
    { symbol: "A_{sy}", name: "Required steel, long direction (governing)", value: "280.7", unit: "mm²/m", role: "derived" },
    { symbol: "f_{cu}", name: "Concrete cube strength", value: "30", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "V_{Ed}", name: "Design shear (per metre, governing)", value: "33.0", unit: "kN/m", role: "derived" },
    { symbol: "d_{req}", name: "Required effective depth (flexure + deflection)", value: "127.2", unit: "mm", role: "derived" },
    { symbol: "U", name: "Governing utilisation (deflection)", value: "0.722", unit: "", role: "derived" },
  ],
  results: [
    { key: "M_sx_sup", symbol: "m_{sx,sup}", label: "Design support moment, short span", value: 15.5, unit: "kN·m/m", classification: "result" },
    { key: "M_sx_span", symbol: "m_{sx,span}", label: "Design span moment, short span", value: 12.0, unit: "kN·m/m", classification: "result" },
    { key: "M_sy_sup", symbol: "m_{sy,sup}", label: "Design support moment, long span", value: 16.0, unit: "kN·m/m", classification: "result" },
    { key: "M_sy_span", symbol: "m_{sy,span}", label: "Design span moment, long span", value: 12.0, unit: "kN·m/m", classification: "result" },
    { key: "A_sx_req", symbol: "A_{sx}", label: "Required steel, short direction", value: 271.9, unit: "mm²/m", classification: "result" },
    { key: "A_sy_req", symbol: "A_{sy}", label: "Required steel, long direction", value: 280.7, unit: "mm²/m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "Design shear", value: 33.0, unit: "kN/m", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 72.9, unit: "kN/m", classification: "result" },
    { key: "d_req", symbol: "d_{req}", label: "Required effective depth", value: 127.2, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.722, unit: "", classification: "result" },
  ],
  assumptions: [
    "two-way slab by the BS 8110-1:1997 coefficient tables (Table 3.14 for moments, Table 3.15 for shear); coefficients linearly interpolated between the tabulated ly/lx ratios",
    "the design load w_Ed is the total design load including the slab self-weight — the module does not add self-weight",
    "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
    "moments apply to the middle strips only (§3.5.3.5: middle strip 3/4 of the width, each edge strip 1/8) and no redistribution is made",
    "no shear reinforcement in the slab — shear is carried by the concrete alone",
    "shear is checked at the support (conservative — no deduction for the load within d of the support)",
    "rectangular panel supported on four sides under a uniformly distributed load; corners prevented from lifting, provision for torsion (Table 3.14)",
    "for continuous panels, the §3.5.3.5 conditions are assumed: loads on adjacent panels approximately the same, and adjacent spans approximately the same",
    "the long-span steel is sized at the same effective depth d as the short-span steel — in a real slab the inner-layer bars sit one bar diameter lower, so supply dy (the inner-layer depth) when the long direction governs",
  ],
  // Limitations, copied verbatim from the engine output for this panel
  // (the engine's golden test asserts them) — they render in the chat
  // card and on the analysis page with their table mentions linked.
  limitations: [
    "EC2 two-way design is outside this module (EN 1992-1-1 has no coefficient table for two-way slabs); the ACI 318 Direct Design Method (§8.10) lives in the sibling struct.rc_slab_ddm",
    "§3.5.3.6 adjustment of support moments where adjacent panels have unequal conditions is not applied",
    "torsion reinforcement (§3.5.3.5 rules 5–7) is not computed — provide it at corners as the rules require (full at a corner simply supported on both meeting edges, half at a corner continuous over one edge only, none where continuous over both)",
    "edge-strip steel beyond the Table 3.25 minimum is not computed",
    "pattern loading, holes/openings, concentrated loads, prestressing and moment redistribution are outside this module",
  ],
  steps: [
    {
      label: "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
      expression: "\\sigma = \\dfrac{0.67\\,f_{cu}}{\\gamma_m},\\quad \\gamma_m = 1.50",
      substituted: "σ = 0.67·30/1.50 = 13.400 MPa",
      value: 13.4,
      unit: "MPa",
      formulaId: "bs8110_fcd",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
      expression: "f_{yd} = \\dfrac{f_y}{\\gamma_m},\\quad \\gamma_m = 1.15",
      substituted: "f_yd = 460/1.15 = 400.000 MPa  (0.87 f_y)",
      value: 400.0,
      unit: "MPa",
      formulaId: "bs8110_fyd",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Moment coefficients (BS 8110-1 Table 3.14, §3.5.3.4)",
      expression: "m_{sx} = \\beta_{sx}\\,n\\,l_x^{2},\\quad m_{sy} = \\beta_{sy}\\,n\\,l_x^{2}",
      substituted: "interior panel — four edges continuous, ly/lx = 5000/5000 = 1.000 → β_sx,neg = 0.0310; β_sx,pos = 0.0240; β_sy,neg = 0.0320; β_sy,pos = 0.0240 (linearly interpolated between the tabulated ratios; corners prevented from lifting, provision for torsion)",
      value: 0.031,
      unit: null,
      formulaId: "slab_twoway_moments",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Design moments per unit width (BS 8110-1 §3.5.3.4, eqs 14–15)",
      expression: "m_{sx} = \\beta_{sx}\\,n\\,l_x^{2},\\quad m_{sy} = \\beta_{sy}\\,n\\,l_x^{2}",
      substituted: "n·l_x² = 20·5² = 500.000 kN·m/m:  m_sx,sup = 15.500, m_sx,span = 12.000, m_sy,sup = 16.000, m_sy,span = 12.000 kN·m/m (middle strips only, §3.5.3.5; no redistribution)",
      value: 16.0,
      unit: "kN·m/m",
      formulaId: "slab_twoway_moments",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Required steel per moment (flexure, BS 8110-1 §3.4.4.4)",
      expression: "K = \\dfrac{M}{b\\,d^{2}\\,f_{cu}},\\quad z = d\\left[0.5 + \\sqrt{0.25 - \\dfrac{K}{0.9}}\\right] \\le 0.95d,\\quad A_s = \\dfrac{M}{f_{yd}\\,z}",
      substituted: "x-support: K = 0.0230 → A_s = 271.9 mm²/m (z = 142.5 mm);  x-span: K = 0.0178 → A_s = 210.5 mm²/m (z = 142.5 mm);  y-support: K = 0.0237 → A_s = 280.7 mm²/m (z = 142.5 mm) (d_y = 150 mm);  y-span: K = 0.0178 → A_s = 210.5 mm²/m (z = 142.5 mm) (d_y = 150 mm)",
      value: 280.7,
      unit: "mm²/m",
      formulaId: "slab_twoway_steel",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Minimum main steel (BS 8110-1 Table 3.25)",
      expression: "A_{s,min} = p\\,A_c,\\quad A_c = b\\,h",
      substituted: "p = 0.13% (f_y = 460) → A_s,min = 0.13%·1000·175 = 227.5 mm²/m (each direction)",
      value: 227.5,
      unit: "mm²/m",
      formulaId: "bs8110_min_steel",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Shear (BS 8110-1 Table 3.15, §3.5.3.7)",
      expression: "V_{sx} = \\beta_{vx}\\,n\\,l_x,\\quad V_{sy} = \\beta_{vy}\\,n\\,l_x,\\quad V_{Rd} = v_c\\,b\\,d",
      substituted: "β_vx = 0.33, β_vy = 0.33 → V_sx = 33.0 kN/m, V_sy = 33.0 kN/m;  v_c,x = 0.4857 MPa (100A_s/(b_v d) = 0.181) → V_Rd,x = 72.9 kN/m;  v_c,y = 0.4909 MPa (100A_s/(b_v d) = 0.187) → V_Rd,y = 73.6 kN/m;  governing: x (short span) (shear taken at the support — conservative, no deduction for the load within d of the support)",
      value: 33.0,
      unit: "kN/m",
      formulaId: "slab_twoway_shear",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Deflection — span/effective-depth ratio (BS 8110-1 §3.5.7, Tables 3.9/3.10)",
      expression: "\\dfrac{l_x}{d} \\le \\text{basic} \\times MF,\\quad MF = 0.55 + \\dfrac{477 - f_s}{120\\,(0.9 + M/bd^{2})} \\le 2.0",
      substituted: "basic ratio = 26 (continuous edge present); f_s = (5/8)·460·(A_s,req/A_s,prov) = 266.0 MPa; M/bd² = 0.5333 N/mm² → MF = 1.7765 → allowable l_x/d = 46.19 vs actual 33.33 (ratio on the shorter span, §3.5.7)",
      value: 46.19,
      unit: null,
      formulaId: "slab_twoway_deflection",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Required effective depth",
      expression: "d_{req} = \\max(d_{req,flex},\\, d_{req,defl})",
      substituted: "d_req,flex = 58.5 mm; d_req,defl = 127.2 mm → d_req = 127.2 mm vs d = 150 mm",
      value: 127.2,
      unit: "mm",
      formulaId: "slab_twoway_d_req",
      citation: "BS 8110-1:1997, §3.5.3",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{V_{Ed}}{V_{Rd}},\\ \\dfrac{l_x/d}{(l_x/d)_{allow}},\\ \\dfrac{K}{K'}\\right)",
      substituted: "shear 0.453;  deflection 0.722;  flexure (K/K′) 0.152  → governing: deflection (0.722)",
      value: 0.722,
      unit: null,
      formulaId: "slab_twoway_moments",
      citation: "BS 8110-1:1997, §3.5.3",
    },
  ],
  plot: {
    kind: "slab_twoway",
    code: "BS8110",
    edge: "interior",
    lx: 5000.0,
    ly: 5000.0,
    d: 150.0,
    dy: 150.0,
    h: 175.0,
    unit: "mm",
    mSxSup: 15.5,
    mSxSpan: 12.0,
    mSySup: 16.0,
    mSySpan: 12.0,
    asxReq: 271.9,
    asyReq: 280.7,
    vEd: 33.0,
    vRd: 72.9,
    dReq: 127.2,
    utilisation: 0.722,
  },
  checks: [
    { name: "section_ductile", passed: true, detail: "x/d = 0.0621 must not exceed 0.5" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s,req = 280.7 mm²/m meets A_s,min = 227.5 mm²/m" },
    { name: "shear_adequate", passed: true, detail: "shear V_Ed = 33.0 kN/m must not exceed V_Rd = 72.9 kN/m" },
    { name: "deflection_adequate", passed: true, detail: "span/effective-depth l_x/d = 33.33 must not exceed 46.19" },
  ],
  provenance: {
    moduleKey: "struct.rc_slab_two_way",
    moduleVersion: "0.1.0",
    formulaId: "slab_twoway_moments",
    formulaLatex: "m_{sx} = \\beta_{sx}\\,n\\,l_x^{2},\\quad m_{sy} = \\beta_{sy}\\,n\\,l_x^{2}",
    standard: "BS 8110-1:1997, §3.5.3",
  },
};
