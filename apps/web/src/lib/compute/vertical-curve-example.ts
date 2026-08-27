import type { WorkedExample } from "./types";

/**
 * Verifiable example: an equal-tangent parabolic vertical curve (module
 * trn.vertical_curve). Every value below is copied from the engine's golden test
 * (services/compute/tests/test_vertical_curve.py) so the fallback shows exactly
 * what the live engine returns for the same curve.
 *
 * Golden curve (a crest joining a +2 % grade to a −4 % grade):
 *   g1 = +2.0 %, g2 = −4.0 %, L = 300 m, PVI at station 1000 m / elevation 100.00 m
 *   A = |−4 − 2| = 6.0 %            K = L/A = 300/6 = 50 m/%
 *   BVC: sta 850,  y = 100 − 0.02·150 = 97.00 m
 *   EVC: sta 1150, y = 100 − 0.04·150 = 94.00 m
 *   turning point: x_t = −0.02·300/(−0.06) = 100 m from BVC → sta 950, y 98.00 m (high point)
 */
export const VERTICAL_CURVE_EXAMPLE: WorkedExample = {
  title: "Vertical curve (equal-tangent parabola)",
  summary:
    "Sets out a crest/sag vertical curve joining two grades with an equal-tangent parabola: the algebraic grade difference sets the rate of curvature K, the begin/end-of-curve stations sit half the length either side of the PVI, the parabola gives the elevation at any station, and the turning point locates the high (crest) or low (sag) point that governs drainage and sight distance.",
  status: "ok",
  inputs: [
    { label: "Incoming grade g₁", value: "2 %" },
    { label: "Outgoing grade g₂", value: "-4 %" },
    { label: "Curve length L", value: "300 m" },
    { label: "PVI station", value: "1000 m" },
    { label: "PVI elevation", value: "100 m" },
  ],
  parameters: [
    { symbol: "g_1", name: "Incoming grade", value: "2", unit: "%", role: "given" },
    { symbol: "g_2", name: "Outgoing grade", value: "-4", unit: "%", role: "given" },
    { symbol: "L", name: "Curve length", value: "300", unit: "m", role: "given" },
    { symbol: "\\text{sta}_{PVI}", name: "PVI station", value: "1000", unit: "m", role: "given" },
    { symbol: "y_{PVI}", name: "PVI elevation", value: "100", unit: "m", role: "given" },
    { symbol: "A", name: "Algebraic grade difference", value: "6.000", unit: "%", role: "derived" },
    { symbol: "K", name: "Rate of vertical curvature", value: "50.000", unit: "m/%", role: "derived" },
    { symbol: "r", name: "Grade-change rate", value: "-0.02000", unit: "%/m", role: "derived" },
    { symbol: "\\text{sta}_{BVC}", name: "BVC station", value: "850", unit: "m", role: "derived" },
    { symbol: "\\text{sta}_{EVC}", name: "EVC station", value: "1150", unit: "m", role: "derived" },
  ],
  results: [
    { key: "grade_diff", symbol: "A", label: "Algebraic grade difference", value: 6.0, unit: "%", classification: "result" },
    { key: "K", symbol: "K", label: "Rate of vertical curvature", value: 50.0, unit: "m/%", classification: "result" },
    { key: "turning_station", symbol: "sta_t", label: "Turning-point station", value: 950.0, unit: "m", classification: "result" },
    { key: "turning_elevation", symbol: "y_t", label: "Turning-point elevation", value: 98.0, unit: "m", classification: "result" },
    { key: "bvc_elevation", symbol: "y_BVC", label: "BVC elevation", value: 97.0, unit: "m", classification: "intermediate" },
    { key: "evc_elevation", symbol: "y_EVC", label: "EVC elevation", value: 94.0, unit: "m", classification: "intermediate" },
  ],
  assumptions: [
    "Equal-tangent parabolic vertical curve: the length is split equally about the PVI (L/2 each side).",
    "Grades g1, g2 are in percent (rise per 100 units of horizontal run); a constant rate of grade change gives a parabola.",
    "Stations are horizontal distances; on a vertical curve the horizontal distance and the along-curve length are taken equal (grades are small).",
    "Stations and elevations share one length unit.",
  ],
  steps: [
    {
      label: "Algebraic difference in grades",
      expression: "A = \\left| g_2 - g_1 \\right|",
      substituted: "A = |-4 − 2| = 6.000 %",
      value: 6.0,
      unit: "%",
      formulaId: "grade_difference",
      citation: "AASHTO Green Book",
    },
    {
      label: "Rate of vertical curvature",
      expression: "K = \\dfrac{L}{A}",
      substituted: "K = 300 / 6.000 = 50.000 m/%",
      value: 50.0,
      unit: "m/%",
      formulaId: "k_value",
      citation: "AASHTO Green Book",
    },
    {
      label: "Begin of vertical curve (BVC)",
      expression:
        "\\text{sta}_{BVC} = \\text{sta}_{PVI} - \\tfrac{L}{2},\\quad y_{BVC} = y_{PVI} - g_1\\tfrac{L}{2}",
      substituted: "sta = 1000 − 150 = 850 m;  y = 100 − 0.02·150 = 97.000 m",
      value: 97.0,
      unit: "m",
      formulaId: "bvc_evc",
      citation: "AASHTO Green Book",
    },
    {
      label: "End of vertical curve (EVC)",
      expression:
        "\\text{sta}_{EVC} = \\text{sta}_{PVI} + \\tfrac{L}{2},\\quad y_{EVC} = y_{PVI} + g_2\\tfrac{L}{2}",
      substituted: "sta = 1000 + 150 = 1150 m;  y = 100 + -0.04·150 = 94.000 m",
      value: 94.0,
      unit: "m",
      formulaId: "bvc_evc",
      citation: "AASHTO Green Book",
    },
    {
      label: "Elevation on the curve (parabola from BVC)",
      expression: "y(x) = y_{BVC} + g_1\\,x + \\dfrac{g_2 - g_1}{2L}\\,x^{2}",
      substituted: "y(x) = 97.000 + 0.02·x + (-0.04 − 0.02)/(2·300)·x²   (x from BVC, 0 → 300 m)",
      value: null,
      unit: "m",
      formulaId: "vertical_curve_elevation",
      citation: "AASHTO Green Book",
    },
    {
      label: "Turning point (high point of the crest curve)",
      expression: "x_t = \\dfrac{-g_1\\,L}{g_2 - g_1}",
      substituted:
        "x_t = −0.02·300 / (-0.04 − 0.02) = 100.000 m from BVC → station 950.000 m, elevation 98.000 m",
      value: 98.0,
      unit: "m",
      formulaId: "turning_point",
      citation: "AASHTO Green Book",
    },
  ],
  plot: {
    kind: "vertical_curve",
    curveType: "crest",
    stationUnit: "m",
    elevationUnit: "m",
    g1: 2.0,
    g2: -4.0,
    bvc: { station: 850, elevation: 97.0 },
    pvi: { station: 1000, elevation: 100.0 },
    evc: { station: 1150, elevation: 94.0 },
    turning: { station: 950, elevation: 98.0, interior: true },
    profile: [
      { station: 850, elevation: 97.0 },
      { station: 865, elevation: 97.2775 },
      { station: 880, elevation: 97.51 },
      { station: 895, elevation: 97.6975 },
      { station: 910, elevation: 97.84 },
      { station: 925, elevation: 97.9375 },
      { station: 940, elevation: 97.99 },
      { station: 955, elevation: 97.9975 },
      { station: 970, elevation: 97.96 },
      { station: 985, elevation: 97.8775 },
      { station: 1000, elevation: 97.75 },
      { station: 1015, elevation: 97.5775 },
      { station: 1030, elevation: 97.36 },
      { station: 1045, elevation: 97.0975 },
      { station: 1060, elevation: 96.79 },
      { station: 1075, elevation: 96.4375 },
      { station: 1090, elevation: 96.04 },
      { station: 1105, elevation: 95.5975 },
      { station: 1120, elevation: 95.11 },
      { station: 1135, elevation: 94.5775 },
      { station: 1150, elevation: 94.0 },
    ],
  },
  checks: [
    { name: "grades_differ", passed: true, detail: "grades must differ (A > 0) for a vertical curve" },
    {
      name: "profile_endpoints",
      passed: true,
      detail: "the parabola must start at the BVC elevation and end at the EVC elevation",
    },
    {
      name: "turning_is_max",
      passed: true,
      detail: "on a crest curve the turning point is the highest elevation on the curve",
    },
  ],
  provenance: {
    moduleKey: "trn.vertical_curve",
    moduleVersion: "0.1.0",
    formulaId: "vertical_curve_elevation",
    formulaLatex: "y(x) = y_{BVC} + g_1\\,x + \\dfrac{g_2 - g_1}{2L}\\,x^{2}",
    standard: "AASHTO Green Book",
  },
};
