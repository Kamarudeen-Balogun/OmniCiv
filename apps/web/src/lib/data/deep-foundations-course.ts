import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import {
  PILE_EXAMPLE,
  PILE_GROUP_EXAMPLE,
  PAD_EXAMPLE,
  PAD_EC2_EXAMPLE,
  PAD_ACI_EXAMPLE,
} from "@/lib/compute/deep-foundations-examples";

/** Deep foundations: piles & rafts (400 level, Geotechnical track).
 *
 *  Pile capacity, group action and raft design — what carries a building
 *  when shallow footings cannot. The single-pile example is the engine's
 *  own output (module geotech.pile_capacity, BS 8004); the pile-group
 *  example is the engine's own output too (module geotech.pile_group,
 *  Das — Geotechnical Engineering) — the single-pile capacity and the
 *  unit resistances are given from the single-pile lesson's soil, and the
 *  module compares the individual and block failure modes. The first
 *  lesson reuses the engine's own BEARING_CAPACITY_EXAMPLE as the
 *  shallow-footing contrast, and the pad-footing lesson designs the
 *  reinforced-concrete pad itself from the engine's own PAD_FOOTING_EXAMPLE
 *  (module struct.pad_footing, BS 8110 default, with EC2 and ACI variants
 *  of the same footing).
 *  Track-exam values in exam-questions-geotechnical.ts come from this
 *  course's worked examples and from the pile module's other code-path
 *  goldens (EC7, ACI, pile length).
 */
export const DEEP_FOUNDATIONS_COURSE: Course = {
  id: "deep-foundations",
  title: "Deep foundations: piles & rafts",
  level: "Advanced",
  domain: "Geotechnical",
  curriculumLevel: 400,
  prerequisites: ["bearing-capacity", "mohr-coulomb"],
  icon: "shield",
  summary:
    "Pad-footing RC design, pile capacity, group action and raft design — what carries a building when shallow footings cannot.",
  outcomes: [
    "Decide when a shallow footing cannot work and a deep foundation is needed",
    "Design a pad footing to BS 8110: size the plan, find the steel, and check one-way shear, punching and face shear",
    "Calculate a single pile's capacity from shaft friction and end bearing",
    "Check a pile group for individual and block failure, and take the smaller",
    "Compare bored and driven piles, and say when a raft is the answer",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "when-shallow-fails",
      title: "When shallow footings cannot work",
      minutes: 8,
      summary:
        "A shallow footing needs a strong layer near the surface. When it is not there — or settlement rules it out — the load must go deep.",
      objectives: [
        "State the three reasons a shallow footing fails the design",
        "Compare the shallow allowable pressure with what a pile carries",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A shallow footing works when a competent layer sits within a couple of metres of the surface and the load is modest. It fails the design in three ways: the **bearing capacity** is too low for the load, the **settlement** is too large even though the bearing is adequate, or the ground itself is the problem — soft clay, loose fill, a high water table, or scour. The worked strip footing in the bearing-capacity course allows 222 kPa — about 444 kN per metre of footing. A ten-storey column bringing 5,000 kN would need 11 metres of it. That is the moment to go deep.",
        },
        {
          kind: "figure",
          title: "Bearing capacity against footing width",
          caption: "The worked strip footing at B = 2.0 m reaches q_ult = 666.35 kPa — and only 222 kPa allowable.",
          plot: BEARING_CAPACITY_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "prose",
          text: "Deep foundations solve the problem by moving the load: **piles** carry it down to a strong layer, or spread it along a long shaft; **rafts** spread it over the whole building footprint so the pressure stays low. The choice is economic as much as technical — piles cost more per building, but a raft that settles 200 mm costs more still. Before the load goes deep, though, it is worth seeing what the shallow answer looks like as a reinforced-concrete design: the next lesson sizes and steels a pad footing on that same soil. Then comes the pile calculation, and the raft lesson closes the course.",
        },
        {
          kind: "worked",
          example: BEARING_CAPACITY_EXAMPLE,
          note: "Engine example — module geotech.bearing_capacity, Meyerhof (1963). The shallow contrast for this lesson.",
        },
        {
          kind: "checkpoint",
          key: "shallow-qall",
          type: "fill-value",
          exampleRef: "deep-bearing",
          stepIndex: 6,
          prompt: "What is the allowable bearing pressure of the worked strip footing, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "shallow-meyerhof",
          type: "pick-formula",
          exampleRef: "deep-bearing",
          stepIndex: 4,
          prompt: "Which formula gives the ultimate bearing capacity?",
        },
      ],
    },
    {
      id: "pad-footing",
      title: "Pad footings — sizing the plan, steeling the slab",
      minutes: 12,
      summary:
        "A pad footing is a slab that turns one column load into a pressure the soil can carry, then into steel at the bottom. Size the plan from the bearing pressure, bend it at the column face, and check shear three ways.",
      objectives: [
        "Size a square pad from the column load and the allowable bearing pressure",
        "Find the bending moment at the column face and the steel it needs",
        "Check one-way shear, punching shear and shear at the column face",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **pad footing** is the shallow answer made concrete: a square (or rectangular) slab under one column, thick enough to spread the column load over an area the soil can carry. The design runs in five steps. First the **plan**: the required area is the load divided by the allowable bearing pressure, A = N_Ed / q_allow. Then the **bending**: the soil pushes up on the part of the slab that sticks out past the column, so the slab bends at the column face, with moment M = q·l_c²/2 per metre run, where l_c is the overhang from the face to the edge. Then the **steel**: the moment sizes the bottom bars, but the code minimum often sizes more. Then the **shear checks** — one-way (beam) shear, punching shear around the column, and shear at the column face itself. This lesson designs one footing to BS 8110, then shows the same footing to EC2 and ACI 318.",
        },
        {
          kind: "math",
          latex: "A_{req} = \\frac{N_{Ed}}{q_{allow}}, \\qquad M = \\frac{q\\,l_c^{2}}{2}, \\qquad l_c = \\frac{B - b_c}{2}",
          caption: "Plan area, and the bending moment at the column face.",
        },
        {
          kind: "prose",
          text: "The worked footing carries N_Ed = 1,200 kN from a 400 × 400 mm column onto soil allowing q_allow = 150 kPa, with d = 550 mm and h = 650 mm. The plan needs A_req = 1,200 / 150 = 8.000 m², so B_req = 2,828 mm — rounded up to the next 50 mm, the pad is 2,850 × 2,850 mm, and the applied pressure is q = 147.74 kPa, a utilisation of 0.985. The overhang is l_c = (2,850 − 400) / 2 = 1,225 mm, so the face moment is M = 147.74 × 1.225² / 2 = 110.849 kN·m/m each way. The moment itself needs only 484.3 mm²/m of steel — but the BS 8110 minimum (Table 3.25, 0.13% of the gross section) is 845.0 mm²/m, and the minimum governs, giving 2,408 mm² of bottom steel each way. A lightly loaded footing is still a reinforced footing: the minimum, not the moment, decides the steel.",
        },
        {
          kind: "prose",
          text: "Shear is checked three ways, and all three pass with room. **One-way shear** is taken at a section d from the column face: the demand is V = 284.2 kN against a concrete-alone resistance V_Rd = 520.7 kN. **Punching shear** is checked on the perimeter at 1.5d from the column faces: the stress is v = 0.1284 MPa against v_c = 0.3322 MPa — the column would have to punch a cone out of the slab, and it cannot. **Face shear** at the column perimeter itself is v₀ = 1.364 MPa against a limit of 4.382 MPa. The bar-concentration check (BS 8110 §3.11.3.2) also passes: l_c = 1,225 mm against 1,538 mm, so the bars can stay uniformly spread. Bearing governs the whole design at a utilisation of 0.985 — the footing is as small as the soil allows, and everything else has margin.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "One load, two jobs — and the fine print",
          text: "This design uses one load N_Ed for both the plan sizing and the RC design. Strictly, BS 8110 sizes the plan on service loads (1.0G_k + 1.0Q_k) and designs the concrete on ultimate loads (1.4G_k + 1.6Q_k) — split them where the code requires it. The footing is concentric and axially loaded only: no moment, no eccentricity, no inclined load, and a uniform bearing pressure. Self-weight is not in N_Ed, and settlement is out of scope — add the weight if it is material, and check settlement separately.",
        },
        {
          kind: "worked",
          example: PAD_EXAMPLE,
          note: "Engine example — module struct.pad_footing, BS 8110-1:1997 §3.11.",
        },
        {
          kind: "prose",
          text: "The same footing to the other two codes keeps the same plan and the same moment — the soil and the load do not change — but the steel and the shear numbers move. To **EC2**, the moment needs 487.9 mm²/m and the §9.2.1.1 minimum is 828.4 mm²/m, which governs; one-way shear resistance is 609.9 kN (set by v_min), and punching on the control perimeter at 2d is only 0.0494 MPa against 0.3891 MPa, because the perimeter sits further out and catches more slab. To **ACI 318**, the Whitney block needs 537.5 mm²/m, but the §13.3.3.2 minimum (0.0018·b·h) is 1,170.0 mm²/m — the highest minimum of the three — and it governs; one-way shear resistance is 1,094.7 kN, and punching on the d/2 perimeter is 0.5104 MPa against 1.3556 MPa. The lesson is in the comparison: the plan and the moment are code-independent, while the minima and the punching perimeters are where the codes differ.",
        },
        {
          kind: "worked",
          example: PAD_EC2_EXAMPLE,
          note: "Engine example — module struct.pad_footing, EC2 (BS EN 1992-1-1 + BS EN 1997-1). Same footing as the BS 8110 example.",
        },
        {
          kind: "worked",
          example: PAD_ACI_EXAMPLE,
          note: "Engine example — module struct.pad_footing, ACI 318-19 Ch. 13. Same footing as the BS 8110 example.",
        },
        {
          kind: "checkpoint",
          key: "pad-pressure",
          type: "fill-value",
          exampleRef: "deep-pad",
          stepIndex: 3,
          prompt: "What is the applied bearing pressure of the worked pad footing, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "pad-moment",
          type: "fill-value",
          exampleRef: "deep-pad",
          stepIndex: 4,
          prompt: "What is the bending moment at the column face, in kN·m/m?",
        },
        {
          kind: "checkpoint",
          key: "pad-moment-formula",
          type: "pick-formula",
          exampleRef: "deep-pad",
          stepIndex: 4,
          prompt: "Which formula gives the bending moment at the column face?",
        },
        {
          kind: "checkpoint",
          key: "pad-minsteel",
          type: "fill-value",
          exampleRef: "deep-pad",
          stepIndex: 6,
          prompt: "What is the minimum bottom steel for the worked pad footing, in mm²/m?",
        },
        {
          kind: "checkpoint",
          key: "pad-shear",
          type: "fill-value",
          exampleRef: "deep-pad",
          stepIndex: 7,
          prompt: "What is the one-way shear resistance of the worked pad footing, in kN?",
        },
        {
          kind: "checkpoint",
          key: "pad-punch",
          type: "fill-value",
          exampleRef: "deep-pad",
          stepIndex: 8,
          prompt: "What is the punching shear stress on the 1.5d perimeter, in MPa?",
        },
      ],
    },
    {
      id: "single-pile-capacity",
      title: "Single pile capacity — shaft plus base",
      minutes: 10,
      summary:
        "A pile carries load two ways: friction along its shaft and bearing at its base. In clay, the shaft usually does most of the work.",
      objectives: [
        "Calculate shaft resistance by the α-method",
        "Calculate end-bearing resistance and the allowable capacity",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A pile's ultimate capacity is the sum of two mechanisms: **shaft resistance** Q_s = f_s·A_s, the friction between the pile wall and the soil along its length, and **end-bearing resistance** Q_b = q_b·A_b, the soil pushing back at the base. In clay the shaft friction is f_s = α·c_u — the adhesion factor α (less than 1, because the clay remoulds against the pile) times the undrained strength. The end bearing is q_b = N_c·c_u with N_c = 9, the deep-foundation value.",
        },
        {
          kind: "math",
          latex: "Q_u = Q_s + Q_b, \\qquad Q_s = \\alpha\\,c_u\\,\\pi\\,D\\,L, \\qquad Q_b = N_c\\,c_u\\,\\frac{\\pi D^2}{4}",
          caption: "Ultimate pile capacity — shaft plus base.",
        },
        {
          kind: "prose",
          text: "The worked pile is bored, 0.6 m diameter and 15 m long, in clay with c_u = 60 kPa along the shaft and 80 kPa at the base: shaft resistance 1,187.5 kN (85% of the total) and end bearing 203.6 kN, giving Q_u = 1,391.1 kN and 556.4 kN allowable at FS = 2.5. A long pile in clay is a friction pile — the shaft does the work, and making it longer helps far more than making it fatter. A short pile founded on rock is the opposite: the base does the work.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "α depends on how the pile is made",
          text: "A bored pile remoulds the clay as it is drilled, so α = 0.7 here. A driven pile displaces and densifies the soil instead, and takes a higher α — sometimes above 1.0 in soft clay. The installation method is part of the calculation, not an afterthought.",
        },
        {
          kind: "worked",
          example: PILE_EXAMPLE,
          note: "Engine example — module geotech.pile_capacity, BS 8004 (α-method).",
        },
        {
          kind: "checkpoint",
          key: "pile-qu",
          type: "fill-value",
          exampleRef: "deep-pile",
          stepIndex: 5,
          prompt: "What is the ultimate capacity of the worked pile, in kN?",
        },
        {
          kind: "checkpoint",
          key: "pile-qu-formula",
          type: "pick-formula",
          exampleRef: "deep-pile",
          stepIndex: 5,
          prompt: "Which formula gives the ultimate pile capacity?",
        },
        {
          kind: "checkpoint",
          key: "pile-qa",
          type: "fill-value",
          exampleRef: "deep-pile",
          stepIndex: 6,
          prompt: "What is the allowable capacity of the worked pile, in kN?",
        },
      ],
    },
    {
      id: "pile-groups",
      title: "Pile groups — individuals against the block",
      minutes: 9,
      summary:
        "Piles in a group can fail one by one, or as one big block. Check both — the group is as weak as its weakest mode.",
      objectives: [
        "Find a group's block width and block capacity",
        "Take the smaller of the individual sum and the block capacity",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Piles are rarely alone — they come in groups under a pile cap, and a group has two failure modes. Either each pile fails on its own, giving n × Q_u, or the whole group fails as one big block: the soil between the piles moves with them, and the block's shaft is its outer perimeter while its base is the group's whole footprint. The group capacity is the smaller of the two — and which one governs depends on the spacing, the soil and the numbers.",
        },
        {
          kind: "math",
          latex: "Q_{u,group} = \\min(n\\,Q_u,\\,Q_{u,block}), \\qquad B = 2s + D",
          caption: "Group capacity is the weaker of the two failure modes.",
        },
        {
          kind: "prose",
          text: "The worked group is 3 × 3 piles at 1.8 m spacing (3D, the usual minimum): nine individuals give 12,519.9 kN, while the 4.2 m block gives 23,284.8 kN — the individuals govern, so the group carries 12,519.9 kN. In a tighter group, or a weaker clay, the block can govern instead: its base grows with the square of the block width while its shaft grows only with the perimeter, so wide groups in soft clay are the ones to watch. Spacing closer than 3D overlaps the piles' stress bulbs and loses efficiency — the minimum exists for a reason.",
        },
        {
          kind: "worked",
          example: PILE_GROUP_EXAMPLE,
          note: "Engine example — module geotech.pile_group, Das — Geotechnical Engineering.",
        },
        {
          kind: "checkpoint",
          key: "group-qu",
          type: "fill-value",
          exampleRef: "deep-group",
          stepIndex: 4,
          prompt: "What is the capacity of the worked 3 × 3 pile group, in kN?",
        },
        {
          kind: "checkpoint",
          key: "group-block",
          type: "pick-formula",
          exampleRef: "deep-group",
          stepIndex: 3,
          prompt: "Which formula gives the block-failure capacity?",
        },
      ],
    },
    {
      id: "pile-types-installation",
      title: "Pile types, installation and testing",
      minutes: 8,
      summary:
        "Bored or driven, concrete or steel — and the tests that prove the pile you designed is the pile you got.",
      objectives: [
        "Compare bored and driven piles",
        "State what negative skin friction does, and how piles are tested",
      ],
      blocks: [
        {
          kind: "prose",
          text: "**Bored piles** are drilled, then concreted in place: quiet, vibration-free, and good next to existing buildings — but the bore can collapse in loose ground, and the clay remoulds, so α is lower. **Driven piles** are hammered or jacked in: fast, and the driving densifies the soil and raises α — but noisy, vibrating, and they can damage neighbours. **CFA (continuous flight auger)** piles split the difference: drilled with a hollow auger and concreted through it, fast and quiet. Steel H-piles and tubes suit hard driving and high loads; timber piles still serve light, temporary works.",
        },
        {
          kind: "prose",
          text: "Two hazards deserve their names. **Negative skin friction** is the shaft working backwards: when the ground around a pile settles (a new fill, a consolidating clay), it drags the pile down instead of holding it up, adding load rather than resistance. And a pile is only as good as its installation — so piles are **tested**: a maintained load test on one pile proves the capacity, a dynamic test (PDA) checks many quickly, and an integrity test (sonic logging, low-strain) finds a neck or a void in the concrete before the building finds it.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Design the test, not just the pile",
          text: "A pile design without a testing plan is a hope, not a design. The load test is the only proof the capacity calculation was right — and it tests one pile, so the factor of safety carries the rest.",
        },
      ],
    },
    {
      id: "rafts",
      title: "Rafts — spreading the load",
      minutes: 9,
      summary:
        "When the columns are close and the soil is weak, one big slab — the raft — spreads the load so thinly that the soil can carry it.",
      objectives: [
        "State when a raft beats isolated footings or piles",
        "Explain what a raft does about settlement and uplift",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **raft** (or mat) is a single slab under the whole building. It wins when the isolated footings would cover more than half the footprint anyway — the columns are close, the loads are heavy, the soil is weak. By spreading the load over the whole area, the contact pressure falls to something the soil can carry, and because the raft is stiff it bridges local soft spots and settles more evenly than separate footings would.",
        },
        {
          kind: "prose",
          text: "A raft's design is a bearing check and a settlement check, like a footing — but with two extras. First, **differential settlement**: the raft's stiffness is what keeps it small, and a flexible raft settles like separate footings. Second, **uplift**: a basement raft below the water table is pushed up by hydrostatic pressure, and the building's weight — or tension piles — must hold it down. A raft on piles (a piled raft) splits the load between the slab and the piles, and is the economical answer when a pure raft settles too much but full piles are overkill.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Raft or piles — the deciding question",
          text: "Ask what the strong layer is and how deep it sits. If a competent layer is within reach, piles to it are usually cheaper. If the ground is uniformly weak to depth, a raft spreading the load — or a piled raft sharing it — is the answer.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "deep-when",
      topic: "when-shallow-fails",
      core: true,
      prompt: "A shallow footing fails the design when:",
      choices: [
        "The bearing capacity is too low, the settlement is too large, or the ground itself is unsuitable",
        "The footing is square rather than rectangular",
        "The concrete grade is below C30",
        "The building has more than two floors",
      ],
      answer: 0,
      points: 20,
      explanation: "Bearing, settlement, or the ground — any one of the three sends the load deep.",
    },
    {
      id: "deep-strip-load",
      topic: "when-shallow-fails",
      prompt: "The worked strip footing allows 222 kPa, or 444 kN per metre. A column bringing 5,000 kN would need about:",
      choices: ["2 m of footing", "5 m of footing", "11 m of footing", "22 m of footing"],
      answer: 2,
      points: 20,
      explanation: "5,000 ÷ 444 ≈ 11 m — that is the moment to go deep.",
    },
    {
      id: "deep-pad-plan",
      topic: "pad-footing",
      core: true,
      prompt: "A column brings 1,200 kN to soil allowing 150 kPa. The pad footing's required plan area is:",
      choices: ["4.000 m²", "8.000 m²", "12.000 m²", "18.000 m²"],
      answer: 1,
      points: 20,
      explanation: "A = N_Ed / q_allow = 1,200 / 150 = 8.000 m² — a 2,850 mm square once rounded up to the next 50 mm.",
    },
    {
      id: "deep-pad-moment-face",
      topic: "pad-footing",
      core: true,
      prompt: "The bending moment in a pad footing is taken at:",
      choices: [
        "The edge of the footing",
        "The column face — the soil beyond it bends the slab",
        "One effective depth d from the column face",
        "The centre of the column",
      ],
      answer: 1,
      points: 20,
      explanation: "M = q·l_c²/2 with l_c measured from the column face: 110.849 kN·m/m for the worked footing.",
    },
    {
      id: "deep-pad-minsteel",
      topic: "pad-footing",
      core: true,
      prompt: "The worked footing's moment needs 484.3 mm²/m of steel, but the design provides 845.0 mm²/m because:",
      choices: [
        "The shear check failed and extra steel was added",
        "The BS 8110 minimum steel (Table 3.25) governs over the moment steel",
        "The concrete grade is too low",
        "The footing is too small for the load",
      ],
      answer: 1,
      points: 20,
      explanation: "The minimum (0.13% of the gross section, 845.0 mm²/m) beats the 484.3 the moment needs — a lightly loaded footing is still a reinforced footing.",
    },
    {
      id: "deep-pad-oneway",
      topic: "pad-footing",
      prompt: "One-way (beam) shear in a pad footing is checked at a section:",
      choices: [
        "At the column face",
        "One effective depth d from the column face",
        "1.5d from the column face",
        "At the edge of the footing",
      ],
      answer: 1,
      points: 20,
      explanation: "At d from the face the demand is V = 284.2 kN against V_Rd = 520.7 kN — it passes with margin.",
    },
    {
      id: "deep-pad-punch",
      topic: "pad-footing",
      prompt: "Punching shear in the worked BS 8110 footing is checked on a perimeter at:",
      choices: [
        "d/2 from the column faces — that is the ACI perimeter",
        "d from the column faces",
        "1.5d from the column faces",
        "2d from the column faces — that is the EC2 perimeter",
      ],
      answer: 2,
      points: 20,
      explanation: "BS 8110 puts the first punching perimeter at 1.5d: v = 0.1284 MPa against v_c = 0.3322 MPa. EC2 uses 2d, ACI uses d/2.",
    },
    {
      id: "deep-pad-codes",
      topic: "pad-footing",
      prompt: "The same footing needs 845.0 mm²/m to BS 8110, 828.4 mm²/m to EC2 and 1,170.0 mm²/m to ACI 318. The steel differs while the moment (110.849 kN·m/m) is identical because:",
      choices: [
        "Each code uses a different column load",
        "The moment steel is similar in all three — the code minima differ, and the minimum governs in each",
        "Each code uses a different footing size",
        "The concrete strength changes between codes",
      ],
      answer: 1,
      points: 20,
      explanation: "Moment steel is 484.3 / 487.9 / 537.5 mm²/m across the three codes; the minima (845.0 / 828.4 / 1,170.0) are what you actually provide.",
    },
    {
      id: "deep-pad-governs",
      topic: "pad-footing",
      prompt: "What governs the worked footing's utilisation of 0.985?",
      choices: [
        "Bearing — the applied pressure is 147.74 kPa against 150 kPa allowed",
        "One-way shear — 284.2 kN against 520.7 kN",
        "Punching shear — 0.1284 MPa against 0.3322 MPa",
        "Face shear — 1.364 MPa against 4.382 MPa",
      ],
      answer: 0,
      points: 20,
      explanation: "Bearing is at 0.985; one-way shear is 0.546, punching 0.387 and face shear 0.311. The footing is as small as the soil allows.",
    },
    {
      id: "deep-pile-mechanisms",
      topic: "single-pile-capacity",
      core: true,
      prompt: "A pile's ultimate capacity is:",
      choices: [
        "Shaft resistance only",
        "End-bearing resistance only",
        "Shaft resistance plus end-bearing resistance",
        "The larger of shaft and end-bearing resistance",
      ],
      answer: 2,
      points: 20,
      explanation: "Q_u = Q_s + Q_b — 1,187.5 + 203.6 = 1,391.1 kN for the worked pile.",
    },
    {
      id: "deep-alpha",
      topic: "single-pile-capacity",
      prompt: "The adhesion factor α in f_s = α·c_u is less than 1 because:",
      choices: [
        "The pile is too short",
        "The clay remoulds against the pile wall and never grips with its full strength",
        "The pile is bored, not driven",
        "The factor of safety is 2.5",
      ],
      answer: 1,
      points: 20,
      explanation: "Remoulding weakens the contact. A driven pile densifies the soil instead and takes a higher α.",
    },
    {
      id: "deep-shaft-share",
      topic: "single-pile-capacity",
      prompt: "In the worked pile, the shaft carries about what share of the capacity?",
      choices: ["15%", "50%", "85%", "100%"],
      answer: 2,
      points: 20,
      explanation: "1,187.5 of 1,391.1 kN — a long pile in clay is a friction pile.",
    },
    {
      id: "deep-nc9",
      topic: "single-pile-capacity",
      prompt: "The end-bearing factor N_c = 9 for a pile, far above a shallow footing's N_c, because:",
      choices: [
        "The pile is made of concrete",
        "The soil at depth is confined",
        "The pile is longer",
        "The factor of safety is higher",
      ],
      answer: 1,
      points: 20,
      explanation: "Deep soil is confined on all sides, so it bears far more than the same soil at the surface.",
    },
    {
      id: "deep-group-modes",
      topic: "pile-groups",
      core: true,
      prompt: "A pile group's capacity is:",
      choices: [
        "Always n × the single-pile capacity",
        "Always the block-failure capacity",
        "The smaller of n × single-pile capacity and the block-failure capacity",
        "The larger of the two",
      ],
      answer: 2,
      points: 20,
      explanation: "Both modes must be checked — the group is as weak as its weakest mode.",
    },
    {
      id: "deep-block-width",
      topic: "pile-groups",
      prompt: "A 3 × 3 group at 1.8 m spacing with 0.6 m piles has block width:",
      choices: ["1.8 m", "3.6 m", "4.2 m — two spacings plus one diameter", "5.4 m"],
      answer: 2,
      points: 20,
      explanation: "B = 2s + D = 3.6 + 0.6 = 4.2 m.",
    },
    {
      id: "deep-spacing",
      topic: "pile-groups",
      prompt: "Pile spacing below about 3 diameters is avoided because:",
      choices: [
        "The piles become too expensive",
        "Their stress bulbs overlap and the group loses efficiency",
        "The pile cap becomes too thick",
        "Driving becomes impossible",
      ],
      answer: 1,
      points: 20,
      explanation: "Close piles interfere — the group carries less than n × one pile.",
    },
    {
      id: "deep-bored-vs-driven",
      topic: "pile-types-installation",
      prompt: "A bored pile, compared with a driven pile in the same clay, typically has:",
      choices: [
        "A higher adhesion factor α",
        "A lower α, because drilling remoulds the clay — but it is quiet and vibration-free",
        "The same α",
        "No shaft resistance at all",
      ],
      answer: 1,
      points: 20,
      explanation: "Bored α = 0.7 here; driven piles densify the soil and take a higher α — at the cost of noise and vibration.",
    },
    {
      id: "deep-negative-skin",
      topic: "pile-types-installation",
      prompt: "Negative skin friction is:",
      choices: [
        "Friction that resists the pile's load",
        "Settling ground dragging the pile down — adding load instead of resistance",
        "Friction on the pile's base",
        "A test that finds voids in the concrete",
      ],
      answer: 1,
      points: 20,
      explanation: "When the ground settles (new fill, consolidating clay), it pulls the pile down with it.",
    },
    {
      id: "deep-pile-tests",
      topic: "pile-types-installation",
      prompt: "A maintained load test on a pile proves:",
      choices: [
        "The concrete's strength",
        "The pile's capacity directly — it is the only proof the calculation was right",
        "The soil's Atterberg limits",
        "The group efficiency",
      ],
      answer: 1,
      points: 20,
      explanation: "Load the pile and watch it settle — the test is the proof. Integrity tests find defects; they do not prove capacity.",
    },
    {
      id: "deep-raft-when",
      topic: "rafts",
      core: true,
      prompt: "A raft beats isolated footings when:",
      choices: [
        "The footings would cover more than half the footprint anyway, and the soil is weak",
        "The building is single-storey",
        "The soil is rock",
        "The columns are far apart",
      ],
      answer: 0,
      points: 20,
      explanation: "Close columns, heavy loads, weak soil — one stiff slab spreads the pressure and settles evenly.",
    },
    {
      id: "deep-raft-uplift",
      topic: "rafts",
      prompt: "A basement raft below the water table must also be checked for:",
      choices: [
        "Uplift — hydrostatic pressure pushing the slab up",
        "Wind load on the slab",
        "Earthquake load on the slab",
        "Thermal expansion of the slab",
      ],
      answer: 0,
      points: 20,
      explanation: "Water pushes up with ρgh — the building's weight or tension piles must hold the raft down.",
    },
    {
      id: "order-deep-pile",
      kind: "order-steps",
      topic: "single-pile-capacity",
      core: true,
      prompt:
        "Finding a single pile's capacity follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PILE_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Shaft area and unit friction first, then shaft resistance, then the end bearing, then the sum and the allowable.",
    },
    {
      id: "order-deep-pad",
      kind: "order-steps",
      topic: "pad-footing",
      core: true,
      prompt:
        "Designing a pad footing follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PAD_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Plan size and bearing pressure first, then the face moment, then the flexure steel and its minimum, then the three shear checks, and the governing utilisation last.",
    },
    {
      id: "graph-bearing-curve",
      kind: "read-graph",
      topic: "when-shallow-fails",
      prompt:
        "Read the bearing-capacity curve of the worked strip footing: what is the ultimate bearing capacity at a footing width B = 2.0 m? Give your answer in kPa (within 5%).",
      plot: BEARING_CAPACITY_EXAMPLE.plot as PlotSpec,
      expected: 666.35,
      unit: "kPa",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The marker sits at B = 2.0 m, q_ult = 666.35 kPa — the gross ultimate capacity before the factor of safety.",
    },
  ],
};
