import type { Course } from "./learn";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import {
  SETTLEMENT_EXAMPLE,
  SETTLEMENT_SCHMERTMANN_EXAMPLE,
  SETTLEMENT_TOTAL_EXAMPLE,
} from "@/lib/compute/settlement-example";

/** Foundation settlement (400 level, Geotechnical track).
 *
 *  What the bearing-capacity course deliberately does not do: say how far the
 *  footing sinks. Bearing capacity answers whether the ground fails in shear;
 *  settlement answers whether the building stays usable — and settlement, not
 *  bearing, governs most footings on compressible ground. Two methods for the
 *  immediate settlement (elastic theory and Schmertmann for sands), then the
 *  total: immediate plus the primary consolidation settlement from
 *  geotech.consolidation, checked against an allowable the student may set.
 *
 *  Every number in the lessons is the engine's own output (module
 *  geotech.settlement v0.1.0, BS 8004:2015 framing — no clause number is
 *  claimed for the methods or for the 25 mm assumed default allowable):
 *  the elastic square footing settles 10.21 mm, the Schmertmann square on
 *  layered sand 10.57 mm, and the same footing over a consolidating layer
 *  totals 55.21 mm — an anomaly against the allowable. The consolidation
 *  flagship (CONSOLIDATION_EXAMPLE, 324 mm on a 6 m normally-consolidated
 *  clay) is cited in the total-settlement lesson as the place the supplied
 *  S_c comes from. Track-exam values in exam-questions-geotechnical.ts come
 *  from this course's worked examples.
 *
 *  Checkpoints are NOT in this file (Group 7 pattern): the checkpoint blocks
 *  reference example refs that do not exist in the learn.ts
 *  CheckpointExampleRef union until wiring lands, and a course file carrying
 *  them fails tsc with TS2322. The six checkpoint definitions are authored in
 *  full in the G1 wiring spec §7c and pasted back into the three lessons below
 *  (after the worked block in each) at wiring time, together with the union
 *  edit (§7a) and the checkpoints.ts exampleByRef edit (§7b).
 */
export const SETTLEMENT_COURSE: Course = {
  id: "foundation-settlement",
  title: "Foundation settlement",
  level: "Advanced",
  domain: "Geotechnical",
  curriculumLevel: 400,
  prerequisites: ["bearing-capacity", "consolidation"],
  icon: "layers",
  summary:
    "How far a shallow footing sinks: immediate (elastic) settlement by Boussinesq theory, Schmertmann settlement for sands, and the total — immediate plus primary consolidation — checked against an allowable settlement, grounded in the engine.",
  outcomes: [
    "Explain why settlement, not bearing capacity, governs most footings on compressible ground",
    "Compute immediate settlement by elastic theory and read the influence factor I off the footing shape",
    "Compute Schmertmann settlement for sands from the I_z triangle, C1 and C2",
    "Add a supplied consolidation settlement for the total and judge it against an allowable",
    "Say what to do when settlement exceeds the allowable — and what the module cannot compute",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "bearing-is-not-enough",
      title: "Bearing passes, settlement fails",
      minutes: 8,
      summary:
        "A footing can carry its load without shearing the soil — and still sink too far. Settlement is the serviceability check, and it governs most footings on compressible ground.",
      objectives: [
        "Distinguish the bearing (strength) check from the settlement (serviceability) check",
        "State the two parts of total settlement and where each comes from",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The bearing-capacity course ends with a footing that does not fail in shear. That is only half the design. A footing that carries its load can still **sink too far** — doors jam, floors crack, pipes shear — and the building becomes unusable long before the soil fails. Bearing is the **strength** check (will it fail?); settlement is the **serviceability** check (will it stay usable?). BS EN 1997-1 §6.4 requires a settlement analysis at the serviceability limit state, and BS 8004:2015 (Code of practice for foundations) is the framing standard for foundation settlement.",
        },
        {
          kind: "prose",
          text: "Total settlement has two parts that arrive on different clocks. The **immediate** settlement S_i appears as the load is applied — the soil compresses elastically under the footing, in minutes to days. The **consolidation** settlement S_c arrives slowly, as pore water drains out of a clay layer — months to years. This course computes the immediate part two ways and adds a consolidation settlement supplied from the consolidation module: **S = S_i + S_c**. Secondary (creep) compression of clay is a third part the module does not compute.",
        },
        {
          kind: "math",
          latex: "S = S_i + S_c, \\qquad U = \\dfrac{S}{S_{allow}} \\le 1",
          caption: "Total settlement is the immediate plus the consolidation settlement; the utilisation against the allowable must stay at or below 1.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The allowable is yours to set",
          text: "The engine checks the total against an allowable settlement that defaults to 25 mm — the value commonly used for isolated footings. That 25 mm is an ASSUMED DEFAULT, not a code clause: no standard in this module prescribes it. Change it to the project's own limit (a raft tolerates more, a machine base far less), and the verdict follows the limit you set.",
        },
        {
          kind: "worked",
          example: SETTLEMENT_EXAMPLE,
          note: "Engine example — module geotech.settlement, elastic method. The worked 2 m square footing settles 10.21 mm immediately, utilisation 0.408 against the assumed 25 mm allowable.",
        },
      ],
    },
    {
      id: "elastic-settlement",
      title: "Immediate settlement by elastic theory",
      minutes: 11,
      summary:
        "The Boussinesq elastic solution: settlement grows with the pressure and the width, and shrinks with the soil modulus — scaled by an influence factor that depends only on the footing's shape.",
      objectives: [
        "Compute immediate settlement from q, B, E_s, ν and the influence factor I",
        "Read I for the centre, corner, average and rigid positions",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Treat the ground as an elastic half-space and a uniformly loaded footing sinks by **S_i = q·B·(1−ν²)/E_s · I**. Every term reads physically: more pressure q or a wider footing B pushes more; a stiffer soil (bigger E_s) pushes less; a Poisson's ratio ν near 0.5 (saturated clay, nearly incompressible) settles slightly more than a sand at ν = 0.3. The influence factor **I** carries the shape: it is 1.12 at the centre of a flexible square footing, 0.56 at its corner — the centre sinks twice as far as the corner, so a flexible footing dishes.",
        },
        {
          kind: "math",
          latex: "S_i = \\dfrac{q\\,B\\,(1-\\nu^2)}{E_s}\\,I",
          caption: "Elastic immediate settlement: pressure × width × (1−ν²), over the soil modulus, times the shape factor I.",
        },
        {
          kind: "params",
          title: "Parameters",
          parameters: [
            { symbol: "q", name: "Net applied contact pressure Δp", role: "given", unit: "kPa" },
            { symbol: "B", name: "Footing width (diameter if circular)", role: "given", unit: "m" },
            { symbol: "E_s", name: "Representative soil modulus", role: "given", unit: "MPa" },
            { symbol: "\\nu", name: "Poisson's ratio", role: "given", unit: "—" },
            { symbol: "I", name: "Influence factor (shape + position)", role: "derived", unit: "—" },
            { symbol: "S_i", name: "Immediate settlement", role: "derived", unit: "mm" },
          ],
        },
        {
          kind: "prose",
          text: "The factor I comes from the Boussinesq corner solution in closed form (Steinbrenner), so no table is needed: the centre is four quarter-rectangles, the corner is the formula itself, the **average** is the common 0.85 × centre approximation and a **rigid** footing — which settles uniformly, no dishing — is the common 0.80 × centre approximation. Both multipliers are stated approximations, not code values. A circular footing is analysed as the equal-area square, and a strip's run length defaults to 10·B (a long strip). One honest limit: the elastic method ignores embedment, so for a founded depth D_f > 0 the result is conservative — an upper bound, not the true value.",
        },
        {
          kind: "worked",
          example: SETTLEMENT_EXAMPLE,
          note: "For this square footing I = 1.1222 at the centre, and S_i = 100·2·(1−0.3²)/20000·1.1222 = 10.21 mm. The corner would settle 5.11 mm, the average 8.68 mm, a rigid footing 8.17 mm.",
        },
        {
          kind: "checkpoint",
          key: "set-elastic-I",
          type: "fill-value",
          exampleRef: "settlement-elastic",
          stepIndex: 0,
          prompt: "What is the elastic influence factor I at the centre of the worked square footing?",
        },
        {
          kind: "checkpoint",
          key: "set-elastic-formula",
          type: "pick-formula",
          exampleRef: "settlement-elastic",
          stepIndex: 1,
          prompt: "Which formula gives the immediate (elastic) settlement?",
        },
      ],
    },
    {
      id: "schmertmann-sands",
      title: "Schmertmann settlement for sands",
      minutes: 12,
      summary:
        "Sand does not behave like one elastic block — the strain concentrates near the footing. Schmertmann's strain-influence triangle follows the stiffness layer by layer.",
      objectives: [
        "Draw the I_z profile (1978) and find its peak from the pressure and the overburden",
        "Apply the C1 embedment and C2 creep corrections and sum the layers",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Elastic theory gives sand one modulus for the whole stressed zone, but sand stiffens with depth and varies layer by layer. **Schmertmann (1970, as modified 1978)** instead asks how much each thin slice of sand strains: the strain-influence factor **I_z** is a profile — 0.1 at the base for a square footing (0.2 for a strip), rising to **I_zp = 0.5 + 0.1·√(Δp/σ′_vp)** at depth B/2 below a square footing (B below a strip), then falling to zero at 2B (4B for a strip). Rectangular footings interpolate between the two. Each layer contributes **(I_z/E_s)·Δz**, integrated exactly over the profile, and the settlement is **S_i = C1·C2·Δp·Σ(I_z/E_s·Δz)**.",
        },
        {
          kind: "math",
          latex: "S_i = C_1\\,C_2\\,\\Delta p\\,\\sum\\dfrac{I_z}{E_s}\\,\\Delta z, \\qquad I_{zp} = 0.5 + 0.1\\sqrt{\\dfrac{\\Delta p}{\\sigma'_{vp}}}",
          caption: "Schmertmann settlement: the embedment and creep corrections times the pressure times the layered strain-influence sum.",
        },
        {
          kind: "prose",
          text: "**C1 = 1 − 0.5·σ′_v0/Δp** corrects for embedment — soil already sitting at the founding level has pre-compressed the ground, so a deep footing settles less — and it never goes below 0.5 (Schmertmann's own floor). **C2 = 1 + 0.2·log₁₀(t/0.1)** allows for creep with time: ten years after loading, C2 = 1.4, forty percent more settlement than at once. If the layer stack is thinner than the influence depth, the deepest layer's E_s is extended to it and the assumption says so.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "When the corrections bite — and when they don't",
          text: "Both corrections state whether they bite. C1 never goes below Schmertmann's floor of 0.5 — a deep footing under a small load hits the floor and the step says so; a shallow footing under a large load keeps its calculated value. C2 is 1.0 for the first 0.1 years (no creep allowance yet) and only then follows the log formula — ten years gives 1.4.",
        },
        {
          kind: "worked",
          example: SETTLEMENT_SCHMERTMANN_EXAMPLE,
          note: "Engine example — module geotech.settlement, Schmertmann method. I_zp = 0.6667, C1 = 0.91, the two layer integrals sum to 0.000116 m/kPa, and S_i = 10.57 mm — within 0.4 mm of the elastic 10.21 mm on the same footing.",
        },
        {
          kind: "checkpoint",
          key: "set-sch-izp",
          type: "fill-value",
          exampleRef: "settlement-schmertmann",
          stepIndex: 1,
          prompt: "What is the peak strain-influence factor I_zp for the worked Schmertmann footing?",
        },
        {
          kind: "checkpoint",
          key: "set-sch-formula",
          type: "pick-formula",
          exampleRef: "settlement-schmertmann",
          stepIndex: 6,
          prompt: "Which formula gives the Schmertmann immediate settlement?",
        },
      ],
    },
    {
      id: "total-and-allowable",
      title: "The total, the allowable, and what to do when it fails",
      minutes: 10,
      summary:
        "Add the consolidation settlement for the total, judge it against the allowable, and know what the module cannot tell you — differential settlement needs two footings, not one.",
      objectives: [
        "Add a supplied consolidation settlement for the total settlement",
        "Judge the total against the allowable and state the remedies when it fails",
        "Say what differential settlement needs and why one footing cannot give it",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The immediate settlement is only the fast part. Under a clay layer the slow part dominates: the consolidation module's flagship case — a 6 m normally-consolidated clay (e₀ = 0.90, C_c = 0.30) loaded by Δσ′ = 120 kPa — settles **324 mm** by primary consolidation alone, thirty times the immediate settlement of the footing above it. That S_c is supplied to this module (it comes from geotech.consolidation, never typed from memory) and added: **S = S_i + S_c**. Then the verdict: utilisation U = S/S_allow, and above 1 the engine reports an **anomaly**, never a silent pass.",
        },
        {
          kind: "worked",
          example: SETTLEMENT_TOTAL_EXAMPLE,
          note: "Engine example — module geotech.settlement, status anomaly. The same square footing (S_i = 10.21 mm) over a layer consolidating 45 mm totals 55.21 mm against the assumed 25 mm allowable: utilisation 2.208. The immediate settlement is the small part of the total on clay.",
        },
        {
          kind: "prose",
          text: "When the total exceeds the allowable, the remedies are physical, not numerical: **widen the footing** (spreads the pressure — but the self-weight term in bearing grows with B, so check bearing again), **deepen it** (C1 falls and the soil is usually stiffer), **improve the ground** (compaction, replacement, stone columns) or **pre-load it** (surcharging the clay so it consolidates before the building arrives). What no remedy in this module can do is tell you the **differential** settlement — how much more one footing sinks than its neighbour, and the angular distortion that cracks the building. That needs two settlements and the spacing between the footings, a multi-footing layout question this single-footing module does not compute.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The bearing–settlement pair",
          text: "Every shallow footing needs both checks: bearing capacity (will it fail in shear — the bearing-capacity course) and settlement (will it sink too far — this course). A footing that passes bearing at 222 kPa allowable can still fail settlement at 55 mm. Size the footing for the worse of the two.",
        },
        {
          kind: "checkpoint",
          key: "set-total-S",
          type: "fill-value",
          exampleRef: "settlement-total",
          stepIndex: 2,
          prompt: "What is the total settlement of the worked footing, in mm?",
        },
        {
          kind: "checkpoint",
          key: "set-total-U",
          type: "fill-value",
          exampleRef: "settlement-total",
          stepIndex: 3,
          prompt: "What is the settlement utilisation of the worked footing?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "set-two-checks",
      topic: "bearing-is-not-enough",
      core: true,
      prompt: "A footing passes its bearing-capacity check. What else must be checked before the design is accepted?",
      choices: [
        "Nothing — bearing capacity is the whole design",
        "Settlement: whether the footing sinks too far for the building to stay usable",
        "Only the concrete strength of the footing itself",
        "Only the water table depth",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Bearing is the strength check (will it fail in shear); settlement is the serviceability check (will it stay usable). A footing can pass bearing and still fail settlement.",
    },
    {
      id: "set-two-parts",
      topic: "bearing-is-not-enough",
      core: true,
      prompt: "Total settlement S = S_i + S_c is made of:",
      choices: [
        "Immediate (elastic) settlement plus primary consolidation settlement",
        "Bearing capacity plus the factor of safety",
        "Two footings' settlements added together",
        "Elastic settlement plus creep of the concrete",
      ],
      answer: 0,
      points: 20,
      explanation:
        "S_i is the immediate settlement as the load is applied; S_c is the slow primary consolidation of a clay layer as pore water drains. Secondary (creep) compression is a third part this module does not compute.",
    },
    {
      id: "set-allowable",
      topic: "bearing-is-not-enough",
      prompt: "The engine's default allowable settlement of 25 mm is:",
      choices: [
        "A clause value from BS 8004",
        "An assumed default, commonly used for isolated footings — change it to the project's limit",
        "The maximum settlement any footing may ever have",
        "Set by the soil modulus",
      ],
      answer: 1,
      points: 20,
      explanation:
        "No standard in this module prescribes 25 mm. It is the assumed default, labelled as such; a raft tolerates more, a machine base far less.",
    },
    {
      id: "set-elastic-terms",
      topic: "elastic-settlement",
      core: true,
      prompt: "In S_i = q·B·(1−ν²)/E_s · I, doubling the footing width B (same pressure, same soil):",
      choices: [
        "Halves the settlement",
        "Doubles the settlement (before the change in I)",
        "Leaves the settlement unchanged",
        "Quadruples the settlement",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Settlement scales directly with B: a wider footing stresses a deeper zone of soil. (I also shifts with the shape, so the exact new value needs the engine.)",
    },
    {
      id: "set-elastic-I",
      topic: "elastic-settlement",
      core: true,
      prompt: "For a flexible square footing, the influence factor I at the centre (1.12) versus the corner (0.56) means:",
      choices: [
        "The corner settles twice as far as the centre",
        "The centre settles twice as far as the corner — a flexible footing dishes",
        "The footing settles uniformly",
        "The corner does not settle at all",
      ],
      answer: 1,
      points: 20,
      explanation:
        "I = 1.12 at the centre and 0.56 at the corner, so the centre sinks twice as far. A rigid footing settles uniformly instead, at about 0.80 × the flexible centre value.",
    },
    {
      id: "set-elastic-stiff",
      topic: "elastic-settlement",
      prompt: "A soil with twice the modulus E_s, under the same footing and pressure, settles:",
      choices: ["Twice as much", "Half as much", "The same", "Four times as much"],
      answer: 1,
      points: 20,
      explanation: "S_i is inversely proportional to E_s: stiffer ground settles less, in direct proportion.",
    },
    {
      id: "set-sch-triangle",
      topic: "schmertmann-sands",
      core: true,
      prompt: "In Schmertmann's method (1970, as modified 1978) the strain-influence factor I_z is:",
      choices: [
        "Constant with depth",
        "A profile rising from 0.1 at the base (0.2 for a strip), peaking at B/2 (square) or B (strip) below it, zero again at 2B (4B)",
        "Largest at the ground surface",
        "Zero everywhere except at the peak",
      ],
      answer: 1,
      points: 20,
      explanation:
        "I_z rises from 0.1 at the base (0.2 for a strip — the 1978 modification of Schmertmann's 1970 triangle, which started at zero) to I_zp at depth B/2 (square) or B (strip), then falls to zero at 2B (4B). Each layer's strain is (I_z/E_s)·Δz, summed over the layers.",
    },
    {
      id: "set-sch-C1",
      topic: "schmertmann-sands",
      prompt: "Schmertmann's C1 correction (1 − 0.5·σ′_v0/Δp, never below 0.5) accounts for:",
      choices: [
        "Creep with time",
        "Embedment: soil already at the founding level has pre-compressed the ground, so a deep footing settles less",
        "The water table",
        "The footing's own weight",
      ],
      answer: 1,
      points: 20,
      explanation:
        "C1 reduces the settlement for an embedded footing because the overburden at the base has already compressed the soil. The 0.5 floor is Schmertmann's own.",
    },
    {
      id: "set-total-anomaly",
      topic: "total-and-allowable",
      core: true,
      prompt: "The worked footing totals 55.21 mm against the 25 mm allowable (utilisation 2.208). The engine:",
      choices: [
        "Passes it silently",
        "Reports an anomaly and states the remedies (widen, deepen, improve the ground, pre-load)",
        "Reduces the settlement to 25 mm automatically",
        "Switches to the consolidation module instead",
      ],
      answer: 1,
      points: 20,
      explanation:
        "An exceeded allowable is an anomaly, never a silent pass: the numbers stay visible and the check step names the remedies.",
    },
    {
      id: "set-differential",
      topic: "total-and-allowable",
      prompt: "Differential settlement (and angular distortion) cannot be computed from one footing because it needs:",
      choices: [
        "A bigger factor of safety",
        "The settlements of two footings and the spacing between them",
        "The consolidation time only",
        "A different soil modulus",
      ],
      answer: 1,
      points: 20,
      explanation:
        "Differential settlement is the difference between two footings' settlements over their spacing — a multi-footing layout question, not a single-footing calculation.",
    },
    {
      id: "set-c1-num",
      topic: "schmertmann-sands",
      core: true,
      prompt:
        "A square footing (B = 2 m) sits at D_f = 1 m in sand (γ = 18 kN/m³) under a net pressure Δp = 100 kPa. What is Schmertmann's embedment correction C1?",
      choices: ["0.91", "1.00", "0.50", "0.82"],
      answer: 0,
      points: 20,
      explanation:
        "C1 = 1 − 0.5·σ′_v0/Δp = 1 − 0.5×18/100 = 0.91 — the soil at founding level is already pre-compressed, so the footing settles 9% less.",
    },
    {
      id: "set-izp-num",
      topic: "schmertmann-sands",
      core: true,
      prompt:
        "In the same footing, the effective stress at B/2 below the base is σ′_vp = 36 kPa. What is the peak strain-influence factor I_zp?",
      choices: ["0.67", "0.50", "0.60", "1.00"],
      answer: 0,
      points: 20,
      explanation:
        "I_zp = 0.5 + 0.1·√(Δp/σ′_vp) = 0.5 + 0.1×√(100/36) = 0.67 — the strain triangle peaks at B/2 below a square footing.",
    },
    {
      id: "set-sch-num",
      topic: "schmertmann-sands",
      prompt:
        "The same footing has C1 = 0.91, C2 = 1.0, Δp = 100 kPa and Σ(I_z/E_s·Δz) = 0.000116 m/kPa. What is the immediate settlement S_i?",
      choices: ["10.6 mm", "11.6 mm", "9.1 mm", "21.1 mm"],
      answer: 0,
      points: 20,
      explanation:
        "S_i = C1·C2·Δp·Σ = 0.91×1.0×100×0.000116 = 0.0106 m = 10.6 mm (engine value 10.57 mm) — inside the 25 mm allowable.",
    },
    {
      id: "set-sch-c2",
      topic: "schmertmann-sands",
      prompt:
        "The same footing settles 10.57 mm at once. After 10 years the creep factor is C2 = 1.4. What is the settlement then?",
      choices: ["14.8 mm", "10.6 mm", "24.8 mm", "7.6 mm"],
      answer: 0,
      points: 20,
      explanation:
        "S_i(t) = C2·S_i(0) = 1.4×10.57 = 14.8 mm — sand keeps creeping, and the 25 mm allowable still holds.",
    },
    {
      id: "set-util-num",
      topic: "total-and-allowable",
      prompt:
        "The footing settles S_i = 10.57 mm against the 25 mm allowable. What is the utilisation — and the verdict?",
      choices: ["0.423 — passes", "2.36 — fails", "0.25 — passes", "1.00 — at the limit"],
      answer: 0,
      points: 20,
      explanation:
        "Utilisation = 10.57/25 = 0.423 — the footing uses 42% of its settlement budget, so it passes with room to spare.",
    },
    {
      id: "set-elastic-num",
      topic: "elastic-settlement",
      core: true,
      prompt:
        "Elastic settlement: q = 100 kPa, B = 2 m, ν = 0.3, E_s = 10 MPa, flexible square, centre (I = 1.12). What is S_i?",
      choices: ["20.4 mm", "10.2 mm", "40.8 mm", "22.4 mm"],
      answer: 0,
      points: 20,
      explanation:
        "S_i = q·B·(1−ν²)/E_s·I = 100×2×0.91/10,000×1.12 = 20.4 mm at the centre — twice the 10.2 mm at the corner, so the flexible footing dishes.",
    },
    {
      id: "set-total-num",
      topic: "total-and-allowable",
      prompt:
        "A footing settles S_i = 12 mm immediately and S_c = 18 mm by consolidation. What is the total — and does it pass the 25 mm allowable?",
      choices: [
        "30 mm — fails (utilisation 1.20)",
        "30 mm — passes",
        "18 mm — passes",
        "12 mm — passes",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Total S = S_i + S_c = 30 mm; utilisation = 30/25 = 1.20 — it fails, so widen the footing, deepen it, improve the ground or pre-load.",
    },
  ],
  // Track-exam questions are NOT authored here: by the established pattern
  // they live in lib/data/exam-questions-geotechnical.ts under the
  // "foundation-settlement" key (see the G1 wiring spec for the exact
  // snippets) and reach the exam through lib/data/exam-questions.ts →
  // lib/db/catalog-sync.ts. The Course type's examTheory/examCalc fields
  // stay unset, like every other course file.
};
