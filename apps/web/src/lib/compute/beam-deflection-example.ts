import type { WorkedExample } from "./types";

/**
 * Verifiable example: closed-form deflection of a simply supported beam
 * under a full-span UDL (module struct.beam_deflection). Every value below
 * is copied from the engine's golden test
 * (services/compute/tests/test_beam_deflection.py) so the fallback shows
 * exactly what the live engine returns for the same beam.
 *
 * Golden beam (L = 6 m, w = 10 kN/m, E = 200000 MPa, I = 1×10⁸ mm⁴):
 *   EI = 2×10¹³ N·mm²
 *   δ_max = 5wL⁴/384EI = 8.438 mm at midspan — the same beam the
 *   math.beam_ode golden integrates to 8.44 mm
 *   L/δ = 711.1; δ_allow = 6000/250 = 24.00 mm; utilisation 0.352 (passes).
 *
 * The limit ratio (span/250) is a user-supplied serviceability choice,
 * not a code clause. The worked example carries a beam diagram
 * (supports, reactions, shear, moment and the deflection curve).
 */
export const BEAM_DEFLECTION_EXAMPLE: WorkedExample = {
  title: "Beam deflection — simply supported UDL (closed form)",
  summary:
    "A 6 m simply supported beam under 10 kN/m deflects 8.438 mm at midspan by the closed form δ = 5wL⁴/384EI — the same 8.44 mm the beam-equation module integrates for this beam. The span/deflection ratio is 711.1 against the supplied span/250 limit (24.00 mm allowed), so the beam passes with utilisation 0.352.",
  status: "ok",
  inputs: [
    { label: "Load case", value: "Simply supported — full-span UDL" },
    { label: "Span L", value: "6 m" },
    { label: "Young's modulus E", value: "200000 MPa" },
    { label: "Second moment of area I", value: "100000000 mm⁴" },
    { label: "Uniformly distributed load w", value: "10 kN/m" },
    { label: "Deflection limit ratio (supplied)", value: "250" },
  ],
  parameters: [
    { symbol: "case", name: "Load case", value: "Simply supported — full-span UDL", unit: "", role: "given" },
    { symbol: "L", name: "Span", value: "6", unit: "m", role: "given" },
    { symbol: "E", name: "Young's modulus", value: "200000", unit: "MPa", role: "given" },
    { symbol: "I", name: "Second moment of area", value: "1e+08", unit: "mm⁴", role: "given" },
    { symbol: "EI", name: "Flexural rigidity", value: "2e+13", unit: "N·mm²", role: "derived" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "\\delta_{max}", name: "Maximum downward deflection", value: "8.438", unit: "mm", role: "derived" },
    { symbol: "L/\\delta", name: "Span/deflection ratio", value: "711.1", unit: "", role: "derived" },
    { symbol: "U", name: "Deflection utilisation against the supplied limit", value: "0.352", unit: "", role: "derived" },
  ],
  results: [
    { key: "delta_max_mm", symbol: "\\delta_{max}", label: "Maximum downward deflection", value: 8.438, unit: "mm", classification: "result" },
    { key: "delta_at_load_mm", symbol: "\\delta_{load}", label: "Deflection at the load", value: 8.438, unit: "mm", classification: "result" },
    { key: "x_max_m", symbol: "x_{max}", label: "Position of maximum deflection", value: 3.0, unit: "m", classification: "result" },
    { key: "span_deflection_ratio", symbol: "L/\\delta", label: "Span/deflection ratio", value: 711.1, unit: "", classification: "result" },
    { key: "delta_allow_mm", symbol: "\\delta_{allow}", label: "Allowable deflection (span/250)", value: 24.0, unit: "mm", classification: "result" },
    { key: "utilisation", symbol: "U", label: "Deflection utilisation", value: 0.352, unit: "", classification: "result" },
  ],
  assumptions: [
    "small deflections; prismatic, linear-elastic beam; EI constant along the span",
    "Euler–Bernoulli beam theory — shear deflection is not included",
    "downward loads positive; the deflection is reported as a downward magnitude",
    "the deflection limit is a user-supplied serviceability choice (default span/250), not a code clause",
  ],
  steps: [
    {
      label: "Flexural rigidity EI",
      expression: "EI = E \\cdot I",
      substituted: "EI = 200000 × 100000000 = 20000000000000 N·mm²",
      value: 20000000000000.0,
      unit: "N·mm²",
      formulaId: "beam_defl_ei",
      citation: "Euler–Bernoulli beam theory",
      note: "E in MPa (N/mm²) times I in mm⁴ gives EI in N·mm² — consistent with loads in N and lengths in mm.",
    },
    {
      label: "Maximum deflection — Simply supported — full-span UDL",
      expression: "\\delta_{max} = \\frac{5wL^4}{384EI}",
      substituted: "δ_max = 5 × 10 × 6000⁴ ÷ (384 × 20000000000000) = 8.438 mm",
      value: 8.438,
      unit: "mm",
      formulaId: "beam_defl_value",
      citation: "Euler–Bernoulli beam theory",
      note: "Maximum downward deflection 8.438 mm at x = 3 m from the left support (fixed end for a cantilever).",
    },
    {
      label: "Span/deflection ratio and limit check",
      expression: "\\frac{L}{\\delta},\\quad \\delta_{allow} = \\frac{L}{\\mathrm{limit}}",
      substituted: "L/δ = 6000 ÷ 8.438 = 711.1 (span/711.1); δ_allow = 6000 ÷ 250 = 24 mm → utilisation 0.352",
      value: 711.1,
      unit: "",
      formulaId: "beam_defl_limit",
      citation: "Euler–Bernoulli beam theory",
      note: "The limit ratio is a user-supplied serviceability choice (default 250), NOT a code clause — supply the project's own limit.",
    },
  ],
  plot: {
    kind: "beam_diagram",
    length: 6.0,
    lengthUnit: "m",
    forceUnit: "kN",
    momentUnit: "kN\u00b7m",
    supports: [
      {
        position: 0.0,
        kind: "pin"
      },
      {
        position: 6.0,
        kind: "roller"
      }
    ],
    pointLoads: [],
    distributedLoads: [
      {
        start: 0.0,
        end: 6.0,
        wStart: 10.0,
        wEnd: 10.0
      }
    ],
    udl: null,
    appliedMoments: [],
    reactions: [
      {
        position: 0.0,
        value: 30.0,
        label: "R_A"
      },
      {
        position: 6.0,
        value: 30.0,
        label: "R_B"
      }
    ],
    shear: [
      {
        x: 0.0,
        v: 30.0
      },
      {
        x: 0.25,
        v: 27.5
      },
      {
        x: 0.5,
        v: 25.0
      },
      {
        x: 0.75,
        v: 22.5
      },
      {
        x: 1.0,
        v: 20.0
      },
      {
        x: 1.25,
        v: 17.5
      },
      {
        x: 1.5,
        v: 15.0
      },
      {
        x: 1.75,
        v: 12.5
      },
      {
        x: 2.0,
        v: 10.0
      },
      {
        x: 2.25,
        v: 7.5
      },
      {
        x: 2.5,
        v: 5.0
      },
      {
        x: 2.75,
        v: 2.5
      },
      {
        x: 3.0,
        v: 0.0
      },
      {
        x: 3.25,
        v: -2.5
      },
      {
        x: 3.5,
        v: -5.0
      },
      {
        x: 3.75,
        v: -7.5
      },
      {
        x: 4.0,
        v: -10.0
      },
      {
        x: 4.25,
        v: -12.5
      },
      {
        x: 4.5,
        v: -15.0
      },
      {
        x: 4.75,
        v: -17.5
      },
      {
        x: 5.0,
        v: -20.0
      },
      {
        x: 5.25,
        v: -22.5
      },
      {
        x: 5.5,
        v: -25.0
      },
      {
        x: 5.75,
        v: -27.5
      },
      {
        x: 6.0,
        v: -30.0
      }
    ],
    moment: [
      {
        x: 0.0,
        m: 0.0
      },
      {
        x: 0.25,
        m: 7.188
      },
      {
        x: 0.5,
        m: 13.75
      },
      {
        x: 0.75,
        m: 19.688
      },
      {
        x: 1.0,
        m: 25.0
      },
      {
        x: 1.25,
        m: 29.688
      },
      {
        x: 1.5,
        m: 33.75
      },
      {
        x: 1.75,
        m: 37.188
      },
      {
        x: 2.0,
        m: 40.0
      },
      {
        x: 2.25,
        m: 42.188
      },
      {
        x: 2.5,
        m: 43.75
      },
      {
        x: 2.75,
        m: 44.688
      },
      {
        x: 3.0,
        m: 45.0
      },
      {
        x: 3.25,
        m: 44.688
      },
      {
        x: 3.5,
        m: 43.75
      },
      {
        x: 3.75,
        m: 42.188
      },
      {
        x: 4.0,
        m: 40.0
      },
      {
        x: 4.25,
        m: 37.188
      },
      {
        x: 4.5,
        m: 33.75
      },
      {
        x: 4.75,
        m: 29.688
      },
      {
        x: 5.0,
        m: 25.0
      },
      {
        x: 5.25,
        m: 19.688
      },
      {
        x: 5.5,
        m: 13.75
      },
      {
        x: 5.75,
        m: 7.188
      },
      {
        x: 6.0,
        m: 0.0
      }
    ],
    maxMoment: {
      x: 3.0,
      m: 45.0
    },
    maxHogging: null,
    contraflexure: [],
    deflection: [
      {
        x: 0.0,
        y: 0.0
      },
      {
        x: 0.25,
        y: 1.121
      },
      {
        x: 0.5,
        y: 2.22
      },
      {
        x: 0.75,
        y: 3.276
      },
      {
        x: 1.0,
        y: 4.271
      },
      {
        x: 1.25,
        y: 5.188
      },
      {
        x: 1.5,
        y: 6.012
      },
      {
        x: 1.75,
        y: 6.731
      },
      {
        x: 2.0,
        y: 7.333
      },
      {
        x: 2.25,
        y: 7.811
      },
      {
        x: 2.5,
        y: 8.158
      },
      {
        x: 2.75,
        y: 8.367
      },
      {
        x: 3.0,
        y: 8.438
      },
      {
        x: 3.25,
        y: 8.367
      },
      {
        x: 3.5,
        y: 8.158
      },
      {
        x: 3.75,
        y: 7.811
      },
      {
        x: 4.0,
        y: 7.333
      },
      {
        x: 4.25,
        y: 6.731
      },
      {
        x: 4.5,
        y: 6.012
      },
      {
        x: 4.75,
        y: 5.188
      },
      {
        x: 5.0,
        y: 4.271
      },
      {
        x: 5.25,
        y: 3.276
      },
      {
        x: 5.5,
        y: 2.22
      },
      {
        x: 5.75,
        y: 1.121
      },
      {
        x: 6.0,
        y: 0.0
      }
    ],
    maxDeflection: {
      x: 3.0,
      y: 8.438
    },
    deflectionUnit: "mm"
  },
  checks: [
    { name: "deflection_positive", passed: true, detail: "deflection 8.438 mm is positive and downward" },
    { name: "deflection_within_limit", passed: true, detail: "δ = 8.438 mm against δ_allow = 24 mm (span/250) — utilisation 0.352" },
  ],
  provenance: {
    moduleKey: "struct.beam_deflection",
    moduleVersion: "0.1.0",
    formulaId: "beam_defl_value",
    formulaLatex: "\\delta_{max} = \\frac{5wL^4}{384EI}",
    standard: "Euler–Bernoulli beam theory",
  },
};
