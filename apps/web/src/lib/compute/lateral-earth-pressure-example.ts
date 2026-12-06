import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module geotech.lateral_earth_pressure (v0.1.0). Every
 * value below reproduces what the live engine returns for the same wall — the
 * flagship gravity-wall golden case in
 * services/compute/tests/test_lateral_earth_pressure.py (Rankine, active,
 * wall_stability). It is shown only when the compute engine is unreachable, so
 * the worked calculation always has something honest to display.
 *
 * The module is general from the start across four axes, all driven by the live
 * wizard:
 *   • method    — rankine (1857, smooth wall) · coulomb (1776, wall friction/batter/slope)
 *   • condition — active · passive · at_rest (Jaky K₀)
 *   • solve_for — thrust (resultant & line of action) · wall_stability (gravity-wall FoS)
 *   • plus surcharge, cohesion (active tension crack), sloping backfill and a water table
 *
 * Flagship example — Rankine active, gravity wall, H = 5 m, γ = 18 kN/m³,
 * φ = 30°, level dry cohesionless backfill; wall base B = 2.5 m, γ_wall = 24:
 *   K_a = tan²(45−15) = 0.3333 ; σ_h(base) = K_a·γ·H = 30.0 kPa
 *   P = ½·K_a·γ·H² = 75.0 kN/m at ȳ = H/3 = 1.667 m ; M_ot = 125.0 kN·m/m
 *   W = 24·2.5·5 = 300 kN/m ; FS_ot = 375/125 = 3.0 ; FS_sl = 300·tan30/75 = 2.31
 *   e = 1.25 − 250/300 = 0.417 m (= B/6) ; q_toe = 240, q_heel = 0 kPa
 * Bearing is NOT checked in this example — no foundation soil is supplied
 * (the foundation is never assumed to be the backfill). With foundation
 * φ_f = 30°, c_f = 0, γ_f = 18 kN/m³, D_f = 1.0 m the check gives
 * q_ult = 333.95 kPa and FS_bearing = 1.39 < 3.0, so that wall would FAIL
 * bearing even though it passes overturning and sliding.
 */

const CITE = "Das — Principles of Geotechnical Engineering, Ch. 13";

/**
 * Lateral-pressure profile down the back of the wall — the engine samples 41
 * points from the crest (z = 0) to the base (z = H); a representative subset is
 * bundled here. The backfill is dry and cohesionless, so the active pressure is
 * the classic triangle σ_h = K_a·γ·z (water = 0 throughout).
 */
const EARTH_PRESSURE_PROFILE: { z: number; earth: number; water: number; total: number }[] = [
  { z: 0.0, earth: 0.0, water: 0.0, total: 0.0 },
  { z: 0.5, earth: 3.0, water: 0.0, total: 3.0 },
  { z: 1.0, earth: 6.0, water: 0.0, total: 6.0 },
  { z: 1.5, earth: 9.0, water: 0.0, total: 9.0 },
  { z: 2.0, earth: 12.0, water: 0.0, total: 12.0 },
  { z: 2.5, earth: 15.0, water: 0.0, total: 15.0 },
  { z: 3.0, earth: 18.0, water: 0.0, total: 18.0 },
  { z: 3.5, earth: 21.0, water: 0.0, total: 21.0 },
  { z: 4.0, earth: 24.0, water: 0.0, total: 24.0 },
  { z: 4.5, earth: 27.0, water: 0.0, total: 27.0 },
  { z: 5.0, earth: 30.0, water: 0.0, total: 30.0 },
];

export const LATERAL_EARTH_PRESSURE_EXAMPLE: WorkedExample = {
  title: "Retaining-wall earth pressure & gravity-wall stability (Rankine, active)",
  summary:
    "Builds the lateral earth pressure on a retaining wall from first principles — the coefficient K, the pressure profile σ_h = K·σ′_v (∓2c√K, +u), and its exact integral for the resultant thrust and line of action — then checks a gravity wall against overturning and sliding. The base-bearing check (FS ≥ 3.0, Das Ch. 19) needs foundation-soil data — φ, c, γ and embedment depth — which this example does not supply, so it is stated as not checked rather than assumed to be the backfill. Here a 5 m wall retaining a dry cohesionless sand (φ′ = 30°) develops the classic active triangle: P = ½·K_a·γ·H² = 75 kN/m at H/3, giving factors of safety of 3.0 (overturning) and 2.3 (sliding) on a 2.5 m base with the resultant just inside the middle third.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Rankine (1857)" },
    { label: "State / analysis", value: "active · gravity-wall stability" },
    { label: "Retained height H", value: "5 m" },
    { label: "Unit weight γ", value: "18 kN/m³" },
    { label: "Friction angle φ′", value: "30°" },
    { label: "Wall base width B", value: "2.5 m" },
    { label: "Wall unit weight", value: "24 kN/m³" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Rankine (1857)", unit: "", role: "given" },
    { symbol: "state", name: "Wall state", value: "active", unit: "", role: "given" },
    { symbol: "H", name: "Retained height", value: "5", unit: "m", role: "given" },
    { symbol: "\\gamma", name: "Unit weight", value: "18", unit: "kN/m³", role: "given" },
    { symbol: "\\varphi'", name: "Friction angle", value: "30", unit: "°", role: "given" },
    { symbol: "B", name: "Wall base width", value: "2.5", unit: "m", role: "given" },
    { symbol: "K_a", name: "Earth-pressure coefficient", value: "0.3333", unit: "", role: "derived" },
    { symbol: "P", name: "Resultant thrust", value: "75.00", unit: "kN/m", role: "derived" },
  ],
  results: [
    { key: "K", symbol: "K_a", label: "Earth-pressure coefficient", value: 0.3333, unit: "", classification: "result" },
    { key: "P", symbol: "P", label: "Resultant earth thrust", value: 75.0, unit: "kN/m", classification: "result" },
    { key: "P_h", symbol: "P_h", label: "Horizontal thrust component", value: 75.0, unit: "kN/m", classification: "result" },
    { key: "y_bar", symbol: "\\bar y", label: "Line of action above base", value: 1.667, unit: "m", classification: "result" },
    { key: "M_overturn", symbol: "M_o", label: "Overturning moment about base", value: 125.0, unit: "kN·m/m", classification: "result" },
    { key: "W", symbol: "W", label: "Gravity-wall weight", value: 300.0, unit: "kN/m", classification: "result" },
    { key: "FS_overturning", symbol: "FS_{ot}", label: "FoS against overturning", value: 3.0, unit: "", classification: "result" },
    { key: "FS_sliding", symbol: "FS_{sl}", label: "FoS against sliding", value: 2.31, unit: "", classification: "result" },
    { key: "e", symbol: "e", label: "Resultant eccentricity", value: 0.417, unit: "m", classification: "result" },
    { key: "q_toe", symbol: "q_{toe}", label: "Toe bearing pressure", value: 240.0, unit: "kPa", classification: "result" },
    { key: "q_heel", symbol: "q_{heel}", label: "Heel bearing pressure", value: 0.0, unit: "kPa", classification: "result" },
    { key: "sigma_base", symbol: "\\sigma_{h,base}", label: "Lateral pressure at base", value: 30.0, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "Rankine (1857) active earth pressure; rigid wall, plane failure surface",
    "homogeneous backfill; drained (effective-stress) analysis; linear pressure with depth",
    "thrust acts horizontally on a smooth vertical wall",
  ],
  limitations: [
    "bearing capacity of the foundation soil is NOT checked — supply foundation_phi, foundation_c, foundation_gamma and foundation_depth to check it (FS ≥ 3.0, Das Ch. 19); the foundation soil is not assumed to be the backfill",
    "the active/passive state must be fully mobilised (sufficient wall movement); the at-rest state applies to a non-yielding wall",
    "single homogeneous backfill; a layered profile or compaction-induced pressures are outside this model",
    "seismic (Mononobe–Okabe) increments and arching are not included",
    "the wall is modelled as a rectangular mass-gravity block; a stemmed cantilever's geometry and the soil wedge over its heel are simplified",
  ],
  steps: [
    {
      label: "Rankine active coefficient",
      expression: "K_a=\\tan^2\\!\\left(45-\\tfrac{\\varphi}{2}\\right)",
      substituted: "φ′ = 30° → K_a = 0.3333",
      value: 0.3333,
      unit: "",
      formulaId: "lep_rankine",
      citation: CITE,
    },
    {
      label: "Vertical effective stress and lateral pressure at the base",
      expression: "\\sigma'_v=q+\\gamma z\\;(-\\,\\gamma_w\\text{ below }d_w),\\quad \\sigma_h=K\\sigma'_v\\mp 2c\\sqrt{K}+u",
      substituted: "σ′_v(H) = 90.00 kPa → σ_h(base) = 30.00 kPa",
      value: 30.0,
      unit: "kPa",
      formulaId: "lep_pressure",
      citation: CITE,
    },
    {
      label: "Resultant earth thrust (exact integral of the pressure profile)",
      expression: "P=\\int_0^H \\sigma_h\\,dz,\\qquad P=\\tfrac12 K\\gamma H^2\\ \\text{(dry cohesionless)}",
      substituted: "P = 75.00 kN/m",
      value: 75.0,
      unit: "kN/m",
      formulaId: "lep_thrust",
      citation: CITE,
    },
    {
      label: "Line of action above the base and overturning moment",
      expression: "\\bar y=\\dfrac{\\int \\sigma_h (H-z)\\,dz}{P},\\qquad M=P_h\\,\\bar y",
      substituted: "ȳ = 1.667 m;  M_overturn = 75.00×1.667 = 125.00 kN·m/m",
      value: 1.667,
      unit: "m",
      formulaId: "lep_line_of_action",
      citation: CITE,
    },
    {
      label: "Gravity-wall weight",
      expression: "W=\\gamma_{wall}\\,B\\,H",
      substituted: "W = 24×2.5×5 = 300.00 kN/m at 1.25 m from the toe",
      value: 300.0,
      unit: "kN/m",
      formulaId: "lep_wall_weight",
      citation: CITE,
    },
    {
      label: "Factor of safety against overturning about the toe",
      expression: "FS_{ot}=\\dfrac{\\sum M_{resist}}{\\sum M_{overturn}}",
      substituted: "FS_ot = 375.00/125.00 = 3.00",
      value: 3.0,
      unit: "",
      formulaId: "lep_overturning",
      citation: CITE,
      note: "typically require FS_ot ≥ 2.0",
    },
    {
      label: "Factor of safety against sliding on the base",
      expression: "FS_{sl}=\\dfrac{N\\tan\\delta_b + c_bB + P_p}{P_h}",
      substituted: "FS_sl = (300.00·tan30°)/75.00 = 2.31",
      value: 2.31,
      unit: "",
      formulaId: "lep_sliding",
      citation: CITE,
      note: "typically require FS_sl ≥ 1.5",
    },
    {
      label: "Resultant eccentricity and base bearing pressures",
      expression: "e=\\tfrac{B}{2}-\\dfrac{\\sum M}{N},\\qquad q=\\dfrac{N}{B}\\Big(1\\pm\\dfrac{6e}{B}\\Big)",
      substituted: "e = 0.417 m (B/6 = 0.417); q_toe = 240.00 kPa, q_heel = 0.00 kPa",
      value: 0.417,
      unit: "m",
      formulaId: "lep_base_pressure",
      citation: CITE,
      note: "resultant within the middle third (no base uplift)",
    },
  ],
  plot: {
    kind: "earth_pressure",
    method: "rankine",
    condition: "active",
    mode: "wall_stability",
    H: 5.0,
    profile: EARTH_PRESSURE_PROFILE,
    resultant: { P: 75.0, Ph: 75.0, Pv: 0.0, yBar: 1.667, inclDeg: 0.0 },
    zCrack: null,
    components: { soil: 75.0, water: 0.0 },
    wall: {
      B: 2.5,
      H: 5.0,
      W: 300.0,
      fsOverturning: 3.0,
      fsSliding: 2.31,
      e: 0.417,
      qToe: 240.0,
      qHeel: 0.0,
    },
    pressureUnit: "kPa",
    depthUnit: "m",
    thrustUnit: "kN/m",
  },
  checks: [
    { name: "K_positive", passed: true, detail: "the earth-pressure coefficient must be positive" },
    { name: "P_nonneg", passed: true, detail: "resultant thrust P must be ≥ 0 (got 75)" },
    { name: "overturning_ok", passed: true, detail: "FS against overturning should be ≥ 2.0" },
    { name: "sliding_ok", passed: true, detail: "FS against sliding should be ≥ 1.5" },
    { name: "no_base_uplift", passed: true, detail: "the resultant should stay within the middle third to avoid base uplift" },
  ],
  provenance: {
    moduleKey: "geotech.lateral_earth_pressure",
    moduleVersion: "0.1.0",
    formulaId: "lep_rankine",
    formulaLatex: "P=\\tfrac12 K\\gamma H^2,\\qquad \\sigma_h(z)=K\\,\\sigma'_v(z)\\mp 2c\\sqrt{K}+u(z)",
    standard: CITE,
  },
};
