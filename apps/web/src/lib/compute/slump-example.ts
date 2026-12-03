import type { WorkedExample } from "./types";

/**
 * Verifiable example: consistence class of fresh concrete from the slump
 * test (module mat.slump, BS EN 12350-2 test, BS EN 206 classes). Every
 * value below is copied from the engine's golden test
 * (services/compute/tests/test_slump.py) so the fallback shows exactly what
 * the live engine returns for the same measurement.
 *
 * Golden measurement (true slump, specified class S2):
 *   measured slump 75 mm → reported 80 mm (nearest 10 mm, BS EN 12350-2)
 *   80 mm falls in S2 (50–90 mm) → class_no 2, specified S2 met
 *
 * A slump test produces a single measurement, not a computation — the honest
 * computation in this module is the reporting (nearest 10 mm) and the
 * classification against the BS EN 206 table (S1 10–40, S2 50–90,
 * S3 100–150, S4 160–210, S5 ≥ 220 mm). A slump below 10 mm gets no class,
 * and a shear or collapse slump gets no class at all — the test is repeated
 * on a fresh sample.
 *
 * The example carries the slump-test plot (cone before/after + class scale,
 * 2D + 3D), generated from the same engine run as the numbers above.
 */
export const SLUMP_EXAMPLE: WorkedExample = {
  title: "Slump & workability class (BS EN 206)",
  summary:
    "A 75 mm true slump reports as 80 mm (nearest 10 mm, BS EN 12350-2) and classifies as S2 (50–90 mm) under BS EN 206 — the specified class S2 is met. The class is the verdict the standard gives; a slump below 10 mm gets no class, and a shear or collapse slump is refused outright and the test repeated.",
  status: "ok",
  inputs: [
    { label: "Measured slump", value: "75 mm" },
    { label: "Slump type", value: "true" },
    { label: "Specified consistence class", value: "S2" },
  ],
  parameters: [
    { symbol: "s", name: "Measured slump", value: "75", unit: "mm", role: "given" },
    { symbol: "type", name: "Slump type", value: "true", unit: "", role: "given" },
    { symbol: "s_{rep}", name: "Reported slump (nearest 10 mm)", value: "80", unit: "mm", role: "derived" },
    { symbol: "S", name: "Consistence class (BS EN 206)", value: "S2 — medium workability — holds its shape in a trench, needs poker vibration", unit: "", role: "derived" },
    { symbol: "S_{spec}", name: "Specified consistence class", value: "S2", unit: "", role: "given" },
  ],
  results: [
    { key: "slump_measured", symbol: "s", label: "Measured slump", value: 75.0, unit: "mm", classification: "result" },
    { key: "slump_reported", symbol: "s_{rep}", label: "Reported slump", value: 80.0, unit: "mm", classification: "result" },
    { key: "class_no", symbol: "S", label: "Consistence class number", value: 2, unit: "", classification: "result" },
  ],
  assumptions: [
    "the slump is measured to BS EN 12350-2 (300 mm cone, lifted vertically) and reported to the nearest 10 mm",
    "the consistence classes are the BS EN 206 slump classes S1–S5 (S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 mm)",
    "a shear or collapse slump is not a true slump — the test is repeated on a fresh sample and no class is assigned",
    "the descriptive words attached to each class (stiff → flowing) describe the range in plain language; the class itself is the verdict",
  ],
  steps: [
    {
      label: "Reported slump (BS EN 12350-2)",
      expression: "s_{rep} = 10\\cdot\\mathrm{round}\\!\\left(\\dfrac{s}{10}\\right)",
      substituted: "measured 75 mm → reported 80 mm (nearest 10 mm)",
      value: 80.0,
      unit: "mm",
      formulaId: "slump_reported",
      citation: "BS EN 206",
    },
    {
      label: "Consistence class (BS EN 206)",
      expression: "S1\\ 10\\text{–}40,\\quad S2\\ 50\\text{–}90,\\quad S3\\ 100\\text{–}150,\\quad S4\\ 160\\text{–}210,\\quad S5\\ \\ge 220\\ \\mathrm{mm}",
      substituted: "reported 80 mm → S2 (medium workability — holds its shape in a trench, needs poker vibration)",
      value: 2,
      unit: "",
      formulaId: "slump_class",
      citation: "BS EN 206",
    },
    {
      label: "Check against the specified class",
      expression: "s_{rep} \\in S2",
      substituted: "reported 80 mm vs specified S2 (50–90 mm) → met",
      value: 80.0,
      unit: "mm",
      formulaId: "slump_specified_class",
      citation: "BS EN 206",
    },
  ],
  plot: {
    "kind": "slump_test",
    "measured": 75,
    "reported": 80,
    "classLabel": "S2",
    "classNo": 2,
    "specified": "S2",
    "classes": [
      {
        "label": "S1",
        "lo": 10,
        "hi": 40,
        "desc": "stiff — low workability, placed by shovel or vibrating screed, not by pump"
      },
      {
        "label": "S2",
        "lo": 50,
        "hi": 90,
        "desc": "medium workability — holds its shape in a trench, needs poker vibration"
      },
      {
        "label": "S3",
        "lo": 100,
        "hi": 150,
        "desc": "soft — pumps well, the usual class for reinforced foundations, slabs and walls"
      },
      {
        "label": "S4",
        "lo": 160,
        "hi": 210,
        "desc": "very soft — flows readily, for deep sections and congested reinforcement"
      },
      {
        "label": "S5",
        "lo": 220,
        "hi": null,
        "desc": "flowing — self-levelling with minimal vibration"
      }
    ]
  },
  checks: [
    { name: "class_assigned", passed: true, detail: "reported slump 80 mm falls in the S2 range (50–90 mm)" },
    { name: "specified_class_met", passed: true, detail: "reported slump 80 mm must lie in the specified S2 range (50–90 mm)" },
  ],
  provenance: {
    moduleKey: "mat.slump",
    moduleVersion: "0.1.0",
    formulaId: "slump_class",
    formulaLatex: "S1\\ 10\\text{–}40,\\quad S2\\ 50\\text{–}90,\\quad S3\\ 100\\text{–}150,\\quad S4\\ 160\\text{–}210,\\quad S5\\ \\ge 220\\ \\mathrm{mm}",
    standard: "BS EN 206",
  },
};
