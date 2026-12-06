import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module geotech.slope_stability (v0.1.0). Every value
 * below reproduces what the live engine returns for the same slope — the
 * infinite-slope + pore-pressure golden case in
 * services/compute/tests/test_slope_stability.py (INF_RU). It is shown only when
 * the compute engine is unreachable, so the worked calculation always has
 * something honest to display.
 *
 * The module is general from the start across three axes, all driven by the live
 * wizard:
 *   • method    — infinite (slip plane parallel to the surface) · planar/Culmann
 *                 (single wedge through the toe) · slices (circular, Fellenius &
 *                 Bishop simplified)
 *   • solve_for — fos (factor of safety as configured) · critical_height (the
 *                 limiting H or slip depth z at which FS falls to a target)
 *   • water     — dry · pore-pressure ratio r_u · steady seepage parallel to the
 *                 slope, plus cohesion c′ and a surcharge on the crest
 *
 * Flagship example — infinite cohesionless slope with a pore-pressure ratio,
 * β = 18°, γ = 20 kN/m³, φ′ = 28°, c′ = 0, slip depth z = 4 m, r_u = 0.3:
 *   σ_n = γz·cos²β = 80·cos²18° = 72.36 kPa ;  u = r_u·γz = 0.3·80 = 24.0 kPa
 *   τ   = γz·sinβcosβ = 80·sin18°cos18° = 23.51 kPa
 *   τ_f = c′ + (σ_n − u)·tanφ′ = (72.36 − 24)·tan28° = 25.71 kPa
 *   FS  = τ_f / τ = 25.71 / 23.51 = 1.094   (a marginally stable wet sand slope)
 * The same closed form, swept over the slope angle, gives the FS-vs-angle curve:
 * FS falls past 1.0 and reaches 0 near 57° — the limiting angle a wet cohesionless
 * soil can stand at this pore pressure. FS = 1.094 passes the stability check
 * (FS ≥ 1); a slope below 1.0 fails it and reports status anomaly. It is below
 * the 1.5 design target for a permanent slope (BS 6031:2009), so the advisory
 * design-target check states the shortfall — the result still reads ok, because
 * the slope stands.
 */

const CITE = "Das — Principles of Geotechnical Engineering, Ch. 15";

/**
 * Factor of safety versus slope angle for this slope — the engine samples every
 * 2° from 2° to 88° (dropping FS ≥ 20); a representative subset is bundled here.
 * Each point is the same closed form FS(β) = [(γz·cos²β − u)·tanφ′]/(γz·sinβcosβ)
 * with u = r_u·γz held constant, so FS declines smoothly to 0 near β ≈ 57° where
 * the effective normal stress σ_n − u vanishes.
 */
const FS_VS_ANGLE: { angleDeg: number; FS: number }[] = [
  { angleDeg: 2, FS: 10.653 },
  { angleDeg: 4, FS: 5.312 },
  { angleDeg: 6, FS: 3.524 },
  { angleDeg: 8, FS: 2.626 },
  { angleDeg: 10, FS: 2.083 },
  { angleDeg: 14, FS: 1.453 },
  { angleDeg: 18, FS: 1.094 },
  { angleDeg: 22, FS: 0.857 },
  { angleDeg: 26, FS: 0.685 },
  { angleDeg: 30, FS: 0.553 },
  { angleDeg: 36, FS: 0.396 },
  { angleDeg: 42, FS: 0.27 },
  { angleDeg: 48, FS: 0.158 },
  { angleDeg: 54, FS: 0.051 },
  { angleDeg: 60, FS: 0.0 },
];

export const SLOPE_STABILITY_EXAMPLE: WorkedExample = {
  title: "Infinite-slope factor of safety with pore pressure (cohesionless, rᵤ)",
  summary:
    "Forms the factor of safety of a soil slope from first principles — the drained shear strength τ_f = c′ + σ′·tanφ′ on the assumed slip surface over the shear it must carry, FS = Σresisting / Σdriving. Here a long cohesionless slope at 18° with a pore-pressure ratio r_u = 0.3 develops σ_n = 72.36 kPa and, once the pore pressure u = 24 kPa is removed, an available strength τ_f = 25.71 kPa against a mobilised shear τ = 23.51 kPa — a factor of safety of 1.094, marginally stable. Swept over the slope angle the same formula shows FS falling to 1.0 and then to 0 near 57°, the limiting angle a wet sand can stand.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Infinite slope" },
    { label: "Solve for", value: "Factor of safety" },
    { label: "Slope angle β", value: "18°" },
    { label: "Unit weight γ", value: "20 kN/m³" },
    { label: "Friction angle φ′", value: "28°" },
    { label: "Cohesion c′", value: "0 kPa (cohesionless)" },
    { label: "Slip depth z", value: "4 m" },
    { label: "Pore-pressure ratio rᵤ", value: "0.3" },
    { label: "Slope class", value: "Permanent slope" },
    { label: "Design target FS", value: "1.5 (BS 6031:2009)" },
  ],
  parameters: [
    { symbol: "method", name: "Method", value: "Infinite slope", unit: "", role: "given" },
    { symbol: "\\beta", name: "Slope angle", value: "18", unit: "°", role: "given" },
    { symbol: "\\gamma", name: "Unit weight", value: "20", unit: "kN/m³", role: "given" },
    { symbol: "\\varphi'", name: "Friction angle", value: "28", unit: "°", role: "given" },
    { symbol: "z", name: "Slip depth", value: "4", unit: "m", role: "given" },
    { symbol: "r_u", name: "Pore-pressure ratio", value: "0.3", unit: "", role: "given" },
    { symbol: "FS", name: "Factor of safety", value: "1.094", unit: "", role: "derived" },
  ],
  results: [
    { key: "FS", symbol: "FS", label: "Factor of safety", value: 1.094, unit: "", classification: "result" },
    { key: "sigma_n", symbol: "\\sigma_n", label: "Normal stress on the slip plane", value: 72.36, unit: "kPa", classification: "intermediate" },
    { key: "u", symbol: "u", label: "Pore pressure on the slip plane", value: 24.0, unit: "kPa", classification: "intermediate" },
    { key: "tau", symbol: "\\tau", label: "Shear stress on the slip plane", value: 23.51, unit: "kPa", classification: "intermediate" },
    { key: "tau_f", symbol: "\\tau_f", label: "Available shear strength", value: 25.71, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "Infinite slope: limit-equilibrium analysis with drained strength τ_f = c′ + σ′·tanφ′",
    "homogeneous, isotropic soil; rigid slip surface; two-dimensional (per metre run)",
    "slip plane parallel to the surface; semi-infinite slope",
  ],
  steps: [
    {
      label: "Drained shear strength (Mohr–Coulomb)",
      expression: "\\tau_f=c'+\\sigma'\\tan\\varphi',\\qquad FS=\\dfrac{\\sum \\text{resisting}}{\\sum \\text{driving}}",
      substituted: "c′ = 0 kPa, φ′ = 28°, r_u = 0.3",
      value: null,
      unit: "",
      formulaId: "ss_strength",
      citation: CITE,
    },
    {
      label: "Pore pressure on the slip plane",
      expression: "u=r_u\\,\\gamma z",
      substituted: "u = 0.3·20·4 = 24.00 kPa",
      value: 24.0,
      unit: "kPa",
      formulaId: "ss_porepressure",
      citation: CITE,
    },
    {
      label: "Infinite-slope factor of safety",
      expression: "FS=\\dfrac{c'+(\\gamma z\\cos^2\\beta-u)\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta}",
      substituted: "σ_n = 72.36 kPa, τ = 23.51 kPa, τ_f = 25.71 kPa → FS = 1.094",
      value: 1.094,
      unit: "",
      formulaId: "ss_infinite",
      citation: CITE,
      note: "effective normal stress σ_n − u drives the frictional strength; raising r_u lowers FS",
    },
    {
      label: "Stability check — factor of safety against 1.0",
      expression: "FS \\ge 1.0",
      substituted: "FS = 1.094 vs 1.0 — stable with margin 0.094",
      value: 1.094,
      unit: "",
      formulaId: "ss_stability",
      citation: CITE,
      note: "FS stands above 1.0 with margin 0.094, so the slope holds as configured. This is the limiting-equilibrium line, not a design target: design practice aims at 1.3–1.5 (BS 6031:2009), so a small margin is not a design pass.",
    },
    {
      label: "Design-target check — factor of safety against 1.5 (permanent slope, BS 6031:2009)",
      expression: "FS \\ge 1.5",
      substituted: "FS = 1.094 vs 1.5 — stable (FS ≥ 1) but below the design target (permanent slope, BS 6031:2009)",
      value: 1.094,
      unit: "",
      formulaId: "ss_design_target",
      citation: CITE,
      advisory: true,
      note: "the slope stands — it passes the FS ≥ 1 stability check — but FS = 1.094 does not carry the design margin of 1.5 for a permanent slope, BS 6031:2009. Raise FS above 1.5 by flattening the slope (smaller β), lowering the height, draining the pore pressure (smaller r_u), or adding strength (cohesion, friction). Eurocode 7 takes a different route: partial factors on actions, soil parameters and resistances, with no single global FS.",
    },
  ],
  plot: {
    kind: "slope_stability",
    method: "infinite",
    mode: "fos",
    slopeAngleDeg: 18,
    fsVsAngle: FS_VS_ANGLE,
    z: 4,
    operating: { angleDeg: 18, FS: 1.094 },
    lengthUnit: "m",
  },
  checks: [
    { name: "fs_positive", passed: true, detail: "the factor of safety must be positive" },
    { name: "fs_stable", passed: true, detail: "the factor of safety FS = 1.094 must be at least 1.0 — at FS = 1 the slope is at limiting equilibrium" },
    // Advisory: below the 1.5 design target but above FS = 1, so the slope
    // stands and the result reads ok — the check states the shortfall only.
    { name: "fs_design_target", passed: false, level: "advisory", detail: "the factor of safety FS = 1.094 is below the design target 1.5 (permanent slope, BS 6031:2009) — the slope is stable (FS ≥ 1) but does not meet the design margin" },
  ],
  provenance: {
    moduleKey: "geotech.slope_stability",
    moduleVersion: "0.1.0",
    formulaId: "ss_infinite",
    formulaLatex: "FS=\\dfrac{c'+(\\gamma z\\cos^2\\beta-u)\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta}",
    standard: CITE,
  },
};
