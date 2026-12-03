import type { WorkedExample } from "./types";

/**
 * Verifiable example: shear stress in a rectangular beam (module
 * struct.shear_stress, Gere & Goodno — Mechanics of Materials). Every
 * value below is copied from the engine's golden test
 * (services/compute/tests/test_shear_stress.py) so the fallback shows
 * exactly what the live engine returns for the same beam.
 *
 * Golden beam (V = 30 kN, rectangle b = 100 mm, d = 200 mm):
 *   τ_avg = V/A = 30,000 / (100 × 200) = 1.5 MPa
 *   τ_max = 1.5 × τ_avg = 2.25 MPa at the neutral axis
 *   τ     = 0 MPa at the top and bottom faces
 *   check: Q = b·d²/8 = 500,000 mm³, I = b·d³/12 = 66,666,666.67 mm⁴,
 *          τ = VQ/Ib = 30,000 × 500,000 / (66,666,666.67 × 100) = 2.25 MPa
 *
 * Against the hand example it replaces: identical numbers — the engine
 * reproduces the hand-verified calculation exactly. The one addition is
 * the VQ/Ib check step, which the hand example did not carry: it shows
 * where the 1.5 factor comes from.
 */
export const SOM_SHEAR_ENGINE_EXAMPLE: WorkedExample = {
  title: "Shear stress in a rectangular beam",
  summary:
    "A rectangular beam under 30 kN shear: the maximum shear stress sits at the neutral axis and is one-and-a-half times the average — but only for a rectangle — cross-checked by VQ/Ib. Engine-computed (module struct.shear_stress).",
  status: "ok",
  inputs: [
    { label: "Shear force V", value: "30 kN" },
    { label: "Section", value: "Rectangle, b = 100 mm, d = 200 mm" },
  ],
  parameters: [
    { symbol: "V", name: "Shear force", value: "30", unit: "kN", role: "given" },
    { symbol: "b", name: "Section width", value: "100", unit: "mm", role: "given" },
    { symbol: "d", name: "Section depth", value: "200", unit: "mm", role: "given" },
    { symbol: "Q", name: "First moment of area above the neutral axis", value: "500000.0", unit: "mm³", role: "derived" },
    { symbol: "I", name: "Second moment of area", value: "66666666.67", unit: "mm⁴", role: "derived" },
    { symbol: "\\tau_{avg}", name: "Average shear stress", value: "1.5", unit: "MPa", role: "derived" },
    { symbol: "\\tau_{max}", name: "Maximum shear stress (neutral axis)", value: "2.25", unit: "MPa", role: "derived" },
  ],
  results: [
    { key: "tau_avg", symbol: "\\tau_{avg}", label: "Average shear stress", value: 1.5, unit: "MPa", classification: "intermediate" },
    { key: "tau_max", symbol: "\\tau_{max}", label: "Maximum shear stress", value: 2.25, unit: "MPa", classification: "result" },
  ],
  assumptions: [
    "rectangular section only — the 1.5 factor is a property of the rectangle's parabolic shear distribution, not a general rule",
    "shear stress is zero at the top and bottom fibres, maximum at the neutral axis",
  ],
  steps: [
    {
      label: "Average shear stress",
      expression: "\\tau_{avg} = \\frac{V}{A}",
      substituted: "30000 N ÷ (100 × 200 mm²) = 1.5 N/mm² = 1.5 MPa",
      value: 1.5,
      unit: "MPa",
      formulaId: "shear-stress-average",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "The average is only the starting point — shear is not uniform across the depth.",
    },
    {
      label: "Maximum shear stress (rectangle)",
      expression: "\\tau_{max} = 1.5\\,\\tau_{avg}",
      substituted: "1.5 × 1.5 = 2.25 MPa at the neutral axis",
      value: 2.25,
      unit: "MPa",
      formulaId: "shear-stress-rect",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "For a rectangle the distribution is a parabola peaking at the neutral axis — 1.5× the average. For an I-beam the web carries nearly all the shear and this factor does not apply.",
    },
    {
      label: "Shear stress at the outer fibres",
      expression: "\\tau = 0 \\text{ at } y = \\pm d/2",
      substituted: "0 MPa at the top and bottom faces",
      value: 0,
      unit: "MPa",
      formulaId: "shear-stress-profile",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "No material beyond the face to carry shear — the parabola meets zero at both extremes.",
    },
    {
      label: "Check — VQ/Ib at the neutral axis",
      expression: "\\tau = \\frac{VQ}{Ib}",
      substituted: "30000 × 500000 ÷ (66666666.67 × 100) = 2.25 MPa — agrees",
      value: 2.25,
      unit: "MPa",
      formulaId: "shear-stress-vqib",
      citation: "Gere & Goodno — Mechanics of Materials",
      note: "At the neutral axis Q = 500000 mm³ and I = 66666666.67 mm⁴ — VQ/Ib gives the same 1.5× the average, which is where the factor comes from.",
    },
  ],
  plot: {
    kind: "stress_profile",
    distribution: "parabolic",
    shape: "rectangular",
    b: 100.0,
    d: 200.0,
    moment: null,
    sigmaMax: null,
    V: 30.0,
    tauAvg: 1.5,
    tauMax: 2.25,
    T: null,
    L: null,
    phiDeg: null,
    profile: [
      {
        x: -100.0,
        value: 0.0
      },
      {
        x: -83.333,
        value: 0.688
      },
      {
        x: -66.667,
        value: 1.25
      },
      {
        x: -50.0,
        value: 1.688
      },
      {
        x: -33.333,
        value: 2.0
      },
      {
        x: -16.667,
        value: 2.188
      },
      {
        x: 0.0,
        value: 2.25
      },
      {
        x: 16.667,
        value: 2.188
      },
      {
        x: 33.333,
        value: 2.0
      },
      {
        x: 50.0,
        value: 1.688
      },
      {
        x: 66.667,
        value: 1.25
      },
      {
        x: 83.333,
        value: 0.687
      },
      {
        x: 100.0,
        value: 0.0
      }
    ],
    lengthUnit: "mm",
    stressUnit: "MPa",
    momentUnit: "kN\u00b7m",
    forceUnit: "kN"
  },
  checks: [
    {
      name: "max_exceeds_average",
      passed: true,
      detail: "τ_max = 2.25 MPa > τ_avg = 1.5 MPa, as a parabolic distribution requires.",
    },
    {
      name: "vqib_agrees",
      passed: true,
      detail: "1.5·τ_avg and VQ/Ib both give 2.25 MPa.",
    },
  ],
  provenance: {
    moduleKey: "struct.shear_stress",
    moduleVersion: "0.1.0",
    formulaId: "shear-stress-rect",
    formulaLatex: "\\tau_{max} = 1.5\\,\\frac{V}{A}",
    standard: "Gere & Goodno — Mechanics of Materials",
  },
};
