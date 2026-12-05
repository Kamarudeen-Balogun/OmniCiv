import type { WorkedExample } from "./types";

/**
 * Verifiable examples: the steel-design course's bolted connection —
 * four M20 grade 8.8 bolts in single shear on the 200 × 12 mm S275 bar
 * (module struct.steel_bolted_connection), checked against the bar's own
 * tension resistance. Every value below is copied from the engine's
 * golden tests (services/compute/tests/test_steel_bolted_connection.py)
 * so the fallback shows exactly what the live engine returns for the
 * same joint.
 *
 * Golden joint (all codes; bolts M20, f_ub = 800 MPa, A_s = 245 mm²,
 * threads in the shear plane; plate 200 × 12 mm, f_u = 430 MPa;
 * e_1 = 70, e_2 = 40, p_1 = 90 mm; gauge p_2 = 200 − 2 × 40 = 120 mm):
 * EC3 (BS EN 1993-1-8 §3.6 — the lesson's worked joint):
 *   k_1 = min(2.8·40/22 − 1.7, 1.4·120/22 − 1.7, 2.5) = 2.5;
 *   α_b = min(70/66, 90/66 − 1/4, 800/430, 1.0) = 1.0
 *   F_v,Rd = 0.6 × 800 × 245 / 1.25 = 94.1 kN
 *   F_b,Rd = 2.5 × 1.0 × 430 × 20 × 12 / 1.25 = 206.4 kN
 *   F_Rd = 4 × 94.08 = 376.3 kN — shear governs; 376.3 < 579.6, so the
 *   connection governs the joint
 * BS 5950-1 (§6.3; p_s = 375 N/mm² Table 30, p_bs = 460 N/mm² Table 32):
 *   P_s = 375 × 245 / 10³ = 91.9 kN
 *   P_bs = min(20 × 12 × 460, 0.5 × 70 × 12 × 460) / 10³ = 110.4 kN
 *   F_Rd = 4 × 91.875 = 367.5 kN — shear governs; 367.5 < 617.8, so the
 *   connection governs the joint
 * AISC 360 (Ch. J, LRFD; A325, F_nv = 372 MPa Table J3.2):
 *   A_b = π·20²/4 = 314.16 mm²;  φR_n,v = 0.75 × 372 × 314.16 / 10³ = 87.7 kN
 *   L_c = min(70 − 11, 90 − 22) = 59 mm;
 *   R_n = min(1.2 × 59 × 12 × 430, 2.4 × 20 × 12 × 430) / 10³ = 247.68 kN
 *   φR_n,b = 0.75 × 247.68 = 185.8 kN
 *   F_Rd = 4 × 87.6504 = 350.6 kN — shear governs; 350.6 < 594.0, so the
 *   connection governs the joint
 */
export const STEEL_CONNECTION_EXAMPLE: WorkedExample = {
  title: "Bolted connection — four M20 grade 8.8 bolts, single shear (EC3 §3.6)",
  summary:
    "Four M20 grade 8.8 bolts in single shear on the 200 × 12 mm S275 bar to BS EN 1993-1-8 §3.6: each bolt shears at 94.1 kN and bears at 206.4 kN, so the joint resists 376.3 kN — shear governs the bolts, and the connection governs the joint against the bar's 579.6 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC3" },
    { label: "Bolts", value: "4 × M20 grade 8.8" },
    { label: "Shear planes per bolt", value: "1" },
    { label: "Hole diameter d_0", value: "22 mm" },
    { label: "Plate", value: "200 × 12 mm, f_u 430 MPa" },
    { label: "Geometry", value: "e_1 70 mm, e_2 40 mm, p_1 90 mm" },
    { label: "Member tension resistance", value: "579.6 kN" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1993-1-8", unit: "", role: "given" },
    { symbol: "n", name: "Number of bolts", value: "4", unit: "", role: "given" },
    { symbol: "n_{planes}", name: "Shear planes per bolt", value: "1", unit: "", role: "given" },
    { symbol: "d", name: "Bolt diameter", value: "20", unit: "mm", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "t", name: "Plate thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "e_1", name: "End distance", value: "70", unit: "mm", role: "given" },
    { symbol: "e_2", name: "Edge distance", value: "40", unit: "mm", role: "given" },
    { symbol: "p_1", name: "Pitch along the load", value: "90", unit: "mm", role: "given" },
    { symbol: "f_u", name: "Plate ultimate strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "F_{v,Rd}", name: "Shear resistance per bolt", value: "94.1", unit: "kN", role: "derived" },
    { symbol: "F_{b,Rd}", name: "Bearing resistance per bolt", value: "206.4", unit: "kN", role: "derived" },
    { symbol: "F_{Rd}", name: "Connection resistance", value: "376.3", unit: "kN", role: "derived" },
    { symbol: "N_{t,Rd}", name: "Member tension resistance", value: "579.6", unit: "kN", role: "given" },
  ],
  results: [
    { key: "F_v_Rd", symbol: "F_{v,Rd}", label: "Shear resistance per bolt", value: 94.1, unit: "kN", classification: "result" },
    { key: "F_b_Rd", symbol: "F_{b,Rd}", label: "Bearing resistance per bolt", value: 206.4, unit: "kN", classification: "result" },
    { key: "F_Rd", symbol: "F_{Rd}", label: "Connection resistance", value: 376.3, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "one bolt group, load shared equally between the bolts — true only for a compact, well-fitted joint",
    "four bolts read as two lines of two (two across the plate width, two rows at pitch p1) — the tension lesson's section has two holes across",
    "BS EN 1993-1-8 §3.6: shear and bearing per bolt, group resistance n times the smaller per-bolt value",
  ],
  steps: [
    {
      label: "Bolt geometry — minimum distances (EN 1993-1-8 Table 3.3)",
      expression: "e_1,\\,e_2 \\ge 1.2d_0,\\quad p_1 \\ge 2.2d_0,\\quad p_2 \\ge 2.4d_0",
      substituted: "e1 = 70 mm ≥ 26.4 mm (1.2d₀);  e2 = 40 mm ≥ 26.4 mm (1.2d₀);  p1 = 90 mm ≥ 48.4 mm (2.2d₀);  p2 = 120 mm ≥ 52.8 mm (2.4d₀)  →  all four minima met",
      value: 120.0,
      unit: "mm",
      citation: "BS EN 1993-1-8:2005, §3.6",
      formulaId: "bolt-geometry",
      note: "all four Table 3.3 minima are met, so the bearing formulae may be used — the maxima (e₁, e₂ ≤ 4t + 40 mm; p₁, p₂ limits) are not validated here",
    },
    {
      label: "Shear resistance per bolt",
      expression: "F_{v,Rd} = \\frac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
      substituted: "α_v = 0.6 (grade 8.8, threads in the shear plane): 0.6 × 800 × 245 ÷ 1.25 = 94080 N = 94.1 kN",
      value: 94.1,
      unit: "kN",
      citation: "BS EN 1993-1-8:2005, §3.6",
      formulaId: "bolt-shear",
      note: "One shear plane, threads in it — α_v = 0.6. A bolt in double shear would resist twice this.",
    },
    {
      label: "Bearing resistance per bolt",
      expression: "F_{b,Rd} = \\frac{k_1\\,\\alpha_b\\,f_u\\,d\\,t}{\\gamma_{M2}}",
      substituted: "k₁ = min(2.8·40/22 − 1.7, 1.4·120/22 − 1.7, 2.5) = 2.5; α_b = min(70/(3·22), 90/(3·22) − 1/4, 800/430, 1.0) = 1; F_b,Rd = 2.5 × 1 × 430 × 20 × 12 ÷ 1.25 = 206400 N = 206.4 kN",
      value: 206.4,
      unit: "kN",
      citation: "BS EN 1993-1-8:2005, §3.6",
      formulaId: "bolt-bearing",
      note: "Bearing is the plate crushing against the bolt shank — it grows with plate thickness and bolt diameter.",
    },
    {
      label: "Connection resistance (4 bolts)",
      expression: "F_{Rd} = n\\,\\min(F_{v,Rd},\\,F_{b,Rd})",
      substituted: "4 × min(94.08, 206.4) = 4 × 94.08 = 376.32 kN = 376.3 kN",
      value: 376.3,
      unit: "kN",
      citation: "BS EN 1993-1-8:2005, §3.6",
      formulaId: "bolt-group",
      note: "Shear governs per bolt, so shear governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted.",
    },
    {
      label: "Check against the member",
      expression: "F_{Rd} = 376.3\\ \\text{kN} < N_{t,Rd} = 579.6\\ \\text{kN}",
      substituted: "376.3 < 579.6 — the connection governs the joint",
      value: 376.3,
      unit: "kN",
      citation: "BS EN 1993-1-8:2005, §3.6",
      formulaId: "connection-governs",
      note: "The member could carry more, but the joint fails first. A chain is its weakest link — here the link is the bolts. More bolts, or double shear, would be needed to use the member fully.",
    },
  ],
  plot: {
    kind: "bolted_connection",
    nBolts: 4,
    rows: 2,
    cols: 2,
    d: 20.0,
    d0: 22.0,
    t: 12.0,
    b: 200.0,
    e1: 70.0,
    e2: 40.0,
    p1: 90.0,
    p2: 120.0,
    lengthMm: 230.0,
    fVRd: 94.1,
    fBRd: 206.4,
    fRd: 376.3,
    governing: "shear",
    memberResistance: 579.6,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "bolt_geometry_minima",
      passed: true,
      detail: "all four Table 3.3 minima met: e1 = 70 mm ≥ 26.4 mm (1.2d₀);  e2 = 40 mm ≥ 26.4 mm (1.2d₀);  p1 = 90 mm ≥ 48.4 mm (2.2d₀);  p2 = 120 mm ≥ 52.8 mm (2.4d₀)",
    },
    {
      name: "shear_governs_bolt",
      passed: true,
      detail: "F_{v,Rd} = 94.1 kN vs F_{b,Rd} = 206.4 kN per bolt — the bolt shears before the plate bears",
    },
    {
      name: "connection_governs_joint",
      passed: true,
      detail: "376.3 kN (connection) vs 579.6 kN (member) — the joint, not the bar, sets the capacity",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_bolted_connection",
    moduleVersion: "0.1.0",
    formulaId: "bolt-shear",
    formulaLatex: "F_{v,Rd} = \\dfrac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
    standard: "BS EN 1993-1-8:2005, §3.6",
  },
};

export const STEEL_CONNECTION_BS5950_EXAMPLE: WorkedExample = {
  title: "Bolted connection — four M20 grade 8.8 bolts, single shear (BS 5950-1 §6.3)",
  summary:
    "The same joint to BS 5950-1 §6.3: each bolt shears at 91.9 kN (p_s = 375 N/mm², Table 30) and bears at 110.4 kN (p_bs = 460 N/mm², Table 32), so the joint resists 367.5 kN — shear governs the bolts, and the connection governs the joint against the bar's 617.8 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 5950-1" },
    { label: "Bolts", value: "4 × M20 grade 8.8" },
    { label: "Shear planes per bolt", value: "1" },
    { label: "Hole diameter d_0", value: "22 mm" },
    { label: "Plate", value: "200 × 12 mm, f_u 430 MPa" },
    { label: "Geometry", value: "e_1 70 mm, e_2 40 mm, p_1 90 mm" },
    { label: "Member tension resistance", value: "617.8 kN" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 5950-1", unit: "", role: "given" },
    { symbol: "n", name: "Number of bolts", value: "4", unit: "", role: "given" },
    { symbol: "n_{planes}", name: "Shear planes per bolt", value: "1", unit: "", role: "given" },
    { symbol: "d", name: "Bolt diameter", value: "20", unit: "mm", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "t", name: "Plate thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "e_1", name: "End distance", value: "70", unit: "mm", role: "given" },
    { symbol: "e_2", name: "Edge distance", value: "40", unit: "mm", role: "given" },
    { symbol: "p_1", name: "Pitch along the load", value: "90", unit: "mm", role: "given" },
    { symbol: "f_u", name: "Plate ultimate strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "P_s", name: "Shear resistance per bolt", value: "91.9", unit: "kN", role: "derived" },
    { symbol: "P_{bs}", name: "Bearing resistance per bolt", value: "110.4", unit: "kN", role: "derived" },
    { symbol: "F_{Rd}", name: "Connection resistance", value: "367.5", unit: "kN", role: "derived" },
    { symbol: "N_{t,Rd}", name: "Member tension resistance", value: "617.8", unit: "kN", role: "given" },
  ],
  results: [
    { key: "F_v_Rd", symbol: "P_s", label: "Shear resistance per bolt", value: 91.9, unit: "kN", classification: "result" },
    { key: "F_b_Rd", symbol: "P_{bs}", label: "Bearing resistance per bolt", value: 110.4, unit: "kN", classification: "result" },
    { key: "F_Rd", symbol: "F_{Rd}", label: "Connection resistance", value: 367.5, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "one bolt group, load shared equally between the bolts — true only for a compact, well-fitted joint",
    "four bolts read as two lines of two (two across the plate width, two rows at pitch p1) — the tension lesson's section has two holes across",
    "BS 5950-1:2000 §6.3: shear capacity P_s = p_s·A_s (Table 30) and bearing capacity P_bs (Table 32, §6.3.3.3), group n times the smaller",
  ],
  steps: [
    {
      label: "Shear capacity per bolt (BS 5950-1 Table 30)",
      expression: "P_s = p_s\\,A_s",
      substituted: "p_s = 375 N/mm² (Table 30, grade 8.8, threads in the shear plane): 375 × 245 ÷ 10³ = 91.9 kN",
      value: 91.9,
      unit: "kN",
      citation: "BS 5950-1:2000, §6.3",
      formulaId: "bolt-shear-bs5950",
      note: "One shear plane. A bolt in double shear would resist twice this.",
    },
    {
      label: "Bearing capacity per bolt (BS 5950-1 §6.3.3.3)",
      expression: "P_{bs} = k_{bs}\\,d\\,t\\,p_{bs} \\le 0.5\\,k_{bs}\\,e\\,t\\,p_{bs}",
      substituted: "p_bs = 460 N/mm² (Table 32, S275); k_bs = 1.0 (standard holes): P_bs = min(20 × 12 × 460, 0.5 × 70 × 12 × 460) ÷ 10³ = min(110.4, 193.2) = 110.4 kN",
      value: 110.4,
      unit: "kN",
      citation: "BS 5950-1:2000, §6.3",
      formulaId: "bolt-bearing-bs5950",
      note: "Bearing is the plate crushing against the bolt shank; the 0.5·e·t·p_bs term is the end-distance (tear-out) limit — it binds only on a short end distance.",
    },
    {
      label: "Connection resistance (4 bolts)",
      expression: "F_{Rd} = n\\,\\min(F_{v,Rd},\\,F_{b,Rd})",
      substituted: "4 × min(91.875, 110.4) = 4 × 91.875 = 367.5 kN = 367.5 kN",
      value: 367.5,
      unit: "kN",
      citation: "BS 5950-1:2000, §6.3",
      formulaId: "bolt-group",
      note: "Shear governs per bolt, so shear governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted.",
    },
    {
      label: "Check against the member",
      expression: "F_{Rd} = 367.5\\ \\text{kN} < N_{t,Rd} = 617.8\\ \\text{kN}",
      substituted: "367.5 < 617.8 — the connection governs the joint",
      value: 367.5,
      unit: "kN",
      citation: "BS 5950-1:2000, §6.3",
      formulaId: "connection-governs",
      note: "The member could carry more, but the joint fails first. A chain is its weakest link — here the link is the bolts. More bolts, or double shear, would be needed to use the member fully.",
    },
  ],
  plot: {
    kind: "bolted_connection",
    nBolts: 4,
    rows: 2,
    cols: 2,
    d: 20.0,
    d0: 22.0,
    t: 12.0,
    b: 200.0,
    e1: 70.0,
    e2: 40.0,
    p1: 90.0,
    p2: 120.0,
    lengthMm: 230.0,
    fVRd: 91.9,
    fBRd: 110.4,
    fRd: 367.5,
    governing: "shear",
    memberResistance: 579.6,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "shear_governs_bolt",
      passed: true,
      detail: "P_s = 91.9 kN vs P_{bs} = 110.4 kN per bolt — the bolt shears before the plate bears",
    },
    {
      name: "connection_governs_joint",
      passed: true,
      detail: "367.5 kN (connection) vs 617.8 kN (member) — the joint, not the bar, sets the capacity",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_bolted_connection",
    moduleVersion: "0.1.0",
    formulaId: "bolt-shear",
    formulaLatex: "F_{v,Rd} = \\dfrac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
    standard: "BS 5950-1:2000, §6.3",
  },
};

export const STEEL_CONNECTION_AISC_EXAMPLE: WorkedExample = {
  title: "Bolted connection — four M20 A325 bolts, single shear (AISC 360 Ch. J)",
  summary:
    "The same joint to AISC 360 Ch. J (LRFD): each A325 bolt shears at 87.7 kN (F_nv = 372 MPa, Table J3.2) and bears at 185.8 kN (tearout L_c = 59 mm), so the joint resists 350.6 kN — shear governs the bolts, and the connection governs the joint against the bar's 594.0 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "AISC 360" },
    { label: "Bolts", value: "4 × M20 A325" },
    { label: "Shear planes per bolt", value: "1" },
    { label: "Hole diameter d_0", value: "22 mm" },
    { label: "Plate", value: "200 × 12 mm, F_u 430 MPa" },
    { label: "Geometry", value: "e_1 70 mm, e_2 40 mm, p_1 90 mm" },
    { label: "Member tension resistance", value: "594 kN" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "AISC 360", unit: "", role: "given" },
    { symbol: "n", name: "Number of bolts", value: "4", unit: "", role: "given" },
    { symbol: "n_{planes}", name: "Shear planes per bolt", value: "1", unit: "", role: "given" },
    { symbol: "d", name: "Bolt diameter", value: "20", unit: "mm", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "t", name: "Plate thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "e_1", name: "End distance", value: "70", unit: "mm", role: "given" },
    { symbol: "e_2", name: "Edge distance", value: "40", unit: "mm", role: "given" },
    { symbol: "p_1", name: "Pitch along the load", value: "90", unit: "mm", role: "given" },
    { symbol: "f_u", name: "Plate ultimate strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "\\phi R_{n,v}", name: "Shear resistance per bolt", value: "87.7", unit: "kN", role: "derived" },
    { symbol: "\\phi R_{n,b}", name: "Bearing resistance per bolt", value: "185.8", unit: "kN", role: "derived" },
    { symbol: "F_{Rd}", name: "Connection resistance", value: "350.6", unit: "kN", role: "derived" },
    { symbol: "N_{t,Rd}", name: "Member tension resistance", value: "594.0", unit: "kN", role: "given" },
  ],
  results: [
    { key: "F_v_Rd", symbol: "\\phi R_{n,v}", label: "Shear resistance per bolt", value: 87.7, unit: "kN", classification: "result" },
    { key: "F_b_Rd", symbol: "\\phi R_{n,b}", label: "Bearing resistance per bolt", value: 185.8, unit: "kN", classification: "result" },
    { key: "F_Rd", symbol: "F_{Rd}", label: "Connection resistance", value: 350.6, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "one bolt group, load shared equally between the bolts — true only for a compact, well-fitted joint",
    "four bolts read as two lines of two (two across the plate width, two rows at pitch p1) — the tension lesson's section has two holes across",
    "AISC 360 Ch. J (LRFD): bolt shear §J3.6 with Table J3.2, bearing / tearout §J3.10 with φ = 0.75, group n times the smaller per-bolt value",
  ],
  steps: [
    {
      label: "Shear strength per bolt (AISC 360 §J3.6, Table J3.2)",
      expression: "\\phi R_n = 0.75\\,F_{nv}\\,A_b",
      substituted: "F_nv = 372 MPa (A325, threads in the shear plane, Table J3.2); A_b = π·20²/4 = 314.16 mm²: 0.75 × 372 × 314.16 ÷ 10³ = 87.7 kN",
      value: 87.7,
      unit: "kN",
      citation: "AISC 360, Ch. J",
      formulaId: "bolt-shear-aisc",
      note: "φ = 0.75. One shear plane — a bolt in double shear would resist twice this.",
    },
    {
      label: "Bearing / tearout strength per bolt (AISC 360 §J3.10)",
      expression: "R_n = \\min(1.2\\,L_c\\,t\\,F_u,\\ 2.4\\,d\\,t\\,F_u),\\quad \\phi = 0.75",
      substituted: "L_c = min(70 − 22/2, 90 − 22) = min(59, 68) = 59 mm; R_n = min(1.2 × 59 × 12 × 430, 2.4 × 20 × 12 × 430) ÷ 10³ = min(365.33, 247.68) = 247.68 kN → φR_n = 0.75 × 247.68 = 185.8 kN",
      value: 185.8,
      unit: "kN",
      citation: "AISC 360, Ch. J",
      formulaId: "bolt-bearing-aisc",
      note: "Tearout (the plate ripping out from the hole to the end) against bearing (the hole wall crushing) — the smaller governs. Deformation at the hole is a design consideration, so the bearing cap is 2.4·d·t·F_u, not 3.0.",
    },
    {
      label: "Connection resistance (4 bolts)",
      expression: "F_{Rd} = n\\,\\min(F_{v,Rd},\\,F_{b,Rd})",
      substituted: "4 × min(87.6504, 185.76) = 4 × 87.6504 = 350.6017 kN = 350.6 kN",
      value: 350.6,
      unit: "kN",
      citation: "AISC 360, Ch. J",
      formulaId: "bolt-group",
      note: "Shear governs per bolt, so shear governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted.",
    },
    {
      label: "Check against the member",
      expression: "F_{Rd} = 350.6\\ \\text{kN} < N_{t,Rd} = 594\\ \\text{kN}",
      substituted: "350.6 < 594 — the connection governs the joint",
      value: 350.6,
      unit: "kN",
      citation: "AISC 360, Ch. J",
      formulaId: "connection-governs",
      note: "The member could carry more, but the joint fails first. A chain is its weakest link — here the link is the bolts. More bolts, or double shear, would be needed to use the member fully.",
    },
  ],
  plot: {
    kind: "bolted_connection",
    nBolts: 4,
    rows: 2,
    cols: 2,
    d: 20.0,
    d0: 22.0,
    t: 12.0,
    b: 200.0,
    e1: 70.0,
    e2: 40.0,
    p1: 90.0,
    p2: 120.0,
    lengthMm: 230.0,
    fVRd: 87.7,
    fBRd: 185.8,
    fRd: 350.6,
    governing: "shear",
    memberResistance: 579.6,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "shear_governs_bolt",
      passed: true,
      detail: "\\phi R_{n,v} = 87.7 kN vs \\phi R_{n,b} = 185.8 kN per bolt — the bolt shears before the plate bears",
    },
    {
      name: "connection_governs_joint",
      passed: true,
      detail: "350.6 kN (connection) vs 594.0 kN (member) — the joint, not the bar, sets the capacity",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_bolted_connection",
    moduleVersion: "0.1.0",
    formulaId: "bolt-shear",
    formulaLatex: "F_{v,Rd} = \\dfrac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
    standard: "AISC 360, Ch. J",
  },
};
