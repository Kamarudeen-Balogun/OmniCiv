import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module hyd.pipe_flow (v0.1.0). Every value below
 * reproduces what the live engine returns for the same pipe — the turbulent
 * Darcy–Weisbach golden case in services/compute/tests/test_pipe_flow.py
 * (FLAGSHIP). It is shown only when the compute engine is unreachable, so the
 * worked calculation always has something honest to display.
 *
 * The module is general from the start across three axes, all driven by the live
 * wizard:
 *   • method    — darcy (Darcy–Weisbach with a Colebrook–White or Swamee–Jain
 *                 friction factor, valid for any fluid and regime) · hazen_williams
 *                 (the empirical water-only power law, hf = 10.67·L·Q^1.852 /
 *                 (C^1.852·D^4.87))
 *   • solve_for — head_loss (the friction/total head for a known flow) · flow (the
 *                 discharge a known available head will drive) · diameter (the pipe
 *                 size that holds the loss to a budget)
 *   • friction  — colebrook (implicit, iterated) · swamee_jain (explicit ≈ within 2 %)
 * Minor (local) losses ΣK·V²/2g add on when fittings are given, and the Reynolds
 * number sorts the flow into laminar (≤2300) / transitional / turbulent (≥4000).
 *
 * Flagship example — a 1 km, 300 mm cast-iron main (ε = 0.045 mm) carrying
 * Q = 0.1 m³/s of water (ν = 1.004×10⁻⁶ m²/s):
 *   A  = (π/4)·0.3² = 0.070686 m²
 *   V  = Q/A = 0.1/0.070686 = 1.4147 m/s
 *   Re = V·D/ν = 1.4147·0.3/1.004e-6 = 422,724   (turbulent, ≥ 4000)
 *   ε/D = 0.045/300 = 1.5×10⁻⁴
 *   Colebrook 1/√f = −2·log₁₀(ε/3.7D + 2.51/Re√f) ⇒ f = 0.015218
 *   hf = f·(L/D)·V²/2g = 0.015218·(1000/0.3)·1.4147²/(2·9.81) = 5.175 m
 * The Moody chart (f–Re, log–log) carries the laminar line f = 64/Re, the
 * turbulent Colebrook curve for ε/D = 1.5×10⁻⁴, and the operating point (Re, f).
 */

const CITE =
  "Darcy–Weisbach / Colebrook–White; Hazen–Williams (Chadwick & Morfett, Hydraulics in Civil and Environmental Engineering)";

/**
 * Laminar line f = 64/Re over Re = 500 → 2300 — the exact Hagen–Poiseuille
 * friction factor, independent of roughness. A representative subset of the
 * engine's 16-point sweep.
 */
const LAMINAR: { Re: number; f: number }[] = [
  { Re: 500, f: 0.128 },
  { Re: 800, f: 0.08 },
  { Re: 1200, f: 0.05333 },
  { Re: 1800, f: 0.03556 },
  { Re: 2300, f: 0.02783 },
];

/**
 * Turbulent Colebrook–White curve for ε/D = 1.5×10⁻⁴ over Re = 4×10³ → 10⁸, the
 * friction factor falling and flattening toward its fully-rough floor. A
 * representative subset of the engine's 44-point sweep; the operating point
 * Re = 422,724, f = 0.015218 sits on it.
 */
const TURBULENT: { Re: number; f: number }[] = [
  { Re: 4000, f: 0.0401 },
  { Re: 10000, f: 0.0311 },
  { Re: 100000, f: 0.01877 },
  { Re: 422724, f: 0.015218 },
  { Re: 1000000, f: 0.0141 },
  { Re: 10000000, f: 0.01309 },
  { Re: 100000000, f: 0.01297 },
];

export const PIPE_FLOW_EXAMPLE: WorkedExample = {
  title: "Friction head loss in a pressurised pipe by Darcy–Weisbach (Colebrook–White)",
  summary:
    "Builds the friction head loss of a full-bore pressure pipe from first principles — continuity for the velocity, the Reynolds number for the regime, the Colebrook–White law for the Darcy friction factor, and Darcy–Weisbach for the head. Here a 1 km, 300 mm cast-iron main (ε = 0.045 mm) carries Q = 0.1 m³/s of water: the flow runs at V = 1.4147 m/s, Re = 422,724 (turbulent), the relative roughness ε/D = 1.5×10⁻⁴ gives f = 0.015218, and the pipe loses hf = 5.175 m of head over its length. The Moody chart carries the laminar line, the turbulent curve for this roughness, and the operating point.",
  status: "ok",
  inputs: [
    { label: "Method", value: "Darcy–Weisbach (Colebrook–White)" },
    { label: "Solve for", value: "Friction head loss" },
    { label: "Length L", value: "1000 m" },
    { label: "Diameter D", value: "0.3 m" },
    { label: "Discharge Q", value: "0.1 m³/s" },
    { label: "Roughness ε", value: "0.045 mm" },
    { label: "Kinematic viscosity ν", value: "1.004×10⁻⁶ m²/s" },
  ],
  parameters: [
    { symbol: "L", name: "Pipe length", value: "1000", unit: "m", role: "given" },
    { symbol: "D", name: "Pipe diameter", value: "0.3", unit: "m", role: "given" },
    { symbol: "Q", name: "Discharge", value: "0.1", unit: "m^3/s", role: "given" },
    { symbol: "\\varepsilon", name: "Absolute roughness", value: "0.045", unit: "mm", role: "given" },
    { symbol: "\\nu", name: "Kinematic viscosity", value: "1.004\\times10^{-6}", unit: "m^2/s", role: "given" },
    { symbol: "f", name: "Darcy friction factor", value: "0.01522", unit: "", role: "derived" },
    { symbol: "h_f", name: "Friction head loss", value: "5.175", unit: "m", role: "derived" },
  ],
  results: [
    { key: "hf", symbol: "h_f", label: "Friction head loss", value: 5.175, unit: "m", classification: "result" },
    { key: "V", symbol: "V", label: "Mean velocity", value: 1.4147, unit: "m/s", classification: "intermediate" },
    { key: "Re", symbol: "Re", label: "Reynolds number", value: 422724, unit: "", classification: "intermediate" },
    { key: "f", symbol: "f", label: "Darcy friction factor", value: 0.015218, unit: "", classification: "intermediate" },
  ],
  assumptions: [
    "steady, incompressible, full-bore flow in a pipe of constant diameter",
    "Colebrook–White friction factor (turbulent); the pipe runs full under pressure, not part-full",
    "friction (major) loss only in this case — no minor/local fitting losses were specified",
  ],
  steps: [
    {
      label: "Flow area",
      expression: "A = \\dfrac{\\pi}{4}D^2",
      substituted: "A = (π/4)·0.3² = 0.070686 m²",
      value: 0.070686,
      unit: "m^2",
      formulaId: "pipe_area",
      citation: CITE,
    },
    {
      label: "Mean velocity from continuity",
      expression: "V = \\dfrac{Q}{A}",
      substituted: "V = 0.1/0.070686 = 1.4147 m/s",
      value: 1.4147,
      unit: "m/s",
      formulaId: "pipe_velocity",
      citation: CITE,
    },
    {
      label: "Reynolds number → flow regime",
      expression: "Re = \\dfrac{V\\,D}{\\nu}",
      substituted: "Re = 1.4147·0.3/1.004e-6 = 422,724 (> 4000 ⇒ turbulent)",
      value: 422724,
      unit: "",
      formulaId: "pipe_reynolds",
      citation: CITE,
      note: "turbulent: Re ≥ 4000",
    },
    {
      label: "Relative roughness",
      expression: "\\dfrac{\\varepsilon}{D}",
      substituted: "ε/D = 0.045/300 = 1.5×10⁻⁴",
      value: 0.00015,
      unit: "",
      formulaId: "pipe_friction_colebrook",
      citation: CITE,
    },
    {
      label: "Colebrook iteration converged (friction factor)",
      expression: "\\dfrac{1}{\\sqrt{f}} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{2.51}{Re\\sqrt{f}}\\right)",
      substituted: "f = 0.015218 (fixed-point, seeded from Swamee–Jain)",
      value: 0.015218,
      unit: "",
      formulaId: "pipe_friction_colebrook",
      citation: CITE,
      note: "implicit — solved by iteration to a tolerance of 1e-10",
    },
    {
      label: "Darcy–Weisbach friction head loss",
      expression: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^2}{2g}",
      substituted: "h_f = 0.015218·(1000/0.3)·1.4147²/(2·9.81) = 5.175 m",
      value: 5.175,
      unit: "m",
      formulaId: "pipe_darcy_weisbach",
      citation: CITE,
    },
  ],
  plot: {
    kind: "pipe_flow",
    mode: "moody",
    method: "darcy",
    regime: "turbulent",
    lengthUnit: "m",
    laminar: LAMINAR,
    turbulent: TURBULENT,
    relRough: 0.00015,
    operating: { Re: 422724, f: 0.015218 },
  },
  checks: [
    { name: "regime_consistent", passed: true, detail: "Re = 422,724 ≥ 4000 → the turbulent friction law applies" },
    { name: "head_loss_positive", passed: true, detail: "friction head loss must be > 0" },
    { name: "gradient_reasonable", passed: true, detail: "hydraulic gradient hf/L = 5.175/1000 = 0.5 % — typical for a transmission main" },
  ],
  provenance: {
    moduleKey: "hyd.pipe_flow",
    moduleVersion: "0.1.0",
    formulaId: "pipe_darcy_weisbach",
    formulaLatex: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^2}{2g},\\quad \\dfrac{1}{\\sqrt{f}} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{2.51}{Re\\sqrt{f}}\\right)",
    standard: CITE,
  },
};
