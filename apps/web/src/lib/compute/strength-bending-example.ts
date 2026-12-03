import type { WorkedExample } from "./types";

/**
 * Verifiable example: bending stress in a rectangular section (module
 * struct.bending_stress, Gere & Goodno — Mechanics of Materials). Every
 * value below is copied from the engine's golden test
 * (services/compute/tests/test_bending_stress.py) so the fallback shows
 * exactly what the live engine returns for the same section.
 *
 * Golden section (M = 20 kN·m sagging, rectangle b = 100 mm, d = 200 mm):
 *   I     = bd³/12 = 100 × 200³ / 12 = 66,666,666.67 mm⁴
 *   Z     = I/y_max = 66,666,666.67 / 100 = 666,667 mm³
 *   σ_max = M/Z = 20 × 10⁶ / 666,667 = 30 MPa
 *   σ = My/I = 20 × 10⁶ × 100 / 66,666,666.67 = 30 MPa — agrees
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly.
 */
export const SOM_BENDING_ENGINE_EXAMPLE: WorkedExample = {
  title: "Bending stress — the flexure formula",
  summary:
    "A rectangular section under a 20 kN·m moment: second moment of area, section modulus, and the maximum fibre stress by M/Z, cross-checked by My/I. Engine-computed (module struct.bending_stress).",
  status: "ok",
  inputs: [
    { label: "Bending moment M", value: "20 kN·m (sagging)" },
    { label: "Section", value: "Rectangle, b = 100 mm, d = 200 mm" },
  ],
  parameters: [
    { symbol: "b", name: "Section width", value: "100", unit: "mm", role: "given" },
    { symbol: "d", name: "Section depth", value: "200", unit: "mm", role: "given" },
    { symbol: "M", name: "Bending moment", value: "20", unit: "kN·m", role: "given" },
    { symbol: "I", name: "Second moment of area", value: "66666666.67", unit: "mm⁴", role: "derived" },
    { symbol: "Z", name: "Section modulus", value: "666667", unit: "mm³", role: "derived" },
    { symbol: "\\sigma_{max}", name: "Maximum fibre stress", value: "30.0", unit: "MPa", role: "derived" },
  ],
  results: [
    { key: "I", symbol: "I", label: "Second moment of area", value: 66666666.67, unit: "mm⁴", classification: "intermediate" },
    { key: "Z", symbol: "Z", label: "Section modulus", value: 666667, unit: "mm³", classification: "intermediate" },
    { key: "sigma_max_bend", symbol: "\\sigma_{max}", label: "Maximum bending stress", value: 30, unit: "MPa", classification: "result" },
  ],
  assumptions: [
    "pure bending; plane sections remain plane; linear-elastic material",
    "sagging moment: top fibres in compression, bottom fibres in tension — equal magnitude for a symmetric section",
  ],
  steps: [
    {
      label: "Second moment of area",
      expression: "I = \\frac{bd^3}{12}",
      substituted: "100 × 200³ ÷ 12 = 66666666.67 mm⁴",
      value: 66666666.67,
      unit: "mm⁴",
      formulaId: "second-moment",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Depth matters cubed — doubling the depth multiplies I by eight.",
    },
    {
      label: "Section modulus",
      expression: "Z = \\frac{I}{y_{max}} = \\frac{bd^2}{6}",
      substituted: "66666666.67 ÷ 100 = 666667 mm³",
      value: 666667,
      unit: "mm³",
      formulaId: "section-modulus",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "y_max is half the depth, 100 mm, for a symmetric rectangle.",
    },
    {
      label: "Maximum fibre stress",
      expression: "\\sigma_{max} = \\frac{M}{Z}",
      substituted: "20000000 N·mm ÷ 666667 mm³ = 30.0 N/mm² = 30.0 MPa",
      value: 30,
      unit: "MPa",
      formulaId: "bending-stress",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "Tension at the bottom fibre, compression at the top, zero at the neutral axis.",
    },
    {
      label: "Check — My/I",
      expression: "\\sigma = \\frac{My}{I}",
      substituted: "20000000 × 100 ÷ 66666666.67 = 30.0 MPa — agrees",
      value: 30,
      unit: "MPa",
      formulaId: "flexure-formula",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "M/Z and My/I are the same formula — Z is just I/y_max.",
    },
  ],
  plot: {
    kind: "stress_profile",
    distribution: "linear",
    shape: "rectangular",
    b: 100.0,
    d: 200.0,
    moment: 20.0,
    sigmaMax: 30.0,
    V: null,
    tauAvg: null,
    tauMax: null,
    T: null,
    L: null,
    phiDeg: null,
    profile: [
      {
        x: -100.0,
        value: -30.0
      },
      {
        x: -83.333,
        value: -25.0
      },
      {
        x: -66.667,
        value: -20.0
      },
      {
        x: -50.0,
        value: -15.0
      },
      {
        x: -33.333,
        value: -10.0
      },
      {
        x: -16.667,
        value: -5.0
      },
      {
        x: 0.0,
        value: 0.0
      },
      {
        x: 16.667,
        value: 5.0
      },
      {
        x: 33.333,
        value: 10.0
      },
      {
        x: 50.0,
        value: 15.0
      },
      {
        x: 66.667,
        value: 20.0
      },
      {
        x: 83.333,
        value: 25.0
      },
      {
        x: 100.0,
        value: 30.0
      }
    ],
    lengthUnit: "mm",
    stressUnit: "MPa",
    momentUnit: "kN\u00b7m",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "two_routes_agree",
      passed: true,
      detail: "M/Z and My/I both give 30.0 MPa.",
    },
  ],
  provenance: {
    moduleKey: "struct.bending_stress",
    moduleVersion: "0.1.0",
    formulaId: "bending-stress",
    formulaLatex: "\\sigma_{max} = \\frac{M}{Z}",
    standard: "Gere & Goodno — Mechanics of Materials",
  },
};
