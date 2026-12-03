import type { WorkedExample } from "./types";

/**
 * Verifiable example: concrete prism → modulus of rupture, characteristic value
 * and specified-minimum check (module mat.flexural_strength). Every value below
 * is copied from the engine's golden test (services/compute/tests/
 * test_flexural_strength.py) so the fallback shows exactly what the live engine
 * returns for the same inputs.
 *
 * Entered as RAW failure loads — the maximum load each prism carried in the
 * flexure rig — plus the specimen geometry and loading configuration. The engine
 * reduces them to a modulus of rupture, showing every step:
 *
 *   Z   = b·d²/6 = 100·100²/6 = 166 666.67 mm³        (elastic section modulus)
 *   f_r = F·L/(b·d²)                                   (third-point loading)
 *
 * The three loads are chosen so the reduced moduli are exactly 4.50 / 4.95 / 5.40
 * MPa, verifiable by hand:
 *
 *   F = 15.0 / 16.5 / 18.0 kN  →  f_r = 4.50 / 4.95 / 5.40 MPa
 *   f_rm = (4.5+4.95+5.4)/3 = 4.95 MPa
 *   s    = √[((−0.45)²+0²+0.45²)/2] = √0.2025 = 0.45 MPa
 *   f_rk = f_rm − 1.64·s = 4.95 − 0.738 = 4.212 MPa
 *
 * Specified minimum f_r = 4.0 MPa → characteristic 4.212 ≥ 4.0 ⇒ meets.
 */
export const FLEXURAL_STRENGTH_EXAMPLE: WorkedExample = {
  title: "Concrete flexural strength (modulus of rupture)",
  summary:
    "Reduces the raw failure loads of concrete prisms to a modulus of rupture under third-point (four-point) or centre-point (three-point) loading, forms the sample mean and standard deviation, estimates the characteristic value f_rk = f_rm − k·s (k = 1.64 for the 5% fractile), and — when a minimum is specified — reports whether the concrete clears it.",
  status: "ok",
  inputs: [
    { label: "Loading configuration", value: "Third-point (four-point)" },
    { label: "Span L", value: "300 mm" },
    { label: "Prism width b", value: "100 mm" },
    { label: "Prism depth d", value: "100 mm" },
    { label: "Lower-fractile factor k", value: "1.64 (5% fractile, EN 1990)" },
    { label: "Specified minimum f_r", value: "4.0 MPa" },
    { label: "Specimen 1 — failure load", value: "15.0 kN" },
    { label: "Specimen 2 — failure load", value: "16.5 kN" },
    { label: "Specimen 3 — failure load", value: "18.0 kN" },
  ],
  parameters: [
    { symbol: "loading", name: "Loading configuration", value: "third-point (four-point) loading", unit: "", role: "given" },
    { symbol: "L", name: "Span between supports", value: "300", unit: "mm", role: "given" },
    { symbol: "b", name: "Specimen width", value: "100", unit: "mm", role: "given" },
    { symbol: "d", name: "Specimen depth", value: "100", unit: "mm", role: "given" },
    { symbol: "F", name: "Failure load (per specimen)", value: "15, 16.5, 18", unit: "kN", role: "given" },
    { symbol: "k", name: "Lower-fractile factor", value: "1.64", unit: "", role: "given" },
    { symbol: "Z", name: "Section modulus", value: "166666.67", unit: "mm³", role: "derived" },
    { symbol: "f_{r,i}", name: "Modulus of rupture (per specimen)", value: "4.50, 4.95, 5.40", unit: "MPa", role: "derived" },
    { symbol: "f_{rm}", name: "Mean modulus of rupture", value: "4.95", unit: "MPa", role: "derived" },
    { symbol: "s", name: "Standard deviation", value: "0.450", unit: "MPa", role: "derived" },
    { symbol: "f_{rk}", name: "Characteristic modulus of rupture (estimated)", value: "4.21", unit: "MPa", role: "derived" },
    { symbol: "f_{r,spec}", name: "Specified minimum modulus of rupture", value: "4", unit: "MPa", role: "given" },
  ],
  results: [
    { key: "f_rm", symbol: "f_{rm}", label: "Mean modulus of rupture", value: 4.95, unit: "MPa", classification: "result" },
    { key: "f_rk_est", symbol: "f_{rk}", label: "Characteristic modulus of rupture (est.)", value: 4.21, unit: "MPa", classification: "result" },
    { key: "s", symbol: "s", label: "Standard deviation", value: 0.45, unit: "MPa", classification: "intermediate" },
    { key: "f_r_min", symbol: "f_{r,min}", label: "Minimum specimen modulus of rupture", value: 4.5, unit: "MPa", classification: "intermediate" },
  ],
  assumptions: [
    "linear-elastic bending to failure; the modulus of rupture is a nominal extreme-fibre stress, not a true tensile strength",
    "rectangular prism; section modulus Z = b·d²/6 from the nominal cast dimensions",
    "third-point loading assumes the fracture initiates within the middle third (BS EN 12390-5 / ASTM C78)",
    "k = 1.64 gives the 5% lower fractile assuming a normal distribution of results (EN 1990)",
    "loads are the maximum (failure) loads at the standard loading rate",
  ],
  steps: [
    {
      label: "Elastic section modulus",
      expression: "Z = \\dfrac{b\\,d^2}{6}",
      substituted: "Z = (100)·(100)²/6 = 166666.67 mm³",
      value: 166666.67,
      unit: "mm³",
      formulaId: "section_modulus",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Specimen 1: modulus of rupture",
      expression: "f_r = \\dfrac{M}{Z} = \\dfrac{F\\,L}{b\\,d^2}",
      substituted: "M = 15×10³·300/6 = 750000 N·mm;  f_r = 750000/166666.67 = 4.50 MPa",
      value: 4.5,
      unit: "MPa",
      formulaId: "modulus_of_rupture",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Specimen 2: modulus of rupture",
      expression: "f_r = \\dfrac{M}{Z} = \\dfrac{F\\,L}{b\\,d^2}",
      substituted: "M = 16.5×10³·300/6 = 825000 N·mm;  f_r = 825000/166666.67 = 4.95 MPa",
      value: 4.95,
      unit: "MPa",
      formulaId: "modulus_of_rupture",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Specimen 3: modulus of rupture",
      expression: "f_r = \\dfrac{M}{Z} = \\dfrac{F\\,L}{b\\,d^2}",
      substituted: "M = 18×10³·300/6 = 900000 N·mm;  f_r = 900000/166666.67 = 5.40 MPa",
      value: 5.4,
      unit: "MPa",
      formulaId: "modulus_of_rupture",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Mean modulus of rupture",
      expression: "f_{rm} = \\dfrac{1}{n}\\sum_{i=1}^{n} f_{r,i}",
      substituted: "f_rm = (4.5 + 4.95 + 5.4) / 3 = 4.95 MPa",
      value: 4.95,
      unit: "MPa",
      formulaId: "mean_mor",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Sample standard deviation",
      expression: "s = \\sqrt{\\dfrac{\\sum (f_{r,i} - f_{rm})^2}{n - 1}}",
      substituted: "s = √(0.4050 / 2) = 0.450 MPa",
      value: 0.45,
      unit: "MPa",
      formulaId: "std_dev_mor",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Characteristic modulus of rupture (estimated)",
      expression: "f_{rk} = f_{rm} - k\\,s",
      substituted: "f_rk = 4.95 − 1.64×0.450 = 4.21 MPa",
      value: 4.21,
      unit: "MPa",
      formulaId: "characteristic_mor",
      citation: "BS EN 12390-5:2019",
    },
    {
      label: "Acceptance — specified minimum modulus of rupture",
      expression: "f_{rk} \\ge f_{r,spec}",
      substituted: "f_rk = 4.21 ≥ 4 → OK",
      value: 0.21,
      unit: "MPa",
      formulaId: "specified_check",
      citation: "BS EN 12390-5:2019",
    },
  ],
  plot: {
    "kind": "flexural_prism",
    "loading": "third_point",
    "spanMm": 300,
    "widthMm": 100,
    "depthMm": 100,
    "specimens": [
      {
        "loadKn": 15,
        "fR": 4.5
      },
      {
        "loadKn": 16.5,
        "fR": 4.95
      },
      {
        "loadKn": 18,
        "fR": 5.4
      }
    ],
    "fRm": 4.95,
    "fRk": 4.21,
    "s": 0.45,
    "fRMin": 4.5,
    "specified": 4
  },
  checks: [
    { name: "section_modulus_positive", passed: true, detail: "section modulus must be positive" },
    { name: "mor_positive", passed: true, detail: "modulus of rupture must be positive" },
    { name: "f_rk_physical", passed: true, detail: "estimated f_rk within a physical range (0–100 MPa)" },
    { name: "meets_specified", passed: true, detail: "concrete meets the specified minimum f_r = 4 MPa" },
  ],
  provenance: {
    moduleKey: "mat.flexural_strength",
    moduleVersion: "0.1.0",
    formulaId: "modulus_of_rupture",
    formulaLatex: "f_r = \\dfrac{M}{Z} = \\dfrac{F\\,L}{b\\,d^2}",
    standard: "BS EN 12390-5:2019",
  },
};
