import type { WorkedExample } from "./types";

/**
 * Verifiable example: reduction of a steel tensile test
 * (module mat.steel_tensile, BS EN ISO 6892-1). Every value below is copied
 * from the engine's golden test (services/compute/tests/test_steel_tensile.py)
 * so the fallback shows exactly what the live engine returns for the same coupon.
 *
 * Golden coupon (round bar, 12 mm diameter, gauge length 60 mm):
 *   A = π·12²/4 = 113.10 mm²
 *   yield load P_y = 55 kN → f_y = 55,000/113.10 = 486.31 MPa
 *   max load P_max = 68 kN → f_u = 68,000/113.10 = 601.25 MPa
 *   f_u/f_y = 1.236; final length L_u = 69 mm → elongation 15.00%
 *   elastic readings (10 kN, 0.0265 mm), (20 kN, 0.0531 mm), (30 kN, 0.0796 mm)
 *   → per-reading σ/ε 200,195 / 199,818 / 199,943 MPa → E = 199,925 MPa
 *   (least squares through the origin)
 *   specified minima (user-supplied): 460 / 550 MPa, 12% — all met
 *
 * This is a lab-test reduction, not the design calculation in
 * struct.steel_tension (tension resistance of a holed bar to EC3/BS 5950/AISC).
 * The yield load is the operator's reading (upper yield R_eH, or 0.2% proof
 * load R_p0.2) — the module does not pick a yield point off a curve.
 *
 * The example carries the tensile-test plots (coupon + elastic stress–strain
 * + 3D coupon), generated from the same engine run as the numbers above.
 */
export const STEEL_TENSILE_EXAMPLE: WorkedExample = {
  title: "Steel tensile test (BS EN ISO 6892-1)",
  summary:
    "Reduces a 12 mm round-bar coupon pulled to fracture: yield strength 486.31 MPa, ultimate strength 601.25 MPa, elongation 15.00% over the 60 mm gauge length, and modulus 199,925 MPa from three elastic readings. The specified minima (460 / 550 MPa, 12%) are user-supplied and all met. A maximum load below the yield load, or a final length shorter than the gauge length, is refused as an anomaly with no results.",
  status: "ok",
  inputs: [
    { label: "Coupon shape", value: "round bar" },
    { label: "Bar diameter d", value: "12 mm" },
    { label: "Gauge length L_0", value: "60 mm" },
    { label: "Yield load P_y", value: "55 kN" },
    { label: "Maximum load P_max", value: "68 kN" },
    { label: "Gauge length after fracture L_u", value: "69 mm" },
    { label: "Elastic readings (load, extension)", value: "(10 kN, 0.0265 mm), (20 kN, 0.0531 mm), (30 kN, 0.0796 mm)" },
    { label: "Specified minima", value: "yield 460 MPa, ultimate 550 MPa, elongation 12%" },
  ],
  parameters: [
    { symbol: "shape", name: "Coupon shape", value: "round", unit: "", role: "given" },
    { symbol: "d", name: "Bar diameter", value: "12", unit: "mm", role: "given" },
    { symbol: "L_0", name: "Original gauge length", value: "60", unit: "mm", role: "given" },
    { symbol: "P_y", name: "Yield load", value: "55", unit: "kN", role: "given" },
    { symbol: "P_{max}", name: "Maximum load", value: "68", unit: "kN", role: "given" },
    { symbol: "L_u", name: "Gauge length after fracture", value: "69", unit: "mm", role: "given" },
    { symbol: "A", name: "Cross-sectional area", value: "113.10", unit: "mm²", role: "derived" },
    { symbol: "f_y", name: "Yield strength", value: "486.31", unit: "MPa", role: "derived" },
    { symbol: "f_u", name: "Ultimate tensile strength", value: "601.25", unit: "MPa", role: "derived" },
    { symbol: "A", name: "Percentage elongation after fracture", value: "15.00", unit: "%", role: "derived" },
    { symbol: "E", name: "Modulus of elasticity", value: "199,925", unit: "MPa", role: "derived" },
    { symbol: "f_{y,min}", name: "Specified minimum yield strength", value: "460", unit: "MPa", role: "given" },
    { symbol: "f_{u,min}", name: "Specified minimum ultimate strength", value: "550", unit: "MPa", role: "given" },
    { symbol: "A_{min}", name: "Specified minimum elongation", value: "12", unit: "%", role: "given" },
  ],
  results: [
    { key: "area", symbol: "A", label: "Cross-sectional area", value: 113.1, unit: "mm²", classification: "result" },
    { key: "f_y", symbol: "f_y", label: "Yield strength", value: 486.31, unit: "MPa", classification: "result" },
    { key: "f_u", symbol: "f_u", label: "Ultimate tensile strength", value: 601.25, unit: "MPa", classification: "result" },
    { key: "elongation", symbol: "A", label: "Percentage elongation after fracture", value: 15.0, unit: "%", classification: "result" },
    { key: "E", symbol: "E", label: "Modulus of elasticity", value: 199925.0, unit: "MPa", classification: "result" },
    { key: "fu_fy_ratio", symbol: "f_u/f_y", label: "Ultimate-to-yield ratio", value: 1.236, unit: "", classification: "result" },
  ],
  assumptions: [
    "the yield load is the operator's reading from the test (upper yield R_eH, or 0.2% proof load R_p0.2) — this module does not pick a yield point off a curve",
    "the cross-section is the nominal section (πd²/4 round, b·t flat) — no measured diameter is applied",
    "elongation is measured on the broken pieces fitted back together, over the original gauge length L_0",
    "the modulus, where computed, is the least-squares slope of stress against strain through the origin, over the elastic readings supplied",
    "specification minima, where supplied, come from the product standard / job specification for the grade under test — this module carries no grade table",
  ],
  steps: [
    {
      label: "Cross-sectional area",
      expression: "A = \\dfrac{\\pi d^2}{4}",
      substituted: "A = π·(12)²/4 = 113.10 mm²",
      value: 113.1,
      unit: "mm²",
      formulaId: "tensile_area",
      citation: "BS EN ISO 6892-1",
    },
    {
      label: "Yield strength",
      expression: "f_y = \\dfrac{P_y}{A}",
      substituted: "f_y = 55×10³ / 113.10 = 486.31 MPa",
      value: 486.31,
      unit: "MPa",
      formulaId: "tensile_yield",
      citation: "BS EN ISO 6892-1",
      note: "P_y is the operator's yield reading (upper yield R_eH, or 0.2% proof load R_p0.2).",
    },
    {
      label: "Ultimate tensile strength",
      expression: "f_u = \\dfrac{P_{max}}{A}",
      substituted: "f_u = 68×10³ / 113.10 = 601.25 MPa",
      value: 601.25,
      unit: "MPa",
      formulaId: "tensile_ultimate",
      citation: "BS EN ISO 6892-1",
    },
    {
      label: "Ultimate-to-yield ratio",
      expression: "\\dfrac{f_u}{f_y}",
      substituted: "f_u/f_y = 601.25/486.31 = 1.236",
      value: 1.236,
      unit: "",
      formulaId: "tensile_ratio",
      citation: "BS EN ISO 6892-1",
      note: "The margin between yielding and fracture — the strain-hardening reserve. A ratio near 1.0 means the bar breaks almost as soon as it yields.",
    },
    {
      label: "Percentage elongation after fracture",
      expression: "A = \\dfrac{L_u - L_0}{L_0}\\cdot 100",
      substituted: "A = (69 − 60)/60·100 = 15.00%",
      value: 15.0,
      unit: "%",
      formulaId: "tensile_elongation",
      citation: "BS EN ISO 6892-1",
      note: "Elongation depends on the gauge length it is measured over — quote L_0 with the value.",
    },
    {
      label: "Modulus of elasticity (least squares through the origin)",
      expression: "E = \\dfrac{\\sum \\sigma\\,\\varepsilon}{\\sum \\varepsilon^{2}}",
      substituted: "per reading: 88.4/0.000442 = 200,195 MPa; 176.8/0.000885 = 199,818 MPa; 265.3/0.001327 = 199,943 MPa → E = 199,925 MPa",
      value: 199925.0,
      unit: "MPa",
      formulaId: "tensile_modulus",
      citation: "BS EN ISO 6892-1",
      note: "Fit through the origin over the elastic readings supplied; each reading's own σ/ε is shown so the fit can be checked.",
    },
  ],
  plot: {
    "kind": "tensile_test",
    "shape": "round",
    "diameterMm": 12,
    "widthMm": null,
    "thicknessMm": null,
    "gaugeLengthMm": 60,
    "finalLengthMm": 69,
    "areaMm2": 113.1,
    "fY": 486.31,
    "fU": 601.25,
    "E": 199925,
    "elongationPct": 15,
    "fuFyRatio": 1.236,
    "elasticPoints": [
      {
        "sigma": 88.4,
        "eps": 0.000442
      },
      {
        "sigma": 176.8,
        "eps": 0.000885
      },
      {
        "sigma": 265.3,
        "eps": 0.001327
      }
    ]
  },
  checks: [
    { name: "area_positive", passed: true, detail: "cross-sectional area must be positive" },
    { name: "ultimate_above_yield", passed: true, detail: "maximum load P_max = 68 kN must not be below the yield load P_y = 55 kN" },
    { name: "elongation_nonnegative", passed: true, detail: "final gauge length L_u = 69 mm must not be shorter than the original gauge length L_0 = 60 mm" },
    { name: "modulus_physical", passed: true, detail: "modulus E = 199,925 MPa should lie in the 100–300 GPa range for steel — outside it, check the readings" },
    { name: "yield_spec", passed: true, detail: "yield strength f_y = 486.31 MPa must reach the specified minimum 460 MPa" },
    { name: "ultimate_spec", passed: true, detail: "ultimate strength f_u = 601.25 MPa must reach the specified minimum 550 MPa" },
    { name: "elongation_spec", passed: true, detail: "elongation A = 15.00% must reach the specified minimum 12%" },
  ],
  provenance: {
    moduleKey: "mat.steel_tensile",
    moduleVersion: "0.1.0",
    formulaId: "tensile_yield",
    formulaLatex: "f_y = \\dfrac{P_y}{A}",
    standard: "BS EN ISO 6892-1",
  },
};
