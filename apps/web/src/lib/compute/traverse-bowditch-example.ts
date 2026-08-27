import type { WorkedExample } from "./types";

/**
 * Verifiable example: a closed-loop traverse adjusted by the Bowditch (compass)
 * rule (module svy.traverse_bowditch) — Surveying & Geomatics' first live module.
 * Every value below is copied from the engine's golden test (services/compute/
 * tests/test_traverse_bowditch.py) so this fallback shows exactly what the live
 * engine returns for the same inputs.
 *
 * A four-leg loop on cardinal bearings, so every latitude/departure is exact by
 * hand and the misclosure is a clean 1.000 m in latitude:
 *
 *   leg  bearing  length   ΔN = L·cosθ   ΔE = L·sinθ
 *    1     90°     200        0            +200
 *    2    180°     100      −100             0
 *    3    270°     200        0            −200
 *    4      0°      99      + 99             0
 *   ---------------------------------------------------
 *   ΣΔN = −1.000, ΣΔE = 0.000  →  e = 1.000 m,  P = 599 m,  precision 1:599
 *
 * Bowditch corrections (δΔN_i = +L_i/599, δΔE_i = 0) close the loop; starting at
 * (1000, 1000) the adjusted stations are 2 (1200.000, 1000.334), 3 (1200.000,
 * 900.501), 4 (1000.000, 900.835), returning to the start. Enclosed area
 * (shoelace) = 19 899.83 m².
 */
export const TRAVERSE_BOWDITCH_EXAMPLE: WorkedExample = {
  title: "Closed-loop traverse adjustment (Bowditch rule)",
  summary:
    "Reduces each traverse leg to its latitude (ΔN = L·cosθ) and departure (ΔE = L·sinθ), sums them to find the closing error and linear misclosure, reports the relative precision 1:(P/e), distributes the misclosure by the Bowditch (compass) rule in proportion to leg length, and returns the closed adjusted station coordinates and the enclosed area by the coordinate (shoelace) method.",
  status: "ok",
  inputs: [
    { label: "Start station (E, N)", value: "1000, 1000 m" },
    { label: "Leg 1 — bearing / length", value: "90° · 200 m" },
    { label: "Leg 2 — bearing / length", value: "180° · 100 m" },
    { label: "Leg 3 — bearing / length", value: "270° · 200 m" },
    { label: "Leg 4 — bearing / length", value: "0° · 99 m" },
  ],
  parameters: [
    { symbol: "n", name: "Number of legs", value: "4", unit: "", role: "given" },
    { symbol: "\\theta", name: "Leg bearings", value: "90, 180, 270, 0", unit: "°", role: "given" },
    { symbol: "L", name: "Leg lengths", value: "200, 100, 200, 99", unit: "m", role: "given" },
    { symbol: "E_0,N_0", name: "Start coordinates", value: "1000, 1000", unit: "m", role: "given" },
    { symbol: "P", name: "Perimeter (ΣL)", value: "599", unit: "m", role: "derived" },
    { symbol: "e_N", name: "Closing error in latitude", value: "-1.000", unit: "m", role: "derived" },
    { symbol: "e_E", name: "Closing error in departure", value: "0.000", unit: "m", role: "derived" },
    { symbol: "e", name: "Linear misclosure", value: "1.000", unit: "m", role: "derived" },
  ],
  results: [
    { key: "misclosure", symbol: "e", label: "Linear misclosure", value: 1.0, unit: "m", classification: "result" },
    { key: "precision", symbol: "1:x", label: "Relative precision (1 : x)", value: 599.0, unit: "", classification: "result" },
    { key: "area", symbol: "A", label: "Enclosed area", value: 19899.83, unit: "m²", classification: "result" },
    { key: "perimeter", symbol: "P", label: "Perimeter (ΣL)", value: 599.0, unit: "m", classification: "intermediate" },
    { key: "sum_lat", symbol: "e_N", label: "Closing error in latitude", value: -1.0, unit: "m", classification: "intermediate" },
    { key: "sum_dep", symbol: "e_E", label: "Closing error in departure", value: 0.0, unit: "m", classification: "intermediate" },
  ],
  assumptions: [
    "Whole-circle bearings (azimuths) measured clockwise from north; ΔN = L·cosθ, ΔE = L·sinθ.",
    "A closed-loop (polygon) traverse that returns to its start station.",
    "The Bowditch (compass) rule assumes angular and linear precision are comparable, so each correction is proportional to leg length.",
    "Lengths, coordinates and the misclosure all share one length unit.",
  ],
  steps: [
    {
      label: "Leg 1 (station 1→2): latitude & departure",
      expression: "\\Delta N = L\\cos\\theta,\\quad \\Delta E = L\\sin\\theta",
      substituted: "ΔN = 200·cos(90°) = 0.000 m;  ΔE = 200·sin(90°) = 200.000 m",
      value: null,
      unit: "m",
      formulaId: "lat_dep",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Leg 2 (station 2→3): latitude & departure",
      expression: "\\Delta N = L\\cos\\theta,\\quad \\Delta E = L\\sin\\theta",
      substituted: "ΔN = 100·cos(180°) = -100.000 m;  ΔE = 100·sin(180°) = 0.000 m",
      value: null,
      unit: "m",
      formulaId: "lat_dep",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Leg 3 (station 3→4): latitude & departure",
      expression: "\\Delta N = L\\cos\\theta,\\quad \\Delta E = L\\sin\\theta",
      substituted: "ΔN = 200·cos(270°) = -0.000 m;  ΔE = 200·sin(270°) = -200.000 m",
      value: null,
      unit: "m",
      formulaId: "lat_dep",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Leg 4 (station 4→1): latitude & departure",
      expression: "\\Delta N = L\\cos\\theta,\\quad \\Delta E = L\\sin\\theta",
      substituted: "ΔN = 99·cos(0°) = 99.000 m;  ΔE = 99·sin(0°) = 0.000 m",
      value: null,
      unit: "m",
      formulaId: "lat_dep",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Closing error and linear misclosure",
      expression: "e = \\sqrt{\\left(\\textstyle\\sum \\Delta N\\right)^2 + \\left(\\textstyle\\sum \\Delta E\\right)^2}",
      substituted: "ΣΔN = -1.000 m, ΣΔE = 0.000 m → e = √(-1.000² + 0.000²) = 1.000 m",
      value: 1.0,
      unit: "m",
      formulaId: "misclosure",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Relative precision",
      expression: "\\text{precision} = 1 : \\dfrac{P}{e}",
      substituted: "P = ΣL = 599 m → 1 : (599/1.000) = 1:599",
      value: 599.0,
      unit: "",
      formulaId: "relative_precision",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Bowditch (compass-rule) corrections",
      expression: "\\delta\\Delta N_i = -e_N\\dfrac{L_i}{P},\\quad \\delta\\Delta E_i = -e_E\\dfrac{L_i}{P}",
      substituted: "each leg is corrected in proportion to its length; Σδ = (1.000, -0.000) m exactly cancels the closing error",
      value: null,
      unit: "m",
      formulaId: "bowditch_correction",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Adjusted coordinates — station 2",
      expression: "E_i = E_{i-1} + \\Delta E_i',\\quad N_i = N_{i-1} + \\Delta N_i'",
      substituted: "E = 1200.000 m, N = 1000.334 m",
      value: null,
      unit: "m",
      formulaId: "adjusted_coordinates",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Adjusted coordinates — station 3",
      expression: "E_i = E_{i-1} + \\Delta E_i',\\quad N_i = N_{i-1} + \\Delta N_i'",
      substituted: "E = 1200.000 m, N = 900.501 m",
      value: null,
      unit: "m",
      formulaId: "adjusted_coordinates",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Adjusted coordinates — station 4",
      expression: "E_i = E_{i-1} + \\Delta E_i',\\quad N_i = N_{i-1} + \\Delta N_i'",
      substituted: "E = 1000.000 m, N = 900.835 m",
      value: null,
      unit: "m",
      formulaId: "adjusted_coordinates",
      citation: "Ghilani — Elementary Surveying",
    },
    {
      label: "Enclosed area (coordinate / shoelace method)",
      expression: "A = \\tfrac{1}{2}\\left|\\sum \\left(E_i N_{i+1} - E_{i+1} N_i\\right)\\right|",
      substituted: "A = ½·|-39799.666| = 19899.833 m²",
      value: 19899.833,
      unit: "m²",
      formulaId: "area_shoelace",
      citation: "Ghilani — Elementary Surveying",
    },
  ],
  plot: {
    kind: "traverse",
    unit: "m",
    adjusted: [
      { e: 1000.0, n: 1000.0, label: "1" },
      { e: 1200.0, n: 1000.3339, label: "2" },
      { e: 1200.0, n: 900.5008, label: "3" },
      { e: 1000.0, n: 900.8347, label: "4" },
    ],
    raw: [
      { e: 1000.0, n: 1000.0 },
      { e: 1200.0, n: 1000.0 },
      { e: 1200.0, n: 900.0 },
      { e: 1000.0, n: 900.0 },
      { e: 1000.0, n: 999.0 },
    ],
    start: { e: 1000.0, n: 1000.0 },
    misclosure: 1.0,
  },
  checks: [
    { name: "perimeter_positive", passed: true, detail: "traverse perimeter must be positive" },
    { name: "adjusted_closes", passed: true, detail: "adjusted latitudes and departures must each sum to zero" },
  ],
  provenance: {
    moduleKey: "svy.traverse_bowditch",
    moduleVersion: "0.1.0",
    formulaId: "bowditch_correction",
    formulaLatex: "\\delta\\Delta N_i = -e_N\\dfrac{L_i}{P},\\quad \\delta\\Delta E_i = -e_E\\dfrac{L_i}{P}",
    standard: "Ghilani — Elementary Surveying",
  },
};
