import type { WorkedExample } from "./types";

/**
 * Verifiable examples for the Manning open-channel module (hyd.manning), which
 * handles ANY prismatic section (rectangular, triangular, trapezoidal, circular
 * pipe part-full) and solves for whichever quantity is unknown — discharge Q,
 * normal depth y_n (iterative), bed slope S, or roughness n. Every value below
 * is copied from the engine's golden tests (services/compute/tests/test_manning.py)
 * so the fallback shows exactly what the live engine returns.
 *
 * Flagship forward example — trapezoidal channel, discharge from a known depth
 * (SI form of Manning, k = 1.0):
 *   b = 6 m, y = 2 m, z = 2 (2H:1V side slopes), n = 0.025, S = 0.001
 *   A = (b + z·y)·y = (6 + 2·2)·2 = 20.000 m²
 *   P = b + 2y√(1+z²) = 6 + 2·2·√5 = 14.944 m ;  R = A/P = 1.338 m
 *   V = (1/n)·R^(2/3)·√S = (1/0.025)·1.338^(2/3)·√0.001 = 1.536 m/s
 *   Q = V·A = 30.723 m³/s
 *   T = b + 2zy = 14.000 m ;  Fr = V/√(g·A/T) = 0.410 → subcritical
 */
export const MANNING_EXAMPLE: WorkedExample = {
  title: "Manning flow — trapezoidal channel, discharge from depth",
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
      formulaId: "manning_top_width",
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
    shape: "trapezoidal",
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
    moduleVersion: "0.2.0",
    formulaId: "manning_discharge",
    formulaLatex: "Q = V\\,A",
    standard: "Chow (1959), Open-Channel Hydraulics",
  },
};

/**
 * Verifiable example: normal depth in a CIRCULAR pipe running part-full, solved
 * from a target discharge by the Manning equation (module hyd.manning,
 * solve_for = "normal_depth"). This showcases the two capabilities v2 adds — a
 * circular section (part-full geometry from the fill angle θ) and solving for
 * the unknown that is actually unknown (here the depth, found by iteration).
 * Every value is copied from the engine's golden test
 * (test_circular_normal_depth_round_trip / test_normal_depth_shows_iteration_trace).
 *
 * Circular pipe (SI form of Manning, k = 1.0):
 *   D = 1.2 m, n = 0.013, S = 0.004; find y such that Q(y) = 1.5 m³/s
 *   Q(y) is monotone on the sub-max branch → bracket + bisection → y_n = 0.676 m
 *   θ = 2·arccos(1 − 2y/D) = 3.3947 rad
 *   A = (D²/8)(θ − sinθ) = 0.656 m² ;  P = Dθ/2 = 2.037 m ;  R = A/P = 0.322 m
 *   V = (1/n)·R^(2/3)·√S = 2.286 m/s ;  Q = V·A = 1.500 m³/s (recovers the target)
 *   T = D·sin(θ/2) = 1.190 m ;  Fr = V/√(g·A/T) = 0.983 → subcritical
 */
export const MANNING_CIRCULAR_EXAMPLE: WorkedExample = {
  title: "Manning flow — normal depth in a circular pipe (from Q)",
  summary:
    "Finds the normal (uniform-flow) depth in a circular pipe running part-full for a given discharge. The Manning discharge Q(y) is monotone on the sub-maximum branch, so the depth is bracketed and found by bisection — the iteration is shown step by step. The part-full geometry comes from the fill angle θ, and once the depth resolves the full hydraulic picture (area, wetted perimeter, hydraulic radius, velocity, top width, Froude number, specific energy) follows.",
  status: "ok",
  inputs: [
    { label: "Pipe diameter D", value: "1.2 m" },
    { label: "Manning roughness n", value: "0.013" },
    { label: "Bed slope S", value: "0.004" },
    { label: "Solve for", value: "Normal depth y_n" },
    { label: "Target discharge Q", value: "1.5 m³/s" },
  ],
  parameters: [
    { symbol: "D", name: "Pipe (bore) diameter", value: "1.2", unit: "m", role: "given" },
    { symbol: "n", name: "Manning roughness coefficient", value: "0.013", unit: "s·m^{-1/3}", role: "given" },
    { symbol: "S", name: "Channel bed slope", value: "0.004", unit: "m/m", role: "given" },
    { symbol: "Q^{*}", name: "Target discharge (the known)", value: "1.5", unit: "m³/s", role: "given" },
    { symbol: "y_n", name: "Normal depth (the unknown, solved by iteration)", value: "0.676", unit: "m", role: "derived" },
    { symbol: "\\theta", name: "Fill (subtended) angle at the normal depth", value: "3.3947", unit: "rad", role: "derived" },
    { symbol: "A", name: "Flow cross-sectional area", value: "0.656", unit: "m²", role: "derived" },
    { symbol: "P", name: "Wetted perimeter", value: "2.037", unit: "m", role: "derived" },
    { symbol: "R", name: "Hydraulic radius", value: "0.322", unit: "m", role: "derived" },
    { symbol: "V", name: "Mean flow velocity", value: "2.286", unit: "m/s", role: "derived" },
    { symbol: "Q", name: "Discharge (recovers the target)", value: "1.500", unit: "m³/s", role: "derived" },
    { symbol: "T", name: "Top (free-surface) width", value: "1.190", unit: "m", role: "derived" },
    { symbol: "Fr", name: "Froude number", value: "0.983", unit: "", role: "derived" },
    { symbol: "E", name: "Specific energy", value: "0.942", unit: "m", role: "derived" },
  ],
  results: [
    { key: "y_n", symbol: "y_n", label: "Normal depth", value: 0.676, unit: "m", classification: "result" },
    { key: "Q", symbol: "Q", label: "Discharge", value: 1.5, unit: "m³/s", classification: "result" },
    { key: "V", symbol: "V", label: "Mean velocity", value: 2.286, unit: "m/s", classification: "result" },
    { key: "R", symbol: "R", label: "Hydraulic radius", value: 0.322, unit: "m", classification: "result" },
    { key: "Fr", symbol: "Fr", label: "Froude number", value: 0.983, unit: "", classification: "result" },
  ],
  assumptions: [
    "steady uniform (normal) flow — the water surface is parallel to the bed",
    "prismatic circular channel with constant cross-section, roughness and slope",
    "Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
    "hydrostatic pressure distribution; SI form of Manning (k = 1.0)",
    "normal depth found by bisection on the monotone Q(y); iterations shown above",
  ],
  steps: [
    {
      label: "Discharge as a function of depth",
      expression: "Q(y) = \\dfrac{1}{n}\\,A(y)\\,R(y)^{2/3}\\,S^{1/2}",
      substituted: "solve Q(y) = 1.5 m³/s for the depth y",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Bracket the root",
      expression: "Q(y_{lo}) < Q_{target} < Q(y_{hi})",
      substituted: "Q(0.001) = 0.000 < 1.5 < Q(1.128) = 2.652",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Bisection iteration 1",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.0012 + 1.1280) = 0.5646 m → Q = 1.111 < 1.5 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Bisection iteration 2",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.5646 + 1.1280) = 0.8463 m → Q = 2.085 > 1.5 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Bisection iteration 3",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.5646 + 0.8463) = 0.7054 m → Q = 1.605 > 1.5 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Bisection iteration 4",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.5646 + 0.7054) = 0.6350 m → Q = 1.356 < 1.5 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Normal depth (converged)",
      expression: "y_n : \\; Q(y_n) = Q_{target}",
      substituted: "after 17 bisection steps, y_n = 0.676 m  (Q = 1.500 ≈ 1.5 m³/s)",
      value: 0.676,
      unit: "m",
      formulaId: "manning_normal_depth",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Fill angle",
      expression: "\\theta = 2\\arccos\\!\\left(1 - \\dfrac{2y}{D}\\right)",
      substituted: "θ = 2·arccos(1 − 2·0.6757/1.2) = 3.3947 rad",
      value: 3.3947,
      unit: "rad",
      formulaId: "manning_circular_angle",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Flow area",
      expression: "A = \\dfrac{D^{2}}{8}\\,(\\theta - \\sin\\theta)",
      substituted: "A = (1.2²/8)·(3.3947 − sin 3.3947) = 0.656 m²",
      value: 0.656,
      unit: "m²",
      formulaId: "manning_circular_area",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Wetted perimeter",
      expression: "P = \\dfrac{D\\,\\theta}{2}",
      substituted: "P = 1.2·3.3947/2 = 2.037 m",
      value: 2.037,
      unit: "m",
      formulaId: "manning_circular_perimeter",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Hydraulic radius",
      expression: "R = \\dfrac{A}{P}",
      substituted: "R = 0.656/2.037 = 0.322 m",
      value: 0.322,
      unit: "m",
      formulaId: "manning_hydraulic_radius",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Mean velocity (Manning's equation)",
      expression: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}",
      substituted: "V = (1/0.013)·0.322^(2/3)·√0.004 = 2.286 m/s",
      value: 2.286,
      unit: "m/s",
      formulaId: "manning_velocity",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Discharge (continuity)",
      expression: "Q = V\\,A",
      substituted: "Q = 2.286·0.656 = 1.500 m³/s",
      value: 1.5,
      unit: "m³/s",
      formulaId: "manning_discharge",
      citation: "Chow (1959), Open-Channel Hydraulics",
      note: "recovers the target discharge (1.500 ≈ 1.5 m³/s)",
    },
    {
      label: "Top (free-surface) width",
      expression: "T = D\\,\\sin(\\theta/2)",
      substituted: "T = 1.2·sin(3.3947/2) = 1.190 m",
      value: 1.19,
      unit: "m",
      formulaId: "manning_top_width",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Froude number and flow regime",
      expression: "Fr = \\dfrac{V}{\\sqrt{g\\,A/T}}",
      substituted: "Fr = 2.286/√(9.81·0.656/1.190) = 0.983 → subcritical",
      value: 0.983,
      unit: null,
      formulaId: "manning_froude",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
    {
      label: "Specific energy",
      expression: "E = y + \\dfrac{V^2}{2g}",
      substituted: "E = 0.6757 + 2.286²/(2·9.81) = 0.942 m",
      value: 0.942,
      unit: "m",
      formulaId: "manning_specific_energy",
      citation: "Chow (1959), Open-Channel Hydraulics",
    },
  ],
  plot: {
    kind: "channel_section",
    shape: "circular",
    b: 0.0,
    y: 0.676,
    sideSlope: 0.0,
    diameter: 1.2,
    topWidth: 1.19,
    area: 0.656,
    wettedPerimeter: 2.037,
    hydraulicRadius: 0.322,
    froude: 0.983,
    regime: "subcritical",
    lengthUnit: "m",
  },
  checks: [
    { name: "section_has_area", passed: true, detail: "flow area A must be positive" },
    { name: "positive_wetted_perimeter", passed: true, detail: "wetted perimeter P must be positive" },
    { name: "velocity_positive", passed: true, detail: "V must be ≥ 0 (got 2.2864...)" },
    { name: "recovers_target_Q", passed: true, detail: "Q(y_n) must recover the target discharge (1.500 ≈ 1.5)" },
    { name: "positive_discharge", passed: true, detail: "Q must be ≥ 0 (got 1.5000...)" },
  ],
  provenance: {
    moduleKey: "hyd.manning",
    moduleVersion: "0.2.0",
    formulaId: "manning_discharge",
    formulaLatex: "Q = V\\,A",
    standard: "Chow (1959), Open-Channel Hydraulics",
  },
};
