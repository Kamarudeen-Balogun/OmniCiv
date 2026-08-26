import type { WorkedExample } from "./types";

/**
 * Verifiable example: Proctor compaction → optimum moisture content and maximum
 * dry density (module geotech.compaction). Every value below is copied from the
 * engine's golden test (services/compute/tests/test_compaction.py) so the
 * fallback shows exactly what the live engine returns for the same inputs.
 *
 * The test is entered as RAW bench weighings — the engine derives bulk density,
 * water content and dry density itself (nothing is pre-computed by hand):
 *
 *   1 L mould (m₁ = 1875 g, V = 1000 cm³); moisture tins tare 20 g, 50 g dry soil.
 *   trial 1: ρ = (3845−1875)/1000 = 1.9700; w = (74−70)/(70−20)·100 = 8.00 %
 *            → ρd = 1.9700/1.08 = 1.8241 Mg/m³
 *
 * The five derived (w, ρd) points give:
 *   OMC  ≈ 12.00 %, MDD ≈ 1.920 Mg/m³
 *   e    = 2.65/1.92 − 1 = 0.380;  S = 12·2.65/(100·0.380) = 83.6 %
 *   ρd,zav = 2.65/(1 + 2.65·12/100) = 2.011 Mg/m³ (> MDD ✓)
 */
export const COMPACTION_EXAMPLE: WorkedExample = {
  title: "Proctor compaction (OMC, MDD)",
  summary:
    "Takes the raw mould and moisture-tin weighings, derives the bulk density and water content of each point, reduces them to dry density, fits the compaction curve, and reports the maximum dry density at the optimum moisture content — with the zero-air-voids ceiling and degree of saturation at the peak.",
  status: "ok",
  inputs: [
    { label: "Mould — empty mass m₁", value: "1875 g" },
    { label: "Mould volume V", value: "1000 cm³" },
    { label: "Trial 1 — raw weighings", value: "mould+soil 3845 g · tin 20/74/70 g" },
    { label: "Trial 2 — raw weighings", value: "mould+soil 3961 g · tin 20/75/70 g" },
    { label: "Trial 3 — raw weighings", value: "mould+soil 4025 g · tin 20/76/70 g" },
    { label: "Trial 4 — raw weighings", value: "mould+soil 4036 g · tin 20/77/70 g" },
    { label: "Trial 5 — raw weighings", value: "mould+soil 3991 g · tin 20/78/70 g" },
    { label: "Particle specific gravity Gₛ", value: "2.65" },
    { label: "Density of water ρ_w", value: "1.0 Mg/m³" },
  ],
  parameters: [
    { symbol: "m_1", name: "Mass of empty mould", value: "1875", unit: "g", role: "given" },
    { symbol: "V", name: "Volume of mould", value: "1000", unit: "cm³", role: "given" },
    { symbol: "m_2", name: "Mass of mould + wet soil (per trial)", value: "3845, 3961, 4025, 4036, 3991", unit: "g", role: "given" },
    { symbol: "m_c", name: "Mass of empty tin (per trial)", value: "20, 20, 20, 20, 20", unit: "g", role: "given" },
    { symbol: "m_{tw}", name: "Mass of tin + wet soil (per trial)", value: "74, 75, 76, 77, 78", unit: "g", role: "given" },
    { symbol: "m_{td}", name: "Mass of tin + dry soil (per trial)", value: "70, 70, 70, 70, 70", unit: "g", role: "given" },
    { symbol: "G_s", name: "Particle specific gravity", value: "2.65", unit: "", role: "given" },
    { symbol: "\\rho_w", name: "Density of water", value: "1", unit: "Mg/m³", role: "given" },
    { symbol: "\\rho", name: "Bulk (wet) density (per trial, derived)", value: "1.9700, 2.0860, 2.1500, 2.1610, 2.1160", unit: "Mg/m³", role: "derived" },
    { symbol: "w", name: "Water content (per trial, derived)", value: "8.00, 10.00, 12.00, 14.00, 16.00", unit: "%", role: "derived" },
    { symbol: "\\rho_d", name: "Dry density (per trial, derived)", value: "1.8241, 1.8964, 1.9196, 1.8956, 1.8241", unit: "Mg/m³", role: "derived" },
    { symbol: "w_{opt}", name: "Optimum moisture content", value: "12.00", unit: "%", role: "derived" },
    { symbol: "\\rho_{d,max}", name: "Maximum dry density", value: "1.920", unit: "Mg/m³", role: "derived" },
    { symbol: "\\rho_{d,zav}", name: "Zero-air-voids density at OMC", value: "2.011", unit: "Mg/m³", role: "derived" },
    { symbol: "e_{opt}", name: "Void ratio at OMC", value: "0.380", unit: "", role: "derived" },
    { symbol: "S_{opt}", name: "Degree of saturation at OMC", value: "83.6", unit: "%", role: "derived" },
    { symbol: "A_v", name: "Air voids at OMC (by volume)", value: "4.5", unit: "%", role: "derived" },
  ],
  results: [
    { key: "MDD", symbol: "\\rho_{d,max}", label: "Maximum dry density", value: 1.92, unit: "Mg/m³", classification: "result" },
    { key: "OMC", symbol: "w_{opt}", label: "Optimum moisture content", value: 12.0, unit: "%", classification: "result" },
    { key: "S_opt", symbol: "S_{opt}", label: "Degree of saturation at OMC", value: 83.6, unit: "%", classification: "result" },
  ],
  assumptions: [
    "single soil, one compactive effort (Proctor mould)",
    "water content by oven-drying to constant mass (BS 1377-2)",
    "particle specific gravity Gs = 2.65",
    "compaction curve modelled as a parabola near the peak",
  ],
  steps: [
    {
      label: "Bulk (wet) density of each point",
      expression: "\\rho = \\dfrac{m_2 - m_1}{V}",
      substituted:
        "(3845−1875)/1000 = 1.9700; (3961−1875)/1000 = 2.0860; (4025−1875)/1000 = 2.1500; (4036−1875)/1000 = 2.1610; (3991−1875)/1000 = 2.1160  Mg/m³",
      value: null,
      unit: null,
      formulaId: "bulk_density_mould",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Water content of each point (oven-dry method)",
      expression: "w = \\dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\\times 100",
      substituted:
        "(74−70)/(70−20)·100 = 8.00; (75−70)/(70−20)·100 = 10.00; (76−70)/(70−20)·100 = 12.00; (77−70)/(70−20)·100 = 14.00; (78−70)/(70−20)·100 = 16.00  %",
      value: null,
      unit: null,
      formulaId: "water_content_gravimetric",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Dry density of each point",
      expression: "\\rho_d = \\dfrac{\\rho}{1 + w/100}",
      substituted:
        "1.9700/(1+8.00/100) = 1.8241; 2.0860/(1+10.00/100) = 1.8964; 2.1500/(1+12.00/100) = 1.9196; 2.1610/(1+14.00/100) = 1.8956; 2.1160/(1+16.00/100) = 1.8241  Mg/m³",
      value: null,
      unit: null,
      formulaId: "compaction_dry_density",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Compaction curve (quadratic least-squares fit)",
      expression: "\\rho_d = a\\,w^2 + b\\,w + c",
      substituted: "fit over 5 points → a = -0.005979, b = 0.14347, c = 1.05916 Mg/m³",
      value: null,
      unit: null,
      formulaId: "compaction_curve_fit",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Optimum moisture content (curve peak)",
      expression: "w_{opt} = -\\dfrac{b}{2a}",
      substituted: "w_opt = −0.14347 / (2·-0.005979) = 12.00 %",
      value: 12.0,
      unit: "%",
      formulaId: "optimum_moisture_content",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Maximum dry density",
      expression: "\\rho_{d,max} = a\\,w_{opt}^2 + b\\,w_{opt} + c",
      substituted: "ρ_d,max = -0.005979·12.00² + 0.14347·12.00 + 1.05916 = 1.9198 Mg/m³",
      value: 1.9198,
      unit: "Mg/m³",
      formulaId: "compaction_curve_fit",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Zero-air-voids density at OMC",
      expression: "\\rho_{d,zav} = \\dfrac{G_s\\,\\rho_w}{1 + G_s\\,w_{opt}/100}",
      substituted: "ρ_d,zav = 2.65·1 / (1 + 2.65·12.00/100) = 2.0107 Mg/m³",
      value: 2.0107,
      unit: "Mg/m³",
      formulaId: "zero_air_voids",
      citation: "BS 1377-4:1990, cl. 3",
    },
    {
      label: "Degree of saturation at the optimum",
      expression: "e = \\dfrac{G_s\\,\\rho_w}{\\rho_{d,max}} - 1,\\quad S = \\dfrac{w_{opt}\\,G_s}{100\\,e}",
      substituted: "e = 2.65·1/1.9198 − 1 = 0.3804; S = 12.00·2.65/(100·0.3804) = 83.6 %",
      value: 83.6,
      unit: "%",
      formulaId: "degree_of_saturation",
      citation: "BS 1377-4:1990, cl. 3",
    },
  ],
  plot: {
    kind: "compaction_curve",
    unit: "Mg/m³",
    points: [
      { water: 8, dryDensity: 1.8241 },
      { water: 10, dryDensity: 1.8964 },
      { water: 12, dryDensity: 1.9196 },
      { water: 14, dryDensity: 1.8956 },
      { water: 16, dryDensity: 1.8241 },
    ],
    fit: { a: -0.005979274562856335, b: 0.14347149514079738, c: 1.059158298605147 },
    peak: { omc: 12.0, mdd: 1.9198 },
    zav: { gs: 2.65, waterDensity: 1.0 },
  },
  checks: [
    { name: "bulk_density_positive", passed: true, detail: "every bulk density must be > 0" },
    { name: "water_content_positive", passed: true, detail: "every water content must be > 0" },
    { name: "water_content_ordered", passed: true, detail: "water content must be < 100 %" },
    { name: "dry_density_positive", passed: true, detail: "every dry density must be > 0" },
    { name: "curve_concave_down", passed: true, detail: "curve must be concave (a < 0) for a compaction peak to exist" },
    { name: "omc_within_trials", passed: true, detail: "w_opt is interpolated within the trial range, not extrapolated" },
    { name: "mdd_positive", passed: true, detail: "maximum dry density must be > 0" },
    { name: "mdd_ge_measured", passed: true, detail: "fitted peak must be ≥ the highest measured dry density" },
    { name: "mdd_below_zav", passed: true, detail: "MDD must lie below the zero-air-voids line (some air always remains)" },
    { name: "saturation_physical", passed: true, detail: "degree of saturation at OMC must be within 0–100 %" },
  ],
  provenance: {
    moduleKey: "geotech.compaction",
    moduleVersion: "0.1.0",
    formulaId: "compaction_curve_fit",
    formulaLatex: "\\rho_d = a\\,w^2 + b\\,w + c",
    standard: "BS 1377-4:1990, cl. 3",
  },
};
