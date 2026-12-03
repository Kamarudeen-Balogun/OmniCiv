import type { WorkedExample } from "./types";

/**
 * Verifiable example: the beam equation — integrating to the deflection
 * (module math.beam_ode, Kreyszig — Advanced Engineering Mathematics).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_beam_ode.py) so the fallback shows exactly
 * what the live engine returns for the same beam.
 *
 * Golden beam (L = 6 m, w = 10 kN/m, EI = 20,000 kN·m² assumed):
 *   M(x) = 30x − 5x²
 *   EI·y′ = 15x² − (5/3)x³ + C₁
 *   EI·y = 5x³ − (5/12)x⁴ + C₁x + C₂
 *   y(0) = 0 → C₂ = 0; y(6) = 0 → 1080 − 540 + 6C₁ = 0 → C₁ = −90 kN·m²
 *   EI·y(3) = 135 − 33.75 − 270 = −168.75 → δ_mid = 8.44 mm downward
 *   slope at A: y′(0) = C₁/EI = −0.0045 rad
 *   check: 5wL⁴/384EI = 5 × 10 × 6⁴ ÷ (384 × 20,000) = 0.00844 m — agrees.
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly. The first three steps
 * are equations, not numbers, so they carry no value — like the hand
 * example; the constants and the deflection carry the numbers.
 */
export const MATHS_BEAM_ODE_ENGINE_EXAMPLE: WorkedExample = {
  title: "The beam equation — integrating to the deflection",
  summary:
    "The same 6 m beam, solved as a differential equation: EI·y″ = M(x), integrated twice, constants fixed by the supports, giving the midspan deflection 8.44 mm for an assumed EI of 20,000 kN·m². Engine-computed (module math.beam_ode).",
  status: "ok",
  inputs: [
    { label: "Span L", value: "6 m" },
    { label: "Uniform load w", value: "10 kN/m (full span)" },
    { label: "Flexural rigidity EI", value: "20,000 kN·m² (assumed for this worked example)" },
    { label: "Supports", value: "Pin (A) + roller (B) — deflection zero at both ends" },
  ],
  parameters: [
    { symbol: "L", name: "Span between supports", value: "6", unit: "m", role: "given" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "EI", name: "Flexural rigidity (assumed)", value: "20000", unit: "kN·m²", role: "given" },
    { symbol: "C_1", name: "First integration constant", value: "-90", unit: "kN·m²", role: "derived" },
    { symbol: "\\delta_{mid}", name: "Midspan deflection (downward)", value: "8.44", unit: "mm", role: "derived" },
    { symbol: "y'(0)", name: "Slope at the left support", value: "-0.0045", unit: "rad", role: "derived" },
  ],
  results: [
    { key: "C1", symbol: "C_1", label: "First integration constant", value: -90, unit: "kN·m²", classification: "intermediate" },
    { key: "delta_mid", symbol: "\\delta_{mid}", label: "Midspan deflection", value: 8.44, unit: "mm", classification: "result" },
    { key: "slope_A", symbol: "y'(0)", label: "Slope at the left support", value: -0.0045, unit: "rad", classification: "result" },
  ],
  assumptions: [
    "small deflections; prismatic, linear-elastic beam; EI constant along the span",
    "sign convention: y measured upward, sagging moment positive — so the sagging deflection comes out negative (downward 8.44 mm); results report the downward magnitude",
    "EI = 20000 kN·m² is assumed for this worked example, not measured",
    "the deflection agrees with the general beam module (struct.beam_simply_supported), which double-integrates M/EI numerically and returns the same δ_max to rounding",
  ],
  steps: [
    {
      label: "The beam equation",
      expression: "EI\\,y'' = M(x) = R_A x - \\frac{w}{2}x^2",
      substituted: "M(x) = 30x − 5x² kN·m from the calculus lesson",
      formulaId: "beam-ode-setup",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Second-order: two integrations, two constants, two boundary conditions.",
    },
    {
      label: "First integration — the slope",
      expression: "EI\\,y' = \\frac{R_A}{2}x^2 - \\frac{w}{6}x^3 + C_1",
      substituted: "∫(30x − 5x²)dx = 15x² − (5/3)x³ + C₁",
      formulaId: "beam-ode-slope",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "One constant of integration appears; the supports will fix it.",
    },
    {
      label: "Second integration — the deflection",
      expression: "EI\\,y = \\frac{R_A}{6}x^3 - \\frac{w}{24}x^4 + C_1 x + C_2",
      substituted: "∫(15x² − (5/3)x³ + C₁)dx = 5x³ − (5/12)x⁴ + C₁x + C₂",
      formulaId: "beam-ode-deflection",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Two constants now — one per integration.",
    },
    {
      label: "Constants from the boundary conditions",
      expression: "y(0) = 0,\\quad y(6) = 0",
      substituted: "y(0) = 0 gives C₂ = 0; y(6) = 0 gives 1080 − 540 + 6C₁ = 0, so C₁ = −90 kN·m²",
      value: -90,
      unit: "kN·m²",
      formulaId: "beam-ode-constants",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "The supports do not settle — that is what fixes both constants.",
    },
    {
      label: "Midspan deflection",
      expression: "\\delta_{mid} = \\frac{|EI\\,y|_{mid}}{EI}",
      substituted: "168.75 ÷ 20000 = 0.00844 m = 8.44 mm downward",
      value: 8.44,
      unit: "mm",
      formulaId: "beam-ode-value",
      citation: "Kreyszig — Advanced Engineering Mathematics",
      note: "Check: 5wL⁴/384EI = 5 × 10 × 6⁴ ÷ (384 × 20000) = 8.44 mm — the same answer by the standard formula.",
    },
  ],
  plot: {
    "kind": "beam_diagram",
    "length": 6,
    "lengthUnit": "m",
    "forceUnit": "kN",
    "momentUnit": "kN·m",
    "supports": [
      {
        "position": 0,
        "kind": "pin"
      },
      {
        "position": 6,
        "kind": "roller"
      }
    ],
    "pointLoads": [],
    "distributedLoads": [
      {
        "start": 0,
        "end": 6,
        "wStart": 10,
        "wEnd": 10
      }
    ],
    "udl": null,
    "appliedMoments": [],
    "reactions": [
      {
        "position": 0,
        "value": 30,
        "label": "R_A"
      },
      {
        "position": 6,
        "value": 30,
        "label": "R_B"
      }
    ],
    "shear": [
      {
        "x": 0,
        "v": 30
      },
      {
        "x": 0.25,
        "v": 27.5
      },
      {
        "x": 0.5,
        "v": 25
      },
      {
        "x": 0.75,
        "v": 22.5
      },
      {
        "x": 1,
        "v": 20
      },
      {
        "x": 1.25,
        "v": 17.5
      },
      {
        "x": 1.5,
        "v": 15
      },
      {
        "x": 1.75,
        "v": 12.5
      },
      {
        "x": 2,
        "v": 10
      },
      {
        "x": 2.25,
        "v": 7.5
      },
      {
        "x": 2.5,
        "v": 5
      },
      {
        "x": 2.75,
        "v": 2.5
      },
      {
        "x": 3,
        "v": 0
      },
      {
        "x": 3.25,
        "v": -2.5
      },
      {
        "x": 3.5,
        "v": -5
      },
      {
        "x": 3.75,
        "v": -7.5
      },
      {
        "x": 4,
        "v": -10
      },
      {
        "x": 4.25,
        "v": -12.5
      },
      {
        "x": 4.5,
        "v": -15
      },
      {
        "x": 4.75,
        "v": -17.5
      },
      {
        "x": 5,
        "v": -20
      },
      {
        "x": 5.25,
        "v": -22.5
      },
      {
        "x": 5.5,
        "v": -25
      },
      {
        "x": 5.75,
        "v": -27.5
      },
      {
        "x": 6,
        "v": -30
      }
    ],
    "moment": [
      {
        "x": 0,
        "m": 0
      },
      {
        "x": 0.25,
        "m": 7.188
      },
      {
        "x": 0.5,
        "m": 13.75
      },
      {
        "x": 0.75,
        "m": 19.688
      },
      {
        "x": 1,
        "m": 25
      },
      {
        "x": 1.25,
        "m": 29.688
      },
      {
        "x": 1.5,
        "m": 33.75
      },
      {
        "x": 1.75,
        "m": 37.188
      },
      {
        "x": 2,
        "m": 40
      },
      {
        "x": 2.25,
        "m": 42.188
      },
      {
        "x": 2.5,
        "m": 43.75
      },
      {
        "x": 2.75,
        "m": 44.688
      },
      {
        "x": 3,
        "m": 45
      },
      {
        "x": 3.25,
        "m": 44.688
      },
      {
        "x": 3.5,
        "m": 43.75
      },
      {
        "x": 3.75,
        "m": 42.188
      },
      {
        "x": 4,
        "m": 40
      },
      {
        "x": 4.25,
        "m": 37.188
      },
      {
        "x": 4.5,
        "m": 33.75
      },
      {
        "x": 4.75,
        "m": 29.688
      },
      {
        "x": 5,
        "m": 25
      },
      {
        "x": 5.25,
        "m": 19.688
      },
      {
        "x": 5.5,
        "m": 13.75
      },
      {
        "x": 5.75,
        "m": 7.188
      },
      {
        "x": 6,
        "m": 0
      }
    ],
    "maxMoment": {
      "x": 3,
      "m": 45
    },
    "maxHogging": null,
    "contraflexure": [],
    "deflection": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.25,
        "y": 1.121
      },
      {
        "x": 0.5,
        "y": 2.22
      },
      {
        "x": 0.75,
        "y": 3.276
      },
      {
        "x": 1,
        "y": 4.271
      },
      {
        "x": 1.25,
        "y": 5.188
      },
      {
        "x": 1.5,
        "y": 6.012
      },
      {
        "x": 1.75,
        "y": 6.731
      },
      {
        "x": 2,
        "y": 7.333
      },
      {
        "x": 2.25,
        "y": 7.811
      },
      {
        "x": 2.5,
        "y": 8.158
      },
      {
        "x": 2.75,
        "y": 8.367
      },
      {
        "x": 3,
        "y": 8.438
      },
      {
        "x": 3.25,
        "y": 8.367
      },
      {
        "x": 3.5,
        "y": 8.158
      },
      {
        "x": 3.75,
        "y": 7.811
      },
      {
        "x": 4,
        "y": 7.333
      },
      {
        "x": 4.25,
        "y": 6.731
      },
      {
        "x": 4.5,
        "y": 6.012
      },
      {
        "x": 4.75,
        "y": 5.188
      },
      {
        "x": 5,
        "y": 4.271
      },
      {
        "x": 5.25,
        "y": 3.276
      },
      {
        "x": 5.5,
        "y": 2.22
      },
      {
        "x": 5.75,
        "y": 1.121
      },
      {
        "x": 6,
        "y": 0
      }
    ],
    "maxDeflection": {
      "x": 3,
      "y": 8.44
    },
    "deflectionUnit": "mm"
  },
  checks: [
    {
      name: "matches_standard_formula",
      passed: true,
      detail: "5wL⁴/384EI gives 8.44 mm — the integration and the closed form agree.",
    },
    {
      name: "deflection_zero_at_supports",
      passed: true,
      detail: "y(0) = y(6) = 0 by construction — the boundary conditions hold.",
    },
  ],
  provenance: {
    moduleKey: "math.beam_ode",
    moduleVersion: "0.1.0",
    formulaId: "beam-ode-setup",
    formulaLatex: "EI\\,y'' = M(x)",
    standard: "Kreyszig — Advanced Engineering Mathematics",
  },
};
