import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the pavement-design course.
 *
 * There is no engine module for pavement design — no ESAL, AASHTO
 * structural-number or Westergaard module exists — so these are worked
 * by hand. Every number below was checked by hand against the stated
 * inputs (and re-checked with a calculator before authoring). Each
 * example says so in its summary, its assumptions and its provenance:
 * they are teaching calculations, not engine runs. The road is the same
 * one throughout (AADT 5,000, subgrade CBR 7.5%), so the lessons build
 * on each other.
 */

export const PAVEMENT_TRAFFIC_EXAMPLE: WorkedExample = {
  title: "Design traffic — from AADT to design ESALs",
  summary:
    "A road with AADT 5,000, 8% heavy vehicles, 3% growth over 20 years: 240 ESALs a day, a growth factor of 26.87, and 2.35 million design ESALs. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "AADT", value: "5,000 vehicles/day" },
    { label: "Heavy vehicles", value: "8% of AADT" },
    { label: "Directional distribution", value: "0.5 (half the traffic each way)" },
    { label: "Lane distribution factor", value: "0.8 (two lanes each way)" },
    { label: "Truck factor", value: "1.5 ESALs per heavy vehicle" },
    { label: "Growth rate r", value: "3% per year" },
    { label: "Design life n", value: "20 years" },
  ],
  parameters: [
    { symbol: "AADT", name: "Annual average daily traffic", value: "5000", unit: "veh/day", role: "given" },
    { symbol: "ESAL_{day}", name: "Daily ESALs in the design lane", value: "240", unit: "ESALs/day", role: "derived" },
    { symbol: "G", name: "Growth factor over 20 years", value: "26.87", unit: "", role: "derived" },
    { symbol: "W_{18}", name: "Design ESALs", value: "2353845", unit: "ESALs", role: "derived" },
  ],
  results: [
    { key: "daily", symbol: "ESAL_{day}", label: "Daily ESALs (design lane)", value: 240, unit: "ESALs/day", classification: "result" },
    { key: "G", symbol: "G", label: "Growth factor", value: 26.87, unit: "", classification: "result" },
    { key: "W18", symbol: "W_{18}", label: "Design ESALs", value: 2353845, unit: "ESALs", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "ESAL = equivalent single-axle load (80 kN standard axle). The truck factor converts mixed heavy traffic into standard axles.",
    "Growth is compound at a constant 3% — a planning assumption, not a measurement.",
  ],
  steps: [
    {
      label: "Daily ESALs in the design lane",
      expression: "ESAL_{day} = AADT \\times \\%HV \\times DD \\times LDF \\times TF",
      substituted: "5,000 × 0.08 × 0.5 × 0.8 × 1.5 = 240 ESALs/day",
      value: 240,
      unit: "ESALs/day",
      formulaId: "esal-daily",
      note: "Only the heavy vehicles damage the pavement, only half go each way, and only 80% use the design lane — the cars barely count.",
    },
    {
      label: "Growth factor over the design life",
      expression: "G = \\frac{(1 + r)^n - 1}{r}",
      substituted: "(1.03²⁰ − 1) ÷ 0.03 = (1.8061 − 1) ÷ 0.03 = 26.87",
      value: 26.87,
      unit: "",
      formulaId: "traffic-growth",
      note: "Twenty years at 3% growth is not 20 years of today's traffic — it is 26.87 years' worth.",
    },
    {
      label: "Design ESALs",
      expression: "W_{18} = ESAL_{day} \\times 365 \\times G",
      substituted: "240 × 365 × 26.87 = 2,353,845 ESALs ≈ 2.35 × 10⁶",
      value: 2353845,
      unit: "ESALs",
      formulaId: "design-esals",
      note: "The number the pavement is designed for: 2.35 million standard-axle passes over 20 years.",
    },
    {
      label: "Traffic class",
      expression: "W_{18} = 2.35 \\times 10^6",
      substituted: "2.35 million ESALs — a medium-traffic road (not a lightly-trafficked lane, not a motorway)",
      value: 2.35,
      unit: "×10⁶ ESALs",
      formulaId: "traffic-class",
      note: "The class decides the design method's reliability level and the layer thicknesses that follow.",
    },
  ],
  checks: [
    {
      name: "Growth exceeds the design life",
      passed: true,
      detail: "G = 26.87 > n = 20 — compound growth means the road carries more than 20 years of today's traffic.",
    },
  ],
  provenance: {
    moduleKey: "hand.pavement-design",
    moduleVersion: "1.0",
    formulaId: "design-esals",
    formulaLatex: "W_{18} = ESAL_{day} \\times 365 \\times G",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const PAVEMENT_FLEXIBLE_EXAMPLE: WorkedExample = {
  title: "Flexible pavement — the AASHTO structural number",
  summary:
    "A 100 mm asphalt surface, 150 mm base and 200 mm subbase on a CBR 7.5% subgrade: the layers provide SN = 3.48 against a required 3.40 — the pavement passes, with 0.08 to spare. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Design traffic W₁₈", value: "2.35 × 10⁶ ESALs (from the traffic lesson)" },
    { label: "Subgrade CBR", value: "7.5%" },
    { label: "Required SN", value: "3.40 (AASHTO nomograph, 90% reliability — given here)" },
    { label: "Layers", value: "Asphalt 100 mm (a₁ = 0.44); granular base 150 mm (a₂ = 0.14, m₂ = 1.0); granular subbase 200 mm (a₃ = 0.11, m₃ = 1.0)" },
  ],
  parameters: [
    { symbol: "M_r", name: "Subgrade resilient modulus", value: "75", unit: "MPa", role: "derived" },
    { symbol: "SN_{req}", name: "Required structural number", value: "3.40", unit: "", role: "given" },
    { symbol: "SN", name: "Provided structural number", value: "3.48", unit: "", role: "derived" },
  ],
  results: [
    { key: "Mr", symbol: "M_r", label: "Subgrade resilient modulus", value: 75, unit: "MPa", classification: "intermediate" },
    { key: "SN", symbol: "SN", label: "Provided structural number", value: 3.48, unit: "", classification: "result" },
    { key: "margin", symbol: "SN - SN_{req}", label: "Margin over required SN", value: 0.08, unit: "", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "AASHTO 1993 flexible design. The required SN = 3.40 comes from the AASHTO nomograph for this traffic, reliability and subgrade — it is an input here, not calculated.",
    "Drainage coefficients m₂ = m₃ = 1.0 (good drainage); layer coefficients are the standard AASHTO values for these materials.",
  ],
  steps: [
    {
      label: "Subgrade resilient modulus from CBR",
      expression: "M_r = 10 \\times CBR",
      substituted: "10 × 7.5 = 75 MPa",
      value: 75,
      unit: "MPa",
      formulaId: "subgrade-modulus",
      note: "A rough but standard correlation for CBR below 10 — the subgrade's stiffness, and the weakest input in the design.",
    },
    {
      label: "Structural number of the asphalt surface",
      expression: "SN_1 = a_1\\,D_1",
      substituted: "0.44 × 4 in = 1.76",
      value: 1.76,
      unit: "",
      formulaId: "sn-layer",
      note: "Thicknesses in inches for the AASHTO formula: 100 mm is 4 in. The asphalt contributes the most per millimetre.",
    },
    {
      label: "Structural number of the base and subbase",
      expression: "SN_2 + SN_3 = a_2\\,D_2\\,m_2 + a_3\\,D_3\\,m_3",
      substituted: "0.14 × 6 × 1.0 + 0.11 × 8 × 1.0 = 0.84 + 0.88 = 1.72",
      value: 1.72,
      unit: "",
      formulaId: "sn-layers",
      note: "The granular layers contribute less per millimetre than asphalt — they are cheaper, and the design trades the two.",
    },
    {
      label: "Provided structural number",
      expression: "SN = SN_1 + SN_2 + SN_3",
      substituted: "1.76 + 0.84 + 0.88 = 3.48",
      value: 3.48,
      unit: "",
      formulaId: "structural-number",
      note: "3.48 against a required 3.40 — the pavement passes, with 0.08 to spare. A thinner base would have failed it.",
    },
  ],
  checks: [
    {
      name: "Provided exceeds required",
      passed: true,
      detail: "SN = 3.48 > SN_req = 3.40 — the section is adequate, with a small margin.",
    },
  ],
  provenance: {
    moduleKey: "hand.pavement-design",
    moduleVersion: "1.0",
    formulaId: "structural-number",
    formulaLatex: "SN = a_1D_1 + a_2D_2m_2 + a_3D_3m_3",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

export const PAVEMENT_RIGID_EXAMPLE: WorkedExample = {
  title: "Rigid pavement — Westergaard interior stress",
  summary:
    "A 200 mm concrete slab under a 50 kN wheel load: the Westergaard interior stress is 1.65 MPa against a 4.5 MPa flexural strength — a stress ratio of 0.37, so fatigue is not the concern. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Slab thickness h", value: "200 mm" },
    { label: "Wheel load P", value: "50 kN" },
    { label: "Radius of relative stiffness l", value: "900 mm (given — from slab and subgrade stiffness)" },
    { label: "Contact radius b", value: "150 mm" },
    { label: "Concrete flexural strength", value: "4.5 MPa" },
  ],
  parameters: [
    { symbol: "h", name: "Slab thickness", value: "200", unit: "mm", role: "given" },
    { symbol: "P", name: "Wheel load", value: "50", unit: "kN", role: "given" },
    { symbol: "\\sigma_i", name: "Interior load stress", value: "1.65", unit: "MPa", role: "derived" },
    { symbol: "SR", name: "Stress ratio", value: "0.37", unit: "", role: "derived" },
  ],
  results: [
    { key: "sigma", symbol: "\\sigma_i", label: "Interior load stress", value: 1.65, unit: "MPa", classification: "result" },
    { key: "SR", symbol: "SR", label: "Stress ratio", value: 0.37, unit: "", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Westergaard interior loading (wheel away from edges and joints) — the lowest stress case; edge and corner loads are higher.",
    "The radius of relative stiffness l = 900 mm is given here (it comes from the slab stiffness, subgrade k-value and Poisson's ratio).",
  ],
  steps: [
    {
      label: "Load-to-thickness term",
      expression: "\\frac{0.316\\,P}{h^2}",
      substituted: "0.316 × 50,000 ÷ 200² = 0.395 MPa",
      value: 0.395,
      unit: "MPa",
      formulaId: "westergaard-term",
      note: "Stress falls with the square of the thickness — 20 mm more slab cuts the stress by about 20%.",
    },
    {
      label: "Geometry term",
      expression: "4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069",
      substituted: "4 × log₁₀(900 ÷ 150) + 1.069 = 4 × 0.778 + 1.069 = 4.181",
      value: 4.181,
      unit: "",
      formulaId: "westergaard-geometry",
      note: "The log term carries the slab-to-subgrade stiffness and the contact size.",
    },
    {
      label: "Interior load stress (Westergaard)",
      expression: "\\sigma_i = \\frac{0.316\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069\\right]",
      substituted: "0.395 × 4.181 = 1.65 MPa",
      value: 1.65,
      unit: "MPa",
      formulaId: "westergaard-stress",
      note: "The stress under the wheel, mid-slab — the lowest of the three load positions.",
    },
    {
      label: "Stress ratio against flexural strength",
      expression: "SR = \\frac{\\sigma_i}{f_{r}}",
      substituted: "1.65 ÷ 4.5 = 0.37",
      value: 0.37,
      unit: "",
      formulaId: "stress-ratio",
      note: "Below 0.45 the concrete effectively never fatigues — the slab's life is governed by other distresses (joint faulting, pumping), not by load stress.",
    },
  ],
  checks: [
    {
      name: "Stress below strength",
      passed: true,
      detail: "σ = 1.65 MPa < 4.5 MPa flexural strength — the slab is not overstressed under the wheel.",
    },
  ],
  provenance: {
    moduleKey: "hand.pavement-design",
    moduleVersion: "1.0",
    formulaId: "westergaard-stress",
    formulaLatex: "\\sigma_i = \\frac{0.316\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069\\right]",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
