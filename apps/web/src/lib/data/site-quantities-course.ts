import type { CheckpointExampleRef, Course } from "./learn";
import { BAR_BENDING_SCHEDULE_EXAMPLE } from "@/lib/compute/bar-bending-schedule-example";
import { CONCRETE_MIX_DESIGN_EXAMPLE } from "@/lib/compute/concrete-mix-design-example";
import { EARTHWORK_VOLUMES_EXAMPLE } from "@/lib/compute/earthwork-volumes-example";
import { BEAM_DEFLECTION_EXAMPLE } from "@/lib/compute/beam-deflection-example";

/**
 * Site quantities: the numbers a site engineer works out by hand every
 * day (300 level, Structures track — the quantities themselves cross
 * structures, materials and surveying).
 *
 *  Bar bending schedule — cutting lengths and weights from a bar list
 *  (module general.bar_bending_schedule; shape codes are labels only).
 *  Concrete mix design — target mean strength and ACI 211.1
 *  absolute-volume proportions per m³ (module mat.concrete_mix_design;
 *  w/c, water, air and the fine fraction are engineer-supplied, not
 *  table look-ups). Earthwork volumes — cut/fill by average end area
 *  and prismoidal rules (module general.earthwork_volumes). Beam
 *  deflection — closed-form elastic deflection for one standard load
 *  case (module struct.beam_deflection; the SS-UDL golden reproduces
 *  the beam-equation module's 8.44 mm).
 *
 *  Checkpoint refs "site-bbs", "site-mix", "site-earthwork" and
 *  "site-deflection" live in the CheckpointExampleRef union in
 *  lib/data/learn.ts and in exampleByRef in lib/learn/checkpoints.ts.
 *  The exam questions for this course are authored in
 *  lib/data/exam-questions-structures.ts (theory + all calc — the
 *  exam-bank merge in exam-questions.ts is a plain spread, so a second
 *  "site-quantities" key in the geotechnical bank would overwrite the
 *  structures calc bank rather than combine with it); the course's own
 *  quiz below uses only engine values.
 */
export const SITE_QUANTITIES_COURSE: Course = {
  id: "site-quantities",
  title: "Site quantities: bars, concrete, earthwork, deflection",
  level: "Intermediate",
  domain: "Structures",
  curriculumLevel: 300,
  prerequisites: ["beam-statics", "concrete-strength-quality"],
  icon: "ruler",
  summary:
    "The four quantities a site engineer works out by hand every day: a bar bending schedule, a concrete mix per cubic metre, cut-and-fill volumes between sections, and a beam's deflection — each one computed by the engine, each one checkable by hand.",
  outcomes: [
    "Build a bar bending schedule: cutting length, unit weight and total weight per mark",
    "Design a concrete mix by the ACI 211.1 absolute-volume method, from target mean strength to batch weights",
    "Compute cut and fill volumes by the average-end-area and prismoidal rules, and explain why they differ",
    "Find a beam's maximum deflection from a closed-form formula and check it against a span/deflection limit",
    "Say what each method does NOT compute — and what input it needs from the engineer instead",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "bar-bending-schedule",
      title: "Bar bending schedule — from drawing to tonnage",
      minutes: 10,
      summary:
        "A schedule turns a reinforcement drawing into an order: every bar gets a mark, a cutting length and a weight, and the marks add up to the tonnage to order.",
      objectives: [
        "Compute a cutting length from segment lengths plus a hook allowance",
        "Use w = d²/162 kg/m for the unit weight of any bar",
        "Add the marks into a schedule total, with a wastage allowance",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Before a single bar is cut, somebody has to say how much steel to order — and the bar bending schedule is that statement. Each distinct bar gets a **mark** (B1 for the main bars, S1 for the stirrups), a diameter, the lengths of its segments as bent, and how many bars of that mark the job needs. The cutting length is the sum of the segments plus whatever the hooks add; the weight follows from one relation, **w = d²/162 kg/m**, which is just the mass of a metre of round bar at 7850 kg/m³. Multiply by the cutting length and the count, and the mark's weight is known. Add the marks, add a wastage allowance for cutting and laps, and the order is written.",
        },
        {
          kind: "math",
          latex: "L_c = \\sum s_i + h,\\quad w = \\frac{d^2}{162},\\quad W = w\\,L_c\\,n",
          caption: "Cutting length, unit weight and mark weight.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Shape codes are labels, not geometry",
          text: "A shape code such as BS 8666 \"00\" (straight) or \"51\" (stirrup) is carried on the schedule as a label. The engine never derives a bar's lengths from its code — the segment lengths ARE the geometry — and no bend-deduction table is reproduced. If the detail needs a hook length, it is supplied per bar.",
        },
        {
          kind: "worked",
          example: BAR_BENDING_SCHEDULE_EXAMPLE,
          note: "Engine example — module general.bar_bending_schedule. Four Y16 bars at 6 m, two Y12 at 6 m, twenty Y8 stirrups at 1.76 m.",
        },
        {
          kind: "checkpoint",
          key: "bbs-b1",
          type: "fill-value",
          exampleRef: "site-bbs",
          stepIndex: 0,
          prompt: "What is the total weight of mark B1 (4 No. Y16, 6000 mm), in kg?",
        },
        {
          kind: "checkpoint",
          key: "bbs-total",
          type: "fill-value",
          exampleRef: "site-bbs",
          stepIndex: 3,
          prompt: "What is the schedule total weight with the 5% wastage allowance, in kg?",
        },
      ],
    },
    {
      id: "concrete-mix-design",
      title: "Concrete mix design — a cubic metre, by volume",
      minutes: 12,
      summary:
        "A mix is designed for a mean strength above the specified one, then proportioned by absolute volume: cement from the water and the w/c ratio, aggregate from whatever volume is left.",
      objectives: [
        "Find the target mean strength from the characteristic strength and the standard deviation",
        "Get the cement content from the water content and the w/c ratio",
        "Split the remaining volume between fine and coarse aggregate and check the yield",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Concrete is specified by its **characteristic** strength — the strength only 5% of results may fall below — but a mix is designed for a higher **target mean** strength, because half the batches would fail a characteristic target. With a standard deviation s from past results, the target is the larger of f′_c + 1.34s and f′_c + 2.33s − 3.45. Then the absolute-volume method proportions one cubic metre: the water content and the water–cement ratio are chosen by the engineer for the slump, aggregate size, strength and exposure, the cement follows as water ÷ (w/c), and the aggregate takes whatever volume is left after cement, water and air — split fine and coarse by the fraction the engineer chooses. The volumes must sum to exactly 1.000 m³: that is the yield check.",
        },
        {
          kind: "math",
          latex: "f_{cr} = \\max\\left(f'_c + 1.34s,\\ f'_c + 2.33s - 3.45\\right),\\quad C = \\frac{W}{w/c},\\quad V_{agg} = 1 - V_{cement} - V_{water} - V_{air}",
          caption: "Target mean strength, cement content and the aggregate volume.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "What the engine does not look up",
          text: "The w/c–strength and water-content tables (ACI 211.1 Tables 6.3.3 / 6.3.4) are not reproduced in the engine — the w/c ratio, water content, air content and fine-aggregate fraction are supplied by the user. A mix designed from a table you cannot see is a mix you cannot check.",
        },
        {
          kind: "worked",
          example: CONCRETE_MIX_DESIGN_EXAMPLE,
          note: "Engine example — module mat.concrete_mix_design, ACI 211.1. f′_c = 30 MPa, s = 4 MPa, w/c = 0.50, water 185 kg/m³.",
        },
        {
          kind: "checkpoint",
          key: "mix-fcr",
          type: "fill-value",
          exampleRef: "site-mix",
          stepIndex: 0,
          prompt: "What is the target mean strength f_cr for f′_c = 30 MPa and s = 4 MPa, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "mix-cement",
          type: "fill-value",
          exampleRef: "site-mix",
          stepIndex: 1,
          prompt: "What is the cement content for 185 kg/m³ of water at w/c = 0.50, in kg/m³?",
        },
      ],
    },
    {
      id: "earthwork-volumes",
      title: "Earthwork volumes — end area against prismoidal",
      minutes: 10,
      summary:
        "Between two cross-sections, the volume is the average of the end areas times the distance — unless the ground bulges or dips in between, when the mid-section earns its keep.",
      objectives: [
        "Compute cut and fill volumes by the average-end-area rule",
        "Compute the same volumes by the prismoidal rule using a mid-section",
        "Explain why the two rules disagree, and keep cut and fill separate",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A road cutting is measured in cross-sections: at each chainage the surveyor records a cut area and a fill area. Between two sections L apart, the **average-end-area** rule takes the mean of the two areas and multiplies by L — exact when the area changes linearly, and an overestimate when the ground dips between sections. The **prismoidal** rule adds the mid-section area, weighted four times: L/6 × (A₁ + 4A_m + A₂). It is exact for a prismoid, and it is the rule to trust when the mid-section is bigger than the mean of the ends — as in the worked example, where the mid cut area of 16 m² beats the 15 m² mean and the prismoidal cut (783.33 m³) comes out above the end-area cut (750.00 m³). Cut and fill are never netted inside a segment: a section can carry both, and the balance — how much to haul away, how much to borrow — comes from the totals.",
        },
        {
          kind: "math",
          latex: "V = L\\,\\frac{A_1 + A_2}{2},\\quad V = \\frac{L}{6}\\left(A_1 + 4A_m + A_2\\right)",
          caption: "Average-end-area and prismoidal volumes.",
        },
        {
          kind: "worked",
          example: EARTHWORK_VOLUMES_EXAMPLE,
          note: "Engine example — module general.earthwork_volumes. One 50 m segment, cut 12 / 16 / 18 m², fill 3 / 2.5 / 1 m².",
        },
        {
          kind: "checkpoint",
          key: "ew-cut-ea",
          type: "fill-value",
          exampleRef: "site-earthwork",
          stepIndex: 0,
          prompt: "What is the cut volume by the average-end-area rule, in m³?",
        },
        {
          kind: "checkpoint",
          key: "ew-cut-pr",
          type: "fill-value",
          exampleRef: "site-earthwork",
          stepIndex: 1,
          prompt: "What is the cut volume by the prismoidal rule, in m³?",
        },
      ],
    },
    {
      id: "beam-deflection",
      title: "Beam deflection — one formula, one check",
      minutes: 10,
      summary:
        "A beam's sag is one closed-form formula once EI is known — and the check is a ratio, span over deflection, against a limit the project chooses.",
      objectives: [
        "Pick the closed-form deflection for a simply supported, cantilever or fixed beam",
        "Combine E and I into the flexural rigidity EI in consistent units",
        "Check the deflection as a span/deflection ratio against a supplied limit",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A beam that is strong enough can still be too bendy: a floor that sags visibly, a lintel that cracks its plaster. The elastic deflection is one closed-form formula per load case — 5wL⁴/384EI for a simply supported beam under a uniform load, PL³/48EI for a central point load, wL⁴/8EI and PL³/3EI for a cantilever, wL⁴/384EI and PL³/192EI for a fixed–fixed beam — all of them small-deflection, constant-EI, Euler–Bernoulli results. The units are the trap: E in MPa is N/mm² and I is in mm⁴, so EI comes out in N·mm², the load in N (or N/mm for a UDL) and the span in mm. The check is a ratio, not a millimetre number: L/δ against a limit the project supplies (span/250 is a commonly used serviceability value, not a code clause). The worked beam sags 8.438 mm on a 6 m span — span/711, comfortably inside span/250 — and the same 8.44 mm is what the beam-equation module gets by integrating the bending equation, so the formula and the integration agree.",
        },
        {
          kind: "math",
          latex: "\\delta_{max} = \\frac{5wL^4}{384EI},\\quad \\delta_{allow} = \\frac{L}{\\mathrm{limit}}",
          caption: "Simply supported UDL deflection and the limit check.",
        },
        {
          kind: "worked",
          example: BEAM_DEFLECTION_EXAMPLE,
          note: "Engine example — module struct.beam_deflection. 6 m, w = 10 kN/m, E = 200000 MPa, I = 1×10⁸ mm⁴.",
        },
        {
          kind: "checkpoint",
          key: "defl-delta",
          type: "fill-value",
          exampleRef: "site-deflection",
          stepIndex: 1,
          prompt: "What is the maximum deflection of the worked beam, in mm?",
        },
        {
          kind: "checkpoint",
          key: "defl-util",
          type: "fill-value",
          exampleRef: "site-deflection",
          stepIndex: 2,
          prompt: "What is the span/deflection ratio L/δ of the worked beam?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "sq-bbs-unit",
      prompt: "A Y20 bar is 1 m long. What is its unit weight, in kg/m?",
      promptMath: "w = \\frac{d^2}{162}",
      points: 20,
      explanation: "w = 20²/162 = 400/162 = 2.47 kg/m. The d²/162 relation is the mass of a metre of round bar at 7850 kg/m³.",
      topic: "bar-bending-schedule",
      core: true,
      choices: ["1.23 kg/m", "2.47 kg/m", "3.95 kg/m", "4.94 kg/m"],
      answer: 1,
    },
    {
      id: "sq-bbs-total",
      prompt: "In the worked schedule, what is the total weight with the 5% wastage allowance?",
      points: 20,
      explanation: "Net 62.499 kg × 1.05 = 65.624 kg. The wastage is applied to the total, not to each bar.",
      topic: "bar-bending-schedule",
      core: true,
      choices: ["62.499 kg", "65.624 kg", "71.200 kg", "67.499 kg"],
      answer: 1,
    },
    {
      id: "sq-bbs-shape",
      prompt: "A bar's shape code is given but its segment lengths are missing. What does the schedule module do?",
      points: 20,
      explanation: "It refuses to derive the geometry: shape codes are labels only, and the segment lengths ARE the geometry. A bar cannot be scheduled from its code alone.",
      topic: "bar-bending-schedule",
      choices: [
        "It looks the shape up in the BS 8666 table and fills in the lengths",
        "It treats the bar as straight and uses the span as its length",
        "It does not derive geometry from the code — segment lengths are required",
        "It estimates the lengths from the diameter",
      ],
      answer: 2,
    },
    {
      id: "sq-mix-fcr",
      prompt: "For f′_c = 30 MPa and s = 4 MPa, what target mean strength does the mix design use?",
      points: 20,
      explanation: "max(30 + 1.34×4, 30 + 2.33×4 − 3.45) = max(35.36, 35.87) = 35.87 MPa. The larger branch governs.",
      topic: "concrete-mix-design",
      core: true,
      choices: ["30.00 MPa", "35.36 MPa", "35.87 MPa", "39.32 MPa"],
      answer: 2,
    },
    {
      id: "sq-mix-cement",
      prompt: "Water 185 kg/m³ at w/c = 0.50. What is the cement content per m³?",
      points: 20,
      explanation: "C = W ÷ (w/c) = 185 ÷ 0.50 = 370.0 kg/m³.",
      topic: "concrete-mix-design",
      core: true,
      choices: ["92.5 kg/m³", "185.0 kg/m³", "370.0 kg/m³", "555.0 kg/m³"],
      answer: 2,
    },
    {
      id: "sq-mix-yield",
      prompt: "The absolute-volume method proportions 1 m³ of concrete. What must the component volumes sum to?",
      points: 20,
      explanation: "Exactly 1.000 m³ — that sum is the yield check. If cement, water and air already fill the cubic metre, there is no room for aggregate and the run is an anomaly, not a mix.",
      topic: "concrete-mix-design",
      choices: ["0.500 m³", "0.850 m³", "1.000 m³", "1.150 m³"],
      answer: 2,
    },
    {
      id: "sq-ew-prism",
      prompt: "Why is the prismoidal cut (783.33 m³) larger than the end-area cut (750.00 m³) in the worked segment?",
      points: 20,
      explanation: "The mid-section cut area (16 m²) is bigger than the mean of the ends (15 m²), so the ground bulges between sections and the linear end-area assumption understates it.",
      topic: "earthwork-volumes",
      core: true,
      choices: [
        "The prismoidal rule always gives a larger volume",
        "The mid-section area is bigger than the mean of the end areas",
        "The segment length is measured differently",
        "The fill was added to the cut",
      ],
      answer: 1,
    },
    {
      id: "sq-ew-net",
      prompt: "End-area cut 750.00 m³, fill 100.00 m³. What is the net volume, and what does its sign mean?",
      points: 20,
      explanation: "650.00 m³, positive — net cut: 650 m³ more material is excavated than placed as fill.",
      topic: "earthwork-volumes",
      choices: [
        "650.00 m³, net cut",
        "650.00 m³, net fill",
        "850.00 m³, net cut",
        "750.00 m³, net cut",
      ],
      answer: 0,
    },
    {
      id: "sq-defl-formula",
      prompt: "A simply supported beam under a full-span UDL deflects most at midspan. Which closed form gives that deflection?",
      promptMath: "\\delta_{max} = ?",
      points: 20,
      explanation: "δ_max = 5wL⁴/384EI. The fixed–fixed UDL is wL⁴/384EI (five times stiffer at the centre) and the cantilever UDL is wL⁴/8EI at the free end.",
      topic: "beam-deflection",
      core: true,
      choices: ["wL⁴/8EI", "5wL⁴/384EI", "wL⁴/384EI", "PL³/48EI"],
      answer: 1,
      mathChoices: true,
    },
    {
      id: "sq-defl-limit",
      prompt: "The worked beam deflects 8.438 mm on a 6 m span against a span/250 limit. What is its utilisation?",
      points: 20,
      explanation: "δ_allow = 6000/250 = 24.00 mm; utilisation = 8.438/24 = 0.352 — it passes.",
      topic: "beam-deflection",
      core: true,
      choices: ["0.352", "0.711", "1.000", "2.845"],
      answer: 0,
    },
    {
      id: "sq-defl-crosscheck",
      prompt: "The closed-form SS-UDL deflection is 8.438 mm. The beam-equation module integrates the same beam to 8.44 mm. What does the agreement show?",
      points: 20,
      explanation: "Two independent routes — a textbook closed form and a double integration of M/EI — give the same answer, so the deflection is cross-checked, not merely computed once.",
      topic: "beam-deflection",
      choices: [
        "The closed form is wrong by 0.002 mm",
        "The two routes cross-check each other",
        "The ODE module is the only correct one",
        "Deflection cannot be checked",
      ],
      answer: 1,
    },
    {
      id: "sq-order-mix",
      prompt: "Put the mix-design steps in the order the engine does them.",
      points: 20,
      explanation: "Target mean strength first (it sets the design strength), then cement from water and w/c, then the absolute volumes, then the aggregate masses and the yield check.",
      topic: "concrete-mix-design",
      kind: "order-steps",
      steps: [
        { label: "Target mean strength" },
        { label: "Cement content" },
        { label: "Absolute volumes — cement, water, air" },
        { label: "Aggregate volume and masses" },
        { label: "Yield check and mix ratio" },
      ],
    },
    {
      id: "sq-bbs-num",
      topic: "bar-bending-schedule",
      core: true,
      prompt:
        "A schedule lists 8 Y20 bars, each cut to 6.5 m. At 2.47 kg/m, what is their total weight?",
      choices: ["128.4 kg", "16.1 kg", "19.8 kg", "256.9 kg"],
      answer: 0,
      points: 20,
      explanation:
        "Weight = 2.47×6.5×8 = 128.4 kg — unit weight times cutting length times the number of bars, mark by mark.",
    },
    {
      id: "sq-bbs-wastage",
      topic: "bar-bending-schedule",
      prompt:
        "A bar schedule totals 62.499 kg. With a 5% wastage allowance, what weight is ordered?",
      choices: ["65.62 kg", "62.50 kg", "67.50 kg", "59.37 kg"],
      answer: 0,
      points: 20,
      explanation:
        "Order = 62.499×1.05 = 65.62 kg — the wastage covers cutting off-cuts and laps, and it is added after the schedule, never inside it.",
    },
    {
      id: "sq-mix-water",
      topic: "concrete-mix-design",
      prompt:
        "A mix needs 370 kg/m³ of cement at a water/cement ratio of 0.50. How much water goes into each cubic metre?",
      choices: ["185 kg/m³", "740 kg/m³", "370 kg/m³", "92.5 kg/m³"],
      answer: 0,
      points: 20,
      explanation:
        "Water = cement × w/c = 370×0.50 = 185 kg/m³ — the w/c ratio is a ratio by mass, so the water follows the cement, not the other way round.",
    },
    {
      id: "sq-ew-avg",
      topic: "earthwork-volumes",
      prompt:
        "Two cross-sections have areas 100 m² and 150 m², 6 m apart. What is the end-area volume between them?",
      choices: ["750 m³", "1,500 m³", "375 m³", "900 m³"],
      answer: 0,
      points: 20,
      explanation:
        "V = (100 + 150)/2 × 6 = 750 m³ — the average of the end areas times the distance, the workhorse of earthwork measurement.",
    },
    {
      id: "sq-defl-util",
      topic: "beam-deflection",
      prompt:
        "A beam deflects 8.438 mm on a 6 m span against a span/250 limit. What is its utilisation?",
      choices: ["0.35 — passes", "0.70 — passes", "1.00 — at the limit", "2.84 — fails"],
      answer: 0,
      points: 20,
      explanation:
        "Limit = 6,000/250 = 24 mm; utilisation = 8.438/24 = 0.35 — the beam uses a third of its deflection budget.",
    },
  ],
};
