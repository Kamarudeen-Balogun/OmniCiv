import type { WorkedExample } from "./types";

/**
 * Verifiable example: beam calculus — from load to moment to area (module
 * math.beam_calculus, Stewart — Calculus). Every value below is copied
 * from the engine's golden test (services/compute/tests/test_beam_calculus.py)
 * so the fallback shows exactly what the live engine returns for the same beam.
 *
 * Golden beam (L = 6 m, w = 10 kN/m, n = 6 intervals of h = 1 m):
 *   R_A = R_B = wL/2 = 30 kN
 *   M(x) = 30x − 5x², V(x) = 30 − 10x
 *   M_max = wL²/8 = 45 kN·m at x = 3 m (where V = 0)
 *   ∫V dx = 0 kN·m (the beam closes)
 *   ∫M dx = wL³/12 = 180 kN·m² (exact)
 *   trapezoidal: 1 × (0 + 25 + 40 + 45 + 40 + 25 + 0) = 175 kN·m²
 *   Simpson:     1/3 × (0 + 100 + 80 + 180 + 80 + 100 + 0) = 180 kN·m²
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const MATHS_BEAM_CALCULUS_ENGINE_EXAMPLE: WorkedExample = {
  title: "Beam calculus — from load to moment to area",
  summary:
    "A 6 m simply-supported beam under a full-span UDL of 10 kN/m, worked by differentiation and integration: shear from moment, the maximum moment, and the areas under both diagrams. Engine-computed (module math.beam_calculus).",
  status: "ok",
  inputs: [
    { label: "Span L", value: "6 m" },
    { label: "Uniform load w", value: "10 kN/m (full span)" },
    { label: "Intervals n", value: "6 (h = 1 m)" },
  ],
  parameters: [
    { symbol: "L", name: "Span between supports", value: "6", unit: "m", role: "given" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "n", name: "Equal intervals for the numerical rules", value: "6", unit: "", role: "given" },
    { symbol: "R_A", name: "Left support reaction", value: "30", unit: "kN", role: "derived" },
    { symbol: "R_B", name: "Right support reaction", value: "30", unit: "kN", role: "derived" },
    { symbol: "M_{max}", name: "Maximum sagging moment", value: "45", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "R_A", symbol: "R_A", label: "Left reaction", value: 30, unit: "kN", classification: "result" },
    { key: "R_B", symbol: "R_B", label: "Right reaction", value: 30, unit: "kN", classification: "result" },
    { key: "M_max", symbol: "M_{max}", label: "Max bending moment", value: 45, unit: "kN·m", classification: "result" },
    { key: "area_V", symbol: "\\int V\\,dx", label: "Net area under the shear diagram", value: 0, unit: "kN·m", classification: "result" },
    { key: "area_M", symbol: "\\int M\\,dx", label: "Area under the moment diagram (exact)", value: 180, unit: "kN·m²", classification: "result" },
    { key: "area_trap", symbol: "A_{trap}", label: "Trapezoidal estimate of the moment area", value: 175, unit: "kN·m²", classification: "intermediate" },
    { key: "area_simpson", symbol: "A_{Simp}", label: "Simpson estimate of the moment area", value: 180, unit: "kN·m²", classification: "intermediate" },
  ],
  assumptions: [
    "simply supported (pin + roller), statically determinate; full-span uniform load; self-weight excluded",
    "sign convention: sagging moment positive, shear positive upward on the left",
    "numerical estimates use n = 6 intervals of width h = 1 m; Simpson's rule is exact for the quadratic moment diagram, so it matches the exact integral",
  ],
  steps: [
    {
      label: "Support reaction",
      expression: "R_A = \\frac{wL}{2}",
      substituted: "10 kN/m × 6 m ÷ 2 = 30 kN",
      value: 30,
      unit: "kN",
      formulaId: "beam-reactions",
      citation: "Stewart — Calculus",
      note: "Symmetry: the two reactions split the total load evenly.",
    },
    {
      label: "Shear at midspan",
      expression: "V(x) = R_A - wx",
      substituted: "V(3) = 30 − 10 × 3 = 0 kN",
      value: 0,
      unit: "kN",
      formulaId: "shear-function",
      citation: "Stewart — Calculus",
      note: "Shear is zero where the moment is largest — the derivative test in action.",
    },
    {
      label: "Where the moment is largest",
      expression: "x = \\frac{L}{2}",
      substituted: "6 ÷ 2 = 3 m",
      value: 3,
      unit: "m",
      formulaId: "max-moment-location",
      citation: "Stewart — Calculus",
      note: "dM/dx = V = 0 at x = 3 m, so the maximum sits at midspan.",
    },
    {
      label: "Maximum moment",
      expression: "M_{max} = \\frac{wL^2}{8}",
      substituted: "10 × 6² ÷ 8 = 45 kN·m",
      value: 45,
      unit: "kN·m",
      formulaId: "max-moment",
      citation: "Stewart — Calculus",
      note: "Check by substitution: M(3) = 30 × 3 − 5 × 3² = 45 kN·m.",
    },
    {
      label: "Net area under the shear diagram",
      expression: "\\int_0^L V\\,dx = \\left[R_A x - \\frac{w}{2}x^2\\right]_0^L",
      substituted: "[30x − 5x²]₀^6 = (180 − 180) − 0 = 0 kN·m",
      value: 0,
      unit: "kN·m",
      formulaId: "shear-area",
      citation: "Stewart — Calculus",
      note: "The positive and negative shear areas cancel exactly — the beam closes.",
    },
    {
      label: "Area under the moment diagram (trapezoidal, h = 1 m)",
      expression: "A \\approx h\\left(\\tfrac12 M_0 + M_1 + \\cdots + M_{n-1} + \\tfrac12 M_n\\right)",
      substituted: "1 × (0 + 25 + 40 + 45 + 40 + 25 + 0) = 175 kN·m²",
      value: 175,
      unit: "kN·m²",
      formulaId: "trapezoidal",
      citation: "Stewart — Calculus",
      note: "2.8% below the exact 180 — straight chords sit under a sagging (concave-down) parabola.",
    },
    {
      label: "Area under the moment diagram (Simpson)",
      expression: "A \\approx \\frac{h}{3}\\left(M_0 + 4M_1 + 2M_2 + 4M_3 + \\cdots + M_n\\right)",
      substituted: "1/3 × (0 + 100 + 80 + 180 + 80 + 100 + 0) = 180 kN·m²",
      value: 180,
      unit: "kN·m²",
      formulaId: "simpson",
      citation: "Stewart — Calculus",
      note: "Exact here — Simpson's rule integrates a quadratic exactly.",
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
    "deflection": [],
    "maxDeflection": null,
    "deflectionUnit": "mm"
  },
  checks: [
    {
      name: "shear_area_closes",
      passed: true,
      detail: "∫V dx = 0 kN·m over the full span — the positive and negative areas cancel.",
    },
    {
      name: "simpson_matches_exact",
      passed: true,
      detail: "180 kN·m² by Simpson's rule and by direct integration — a quadratic is integrated exactly.",
    },
  ],
  provenance: {
    moduleKey: "math.beam_calculus",
    moduleVersion: "0.1.0",
    formulaId: "max-moment",
    formulaLatex: "M_{max} = \\frac{wL^2}{8}",
    standard: "Stewart — Calculus",
  },
};
