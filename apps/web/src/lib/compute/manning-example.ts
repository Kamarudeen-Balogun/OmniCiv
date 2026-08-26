import type { WorkedExample } from "./types";

/**
 * Verifiable example: uniform (normal) flow in a trapezoidal open channel by
 * the Manning equation (module hyd.manning). Every value below is copied from
 * the engine's golden test (services/compute/tests/test_manning.py) so the
 * fallback shows exactly what the live engine returns for the same channel.
 *
 * Golden channel (SI form of Manning, k = 1.0):
 *   b = 6 m, y = 2 m, z = 2 (2H:1V side slopes), n = 0.025, S = 0.001
 *   A = (b + z·y)·y = (6 + 2·2)·2 = 20.000 m²
 *   P = b + 2y√(1+z²) = 6 + 2·2·√5 = 14.944 m ;  R = A/P = 1.338 m
 *   V = (1/n)·R^(2/3)·√S = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s
 *   Q = V·A = 30.723 m³/s
 *   T = b + 2zy = 14.000 m ;  Fr = V/√(g·A/T) = 0.410 → subcritical
 */
export const MANNING_EXAMPLE: WorkedExample = {
  title: "Uniform flow (Manning)",
  summary:
    "Solves steady uniform flow in a prismatic trapezoidal channel with the Manning equation: the flow area and wetted perimeter come from the section geometry, the hydraulic radius is their ratio, the mean velocity follows from Manning's resistance law, and the discharge is velocity times area. The Froude number classifies the flow regime.",
  status: "ok",
  inputs: [
    { label: "Bottom width b", value: "6 m" },
    { label: "Flow depth y", value: "2 m" },
    { label: "Side slope z (H:V)", value: "2" },
    { label: "Manning roughness n", value: "0.025" },
    { label: "Bed slope S", value: "0.001" },
  ],
  parameters: [
    { symbol: "b", name: "Channel bottom width", value: "6", unit: "m", role: "given" },
    { symbol: "y", name: "Flow (normal) depth", value: "2", unit: "m", role: "given" },
    { symbol: "z", name: "Side slope (horizontal run per unit rise)", value: "2", unit: "", role: "given" },
    { symbol: "n", name: "Manning roughness coefficient", value: "0.025", unit: "s·m^{-1/3}", role: "given" },
    { symbol: "S", name: "Channel bed slope", value: "0.001", unit: "m/m", role: "given" },
    { symbol: "A", name: "Flow cross-sectional area", value: "20.000", unit: "m²", role: "derived" },
    { symbol: "P", name: "Wetted perimeter", value: "14.944", unit: "m", role: "derived" },
    { symbol: "R", name: "Hydraulic radius", value: "1.338", unit: "m", role: "derived" },
    { symbol: "V", name: "Mean flow velocity", value: "1.536", unit: "m/s", role: "derived" },
    { symbol: "Q", name: "Discharge", value: "30.723", unit: "m³/s", role: "derived" },
    { symbol: "T", name: "Top (free-surface) width", value: "14.000", unit: "m", role: "derived" },
    { symbol: "Fr", name: "Froude number", value: "0.410", unit: "", role: "derived" },
    { symbol: "E", name: "Specific energy", value: "2.120", unit: "m", role: "derived" },
  ],
  results: [
    { key: "Q", symbol: "Q", label: "Discharge", value: 30.723, unit: "m³/s", classification: "result" },
    { key: "V", symbol: "V", label: "Mean velocity", value: 1.536, unit: "m/s", classification: "result" },
    { key: "R", symbol: "R", label: "Hydraulic radius", value: 1.338, unit: "m", classification: "result" },
    { key: "Fr", symbol: "Fr", label: "Froude number", value: 0.41, unit: "", classification: "result" },
  ],
  assumptions: [
    "steady uniform (normal) flow — the water surface is parallel to the bed",
    "prismatic trapezoidal channel with constant cross-section, roughness and slope",
    "Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
    "hydrostatic pressure distribution; SI form of Manning (k = 1.0)",
  ],
  steps: [
    {
      label: "Flow cross-sectional area",
      expression: "A = (b + z\\,y)\\,y",
      substituted: "A = (6 + 2·2)·2 = 20.000 m²",
      value: 20.0,
      unit: "m²",
      formulaId: "manning_area",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Wetted perimeter",
      expression: "P = b + 2y\\sqrt{1 + z^2}",
      substituted: "P = 6 + 2·2·√(1+2²) = 14.944 m",
      value: 14.944,
      unit: "m",
      formulaId: "manning_wetted_perimeter",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Hydraulic radius",
      expression: "R = \\dfrac{A}{P}",
      substituted: "R = 20.000/14.944 = 1.338 m",
      value: 1.338,
      unit: "m",
      formulaId: "manning_hydraulic_radius",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Mean velocity (Manning's equation)",
      expression: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}",
      substituted: "V = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s",
      value: 1.536,
      unit: "m/s",
      formulaId: "manning_velocity",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Discharge",
      expression: "Q = V\\,A",
      substituted: "Q = 1.536·20.000 = 30.723 m³/s",
      value: 30.723,
      unit: "m³/s",
      formulaId: "manning_discharge",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Top (free-surface) width",
      expression: "T = b + 2\\,z\\,y",
      substituted: "T = 6 + 2·2·2 = 14.000 m",
      value: 14.0,
      unit: "m",
      formulaId: "manning_froude",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Froude number and flow regime",
      expression: "Fr = \\dfrac{V}{\\sqrt{g\\,A/T}}",
      substituted: "Fr = 1.536/√(9.81·20.000/14.000) = 0.410 → subcritical",
      value: 0.41,
      unit: null,
      formulaId: "manning_froude",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Specific energy",
      expression: "E = y + \\dfrac{V^2}{2g}",
      substituted: "E = 2 + 1.536²/(2·9.81) = 2.120 m",
      value: 2.12,
      unit: "m",
      formulaId: "manning_specific_energy",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
  ],
  plot: {
    kind: "channel_section",
    b: 6.0,
    y: 2.0,
    sideSlope: 2.0,
    topWidth: 14.0,
    area: 20.0,
    wettedPerimeter: 14.944,
    hydraulicRadius: 1.338,
    froude: 0.41,
    regime: "subcritical",
    lengthUnit: "m",
  },
  checks: [
    { name: "section_has_area", passed: true, detail: "flow area A must be positive" },
    { name: "positive_wetted_perimeter", passed: true, detail: "wetted perimeter P must be positive" },
    { name: "velocity_positive", passed: true, detail: "V must be ≥ 0 (got 1.5361377001924086)" },
    { name: "positive_discharge", passed: true, detail: "Q must be ≥ 0 (got 30.722754003848173)" },
  ],
  provenance: {
    moduleKey: "hyd.manning",
    moduleVersion: "0.1.0",
    formulaId: "manning_discharge",
    formulaLatex: "Q = V\\,A",
    standard: "Chow (1959), Open-Channel Hydraulics",
  },
};
