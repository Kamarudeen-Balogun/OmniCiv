import type { WorkedExample } from "./types";

/**
 * Verifiable example: the minimum-radius design of a highway horizontal curve
 * (module trn.horizontal_curve). Every value below is copied from the engine's
 * golden test (services/compute/tests/test_horizontal_curve.py, the FLAGSHIP
 * case) so the fallback shows exactly what the live engine returns for the same
 * curve.
 *
 * Flagship curve (metric, solve for the minimum radius):
 *   V = 80 km/h, e_max = 0.07, f_max = 0.15 (given)     K = 127 (metric)
 *   R_min = V²/(K(e_max+f_max)) = 6400/(127·0.22) = 6400/27.940 = 229.062 m
 *   R_nc  = V²/(K·f_max)        = 6400/(127·0.15) = 6400/19.050 = 335.958 m
 *   at R_min the curve is fully super-elevated (e = e_max = 0.07).
 *
 * The design chart traces the required super-elevation e = V²/(K·R) − f_max
 * against radius at 80 km/h; e falls through zero at R_nc (a normal crown then
 * suffices) and the operating marker sits on R_min where e = e_max.
 */
export const HORIZONTAL_CURVE_EXAMPLE: WorkedExample = {
  title: "Horizontal curve — minimum radius & superelevation",
  summary:
    "Designs a highway horizontal curve from the point-mass balance e + f = V²/(K·R): at the design speed it finds the sharpest (minimum) radius that the maximum superelevation and side friction can hold, the radius beyond which a normal crown needs no banking, and the superelevation to build. The same one equation, rearranged, also gives the banking a chosen radius needs, the safe speed of a built curve, or the side friction an existing curve demands — in metric or US units.",
  status: "ok",
  inputs: [
    { label: "Unit system", value: "Metric (km/h, m)" },
    { label: "Solve for", value: "Minimum radius" },
    { label: "Design speed V", value: "80 km/h" },
    { label: "Max super-elevation e_max", value: "0.07" },
    { label: "Side-friction f_max", value: "0.150 (given)" },
  ],
  parameters: [
    { symbol: "\\text{units}", name: "Unit system", value: "metric", unit: "", role: "given" },
    { symbol: "V", name: "Design speed", value: "80", unit: "km/h", role: "given" },
    { symbol: "e_{max}", name: "Max super-elevation", value: "0.07", unit: "", role: "given" },
    { symbol: "f_{max}", name: "Allowable side friction", value: "0.150", unit: "", role: "given" },
    { symbol: "R_{min}", name: "Minimum radius", value: "229.062", unit: "m", role: "derived" },
    { symbol: "R_{nc}", name: "No-super-elevation radius", value: "335.958", unit: "m", role: "derived" },
  ],
  results: [
    { key: "R_min", symbol: "R_{min}", label: "Minimum radius", value: 229.062, unit: "m", classification: "result" },
    { key: "e_design", symbol: "e", label: "Design super-elevation", value: 0.07, unit: "", classification: "result" },
    { key: "R_nc", symbol: "R_{nc}", label: "No-super-elevation radius", value: 335.958, unit: "m", classification: "intermediate" },
  ],
  assumptions: [
    "Point-mass model: the vehicle is a particle; roll, track width and load transfer are ignored.",
    "Metric constant 127 = 3.6²·g (g = 9.81 m/s²); US constant 15 = g·1.4667² — R in m, V in km/h.",
    "Super-elevation e and side friction f are small, so tan ≈ sin and the e·f product is dropped (standard highway form).",
    "Side friction f_max as specified.",
  ],
  steps: [
    {
      label: "Point-mass equation for a curve",
      expression: "e + f = \\dfrac{V^2}{gR} = \\dfrac{V^2}{127\\,R}",
      substituted:
        "balance of the centrifugal effect against banking (e) and side friction (f); the constant 127 folds in g and the km/h→m/s conversion (R in m, V in km/h)",
      value: null,
      unit: "",
      formulaId: "hc_superelevation_eq",
      citation: "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3",
    },
    {
      label: "Allowable side friction (given)",
      expression: "f_{max}",
      substituted: "f_max = 0.150 (specified)",
      value: 0.15,
      unit: "",
      formulaId: "hc_superelevation_eq",
      citation: "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3",
    },
    {
      label: "Minimum radius at the design speed",
      expression: "R_{min} = \\dfrac{V^2}{127\\,(e_{max}+f_{max})}",
      substituted: "R_min = 80² / (127 × (0.07 + 0.150)) = 6400 / 27.940 = 229.062 m",
      value: 229.062,
      unit: "m",
      formulaId: "hc_min_radius",
      citation: "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3",
      note: "at R_min the curve is fully super-elevated (e = e_max = 0.07) with side friction at f_max = 0.150",
    },
    {
      label: "Radius beyond which no super-elevation is needed",
      expression: "R_{nc} = \\dfrac{V^2}{127\\,f_{max}}",
      substituted:
        "R_nc = 6400 / (127 × 0.150) = 335.958 m  (for R ≥ R_nc, side friction alone suffices)",
      value: 335.958,
      unit: "m",
      formulaId: "hc_no_superelevation_radius",
      citation: "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3",
    },
  ],
  plot: {
    kind: "horizontal_curve",
    unitSystem: "metric",
    mode: "min_radius",
    speed: 80,
    speedUnit: "km/h",
    lengthUnit: "m",
    eMax: 0.07,
    fMax: 0.15,
    rMin: 229.062,
    rNc: 335.958,
    curve: [
      { R: 114.531, eReq: 0.29, ef: 0.44 },
      { R: 153.567, eReq: 0.17816, ef: 0.32816 },
      { R: 192.603, eReq: 0.11164, ef: 0.26164 },
      { R: 231.639, eReq: 0.06755, ef: 0.21755 },
      { R: 270.675, eReq: 0.03618, ef: 0.18618 },
      { R: 309.711, eReq: 0.01271, ef: 0.16271 },
      { R: 348.747, eReq: -0.0055, ef: 0.1445 },
      { R: 387.783, eReq: -0.02005, ef: 0.12995 },
      { R: 426.819, eReq: -0.03193, ef: 0.11807 },
      { R: 465.855, eReq: -0.04182, ef: 0.10818 },
      { R: 504.891, eReq: -0.05019, ef: 0.09981 },
      { R: 543.927, eReq: -0.05735, ef: 0.09265 },
      { R: 582.963, eReq: -0.06356, ef: 0.08644 },
      { R: 621.999, eReq: -0.06898, ef: 0.08102 },
      { R: 661.035, eReq: -0.07377, ef: 0.07623 },
      { R: 700.071, eReq: -0.07802, ef: 0.07198 },
      { R: 739.107, eReq: -0.08182, ef: 0.06818 },
    ],
    operating: { R: 229.062, e: 0.07, label: "R_min" },
  },
  checks: [
    { name: "R_min_positive", passed: true, detail: "the minimum radius must be positive" },
  ],
  provenance: {
    moduleKey: "trn.horizontal_curve",
    moduleVersion: "0.1.0",
    formulaId: "hc_superelevation_eq",
    formulaLatex: "e + f = \\dfrac{V^{2}}{K\\,R},\\quad K = 127\\;(\\text{metric}),\\;15\\;(\\text{US})",
    standard: "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3",
  },
};
