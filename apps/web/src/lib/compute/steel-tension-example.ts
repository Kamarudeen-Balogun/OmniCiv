import type { WorkedExample } from "./types";

/**
 * Verifiable examples: the steel-design course's tension member — a
 * 200 × 12 mm S275 flat bar with two 22 mm bolt holes (module
 * struct.steel_tension). Every value below is copied from the engine's
 * golden tests (services/compute/tests/test_steel_tension.py) so the
 * fallback shows exactly what the live engine returns for the same bar.
 *
 * Golden bar (all codes; f_y = 275 MPa, f_u = 430 MPa):
 *   A = 200 × 12 = 2400 mm²;  A_net = (200 − 2 × 22) × 12 = 1872 mm²
 * EC3 (BS EN 1993-1-1 §6.2.3 — the lesson's worked member):
 *   N_pl,Rd = 2400 × 275 / 1.0 = 660.0 kN
 *   N_u,Rd = 0.9 × 1872 × 430 / 1.25 = 579.6 kN — the holes govern
 * BS 5950-1 (§4.6, cl 3.4.3, K_e = 1.2):
 *   A_e = 1.2 × 1872 = 2246.4 mm²;  P_t,net = 275 × 2246.4 / 10³ = 617.8 kN
 *   against P_t,gross = 660.0 kN — the holes govern, at 617.8 kN
 * AISC 360 (Ch. D, LRFD):
 *   yielding 0.90 × 275 × 2400 / 10³ = 594.0 kN;  rupture
 *   0.75 × 430 × 1872 / 10³ = 603.7 kN — yielding governs, at 594.0 kN
 */
export const STEEL_TENSION_EXAMPLE: WorkedExample = {
  title: "Steel tension member — 200 × 12 mm S275 bar, two 22 mm holes (EC3 §6.2.3)",
  summary:
    "A 200 × 12 mm S275 flat bar with two 22 mm bolt holes to BS EN 1993-1-1 §6.2.3: the gross section yields at 660.0 kN, the net section ruptures at 579.6 kN — the holes govern, so the bar resists 579.6 kN in tension.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC3" },
    { label: "Bar", value: "200 × 12 mm" },
    { label: "Yield strength f_y", value: "275 MPa" },
    { label: "Ultimate strength f_u", value: "430 MPa" },
    { label: "Holes across the section", value: "2 × ⌀22 mm" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1993-1-1", unit: "", role: "given" },
    { symbol: "b", name: "Bar width", value: "200", unit: "mm", role: "given" },
    { symbol: "t", name: "Bar thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "n", name: "Holes across the section", value: "2", unit: "", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "f_y", name: "Yield strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "f_u", name: "Ultimate tensile strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "A", name: "Gross area", value: "2400.0", unit: "mm²", role: "derived" },
    { symbol: "A_{net}", name: "Net area at the holes", value: "1872.0", unit: "mm²", role: "derived" },
    { symbol: "A_e", name: "Effective net area", value: "1872.0", unit: "mm²", role: "derived" },
    { symbol: "N_{t,Rd}", name: "Design tension resistance", value: "579.6", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "A_gross", symbol: "A", label: "Gross cross-sectional area", value: 2400, unit: "mm²", classification: "result" },
    { key: "A_net", symbol: "A_{net}", label: "Net cross-sectional area", value: 1872, unit: "mm²", classification: "result" },
    { key: "A_eff", symbol: "A_e", label: "Effective cross-sectional area", value: 1872, unit: "mm²", classification: "result" },
    { key: "N_pl_Rd", symbol: "N_{pl,Rd}", label: "Plastic resistance of the gross section", value: 660, unit: "kN", classification: "result" },
    { key: "N_u_Rd", symbol: "N_{u,Rd}", label: "Ultimate resistance of the net section", value: 579.6, unit: "kN", classification: "result" },
    { key: "N_t_Rd", symbol: "N_{t,Rd}", label: "Design tension resistance", value: 579.6, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "flat bar with one line of bolt holes across the section at the critical cross-section",
    "BS EN 1993-1-1 §6.2.3: tension resistance is the smaller of the plastic resistance of the gross section and the ultimate resistance of the net section",
    "holes are round and drilled in one line — staggered holes (the s²/4g addition to the net width) are not covered",
    "EC3 applies no K_e or shear-lag factor to the net area — A_eff = A_net; the 0.9 in N_u,Rd carries the hole effect",
  ],
  steps: [
    {
      label: "Gross cross-sectional area",
      expression: "A = b\\,t",
      substituted: "200 × 12 = 2400 mm²",
      value: 2400,
      unit: "mm²",
      citation: "BS EN 1993-1-1:2005, §6.2.3",
      formulaId: "tension-gross-area",
      note: "The full bar, away from any holes.",
    },
    {
      label: "Net area at the holes",
      expression: "A_{net} = (b - n\\,d_0)\\,t",
      substituted: "(200 − 2 × 22) × 12 = 156 × 12 = 1872 mm²",
      value: 1872,
      unit: "mm²",
      citation: "BS EN 1993-1-1:2005, §6.2.3",
      formulaId: "tension-net-area",
      note: "Every hole removes material from the cross-section — the net area is what actually carries the load at the connection.",
    },
    {
      label: "Plastic resistance (gross section)",
      expression: "N_{pl,Rd} = \\frac{A\\,f_y}{\\gamma_{M0}}",
      substituted: "2400 × 275 ÷ 1 = 660000 N = 660 kN",
      value: 660,
      unit: "kN",
      citation: "BS EN 1993-1-1:2005, §6.2.3",
      formulaId: "tension-plastic",
      note: "The whole section yielding — the upper bound, reached only away from the holes.",
    },
    {
      label: "Ultimate resistance (net section)",
      expression: "N_{u,Rd} = \\frac{0.9\\,A_{net}\\,f_u}{\\gamma_{M2}}",
      substituted: "0.9 × 1872 × 430 ÷ 1.25 = 579571.2 N = 579.6 kN",
      value: 579.6,
      unit: "kN",
      citation: "BS EN 1993-1-1:2005, §6.2.3",
      formulaId: "tension-ultimate",
      note: "The 0.9 accounts for the stress concentration at the holes — the net section fails before the gross section can yield everywhere.",
    },
    {
      label: "Design tension resistance",
      expression: "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
      substituted: "min(660, 579.6) = 579.6 kN — the net section governs",
      value: 579.6,
      unit: "kN",
      citation: "BS EN 1993-1-1:2005, §6.2.3",
      formulaId: "tension-governs",
      note: "The holes govern. Drilling more holes, or larger ones, would cut the resistance further — the connection details decide the member.",
    },
  ],
  plot: {
    kind: "tension_bar",
    b: 200.0,
    t: 12.0,
    nHoles: 2,
    d0: 22.0,
    A: 2400.0,
    ANet: 1872.0,
    ntRd: 579.6,
    governing: "net section",
    lengthMm: 600.0,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "governing_limit_state",
      passed: true,
      detail: "design tension resistance 579.6 kN is the smaller of the plastic resistance of the gross section 660.0 kN and the ultimate resistance of the net section 579.6 kN — the net section governs (EN 1993-1-1 §6.2.3)",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_tension",
    moduleVersion: "0.1.0",
    formulaId: "tension-governs",
    formulaLatex: "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
    standard: "BS EN 1993-1-1:2005, §6.2.3",
  },
};

export const STEEL_TENSION_BS5950_EXAMPLE: WorkedExample = {
  title: "Steel tension member — 200 × 12 mm S275 bar, two 22 mm holes (BS 5950-1 §4.6)",
  summary:
    "The same bar to BS 5950-1 §4.6: the effective area is 2246.4 mm² (K_e = 1.2 on the net area), the net-section capacity is 617.8 kN against a gross capacity of 660.0 kN — the holes govern again, at 617.8 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 5950-1" },
    { label: "Bar", value: "200 × 12 mm" },
    { label: "Yield strength p_y", value: "275 MPa" },
    { label: "Ultimate strength f_u", value: "430 MPa" },
    { label: "Holes across the section", value: "2 × ⌀22 mm" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 5950-1", unit: "", role: "given" },
    { symbol: "b", name: "Bar width", value: "200", unit: "mm", role: "given" },
    { symbol: "t", name: "Bar thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "n", name: "Holes across the section", value: "2", unit: "", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "f_y", name: "Yield strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "f_u", name: "Ultimate tensile strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "A", name: "Gross area", value: "2400.0", unit: "mm²", role: "derived" },
    { symbol: "A_{net}", name: "Net area at the holes", value: "1872.0", unit: "mm²", role: "derived" },
    { symbol: "A_e", name: "Effective net area", value: "2246.4", unit: "mm²", role: "derived" },
    { symbol: "P_t", name: "Design tension resistance", value: "617.8", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "A_gross", symbol: "A", label: "Gross cross-sectional area", value: 2400, unit: "mm²", classification: "result" },
    { key: "A_net", symbol: "A_{net}", label: "Net cross-sectional area", value: 1872, unit: "mm²", classification: "result" },
    { key: "A_eff", symbol: "A_e", label: "Effective cross-sectional area", value: 2246.4, unit: "mm²", classification: "result" },
    { key: "N_pl_Rd", symbol: "P_{t,gross}", label: "Plastic resistance of the gross section", value: 660, unit: "kN", classification: "result" },
    { key: "N_u_Rd", symbol: "P_{t,net}", label: "Ultimate resistance of the net section", value: 617.8, unit: "kN", classification: "result" },
    { key: "N_t_Rd", symbol: "P_t", label: "Design tension resistance", value: 617.8, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "flat bar with one line of bolt holes across the section at the critical cross-section",
    "BS 5950-1:2000 §4.6.1 with the effective net area of cl 3.4.3 (K_e = 1.2 S275, 1.1 S355), capped at the gross-section capacity",
    "holes are round and drilled in one line — staggered holes (the s²/4g addition to the net width) are not covered",
  ],
  steps: [
    {
      label: "Gross cross-sectional area",
      expression: "A = b\\,t",
      substituted: "200 × 12 = 2400 mm²",
      value: 2400,
      unit: "mm²",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-gross-area",
      note: "The full bar, away from any holes.",
    },
    {
      label: "Net area at the holes",
      expression: "A_{net} = (b - n\\,d_0)\\,t",
      substituted: "(200 − 2 × 22) × 12 = 156 × 12 = 1872 mm²",
      value: 1872,
      unit: "mm²",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-net-area",
      note: "Every hole removes material from the cross-section — the net area is what actually carries the load at the connection.",
    },
    {
      label: "Effective net area (BS 5950-1 cl 3.4.3)",
      expression: "A_e = K_e\\,A_n \\le A",
      substituted: "K_e = 1.2 (S275): A_e = 1.2 × 1872 = 2246.4 mm² → A_e = 2246.4 mm²",
      value: 2246.4,
      unit: "mm²",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-effective-area",
      note: "K_e allows for the stress distribution at a bolted connection — 1.2 for S275, 1.1 for S355 (cl 3.4.3). The effective area can never exceed the gross area.",
    },
    {
      label: "Tension capacity — gross section",
      expression: "P_{t,gross} = p_y\\,A",
      substituted: "275 × 2400 ÷ 10³ = 660 kN",
      value: 660,
      unit: "kN",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-bs5950-gross",
      note: "The whole section at its design strength — the upper bound, reached only away from the holes.",
    },
    {
      label: "Tension capacity — net section",
      expression: "P_{t,net} = p_y\\,A_e",
      substituted: "275 × 2246.4 ÷ 10³ = 617.8 kN",
      value: 617.8,
      unit: "kN",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-bs5950-net",
      note: "The effective net section at the holes — the holes govern whenever this is below the gross-section capacity.",
    },
    {
      label: "Design tension resistance",
      expression: "P_t = \\min(P_{t,gross},\\,P_{t,net})",
      substituted: "min(660, 617.8) = 617.8 kN — the net section governs",
      value: 617.8,
      unit: "kN",
      citation: "BS 5950-1:2000, §4.6",
      formulaId: "tension-governs",
    },
  ],
  plot: {
    kind: "tension_bar",
    b: 200.0,
    t: 12.0,
    nHoles: 2,
    d0: 22.0,
    A: 2400.0,
    ANet: 1872.0,
    ntRd: 617.8,
    governing: "net section",
    lengthMm: 600.0,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "governing_limit_state",
      passed: true,
      detail: "design tension resistance 617.8 kN is the smaller of the gross-section capacity 660.0 kN and the net-section capacity 617.8 kN — the net section governs (BS 5950-1 §4.6.1)",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_tension",
    moduleVersion: "0.1.0",
    formulaId: "tension-governs",
    formulaLatex: "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
    standard: "BS 5950-1:2000, §4.6",
  },
};

export const STEEL_TENSION_AISC_EXAMPLE: WorkedExample = {
  title: "Steel tension member — 200 × 12 mm S275 bar, two 22 mm holes (AISC 360 Ch. D)",
  summary:
    "The same bar to AISC 360 Ch. D (LRFD): yielding of the gross section gives 594.0 kN against 603.7 kN for rupture of the effective net section — yielding governs, at 594.0 kN.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "AISC 360" },
    { label: "Bar", value: "200 × 12 mm" },
    { label: "Yield strength F_y", value: "275 MPa" },
    { label: "Ultimate strength F_u", value: "430 MPa" },
    { label: "Holes across the section", value: "2 × ⌀22 mm" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "AISC 360", unit: "", role: "given" },
    { symbol: "b", name: "Bar width", value: "200", unit: "mm", role: "given" },
    { symbol: "t", name: "Bar thickness", value: "12", unit: "mm", role: "given" },
    { symbol: "n", name: "Holes across the section", value: "2", unit: "", role: "given" },
    { symbol: "d_0", name: "Hole diameter", value: "22", unit: "mm", role: "given" },
    { symbol: "f_y", name: "Yield strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "f_u", name: "Ultimate tensile strength", value: "430", unit: "MPa", role: "given" },
    { symbol: "A", name: "Gross area", value: "2400.0", unit: "mm²", role: "derived" },
    { symbol: "A_{net}", name: "Net area at the holes", value: "1872.0", unit: "mm²", role: "derived" },
    { symbol: "A_e", name: "Effective net area", value: "1872.0", unit: "mm²", role: "derived" },
    { symbol: "\\phi_t P_n", name: "Design tension resistance", value: "594.0", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "A_gross", symbol: "A", label: "Gross cross-sectional area", value: 2400, unit: "mm²", classification: "result" },
    { key: "A_net", symbol: "A_{net}", label: "Net cross-sectional area", value: 1872, unit: "mm²", classification: "result" },
    { key: "A_eff", symbol: "A_e", label: "Effective cross-sectional area", value: 1872, unit: "mm²", classification: "result" },
    { key: "N_pl_Rd", symbol: "\\phi_t P_{n,yield}", label: "Plastic resistance of the gross section", value: 594, unit: "kN", classification: "result" },
    { key: "N_u_Rd", symbol: "\\phi_t P_{n,rupture}", label: "Ultimate resistance of the net section", value: 603.7, unit: "kN", classification: "result" },
    { key: "N_t_Rd", symbol: "\\phi_t P_n", label: "Design tension resistance", value: 594, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "flat bar with one line of bolt holes across the section at the critical cross-section",
    "AISC 360 Ch. D (LRFD): tensile yielding on the gross section (§D2, φ_t = 0.90) and tensile rupture on the effective net section (§D3, φ_t = 0.75)",
    "holes are round and drilled in one line — staggered holes (the s²/4g addition to the net width) are not covered",
  ],
  steps: [
    {
      label: "Gross cross-sectional area",
      expression: "A = b\\,t",
      substituted: "200 × 12 = 2400 mm²",
      value: 2400,
      unit: "mm²",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-gross-area",
      note: "The full bar, away from any holes.",
    },
    {
      label: "Net area at the holes",
      expression: "A_{net} = (b - n\\,d_0)\\,t",
      substituted: "(200 − 2 × 22) × 12 = 156 × 12 = 1872 mm²",
      value: 1872,
      unit: "mm²",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-net-area",
      note: "Every hole removes material from the cross-section — the net area is what actually carries the load at the connection.",
    },
    {
      label: "Effective net area (AISC 360 §D3)",
      expression: "A_e = U\\,A_n",
      substituted: "U = 1 (Table D3.1 case 7 — plate bolted through its full width): A_e = 1 × 1872 = 1872 mm²",
      value: 1872,
      unit: "mm²",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-effective-area",
      note: "U is the shear-lag factor — 1.0 only when the load is transmitted directly to all elements of the section.",
    },
    {
      label: "Tensile yielding — gross section (AISC 360 §D2)",
      expression: "\\phi_t P_n = 0.90\\,F_y\\,A_g",
      substituted: "0.90 × 275 × 2400 ÷ 10³ = 594 kN",
      value: 594,
      unit: "kN",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-aisc-yield",
      note: "Yielding across the whole section — ductile, with warning. φ_t = 0.90.",
    },
    {
      label: "Tensile rupture — net section (AISC 360 §D3)",
      expression: "\\phi_t P_n = 0.75\\,F_u\\,A_e",
      substituted: "0.75 × 430 × 1872 ÷ 10³ = 603.7 kN",
      value: 603.7,
      unit: "kN",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-aisc-rupture",
      note: "Rupture at the holes — sudden, with little warning, so the resistance factor is lower (φ_t = 0.75).",
    },
    {
      label: "Design tensile strength",
      expression: "\\phi_t P_n = \\min(0.90\\,F_y A_g,\\,0.75\\,F_u A_e)",
      substituted: "min(594, 603.7) = 594 kN — yielding on the gross section governs",
      value: 594,
      unit: "kN",
      citation: "AISC 360, Ch. D",
      formulaId: "tension-governs",
    },
  ],
  plot: {
    kind: "tension_bar",
    b: 200.0,
    t: 12.0,
    nHoles: 2,
    d0: 22.0,
    A: 2400.0,
    ANet: 1872.0,
    ntRd: 594.0,
    governing: "yielding on the gross section",
    lengthMm: 600.0,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "governing_limit_state",
      passed: true,
      detail: "design strength 594.0 kN is the smaller of yielding 594.0 kN and rupture 603.7 kN",
    },
  ],
  provenance: {
    moduleKey: "struct.steel_tension",
    moduleVersion: "0.1.0",
    formulaId: "tension-governs",
    formulaLatex: "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
    standard: "AISC 360, Ch. D",
  },
};
