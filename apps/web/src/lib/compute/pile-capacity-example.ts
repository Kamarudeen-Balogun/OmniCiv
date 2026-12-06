import type { WorkedExample } from "./types";

/**
 * Verifiable example: axial capacity of a single bored pile in clay
 * (module geotech.pile_capacity, BS 8004 — the default). Every value below
 * is copied from the engine's golden test
 * (services/compute/tests/test_pile_capacity.py) so the fallback shows
 * exactly what the live engine returns for the same pile. It is also the
 * deep-foundations course's worked pile, so the lesson's numbers and the
 * engine's numbers are the same numbers.
 *
 * Golden pile (BS 8004, bored, D = 0.6 m, L = 15 m, clay):
 *   c_u = 60 kPa along the shaft, 80 kPa at the base, α = 0.7, N_c = 9,
 *   FS = 2.5, no applied load (capacity only)
 *   A_s = π·0.6·15 = 28.27 m²;  A_b = π·0.6²/4 = 0.2827 m²
 *   f_s = 0.7·60 = 42 kPa → Q_s = 1,187.5 kN (85% of the total)
 *   q_b = 9·80 = 720 kPa → Q_b = 203.6 kN
 *   Q_ult = 1,391.1 kN;  Q_all = 1,391.1/2.5 = 556.4 kN
 */
export const PILE_CAPACITY_EXAMPLE: WorkedExample = {
  title: "Axial pile capacity — single bored pile in clay (BS 8004)",
  summary:
    "A 0.6 m diameter, 15 m long bored pile in clay: shaft friction by the α-method gives 1,187.5 kN, end bearing with N_c = 9 gives 203.6 kN, ultimate capacity 1,391.1 kN — 556.4 kN allowable at a factor of safety of 2.5. A long pile in clay is a friction pile — the shaft does 85% of the work, and making it longer helps far more than making it fatter.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "BS 8004" },
    { label: "Soil model", value: "Undrained clay (α-method)" },
    { label: "Pile", value: "Bored, D = 0.6 m, L = 15 m" },
    { label: "Undrained strength c_u", value: "60 kPa along the shaft, 80 kPa at the base" },
    { label: "Adhesion factor α", value: "0.7 (bored pile in stiff clay)" },
    { label: "End-bearing factor N_c", value: "9 (deep foundation)" },
    { label: "Factor of safety", value: "2.5" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS 8004", unit: "", role: "given" },
    { symbol: "soil", name: "Soil model", value: "undrained clay (α-method)", unit: "", role: "given" },
    { symbol: "D", name: "Pile diameter", value: "0.6", unit: "m", role: "given" },
    { symbol: "L", name: "Pile length", value: "15", unit: "m", role: "given" },
    { symbol: "c_u", name: "Undrained strength, shaft average", value: "60", unit: "kPa", role: "given" },
    { symbol: "c_u", name: "Undrained strength, at the base", value: "80", unit: "kPa", role: "given" },
    { symbol: "\\alpha", name: "Adhesion factor", value: "0.7", unit: "", role: "given" },
    { symbol: "N_c", name: "End-bearing factor", value: "9", unit: "", role: "given" },
    { symbol: "Q_s", name: "Shaft resistance", value: "1187.5", unit: "kN", role: "derived" },
    { symbol: "Q_b", name: "End-bearing resistance", value: "203.6", unit: "kN", role: "derived" },
    { symbol: "Q_u", name: "Ultimate capacity", value: "1391.1", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Qs", symbol: "Q_s", label: "Shaft resistance", value: 1187.5, unit: "kN", classification: "result" },
    { key: "Qb", symbol: "Q_b", label: "End-bearing resistance", value: 203.6, unit: "kN", classification: "result" },
    { key: "Qult", symbol: "Q_u", label: "Ultimate capacity", value: 1391.1, unit: "kN", classification: "result" },
    { key: "Qall", symbol: "Q_a", label: "Allowable capacity", value: 556.4, unit: "kN", classification: "result" },
    { key: "fs", symbol: "f_s", label: "Unit shaft friction", value: 42.0, unit: "kPa", classification: "intermediate" },
    { key: "qb", symbol: "q_b", label: "End-bearing pressure", value: 720.0, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "single pile, axial compression only — no lateral load, no tension, no moment",
    "one homogeneous soil layer along the shaft; the base may use its own strength",
    "undrained (short-term) conditions in clay: the α-method for shaft friction, N_c = 9 for end bearing",
    "α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α — supply the project value",
  ],
  steps: [
    {
      label: "Shaft surface area and base area",
      expression: "A_s = \\pi\\,D\\,L,\\quad A_b = \\dfrac{\\pi\\,D^{2}}{4}",
      substituted: "A_s = π·0.6·15 = 28.27 m²;  A_b = π·0.6²/4 = 0.2827 m²",
      value: 28.27,
      unit: "m²",
      formulaId: "pile_geometry",
      citation: "BS 8004",
    },
    {
      label: "Unit shaft friction (α-method)",
      expression: "f_s = \\alpha\\,c_u",
      substituted: "f_s = 0.7·60.00 = 42.00 kPa",
      value: 42.0,
      unit: "kPa",
      formulaId: "pile_shaft_friction",
      citation: "BS 8004",
      note: "α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α.",
    },
    {
      label: "Shaft resistance",
      expression: "Q_s = f_s\\,A_s",
      substituted: "Q_s = 42.00·28.27 = 1187.5 kN",
      value: 1187.5,
      unit: "kN",
      formulaId: "pile_shaft_resistance",
      citation: "BS 8004",
      note: "85% of the pile's capacity comes from the shaft — for a long pile in clay, friction does the work.",
    },
    {
      label: "End-bearing pressure",
      expression: "q_b = N_c\\,c_u",
      substituted: "q_b = 9·80.00 = 720.00 kPa",
      value: 720.0,
      unit: "kPa",
      formulaId: "pile_end_pressure",
      citation: "BS 8004",
      note: "N_c = 9 is the deep-foundation value — far above the shallow-footing N_c, because the soil at depth is confined.",
    },
    {
      label: "End-bearing resistance",
      expression: "Q_b = q_b\\,A_b",
      substituted: "Q_b = 720.00·0.2827 = 203.6 kN",
      value: 203.6,
      unit: "kN",
      formulaId: "pile_end_resistance",
      citation: "BS 8004",
      note: "Only 15% of the capacity — the base is small. End bearing matters most for short piles and piles founded on rock.",
    },
    {
      label: "Ultimate capacity",
      expression: "Q_u = Q_s + Q_b",
      substituted: "Q_u = 1187.5 + 203.6 = 1391.1 kN",
      value: 1391.1,
      unit: "kN",
      formulaId: "pile_ultimate",
      citation: "BS 8004",
      note: "Shaft plus base — the two mechanisms add, because they mobilise at different settlements and the sum is the standard design model.",
    },
    {
      label: "Allowable capacity",
      expression: "Q_a = \\dfrac{Q_u}{FS}",
      substituted: "Q_a = 1391.1/2.5 = 556.4 kN",
      value: 556.4,
      unit: "kN",
      formulaId: "pile_allowable",
      citation: "BS 8004",
      note: "The factor of safety covers the soil's variability, the α/β uncertainty, and the fact that the pile test — if one is done — tests only one pile.",
    },
  ],
  checks: [],
  provenance: {
    moduleKey: "geotech.pile_capacity",
    moduleVersion: "0.1.0",
    formulaId: "pile_ultimate",
    formulaLatex: "Q_u = Q_s + Q_b",
    standard: "BS 8004; BS 8110-1:1997, §3.11",
  },
  plot: {
    kind: "pile_capacity",
    D: 0.6,
    L: 15.0,
    soil: "clay",
    code: "BS8004",
    Q: null,
    Qs: 1187.5,
    Qb: 203.6,
    Qult: 1391.1,
    allowable: 556.4,
    allowableLabel: "Q_a",
    fs: 42.0,
    qb: 720.0,
    utilisation: null,
    curve: [
      {
        zM: 0.0,
        QsKN: 0.0,
        QbKN: 203.6,
        QultKN: 203.6
      },
      {
        zM: 1.25,
        QsKN: 99.0,
        QbKN: 203.6,
        QultKN: 302.5
      },
      {
        zM: 2.5,
        QsKN: 197.9,
        QbKN: 203.6,
        QultKN: 401.5
      },
      {
        zM: 3.75,
        QsKN: 296.9,
        QbKN: 203.6,
        QultKN: 500.5
      },
      {
        zM: 5.0,
        QsKN: 395.8,
        QbKN: 203.6,
        QultKN: 599.4
      },
      {
        zM: 6.25,
        QsKN: 494.8,
        QbKN: 203.6,
        QultKN: 698.4
      },
      {
        zM: 7.5,
        QsKN: 593.8,
        QbKN: 203.6,
        QultKN: 797.3
      },
      {
        zM: 8.75,
        QsKN: 692.7,
        QbKN: 203.6,
        QultKN: 896.3
      },
      {
        zM: 10.0,
        QsKN: 791.7,
        QbKN: 203.6,
        QultKN: 995.3
      },
      {
        zM: 11.25,
        QsKN: 890.6,
        QbKN: 203.6,
        QultKN: 1094.2
      },
      {
        zM: 12.5,
        QsKN: 989.6,
        QbKN: 203.6,
        QultKN: 1193.2
      },
      {
        zM: 13.75,
        QsKN: 1088.6,
        QbKN: 203.6,
        QultKN: 1292.1
      },
      {
        zM: 15.0,
        QsKN: 1187.5,
        QbKN: 203.6,
        QultKN: 1391.1
      }
    ],
    cap: null
  },
};

/**
 * Verifiable example: the same clay pile to Eurocode 7 (module
 * geotech.pile_capacity, code = "EC7") — BS EN 1997-1 §7, Design
 * Approach 1, Combination 2 (DA1-C2, UK National Annex). The partial
 * factor γ_cu = 1.4 cuts the undrained strengths before the capacity is
 * computed (c_u,d = 42.86 kPa shaft, 57.14 kPa base), the correlation
 * factor ξ = 1.55 (UK NA Table A.NA.10, one ground-test profile) and
 * the total resistance factor γ_t = 2.0 (UK NA Table A.NA.7, bored
 * pile, R4 without explicit SLS verification) and the model factor
 * γ_Rd = 1.4 (UK NA A.3.3.2, for design by calculation) cut the
 * calculated resistance again, giving a design resistance
 * R_c;d = 228.9 kN — against 556.4 kN allowable on the working-stress
 * path. Every value is copied from the engine's golden output.
 */
export const PILE_CAPACITY_EC7_EXAMPLE: WorkedExample = {
  title: "Axial pile capacity — single bored pile in clay (Eurocode 7 §7)",
  summary:
    "The same 0.6 m diameter, 15 m long bored pile in clay, to Eurocode 7 (DA1-C2, UK National Annex): the partial factor γ_cu = 1.4 reduces the undrained strengths first (shaft resistance 848.2 kN, end bearing 145.4 kN, calculated resistance 993.6 kN), then the correlation factor ξ = 1.55 (Table A.NA.10, one ground-test profile), the total resistance factor γ_t = 2.0 (Table A.NA.7, bored pile) and the model factor γ_Rd = 1.4 (UK NA A.3.3.2) give the design resistance R_c;d = 228.9 kN. Shown on the same pile as the BS 8004 example, so the two approaches can be compared side by side.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "EC7 (BS EN 1997-1 §7)" },
    { label: "Soil model", value: "Undrained clay (α-method)" },
    { label: "Pile", value: "Bored, D = 0.6 m, L = 15 m" },
    { label: "Undrained strength c_u", value: "60 kPa along the shaft, 80 kPa at the base" },
    { label: "Adhesion factor α", value: "0.7 (bored pile in stiff clay)" },
    { label: "End-bearing factor N_c", value: "9 (deep foundation)" },
    { label: "Partial factors", value: "γ_cu = 1.4, ξ = 1.55, γ_t = 2.0, γ_Rd = 1.4 (DA1-C2, UK NA)" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "BS EN 1997-1 (Eurocode 7) §7", unit: "", role: "given" },
    { symbol: "soil", name: "Soil model", value: "undrained clay (α-method)", unit: "", role: "given" },
    { symbol: "D", name: "Pile diameter", value: "0.6", unit: "m", role: "given" },
    { symbol: "L", name: "Pile length", value: "15", unit: "m", role: "given" },
    { symbol: "c_u", name: "Undrained strength, shaft average", value: "60", unit: "kPa", role: "given" },
    { symbol: "c_u", name: "Undrained strength, at the base", value: "80", unit: "kPa", role: "given" },
    { symbol: "\\alpha", name: "Adhesion factor", value: "0.7", unit: "", role: "given" },
    { symbol: "N_c", name: "End-bearing factor", value: "9", unit: "", role: "given" },
    { symbol: "Q_s", name: "Shaft resistance (design strengths)", value: "848.2", unit: "kN", role: "derived" },
    { symbol: "Q_b", name: "End-bearing resistance (design strengths)", value: "145.4", unit: "kN", role: "derived" },
    { symbol: "Q_u", name: "Calculated resistance R_c;cal", value: "993.6", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Qs", symbol: "Q_s", label: "Shaft resistance", value: 848.2, unit: "kN", classification: "result" },
    { key: "Qb", symbol: "Q_b", label: "End-bearing resistance", value: 145.4, unit: "kN", classification: "result" },
    { key: "Qult", symbol: "R_{c;cal}", label: "Calculated resistance", value: 993.6, unit: "kN", classification: "result" },
    { key: "R_d", symbol: "R_{c;d}", label: "Design resistance", value: 228.9, unit: "kN", classification: "result" },
    { key: "fs", symbol: "f_s", label: "Unit shaft friction (design)", value: 30.0, unit: "kPa", classification: "intermediate" },
    { key: "qb", symbol: "q_b", label: "End-bearing pressure (design)", value: 514.29, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "single pile, axial compression only — no lateral load, no tension, no moment",
    "one homogeneous soil layer along the shaft; the base may use its own strength",
    "undrained (short-term) conditions in clay: the α-method for shaft friction, N_c = 9 for end bearing",
    "α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α — supply the project value",
    "EC7 Design Approach 1, Combination 2 (DA1-C2, UK National Annex): M2 soil factors (γ_cu 1.4, γ_φ′ 1.25); ξ = 1.55 (Table A.NA.10, one ground-test profile), γ_t = 2 by pile type (Tables A.NA.6–8, R4 without explicit SLS verification) and model factor γ_Rd = 1.4 (UK NA A.3.3.2) unless supplied — γ_Rd = 1.2 applies only when a maintained load test was taken to the calculated, unfactored ultimate load",
  ],
  steps: [
    {
      label: "EC7 design undrained strengths (partial factor)",
      expression: "c_{u,d}=\\dfrac{c_u}{\\gamma_{cu}}",
      substituted: "shaft c_u,d = 60/1.4 = 42.86 kPa;  base c_u,d = 80/1.4 = 57.14 kPa",
      value: 42.86,
      unit: "kPa",
      formulaId: "pile_ec7_partial",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "Shaft surface area and base area",
      expression: "A_s = \\pi\\,D\\,L,\\quad A_b = \\dfrac{\\pi\\,D^{2}}{4}",
      substituted: "A_s = π·0.6·15 = 28.27 m²;  A_b = π·0.6²/4 = 0.2827 m²",
      value: 28.27,
      unit: "m²",
      formulaId: "pile_geometry",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "Unit shaft friction (α-method)",
      expression: "f_s = \\alpha\\,c_u",
      substituted: "f_s = 0.7·42.86 = 30.00 kPa  (design strength c_u,d)",
      value: 30.0,
      unit: "kPa",
      formulaId: "pile_shaft_friction",
      citation: "BS EN 1997-1:2004, §7",
      note: "α = 0.7 is the bored-pile value for stiff clay; a driven pile in the same clay takes a higher α.",
    },
    {
      label: "Shaft resistance",
      expression: "Q_s = f_s\\,A_s",
      substituted: "Q_s = 30.00·28.27 = 848.2 kN",
      value: 848.2,
      unit: "kN",
      formulaId: "pile_shaft_resistance",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "End-bearing pressure",
      expression: "q_b = N_c\\,c_u",
      substituted: "q_b = 9·57.14 = 514.29 kPa  (design strength c_u,d at the base)",
      value: 514.29,
      unit: "kPa",
      formulaId: "pile_end_pressure",
      citation: "BS EN 1997-1:2004, §7",
      note: "N_c = 9 is the deep-foundation value — far above the shallow-footing N_c, because the soil at depth is confined.",
    },
    {
      label: "End-bearing resistance",
      expression: "Q_b = q_b\\,A_b",
      substituted: "Q_b = 514.29·0.2827 = 145.4 kN",
      value: 145.4,
      unit: "kN",
      formulaId: "pile_end_resistance",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "Calculated characteristic resistance (before correlation)",
      expression: "R_{c;cal} = Q_s + Q_b",
      substituted: "R_c;cal = 848.2 + 145.4 = 993.6 kN (on the design strengths)",
      value: 993.6,
      unit: "kN",
      formulaId: "pile_ultimate",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "Characteristic resistance (correlation factor ξ)",
      expression: "R_{c;k}=\\dfrac{R_{c;cal}}{\\xi}",
      substituted: "R_c;k = 993.6/1.55 = 641.1 kN;  DA1-C2 (UK National Annex), one ground-test profile (n = 1) → ξ = 1.55 (Table A.NA.10)",
      value: 641.1,
      unit: "kN",
      formulaId: "pile_ec7_resistance",
      citation: "BS EN 1997-1:2004, §7",
    },
    {
      label: "Design resistance (total resistance factor γ_t and model factor γ_Rd)",
      expression: "R_{c;d}=\\dfrac{R_{c;k}}{\\gamma_t\\,\\gamma_{Rd}}",
      substituted: "R_c;d = 641.1/(2·1.4) = 228.9 kN;  DA1-C2 (UK National Annex), bored pile, R4 without explicit SLS verification → γ_t = 2 (Table A.NA.7); model factor γ_Rd = 1.4 (UK NA A.3.3.2 — 1.4 for design by calculation, 1.2 only when a maintained load test was taken to the calculated, unfactored ultimate load); lumped divisor ξ·γ_t·γ_Rd = 4.34",
      value: 228.9,
      unit: "kN",
      formulaId: "pile_ec7_resistance",
      citation: "BS EN 1997-1:2004, §7",
    },
  ],
  checks: [],
  provenance: {
    moduleKey: "geotech.pile_capacity",
    moduleVersion: "0.1.0",
    formulaId: "pile_ultimate",
    formulaLatex: "R_{c;d} = \\dfrac{R_{c;cal}}{\\xi\\,\\gamma_t\\,\\gamma_{Rd}}",
    standard: "BS EN 1997-1:2004, §7; BS EN 1992-1-1:2004, §6.4",
  },
  plot: {
    kind: "pile_capacity",
    D: 0.6,
    L: 15.0,
    soil: "clay",
    code: "EC7",
    Q: null,
    Qs: 848.2,
    Qb: 145.4,
    Qult: 993.6,
    allowable: 228.9,
    allowableLabel: "R_{c;d}",
    fs: 30.0,
    qb: 514.29,
    utilisation: null,
    curve: [
      {
        zM: 0.0,
        QsKN: 0.0,
        QbKN: 145.4,
        QultKN: 145.4
      },
      {
        zM: 1.25,
        QsKN: 70.7,
        QbKN: 145.4,
        QultKN: 216.1
      },
      {
        zM: 2.5,
        QsKN: 141.4,
        QbKN: 145.4,
        QultKN: 286.8
      },
      {
        zM: 3.75,
        QsKN: 212.1,
        QbKN: 145.4,
        QultKN: 357.5
      },
      {
        zM: 5.0,
        QsKN: 282.7,
        QbKN: 145.4,
        QultKN: 428.2
      },
      {
        zM: 7.5,
        QsKN: 424.1,
        QbKN: 145.4,
        QultKN: 569.5
      },
      {
        zM: 8.75,
        QsKN: 494.8,
        QbKN: 145.4,
        QultKN: 640.2
      },
      {
        zM: 10.0,
        QsKN: 565.5,
        QbKN: 145.4,
        QultKN: 710.9
      },
      {
        zM: 11.25,
        QsKN: 636.2,
        QbKN: 145.4,
        QultKN: 781.6
      },
      {
        zM: 12.5,
        QsKN: 706.9,
        QbKN: 145.4,
        QultKN: 852.3
      },
      {
        zM: 13.75,
        QsKN: 777.5,
        QbKN: 145.4,
        QultKN: 923.0
      },
      {
        zM: 15.0,
        QsKN: 848.2,
        QbKN: 145.4,
        QultKN: 993.6
      }
    ],
    cap: null
  },
};

/**
 * Verifiable example: a pile in sand to the ACI path (module
 * geotech.pile_capacity, code = "ACI") — the β-method for shaft friction
 * and Prandtl–Reissner N_q for end bearing, with a global factor of
 * safety (ACI 318 does not prescribe a geotechnical pile-capacity
 * method; it governs the pile-cap RC design). A 0.5 m diameter, 12 m long
 * pile in sand (φ′ = 32°, γ′ = 10 kN/m³, β = 0.3, FS = 3): shaft
 * resistance 339.3 kN, end bearing 546.1 kN — the base does more of the
 * work here than in the clay pile, because the end bearing grows with
 * depth. Every value is copied from the engine's golden output.
 */
export const PILE_CAPACITY_ACI_EXAMPLE: WorkedExample = {
  title: "Axial pile capacity — single pile in sand (β-method, ACI 318 cap)",
  summary:
    "A 0.5 m diameter, 12 m long pile in sand (φ′ = 32°, γ′ = 10 kN/m³, β = 0.3): the β-method gives unit shaft friction 18 kPa averaged over the pile (shaft resistance 339.3 kN) and N_q = 23.18 gives end-bearing pressure 2,781.21 kPa (end bearing 546.1 kN), ultimate capacity 885.4 kN — 295.1 kN allowable at a factor of safety of 3. In sand the base carries 62% of the load; in the clay pile it carried 15%.",
  status: "ok",
  inputs: [
    { label: "Design code", value: "ACI 318 (α/β static methods + Ch. 13 cap)" },
    { label: "Soil model", value: "Drained sand (β-method)" },
    { label: "Pile", value: "D = 0.5 m, L = 12 m" },
    { label: "Friction angle φ′", value: "32°" },
    { label: "Effective unit weight γ′", value: "10 kN/m³" },
    { label: "Shaft friction coefficient β", value: "0.3 (supplied)" },
    { label: "Factor of safety", value: "3" },
  ],
  parameters: [
    { symbol: "code", name: "Design code", value: "α/β static methods (ACI 318 Ch. 13 cap)", unit: "", role: "given" },
    { symbol: "soil", name: "Soil model", value: "drained sand (β-method)", unit: "", role: "given" },
    { symbol: "D", name: "Pile diameter", value: "0.5", unit: "m", role: "given" },
    { symbol: "L", name: "Pile length", value: "12", unit: "m", role: "given" },
    { symbol: "\\varphi'", name: "Friction angle", value: "32", unit: "°", role: "given" },
    { symbol: "\\gamma'", name: "Effective unit weight", value: "10", unit: "kN/m³", role: "given" },
    { symbol: "\\beta", name: "Shaft friction coefficient", value: "0.3000", unit: "", role: "given" },
    { symbol: "Q_s", name: "Shaft resistance", value: "339.3", unit: "kN", role: "derived" },
    { symbol: "Q_b", name: "End-bearing resistance", value: "546.1", unit: "kN", role: "derived" },
    { symbol: "Q_u", name: "Ultimate capacity", value: "885.4", unit: "kN", role: "derived" },
  ],
  results: [
    { key: "Qs", symbol: "Q_s", label: "Shaft resistance", value: 339.3, unit: "kN", classification: "result" },
    { key: "Qb", symbol: "Q_b", label: "End-bearing resistance", value: 546.1, unit: "kN", classification: "result" },
    { key: "Qult", symbol: "Q_u", label: "Ultimate capacity", value: 885.4, unit: "kN", classification: "result" },
    { key: "Qall", symbol: "Q_a", label: "Allowable capacity", value: 295.1, unit: "kN", classification: "result" },
    { key: "fs", symbol: "f_s", label: "Unit shaft friction (average)", value: 18.0, unit: "kPa", classification: "intermediate" },
    { key: "qb", symbol: "q_b", label: "End-bearing pressure", value: 2781.21, unit: "kPa", classification: "intermediate" },
  ],
  assumptions: [
    "single pile, axial compression only — no lateral load, no tension, no moment",
    "one homogeneous soil layer along the shaft; the base may use its own strength",
    "drained (effective-stress) conditions in sand: the β-method for shaft friction, Prandtl–Reissner N_q for end bearing",
    "the supplied β carries the installation effect through K·tanδ",
  ],
  steps: [
    {
      label: "Shaft surface area and base area",
      expression: "A_s = \\pi\\,D\\,L,\\quad A_b = \\dfrac{\\pi\\,D^{2}}{4}",
      substituted: "A_s = π·0.5·12 = 18.85 m²;  A_b = π·0.5²/4 = 0.1963 m²",
      value: 18.85,
      unit: "m²",
      formulaId: "pile_geometry",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "Shaft friction coefficient β",
      expression: "\\beta = K\\tan\\delta",
      substituted: "β = 0.3 (supplied)",
      value: 0.3,
      unit: null,
      formulaId: "pile_beta",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "Unit shaft friction, averaged over the pile (β-method)",
      expression: "f_{s,avg} = \\beta\\,\\gamma'\\,\\dfrac{L}{2}",
      substituted: "f_s,avg = 0.3000·10·12/2 = 18.00 kPa",
      value: 18.0,
      unit: "kPa",
      formulaId: "pile_shaft_friction",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "Shaft resistance",
      expression: "Q_s = f_s\\,A_s",
      substituted: "Q_s = 18.00·18.85 = 339.3 kN",
      value: 339.3,
      unit: "kN",
      formulaId: "pile_shaft_resistance",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "End-bearing factor N_q",
      expression: "N_q=e^{\\pi\\tan\\varphi}\\tan^2(45+\\varphi/2)",
      substituted: "φ′ = 32.00° → N_q = 23.18",
      value: 23.18,
      unit: null,
      formulaId: "pile_end_factor",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "End-bearing pressure",
      expression: "q_b = N_q\\,\\sigma'_v(L),\\quad \\sigma'_v(L)=\\gamma'\\,L",
      substituted: "q_b = 23.18·10·12 = 2781.21 kPa",
      value: 2781.21,
      unit: "kPa",
      formulaId: "pile_end_pressure",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "End-bearing resistance",
      expression: "Q_b = q_b\\,A_b",
      substituted: "Q_b = 2781.21·0.1963 = 546.1 kN",
      value: 546.1,
      unit: "kN",
      formulaId: "pile_end_resistance",
      citation: "Das — Geotechnical Engineering",
    },
    {
      label: "Ultimate capacity",
      expression: "Q_u = Q_s + Q_b",
      substituted: "Q_u = 339.3 + 546.1 = 885.4 kN",
      value: 885.4,
      unit: "kN",
      formulaId: "pile_ultimate",
      citation: "Das — Geotechnical Engineering",
      note: "Shaft plus base — the two mechanisms add, because they mobilise at different settlements and the sum is the standard design model.",
    },
    {
      label: "Allowable capacity",
      expression: "Q_a = \\dfrac{Q_u}{FS}",
      substituted: "Q_a = 885.4/3 = 295.1 kN",
      value: 295.1,
      unit: "kN",
      formulaId: "pile_allowable",
      citation: "Das — Geotechnical Engineering",
      note: "The factor of safety covers the soil's variability, the α/β uncertainty, and the fact that the pile test — if one is done — tests only one pile.",
    },
  ],
  checks: [],
  provenance: {
    moduleKey: "geotech.pile_capacity",
    moduleVersion: "0.1.0",
    formulaId: "pile_ultimate",
    formulaLatex: "Q_u = Q_s + Q_b",
    standard: "ACI 318-19, Ch. 13",
  },
  plot: {
    kind: "pile_capacity",
    D: 0.5,
    L: 12.0,
    soil: "sand",
    code: "ACI",
    Q: null,
    Qs: 339.3,
    Qb: 546.1,
    Qult: 885.4,
    allowable: 295.1,
    allowableLabel: "Q_a",
    fs: 18.0,
    qb: 2781.21,
    utilisation: null,
    curve: [
      {
        zM: 0.0,
        QsKN: 0.0,
        QbKN: 0.0,
        QultKN: 0.0
      },
      {
        zM: 1.0,
        QsKN: 2.4,
        QbKN: 45.5,
        QultKN: 47.9
      },
      {
        zM: 2.0,
        QsKN: 9.4,
        QbKN: 91.0,
        QultKN: 100.4
      },
      {
        zM: 3.0,
        QsKN: 21.2,
        QbKN: 136.5,
        QultKN: 157.7
      },
      {
        zM: 4.0,
        QsKN: 37.7,
        QbKN: 182.0,
        QultKN: 219.7
      },
      {
        zM: 5.0,
        QsKN: 58.9,
        QbKN: 227.5,
        QultKN: 286.4
      },
      {
        zM: 6.0,
        QsKN: 84.8,
        QbKN: 273.0,
        QultKN: 357.9
      },
      {
        zM: 7.0,
        QsKN: 115.5,
        QbKN: 318.6,
        QultKN: 434.0
      },
      {
        zM: 8.0,
        QsKN: 150.8,
        QbKN: 364.1,
        QultKN: 514.9
      },
      {
        zM: 9.0,
        QsKN: 190.9,
        QbKN: 409.6,
        QultKN: 600.4
      },
      {
        zM: 10.0,
        QsKN: 235.6,
        QbKN: 455.1,
        QultKN: 690.7
      },
      {
        zM: 11.0,
        QsKN: 285.1,
        QbKN: 500.6,
        QultKN: 785.7
      },
      {
        zM: 12.0,
        QsKN: 339.3,
        QbKN: 546.1,
        QultKN: 885.4
      }
    ],
    cap: null
  },
};
