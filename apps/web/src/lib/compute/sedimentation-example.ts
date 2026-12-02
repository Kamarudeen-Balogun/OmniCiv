import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module env.sedimentation (v0.1.0). Every value below
 * reproduces what the live engine returns for the same particle + basin — the
 * flagship Stokes efficiency case in services/compute/tests/test_sedimentation.py
 * (FLAGSHIP). It is shown only when the compute engine is unreachable, so the
 * worked calculation always has something honest to display.
 *
 * The module is general from the start across two axes, both driven by the live
 * wizard:
 *   • solve_for — efficiency (removal of a given particle in a given basin) ·
 *                 velocity (terminal settling velocity of a particle) · area
 *                 (basin surface area to fully remove a design particle) ·
 *                 diameter (smallest fully-removed particle in a given basin)
 *   • drag_law  — auto (C_D = 24/Re_p + 3/√Re_p + 0.34, spanning Stokes →
 *                 transitional → Newton, iterated where implicit) · stokes
 *                 (the laminar closed form, valid for Re_p ≤ 1)
 * Water properties come from the temperature (density + Al-Shemmeri viscosity)
 * unless the fluid is overridden, and the particle Reynolds number Re_p sorts the
 * regime: Stokes (≤ 1) / transitional (1–1000) / Newton (≥ 1000).
 *
 * Flagship example — fine sand (ρp = 2650 kg/m³, d = 0.02 mm) in a horizontal-flow
 * basin passing Q = 8000 m³/d over A = 200 m² of surface, H = 3 m deep, water at
 * 20 °C (ρ = 998.23 kg/m³, μ = 1.00175×10⁻³ Pa·s, ν = 1.004×10⁻⁶ m²/s):
 *   vs   = g(ρp−ρ)d²/(18μ) = 9.81·1651.8·(2e-5)²/(18·1.00175e-3) = 3.595×10⁻⁴ m/s
 *        = 0.3595 mm/s = 31.06 m/d
 *   Re_p = vs·d/ν = 3.595e-4·2e-5/1.004e-6 = 7.16×10⁻³   (≤ 1 ⇒ Stokes, laminar)
 *   vo   = Q/A = 8000/200 = 40 m/d
 *   E    = min(vs/vo, 1) = 31.057/40 = 77.64 %   (partial removal, vs < vo)
 *   t_d  = A·H/Q = 200·3/8000 = 0.075 d = 1.8 h
 * The design chart plots settling velocity against particle diameter on log–log
 * axes — the Stokes d² slope bending through the transitional band toward the
 * Newton √d slope — with the operating particle, the overflow-rate cut-off vo, and
 * the critical (smallest fully-removed) diameter d* ≈ 0.0227 mm marked.
 */

const CITE =
  "Discrete (Type I) settling — Stokes / Newton drag (Davis & Cornwell, Introduction to Environmental Engineering)";

/**
 * Settling velocity vs particle diameter for fine sand (ρp = 2650 kg/m³) in water
 * at 20 °C — a representative subset of the engine's 48-point log sweep from
 * 0.002 mm to 5 mm. Below the Re_p = 1 diameter (≈ 0.104 mm) it follows the Stokes
 * d² law; beyond it the iterated general drag law bends the curve toward the
 * Newton √d slope. The operating particle (0.02 mm, 0.3595 mm/s) sits on it.
 */
const CURVE: { d: number; vs: number }[] = [
  { d: 0.002, vs: 0.003595 },
  { d: 0.005, vs: 0.022466 },
  { d: 0.01, vs: 0.089864 },
  { d: 0.02, vs: 0.3595 },
  { d: 0.05, vs: 2.2466 },
  { d: 0.1, vs: 8.9864 },
  { d: 0.2, vs: 26.41 },
  { d: 0.5, vs: 90.61 },
  { d: 1.0, vs: 175.3 },
  { d: 2.0, vs: 292.7 },
  { d: 5.0, vs: 514.6 },
];

export const SEDIMENTATION_EXAMPLE: WorkedExample = {
  title: "Removal efficiency of a discrete particle in a sedimentation basin (Stokes settling)",
  summary:
    "Builds the removal of a discrete (Type I) particle from first principles — the fluid properties from temperature, the terminal settling velocity by Stokes' law, the particle Reynolds number to confirm the laminar regime, the surface overflow rate of the basin, and the ideal-basin removal rule. Here fine sand (ρp = 2650 kg/m³, d = 0.02 mm) settles in water at 20 °C at vs = 0.3595 mm/s (Re_p = 7.16×10⁻³, Stokes); a basin passing Q = 8000 m³/d over A = 200 m² runs at an overflow rate vo = 40 m/d, so the particle (vs < vo) is only partially removed, E = 77.64 %, with a detention time of 1.8 h. The chart traces settling velocity against diameter across the three drag regimes and marks the critical fully-removed size d* ≈ 0.0227 mm.",
  status: "ok",
  inputs: [
    { label: "Solve for", value: "Removal efficiency" },
    { label: "Particle diameter d", value: "0.02 mm" },
    { label: "Particle density ρp", value: "2650 kg/m³" },
    { label: "Water temperature T", value: "20 °C" },
    { label: "Design flow Q", value: "8000 m³/d" },
    { label: "Surface area A", value: "200 m²" },
    { label: "Basin depth H", value: "3 m" },
  ],
  parameters: [
    { symbol: "d", name: "Particle diameter", value: "0.02", unit: "mm", role: "given" },
    { symbol: "ρ_p", name: "Particle density", value: "2650", unit: "kg/m³", role: "given" },
    { symbol: "T", name: "Temperature", value: "20", unit: "°C", role: "given" },
    { symbol: "ρ", name: "Fluid density", value: "998.23", unit: "kg/m³", role: "derived" },
    { symbol: "μ", name: "Dynamic viscosity", value: "0.001002", unit: "Pa·s", role: "derived" },
    { symbol: "ν", name: "Kinematic viscosity", value: "1.003e-6", unit: "m²/s", role: "derived" },
    { symbol: "v_s", name: "Settling velocity", value: "0.3595", unit: "mm/s", role: "derived" },
    { symbol: "Re_p", name: "Particle Reynolds number", value: "0.007173", unit: "", role: "derived" },
    { symbol: "C_D", name: "Drag coefficient", value: "3349", unit: "", role: "derived" },
    { symbol: "Q", name: "Design flow", value: "8000", unit: "m³/d", role: "given" },
    { symbol: "A", name: "Surface area", value: "200", unit: "m²", role: "given" },
    { symbol: "v_o", name: "Surface overflow rate", value: "40.0000", unit: "m/d", role: "derived" },
    { symbol: "H", name: "Basin depth", value: "3", unit: "m", role: "given" },
  ],
  results: [
    { key: "removal", symbol: "E", label: "Removal efficiency", value: 77.64, unit: "%", classification: "result" },
    { key: "vs", symbol: "v_s", label: "Settling velocity", value: 0.3595, unit: "mm/s", classification: "result" },
    { key: "vo", symbol: "v_o", label: "Surface overflow rate", value: 40.0, unit: "m/d", classification: "result" },
    { key: "Re_p", symbol: "Re_p", label: "Particle Reynolds number", value: 0.0072, unit: "", classification: "result" },
    { key: "t_detention", symbol: "t_d", label: "Detention time", value: 1.8, unit: "h", classification: "result" },
  ],
  assumptions: [
    "discrete (Type I) settling: particles settle independently at a constant terminal velocity, without flocculating or hindering one another",
    "spherical particle of uniform density in a quiescent (still) fluid; terminal velocity reached (drag balances submerged weight)",
    "ideal horizontal-flow basin: uniform flow, no short-circuiting, no resuspension; a particle is removed once it reaches the floor",
    "drag coefficient from C_D = 24/Re_p + 3/√Re_p + 0.34, spanning the Stokes, transitional and Newton regimes",
  ],
  steps: [
    {
      label: "Fluid properties",
      expression: "\\rho,\\ \\mu \\ \\text{at } T;\\quad \\nu = \\mu/\\rho",
      substituted: "T = 20 °C ⇒ ρ = 998.23 kg/m³, μ = 1.00175×10⁻³ Pa·s; ν = 1.004×10⁻⁶ m²/s",
      value: 998.234,
      unit: "kg/m³",
      formulaId: "sed_fluid_props",
      citation: CITE,
    },
    {
      label: "Settling velocity — Stokes' law (trial)",
      expression: "v_s = \\dfrac{g\\,(\\rho_p - \\rho)\\,d^{2}}{18\\,\\mu}",
      substituted: "v_s = 9.81·(2650−998.2)·(0.02e-3)²/(18·1.00175e-3) = 3.595×10⁻⁴ m/s",
      value: 0.00035973,
      unit: "m/s",
      formulaId: "sed_stokes",
      citation: CITE,
    },
    {
      label: "Particle Reynolds number (check the regime)",
      expression: "Re_p = \\dfrac{v_s\\,d}{\\nu},\\quad \\nu = \\mu/\\rho",
      substituted: "ν = 1.00175e-3/998.2 = 1.004×10⁻⁶ m²/s;  Re_p = 3.595e-4·0.02e-3/1.004e-6 = 7.16×10⁻³",
      value: 0.00717,
      unit: "",
      formulaId: "sed_reynolds",
      citation: CITE,
    },
    {
      label: "Regime: Stokes (laminar) — accept the closed form",
      expression: "Re_p \\le 1 \\Rightarrow C_D = 24/Re_p,\\; v_s = \\dfrac{g(\\rho_p-\\rho)d^2}{18\\mu}",
      substituted: "Re_p = 7.16×10⁻³ ≤ 1 ⇒ Stokes valid; v_s = 3.595×10⁻⁴ m/s = 0.3595 mm/s",
      value: 0.00035973,
      unit: "m/s",
      formulaId: "sed_stokes",
      citation: CITE,
    },
    {
      label: "Surface overflow rate (surface loading)",
      expression: "v_o = \\dfrac{Q}{A}",
      substituted: "v_o = 8000/200 = 40.0000 m/d = 4.630×10⁻⁴ m/s",
      value: 40.0,
      unit: "m/d",
      formulaId: "sed_overflow_rate",
      citation: CITE,
    },
    {
      label: "Removal efficiency (ideal horizontal-flow basin)",
      expression: "E = \\min\\!\\left(\\dfrac{v_s}{v_o},\\,1\\right)\\times 100\\%",
      substituted: "v_s/v_o = 31.057/40.00 = 0.7764 < 1 ⇒ E = 77.64%",
      value: 77.64,
      unit: "%",
      formulaId: "sed_removal_efficiency",
      citation: CITE,
      note: "particles with vs ≥ vo are fully removed; slower ones are removed in the fraction vs/vo",
    },
    {
      label: "Detention (retention) time",
      expression: "t_d = \\dfrac{V}{Q} = \\dfrac{A\\,H}{Q}",
      substituted: "t_d = 200·3/8000 = 0.0750 d = 1.80 h",
      value: 1.8,
      unit: "h",
      formulaId: "sed_detention_time",
      citation: CITE,
    },
  ],
  plot: {
    kind: "sedimentation",
    mode: "basin",
    solveFor: "efficiency",
    curve: CURVE,
    operating: { d: 0.02, vs: 0.3595, regime: "stokes" },
    reStokesD: 0.1037,
    reNewtonD: 2.76,
    vo: 40.0,
    voMmS: 0.462963,
    dCrit: 0.022695,
    lengthUnit: "mm",
    velocityUnit: "mm/s",
  },
  checks: [
    { name: "particle_denser_than_fluid", passed: true, detail: "ρp must exceed ρ for the particle to settle" },
    { name: "removal_fraction", passed: true, detail: "removal efficiency must lie in 0–100 %: 77.64 %" },
  ],
  provenance: {
    moduleKey: "env.sedimentation",
    moduleVersion: "0.1.0",
    formulaId: "sed_settling_velocity",
    formulaLatex:
      "v_s = \\sqrt{\\dfrac{4\\,g\\,(\\rho_p - \\rho)\\,d}{3\\,C_D\\,\\rho}},\\quad E = \\min\\!\\left(\\dfrac{v_s}{v_o},\\,1\\right)\\times 100\\%",
    standard: CITE,
  },
};
