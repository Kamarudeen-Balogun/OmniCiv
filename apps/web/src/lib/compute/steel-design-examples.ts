import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the steel-design course.
 *
 * There is no engine module for tension members or bolted connections,
 * so these are worked by hand — every number below was checked by hand
 * against the stated inputs (and re-checked with a calculator before
 * authoring). Each example says so in its summary, its assumptions and
 * its provenance: they are teaching calculations, not engine runs. The
 * compression lesson reuses the engine's own
 * COLUMN_BUCKLING_EC3_EXAMPLE instead.
 */

export const STEEL_TENSION_EXAMPLE: WorkedExample = {
  title: "Tension member — gross section versus net section",
  summary:
    "A 200 × 12 mm flat bar in S275 with two 22 mm bolt holes: the plastic resistance is 660 kN, but the net section at the holes only reaches 579.6 kN — the holes govern. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Section", value: "Flat bar 200 × 12 mm, S275 (f_y = 275 MPa, f_u = 430 MPa)" },
    { label: "Holes", value: "2 × 22 mm diameter (M20 bolts) across the section" },
    { label: "Partial factors", value: "γ_M0 = 1.0, γ_M2 = 1.25 (EC3)" },
  ],
  parameters: [
    { symbol: "A", name: "Gross area", value: "2400", unit: "mm²", role: "given" },
    { symbol: "A_{net}", name: "Net area at the holes", value: "1872", unit: "mm²", role: "derived" },
    { symbol: "N_{pl,Rd}", name: "Plastic resistance", value: "660", unit: "kN", role: "derived" },
    { symbol: "N_{u,Rd}", name: "Ultimate (net-section) resistance", value: "579.6", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Npl", symbol: "N_{pl,Rd}", label: "Plastic resistance", value: 660, unit: "kN", classification: "result" },
    { key: "Nu", symbol: "N_{u,Rd}", label: "Ultimate resistance", value: 579.6, unit: "kN", classification: "result" },
    { key: "NtRd", symbol: "N_{t,Rd}", label: "Design tension resistance", value: 579.6, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "EC3 §6.2.3: tension resistance is the smaller of the plastic resistance of the gross section and the ultimate resistance of the net section.",
    "Holes are 22 mm (M20 bolt + clearance); two holes across the section at the critical cross-section.",
  ],
  steps: [
    {
      label: "Gross cross-sectional area",
      expression: "A = b\\,t",
      substituted: "200 × 12 = 2,400 mm²",
      value: 2400,
      unit: "mm²",
      formulaId: "tension-gross-area",
      note: "The full bar, away from any holes.",
    },
    {
      label: "Net area at the holes",
      expression: "A_{net} = (b - n\\,d_0)\\,t",
      substituted: "(200 − 2 × 22) × 12 = 156 × 12 = 1,872 mm²",
      value: 1872,
      unit: "mm²",
      formulaId: "tension-net-area",
      note: "Every hole removes material from the cross-section — the net area is what actually carries the load at the connection.",
    },
    {
      label: "Plastic resistance (gross section)",
      expression: "N_{pl,Rd} = \\frac{A\\,f_y}{\\gamma_{M0}}",
      substituted: "2,400 × 275 ÷ 1.0 = 660,000 N = 660 kN",
      value: 660,
      unit: "kN",
      formulaId: "tension-plastic",
      note: "The whole section yielding — the upper bound, reached only away from the holes.",
    },
    {
      label: "Ultimate resistance (net section)",
      expression: "N_{u,Rd} = \\frac{0.9\\,A_{net}\\,f_u}{\\gamma_{M2}}",
      substituted: "0.9 × 1,872 × 430 ÷ 1.25 = 579,600 N = 579.6 kN",
      value: 579.6,
      unit: "kN",
      formulaId: "tension-ultimate",
      note: "The 0.9 accounts for the stress concentration at the holes — the net section fails before the gross section can yield everywhere.",
    },
    {
      label: "Design tension resistance",
      expression: "N_{t,Rd} = \\min(N_{pl,Rd},\\,N_{u,Rd})",
      substituted: "min(660, 579.6) = 579.6 kN — the net section governs",
      value: 579.6,
      unit: "kN",
      formulaId: "tension-governs",
      note: "The holes govern. Drilling more holes, or larger ones, would cut the resistance further — the connection details decide the member.",
    },
  ],
  checks: [
    {
      name: "Net below gross",
      passed: true,
      detail: "N_u,Rd = 579.6 < N_pl,Rd = 660 kN, as the holes require.",
    },
  ],
  provenance: {
    moduleKey: "hand.steel-design",
    moduleVersion: "1.0",
    formulaId: "tension-ultimate",
    formulaLatex: "N_{u,Rd} = \\frac{0.9\\,A_{net}\\,f_u}{\\gamma_{M2}}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const STEEL_CONNECTION_EXAMPLE: WorkedExample = {
  title: "Bolted connection — shear against bearing",
  summary:
    "Four M20 grade 8.8 bolts in single shear joining the same 200 × 12 mm S275 bar: each bolt resists 94.1 kN in shear against 206.4 kN in bearing, so the group gives 376.3 kN — and the connection, not the member, governs. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Bolts", value: "4 × M20, grade 8.8 (f_ub = 800 MPa), single shear, threads in the shear plane" },
    { label: "Plates", value: "S275 (f_u = 430 MPa), t = 12 mm; end and edge distances adequate (k₁ = 2.5, α_b = 1.0)" },
    { label: "Partial factor", value: "γ_M2 = 1.25 (EC3)" },
    { label: "Member", value: "The 200 × 12 mm bar of the tension lesson (N_t,Rd = 579.6 kN)" },
  ],
  parameters: [
    { symbol: "F_{v,Rd}", name: "Shear resistance per bolt", value: "94.1", unit: "kN", role: "derived" },
    { symbol: "F_{b,Rd}", name: "Bearing resistance per bolt", value: "206.4", unit: "kN", role: "derived" },
    { symbol: "n", name: "Number of bolts", value: "4", unit: "", role: "given" },
    { symbol: "F_{Rd}", name: "Connection resistance", value: "376.3", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Fv", symbol: "F_{v,Rd}", label: "Shear resistance per bolt", value: 94.1, unit: "kN", classification: "result" },
    { key: "Fb", symbol: "F_{b,Rd}", label: "Bearing resistance per bolt", value: 206.4, unit: "kN", classification: "result" },
    { key: "FRd", symbol: "F_{Rd}", label: "Connection resistance (4 bolts)", value: 376.3, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "EC3 §3.6: shear resistance with threads in the shear plane (α_v = 0.6, tensile stress area A_s = 245 mm² for M20).",
    "Bearing with adequate end/edge distances (k₁ = 2.5, α_b = 1.0); the plate, not the bolt, is checked for bearing.",
  ],
  steps: [
    {
      label: "Shear resistance per bolt",
      expression: "F_{v,Rd} = \\frac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
      substituted: "0.6 × 800 × 245 ÷ 1.25 = 94,080 N = 94.1 kN",
      value: 94.1,
      unit: "kN",
      formulaId: "bolt-shear",
      note: "One shear plane, threads in it — α_v = 0.6. A bolt in double shear would resist twice this.",
    },
    {
      label: "Bearing resistance per bolt",
      expression: "F_{b,Rd} = \\frac{k_1\\,\\alpha_b\\,f_u\\,d\\,t}{\\gamma_{M2}}",
      substituted: "2.5 × 1.0 × 430 × 20 × 12 ÷ 1.25 = 206,400 N = 206.4 kN",
      value: 206.4,
      unit: "kN",
      formulaId: "bolt-bearing",
      note: "Bearing is the plate crushing against the bolt shank — it grows with plate thickness and bolt diameter.",
    },
    {
      label: "Connection resistance (4 bolts)",
      expression: "F_{Rd} = n\\,\\min(F_{v,Rd},\\,F_{b,Rd})",
      substituted: "4 × min(94.1, 206.4) = 4 × 94.1 = 376.3 kN",
      value: 376.3,
      unit: "kN",
      formulaId: "bolt-group",
      note: "Shear governs per bolt, so shear governs the group. The load is assumed shared equally — true only if the joint is compact and the bolts are fitted.",
    },
    {
      label: "Check against the member",
      expression: "F_{Rd} = 376.3\\ \\text{kN} < N_{t,Rd} = 579.6\\ \\text{kN}",
      substituted: "376.3 < 579.6 — the connection governs the joint",
      value: 376.3,
      unit: "kN",
      formulaId: "connection-governs",
      note: "The member could carry 579.6 kN, but the joint fails at 376.3 kN. A chain is its weakest link — here the link is the four bolts. More bolts, or double shear, would be needed to use the member fully.",
    },
  ],
  checks: [
    {
      name: "Shear governs the bolt",
      passed: true,
      detail: "F_v,Rd = 94.1 < F_b,Rd = 206.4 kN — the bolt shears before the plate bears.",
    },
    {
      name: "Connection governs the joint",
      passed: true,
      detail: "376.3 kN (connection) < 579.6 kN (member) — the joint, not the bar, sets the capacity.",
    },
  ],
  provenance: {
    moduleKey: "hand.steel-design",
    moduleVersion: "1.0",
    formulaId: "bolt-shear",
    formulaLatex: "F_{v,Rd} = \\frac{\\alpha_v\\,f_{ub}\\,A_s}{\\gamma_{M2}}",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
