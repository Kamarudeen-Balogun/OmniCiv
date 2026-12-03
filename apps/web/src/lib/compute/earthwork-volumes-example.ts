import type { WorkedExample } from "./types";

/**
 * Verifiable example: cut and fill volumes for one 50 m segment
 * (module general.earthwork_volumes). Every value below is copied from
 * the engine's golden test (services/compute/tests/test_earthwork_volumes.py)
 * so the fallback shows exactly what the live engine returns for the same
 * sections.
 *
 * Golden segment (L = 50 m; cut areas 12 / 16 mid / 18 m²;
 * fill areas 3 / 2.5 mid / 1 m²):
 *   end-area: cut 50 × (12 + 18)/2 = 750.00 m³; fill 50 × (3 + 1)/2 = 100.00 m³;
 *       net 650.00 m³ (net cut)
 *   prismoidal: cut 50/6 × (12 + 4×16 + 18) = 783.33 m³;
 *       fill 50/6 × (3 + 4×2.5 + 1) = 116.67 m³; net 666.67 m³.
 * The prismoidal cut is larger because the mid-section (16 m²) is bigger
 * than the mean of the ends (15 m²) — the end-area rule, which assumes a
 * linear variation, understates it.
 *
 * The example carries the earthwork-volumes plots (per-segment + totals bars),
 * generated from the same engine run as the numbers above.
 */
export const EARTHWORK_VOLUMES_EXAMPLE: WorkedExample = {
  title: "Earthwork volumes — end-area and prismoidal",
  summary:
    "Cut and fill volumes for a 50 m segment between two cross-sections, by both rules: the end-area rule gives 750.00 m³ of cut and 100.00 m³ of fill (net 650.00 m³ cut), while the prismoidal rule — which uses the mid-section areas — gives 783.33 m³ of cut and 116.67 m³ of fill (net 666.67 m³ cut). The prismoidal cut is larger because the mid-section is bigger than the mean of the ends.",
  status: "ok",
  inputs: [
    { label: "Segment length L", value: "50 m" },
    { label: "Cut areas (start / mid / end)", value: "12 / 16 / 18 m²" },
    { label: "Fill areas (start / mid / end)", value: "3 / 2.5 / 1 m²" },
  ],
  parameters: [
    { symbol: "n", name: "Number of segments", value: "1", unit: "", role: "given" },
    { symbol: "V_{cut,EA}", name: "Cut volume, average end area", value: "750", unit: "m³", role: "derived" },
    { symbol: "V_{fill,EA}", name: "Fill volume, average end area", value: "100", unit: "m³", role: "derived" },
    { symbol: "V_{net,EA}", name: "Net volume, average end area (positive = net cut)", value: "650", unit: "m³", role: "derived" },
    { symbol: "V_{cut,P}", name: "Cut volume, prismoidal", value: "783.33", unit: "m³", role: "derived" },
    { symbol: "V_{fill,P}", name: "Fill volume, prismoidal", value: "116.67", unit: "m³", role: "derived" },
    { symbol: "V_{net,P}", name: "Net volume, prismoidal (positive = net cut)", value: "666.67", unit: "m³", role: "derived" },
  ],
  results: [
    { key: "cut_end_area_m3", symbol: "V_{cut,EA}", label: "Cut volume, average end area", value: 750.0, unit: "m³", classification: "result" },
    { key: "fill_end_area_m3", symbol: "V_{fill,EA}", label: "Fill volume, average end area", value: 100.0, unit: "m³", classification: "result" },
    { key: "net_end_area_m3", symbol: "V_{net,EA}", label: "Net volume, average end area", value: 650.0, unit: "m³", classification: "result" },
    { key: "cut_prismoidal_m3", symbol: "V_{cut,P}", label: "Cut volume, prismoidal", value: 783.33, unit: "m³", classification: "result" },
    { key: "fill_prismoidal_m3", symbol: "V_{fill,P}", label: "Fill volume, prismoidal", value: 116.67, unit: "m³", classification: "result" },
    { key: "net_prismoidal_m3", symbol: "V_{net,P}", label: "Net volume, prismoidal", value: 666.67, unit: "m³", classification: "result" },
  ],
  assumptions: [
    "cross-section areas are given (measured or computed from the sections); this module does not compute areas from offsets",
    "the end-area rule assumes the area varies linearly between sections; the prismoidal rule is exact for a prismoid",
    "cut and fill are kept separate throughout — a section can carry both, and they are never netted inside a segment",
  ],
  steps: [
    {
      label: "Segment 1 — average end area (L = 50 m)",
      expression: "V = L\\,\\frac{A_1 + A_2}{2}",
      substituted: "cut: 50 × (12 + 18)/2 = 750 m³; fill: 50 × (3 + 1)/2 = 100 m³",
      value: 750.0,
      unit: "m³",
      formulaId: "earthwork_end_area",
      citation: "End-area / prismoidal rules",
    },
    {
      label: "Segment 1 — prismoidal (L = 50 m)",
      expression: "V = \\frac{L}{6}\\left(A_1 + 4A_m + A_2\\right)",
      substituted: "cut: 50/6 × (12 + 4 × 16 + 18) = 783.33 m³; fill: 50/6 × (3 + 4 × 2.5 + 1) = 116.67 m³",
      value: 783.33,
      unit: "m³",
      formulaId: "earthwork_prismoidal",
      citation: "End-area / prismoidal rules",
      note: "The prismoidal rule is exact for a prismoid; the end-area rule assumes the area varies linearly.",
    },
    {
      label: "Totals and net (cut − fill)",
      expression: "V_{net} = V_{cut} - V_{fill}",
      substituted: "end-area: cut 750 − fill 100 = 650 m³ (net cut); prismoidal: cut 783.33 − fill 116.67 = 666.67 m³ (net cut)",
      value: 650.0,
      unit: "m³",
      formulaId: "earthwork_net",
      citation: "End-area / prismoidal rules",
    },
  ],
  plot: {
    "kind": "earthwork_volumes",
    "segments": [
      {
        "index": 1,
        "lengthM": 50,
        "cutEa": 750,
        "fillEa": 100,
        "cutPr": 783.33,
        "fillPr": 116.67
      }
    ],
    "cutEa": 750,
    "fillEa": 100,
    "netEa": 650,
    "cutPr": 783.33,
    "fillPr": 116.67,
    "netPr": 666.67,
    "prismoidalPartial": false
  },
  checks: [
    { name: "volumes_non_negative", passed: true, detail: "every volume is non-negative — cut and fill are kept separate, never netted inside a segment" },
    { name: "net_matches_totals", passed: true, detail: "each net is exactly its cut minus its fill" },
  ],
  provenance: {
    moduleKey: "general.earthwork_volumes",
    moduleVersion: "0.1.0",
    formulaId: "earthwork_end_area",
    formulaLatex: "V = L\\,\\frac{A_1 + A_2}{2}",
    standard: "End-area / prismoidal rules",
  },
};
