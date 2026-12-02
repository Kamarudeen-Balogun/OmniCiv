import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import {
  PILE_EXAMPLE,
  PILE_GROUP_EXAMPLE,
} from "@/lib/compute/deep-foundations-examples";

/** Deep foundations: piles & rafts (400 level, Geotechnical track).
 *
 *  Pile capacity, group action and raft design — what carries a building
 *  when shallow footings cannot. The pile and pile-group examples are
 *  hand-verified (no engine module covers them): every number was checked
 *  by hand against the stated inputs, and each example says so in its
 *  summary, assumptions and provenance. The first lesson reuses the
 *  engine's own BEARING_CAPACITY_EXAMPLE as the shallow-footing contrast.
 *  Track-exam values in exam-questions-geotechnical.ts come only from
 *  this course's worked examples, hand-verified ones included.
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
    "Pile capacity, group action and raft design — what carries a building when shallow footings cannot.",
  outcomes: [
    "Decide when a shallow footing cannot work and a deep foundation is needed",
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
          text: "Deep foundations solve the problem by moving the load: **piles** carry it down to a strong layer, or spread it along a long shaft; **rafts** spread it over the whole building footprint so the pressure stays low. The choice is economic as much as technical — piles cost more per building, but a raft that settles 200 mm costs more still. The rest of this course is the pile calculation; the raft lesson closes it.",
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
          note: "Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
          note: "Hand-verified — checked by hand against the stated inputs; not an engine run.",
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
