import type { WorkedExample } from "./types";

/**
 * Flagship structural example: a simply-supported beam solved by static
 * equilibrium (module struct.beam_simply_supported). Every value below is the
 * engine's own output for the golden test input
 * (services/compute/tests/test_beam.py) — real, hand-checkable data, not mock:
 *
 *   L = 8 m, full-span UDL w = 10 kN/m, central point load P = 40 kN at x = 4 m
 *   W = P + wL = 40 + 80 = 120 kN
 *   R_A = R_B = W/2 = 60 kN                      (symmetry)
 *   M_max = wL²/8 + PL/4 = 80 + 80 = 160 kN·m    (at midspan)
 *
 * The `shear`/`moment` arrays are copied verbatim from the engine so the SFD
 * and BMD render exactly what Python produced.
 */

// Sampled V(x) — the duplicate x = 4 pair is the shear jump under the point load.
const SHEAR: [number, number][] = [
  [0, 60], [0.1333, 58.6667], [0.2667, 57.3333], [0.4, 56], [0.5333, 54.6667],
  [0.6667, 53.3333], [0.8, 52], [0.9333, 50.6667], [1.0667, 49.3333], [1.2, 48],
  [1.3333, 46.6667], [1.4667, 45.3333], [1.6, 44], [1.7333, 42.6667], [1.8667, 41.3333],
  [2, 40], [2.1333, 38.6667], [2.2667, 37.3333], [2.4, 36], [2.5333, 34.6667],
  [2.6667, 33.3333], [2.8, 32], [2.9333, 30.6667], [3.0667, 29.3333], [3.2, 28],
  [3.3333, 26.6667], [3.4667, 25.3333], [3.6, 24], [3.7333, 22.6667], [3.8667, 21.3333],
  [4, 20], [4, -20], [4.1333, -21.3333], [4.2667, -22.6667], [4.4, -24], [4.5333, -25.3333],
  [4.6667, -26.6667], [4.8, -28], [4.9333, -29.3333], [5.0667, -30.6667], [5.2, -32],
  [5.3333, -33.3333], [5.4667, -34.6667], [5.6, -36], [5.7333, -37.3333], [5.8667, -38.6667],
  [6, -40], [6.1333, -41.3333], [6.2667, -42.6667], [6.4, -44], [6.5333, -45.3333],
  [6.6667, -46.6667], [6.8, -48], [6.9333, -49.3333], [7.0667, -50.6667], [7.2, -52],
  [7.3333, -53.3333], [7.4667, -54.6667], [7.6, -56], [7.7333, -57.3333], [7.8667, -58.6667],
  [8, -60],
];

// Sampled M(x) — a parabola (UDL) with a peak (point load) at midspan.
const MOMENT: [number, number][] = [
  [0, 0], [0.1333, 7.9111], [0.2667, 15.6444], [0.4, 23.2], [0.5333, 30.5778],
  [0.6667, 37.7778], [0.8, 44.8], [0.9333, 51.6444], [1.0667, 58.3111], [1.2, 64.8],
  [1.3333, 71.1111], [1.4667, 77.2444], [1.6, 83.2], [1.7333, 88.9778], [1.8667, 94.5778],
  [2, 100], [2.1333, 105.2444], [2.2667, 110.3111], [2.4, 115.2], [2.5333, 119.9111],
  [2.6667, 124.4444], [2.8, 128.8], [2.9333, 132.9778], [3.0667, 136.9778], [3.2, 140.8],
  [3.3333, 144.4444], [3.4667, 147.9111], [3.6, 151.2], [3.7333, 154.3111], [3.8667, 157.2444],
  [4, 160], [4.1333, 157.2444], [4.2667, 154.3111], [4.4, 151.2], [4.5333, 147.9111],
  [4.6667, 144.4444], [4.8, 140.8], [4.9333, 136.9778], [5.0667, 132.9778], [5.2, 128.8],
  [5.3333, 124.4444], [5.4667, 119.9111], [5.6, 115.2], [5.7333, 110.3111], [5.8667, 105.2444],
  [6, 100], [6.1333, 94.5778], [6.2667, 88.9778], [6.4, 83.2], [6.5333, 77.2444],
  [6.6667, 71.1111], [6.8, 64.8], [6.9333, 58.3111], [7.0667, 51.6444], [7.2, 44.8],
  [7.3333, 37.7778], [7.4667, 30.5778], [7.6, 23.2], [7.7333, 15.6444], [7.8667, 7.9111],
  [8, 0],
];

export const BEAM_EXAMPLE: WorkedExample = {
  title: "Beam analysis — reactions, SFD & BMD",
  summary:
    "Reactions, shear-force and bending-moment diagrams for a prismatic beam — determinate (simply-supported, overhang, cantilever) or indeterminate (continuous, propped, fixed-fixed) — with the deflected shape when the flexural rigidity EI is given. This worked example is a simply-supported beam under a uniform load plus a central point load.",
  status: "ok",
  inputs: [
    { label: "Span L", value: "8 m" },
    { label: "Uniform load w", value: "10 kN/m (full span)" },
    { label: "Point load P", value: "40 kN at x = 4 m" },
    { label: "Supports", value: "Pin (A) + roller (B)" },
  ],
  parameters: [
    { symbol: "L", name: "Span between supports", value: "8", unit: "m", role: "given" },
    { symbol: "w", name: "Uniformly distributed load", value: "10", unit: "kN/m", role: "given" },
    { symbol: "P_1", name: "Point load at a = 4 m", value: "40", unit: "kN", role: "given" },
    { symbol: "R_A", name: "Left support reaction", value: "60", unit: "kN", role: "derived" },
    { symbol: "R_B", name: "Right support reaction", value: "60", unit: "kN", role: "derived" },
    { symbol: "M_{max}", name: "Maximum sagging moment", value: "160", unit: "kN·m", role: "derived" },
  ],
  results: [
    { key: "R_A", symbol: "R_A", label: "Left reaction", value: 60, unit: "kN", classification: "result" },
    { key: "R_B", symbol: "R_B", label: "Right reaction", value: 60, unit: "kN", classification: "result" },
    { key: "M_max", symbol: "M_max", label: "Max bending moment", value: 160, unit: "kN·m", classification: "result" },
    { key: "V_max", symbol: "V_max", label: "Max shear force", value: 60, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "simply supported (pin + roller), statically determinate",
    "small deflections; prismatic, linear-elastic beam",
    "downward loads; self-weight excluded",
  ],
  steps: [
    {
      label: "Total applied load",
      expression: "W = \\sum P_i + w\\,L",
      substituted: "W = 40 + 10·8 = 120 kN",
      value: 120,
      unit: "kN",
    },
    {
      label: "Right reaction (ΣM_A = 0)",
      expression: "R_B = \\dfrac{\\sum P_i\\,a_i + \\tfrac{1}{2}\\,w\\,L^2}{L}",
      substituted: "R_B = (40·4 + ½·10·8²) / 8 = (160 + 320) / 8",
      value: 60,
      unit: "kN",
      formulaId: "beam_statics",
      citation: "Static equilibrium (ΣM = 0)",
    },
    {
      label: "Left reaction (ΣF_y = 0)",
      expression: "R_A = W - R_B",
      substituted: "R_A = 120 − 60",
      value: 60,
      unit: "kN",
      formulaId: "beam_statics",
      citation: "Static equilibrium (ΣF_y = 0)",
    },
    {
      label: "Equilibrium check (ΣM_B = 0)",
      expression: "\\sum M_B = R_A L - \\sum P_i (L - a_i) - \\tfrac{1}{2}\\,w\\,L^2",
      substituted: "ΣM_B = 60·8 − 40·4 − ½·10·8² = 480 − 160 − 320 = 0",
      value: 0,
      unit: "kN·m",
    },
    {
      label: "Maximum bending moment",
      expression:
        "M_{max} = \\max_x\\;\\Big[R_A x - \\tfrac{1}{2} w x^2 - \\sum P_i \\langle x - a_i\\rangle\\Big]",
      substituted: "peak at zero shear (x = 4 m): M = 60·4 − ½·10·4² = 240 − 80 = 160",
      value: 160,
      unit: "kN·m",
      formulaId: "beam_statics",
      citation: "Static equilibrium (ΣM = 0)",
    },
  ],
  plot: {
    kind: "beam_diagram",
    length: 8,
    lengthUnit: "m",
    forceUnit: "kN",
    momentUnit: "kN·m",
    supports: [
      { position: 0, kind: "pin" },
      { position: 8, kind: "roller" },
    ],
    pointLoads: [{ position: 4, magnitude: 40 }],
    udl: { w: 10, from: 0, to: 8 },
    reactions: [
      { position: 0, value: 60, label: "R_A" },
      { position: 8, value: 60, label: "R_B" },
    ],
    shear: SHEAR.map(([x, v]) => ({ x, v })),
    moment: MOMENT.map(([x, m]) => ({ x, m })),
    maxMoment: { x: 4, m: 160 },
  },
  checks: [
    { name: "span_positive", passed: true, detail: "span L must be > 0" },
    { name: "load_pos_on_span", passed: true, detail: "point load lies within [0, L]" },
    { name: "moment_equilibrium", passed: true, detail: "ΣM_B = 0 (equilibrium closes)" },
    { name: "max_moment_non_negative", passed: true, detail: "M_max ≥ 0" },
  ],
  provenance: {
    moduleKey: "struct.beam_simply_supported",
    moduleVersion: "0.3.0",
    formulaId: "beam_statics",
    formulaLatex: "M(x) = R_A x - \\tfrac{1}{2} w x^2 - \\sum P_i \\langle x - a_i\\rangle",
    standard: "Static equilibrium (ΣFy = 0, ΣM = 0)",
  },
};
