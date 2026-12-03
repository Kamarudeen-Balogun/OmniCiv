import type { WorkedExample } from "./types";

/**
 * Verifiable example: torsion of a solid circular shaft (module
 * struct.torsion, Gere & Goodno — Mechanics of Materials). Every value
 * below is copied from the engine's golden test
 * (services/compute/tests/test_torsion.py) so the fallback shows exactly
 * what the live engine returns for the same shaft.
 *
 * Golden shaft (T = 1 kN·m, solid shaft d = 50 mm, G = 79 GPa, L = 1.5 m):
 *   J     = πd⁴/32 = π × 50⁴ / 32 = 613,592 mm⁴
 *   τ_max = Tr/J = 1 × 10⁶ × 25 / 613,592 = 40.7 MPa
 *   τ_mid = Tr/J = 1 × 10⁶ × 12.5 / 613,592 = 20.4 MPa (half the radius)
 *   φ     = TL/GJ = 1 × 10⁶ × 1,500 / (79,000 × 613,592)
 *         = 0.0309 rad = 1.77°
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const SOM_TORSION_ENGINE_EXAMPLE: WorkedExample = {
  title: "Torsion — shear stress and angle of twist",
  summary:
    "A solid circular shaft under a 1 kN·m torque: polar second moment, maximum shear stress at the surface, and the angle of twist over 1.5 m. Engine-computed (module struct.torsion).",
  status: "ok",
  inputs: [
    { label: "Torque T", value: "1 kN·m" },
    { label: "Shaft diameter d", value: "50 mm (solid circular)" },
    { label: "Shear modulus G", value: "79 GPa (steel)" },
    { label: "Shaft length L", value: "1.5 m" },
  ],
  parameters: [
    { symbol: "T", name: "Applied torque", value: "1", unit: "kN·m", role: "given" },
    { symbol: "d", name: "Shaft diameter", value: "50", unit: "mm", role: "given" },
    { symbol: "G", name: "Shear modulus", value: "79", unit: "GPa", role: "given" },
    { symbol: "L", name: "Shaft length", value: "1.5", unit: "m", role: "given" },
    { symbol: "J", name: "Polar second moment of area", value: "613592", unit: "mm⁴", role: "derived" },
    { symbol: "\\tau_{max}", name: "Maximum shear stress", value: "40.7", unit: "MPa", role: "derived" },
    { symbol: "\\phi", name: "Angle of twist", value: "1.77", unit: "°", role: "derived" },
  ],
  results: [
    { key: "J", symbol: "J", label: "Polar second moment of area", value: 613592, unit: "mm⁴", classification: "intermediate" },
    { key: "tau_max", symbol: "\\tau_{max}", label: "Maximum shear stress", value: 40.7, unit: "MPa", classification: "result" },
    { key: "twist_angle", symbol: "\\phi", label: "Angle of twist", value: 1.77, unit: "°", classification: "result" },
  ],
  assumptions: [
    "solid circular shaft; linear-elastic material; torque applied about the shaft axis",
    "shear stress is zero at the centre and maximum at the outer surface — the torsion analogue of the bending-stress profile",
  ],
  steps: [
    {
      label: "Polar second moment of area",
      expression: "J = \\frac{\\pi d^4}{32}",
      substituted: "π × 50⁴ ÷ 32 = 613592 mm⁴",
      value: 613592,
      unit: "mm⁴",
      formulaId: "polar-moment",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "For a solid circle J is twice the bending I about a diameter — the same geometry, summed over both axes.",
    },
    {
      label: "Maximum shear stress",
      expression: "\\tau_{max} = \\frac{Tr}{J}",
      substituted: "1000000 N·mm × 25 mm ÷ 613592 mm⁴ = 40.7 N/mm² = 40.7 MPa",
      value: 40.7,
      unit: "MPa",
      formulaId: "torsion-stress",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "r is the outer radius, 25 mm — the stress grows linearly from zero at the centre to this maximum at the surface.",
    },
    {
      label: "Shear stress halfway out",
      expression: "\\tau_{mid} = \\frac{Tr_{mid}}{J}",
      substituted: "1000000 N·mm × 12.5 mm ÷ 613592 mm⁴ = 20.4 N/mm² = 20.4 MPa",
      value: 20.4,
      unit: "MPa",
      formulaId: "torsion-stress-mid",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "At half the radius the stress is half the maximum — the linear profile, checked at a second point.",
    },
    {
      label: "Angle of twist",
      expression: "\\phi = \\frac{TL}{GJ}",
      substituted: "1000000 × 1500 ÷ (79000 × 613592) = 0.0309 rad = 1.77°",
      value: 1.77,
      unit: "deg",
      formulaId: "angle-of-twist",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Twist grows with length and torque, and falls as the shaft gets stiffer (G) or fatter (J).",
    },
  ],
  plot: {
    kind: "stress_profile",
    distribution: "radial",
    shape: "circular",
    b: null,
    d: 50.0,
    moment: null,
    sigmaMax: null,
    V: null,
    tauAvg: null,
    tauMax: 40.7,
    T: 1.0,
    L: 1.5,
    phiDeg: 1.77,
    profile: [
      {
        x: 0.0,
        value: 0.0
      },
      {
        x: 4.167,
        value: 6.791
      },
      {
        x: 8.333,
        value: 13.581
      },
      {
        x: 12.5,
        value: 20.372
      },
      {
        x: 16.667,
        value: 27.162
      },
      {
        x: 20.833,
        value: 33.953
      },
      {
        x: 25.0,
        value: 40.744
      }
    ],
    lengthUnit: "m",
    stressUnit: "MPa",
    momentUnit: "kN\u00b7m",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "elastic_range",
      passed: true,
      detail: "τ_max = 40.7 MPa — the elastic torsion formulas apply only while the stress stays below the shaft material's shear yield; verify τ_max against the material's shear yield strength.",
    },
  ],
  provenance: {
    moduleKey: "struct.torsion",
    moduleVersion: "0.1.0",
    formulaId: "torsion-stress",
    formulaLatex: "\\tau = \\frac{Tr}{J}",
    standard: "Gere & Goodno — Mechanics of Materials",
  },
};
