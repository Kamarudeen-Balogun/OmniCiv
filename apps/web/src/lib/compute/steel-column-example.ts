import type { WorkedExample } from "./types";

/**
 * Verifiable example: axial compression resistance of a UC 254×254×73
 * column in S275 (module struct.steel_column, BS 5950-1:2000 §4.7 /
 * Annex C), effective length 4,000 mm about both axes, strut curves
 * b (x–x) / c (y–y). Every value below is copied from the engine's
 * golden test (services/compute/tests/test_steel_column.py) so the
 * fallback shows exactly what the live engine returns for the same column.
 *
 * Golden column (BS 5950, p_y = 275 MPa, E = 205,000 MPa):
 *   A_g = 9,320 mm²;  r_x = 110.7 mm;  r_y = 64.8 mm
 *   λ_x = 4,000/110.7 = 36.13;  λ_y = 4,000/64.8 = 61.73;  λ_0 = 17.15
 *   x–x (curve b, a = 3.5): η = 0.0664, p_E = 1,549.6 MPa, Φ = 963.8 MPa → p_c = 254.7 MPa
 *   y–y (curve c, a = 5.5): η = 0.2452, p_E = 531.0 MPa, Φ = 468.1 MPa → p_c = 197.8 MPa
 *   governing: y–y at p_c = 197.8 MPa → P_c = 9,320·197.8/1000 = 1,843.0 kN
 *   F_c = 1,400 kN → utilisation 0.760 — OK
 *   flange b/T = 8.64 ≤ 9ε → plastic (class 1); web d/t = 23.29 ≤ 80ε → plastic (class 1)
 *
 * This is the BS 5950 route only. The EC3 §6.3.1 / AISC 360 §E3 axial
 * resistances for a single axis already live under Column buckling
 * (struct.column_buckling) — a column is checked to one code at a time,
 * and the two must not be mixed.
 *
 * No steel-column diagram renderer exists in v0.1.0, so this example carries no plot.
 */
export const STEEL_COLUMN_EXAMPLE: WorkedExample = {
  title: "Steel column — axial compression (BS 5950-1 §4.7)",
  summary:
    "Compression resistance of a UC column to BS 5950-1:2000: the Perry–Robertson strut formula is run about both axes, the weaker axis governs, and the section is classified to Table 11 before the resistance is trusted. The minor axis governs at 1,843.0 kN — the 1,400 kN load uses 76% of it — and the section is plastic, so the full resistance applies.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 5950-1:2000" },
    { label: "Section", value: "UC 254×254×73 (properties from the section tables)" },
    { label: "Gross area A_g", value: "9,320 mm²" },
    { label: "Radius of gyration r_x / r_y", value: "110.7 / 64.8 mm" },
    { label: "Effective length L_ex / L_ey", value: "4,000 / 4,000 mm" },
    { label: "Design strength p_y", value: "275 MPa (S275)" },
    { label: "Strut curve x–x / y–y", value: "b / c (Table 23)" },
    { label: "Applied axial load F_c", value: "1,400 kN" },
    { label: "Flange outstand b / thickness T", value: "122.7 / 14.2 mm" },
    { label: "Web depth d / thickness t", value: "200.3 / 8.6 mm" },
  ],
  parameters: [
    { symbol: "A_g", name: "Gross cross-sectional area", value: "9320", unit: "mm²", role: "given" },
    { symbol: "r_x", name: "Radius of gyration, major axis", value: "110.7", unit: "mm", role: "given" },
    { symbol: "r_y", name: "Radius of gyration, minor axis", value: "64.8", unit: "mm", role: "given" },
    { symbol: "L_{ex}", name: "Effective length, major axis", value: "4000", unit: "mm", role: "given" },
    { symbol: "L_{ey}", name: "Effective length, minor axis", value: "4000", unit: "mm", role: "given" },
    { symbol: "p_y", name: "Design strength", value: "275", unit: "MPa", role: "given" },
    { symbol: "E", name: "Modulus of elasticity", value: "205000", unit: "MPa", role: "given" },
    { symbol: "\\lambda_x", name: "Slenderness, major axis", value: "36.13", unit: "", role: "derived" },
    { symbol: "\\lambda_y", name: "Slenderness, minor axis", value: "61.73", unit: "", role: "derived" },
    { symbol: "p_c", name: "Compressive strength (governing, y–y axis, curve c)", value: "197.8", unit: "MPa", role: "derived" },
    { symbol: "P_c", name: "Compression resistance", value: "1843.0", unit: "kN", role: "derived" },
    { symbol: "flange", name: "Flange class (Table 11)", value: "plastic (class 1)", unit: "", role: "derived" },
    { symbol: "web", name: "Web class, mid-depth row (Table 11, bending case)", value: "plastic (class 1)", unit: "", role: "derived" },
    { symbol: "U", name: "Utilisation (F_c / P_c)", value: "0.760", unit: "", role: "derived" },
  ],
  results: [
    { key: "P_c", symbol: "P_c", label: "Compression resistance", value: 1843.0, unit: "kN", classification: "result" },
    { key: "p_c", symbol: "p_c", label: "Compressive strength (governing axis)", value: 197.8, unit: "MPa", classification: "result" },
    { key: "lambda", symbol: "\\lambda", label: "Governing slenderness", value: 61.73, unit: "", classification: "result" },
    { key: "lambda_x", symbol: "\\lambda_x", label: "Slenderness, major axis", value: 36.13, unit: "", classification: "intermediate" },
    { key: "lambda_y", symbol: "\\lambda_y", label: "Slenderness, minor axis", value: 61.73, unit: "", classification: "intermediate" },
    { key: "utilisation", symbol: "U", label: "Utilisation", value: 0.76, unit: "", classification: "result" },
  ],
  assumptions: [
    "axial compression only — concentric load, no moment, no eccentricity",
    "BS 5950-1:2000 §4.7.4 / Annex C Perry–Robertson strut curves; E = 205,000 N/mm²",
    "the strut curve for each axis is user-selected — confirm it against Table 23 for the section type and buckling axis",
    "section properties (A_g, r_x, r_y) are taken from the section tables for the chosen profile — this module holds no section database",
  ],
  steps: [
    {
      label: "Design strength and ε",
      expression: "\\varepsilon = \\sqrt{\\dfrac{275}{p_y}}",
      substituted: "p_y = 275 MPa (BS 5950-1 Table 9, supplied) → ε = √(275/275) = 1.0000;  E = 205000 MPa",
      value: 1.0,
      unit: null,
      formulaId: "bs5950_eps",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Flange classification (Table 11 — outstand of compression flange)",
      expression: "\\dfrac{b}{T} \\le 9\\varepsilon\\ /\\ 10\\varepsilon\\ /\\ 15\\varepsilon\\ \\text{(rolled)}",
      substituted: "b/T = 122.7/14.2 = 8.64;  limits (rolled) 9ε / 10ε / 15ε = 9.00 / 10.00 / 15.00 → plastic (class 1)",
      value: 8.64,
      unit: null,
      formulaId: "bs5950_flange_class",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Web classification (Table 11 — neutral axis at mid-depth)",
      expression: "\\dfrac{d}{t} \\le 80\\varepsilon\\ /\\ 100\\varepsilon\\ /\\ 120\\varepsilon",
      substituted: "d/t = 200.3/8.6 = 23.29;  limits 80ε / 100ε / 120ε = 80.00 / 100.00 / 120.00 → plastic (class 1) (bending case — see the limitation on the axial web check)",
      value: 23.29,
      unit: null,
      formulaId: "bs5950_web_class",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Limiting slenderness",
      expression: "\\lambda_0 = 0.2\\sqrt{\\dfrac{\\pi^2 E}{p_y}}",
      substituted: "λ_0 = 0.2·√(π²·205000/275) = 17.15",
      value: 17.15,
      unit: null,
      formulaId: "bs5950_lambda0",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Compressive strength about the x–x axis (Annex C, curve b)",
      expression: "\\lambda = \\dfrac{L_e}{r},\\quad \\eta = \\dfrac{a(\\lambda-\\lambda_0)}{1000},\\quad p_E = \\dfrac{\\pi^2 E}{\\lambda^2},\\quad \\Phi = \\dfrac{p_y + (1+\\eta)p_E}{2},\\quad p_c = \\dfrac{p_E\\,p_y}{\\Phi + \\sqrt{\\Phi^2 - p_E p_y}}",
      substituted: "λ_x = 4000/110.7 = 36.13;  η = 3.5·(36.13−17.15)/1000 = 0.0664;  p_E = π²·205000/36.13² = 1549.6 MPa;  Φ = (275 + (1+0.0664)·1549.6)/2 = 963.8 MPa;  p_c = 1549.6·275/(963.8 + √(963.8² − 1549.6·275)) = 254.7 MPa",
      value: 254.7,
      unit: "MPa",
      formulaId: "bs5950_pc",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Compressive strength about the y–y axis (Annex C, curve c)",
      expression: "\\lambda = \\dfrac{L_e}{r},\\quad \\eta = \\dfrac{a(\\lambda-\\lambda_0)}{1000},\\quad p_E = \\dfrac{\\pi^2 E}{\\lambda^2},\\quad \\Phi = \\dfrac{p_y + (1+\\eta)p_E}{2},\\quad p_c = \\dfrac{p_E\\,p_y}{\\Phi + \\sqrt{\\Phi^2 - p_E p_y}}",
      substituted: "λ_y = 4000/64.8 = 61.73;  η = 5.5·(61.73−17.15)/1000 = 0.2452;  p_E = π²·205000/61.73² = 531.0 MPa;  Φ = (275 + (1+0.2452)·531.0)/2 = 468.1 MPa;  p_c = 531.0·275/(468.1 + √(468.1² − 531.0·275)) = 197.8 MPa",
      value: 197.8,
      unit: "MPa",
      formulaId: "bs5950_pc",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Compression resistance (§4.7.4)",
      expression: "P_c = A_g\\,p_c",
      substituted: "governing axis y–y (p_c = 197.8 MPa, λ = 61.73) → P_c = 9320·197.8/1000 = 1843.0 kN",
      value: 1843.0,
      unit: "kN",
      formulaId: "bs5950_Pc",
      citation: "BS 5950-1:2000, §4.7",
    },
    {
      label: "Utilisation",
      expression: "\\text{util} = \\dfrac{F_c}{P_c}",
      substituted: "util = 1400/1843.0 = 0.760 → OK (≤ 1)",
      value: 0.76,
      unit: null,
      formulaId: "bs5950_utilisation",
      citation: "BS 5950-1:2000, §4.7",
    },
  ],
  plot: {
    kind: "steel_column",
    heightMm: 4000.0,
    lEx: 4000.0,
    lEy: 4000.0,
    lambdaX: 36.13,
    lambdaY: 61.73,
    governingAxis: "y",
    pC: 1843.0,
    axialLoad: 1400.0,
    utilisation: 0.76,
    bf: 254.0,
    D: 228.7,
    tf: 14.2,
    tw: 8.6,
    lengthUnit: "mm",
    forceUnit: "kN"
  },
  checks: [
    { name: "flange_not_slender", passed: true, detail: "flange b/T = 8.64 is plastic (class 1) — a slender flange needs an effective area (§3.6), which this module does not compute" },
    { name: "pc_positive_x", passed: true, detail: "p_c about the x–x axis must be positive" },
    { name: "pc_positive_y", passed: true, detail: "p_c about the y–y axis must be positive" },
    { name: "compression_resistance_positive", passed: true, detail: "P_c must be ≥ 0 (got 1843)" },
    { name: "member_adequate", passed: true, detail: "utilisation 0.760 ≤ 1 — F_c = 1400 kN vs P_c = 1843.0 kN" },
  ],
  provenance: {
    moduleKey: "struct.steel_column",
    moduleVersion: "0.1.0",
    formulaId: "bs5950_Pc",
    formulaLatex: "P_c = A_g\\,p_c",
    standard: "BS 5950-1:2000, §4.7",
  },
};
