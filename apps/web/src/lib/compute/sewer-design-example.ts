import type { WorkedExample } from "./types";

/**
 * Verifiable example: gravity sewer design for a 0.05 m³/s design flow
 * (module hyd.sewer_design, Manning). Every value below is copied from the
 * engine's golden test (services/compute/tests/test_sewer_design.py) so the
 * fallback shows exactly what the live engine returns for the same flow.
 *
 * Golden design (Q = 0.05 m³/s, concrete n = 0.013, bed slope 0.005, foul sewer):
 *   225 mm pipe carries only 0.0318 m³/s full — too small
 *   300 mm pipe carries 0.0684 m³/s full — the smallest adequate size
 *   normal depth at the design flow: y/D ≈ 0.635 (y ≈ 0.190 m),
 *   velocity at that depth ≈ 1.06 m/s — below the 3.0 m/s maximum
 *   self-cleansing velocity at one-third design flow: V_sc ≈ 0.798 m/s
 *   (y/D ≈ 0.336) — above the 0.75 m/s foul minimum (Sewerage Sector
 *   Guidance App. C §C7.2.3(3))
 *
 * The circular Manning kernel is the hyd.manning one, reused — so this
 * flow agrees with a Manning run on the same pipe, depth and slope.
 * The plot below is the circular-pipe section at the design depth, reusing the
 * channel_section renderer (the same one manning uses).
 */
export const SEWER_DESIGN_EXAMPLE: WorkedExample = {
  title: "Sewer design — 300 mm pipe for 0.05 m³/s",
  summary: "Designs the gravity sewer for a 0.05 m³/s design flow on a 0.005 bed slope in concrete (n = 0.013): the 225 mm pipe cannot carry the flow full, so the 300 mm pipe is the smallest standard size that can, running at about 0.64 full with a velocity of about 1.06 m/s — below the 3.0 m/s maximum — and a self-cleansing velocity of 0.798 m/s at one-third design flow, above the 0.75 m/s foul minimum.",
  status: "ok",
  inputs: [
    { label: "Design flow Q", value: "0.05 m³/s" },
    { label: "Manning roughness n", value: "0.013 (concrete)" },
    { label: "Bed slope S", value: "0.005 m/m" },
    { label: "Sewer type", value: "foul" },
    { label: "Self-cleansing minimum velocity", value: "0.75 m/s (foul default)" },
    { label: "Maximum velocity", value: "3.0 m/s" },
  ],
  parameters: [
    { symbol: "Q*", name: "Design flow", value: "0.05", unit: "m³/s", role: "given" },
    { symbol: "n", name: "Manning roughness", value: "0.013", unit: "s·m^{-1/3}", role: "given" },
    { symbol: "S", name: "Bed slope", value: "0.005", unit: "m/m", role: "given" },
    { symbol: "D", name: "Pipe diameter (smallest standard size)", value: "0.3", unit: "m", role: "derived" },
    { symbol: "y", name: "Flow depth at the design flow", value: "0.190", unit: "m", role: "derived" },
    { symbol: "y/D", name: "Depth ratio at the design flow", value: "0.635", unit: "", role: "derived" },
    { symbol: "A", name: "Flow area at the design flow", value: "0.0473", unit: "m²", role: "derived" },
    { symbol: "R", name: "Hydraulic radius", value: "0.0856", unit: "m", role: "derived" },
    { symbol: "V", name: "Mean velocity at the design flow", value: "1.056", unit: "m/s", role: "derived" },
    { symbol: "V_{sc}", name: "Self-cleansing velocity", value: "0.798 at one-third design flow", unit: "m/s", role: "derived" },
    { symbol: "Q_{full}", name: "Full-bore capacity", value: "0.0684", unit: "m³/s", role: "derived" },
  ],
  results: [
    { key: "D", symbol: "D", label: "Pipe diameter", value: 0.3, unit: "m", classification: "result" },
    { key: "y", symbol: "y", label: "Flow depth at the design flow", value: 0.19, unit: "m", classification: "result" },
    { key: "y_over_D", symbol: "y/D", label: "Depth ratio at the design flow", value: 0.635, unit: "", classification: "result" },
    { key: "V", symbol: "V", label: "Mean velocity at the design flow", value: 1.056, unit: "m/s", classification: "result" },
    { key: "V_self_cleansing", symbol: "V_{sc}", label: "Self-cleansing velocity", value: 0.798, unit: "m/s", classification: "result" },
    { key: "Q_full", symbol: "Q_{full}", label: "Full-bore capacity", value: 0.0684, unit: "m³/s", classification: "result" },
    { key: "utilisation", symbol: "Q/Q_{full}", label: "Design flow / full-bore capacity", value: 0.731, unit: "", classification: "result" },
  ],
  assumptions: [
    "steady uniform (normal) flow — the water surface is parallel to the bed",
    "circular pipe running part-full or full; Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
    "foul sewers need 0.75 m/s at one-third design flow and surface-water sewers 1.0 m/s at pipe-full flow (Sewerage Sector Guidance App. C §C7.2.3(3) / §B6(9)); the 3 m/s maximum guards against scour of the pipe wall and joints",
    "diameter is the smallest NOMINAL standard size (150, 225, 300, 375, 450, 525, 600, 750, 900, 1050, 1200 mm) whose full-bore capacity carries the design flow; the flow depth at the design flow is the Manning normal depth",
  ],
  steps: [
    {
      label: "Smallest standard diameter carrying the design flow",
      expression: "Q_{full}(D) \\ge Q_{design}",
      substituted: "D = 0.15 m → Q_full = 0.0108 m³/s; D = 0.225 m → Q_full = 0.0318 m³/s; D = 0.3 m → Q_full = 0.0684 m³/s  → D = 0.3 m (Q_full = 0.0684 m³/s ≥ 0.05 m³/s)",
      value: 0.3,
      unit: "m",
      formulaId: "sewer_design_diameter",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Discharge as a function of depth",
      expression: "Q(y) = \\dfrac{1}{n}\\,A(y)\\,R(y)^{2/3}\\,S^{1/2}",
      substituted: "solve Q(y) = 0.05 m³/s for the depth y",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Bracket the root",
      expression: "Q(y_{lo}) < Q_{target} < Q(y_{hi})",
      substituted: "Q(0.000) = 0.000 < 0.05 < Q(0.282) = 0.074",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Bisection iteration 1",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.0003 + 0.2820) = 0.1411 m → Q = 0.031 < 0.05 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Bisection iteration 2",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.1411 + 0.2820) = 0.2116 m → Q = 0.058 > 0.05 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Bisection iteration 3",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.1411 + 0.2116) = 0.1764 m → Q = 0.045 < 0.05 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Bisection iteration 4",
      expression: "y \\leftarrow \\tfrac{1}{2}\\,(y_{lo} + y_{hi})",
      substituted: "y = ½(0.1764 + 0.2116) = 0.1940 m → Q = 0.051 > 0.05 m³/s",
      value: null,
      unit: null,
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Normal depth (converged)",
      expression: "y_n : \\; Q(y_n) = Q_{target}",
      substituted: "after 15 bisection steps, y_n = 0.190 m  (Q = 0.050 ≈ 0.05 m³/s)",
      value: 0.19,
      unit: "m",
      formulaId: "manning_normal_depth",
      citation: "Manning; Sewers for Adoption; BS EN 752",
    },
    {
      label: "Velocity at the design flow",
      expression: "V = \\dfrac{Q}{A}",
      substituted: "V = 0.05/0.0473 = 1.056 m/s at y/D = 0.635",
      value: 1.056,
      unit: "m/s",
      formulaId: "sewer_manning_velocity",
      citation: "Manning; Sewers for Adoption; BS EN 752",
      note: "V = 1.056 m/s ≤ 3 m/s, so no scour risk",
    },
    {
      label: "Self-cleansing velocity",
      expression: "V = \\dfrac{Q}{A}\\ \\text{at the check flow}",
      substituted: "V = 0.798 m/s at one-third design flow (y/D = 0.336)",
      value: 0.798,
      unit: "m/s",
      formulaId: "sewer_manning_velocity",
      citation: "Manning; Sewers for Adoption; BS EN 752",
      note: "V = 0.798 m/s ≥ 0.75 m/s at one-third design flow (y/D = 0.336), so the flow is self-cleansing — solids stay moving — the foul criterion is 0.75 m/s at one-third design flow (Sewerage Sector Guidance, App. C §C7.2.3(3))",
    },
  ],
  checks: [
    { name: "velocity_self_cleansing", passed: true, detail: "velocity V = 0.798 m/s at one-third design flow (y/D = 0.336) must reach the self-cleansing minimum 0.75 m/s — otherwise solids settle in the pipe" },
    { name: "velocity_maximum", passed: true, detail: "velocity V = 1.056 m/s at the design flow must not exceed the maximum 3 m/s — above this, scour of the pipe wall and joints becomes a risk" },
  ],
  provenance: {
    moduleKey: "hyd.sewer_design",
    moduleVersion: "0.1.0",
    formulaId: "sewer_design_diameter",
    formulaLatex: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}",
    standard: "Manning; Sewers for Adoption; BS EN 752",
  },
  plot: {
    kind: "channel_section",
    shape: "circular",
    b: 0.0,
    y: 0.19,
    sideSlope: 0.0,
    diameter: 0.3,
    topWidth: 0.289,
    area: 0.047,
    wettedPerimeter: 0.553,
    hydraulicRadius: 0.086,
    froude: 0.833,
    regime: "subcritical",
    lengthUnit: "m",
  },
};
