import type { WorkedExample } from "./types";

/**
 * Verifiable example: check of a hot-rolled I-section steel beam under a
 * uniformly distributed vertical load (module struct.steel_beam,
 * BS 5950-1:2000 §4.2/§4.3.6 — the default). Every value below is copied
 * from the engine's golden test (services/compute/tests/test_steel_beam.py)
 * so the fallback shows exactly what the live engine returns for the same
 * beam.
 *
 * Golden beam (BS 5950, S275, p_y = 275 MPa): UB 457×191×67 (published
 * properties, BS 4-1 / Blue Book) — D = 453.4, b_f = 189.9, t_f = 12.7,
 * t_w = 8.5, r = 10.2, d = 407.6 mm, A = 85.5 cm², I_x = 29380 cm⁴,
 * I_y = 1452 cm⁴, Z_x = 1296 cm³, S_x = 1471 cm³, r_y = 4.12 cm,
 * J = 37.1 cm⁴, C_w = 0.705 dm⁶ — simply supported, span L = 6000 mm,
 * unrestrained length L_b = 6000 mm, w_Ed = 30 kN/m (total, including
 * self-weight), w_SLS = 20 kN/m
 *   M_Ed = wL²/8 = 135.000 kN·m;  V_Ed = wL/2 = 90.0 kN
 *   class 1 (flange b/T = 7.14 < 9; web d/t = 47.95 < 80)
 *   P_v = 0.6·275·(8.5·453.4)/10³ = 635.9 kN (low shear)
 *   M_c = 275·1471·10³/10⁶ = 404.5 kN·m (cap 1.2·p_y·Z = 427.7)
 *   LTB: λ = 145.63, x = 35.70, v = 0.8595, λ_LT = 112.7,
 *   p_b = 105.2 MPa (Annex B.2.1 Perry–Robertson), M_b = 154.8 kN·m,
 *   m_LT = 0.925 (Table 18) → M_b/m_LT = 167.3 kN·m
 *   (LTB utilisation 0.807, governing)
 *   δ = 5/384·20·6000⁴/(205000·29380·10⁴) = 5.604 mm (0.336)
 *   S_req = 490909 mm³; I_req = 98.78·10⁶ mm⁴
 */
export const STEEL_BEAM_EXAMPLE: WorkedExample = {
  title: "Steel beam check — UB 457×191×67 (BS 5950-1 §4.2/§4.3.6)",
  summary:
    "Checks a UB 457×191×67 in S275 under 30 kN/m on a 6 m simply supported span to BS 5950-1:2000: the class 1 section, the §4.2.5 moment capacity (404.5 kN·m), the §4.2.3 shear capacity (635.9 kN) and the §4.3.6 lateral-torsional buckling resistance (167.3 kN·m, from the Annex B.2.1 Perry–Robertson p_b over the Table 18 m_LT). Lateral-torsional buckling governs the utilisation at 0.807 — the beam carries the load, but only just over three-quarters of the way to its buckling limit.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 5950-1:2000" },
    { label: "Support condition", value: "Simply supported" },
    { label: "Span L", value: "6000 mm" },
    { label: "Unrestrained length L_b", value: "6000 mm" },
    { label: "Total design load w_Ed (incl. self-weight)", value: "30 kN/m" },
    { label: "Service load w_SLS", value: "20 kN/m" },
    { label: "Section", value: "UB 457×191×67 — D 453.4, b_f 189.9, t_f 12.7, t_w 8.5, r 10.2 mm" },
    { label: "Section properties", value: "A 8550 mm², I_x 29380 cm⁴, I_y 1452 cm⁴, Z_x 1296 cm³, S_x 1471 cm³, r_y 41.2 mm, J 37.1 cm⁴, C_w 0.705 dm⁶" },
    { label: "Steel design strength p_y", value: "275 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 5950-1", unit: "", role: "given" },
    { symbol: "support", name: "Support condition", value: "simply supported", unit: "", role: "given" },
    { symbol: "L", name: "Span", value: "6000", unit: "mm", role: "given" },
    { symbol: "L_b", name: "Unrestrained length (LTB)", value: "6000", unit: "mm", role: "given" },
    { symbol: "w_{Ed}", name: "Total design load (incl. self-weight)", value: "30", unit: "kN/m", role: "given" },
    { symbol: "section", name: "Section", value: "453.4 × 189.9 mm, t_f 12.7, t_w 8.5 (class 1)", unit: "", role: "given" },
    { symbol: "S_x", name: "Plastic section modulus", value: "1471000", unit: "mm³", role: "given" },
    { symbol: "Z_x", name: "Elastic section modulus", value: "1296000", unit: "mm³", role: "given" },
    { symbol: "I_x", name: "Second moment of area (major axis)", value: "293800000", unit: "mm⁴", role: "given" },
    { symbol: "M_{Ed}", name: "Design moment", value: "135.000", unit: "kN·m", role: "derived" },
    { symbol: "V_{Ed}", name: "Design shear", value: "90.000", unit: "kN", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment resistance", value: "404.5", unit: "kN·m", role: "derived" },
    { symbol: "M_{b,Rd}", name: "Lateral-torsional buckling resistance", value: "167.3", unit: "kN·m", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "635.9", unit: "kN", role: "derived" },
    { symbol: "U", name: "Governing utilisation (lateral-torsional buckling)", value: "0.807", unit: "", role: "derived" },
  ],
  results: [
    { key: "M_Ed", symbol: "M_{Ed}", label: "Design moment", value: 135.0, unit: "kN·m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "Design shear", value: 90.0, unit: "kN", classification: "result" },
    { key: "M_Rd", symbol: "M_{Rd}", label: "Moment resistance", value: 404.5, unit: "kN·m", classification: "result" },
    { key: "M_b_Rd", symbol: "M_{b,Rd}", label: "Lateral-torsional buckling resistance", value: 167.3, unit: "kN·m", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 635.9, unit: "kN", classification: "result" },
    { key: "S_req", symbol: "S_{req}", label: "Required plastic section modulus", value: 490909, unit: "mm³", classification: "result" },
    { key: "I_req", symbol: "I_{req}", label: "Required second moment of area", value: 98780488, unit: "mm⁴", classification: "result" },
    { key: "delta", symbol: "\\delta", label: "Deflection", value: 5.604, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.807, unit: "", classification: "result" },
  ],
  assumptions: [
    "hot-rolled I-section beam under a uniformly distributed vertical load; moments and shear from elastic analysis of the stated single-span support condition",
    "the design load w_Ed is the total design load including the beam self-weight — the module does not add it",
    "BS 5950-1:2000 §4.2/§4.3.6; p_y is the Table 9 design strength for the section thickness, supplied as fy",
    "section properties are the published values typed in by the user — no section database is used",
    "the compression flange is taken as restrained only where the user says so (restrained); otherwise the full unrestrained length L_b is used for LTB",
    "class 3 moment capacity uses the conservative M_c = p_y·Z (the §3.5.6.2 effective modulus S_eff is not computed)",
  ],
  steps: [
    {
      label: "Design moment and shear (elastic analysis, single span)",
      expression: "M = c\\,w\\,L^{2},\\quad V = c_V\\,w\\,L",
      substituted: "simply supported, L = 6 m, w_Ed = 30 kN/m:  M_span = 0.1250·30·6² = 135.000 kN·m;  M_sup = 0.0000·30·6² = 0.000 kN·m;  V_Ed = 0.500·30·6 = 90.000 kN",
      value: 135.0,
      unit: "kN·m",
      formulaId: "sb_moments",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Required plastic section modulus (cross-section level — LTB not included)",
      expression: "S_{req} = \\dfrac{M_{Ed}}{p_y}",
      substituted: "S_req = 135.000·10⁶/275 = 490909 mm³",
      value: 490909,
      unit: "mm³",
      formulaId: "sb_s_req",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
      note: "S_req sizes the cross-section only. A section picked from S_req must be re-run in check mode — lateral-torsional buckling can still govern.",
    },
    {
      label: "Required second moment of area (deflection)",
      expression: "I_{req} = \\dfrac{k\\,w_{SLS}\\,L^{3}\\,(\\text{limit})}{E}",
      substituted: "I_req = 0.01302·20·6000³·360/205000 = 9.878e+07 mm⁴",
      value: 98780488,
      unit: "mm⁴",
      formulaId: "sb_i_req",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Section classification (BS 5950-1 Table 11)",
      expression: "\\varepsilon = \\sqrt{\\dfrac{275}{p_y}},\\quad \\dfrac{b}{T} \\le 9/10/15\\varepsilon,\\quad \\dfrac{d}{t} \\le 80/100/120\\varepsilon",
      substituted: "ε = √(275/275) = 1.0000; flange b/T = 90.7/12.7 = 7.14 (class 1); web d/t = 407.6/8.5 = 47.95 (class 1) → section class 1",
      value: 1,
      unit: null,
      formulaId: "sb_bs5950_class",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Shear capacity (BS 5950-1 §4.2.3)",
      expression: "P_v = 0.6\\,p_y\\,A_v,\\quad A_v = t\\,D",
      substituted: "A_v = 8.5·453.4 = 3854 mm² → P_v = 0.6·275·3854/10³ = 635.9 kN vs V_Ed = 90.0 kN",
      value: 635.9,
      unit: "kN",
      formulaId: "sb_bs5950_shear",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Moment capacity (BS 5950-1 §4.2.5)",
      expression: "M_c = p_y\\,S",
      substituted: "low shear (V_Ed = 90.0 ≤ 0.6·P_v = 381.5 kN): M_c = 275·1471000/10⁶ = 404.5 kN·m; capped at 1.2·p_y·Z = 427.7 kN·m",
      value: 404.5,
      unit: "kN·m",
      formulaId: "sb_bs5950_mc",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Lateral-torsional buckling (BS 5950-1 §4.3.6, Annex B.2.1)",
      expression: "\\lambda_{LT} = u\\,v\\,\\lambda\\sqrt{\\beta_w},\\quad p_b = \\dfrac{p_E\\,p_y}{\\phi_{LT} + \\sqrt{\\phi_{LT}^{2} - p_E\\,p_y}},\\quad M_b = \\dfrac{p_b\\,S_x}{m_{LT}}",
      substituted: "L_E = 1·6000 = 6000 mm; λ = 6000/41.2 = 145.63; x = D/T = 453.4/12.7 = 35.70; v = [1 + 0.05·(145.63/35.70)²]^(−1/4) = 0.8595; β_w = 1.0000 → λ_LT = 0.9·0.8595·145.63·√1.0000 = 112.7. p_E = π²·205000/112.7² = 159.4 MPa; η_LT = 7.0·(112.7 − 34.3)/1000 = 0.5484; φ_LT = (275 + (1 + 0.5484)·159.4)/2 = 260.9 → p_b = 159.4·275/(260.9 + √(260.9² − 159.4·275)) = 105.2 MPa. M_b = 105.2·1471000/10⁶ = 154.8 kN·m. Table 18 general case: m_LT = 0.2 + (0.15·0.0938 + 0.5·0.1250 + 0.15·0.0938)/0.1250 = 0.925 (≥ 0.44) → M_b/m_LT = 154.8/0.925 = 167.3 kN·m",
      value: 167.3,
      unit: "kN·m",
      formulaId: "sb_bs5950_ltb",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
    {
      label: "Deflection",
      expression: "\\delta = \\dfrac{k\\,w_{SLS}\\,L^{4}}{E\\,I_x} \\le \\dfrac{L}{\\text{limit}}",
      substituted: "δ = 0.01302·20·6000⁴/(205000·2.938e+08) = 5.604 mm vs L/360 = 16.67 mm",
      value: 5.604,
      unit: "mm",
      formulaId: "sb_deflection",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
      note: "BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code — the limit used here is the project input.",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{M_{Ed}}{M_{Rd}},\\ \\dfrac{M_{Ed}}{M_{b,Rd}},\\ \\dfrac{V_{Ed}}{V_{Rd}},\\ \\dfrac{\\delta}{\\delta_{lim}}\\right)",
      substituted: "flexure 0.334;  lateral-torsional buckling 0.807;  shear 0.142;  deflection 0.336  → governing: lateral-torsional buckling (0.807)",
      value: 0.807,
      unit: null,
      formulaId: "sb_moments",
      citation: "BS 5950-1:2000, §4.2/§4.3.6",
    },
  ],
  plot: {
    kind: "beam_diagram",
    length: 6.0,
    lengthUnit: "m",
    forceUnit: "kN",
    momentUnit: "kN\u00b7m",
    supports: [
      {
        position: 0.0,
        kind: "pin"
      },
      {
        position: 6.0,
        kind: "roller"
      }
    ],
    pointLoads: [],
    distributedLoads: [
      {
        start: 0.0,
        end: 6.0,
        wStart: 30.0,
        wEnd: 30.0
      }
    ],
    udl: null,
    appliedMoments: [],
    reactions: [
      {
        position: 0.0,
        value: 90.0,
        label: "R_A"
      },
      {
        position: 6.0,
        value: 90.0,
        label: "R_B"
      }
    ],
    shear: [
      {
        x: 0.0,
        v: 90.0
      },
      {
        x: 0.25,
        v: 82.5
      },
      {
        x: 0.5,
        v: 75.0
      },
      {
        x: 0.75,
        v: 67.5
      },
      {
        x: 1.0,
        v: 60.0
      },
      {
        x: 1.25,
        v: 52.5
      },
      {
        x: 1.5,
        v: 45.0
      },
      {
        x: 1.75,
        v: 37.5
      },
      {
        x: 2.0,
        v: 30.0
      },
      {
        x: 2.25,
        v: 22.5
      },
      {
        x: 2.5,
        v: 15.0
      },
      {
        x: 2.75,
        v: 7.5
      },
      {
        x: 3.0,
        v: 0.0
      },
      {
        x: 3.25,
        v: -7.5
      },
      {
        x: 3.5,
        v: -15.0
      },
      {
        x: 3.75,
        v: -22.5
      },
      {
        x: 4.0,
        v: -30.0
      },
      {
        x: 4.25,
        v: -37.5
      },
      {
        x: 4.5,
        v: -45.0
      },
      {
        x: 4.75,
        v: -52.5
      },
      {
        x: 5.0,
        v: -60.0
      },
      {
        x: 5.25,
        v: -67.5
      },
      {
        x: 5.5,
        v: -75.0
      },
      {
        x: 5.75,
        v: -82.5
      },
      {
        x: 6.0,
        v: -90.0
      }
    ],
    moment: [
      {
        x: 0.0,
        m: 0.0
      },
      {
        x: 0.25,
        m: 21.562
      },
      {
        x: 0.5,
        m: 41.25
      },
      {
        x: 0.75,
        m: 59.062
      },
      {
        x: 1.0,
        m: 75.0
      },
      {
        x: 1.25,
        m: 89.062
      },
      {
        x: 1.5,
        m: 101.25
      },
      {
        x: 1.75,
        m: 111.562
      },
      {
        x: 2.0,
        m: 120.0
      },
      {
        x: 2.25,
        m: 126.562
      },
      {
        x: 2.5,
        m: 131.25
      },
      {
        x: 2.75,
        m: 134.062
      },
      {
        x: 3.0,
        m: 135.0
      },
      {
        x: 3.25,
        m: 134.062
      },
      {
        x: 3.5,
        m: 131.25
      },
      {
        x: 3.75,
        m: 126.562
      },
      {
        x: 4.0,
        m: 120.0
      },
      {
        x: 4.25,
        m: 111.562
      },
      {
        x: 4.5,
        m: 101.25
      },
      {
        x: 4.75,
        m: 89.062
      },
      {
        x: 5.0,
        m: 75.0
      },
      {
        x: 5.25,
        m: 59.062
      },
      {
        x: 5.5,
        m: 41.25
      },
      {
        x: 5.75,
        m: 21.562
      },
      {
        x: 6.0,
        m: 0.0
      }
    ],
    maxMoment: {
      x: 3.0,
      m: 135.0
    },
    maxHogging: null,
    contraflexure: [],
    deflection: [
      {
        x: 0.0,
        y: 0.0
      },
      {
        x: 0.25,
        y: 0.745
      },
      {
        x: 0.5,
        y: 1.474
      },
      {
        x: 0.75,
        y: 2.176
      },
      {
        x: 1.0,
        y: 2.836
      },
      {
        x: 1.25,
        y: 3.445
      },
      {
        x: 1.5,
        y: 3.993
      },
      {
        x: 1.75,
        y: 4.47
      },
      {
        x: 2.0,
        y: 4.87
      },
      {
        x: 2.25,
        y: 5.188
      },
      {
        x: 2.5,
        y: 5.418
      },
      {
        x: 2.75,
        y: 5.557
      },
      {
        x: 3.0,
        y: 5.604
      },
      {
        x: 3.25,
        y: 5.557
      },
      {
        x: 3.5,
        y: 5.418
      },
      {
        x: 3.75,
        y: 5.188
      },
      {
        x: 4.0,
        y: 4.87
      },
      {
        x: 4.25,
        y: 4.47
      },
      {
        x: 4.5,
        y: 3.993
      },
      {
        x: 4.75,
        y: 3.445
      },
      {
        x: 5.0,
        y: 2.836
      },
      {
        x: 5.25,
        y: 2.176
      },
      {
        x: 5.5,
        y: 1.474
      },
      {
        x: 5.75,
        y: 0.745
      },
      {
        x: 6.0,
        y: 0.0
      }
    ],
    maxDeflection: {
      x: 3.0,
      y: 5.604
    },
    deflectionUnit: "mm"
  },
  checks: [
    { name: "section_class_ok", passed: true, detail: "section class 1 must be 1–3 (class 4 needs effective properties, BS 5950 §3.6)" },
    { name: "shear_buckling_ok", passed: true, detail: "web d/t = 48.0 ≤ 70.0 (70ε, rolled section) — no shear-buckling check needed (BS 5950-1 §4.2.3/§4.4.5)" },
    { name: "deflection_adequate", passed: true, detail: "deflection δ = 5.604 mm must not exceed L/360 = 16.67 mm" },
    { name: "flexure_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_Rd = 404.5 kN·m" },
    { name: "ltb_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_b,Rd = 167.3 kN·m" },
    { name: "shear_adequate", passed: true, detail: "demand V_Ed = 90.000 kN must not exceed V_Rd = 635.9 kN" },
  ],
  provenance: {
    moduleKey: "struct.steel_beam",
    moduleVersion: "0.1.0",
    formulaId: "sb_moments",
    formulaLatex: "M = \\dfrac{w\\,L^{2}}{8}",
    standard: "BS 5950-1:2000, §4.2/§4.3.6",
  },
};

/**
 * Verifiable example: the same beam checked to EC2 (module
 * struct.steel_beam, code = "EC3") — BS EN 1993-1-1 for the bending (§6.2.5),
 * shear (§6.2.6) and lateral-torsional buckling (§6.3.2.3, rolled sections,
 * special case, UK National Annex), with M_cr by NCCI SN003a-EN-EU. The
 * moment and shear demands are identical to the BS 5950 example; the
 * cross-section resistance is the same 404.5 kN·m, the shear resistance is
 * 649.9 kN, and the buckling resistance is 194.5 kN·m (χ_LT,mod capped at
 * 1/λ_LT², so M_b,Rd equals M_cr here). Every value is copied from the
 * engine's golden output, so the codes can be compared side by side.
 */
export const STEEL_BEAM_EC3_EXAMPLE: WorkedExample = {
  title: "Steel beam check — UB 457×191×67 (EC3 §6.3.2.3)",
  summary:
    "The same UB 457×191×67 in S275 under 30 kN/m on a 6 m simply supported span, checked to Eurocode 3: the class 1 section, the §6.2.5 bending resistance (404.5 kN·m), the §6.2.6 shear resistance (649.9 kN) and the §6.3.2.3 lateral-torsional buckling resistance (194.5 kN·m, from the SN003a elastic critical moment over the UK National Annex curve c). Lateral-torsional buckling governs the utilisation at 0.694 — the Eurocode gives this beam more room than BS 5950 does, because its buckling curve is less severe at this slenderness.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC3 (BS EN 1993-1-1)" },
    { label: "Support condition", value: "Simply supported" },
    { label: "Span L", value: "6000 mm" },
    { label: "Unrestrained length L_b", value: "6000 mm" },
    { label: "Total design load w_Ed (incl. self-weight)", value: "30 kN/m" },
    { label: "Service load w_SLS", value: "20 kN/m" },
    { label: "Section", value: "UB 457×191×67 — D 453.4, b_f 189.9, t_f 12.7, t_w 8.5, r 10.2 mm" },
    { label: "Section properties", value: "A 8550 mm², I_x 29380 cm⁴, I_y 1452 cm⁴, Z_x 1296 cm³, S_x 1471 cm³, r_y 41.2 mm, J 37.1 cm⁴, C_w 0.705 dm⁶" },
    { label: "Steel yield strength f_y", value: "275 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1993-1-1", unit: "", role: "given" },
    { symbol: "support", name: "Support condition", value: "simply supported", unit: "", role: "given" },
    { symbol: "L", name: "Span", value: "6000", unit: "mm", role: "given" },
    { symbol: "L_b", name: "Unrestrained length (LTB)", value: "6000", unit: "mm", role: "given" },
    { symbol: "w_{Ed}", name: "Total design load (incl. self-weight)", value: "30", unit: "kN/m", role: "given" },
    { symbol: "section", name: "Section", value: "453.4 × 189.9 mm, t_f 12.7, t_w 8.5 (class 1)", unit: "", role: "given" },
    { symbol: "S_x", name: "Plastic section modulus", value: "1471000", unit: "mm³", role: "given" },
    { symbol: "Z_x", name: "Elastic section modulus", value: "1296000", unit: "mm³", role: "given" },
    { symbol: "I_x", name: "Second moment of area (major axis)", value: "293800000", unit: "mm⁴", role: "given" },
    { symbol: "M_{Ed}", name: "Design moment", value: "135.000", unit: "kN·m", role: "derived" },
    { symbol: "V_{Ed}", name: "Design shear", value: "90.000", unit: "kN", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment resistance", value: "404.5", unit: "kN·m", role: "derived" },
    { symbol: "M_{b,Rd}", name: "Lateral-torsional buckling resistance", value: "194.5", unit: "kN·m", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "649.9", unit: "kN", role: "derived" },
    { symbol: "U", name: "Governing utilisation (lateral-torsional buckling)", value: "0.694", unit: "", role: "derived" },
  ],
  results: [
    { key: "M_Ed", symbol: "M_{Ed}", label: "Design moment", value: 135.0, unit: "kN·m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "Design shear", value: 90.0, unit: "kN", classification: "result" },
    { key: "M_Rd", symbol: "M_{Rd}", label: "Moment resistance", value: 404.5, unit: "kN·m", classification: "result" },
    { key: "M_b_Rd", symbol: "M_{b,Rd}", label: "Lateral-torsional buckling resistance", value: 194.5, unit: "kN·m", classification: "result" },
    { key: "V_Rd", symbol: "V_{Rd}", label: "Shear resistance", value: 649.9, unit: "kN", classification: "result" },
    { key: "S_req", symbol: "S_{req}", label: "Required plastic section modulus", value: 490909, unit: "mm³", classification: "result" },
    { key: "I_req", symbol: "I_{req}", label: "Required second moment of area", value: 96428571, unit: "mm⁴", classification: "result" },
    { key: "delta", symbol: "\\delta", label: "Deflection", value: 5.47, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.694, unit: "", classification: "result" },
  ],
  assumptions: [
    "hot-rolled I-section beam under a uniformly distributed vertical load; moments and shear from elastic analysis of the stated single-span support condition",
    "the design load w_Ed is the total design load including the beam self-weight — the module does not add it",
    "BS EN 1993-1-1 §§6.2/6.3.2 with the UK National Annex; M_cr by NCCI SN003a-EN-EU, load at the top flange",
    "section properties are the published values typed in by the user — no section database is used",
    "the compression flange is taken as restrained only where the user says so (restrained); otherwise the full unrestrained length L_b is used for LTB",
    "the high-shear reduction of §6.2.8 is applied to M_c,Rd and the same ratio to M_b,Rd (conservative — the code states the M_c,Rd reduction only)",
    "a class 3 web with class 1/2 flanges is treated as class 3 overall (no §5.5.2(11) effective-web refinement)",
  ],
  steps: [
    {
      label: "Design moment and shear (elastic analysis, single span)",
      expression: "M = c\\,w\\,L^{2},\\quad V = c_V\\,w\\,L",
      substituted: "simply supported, L = 6 m, w_Ed = 30 kN/m:  M_span = 0.1250·30·6² = 135.000 kN·m;  M_sup = 0.0000·30·6² = 0.000 kN·m;  V_Ed = 0.500·30·6 = 90.000 kN",
      value: 135.0,
      unit: "kN·m",
      formulaId: "sb_moments",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Required plastic section modulus (cross-section level — LTB not included)",
      expression: "S_{req} = \\dfrac{M_{Ed}\\,\\gamma_{M0}}{f_y}",
      substituted: "S_req = 135.000·10⁶·1/275 = 490909 mm³",
      value: 490909,
      unit: "mm³",
      formulaId: "sb_s_req",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
      note: "S_req sizes the cross-section only. A section picked from S_req must be re-run in check mode — lateral-torsional buckling can still govern.",
    },
    {
      label: "Required second moment of area (deflection)",
      expression: "I_{req} = \\dfrac{k\\,w_{SLS}\\,L^{3}\\,(\\text{limit})}{E}",
      substituted: "I_req = 0.01302·20·6000³·360/210000 = 9.643e+07 mm⁴",
      value: 96428571,
      unit: "mm⁴",
      formulaId: "sb_i_req",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Section classification (EC3 Table 5.2)",
      expression: "\\varepsilon = \\sqrt{\\dfrac{235}{f_y}},\\quad \\dfrac{c}{t_f} \\le 9/10/14\\varepsilon,\\quad \\dfrac{c}{t_w} \\le 72/83/124\\varepsilon",
      substituted: "ε = √(235/275) = 0.9244; flange c/t_f = 80.5/12.7 = 6.34 (class 1); web c/t_w = 407.6/8.5 = 47.95 (class 1) → section class 1",
      value: 1,
      unit: null,
      formulaId: "sb_ec3_class",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Bending resistance (EC3 §6.2.5)",
      expression: "M_{c,Rd} = \\dfrac{W_{pl}\\,f_y}{\\gamma_{M0}}\\ \\text{(class 1/2)},\\quad M_{c,Rd} = \\dfrac{W_{el,min}\\,f_y}{\\gamma_{M0}}\\ \\text{(class 3)}",
      substituted: "W_pl = 1471000 mm³ → M_c,Rd = 1471000·275/1/10⁶ = 404.5 kN·m",
      value: 404.5,
      unit: "kN·m",
      formulaId: "sb_ec3_mc",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Shear resistance (EC3 §6.2.6)",
      expression: "V_{pl,Rd} = \\dfrac{A_v\\,(f_y/\\sqrt{3})}{\\gamma_{M0}},\\quad A_v = A - 2bt_f + (t_w + 2r)t_f \\ge \\eta\\,h_w t_w",
      substituted: "A_v = 8550 − 2·189.9·12.7 + (8.5 + 2·10.2)·12.7 = 4094 mm² (floor η·h_w·t_w = 3638 mm²) → V_pl,Rd = 4094·(275/√3)/1/10³ = 649.9 kN vs V_Ed = 90.0 kN",
      value: 649.9,
      unit: "kN",
      formulaId: "sb_ec3_shear",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Lateral-torsional buckling (EC3 §6.3.2.3, UK NA; M_cr by NCCI SN003a)",
      expression: "M_{cr} = C_1\\dfrac{\\pi^{2}EI_z}{(kL)^{2}}\\left\\{\\sqrt{\\left(\\dfrac{k}{k_w}\\right)^{2}\\dfrac{I_w}{I_z} + \\dfrac{(kL)^{2}GI_t}{\\pi^{2}EI_z} + (C_2 z_g)^{2}} - C_2 z_g\\right\\},\\quad \\chi_{LT} = \\dfrac{1}{\\Phi_{LT} + \\sqrt{\\Phi_{LT}^{2} - \\bar{\\lambda}_{LT}^{2}}}",
      substituted: "C₁ = 1.13, C₂ = 0.45 (SN003a, simply supported UDL); z_g = +D/2 = 226.7 mm (top-flange load); G = E/2.6 = 80769 MPa; M_cr = 194.5 kN·m. λ_LT = √(1471000·275/194.5·10⁶) = 1.4422; h/b = 2.388 → curve c (UK NA Table NA.1, α_LT = 0.49); Φ_LT = 1.53530 → χ_LT = 0.48500; f = 0.99474 (k_c = 0.94) → χ_LT,mod = 0.48079 (capped at 1/λ_LT² = 0.48079) → M_b,Rd = 0.48079·1471000·275/1/10⁶ = 194.5 kN·m",
      value: 194.5,
      unit: "kN·m",
      formulaId: "sb_ec3_ltb",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
    {
      label: "Deflection",
      expression: "\\delta = \\dfrac{k\\,w_{SLS}\\,L^{4}}{E\\,I_x} \\le \\dfrac{L}{\\text{limit}}",
      substituted: "δ = 0.01302·20·6000⁴/(210000·2.938e+08) = 5.470 mm vs L/360 = 16.67 mm",
      value: 5.47,
      unit: "mm",
      formulaId: "sb_deflection",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
      note: "BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code — the limit used here is the project input.",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{M_{Ed}}{M_{Rd}},\\ \\dfrac{M_{Ed}}{M_{b,Rd}},\\ \\dfrac{V_{Ed}}{V_{Rd}},\\ \\dfrac{\\delta}{\\delta_{lim}}\\right)",
      substituted: "flexure 0.334;  lateral-torsional buckling 0.694;  shear 0.138;  deflection 0.328  → governing: lateral-torsional buckling (0.694)",
      value: 0.694,
      unit: null,
      formulaId: "sb_moments",
      citation: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
    },
  ],
  plot: {
    kind: "beam_diagram",
    length: 6.0,
    lengthUnit: "m",
    forceUnit: "kN",
    momentUnit: "kN\u00b7m",
    supports: [
      {
        position: 0.0,
        kind: "pin"
      },
      {
        position: 6.0,
        kind: "roller"
      }
    ],
    pointLoads: [],
    distributedLoads: [
      {
        start: 0.0,
        end: 6.0,
        wStart: 30.0,
        wEnd: 30.0
      }
    ],
    udl: null,
    appliedMoments: [],
    reactions: [
      {
        position: 0.0,
        value: 90.0,
        label: "R_A"
      },
      {
        position: 6.0,
        value: 90.0,
        label: "R_B"
      }
    ],
    shear: [
      {
        x: 0.0,
        v: 90.0
      },
      {
        x: 0.25,
        v: 82.5
      },
      {
        x: 0.5,
        v: 75.0
      },
      {
        x: 0.75,
        v: 67.5
      },
      {
        x: 1.0,
        v: 60.0
      },
      {
        x: 1.25,
        v: 52.5
      },
      {
        x: 1.5,
        v: 45.0
      },
      {
        x: 1.75,
        v: 37.5
      },
      {
        x: 2.0,
        v: 30.0
      },
      {
        x: 2.25,
        v: 22.5
      },
      {
        x: 2.5,
        v: 15.0
      },
      {
        x: 2.75,
        v: 7.5
      },
      {
        x: 3.0,
        v: 0.0
      },
      {
        x: 3.25,
        v: -7.5
      },
      {
        x: 3.5,
        v: -15.0
      },
      {
        x: 3.75,
        v: -22.5
      },
      {
        x: 4.0,
        v: -30.0
      },
      {
        x: 4.25,
        v: -37.5
      },
      {
        x: 4.5,
        v: -45.0
      },
      {
        x: 4.75,
        v: -52.5
      },
      {
        x: 5.0,
        v: -60.0
      },
      {
        x: 5.25,
        v: -67.5
      },
      {
        x: 5.5,
        v: -75.0
      },
      {
        x: 5.75,
        v: -82.5
      },
      {
        x: 6.0,
        v: -90.0
      }
    ],
    moment: [
      {
        x: 0.0,
        m: 0.0
      },
      {
        x: 0.25,
        m: 21.562
      },
      {
        x: 0.5,
        m: 41.25
      },
      {
        x: 0.75,
        m: 59.062
      },
      {
        x: 1.0,
        m: 75.0
      },
      {
        x: 1.25,
        m: 89.062
      },
      {
        x: 1.5,
        m: 101.25
      },
      {
        x: 1.75,
        m: 111.562
      },
      {
        x: 2.0,
        m: 120.0
      },
      {
        x: 2.25,
        m: 126.562
      },
      {
        x: 2.5,
        m: 131.25
      },
      {
        x: 2.75,
        m: 134.062
      },
      {
        x: 3.0,
        m: 135.0
      },
      {
        x: 3.25,
        m: 134.062
      },
      {
        x: 3.5,
        m: 131.25
      },
      {
        x: 3.75,
        m: 126.562
      },
      {
        x: 4.0,
        m: 120.0
      },
      {
        x: 4.25,
        m: 111.562
      },
      {
        x: 4.5,
        m: 101.25
      },
      {
        x: 4.75,
        m: 89.062
      },
      {
        x: 5.0,
        m: 75.0
      },
      {
        x: 5.25,
        m: 59.062
      },
      {
        x: 5.5,
        m: 41.25
      },
      {
        x: 5.75,
        m: 21.562
      },
      {
        x: 6.0,
        m: 0.0
      }
    ],
    maxMoment: {
      x: 3.0,
      m: 135.0
    },
    maxHogging: null,
    contraflexure: [],
    deflection: [
      {
        x: 0.0,
        y: 0.0
      },
      {
        x: 0.25,
        y: 0.727
      },
      {
        x: 0.5,
        y: 1.439
      },
      {
        x: 0.75,
        y: 2.124
      },
      {
        x: 1.0,
        y: 2.769
      },
      {
        x: 1.25,
        y: 3.363
      },
      {
        x: 1.5,
        y: 3.898
      },
      {
        x: 1.75,
        y: 4.364
      },
      {
        x: 2.0,
        y: 4.754
      },
      {
        x: 2.25,
        y: 5.064
      },
      {
        x: 2.5,
        y: 5.289
      },
      {
        x: 2.75,
        y: 5.425
      },
      {
        x: 3.0,
        y: 5.47
      },
      {
        x: 3.25,
        y: 5.425
      },
      {
        x: 3.5,
        y: 5.289
      },
      {
        x: 3.75,
        y: 5.064
      },
      {
        x: 4.0,
        y: 4.754
      },
      {
        x: 4.25,
        y: 4.364
      },
      {
        x: 4.5,
        y: 3.898
      },
      {
        x: 4.75,
        y: 3.363
      },
      {
        x: 5.0,
        y: 2.769
      },
      {
        x: 5.25,
        y: 2.124
      },
      {
        x: 5.5,
        y: 1.439
      },
      {
        x: 5.75,
        y: 0.727
      },
      {
        x: 6.0,
        y: 0.0
      }
    ],
    maxDeflection: {
      x: 3.0,
      y: 5.47
    },
    deflectionUnit: "mm"
  },
  checks: [
    { name: "section_class_ok", passed: true, detail: "section class 1 must be 1–3 (class 4 needs the EN 1993-1-5 effective section)" },
    { name: "deflection_adequate", passed: true, detail: "deflection δ = 5.470 mm must not exceed L/360 = 16.67 mm" },
    { name: "flexure_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_Rd = 404.5 kN·m" },
    { name: "ltb_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_b,Rd = 194.5 kN·m" },
    { name: "shear_adequate", passed: true, detail: "demand V_Ed = 90.000 kN must not exceed V_Rd = 649.9 kN" },
  ],
  provenance: {
    moduleKey: "struct.steel_beam",
    moduleVersion: "0.1.0",
    formulaId: "sb_moments",
    formulaLatex: "M = \\dfrac{w\\,L^{2}}{8}",
    standard: "BS EN 1993-1-1:2005, §§6.2/6.3.2",
  },
};

/**
 * Verifiable example: the same beam checked to AISC 360 (module
 * struct.steel_beam, code = "AISC") — flexure Ch. F (F2 lateral-torsional
 * buckling with C_b from Eq. F1-1, F3 flange local buckling) and shear
 * Ch. G §G2.1. The section is compact in flange and web, so F3 does not
 * reduce the strength; the 6 m unrestrained length puts the beam past L_r
 * into elastic LTB (F2-3), and φ_b·M_n = 236.6 kN·m governs the utilisation
 * at 0.571. Every value is copied from the engine's golden output, so the
 * three codes can be compared side by side.
 */
export const STEEL_BEAM_AISC_EXAMPLE: WorkedExample = {
  title: "Steel beam check — UB 457×191×67 (AISC 360 Ch. F/G)",
  summary:
    "The same UB 457×191×67 in A992 steel (F_y = 345 MPa) under 30 kN/m on a 6 m simply supported span, checked to AISC 360: the compact flange and web, the F2-3 elastic lateral-torsional buckling strength (L_b = 6000 mm past L_r = 4982.3 mm, C_b = 1.136, F_cr = 202.8 MPa) and the §G2.1 shear strength (718.0 kN). Flexure governs the utilisation at 0.571 — the US code is the kindest of the three here, because its φ_b = 0.90 sits on a higher F_y and its elastic LTB curve runs above the BS 5950 Perry curve at this length.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "AISC 360" },
    { label: "Support condition", value: "Simply supported" },
    { label: "Span L", value: "6000 mm" },
    { label: "Unrestrained length L_b", value: "6000 mm" },
    { label: "Total design load w_Ed (incl. self-weight)", value: "30 kN/m" },
    { label: "Service load w_SLS", value: "20 kN/m" },
    { label: "Section", value: "UB 457×191×67 — D 453.4, b_f 189.9, t_f 12.7, t_w 8.5, r 10.2 mm" },
    { label: "Section properties", value: "A 8550 mm², I_x 29380 cm⁴, I_y 1452 cm⁴, Z_x 1296 cm³, S_x 1471 cm³, r_y 41.2 mm, J 37.1 cm⁴, C_w 0.705 dm⁶" },
    { label: "Steel yield strength F_y", value: "345 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "AISC 360", unit: "", role: "given" },
    { symbol: "support", name: "Support condition", value: "simply supported", unit: "", role: "given" },
    { symbol: "L", name: "Span", value: "6000", unit: "mm", role: "given" },
    { symbol: "L_b", name: "Unrestrained length (LTB)", value: "6000", unit: "mm", role: "given" },
    { symbol: "w_{Ed}", name: "Total design load (incl. self-weight)", value: "30", unit: "kN/m", role: "given" },
    { symbol: "section", name: "Section", value: "453.4 × 189.9 mm, t_f 12.7, t_w 8.5 (flange compact, web compact)", unit: "", role: "given" },
    { symbol: "S_x", name: "Plastic section modulus", value: "1471000", unit: "mm³", role: "given" },
    { symbol: "Z_x", name: "Elastic section modulus", value: "1296000", unit: "mm³", role: "given" },
    { symbol: "I_x", name: "Second moment of area (major axis)", value: "293800000", unit: "mm⁴", role: "given" },
    { symbol: "M_{Ed}", name: "Design moment", value: "135.000", unit: "kN·m", role: "derived" },
    { symbol: "V_{Ed}", name: "Design shear", value: "90.000", unit: "kN", role: "derived" },
    { symbol: "M_{Rd}", name: "Moment resistance", value: "236.6", unit: "kN·m", role: "derived" },
    { symbol: "M_{b,Rd}", name: "Lateral-torsional buckling resistance", value: "236.6", unit: "kN·m", role: "derived" },
    { symbol: "V_{Rd}", name: "Shear resistance", value: "718.0", unit: "kN", role: "derived" },
    { symbol: "U", name: "Governing utilisation (flexure)", value: "0.571", unit: "", role: "derived" },
  ],
  results: [
    { key: "M_Ed", symbol: "M_{Ed}", label: "Design moment", value: 135.0, unit: "kN·m", classification: "result" },
    { key: "V_Ed", symbol: "V_{Ed}", label: "Design shear", value: 90.0, unit: "kN", classification: "result" },
    { key: "M_Rd", symbol: "\\phi_b M_n", label: "Moment resistance", value: 236.6, unit: "kN·m", classification: "result" },
    { key: "M_b_Rd", symbol: "M_{b,Rd}", label: "Lateral-torsional buckling resistance", value: 236.6, unit: "kN·m", classification: "result" },
    { key: "V_Rd", symbol: "\\phi_v V_n", label: "Shear resistance", value: 718.0, unit: "kN", classification: "result" },
    { key: "S_req", symbol: "Z_{req}", label: "Required plastic section modulus", value: 434783, unit: "mm³", classification: "result" },
    { key: "I_req", symbol: "I_{req}", label: "Required second moment of area", value: 101250000, unit: "mm⁴", classification: "result" },
    { key: "delta", symbol: "\\delta", label: "Deflection", value: 5.744, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.571, unit: "", classification: "result" },
  ],
  assumptions: [
    "hot-rolled I-section beam under a uniformly distributed vertical load; moments and shear from elastic analysis of the stated single-span support condition",
    "the design load w_Ed is the total design load including the beam self-weight — the module does not add it",
    "AISC 360 Ch. F/G; no transverse stiffeners (Ch. G §G2.1)",
    "section properties are the published values typed in by the user — no section database is used",
    "the compression flange is taken as restrained only where the user says so (restrained); otherwise the full unrestrained length L_b is used for LTB",
    "S_req is the required plastic modulus Z_x at the cross-section level — a section picked from it must still be checked for LTB",
  ],
  steps: [
    {
      label: "Design moment and shear (elastic analysis, single span)",
      expression: "M = c\\,w\\,L^{2},\\quad V = c_V\\,w\\,L",
      substituted: "simply supported, L = 6 m, w_Ed = 30 kN/m:  M_span = 0.1250·30·6² = 135.000 kN·m;  M_sup = 0.0000·30·6² = 0.000 kN·m;  V_Ed = 0.500·30·6 = 90.000 kN",
      value: 135.0,
      unit: "kN·m",
      formulaId: "sb_moments",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Required plastic section modulus (cross-section level — LTB not included)",
      expression: "Z_{req} = \\dfrac{M_{Ed}}{\\phi_b\\,F_y},\\quad \\phi_b = 0.90",
      substituted: "Z_req = 135.000·10⁶/(0.90·345) = 434783 mm³",
      value: 434783,
      unit: "mm³",
      formulaId: "sb_s_req",
      citation: "AISC 360, Ch. F/G",
      note: "S_req sizes the cross-section only. A section picked from S_req must be re-run in check mode — lateral-torsional buckling can still govern.",
    },
    {
      label: "Required second moment of area (deflection)",
      expression: "I_{req} = \\dfrac{k\\,w_{SLS}\\,L^{3}\\,(\\text{limit})}{E}",
      substituted: "I_req = 0.01302·20·6000³·360/200000 = 1.013e+08 mm⁴",
      value: 101250000,
      unit: "mm⁴",
      formulaId: "sb_i_req",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Section classification (AISC 360 Table B4.1b)",
      expression: "\\lambda_{pf} = 0.38\\sqrt{E/F_y},\\ \\lambda_{rf} = 1.0\\sqrt{E/F_y},\\ \\lambda_{pw} = 3.76\\sqrt{E/F_y},\\ \\lambda_{rw} = 5.70\\sqrt{E/F_y}",
      substituted: "√(E/F_y) = 24.077; flange λ_f = 189.9/(2·12.7) = 7.476 vs λ_pf = 9.149, λ_rf = 24.077 → compact; web λ_w = 407.6/8.5 = 47.95 vs λ_pw = 90.53, λ_rw = 137.24 → compact",
      value: 0,
      unit: null,
      formulaId: "sb_aisc_class",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Flexural strength (AISC 360 Ch. F — F2 LTB, F3 flange local buckling)",
      expression: "M_p = F_y Z_x,\\quad L_p = 1.76\\,r_y\\sqrt{E/F_y},\\quad C_b = \\dfrac{12.5 M_{max}}{2.5 M_{max} + 3 M_A + 4 M_B + 3 M_C}",
      substituted: "M_p = 345·1471000/10⁶ = 507.5 kN·m; M_y = F_y·S_x = 447.1 kN·m (0.7·M_y = 313.0 kN·m); L_p = 1.76·41.2·24.077 = 1745.9 mm; r_ts = 49.69 mm; L_r = 4982.3 mm; C_b = 1.136. L_b = 6000 > L_r = 4982.3 mm — elastic LTB (F2-3): F_cr = 1.136·π²·200000/(6000/49.69)²·√(1 + 0.078·0.000650·(6000/49.69)²) = 202.8 MPa → M_n = 202.8·1296000/10⁶ = 262.9 kN·m (≤ M_p = 507.5 kN·m). compact flange (λ_f = 7.476 ≤ λ_pf = 9.149) — no FLB reduction (F3 does not apply). M_n = min(M_n,LTB, M_n,FLB) = 262.9 kN·m",
      value: 262.9,
      unit: "kN·m",
      formulaId: "sb_aisc_ltb",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Design flexural resistance (AISC 360 §F1, φ_b = 0.90)",
      expression: "\\phi_b M_n,\\quad \\phi_b = 0.90",
      substituted: "φ_b·M_n = 0.90·262.9 = 236.6 kN·m; LTB alone φ_b·M_n,LTB = 0.90·262.9 = 236.6 kN·m",
      value: 236.6,
      unit: "kN·m",
      formulaId: "sb_aisc_ltb",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Shear resistance (AISC 360 §G2.1)",
      expression: "V_n = 0.6\\,F_y\\,A_w\\,C_{v1},\\quad A_w = d\\,t_w,\\quad \\phi_v = 0.90",
      substituted: "A_w = 453.4·8.5 = 3854 mm²; h/t_w = 47.95 ≤ 2.24·√(E/F_y) = 53.93 → C_v1 = 1.0 (G2.1(a)); V_n = 0.6·345·3854·1.0000/10³ = 797.8 kN → φ_v·V_n = 0.90·797.8 = 718.0 kN vs V_Ed = 90.0 kN",
      value: 718.0,
      unit: "kN",
      formulaId: "sb_aisc_shear",
      citation: "AISC 360, Ch. F/G",
    },
    {
      label: "Deflection",
      expression: "\\delta = \\dfrac{k\\,w_{SLS}\\,L^{4}}{E\\,I_x} \\le \\dfrac{L}{\\text{limit}}",
      substituted: "δ = 0.01302·20·6000⁴/(200000·2.938e+08) = 5.744 mm vs L/360 = 16.67 mm",
      value: 5.744,
      unit: "mm",
      formulaId: "sb_deflection",
      citation: "AISC 360, Ch. F/G",
      note: "BS 5950 Table 8 suggests L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Ch. L leave the limit to the National Annex / building code — the limit used here is the project input.",
    },
    {
      label: "Governing utilisation",
      expression: "U = \\max\\!\\left(\\dfrac{M_{Ed}}{M_{Rd}},\\ \\dfrac{M_{Ed}}{M_{b,Rd}},\\ \\dfrac{V_{Ed}}{V_{Rd}},\\ \\dfrac{\\delta}{\\delta_{lim}}\\right)",
      substituted: "flexure 0.571;  lateral-torsional buckling 0.571;  shear 0.125;  deflection 0.345  → governing: flexure (0.571)",
      value: 0.571,
      unit: null,
      formulaId: "sb_moments",
      citation: "AISC 360, Ch. F/G",
    },
  ],
  plot: {
    kind: "beam_diagram",
    length: 6.0,
    lengthUnit: "m",
    forceUnit: "kN",
    momentUnit: "kN\u00b7m",
    supports: [
      {
        position: 0.0,
        kind: "pin"
      },
      {
        position: 6.0,
        kind: "roller"
      }
    ],
    pointLoads: [],
    distributedLoads: [
      {
        start: 0.0,
        end: 6.0,
        wStart: 30.0,
        wEnd: 30.0
      }
    ],
    udl: null,
    appliedMoments: [],
    reactions: [
      {
        position: 0.0,
        value: 90.0,
        label: "R_A"
      },
      {
        position: 6.0,
        value: 90.0,
        label: "R_B"
      }
    ],
    shear: [
      {
        x: 0.0,
        v: 90.0
      },
      {
        x: 0.25,
        v: 82.5
      },
      {
        x: 0.5,
        v: 75.0
      },
      {
        x: 0.75,
        v: 67.5
      },
      {
        x: 1.0,
        v: 60.0
      },
      {
        x: 1.25,
        v: 52.5
      },
      {
        x: 1.5,
        v: 45.0
      },
      {
        x: 1.75,
        v: 37.5
      },
      {
        x: 2.0,
        v: 30.0
      },
      {
        x: 2.25,
        v: 22.5
      },
      {
        x: 2.5,
        v: 15.0
      },
      {
        x: 2.75,
        v: 7.5
      },
      {
        x: 3.0,
        v: 0.0
      },
      {
        x: 3.25,
        v: -7.5
      },
      {
        x: 3.5,
        v: -15.0
      },
      {
        x: 3.75,
        v: -22.5
      },
      {
        x: 4.0,
        v: -30.0
      },
      {
        x: 4.25,
        v: -37.5
      },
      {
        x: 4.5,
        v: -45.0
      },
      {
        x: 4.75,
        v: -52.5
      },
      {
        x: 5.0,
        v: -60.0
      },
      {
        x: 5.25,
        v: -67.5
      },
      {
        x: 5.5,
        v: -75.0
      },
      {
        x: 5.75,
        v: -82.5
      },
      {
        x: 6.0,
        v: -90.0
      }
    ],
    moment: [
      {
        x: 0.0,
        m: 0.0
      },
      {
        x: 0.25,
        m: 21.562
      },
      {
        x: 0.5,
        m: 41.25
      },
      {
        x: 0.75,
        m: 59.062
      },
      {
        x: 1.0,
        m: 75.0
      },
      {
        x: 1.25,
        m: 89.062
      },
      {
        x: 1.5,
        m: 101.25
      },
      {
        x: 1.75,
        m: 111.562
      },
      {
        x: 2.0,
        m: 120.0
      },
      {
        x: 2.25,
        m: 126.562
      },
      {
        x: 2.5,
        m: 131.25
      },
      {
        x: 2.75,
        m: 134.062
      },
      {
        x: 3.0,
        m: 135.0
      },
      {
        x: 3.25,
        m: 134.062
      },
      {
        x: 3.5,
        m: 131.25
      },
      {
        x: 3.75,
        m: 126.562
      },
      {
        x: 4.0,
        m: 120.0
      },
      {
        x: 4.25,
        m: 111.562
      },
      {
        x: 4.5,
        m: 101.25
      },
      {
        x: 4.75,
        m: 89.062
      },
      {
        x: 5.0,
        m: 75.0
      },
      {
        x: 5.25,
        m: 59.062
      },
      {
        x: 5.5,
        m: 41.25
      },
      {
        x: 5.75,
        m: 21.562
      },
      {
        x: 6.0,
        m: 0.0
      }
    ],
    maxMoment: {
      x: 3.0,
      m: 135.0
    },
    maxHogging: null,
    contraflexure: [],
    deflection: [
      {
        x: 0.0,
        y: 0.0
      },
      {
        x: 0.25,
        y: 0.763
      },
      {
        x: 0.5,
        y: 1.511
      },
      {
        x: 0.75,
        y: 2.23
      },
      {
        x: 1.0,
        y: 2.907
      },
      {
        x: 1.25,
        y: 3.531
      },
      {
        x: 1.5,
        y: 4.092
      },
      {
        x: 1.75,
        y: 4.582
      },
      {
        x: 2.0,
        y: 4.992
      },
      {
        x: 2.25,
        y: 5.317
      },
      {
        x: 2.5,
        y: 5.553
      },
      {
        x: 2.75,
        y: 5.696
      },
      {
        x: 3.0,
        y: 5.744
      },
      {
        x: 3.25,
        y: 5.696
      },
      {
        x: 3.5,
        y: 5.553
      },
      {
        x: 3.75,
        y: 5.317
      },
      {
        x: 4.0,
        y: 4.992
      },
      {
        x: 4.25,
        y: 4.582
      },
      {
        x: 4.5,
        y: 4.092
      },
      {
        x: 4.75,
        y: 3.531
      },
      {
        x: 5.0,
        y: 2.907
      },
      {
        x: 5.25,
        y: 2.23
      },
      {
        x: 5.5,
        y: 1.511
      },
      {
        x: 5.75,
        y: 0.763
      },
      {
        x: 6.0,
        y: 0.0
      }
    ],
    maxDeflection: {
      x: 3.0,
      y: 5.744
    },
    deflectionUnit: "mm"
  },
  checks: [
    { name: "section_class_ok", passed: true, detail: "web must be compact (F4 noncompact-web and F5 slender-web flexure are outside this module); web is compact" },
    { name: "deflection_adequate", passed: true, detail: "deflection δ = 5.744 mm must not exceed L/360 = 16.67 mm" },
    { name: "flexure_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_Rd = 236.6 kN·m" },
    { name: "ltb_adequate", passed: true, detail: "demand M_Ed = 135.000 kN·m must not exceed M_b,Rd = 236.6 kN·m" },
    { name: "shear_adequate", passed: true, detail: "demand V_Ed = 90.000 kN must not exceed V_Rd = 718.0 kN" },
  ],
  provenance: {
    moduleKey: "struct.steel_beam",
    moduleVersion: "0.1.0",
    formulaId: "sb_moments",
    formulaLatex: "M = \\dfrac{w\\,L^{2}}{8}",
    standard: "AISC 360, Ch. F/G",
  },
};
