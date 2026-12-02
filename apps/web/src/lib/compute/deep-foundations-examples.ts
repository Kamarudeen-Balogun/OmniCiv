import type { WorkedExample } from "./types";

/**
 * Hand-verified worked examples for the deep-foundations course.
 *
 * There is no engine module for pile capacity or pile groups, so these
 * are worked by hand — every number below was checked by hand against
 * the stated inputs (and re-checked with a calculator before authoring).
 * Each example says so in its summary, its assumptions and its
 * provenance: they are teaching calculations, not engine runs. The
 * shallow-footing contrast in the first lesson reuses the engine's own
 * BEARING_CAPACITY_EXAMPLE instead.
 */

export const PILE_EXAMPLE: WorkedExample = {
  title: "Single bored pile in clay — shaft plus end bearing",
  summary:
    "A 0.6 m diameter, 15 m long bored pile in clay: shaft friction gives 1,187.5 kN, end bearing 203.6 kN, ultimate capacity 1,391.1 kN — 556.4 kN allowable at a factor of safety of 2.5. Hand-verified — checked by hand against the stated inputs; not an engine run.",
  status: "ok",
  inputs: [
    { label: "Pile", value: "Bored, D = 0.6 m, L = 15 m" },
    { label: "Soil", value: "Clay, average c_u = 60 kPa along the shaft, c_u = 80 kPa at the base" },
    { label: "Adhesion factor α", value: "0.7 (bored pile in stiff clay)" },
    { label: "End-bearing factor N_c", value: "9 (deep foundation)" },
    { label: "Factor of safety", value: "2.5" },
  ],
  parameters: [
    { symbol: "D", name: "Pile diameter", value: "0.6", unit: "m", role: "given" },
    { symbol: "L", name: "Pile length", value: "15", unit: "m", role: "given" },
    { symbol: "c_u", name: "Undrained shear strength (shaft average)", value: "60", unit: "kPa", role: "given" },
    { symbol: "Q_s", name: "Shaft resistance", value: "1187.5", unit: "kN", role: "derived" },
    { symbol: "Q_b", name: "End-bearing resistance", value: "203.6", unit: "kN", role: "derived" },
    { symbol: "Q_u", name: "Ultimate capacity", value: "1391.1", unit: "kN", role: "derived" },
    { symbol: "Q_a", name: "Allowable capacity", value: "556.4", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Qs", symbol: "Q_s", label: "Shaft resistance", value: 1187.5, unit: "kN", classification: "result" },
    { key: "Qb", symbol: "Q_b", label: "End-bearing resistance", value: 203.6, unit: "kN", classification: "result" },
    { key: "Qu", symbol: "Q_u", label: "Ultimate capacity", value: 1391.1, unit: "kN", classification: "result" },
    { key: "Qa", symbol: "Q_a", label: "Allowable capacity", value: 556.4, unit: "kN", classification: "result" },
  ],
  assumptions: [
    "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
    "Undrained (short-term) conditions in clay: the α-method for shaft friction, N_c = 9 for end bearing.",
    "The pile is bored (not driven), so α = 0.7; a driven pile in the same clay would take a higher α.",
    "No negative skin friction, no group effects — the single pile, alone.",
  ],
  steps: [
    {
      label: "Shaft surface area",
      expression: "A_s = \\pi\\,D\\,L",
      substituted: "π × 0.6 × 15 = 28.27 m²",
      value: 28.27,
      unit: "m²",
      formulaId: "pile-shaft-area",
      note: "The area the clay grips — longer or fatter piles grip more.",
    },
    {
      label: "Unit shaft friction (α-method)",
      expression: "f_s = \\alpha\\,c_u",
      substituted: "0.7 × 60 = 42 kPa",
      value: 42,
      unit: "kPa",
      formulaId: "pile-shaft-friction",
      note: "α is less than 1 because the clay remoulds against the pile wall and never grips with its full strength.",
    },
    {
      label: "Shaft resistance",
      expression: "Q_s = f_s\\,A_s",
      substituted: "42 × 28.27 = 1,187.5 kN",
      value: 1187.5,
      unit: "kN",
      formulaId: "pile-shaft-resistance",
      note: "85% of the pile's capacity comes from the shaft — for a long pile in clay, friction does the work.",
    },
    {
      label: "End-bearing pressure",
      expression: "q_b = N_c\\,c_u",
      substituted: "9 × 80 = 720 kPa",
      value: 720,
      unit: "kPa",
      formulaId: "pile-end-pressure",
      note: "N_c = 9 is the deep-foundation value — far above the shallow-footing N_c, because the soil at depth is confined.",
    },
    {
      label: "End-bearing resistance",
      expression: "Q_b = q_b\\,A_b",
      substituted: "720 × (π × 0.6² ÷ 4) = 720 × 0.2827 = 203.6 kN",
      value: 203.6,
      unit: "kN",
      formulaId: "pile-end-resistance",
      note: "Only 15% of the capacity — the base is small. End bearing matters most for short piles and piles founded on rock.",
    },
    {
      label: "Ultimate capacity",
      expression: "Q_u = Q_s + Q_b",
      substituted: "1,187.5 + 203.6 = 1,391.1 kN",
      value: 1391.1,
      unit: "kN",
      formulaId: "pile-ultimate",
      note: "Shaft plus base — the two mechanisms add, because they mobilise at different settlements and the sum is the standard design model.",
    },
    {
      label: "Allowable capacity",
      expression: "Q_a = \\frac{Q_u}{FS}",
      substituted: "1,391.1 ÷ 2.5 = 556.4 kN",
      value: 556.4,
      unit: "kN",
      formulaId: "pile-allowable",
      note: "The factor of safety covers the soil's variability, the α uncertainty, and the fact that the pile test — if one is done — tests only one pile.",
    },
  ],
  checks: [
    {
      name: "Shaft dominates",
      passed: true,
      detail: "Q_s = 1,187.5 kN is 85% of Q_u — a long friction pile, as expected in clay.",
    },
  ],
  provenance: {
    moduleKey: "hand.deep-foundations",
    moduleVersion: "1.0",
    formulaId: "pile-ultimate",
    formulaLatex: "Q_u = Q_s + Q_b",
    standard: "Hand-verified worked calculation — checked by hand against the stated inputs; not an engine run.",
  },
};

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
