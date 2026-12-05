import type { WorkedExample } from "./types";

/**
 * Verifiable example: permeability by the constant-head test (module
 * geotech.permeability, mode "constant_head", BS 1377-5). Every value
 * below is copied from the engine's golden test
 * (services/compute/tests/test_permeability.py) so the fallback shows
 * exactly what the live engine returns for the same specimen.
 *
 * Golden constant head (V = 250 cm³, t = 60 s, L = 100 mm,
 * A = 1000 mm², h = 500 mm):
 *   k = V·L/(A·h·t) = 250 000·100/(1000·500·60) = 0.8333 mm/s
 *     = 8.333e-04 m/s = 0.08333 cm/s — coarse sand band (Das 2010, Table 7.1)
 *
 */
export const PERMEABILITY_CONSTANT_HEAD_EXAMPLE: WorkedExample = {
  title: "Permeability — constant-head test (BS 1377-5)",
  summary:
    "Hydraulic conductivity from a constant-head test by Darcy's law: the volume of water collected in the timed interval, through a specimen of known length and area, under a steady head difference. The result sits in the clean-sand band of the indicative typical-material ranges.",
  status: "ok",
  inputs: [
    { label: "Volume collected V", value: "250 cm³" },
    { label: "Elapsed time t", value: "60 s" },
    { label: "Specimen length L", value: "100 mm" },
    { label: "Specimen area A", value: "1000 mm²" },
    { label: "Head difference h", value: "500 mm" },
  ],
  parameters: [
    { symbol: "V", name: "Volume of water collected", value: "250", unit: "cm³", role: "given" },
    { symbol: "L", name: "Specimen length", value: "100", unit: "mm", role: "given" },
    { symbol: "A", name: "Specimen cross-sectional area", value: "1000", unit: "mm²", role: "given" },
    { symbol: "h", name: "Constant head difference", value: "500", unit: "mm", role: "given" },
    { symbol: "t", name: "Elapsed time", value: "60", unit: "s", role: "given" },
    { symbol: "k", name: "Hydraulic conductivity — coarse sand (typical of coarse sands)", value: "8.333e-04", unit: "m/s", role: "derived" },
  ],
  results: [
    { key: "k", symbol: "k", label: "Hydraulic conductivity k", value: 0.0008333, unit: "m/s", classification: "result" },
    { key: "k_cm_s", symbol: "k", label: "Hydraulic conductivity k", value: 0.08333, unit: "cm/s", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS 1377-5 — the standard governs how the test is run",
    "laminar flow through a saturated specimen (Darcy's law) — the test is only valid while flow stays laminar",
    "the specimen is fully saturated and the flow is steady (constant-head) or quasi-steady (falling-head) over the timed interval",
  ],
  steps: [
    {
      label: "Hydraulic conductivity — constant head (Darcy's law)",
      expression: "k = \\dfrac{V\\,L}{A\\,h\\,t}",
      substituted: "k = (250 cm³ = 250000 mm³)·100 / (1000·500·60) = 0.8333 mm/s = 8.333e-04 m/s",
      value: 0.0008333,
      unit: "m/s",
      formulaId: "perm_const_head",
      citation: "BS 1377-5",
    },
    {
      label: "Typical-material band (indicative guidance)",
      expression: "k\\ \\text{band}",
      substituted: "k = 8.333e-04 m/s (8.333e-02 cm/s) — coarse sand (typical of coarse sands)",
      value: 0.0008333,
      unit: "m/s",
      formulaId: "perm_const_head",
      citation: "BS 1377-5",
      note: "Indicative textbook band, not a classification — the value itself is the result.",
    },
  ],
  checks: [
    { name: "k_positive", passed: true, detail: "hydraulic conductivity must be positive (got 8.333e-04 m/s)" },
  ],
  provenance: {
    moduleKey: "geotech.permeability",
    moduleVersion: "0.1.0",
    formulaId: "perm_const_head",
    formulaLatex: "k = \\dfrac{V\\,L}{A\\,h\\,t}",
    standard: "BS 1377-5",
  },
  plot: {
    kind: "permeability_test",
    mode: "constant_head",
    kMs: 0.0008333333333333334,
    kCmS: 0.08333333333333334,
    band: "coarse sand (typical of coarse sands)",
    lengthMm: 100.0,
    areaMm2: 1000.0,
    diameterMm: 35.7,
    timeS: 60.0,
    volumeCm3: 250.0,
    headMm: 500.0,
    standpipeAreaMm2: null,
    standpipeDiameterMm: null,
    h1Mm: null,
    h2Mm: null,
    d10Mm: null,
    hazenC: null
  },
};

/**
 * Verifiable example: permeability by the falling-head test (module
 * geotech.permeability, mode "falling_head", BS 1377-5). Every value
 * below is copied from the engine's golden test.
 *
 * Golden falling head (a = 100 mm², A = 1000 mm², L = 100 mm,
 * t = 300 s, h1 = 800 mm, h2 = 400 mm):
 *   k = (a·L/(A·t))·ln(h1/h2) = (100·100/(1000·300))·ln 2
 *     = 0.023105 mm/s = 2.310e-05 m/s = 0.002310 cm/s — fine sand band (Das 2010, Table 7.1)
 */
export const PERMEABILITY_FALLING_HEAD_EXAMPLE: WorkedExample = {
  title: "Permeability — falling-head test (BS 1377-5)",
  summary:
    "Hydraulic conductivity from a falling-head test: the head in the standpipe falls from h1 to h2 in the timed interval through a specimen of known length and area. The falling-head test suits the less permeable soils a constant-head test cannot measure — this specimen still sits in the clean-sand band.",
  status: "ok",
  inputs: [
    { label: "Standpipe area a", value: "100 mm²" },
    { label: "Specimen area A", value: "1000 mm²" },
    { label: "Specimen length L", value: "100 mm" },
    { label: "Elapsed time t", value: "300 s" },
    { label: "Head at start h1", value: "800 mm" },
    { label: "Head at end h2", value: "400 mm" },
  ],
  parameters: [
    { symbol: "a", name: "Standpipe cross-sectional area", value: "100", unit: "mm²", role: "given" },
    { symbol: "L", name: "Specimen length", value: "100", unit: "mm", role: "given" },
    { symbol: "A", name: "Specimen cross-sectional area", value: "1000", unit: "mm²", role: "given" },
    { symbol: "t", name: "Elapsed time", value: "300", unit: "s", role: "given" },
    { symbol: "h_1", name: "Standpipe head at start", value: "800", unit: "mm", role: "given" },
    { symbol: "h_2", name: "Standpipe head at end", value: "400", unit: "mm", role: "given" },
    { symbol: "k", name: "Hydraulic conductivity — fine sand (typical of fine sands)", value: "2.310e-05", unit: "m/s", role: "derived" },
  ],
  results: [
    { key: "k", symbol: "k", label: "Hydraulic conductivity k", value: 0.000023105, unit: "m/s", classification: "result" },
    { key: "k_cm_s", symbol: "k", label: "Hydraulic conductivity k", value: 0.0023105, unit: "cm/s", classification: "result" },
  ],
  assumptions: [
    "test procedure to BS 1377-5 — the standard governs how the test is run",
    "laminar flow through a saturated specimen (Darcy's law) — the test is only valid while flow stays laminar",
    "the specimen is fully saturated and the flow is steady (constant-head) or quasi-steady (falling-head) over the timed interval",
  ],
  steps: [
    {
      label: "Hydraulic conductivity — falling head",
      expression: "k = \\dfrac{a\\,L}{A\\,t} \\cdot \\ln\\!\\left(\\dfrac{h_1}{h_2}\\right)",
      substituted: "k = (100·100/(1000·300))·ln(800/400) = 0.023105 mm/s = 2.310e-05 m/s",
      value: 0.000023105,
      unit: "m/s",
      formulaId: "perm_falling_head",
      citation: "BS 1377-5",
    },
    {
      label: "Typical-material band (indicative guidance)",
      expression: "k\\ \\text{band}",
      substituted: "k = 2.310e-05 m/s (2.310e-03 cm/s) — fine sand (typical of fine sands)",
      value: 0.000023105,
      unit: "m/s",
      formulaId: "perm_falling_head",
      citation: "BS 1377-5",
      note: "Indicative textbook band, not a classification — the value itself is the result.",
    },
  ],
  checks: [
    { name: "k_positive", passed: true, detail: "hydraulic conductivity must be positive (got 2.310e-05 m/s)" },
  ],
  provenance: {
    moduleKey: "geotech.permeability",
    moduleVersion: "0.1.0",
    formulaId: "perm_falling_head",
    formulaLatex: "k = \\dfrac{a\\,L}{A\\,t} \\cdot \\ln\\!\\left(\\dfrac{h_1}{h_2}\\right)",
    standard: "BS 1377-5",
  },
  plot: {
    kind: "permeability_test",
    mode: "falling_head",
    kMs: 2.310490601866484e-05,
    kCmS: 0.0023104906018664843,
    band: "fine sand (typical of fine sands)",
    lengthMm: 100.0,
    areaMm2: 1000.0,
    diameterMm: 35.7,
    timeS: 300.0,
    volumeCm3: null,
    headMm: null,
    standpipeAreaMm2: 100.0,
    standpipeDiameterMm: 11.3,
    h1Mm: 800.0,
    h2Mm: 400.0,
    d10Mm: null,
    hazenC: null
  },
};

/**
 * Verifiable example: the Hazen estimate of permeability (module
 * geotech.permeability, mode "hazen"). Every value below is copied
 * from the engine's golden test.
 *
 * Golden Hazen (D10 = 0.2 mm, C = 100):
 *   D10 = 0.02 cm;  k ≈ C·D10² = 100·0.02² = 0.04 cm/s = 4.0e-04 m/s
 *   — an ESTIMATE for clean, fairly uniform sands only (D10 0.1–3.0 mm),
 *   not a measured permeability.
 */
export const PERMEABILITY_HAZEN_EXAMPLE: WorkedExample = {
  title: "Permeability — Hazen estimate from D10 (estimate, not a test)",
  summary:
    "Hazen's estimate of hydraulic conductivity from the effective grain size of the grading curve: k ≈ C·D10². It is an estimate, not a test — it applies only to clean, fairly uniform sands with D10 between 0.1 and 3.0 mm, and a head test confirms it where the value matters.",
  status: "ok",
  inputs: [
    { label: "Effective grain size D10", value: "0.2 mm" },
    { label: "Hazen coefficient C", value: "100" },
  ],
  parameters: [
    { symbol: "D_{10}", name: "Effective grain size", value: "0.2", unit: "mm", role: "given" },
    { symbol: "C", name: "Hazen coefficient", value: "100", unit: "", role: "given" },
    { symbol: "k", name: "Hydraulic conductivity — coarse sand (typical of coarse sands)", value: "4.000e-04", unit: "m/s", role: "derived" },
  ],
  results: [
    { key: "k", symbol: "k", label: "Hydraulic conductivity k (Hazen estimate)", value: 0.0004, unit: "m/s", classification: "result" },
    { key: "k_cm_s", symbol: "k", label: "Hydraulic conductivity k (Hazen estimate)", value: 0.04, unit: "cm/s", classification: "result" },
  ],
  assumptions: [
    "Hazen estimate from the grading curve — an estimate, not a laboratory test (Hazen 1892)",
    "applies only to clean, fairly uniform sands with D10 = 0.1–3.0 mm",
  ],
  steps: [
    {
      label: "Hydraulic conductivity — Hazen estimate (ESTIMATE, not a test)",
      expression: "k \\approx C \\cdot D_{10}^{2}",
      substituted: "k ≈ 100·(0.02 cm)² = 0.0400 cm/s = 4.000e-04 m/s  (ESTIMATE — clean, fairly uniform sands only, D10 = 0.1–3.0 mm)",
      value: 0.0004,
      unit: "m/s",
      formulaId: "perm_hazen",
      citation: "Hazen (1892)",
      note: "ESTIMATE from the grading curve, not a measured permeability — confirm with a head test where the value matters.",
    },
    {
      label: "Typical-material band (indicative guidance)",
      expression: "k\\ \\text{band}",
      substituted: "k = 4.000e-04 m/s (4.000e-02 cm/s) — coarse sand (typical of coarse sands)",
      value: 0.0004,
      unit: "m/s",
      formulaId: "perm_hazen",
      citation: "BS 1377-5",
      note: "Indicative textbook band, not a classification — the value itself is the result.",
    },
  ],
  checks: [
    { name: "hazen_range", passed: true, detail: "the Hazen estimate is stated for clean sands with D10 = 0.1–3.0 mm (got 0.2 mm)" },
    { name: "k_positive", passed: true, detail: "hydraulic conductivity must be positive (got 4.000e-04 m/s)" },
  ],
  provenance: {
    moduleKey: "geotech.permeability",
    moduleVersion: "0.1.0",
    formulaId: "perm_hazen",
    formulaLatex: "k \\approx C \\cdot D_{10}^{2}",
    standard: "BS 1377-5",
  },
  plot: {
    kind: "permeability_test",
    mode: "hazen",
    kMs: 0.0004,
    kCmS: 0.04,
    band: "coarse sand (typical of coarse sands)",
    lengthMm: null,
    areaMm2: null,
    diameterMm: null,
    timeS: null,
    volumeCm3: null,
    headMm: null,
    standpipeAreaMm2: null,
    standpipeDiameterMm: null,
    h1Mm: null,
    h2Mm: null,
    d10Mm: 0.2,
    hazenC: 100.0
  },
};
