import type { WorkedExample } from "./types";

/**
 * Worked examples for the deep-foundations course.
 *
 * The single-pile example is the engine's own output — module
 * geotech.pile_capacity (BS 8004, α-method), imported verbatim from the
 * compute library, so the course teaches the exact numbers the platform
 * computes. Only the pile-group example remains hand-verified: group
 * failure is out of that module's scope (single pile only), so it is
 * still worked by hand — every number below was checked by hand against
 * the stated inputs (and re-checked with a calculator before authoring).
 * Each hand example says so in its summary, its assumptions and its
 * provenance: it is a teaching calculation, not an engine run. The
 * shallow-footing contrast in the first lesson reuses the engine's own
 * BEARING_CAPACITY_EXAMPLE instead. The pad-footing examples are the
 * engine's own output too — module struct.pad_footing (BS 8110 default,
 * with EC2 and ACI variants of the same footing) — and drive the
 * pad-footing lesson.
 */

// Single pile — engine-driven (geotech.pile_capacity, BS 8004).
export { PILE_CAPACITY_EXAMPLE as PILE_EXAMPLE } from "./pile-capacity-example";

// Pad footing — engine-driven (struct.pad_footing, BS 8110 default; EC2/ACI variants).
export {
  PAD_FOOTING_EXAMPLE as PAD_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE as PAD_EC2_EXAMPLE,
  PAD_FOOTING_ACI_EXAMPLE as PAD_ACI_EXAMPLE,
} from "./pad-footing-example";

export const PILE_GROUP_EXAMPLE: WorkedExample = {
  title: "Pile group — individual piles versus block failure",
  summary:
    "Nine of the worked piles in a 3 × 3 group at 1.8 m spacing: nine individuals give 12,519.9 kN, the block gives 23,284.8 kN — the individuals govern, so the group capacity is 12,519.9 kN. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Group", value: "3 × 3 = 9 piles, spacing s = 1.8 m (3D)" },
    { label: "Single pile", value: "Q_u = 1,391.1 kN (from the single-pile lesson)" },
    { label: "Soil", value: "Clay, c_u = 60 kPa average, 80 kPa at the base; f_s = 42 kPa; q_b = 720 kPa" },
  ],
  parameters: [
    { symbol: "n", name: "Number of piles", value: "9", unit: "", role: "given" },
    { symbol: "B", name: "Block width", value: "4.2", unit: "m", role: "derived" },
    { symbol: "Q_{u,ind}", name: "Sum of individual capacities", value: "12519.9", unit: "kN", role: "derived" },
    { symbol: "Q_{u,block}", name: "Block-failure capacity", value: "23284.8", unit: "kN", role: "derived" },
    { symbol: "Q_{u,group}", name: "Group capacity", value: "12519.9", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Qu_ind", symbol: "Q_{u,ind}", label: "Sum of individual capacities", value: 12519.9, unit: "kN", classification: "result" },
    { key: "Qu_block", symbol: "Q_{u,block}", label: "Block-failure capacity", value: 23284.8, unit: "kN", classification: "result" },
    { key: "Qu_group", symbol: "Q_{u,group}", label: "Group capacity", value: 12519.9, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Block width = 2 spacings + 1 diameter (1.8 × 2 + 0.6 = 4.2 m); the block fails as one big pile with the group's outer perimeter.",
    "Spacing 3D is the usual minimum — closer piles overlap their stress bulbs and lose efficiency.",
  ],
  steps: [
    {
      label: "Sum of individual capacities",
      expression: "Q_{u,ind} = n\\,Q_u",
      substituted: "9 × 1,391.1 = 12,519.9 kN",
      value: 12519.9,
      unit: "kN",
      formulaId: "group-individual",
      note: "Nine piles acting alone — the optimistic bound, true only if the piles do not interfere.",
    },
    {
      label: "Block shaft resistance",
      expression: "Q_{s,block} = (4B)\\,L\\,f_s",
      substituted: "(4 × 4.2) × 15 × 42 = 10,584 kN",
      value: 10584,
      unit: "kN",
      formulaId: "group-block-shaft",
      note: "The block's shaft is its outer perimeter — 16.8 m around — times the length times the same unit friction.",
    },
    {
      label: "Block base resistance",
      expression: "Q_{b,block} = B^2\\,q_b",
      substituted: "4.2² × 720 = 12,700.8 kN",
      value: 12700.8,
      unit: "kN",
      formulaId: "group-block-base",
      note: "The block's base is a 4.2 m square — far bigger than nine small pile bases put together.",
    },
    {
      label: "Block-failure capacity",
      expression: "Q_{u,block} = Q_{s,block} + Q_{b,block}",
      substituted: "10,584 + 12,700.8 = 23,284.8 kN",
      value: 23284.8,
      unit: "kN",
      formulaId: "group-block-total",
      note: "The soil block failing as one: a big perimeter and a big base, so a big number.",
    },
    {
      label: "Group capacity",
      expression: "Q_{u,group} = \\min(Q_{u,ind},\\,Q_{u,block})",
      substituted: "min(12,519.9, 23,284.8) = 12,519.9 kN — the individuals govern",
      value: 12519.9,
      unit: "kN",
      formulaId: "group-governs",
      note: "The group is as weak as its weakest failure mode. Here the individuals govern; in a tighter group or a weaker clay, the block can govern instead — both must always be checked.",
    },
  ],
  checks: [
    {
      name: "Both modes checked",
      passed: true,
      detail: "Individual 12,519.9 kN < block 23,284.8 kN — the group capacity is the smaller, 12,519.9 kN.",
    },
  ],
  provenance: {
    moduleKey: "hand.deep-foundations",
    moduleVersion: "1.0",
    formulaId: "group-governs",
    formulaLatex: "Q_{u,group} = \\min(Q_{u,ind},\\,Q_{u,block})",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};
