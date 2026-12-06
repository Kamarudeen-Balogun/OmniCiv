import type { WorkedExample } from "./types";

/**
 * Verifiable fallback for module geotech.consolidation (v0.1.0). Every value
 * below reproduces what the live engine returns for the same clay layer — the
 * normally-consolidated settlement golden case in
 * services/compute/tests/test_consolidation.py (FLAGSHIP). It is shown only when
 * the compute engine is unreachable, so the worked calculation always has
 * something honest to display.
 *
 * The module is general from the start across two axes, both driven by the live
 * wizard:
 *   • solve_for — settlement (the primary consolidation magnitude Sc) · time (to
 *                 reach a target degree U) · degree (U reached at an elapsed time,
 *                 with S(t) = U·Sc) · cv (back-calculated from an oedometer t₅₀/t₉₀)
 *   • method    — index (Cc / Cr on the e–log σ′ line, normally- or
 *                 over-consolidated, with the load able to cross σ′p) · mv
 *                 (Sc = mv·Δσ′·H₀)
 *
 * Flagship example — a 6 m normally-consolidated clay layer, e₀ = 0.90,
 * Cc = 0.30, under σ′₀ = 100 kPa raised by Δσ′ = 120 kPa to σ′f = 220 kPa:
 *   Δe = Cc·log₁₀(σ′f/σ′₀) = 0.30·log₁₀(2.2) = 0.30·0.3424 = 0.1027
 *   Sc = H₀·Δe/(1+e₀) = 6·0.1027/1.90 = 3.1579·0.1027 = 0.3244 m
 *   ε_v = Sc/H₀ = 0.3244/6 = 5.41 %   (a moderate primary settlement)
 * The same e–log σ′ law, sampled from σ′/3 to 3σ′, is the compression curve, with
 * σ′₀ and σ′f marked and the void ratio dropping the whole Δe between them.
 */

const CITE = "Terzaghi & Peck / Das — Principles of Geotechnical Engineering";

/**
 * The e–log σ′ compression path for this layer — the engine samples 41 points
 * from σ′/3 to 3σ′ (here 33.3 → 660 kPa) along e(σ′) = e₀ − Cc·log₁₀(σ′/σ′₀); a
 * representative subset is bundled here. The void ratio falls from e = 0.90 at
 * σ′₀ = 100 kPa to e = 0.7973 at σ′f = 220 kPa — the drop Δe = 0.1027 that the
 * settlement is built from.
 *
 * Exported (not just bundled into the example) because it is also the
 * oedometer sample grid: the consolidation import schema's sample values and
 * the "Sample — BH-05 · Oedometer" dataset both read from this one curve, so
 * the three can never drift apart. These are engine-derived points on the
 * flagship law, not measurements from a real site — exactly like the other
 * sample datasets, which are illustrative rows, never claimed records.
 */
export const COMPRESSION: { sigma: number; e: number }[] = [
  { sigma: 33.333, e: 1.0431 },
  { sigma: 40, e: 1.0194 },
  { sigma: 50, e: 0.9903 },
  { sigma: 60, e: 0.9666 },
  { sigma: 70, e: 0.9465 },
  { sigma: 80, e: 0.9291 },
  { sigma: 90, e: 0.9137 },
  { sigma: 100, e: 0.9 },
  { sigma: 120, e: 0.8762 },
  { sigma: 150, e: 0.8472 },
  { sigma: 180, e: 0.8234 },
  { sigma: 220, e: 0.7973 },
  { sigma: 300, e: 0.7569 },
  { sigma: 400, e: 0.7194 },
  { sigma: 500, e: 0.6903 },
  { sigma: 660, e: 0.6541 },
];

export const CONSOLIDATION_EXAMPLE: WorkedExample = {
  title: "Primary consolidation settlement of a normally-consolidated clay (Cc)",
  summary:
    "Forms the one-dimensional primary consolidation settlement from first principles — the change in void ratio over the compressible layer, Sc = H₀·Δe/(1+e₀) with Δe = Cc·log₁₀(σ′f/σ′₀). Here a 6 m normally-consolidated clay (e₀ = 0.90, Cc = 0.30) carries an added Δσ′ = 120 kPa, taking the effective stress from 100 to 220 kPa: the void ratio drops Δe = 0.1027 along the virgin line and the layer settles Sc = 0.3244 m, a vertical strain of 5.41 %. The same e–log σ′ law, swept from σ′/3 to 3σ′, is the compression curve, with σ′₀ and σ′f marked.",
  status: "ok",
  inputs: [
    { label: "Solve for", value: "Primary settlement magnitude" },
    { label: "Method", value: "Indices Cc / Cr" },
    { label: "Layer thickness H₀", value: "6 m" },
    { label: "Initial void ratio e₀", value: "0.9" },
    { label: "Compression index Cc", value: "0.3" },
    { label: "Initial stress σ′₀", value: "100 kPa" },
    { label: "Stress increment Δσ′", value: "120 kPa" },
  ],
  parameters: [
    { symbol: "H_0", name: "Layer thickness", value: "6", unit: "m", role: "given" },
    { symbol: "e_0", name: "Initial void ratio", value: "0.9", unit: "", role: "given" },
    { symbol: "\\sigma'_0", name: "Initial effective stress", value: "100", unit: "kPa", role: "given" },
    { symbol: "\\sigma'_f", name: "Final effective stress", value: "220", unit: "kPa", role: "given" },
    { symbol: "C_c", name: "Compression index", value: "0.3", unit: "", role: "given" },
    { symbol: "S_c", name: "Settlement", value: "324", unit: "mm", role: "derived" },
  ],
  results: [
    { key: "Sc", symbol: "S_c", label: "Primary consolidation settlement", value: 0.3244, unit: "m", classification: "result" },
    { key: "strain", symbol: "\\varepsilon_v", label: "Vertical strain", value: 5.41, unit: "%", classification: "result" },
    { key: "delta_e", symbol: "\\Delta e", label: "Void-ratio change", value: 0.1027, unit: "", classification: "intermediate" },
    { key: "sigma_f", symbol: "\\sigma'_f", label: "Final effective stress", value: 220.0, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "Terzaghi one-dimensional consolidation: vertical drainage and vertical strain only; fully saturated soil",
    "primary consolidation only — secondary compression (creep) is separate and not included",
    "compression follows the e–log σ′ law with constant indices Cc / Cr",
  ],
  steps: [
    {
      label: "Void-ratio change on the virgin line",
      expression: "\\Delta e = C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}",
      substituted: "Δe = 0.3·log₁₀(220/100) = 0.3·0.3424 = 0.1027",
      value: 0.1027,
      unit: "",
      formulaId: "cons_settlement_nc",
      citation: CITE,
    },
    {
      label: "Primary consolidation settlement",
      expression: "S_c = \\dfrac{H_0}{1+e_0}\\,\\Delta e",
      substituted: "S_c = 6/(1+0.9)·0.1027 = 3.1579·0.1027 = 0.3244 m",
      value: 0.3244,
      unit: "m",
      formulaId: "cons_settlement_nc",
      citation: CITE,
      note: "normally consolidated; Σable e-change Δe = 0.1027",
    },
  ],
  plot: {
    kind: "consolidation",
    mode: "settlement",
    compression: COMPRESSION,
    markers: [
      { label: "σ′₀", sigma: 100, e: 0.9 },
      { label: "σ′f", sigma: 220, e: 0.7973 },
    ],
    Cc: 0.3,
    Cr: 0.03,
    e0: 0.9,
    case: "normally consolidated",
    Sc: 0.3244,
    stressUnit: "kPa",
    lengthUnit: "m",
  },
  checks: [
    { name: "settle_positive", passed: true, detail: "settlement must be ≥ 0" },
    { name: "strain_reasonable", passed: true, detail: "vertical strain 5.4% is very large — verify the indices" },
  ],
  provenance: {
    moduleKey: "geotech.consolidation",
    moduleVersion: "0.1.0",
    formulaId: "cons_settlement_nc",
    formulaLatex: "S_c = \\dfrac{H_0}{1+e_0}\\,C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}",
    standard: CITE,
  },
};
