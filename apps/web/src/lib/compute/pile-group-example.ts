import type { WorkedExample } from "./types";

/**
 * Verifiable example: pile group — individual piles versus block failure
 * (module geotech.pile_group, Das — Geotechnical Engineering).
 * Every value below is copied from the engine's golden test
 * (services/compute/tests/test_pile_group.py) so the fallback shows
 * exactly what the live engine returns for the same group.
 *
 * Golden group (3 × 3 = 9 piles, spacing s = 1.8 m (3D), D = 0.6 m,
 * L = 15 m; single-pile Q_u = 1,391.1 kN, f_s = 42 kPa, q_b = 720 kPa
 * — the single-pile lesson's own engine numbers on the same clay):
 *   B          = 2 × 1.8 + 0.6 = 4.2 m
 *   Q_u,ind    = 9 × 1,391.1 = 12,519.9 kN
 *   Q_s,block  = (4 × 4.2) × 15 × 42 = 10,584 kN
 *   Q_b,block  = 4.2² × 720 = 12,700.8 kN
 *   Q_u,block  = 10,584 + 12,700.8 = 23,284.8 kN
 *   Q_u,group  = min(12,519.9, 23,284.8) = 12,519.9 kN
 *
 * Against the hand example it replaces: identical numbers. The
 * single-pile capacity and the unit resistances are GIVEN from the
 * single-pile calculation — this module compares the group modes, it
 * does not re-derive them from c_u.
 */
export const PILE_GROUP_ENGINE_EXAMPLE: WorkedExample = {
  title: "Pile group — individual piles versus block failure",
  summary:
    "Nine of the worked piles in a 3 × 3 group at 1.8 m spacing: nine individuals give 12,519.9 kN, the block gives 23,284.8 kN — the individuals govern, so the group capacity is 12,519.9 kN. Engine-computed (module geotech.pile_group).",
  status: "ok",
  inputs: [
    { label: "Group", value: "3 × 3 = 9 piles, spacing s = 1.8 m (3D)" },
    { label: "Single pile", value: "Q_u = 1,391.1 kN (from the single-pile lesson)" },
    { label: "Soil", value: "Clay, c_u = 60 kPa average, 80 kPa at the base; f_s = 42 kPa; q_b = 720 kPa" },
  ],
  parameters: [
    { symbol: "n", name: "Number of piles", value: "9", unit: "", role: "given" },
    { symbol: "s", name: "Pile spacing", value: "1.8", unit: "m", role: "given" },
    { symbol: "D", name: "Pile diameter", value: "0.6", unit: "m", role: "given" },
    { symbol: "L", name: "Pile length", value: "15", unit: "m", role: "given" },
    { symbol: "Q_u", name: "Single-pile ultimate capacity", value: "1391.1", unit: "kN", role: "given" },
    { symbol: "f_s", name: "Unit shaft friction", value: "42", unit: "kPa", role: "given" },
    { symbol: "q_b", name: "End-bearing pressure", value: "720", unit: "kPa", role: "given" },
    { symbol: "B_x", name: "Block width", value: "4.2", unit: "m", role: "derived" },
    { symbol: "B_y", name: "Block length", value: "4.2", unit: "m", role: "derived" },
    { symbol: "P", name: "Block perimeter", value: "16.8", unit: "m", role: "derived" },
    { symbol: "A_b", name: "Block base area", value: "17.64", unit: "m²", role: "derived" },
    { symbol: "Q_{u,ind}", name: "Sum of individual capacities", value: "12519.9", unit: "kN", role: "derived" },
    { symbol: "Q_{u,block}", name: "Block-failure capacity", value: "23284.8", unit: "kN", role: "derived" },
    { symbol: "Q_{u,group}", name: "Group capacity", value: "12519.9", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "block_width", symbol: "B_x", label: "Block width", value: 4.2, unit: "m", classification: "intermediate" },
    { key: "block_length", symbol: "B_y", label: "Block length", value: 4.2, unit: "m", classification: "intermediate" },
    { key: "Qu_ind", symbol: "Q_{u,ind}", label: "Sum of individual capacities", value: 12519.9, unit: "kN", classification: "result" },
    { key: "Qs_block", symbol: "Q_{s,block}", label: "Block shaft resistance", value: 10584, unit: "kN", classification: "intermediate" },
    { key: "Qb_block", symbol: "Q_{b,block}", label: "Block base resistance", value: 12700.8, unit: "kN", classification: "intermediate" },
    { key: "Qu_block", symbol: "Q_{u,block}", label: "Block-failure capacity", value: 23284.8, unit: "kN", classification: "result" },
    { key: "Qu_group", symbol: "Q_{u,group}", label: "Group capacity", value: 12519.9, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "the single-pile capacity Q_u and the unit resistances f_s and q_b are GIVEN from the single-pile calculation — this module compares the group modes, it does not re-derive them from c_u",
    "block width = (count − 1) spacings + 1 diameter each way; the block fails as one big pile with the group's outer perimeter",
    "spacing 3D is the usual minimum — closer piles overlap their stress bulbs and lose efficiency",
    "the group capacity is the smaller of the individual sum and the block capacity",
  ],
  steps: [
    {
      label: "Sum of individual capacities",
      expression: "Q_{u,ind} = n\\,Q_u",
      substituted: "9 × 1,391.1 = 12,519.9 kN",
      value: 12519.9,
      unit: "kN",
      formulaId: "group-individual",
      citation: "Das — Geotechnical Engineering",
      note: "The piles acting alone — the optimistic bound, true only if the piles do not interfere.",
    },
    {
      label: "Block shaft resistance",
      expression: "Q_{s,block} = P\\,L\\,f_s",
      substituted: "P = 2 × (4.2 + 4.2) = 16.8 m;  Q_s,block = 16.8 × 15 × 42 = 10,584.0 kN",
      value: 10584,
      unit: "kN",
      formulaId: "group-block-shaft",
      citation: "Das — Geotechnical Engineering",
      note: "The block's shaft is its outer perimeter — times the length times the same unit friction.",
    },
    {
      label: "Block base resistance",
      expression: "Q_{b,block} = B_x\\,B_y\\,q_b",
      substituted: "4.2 × 4.2 × 720 = 12,700.8 kN",
      value: 12700.8,
      unit: "kN",
      formulaId: "group-block-base",
      citation: "Das — Geotechnical Engineering",
      note: "The block's base is the group's whole footprint — far bigger than the individual pile bases put together.",
    },
    {
      label: "Block-failure capacity",
      expression: "Q_{u,block} = Q_{s,block} + Q_{b,block}",
      substituted: "10,584.0 + 12,700.8 = 23,284.8 kN",
      value: 23284.8,
      unit: "kN",
      formulaId: "group-block-total",
      citation: "Das — Geotechnical Engineering",
      note: "The soil block failing as one: a big perimeter and a big base, so a big number.",
    },
    {
      label: "Group capacity",
      expression: "Q_{u,group} = \\min(Q_{u,ind},\\,Q_{u,block})",
      substituted: "min(12,519.9, 23,284.8) = 12,519.9 kN — the individuals govern",
      value: 12519.9,
      unit: "kN",
      formulaId: "group-governs",
      citation: "Das — Geotechnical Engineering",
      note: "The group is as weak as its weakest failure mode. Here the individuals govern; in a tighter group or a weaker clay, the block can govern instead — both must always be checked.",
    },
  ],
  checks: [
    {
      name: "both_modes_checked",
      passed: true,
      detail: "Individual 12,519.9 kN vs block 23,284.8 kN — the group capacity is the smaller, 12,519.9 kN.",
    },
  ],
  provenance: {
    moduleKey: "geotech.pile_group",
    moduleVersion: "0.1.0",
    formulaId: "group-governs",
    formulaLatex: "Q_{u,group} = \\min(Q_{u,ind},\\,Q_{u,block})",
    standard: "Das — Geotechnical Engineering",
  },
  plot: {
    kind: "pile_group",
    rows: 3,
    cols: 3,
    n: 9,
    spacing: 1.8,
    D: 0.6,
    L: 15.0,
    Bx: 4.2,
    By: 4.2,
    QuSingle: 1391.1,
    QuInd: 12519.9,
    QsBlock: 10584.0,
    QbBlock: 12700.8,
    QuBlock: 23284.8,
    QuGroup: 12519.9,
    governs: "individual",
    fs: 42.0,
    qb: 720.0
  },
};
