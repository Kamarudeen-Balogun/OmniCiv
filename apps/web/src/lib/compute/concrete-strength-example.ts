import type { WorkedExample } from "./types";

/**
 * Verifiable example: concrete cube crushing → characteristic strength &
 * BS EN 206 conformity (module mat.concrete_strength). Every value below is
 * copied from the engine's golden test (services/compute/tests/
 * test_concrete_strength.py) so the fallback shows exactly what the live engine
 * returns for the same inputs.
 *
 * Entered as RAW bench readings — the maximum (failure) load each specimen
 * carried in the compression machine, plus the specimen geometry. The engine
 * reduces them to strengths, showing every step:
 *
 *   A   = d² = 150² = 22 500 mm²                 (cube plan area)
 *   f_c = P·10³ / A                              (load over area, kN → N)
 *
 * The three loads are chosen so the reduced strengths are exactly 30 / 33 / 36
 * MPa, verifiable by hand:
 *
 *   P = 675.0 / 742.5 / 810.0 kN  →  f_c = 30 / 33 / 36 MPa
 *   f_cm = (30+33+36)/3 = 33.0 MPa
 *   s    = √[((−3)²+0²+3²)/2] = √9 = 3.0 MPa
 *   f_ck = f_cm − 1.64·s = 33 − 4.92 = 28.08 MPa
 *
 * Specified f_ck = 25 MPa (n<15 ⇒ Δ = 4):
 *   crit 1  f_cm 33 ≥ 25+4 = 29  ✓
 *   crit 2  f_ci,min 30 ≥ 25−4 = 21  ✓   ⇒ conforms.
 */
export const CONCRETE_STRENGTH_EXAMPLE: WorkedExample = {
  title: "Concrete compressive strength (f_ck & EN 206 conformity)",
  summary:
    "Reduces the raw failure loads of a set of cubes or cylinders to compressive strengths, forms the sample mean and standard deviation, estimates the characteristic strength f_ck = f_cm − k·s (k = 1.64 for the 5% fractile), and — when a class is specified — applies the two BS EN 206 conformity criteria on the group mean and the minimum individual result.",
  status: "ok",
  inputs: [
    { label: "Specimen type", value: "150 mm cube (A = d² = 22 500 mm²)" },
    { label: "Lower-fractile factor k", value: "1.64 (5% fractile, EN 1990)" },
    { label: "Specified strength f_ck", value: "25 MPa (EN 206 conformity)" },
    { label: "Specimen 1 — failure load", value: "675.0 kN" },
    { label: "Specimen 2 — failure load", value: "742.5 kN" },
    { label: "Specimen 3 — failure load", value: "810.0 kN" },
  ],
  parameters: [
    { symbol: "type", name: "Specimen type", value: "cube_150", unit: "", role: "given" },
    { symbol: "d", name: "Nominal dimension", value: "150", unit: "mm", role: "given" },
    { symbol: "P", name: "Failure load (per specimen)", value: "675, 742.5, 810", unit: "kN", role: "given" },
    { symbol: "k", name: "Lower-fractile factor", value: "1.64", unit: "", role: "given" },
    { symbol: "A", name: "Cross-sectional area", value: "22500.0", unit: "mm²", role: "derived" },
    { symbol: "f_{c,i}", name: "Compressive strength (per specimen)", value: "30.00, 33.00, 36.00", unit: "MPa", role: "derived" },
    { symbol: "f_{cm}", name: "Mean strength", value: "33.00", unit: "MPa", role: "derived" },
    { symbol: "s", name: "Standard deviation", value: "3.000", unit: "MPa", role: "derived" },
    { symbol: "f_{ck}", name: "Characteristic strength (estimated)", value: "28.08", unit: "MPa", role: "derived" },
    { symbol: "f_{ck,spec}", name: "Specified characteristic strength", value: "25", unit: "MPa", role: "given" },
  ],
  results: [
    { key: "f_cm", symbol: "f_{cm}", label: "Mean compressive strength", value: 33.0, unit: "MPa", classification: "result" },
    { key: "f_ck_est", symbol: "f_{ck}", label: "Characteristic strength (est.)", value: 28.08, unit: "MPa", classification: "result" },
    { key: "s", symbol: "s", label: "Standard deviation", value: 3.0, unit: "MPa", classification: "intermediate" },
    { key: "f_ci_min", symbol: "f_{ci,min}", label: "Minimum specimen strength", value: 30.0, unit: "MPa", classification: "intermediate" },
  ],
  assumptions: [
    "specimens cast and tested to the nominal size; area from the nominal dimension",
    "k = 1.64 gives the 5% lower fractile assuming a normal distribution of strengths (EN 1990)",
    "conformity by BS EN 206: initial-production margin 4 MPa (n<15) or 1.48·s (n≥15)",
    "no cube↔cylinder conversion — the specified strength must be for the tested specimen type",
    "loads are the maximum (failure) loads at the standard loading rate",
  ],
  steps: [
    {
      label: "Cross-sectional area",
      expression: "A = d^2",
      substituted: "A = (150)^2 = 22500.0 mm²",
      value: 22500.0,
      unit: "mm²",
      formulaId: "specimen_area",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Specimen 1: compressive strength",
      expression: "f_{c,i} = \\dfrac{P_i}{A}",
      substituted: "f_c = 675×10³ / 22500.0 = 30.00 MPa",
      value: 30.0,
      unit: "MPa",
      formulaId: "compressive_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Specimen 2: compressive strength",
      expression: "f_{c,i} = \\dfrac{P_i}{A}",
      substituted: "f_c = 742.5×10³ / 22500.0 = 33.00 MPa",
      value: 33.0,
      unit: "MPa",
      formulaId: "compressive_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Specimen 3: compressive strength",
      expression: "f_{c,i} = \\dfrac{P_i}{A}",
      substituted: "f_c = 810×10³ / 22500.0 = 36.00 MPa",
      value: 36.0,
      unit: "MPa",
      formulaId: "compressive_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Mean compressive strength",
      expression: "f_{cm} = \\dfrac{1}{n}\\sum_{i=1}^{n} f_{c,i}",
      substituted: "f_cm = (30 + 33 + 36) / 3 = 33.00 MPa",
      value: 33.0,
      unit: "MPa",
      formulaId: "mean_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Sample standard deviation",
      expression: "s = \\sqrt{\\dfrac{\\sum (f_{c,i} - f_{cm})^2}{n - 1}}",
      substituted: "s = √(18.0000 / 2) = 3.000 MPa",
      value: 3.0,
      unit: "MPa",
      formulaId: "std_dev_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "Characteristic compressive strength (estimated)",
      expression: "f_{ck} = f_{cm} - k\\,s",
      substituted: "f_ck = 33.00 − 1.64×3.000 = 28.08 MPa",
      value: 28.08,
      unit: "MPa",
      formulaId: "characteristic_strength",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "EN 206 criterion 1 — mean of the group",
      expression: "f_{cm} \\ge f_{ck} + \\Delta",
      substituted: "33.00 ≥ 25 + 4 (initial production, n<15) = 29.00 → OK",
      value: 4.0,
      unit: "MPa",
      formulaId: "en206_criterion_mean",
      citation: "BS EN 12390-3:2019",
    },
    {
      label: "EN 206 criterion 2 — any individual result",
      expression: "f_{ci,\\min} \\ge f_{ck} - 4",
      substituted: "30.00 ≥ 25 − 4 = 21.00 → OK",
      value: 9.0,
      unit: "MPa",
      formulaId: "en206_criterion_individual",
      citation: "BS EN 12390-3:2019",
    },
  ],
  plot: {
    kind: "concrete_strength",
    unit: "MPa",
    bars: [
      { label: "1", strength: 30.0 },
      { label: "2", strength: 33.0 },
      { label: "3", strength: 36.0 },
    ],
    mean: 33.0,
    characteristic: 28.08,
    target: 25.0,
  },
  checks: [
    { name: "area_positive", passed: true, detail: "cross-sectional area must be positive" },
    { name: "strengths_positive", passed: true, detail: "specimen strengths must be positive" },
    { name: "f_ck_physical", passed: true, detail: "estimated f_ck within a physical range (0–200 MPa)" },
    { name: "en206_conformity", passed: true, detail: "concrete conforms to the specified f_ck = 25 MPa" },
  ],
  provenance: {
    moduleKey: "mat.concrete_strength",
    moduleVersion: "0.1.0",
    formulaId: "characteristic_strength",
    formulaLatex: "f_{ck} = f_{cm} - k\\,s",
    standard: "BS EN 12390-3:2019",
  },
};
