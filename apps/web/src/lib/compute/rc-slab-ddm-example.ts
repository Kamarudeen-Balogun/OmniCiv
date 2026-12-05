import type { WorkedExample } from "./types";

/**
 * Verifiable example: design of a two-way flat-plate floor by the ACI 318
 * Direct Design Method (module struct.rc_slab_ddm, ACI 318 ONLY — EC2 has
 * no coefficient method for two-way slabs, and BS 8110's single-panel
 * coefficient tables live in the sibling struct.rc_slab_two_way).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_rc_slab_ddm.py) so the fallback shows
 * exactly what the live engine returns for the same floor.
 *
 * Golden floor (SkyCiv "ACI Slab Design Example", ACI 318-19, flat plate
 * 6.0 × 4.0 m, 500 mm square columns, no beams, exterior edge without
 * edge beam, f′c = 25 MPa, f_y = 420 MPa): l1 = 6000, l2 = 4000 mm,
 * c1 = c2 = 500 mm, qu = 12.56 kN/m² (D = 7.8, L = 2.0 kN/m²),
 * 3 × 3 continuous spans, h = 200 mm, d = 170 mm
 *   ln = 5500 mm (≥ 0.65·l1 = 3900) → M_o = 12.56·4·5.5²/8 = 189.97 kN·m
 *   totals (§8.10.4, end span without edge beam): exterior negative
 *   0.26·M_o = 49.39, positive 0.52·M_o = 98.78, interior negative
 *   0.70·M_o = 132.98; interior span: negative 0.65·M_o = 123.48,
 *   positive 0.35·M_o = 66.49 kN·m
 *   column strip (2000 mm) takes 1.00 / 0.60 / 0.75 of the total strip
 *   moments; middle strip (2000 mm) the remainder
 *   governing steel: column strip, interior negative — exact Whitney
 *   block: R_n = 1.917 MPa → A_s = 1629.2 mm² (ε_t = 0.024)
 *   beam shear: V_u = 129.62 kN, φV_c = 254.42 kN (l_1 direction governs;
 *   l_2 direction: V_u = 119.07 kN, φV_c = 333.39 kN); punching shear:
 *   V_u = 295.80 kN, φV_c = 563.80 kN
 *   minimum thickness (Table 8.3.1.1): h_min = 5500/30 = 183.3 mm vs
 *   h = 200 mm — utilisation 0.917, governing
 *
 * Three honest divergences from the published example are documented in
 * the engine tests and the batch log: (1) the module uses EXACT products
 * of the distribution factors, while SkyCiv's printed strip moments use
 * 2-dp fractions of M_o (its column-strip interior negative is
 * 0.53·M_o = 100.68 kN·m; the exact 0.75·0.70·M_o = 99.73);
 * (2) the module sizes steel by the EXACT Whitney block, while SkyCiv
 * uses As = Mu/(φ·0.9·d·fy) (its governing steel 1740.8 mm² vs the
 * module's 1629.2); (3) the module takes the §8.6.1.1 minimum on the
 * gross area (0.0018·b·h = 720 mm²), while SkyCiv uses 0.0018·b·d.
 * The totals, M_o and the punching check agree with SkyCiv exactly. The
 * beam check does not: SkyCiv's printed 433.50 kN is the Table 22.5.5.1
 * row-(a) value (0.17·0.75·√25·4000·170/1000), while row (c) — which
 * applies with no shear reinforcement — gives 254.42 kN.
 *
 * Two published cross-checks are in the engine tests, not in this file:
 * the same floor run transverse (M_o = 115.40 kN·m, middle-strip minimum
 * 1440 mm² governs) and Baghdad Example 2 (M_o = 138 kN·m, column-strip
 * interior negative 67.275 kN·m).
 */
export const RC_SLAB_DDM_EXAMPLE: WorkedExample = {
  title: "RC slab design — two-way flat plate, Direct Design Method (ACI 318-19 §8.10)",
  summary:
    "Designs one direction of a two-way flat-plate floor to ACI 318-19 §8.10 by the Direct Design Method: the total factored static moment M_o = q_u·l_2·l_n²/8 is distributed along the span (§8.10.4 — interior 0.65/0.35, end span without edge beam 0.26/0.52/0.70) and then across the strip (§8.10.5/§8.10.6 — the column strip takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments, the middle strip the remainder); the exact Whitney block sizes the steel per strip location, §8.6.1.1 sets the minimum, Table 22.5.5.1(c) checks beam shear, Table 22.6.5.2 checks punching shear at the interior column, and Table 8.3.1.1 sets the minimum thickness. The minimum thickness governs the utilisation here. Run once per direction, swapping l1/l2.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318-19" },
    { label: "Span in the direction of the moments l_1", value: "6000 mm" },
    { label: "Transverse span l_2 (design-strip width)", value: "4000 mm" },
    { label: "Column dimensions c_1 × c_2", value: "500 × 500 mm" },
    { label: "Total factored load q_u", value: "12.56 kN/m²" },
    { label: "Unfactored dead load D", value: "7.8 kN/m²" },
    { label: "Unfactored live load L", value: "2.0 kN/m²" },
    { label: "Continuous spans (l_1 × l_2)", value: "3 × 3" },
    { label: "Overall slab thickness h", value: "200 mm" },
    { label: "Effective depth d", value: "170 mm" },
    { label: "Concrete cylinder strength f′_c", value: "25 MPa" },
    { label: "Steel strength f_y", value: "420 MPa" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "ACI 318-19", unit: "", role: "given" },
    { symbol: "l_1", name: "Span in the direction of the moments (centre-to-centre)", value: "6000", unit: "mm", role: "given" },
    { symbol: "l_2", name: "Transverse span — width of the design strip (centre-to-centre)", value: "4000", unit: "mm", role: "given" },
    { symbol: "c_1, c_2", name: "Column dimensions", value: "500 × 500", unit: "mm", role: "given" },
    { symbol: "l_n", name: "Clear span in the l_1 direction (face-to-face, ≥ 0.65·l_1)", value: "5500", unit: "mm", role: "derived" },
    { symbol: "q_u", name: "Total factored load", value: "12.56", unit: "kN/m²", role: "given" },
    { symbol: "L/D", name: "Unfactored live/dead load ratio", value: "0.256", unit: "", role: "derived" },
    { symbol: "spans", name: "Continuous spans (l_1 × l_2 directions)", value: "3 × 3", unit: "", role: "given" },
    { symbol: "b_{col}", name: "Column-strip width", value: "2000", unit: "mm", role: "derived" },
    { symbol: "b_{mid}", name: "Middle-strip width", value: "2000", unit: "mm", role: "derived" },
    { symbol: "M_{ext_neg}", name: "Total design-strip moment, exterior negative (end span)", value: "49.39", unit: "kN·m", role: "derived" },
    { symbol: "M_{col,ext_neg}", name: "Column-strip moment, exterior negative (end span)", value: "49.39", unit: "kN·m", role: "derived" },
    { symbol: "M_{mid,ext_neg}", name: "Middle-strip moment, exterior negative (end span)", value: "0.00", unit: "kN·m", role: "derived" },
    { symbol: "M_{pos_end}", name: "Total design-strip moment, positive (end span)", value: "98.78", unit: "kN·m", role: "derived" },
    { symbol: "M_{col,pos_end}", name: "Column-strip moment, positive (end span)", value: "59.27", unit: "kN·m", role: "derived" },
    { symbol: "M_{mid,pos_end}", name: "Middle-strip moment, positive (end span)", value: "39.51", unit: "kN·m", role: "derived" },
    { symbol: "M_{int_neg}", name: "Total design-strip moment, interior negative (end span)", value: "132.98", unit: "kN·m", role: "derived" },
    { symbol: "M_{col,int_neg}", name: "Column-strip moment, interior negative (end span)", value: "99.73", unit: "kN·m", role: "derived" },
    { symbol: "M_{mid,int_neg}", name: "Middle-strip moment, interior negative (end span)", value: "33.24", unit: "kN·m", role: "derived" },
    { symbol: "M_{neg_int}", name: "Total design-strip moment, negative (interior span)", value: "123.48", unit: "kN·m", role: "derived" },
    { symbol: "M_{col,neg_int}", name: "Column-strip moment, negative (interior span)", value: "92.61", unit: "kN·m", role: "derived" },
    { symbol: "M_{mid,neg_int}", name: "Middle-strip moment, negative (interior span)", value: "30.87", unit: "kN·m", role: "derived" },
    { symbol: "M_{pos_int}", name: "Total design-strip moment, positive (interior span)", value: "66.49", unit: "kN·m", role: "derived" },
    { symbol: "M_{col,pos_int}", name: "Column-strip moment, positive (interior span)", value: "39.89", unit: "kN·m", role: "derived" },
    { symbol: "M_{mid,pos_int}", name: "Middle-strip moment, positive (interior span)", value: "26.60", unit: "kN·m", role: "derived" },
    { symbol: "A_{s,col,ext_neg}", name: "Required steel, col strip, exterior negative (end span)", value: "786.6", unit: "mm²", role: "derived" },
    { symbol: "A_{s,mid,ext_neg}", name: "Required steel, mid strip, exterior negative (end span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "A_{s,col,pos_end}", name: "Required steel, col strip, positive (end span)", value: "948.5", unit: "mm²", role: "derived" },
    { symbol: "A_{s,mid,pos_end}", name: "Required steel, mid strip, positive (end span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "A_{s,col,int_neg}", name: "Required steel, col strip, interior negative (end span)", value: "1629.2", unit: "mm²", role: "derived" },
    { symbol: "A_{s,mid,int_neg}", name: "Required steel, mid strip, interior negative (end span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "A_{s,col,neg_int}", name: "Required steel, col strip, negative (interior span)", value: "1507.2", unit: "mm²", role: "derived" },
    { symbol: "A_{s,mid,neg_int}", name: "Required steel, mid strip, negative (interior span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "A_{s,col,pos_int}", name: "Required steel, col strip, positive (interior span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "A_{s,mid,pos_int}", name: "Required steel, mid strip, positive (interior span)", value: "720.0", unit: "mm²", role: "derived" },
    { symbol: "f'_c", name: "Concrete cylinder strength", value: "25", unit: "MPa", role: "given" },
    { symbol: "f_y", name: "Steel yield strength", value: "420", unit: "MPa", role: "given" },
    { symbol: "h", name: "Overall slab thickness", value: "200", unit: "mm", role: "given" },
    { symbol: "d", name: "Effective depth (direction being designed)", value: "170", unit: "mm", role: "given" },
    { symbol: "V_u", name: "Beam shear demand (governing)", value: "129.62", unit: "kN", role: "derived" },
    { symbol: "V_{u,p}", name: "Punching shear demand (interior column)", value: "295.80", unit: "kN", role: "derived" },
    { symbol: "h_{min}", name: "Minimum thickness (Table 8.3.1.1, governing)", value: "183.3", unit: "mm", role: "derived" },
    { symbol: "U", name: "Governing utilisation (minimum thickness)", value: "0.917", unit: "", role: "derived" },
  ],
  results: [
    { key: "M0", symbol: "M_o", label: "Total factored static moment", value: 189.97, unit: "kN·m", classification: "result" },
    { key: "M_ext_neg", symbol: "M_{ext,neg}", label: "Design-strip moment, exterior negative (end span)", value: 49.39, unit: "kN·m", classification: "result" },
    { key: "M_pos_end", symbol: "M_{pos,end}", label: "Design-strip moment, positive (end span)", value: 98.78, unit: "kN·m", classification: "result" },
    { key: "M_int_neg", symbol: "M_{int,neg}", label: "Design-strip moment, interior negative (end span)", value: 132.98, unit: "kN·m", classification: "result" },
    { key: "M_neg_int", symbol: "M_{neg,int}", label: "Design-strip moment, negative (interior span)", value: 123.48, unit: "kN·m", classification: "result" },
    { key: "M_pos_int", symbol: "M_{pos,int}", label: "Design-strip moment, positive (interior span)", value: 66.49, unit: "kN·m", classification: "result" },
    { key: "A_s_req", symbol: "A_s", label: "Required tension steel", value: 1629.2, unit: "mm²", classification: "result" },
    { key: "V_Ed", symbol: "V_u", label: "Design shear", value: 129.62, unit: "kN", classification: "result" },
    { key: "V_Rd", symbol: "\\phi V_c", label: "Shear resistance", value: 254.42, unit: "kN", classification: "result" },
    { key: "Vp_Ed", symbol: "V_{u,p}", label: "Punching shear demand (interior column)", value: 295.8, unit: "kN", classification: "result" },
    { key: "Vp_Rd", symbol: "\\phi V_{c,p}", label: "Punching shear resistance", value: 563.8, unit: "kN", classification: "result" },
    { key: "h_min", symbol: "h_{min}", label: "Minimum thickness (Table 8.3.1.1)", value: 183.3, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Governing utilisation", value: 0.917, unit: "", classification: "result" },
  ],
  assumptions: [
    "two-way flat-plate floor by the ACI 318 Direct Design Method (§8.10) — flat plate without beams, exterior edge without edge beam; one direction per run (swap l1/l2 for the other direction)",
    "the factored load qu is the total factored uniformly distributed load; D and L are the unfactored dead and live loads, used only for the L/D ≤ 2 limit",
    "ACI 318 Whitney stress block (0.85f'_c, β₁ per §22.2.2.4.3); plane sections remain plane; φ = 0.90, verified tension-controlled at every strip location",
    "normal-weight concrete (λ = 1); no shear reinforcement in the slab",
    "successive spans in each direction are within one-third of the longer span (§8.10.2.2) and columns are offset at most 10% of the span (§8.10.2.4) — assumed, not measurable from one span per direction",
    "the same effective depth d is used for the column and middle strips in the direction being designed; the other direction is a separate run with its own (usually smaller) d",
    "punching shear is checked at an interior column; beam shear is taken at d from the support face",
  ],
  // Limitations, copied verbatim from the engine output for this run —
  // they render in the chat card and on the analysis page with their
  // table mentions linked.
  limitations: [
    "EC2 two-way design is outside this module — EN 1992-1-1 has no coefficient table for two-way slabs (Annex I requires a proven analysis: grillage, finite element, yield line or equivalent frame)",
    "slabs with beams (αf, βt, the other Table 8.10.4.2 exterior-edge columns, beam shares §8.10.5.7) and flat slabs with drop panels are outside this module",
    "moment transfer to columns (§8.4.2, γf), factored moments in columns (§8.10.7), the §8.6.1.2 additional minimum steel where two-way shear stress is high, and the §8.10.4.4 10% moment modification are not computed",
    "Equivalent Frame Method (§8.11), pattern loading, openings, prestressing and lateral loads are outside this module",
  ],
  steps: [
    {
      label: "Direct Design Method limits (ACI 318 §8.10.2)",
      expression: "\\text{spans} \\ge 3,\\quad \\dfrac{l_{long}}{l_{short}} \\le 2.0,\\quad \\dfrac{L}{D} \\le 2.0",
      substituted:
        "≥ 3 continuous spans each direction: 3 × 3 (§8.10.2.1);  rectangular panel, longer/shorter = 1.500 ≤ 2.0 (§8.10.2.3);  unfactored L/D = 2/7.8 = 0.256 ≤ 2.0 (§8.10.2.6);  gravity loads only, uniformly distributed (§8.10.2.5);  no beams between supports — the §8.10.2.7 beam rule does not apply. Successive spans within one-third of the longer and column offsets within 10% of the span are ASSUMED (§8.10.2.2/§8.10.2.4) — this run takes one span per direction, so the neighbours cannot be measured here.",
      value: 1.5,
      unit: null,
      formulaId: "slab_ddm_limits",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Whitney stress-block factor (ACI 318 §22.2.2.4)",
      expression: "\\beta_1,\\quad \\sigma = 0.85\\,f'_c",
      substituted: "f'_c = 25 MPa → β₁ = 0.8500;  0.85 f'_c = 21.250 MPa",
      value: 0.85,
      unit: null,
      formulaId: "aci_beta1",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Total factored static moment (ACI 318 §8.10.3.2)",
      expression: "M_o = \\dfrac{q_u\\,l_2\\,l_n^{2}}{8}",
      substituted: "l_n = l_1 − c_1 = 6000 − 500 = 5500 mm → M_o = 12.56·4·5.5²/8 = 189.97 kN·m",
      value: 189.97,
      unit: "kN·m",
      formulaId: "slab_ddm_m0",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Longitudinal distribution of M_o (ACI 318 §8.10.4)",
      expression: "M_{neg,int} = 0.65\\,M_o,\\quad M_{pos,int} = 0.35\\,M_o",
      substituted:
        "end span (flat plate WITHOUT edge beam, Table 8.10.4.2): exterior negative 0.26·M_o = 49.39, positive 0.52·M_o = 98.78, interior negative 0.70·M_o = 132.98 kN·m;  interior span: negative 0.65·M_o = 123.48, positive 0.35·M_o = 66.49 kN·m",
      value: 189.97,
      unit: "kN·m",
      formulaId: "slab_ddm_longitudinal",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Lateral distribution to column and middle strips (ACI 318 §8.10.5/§8.10.6)",
      expression: "M_{col} = f\\,M,\\quad M_{mid} = (1 - f)\\,M",
      substituted:
        "column-strip width = min(l_1, l_2)/2 = 2000 mm; middle-strip width = l_2 − 2000 = 2000 mm. Column strip takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments (Tables 8.10.5.1/8.10.5.2/8.10.5.5 at αf1·l2/l1 = 0 — no beams); the middle strip takes the remainder (§8.10.6.1):  exterior negative (end span): column 49.39 (1.00×), middle 0.00;  positive (end span): column 59.27 (0.60×), middle 39.51;  interior negative (end span): column 99.73 (0.75×), middle 33.24;  negative (interior span): column 92.61 (0.75×), middle 30.87;  positive (interior span): column 39.89 (0.60×), middle 26.60 kN·m",
      value: 2000,
      unit: "mm",
      formulaId: "slab_ddm_lateral",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Required steel per strip location (flexure, Whitney block)",
      expression:
        "R_n = \\dfrac{M_u}{\\phi\\,b\\,d^{2}},\\quad \\rho = \\dfrac{0.85 f'_c}{f_y}\\left(1-\\sqrt{1-\\dfrac{2 R_n}{0.85 f'_c}}\\right),\\quad A_s = \\rho\\,b\\,d",
      substituted:
        "exterior negative (end span) col: M_u = 49.39 kN·m, R_n = 0.949 MPa → A_s = 786.6 mm² (ε_t = 0.053);  exterior negative (end span) mid: no moment — minimum steel only;  positive (end span) col: M_u = 59.27 kN·m, R_n = 1.139 MPa → A_s = 948.5 mm² (ε_t = 0.043);  positive (end span) mid: M_u = 39.51 kN·m, R_n = 0.760 MPa → A_s = 626.3 mm² (ε_t = 0.067);  interior negative (end span) col: M_u = 99.73 kN·m, R_n = 1.917 MPa → A_s = 1629.2 mm² (ε_t = 0.024);  interior negative (end span) mid: M_u = 33.24 kN·m, R_n = 0.639 MPa → A_s = 525.4 mm² (ε_t = 0.080);  negative (interior span) col: M_u = 92.61 kN·m, R_n = 1.780 MPa → A_s = 1507.2 mm² (ε_t = 0.026);  negative (interior span) mid: M_u = 30.87 kN·m, R_n = 0.593 MPa → A_s = 487.3 mm² (ε_t = 0.087);  positive (interior span) col: M_u = 39.89 kN·m, R_n = 0.767 MPa → A_s = 632.4 mm² (ε_t = 0.066);  positive (interior span) mid: M_u = 26.60 kN·m, R_n = 0.511 MPa → A_s = 419.0 mm² (ε_t = 0.102). Minimum steel §8.6.1.1 (0.0018·b·h): column strip 720.0 mm², middle strip 720.0 mm². Governing A_s,req = 1629.2 mm² (col int neg).",
      value: 1629.2,
      unit: "mm²",
      formulaId: "slab_ddm_steel",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Minimum flexural steel (ACI 318 §8.6.1.1)",
      expression: "A_{s,min} = 0.0018\\,A_g = 0.0018\\,b\\,h",
      substituted:
        "column strip: 0.0018·2000·200 = 720.0 mm²; middle strip: 0.0018·2000·200 = 720.0 mm² (ACI 318-19 unified value — 0.0018·A_g for every grade)",
      value: 720,
      unit: "mm²",
      formulaId: "slab_ddm_min_steel",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Beam (one-way) shear (ACI 318 Table 22.5.5.1(c))",
      expression: "\\phi V_c = \\phi\\cdot\\min(0.66\\,\\lambda_s\\,\\lambda\\,\\rho_w^{1/3},\\, 0.42)\\,\\sqrt{f'_c}\\,b_w\\,d,\\quad \\phi = 0.75",
      substituted:
        "l_1 direction: tributary 10.32 m² → V_u = 129.62 kN, φV_c = 254.42 kN (b_w = l_2 = 4000 mm, ρ_w = 0.0035, v_c = 0.4989 MPa); l_2 direction: tributary 9.48 m² → V_u = 119.07 kN, φV_c = 333.39 kN (b_w = l_1 = 6000 mm, ρ_w = 0.0023); governing: l_1 direction (shear taken at d from the support face — the tributary area stops d short of the column face; ρ_w from this run's flexural steel — 2349.2 mm² total at the interior negative (end span) location, column + middle strips — used for both directions, as this run designs one direction only; Table 22.5.5.1 row (c), λ_s = 1.0)",
      value: 129.62,
      unit: "kN",
      formulaId: "slab_ddm_beam_shear",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Punching shear at the interior column (ACI 318 Table 22.6.5.2)",
      expression: "\\phi V_c = \\phi\\cdot\\min\\!\\left(0.33,\\ 0.17(1+\\tfrac{2}{\\beta}),\\ 0.083(2+\\tfrac{\\alpha_s d}{b_0})\\right)\\lambda_s\\,\\lambda\\,\\sqrt{f'_c}\\,b_0\\,d,\\quad \\phi = 0.75",
      substituted:
        "tributary 23.55 m² (panel less (c_1+d)(c_2+d)) → V_u = 295.80 kN; b_0 = 2((c_1+d) + (c_2+d)) = 2680 mm → φV_c = 563.80 kN (smallest of Table 22.6.5.2 (a)/(b)/(c) with λ_s·λ — (a) governs, β = 1, λ_s = 1.0)",
      value: 295.8,
      unit: "kN",
      formulaId: "slab_ddm_punching",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Minimum thickness (ACI 318 Table 8.3.1.1, no drop panels)",
      expression: "h \\ge h_{min} = \\max\\!\\left(\\dfrac{l_{n,long}}{\\text{divisor}},\\, 125\\,\\text{mm}\\right)",
      substituted:
        "longest clear span l_n,long = 5500 mm; f_y = 420 MPa → exterior divisor 30 (interior 33) → h_min = 5500/30 = 183.3 mm (125 mm absolute minimum, §8.3.1.1(a), does not govern) vs h = 200 mm",
      value: 183.3,
      unit: "mm",
      formulaId: "slab_ddm_thickness",
      citation: "ACI 318-19, §8.10",
    },
    {
      label: "Governing utilisation",
      expression:
        "U = \\max\\!\\left(\\dfrac{V_u}{\\phi V_c},\\ \\dfrac{V_{u,p}}{\\phi V_{c,p}},\\ \\dfrac{h_{min}}{h}\\right)",
      substituted: "beam shear 0.509;  punching shear 0.525;  minimum thickness 0.917  → governing: minimum thickness (0.917)",
      value: 0.917,
      unit: null,
      formulaId: "slab_ddm_utilisation",
      citation: "ACI 318-19, §8.10",
    },
  ],
  plot: {
    kind: "slab_ddm",
    code: "ACI",
    l1: 6000.0,
    l2: 4000.0,
    ln: 5500.0,
    c1: 500.0,
    c2: 500.0,
    spans1: 3,
    spans2: 3,
    bCol: 2000.0,
    bMid: 2000.0,
    h: 200.0,
    d: 170.0,
    unit: "mm",
    M0: 189.97,
    moments: { extNeg: 49.39, posEnd: 98.78, intNeg: 132.98, negInt: 123.48, posInt: 66.49 },
    colMoments: { extNeg: 49.39, posEnd: 59.27, intNeg: 99.73, negInt: 92.61, posInt: 39.89 },
    midMoments: { extNeg: 0.0, posEnd: 39.51, intNeg: 33.24, negInt: 30.87, posInt: 26.6 },
    asReq: 1629.2,
    utilisation: 0.917,
  },
  checks: [
    { name: "ddm_limits", passed: true, detail: "≥ 3 continuous spans each direction: 3 × 3 (§8.10.2.1); rectangular panel, longer/shorter = 1.500 ≤ 2.0 (§8.10.2.3); unfactored L/D = 2/7.8 = 0.256 ≤ 2.0 (§8.10.2.6); gravity loads only, uniformly distributed (§8.10.2.5); no beams between supports — the §8.10.2.7 beam rule does not apply" },
    { name: "tension_controlled", passed: true, detail: "ε_t ≥ 0.005 at every strip location (lowest 0.0239) — tension-controlled, φ = 0.90" },
    { name: "minimum_reinforcement", passed: true, detail: "A_s,req = 1629.2 mm² meets the §8.6.1.1 minimum at every strip location" },
    { name: "beam_shear_adequate", passed: true, detail: "beam shear V_u = 129.62 kN must not exceed φV_c = 254.42 kN" },
    { name: "punching_shear_adequate", passed: true, detail: "punching shear V_u = 295.80 kN must not exceed φV_c = 563.80 kN" },
    { name: "min_thickness_adequate", passed: true, detail: "overall thickness h = 200 mm must reach h_min = 183.3 mm" },
  ],
  provenance: {
    moduleKey: "struct.rc_slab_ddm",
    moduleVersion: "0.1.0",
    formulaId: "slab_ddm_m0",
    formulaLatex: "M_o = \\dfrac{q_u\\,l_2\\,l_n^{2}}{8}",
    standard: "ACI 318-19, §8.10",
  },
};
