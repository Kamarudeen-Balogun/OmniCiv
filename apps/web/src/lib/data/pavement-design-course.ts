import type { Course } from "./learn";
import {
  PAVEMENT_FLEXIBLE_EXAMPLE,
  PAVEMENT_RIGID_EXAMPLE,
  PAVEMENT_TRAFFIC_EXAMPLE,
} from "@/lib/compute/pavement-design-examples";

/** Pavement design & highway materials (400 level, Surveying & Highways track).
 *
 *  Flexible and rigid pavement design and the materials they are built
 *  from. All three worked examples are the engine's own output (modules
 *  transport.pavement_traffic, transport.pavement_flexible and
 *  transport.pavement_rigid, AASHTO 1993) — no hand-verified example
 *  remains for this course. The road is the same one throughout
 *  (AADT 5,000, subgrade CBR 7.5%), so the lessons build on each other.
 *  Track-exam values in exam-questions-water-surveying.ts come only from
 *  this course's worked examples.
 */
export const PAVEMENT_DESIGN_COURSE: Course = {
  id: "pavement-design",
  title: "Pavement design & highway materials",
  level: "Advanced",
  domain: "Transportation",
  curriculumLevel: 400,
  prerequisites: ["horizontal-vertical-alignment"],
  icon: "grid",
  summary:
    "Flexible and rigid pavement design and the materials they are built from.",
  outcomes: [
    "Convert traffic into design ESALs over the design life",
    "Design a flexible pavement by the AASHTO structural number",
    "Check a concrete slab by Westergaard's stress",
    "Say how a pavement fails — and what maintenance answers it",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "traffic-loading",
      title: "Traffic loading — the ESAL",
      minutes: 9,
      summary:
        "Pavements are designed for axles, not vehicles. The ESAL turns mixed traffic into standard 80 kN axles over the design life.",
      objectives: [
        "Convert AADT into daily ESALs in the design lane",
        "Apply the growth factor to get design ESALs",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A car's axle does almost no damage; a truck's does nearly all of it. Pavement design therefore counts **equivalent single-axle loads (ESALs)** — 80 kN standard axles — not vehicles. A heavy vehicle is worth its **truck factor** in ESALs (1.5 here), cars are worth almost nothing, and only the design lane matters: half the traffic goes each way, and 80% of that uses the outer lane. The worked road's 5,000 AADT becomes just 240 ESALs a day in the design lane.",
        },
        {
          kind: "math",
          latex: "ESAL_{day} = AADT \\times \\%HV \\times DD \\times LDF \\times TF, \\qquad W_{18} = ESAL_{day} \\times 365 \\times G, \\qquad G = \\frac{(1 + r)^n - 1}{r}",
          caption: "Daily ESALs, the growth factor, and the design ESALs.",
        },
        {
          kind: "prose",
          text: "Traffic grows, so the design load is not today's daily ESALs times the design life — it is today's times the **growth factor** G, which compounds the growth rate over the life. At 3% over 20 years, G = 26.87: the road carries 26.87 years' worth of today's traffic, or 2.35 million ESALs. Damage grows with the fourth power of axle load, so a 10% overload is a 46% increase in damage — enforcement matters more than the design method.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The fourth-power law",
          text: "Pavement damage grows with the fourth power of axle load: double the load, sixteen times the damage. The truck factor already hides this — an overloaded truck is worth far more ESALs than its weight suggests, and the design ESALs are only as honest as the enforcement behind them.",
        },
        {
          kind: "worked",
          example: PAVEMENT_TRAFFIC_EXAMPLE,
          note: "Engine example — module transport.pavement_traffic, AASHTO 1993 traffic method.",
        },
        {
          kind: "checkpoint",
          key: "traffic-w18",
          type: "fill-value",
          exampleRef: "pavement-traffic",
          stepIndex: 2,
          prompt: "What are the design ESALs over the 20-year life?",
        },
        {
          kind: "checkpoint",
          key: "traffic-w18-formula",
          type: "pick-formula",
          exampleRef: "pavement-traffic",
          stepIndex: 2,
          prompt: "Which formula gives the design ESALs?",
        },
      ],
    },
    {
      id: "flexible-aashto",
      title: "Flexible pavements — the AASHTO structural number",
      minutes: 10,
      summary:
        "Each layer contributes a1·D1 to the structural number. Add them up, beat the required SN, and the pavement is adequate.",
      objectives: [
        "Find the subgrade modulus from CBR",
        "Calculate the provided structural number and compare it with the required one",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A flexible pavement is layers: asphalt surface, granular base, granular subbase, subgrade. The AASHTO method collapses them into one number, the **structural number** SN = a₁D₁ + a₂D₂m₂ + a₃D₃m₃ — each layer's coefficient times its thickness (in inches), with drainage coefficients m for the granular layers. The required SN comes from the AASHTO 1993 design equation for the design traffic, the reliability level, the serviceability loss and the subgrade modulus — and because SN sits inside logarithms on both sides of that equation, there is no closed form: the engine solves it iteratively (by bisection) and verifies the solve by substituting SN_req back into the equation. Provide more than required, and the pavement is adequate.",
        },
        {
          kind: "math",
          latex: "SN = a_1D_1 + a_2D_2m_2 + a_3D_3m_3, \\qquad M_r = 10 \\times CBR",
          caption: "The structural number, and the subgrade modulus from CBR.",
        },
        {
          kind: "prose",
          text: "The worked road carries 2.35 million ESALs on a CBR 7.5% subgrade (M_r = 75 MPa) and needs SN = 3.47 at 90% reliability — solved from the equation, not read off a nomograph (the old nomograph reading was 3.40). The proposed section — 100 mm asphalt, 175 mm base, 200 mm subbase — provides SN = 3.56: adequate, with 0.09 to spare. Note the base is 175 mm, not 150 mm: with the exact millimetre-to-inch conversion (100 mm = 3.94 in, not 4 in) a 150 mm base provides only SN = 3.43 and FAILS against 3.47 — the rounded-inch arithmetic hid a real shortfall. The asphalt contributes the most per millimetre (a₁ = 0.44), the base less (0.14), the subbase least (0.11) — so the design trades expensive asphalt against cheap granular thickness, and the cheapest adequate section is the one that just beats the required SN.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The required SN is solved, not read off a chart",
          text: "The AASHTO nomograph returns about 3.40 for this traffic, reliability and subgrade — the equation itself gives 3.47. The engine solves the equation by bisection and checks the solve by substitution (RHS at SN = 3.47 is 6.372 = log₁₀(W18)), so the required SN is a computed value with its own worked step, not an input.",
        },
        {
          kind: "worked",
          example: PAVEMENT_FLEXIBLE_EXAMPLE,
          note: "Engine example — module transport.pavement_flexible, AASHTO 1993 equation (SN_req solved by bisection).",
        },
        {
          kind: "checkpoint",
          key: "flex-sn-req",
          type: "fill-value",
          exampleRef: "pavement-flexible",
          stepIndex: 1,
          prompt: "What structural number does the AASHTO equation require for this road?",
        },
        {
          kind: "checkpoint",
          key: "flex-sn",
          type: "fill-value",
          exampleRef: "pavement-flexible",
          stepIndex: 4,
          prompt: "What is the provided structural number of the proposed section?",
        },
        {
          kind: "checkpoint",
          key: "flex-sn-formula",
          type: "pick-formula",
          exampleRef: "pavement-flexible",
          stepIndex: 4,
          prompt: "Which formula gives the provided structural number?",
        },
      ],
    },
    {
      id: "rigid-pavement",
      title: "Rigid pavements — the concrete slab",
      minutes: 10,
      summary:
        "A concrete slab spreads the wheel load by bending. Westergaard's stress, against the flexural strength, decides whether it fatigues.",
      objectives: [
        "Calculate the Westergaard interior stress",
        "Use the stress ratio to judge fatigue",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A rigid pavement is a concrete slab, and it works differently from a flexible one: instead of spreading the load through layers, the slab **bends** and spreads it itself. **Westergaard's equation** gives the stress under the wheel: σ = 0.316·P/h²·[4·log₁₀(l/b) + 1.069], where h is the slab thickness, l the radius of relative stiffness (slab versus subgrade) and b the equivalent radius of the contact — and l is computed from the slab and subgrade stiffness, l = [E·h³/(12·(1−μ²)·k)]^¼, never taken as a given. The stress falls with the square of the thickness — 20 mm more slab cuts the stress by about a fifth.",
        },
        {
          kind: "math",
          latex: "\\sigma_i = \\frac{0.316\\,P}{h^2}\\left[4\\,\\log_{10}\\!\\left(\\frac{l}{b}\\right) + 1.069\\right], \\qquad SR = \\frac{\\sigma_i}{f_{r}}",
          caption: "Westergaard interior stress, and the stress ratio against flexural strength.",
        },
        {
          kind: "prose",
          text: "The worked slab is 200 mm thick under a 50 kN wheel: the computed radius of relative stiffness is l = 799.81 mm and the contact radius is b = 140.68 mm, giving an interior stress of 1.615 MPa against a 4.5 MPa flexural strength — a stress ratio of 0.36. Below a ratio of about 0.45, concrete effectively never fatigues at that position. But the interior is the kindest case: the edge stress is 2.415 MPa and GOVERNS, with a ratio of 0.537 — above 0.45, so the edge has a finite fatigue life even though the slab is not overstressed (2.415 < 4.5 MPa). The design checks all three positions — interior, edge and corner — because a slab that passes at mid-slab can still fatigue at the edge.",
        },
        {
          kind: "worked",
          example: PAVEMENT_RIGID_EXAMPLE,
          note: "Engine example — module transport.pavement_rigid, Westergaard stresses (AASHTO 1993 rigid background).",
        },
        {
          kind: "checkpoint",
          key: "rigid-sigma",
          type: "fill-value",
          exampleRef: "pavement-rigid",
          stepIndex: 2,
          prompt: "What is the Westergaard interior stress under the wheel, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "rigid-sigma-formula",
          type: "pick-formula",
          exampleRef: "pavement-rigid",
          stepIndex: 2,
          prompt: "Which formula gives the Westergaard interior stress?",
        },
        {
          kind: "checkpoint",
          key: "rigid-sigma-edge",
          type: "fill-value",
          exampleRef: "pavement-rigid",
          stepIndex: 3,
          prompt: "What is the governing edge stress, in MPa?",
        },
      ],
    },
    {
      id: "materials-compaction",
      title: "Highway materials — asphalt, concrete and the subgrade",
      minutes: 8,
      summary:
        "The pavement is only as good as its materials: the asphalt mix, the concrete, and the subgrade they sit on — compacted to the density the design assumed.",
      objectives: [
        "State what each pavement layer is made of and why",
        "Explain why compaction to the specified density matters",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The asphalt surface is bitumen holding aggregate together: the bitumen gives flexibility and waterproofing, the aggregate gives strength and skid resistance. The mix is designed by Marshall or Superpave methods — bitumen content, air voids, stability — and laid hot, then compacted before it cools. The base and subbase are crushed rock or stabilised soil, compacted to a specified density (usually 95–98% of the laboratory maximum, the same Proctor logic as the soil-index course). The subgrade is the natural soil, and its CBR decides the whole design — a CBR of 7.5% is a decent subgrade; below 3% the design changes entirely, usually with stabilisation or a capping layer.",
        },
        {
          kind: "prose",
          text: "Compaction is where designs are won or lost. The laboratory Proctor gives the optimum moisture and maximum density; the field must match them, checked by sand-cone or nuclear density tests. A base compacted to 90% instead of 98% loses a large part of its layer coefficient — the SN the design counted on is not there, and the pavement ruts early. The materials lesson of the soil course (OMC, MDD) is the same test, on the same soil, for the same reason.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Water is the enemy",
          text: "Every pavement failure starts with water getting in: it softens the subgrade, strips bitumen from aggregate, and pumps fines out of joints. Drainage — the m coefficients in the SN formula — is not a detail; it is the difference between a pavement that lasts its design life and one that does not.",
        },
      ],
    },
    {
      id: "distress-maintenance",
      title: "Distress and maintenance — how pavements fail",
      minutes: 8,
      summary:
        "Rutting, cracking, faulting, potholes — each distress names its cause, and each cause names its maintenance.",
      objectives: [
        "Name the main flexible and rigid distresses and their causes",
        "Match a distress to its maintenance",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Flexible pavements fail by **rutting** (the wheelpaths sink — weak asphalt, weak base, or a soft subgrade), **fatigue cracking** (alligator cracking from repeated bending), **thermal cracking** (transverse cracks from cold), and **ravelling** (aggregate coming loose as the bitumen ages). Rigid pavements fail by **joint faulting** (one slab edge higher than the next, from pumping fines out), **corner breaks**, and **punchouts**. Each distress is a diagnosis: rutting in the wheelpath with the asphalt intact points at the base; alligator cracking points at fatigue; faulting points at the joints and the drainage.",
        },
        {
          kind: "prose",
          text: "Maintenance answers the diagnosis, not the symptom. A thin **overlay** adds structural number to a tired flexible pavement; **crack sealing** keeps water out of the cracks that would otherwise grow them; **slab stabilisation** (grouting under a faulted joint) stops the pumping; **patching** replaces what has already failed. The measure of a network is the **IRI** (International Roughness Index) — the ride quality the user actually feels — and the maintenance budget is spent where the IRI is worst per naira, not where the complaints are loudest.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Design life is a promise, not a guarantee",
          text: "The 20-year design life assumes the traffic, the materials and the drainage the design counted on. Overloaded trucks, poor compaction or blocked drains each shorten it — and the distresses above are how the shortening shows.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "pave-esal-def",
      topic: "traffic-loading",
      core: true,
      prompt: "An ESAL is:",
      choices: [
        "One heavy vehicle",
        "One 80 kN standard-axle pass — the unit pavement damage is counted in",
        "One day of traffic",
        "One kilometre of road",
      ],
      answer: 1,
      points: 20,
      explanation: "ESAL = equivalent single-axle load, 80 kN. A truck is worth its truck factor in ESALs; cars are worth almost nothing.",
    },
    {
      id: "pave-design-lane",
      topic: "traffic-loading",
      prompt: "The design lane's daily ESALs use a directional distribution of 0.5 and a lane factor of 0.8 because:",
      choices: [
        "Half the traffic goes each way, and 80% of that uses the outer (design) lane",
        "Half the trucks are overloaded",
        "The road has two lanes total",
        "The growth rate is 3%",
      ],
      answer: 0,
      points: 20,
      explanation: "Only the heavy vehicles in the design lane damage the design — 5,000 × 0.08 × 0.5 × 0.8 × 1.5 = 240 ESALs/day.",
    },
    {
      id: "pave-growth",
      topic: "traffic-loading",
      prompt: "The growth factor G = 26.87 over a 20-year life at 3% growth means:",
      choices: [
        "Traffic grows by 26.87% over the life",
        "The road carries 26.87 years' worth of today's traffic — more than 20 years, because growth compounds",
        "The design life is 26.87 years",
        "The AADT grows to 26.87 times its start",
      ],
      answer: 1,
      points: 20,
      explanation: "G = ((1.03)²⁰ − 1)/0.03 = 26.87 — compound growth, not simple multiplication.",
    },
    {
      id: "pave-fourth-power",
      topic: "traffic-loading",
      prompt: "Pavement damage grows with axle load to the:",
      choices: ["First power", "Second power", "Fourth power", "Tenth power"],
      answer: 2,
      points: 20,
      explanation: "Fourth power: double the load, sixteen times the damage. A 10% overload is a 46% increase in damage.",
    },
    {
      id: "pave-sn-formula",
      topic: "flexible-aashto",
      core: true,
      mathChoices: true,
      prompt: "The AASHTO structural number is:",
      choices: [
        "SN = a_1D_1 + a_2D_2m_2 + a_3D_3m_3",
        "SN = a_1 + a_2 + a_3",
        "SN = D_1 + D_2 + D_3",
        "SN = \\frac{W_{18}}{M_r}",
      ],
      answer: 0,
      points: 20,
      explanation: "Each layer's coefficient times its thickness (inches), with drainage coefficients on the granular layers.",
    },
    {
      id: "pave-sn-compare",
      topic: "flexible-aashto",
      prompt: "The proposed section provides SN = 3.56 against a required 3.47. It is:",
      choices: [
        "Inadequate — it must exceed 3.56",
        "Adequate, with 0.09 to spare",
        "Adequate only if the drainage is perfect",
        "Over-designed by a factor of two",
      ],
      answer: 1,
      points: 20,
      explanation: "3.56 > 3.47 — adequate, with a small margin. A 150 mm base would have provided only 3.43 and failed it.",
    },
    {
      id: "pave-asphalt-coefficient",
      topic: "flexible-aashto",
      prompt: "The asphalt surface (a₁ = 0.44) contributes more per millimetre than the base (0.14) because:",
      choices: [
        "It is thicker",
        "Asphalt is stiffer and stronger than granular material — it is also more expensive, so the design trades the two",
        "It is on top",
        "It is waterproof",
      ],
      answer: 1,
      points: 20,
      explanation: "The coefficient is the material's structural value per inch. The cheapest adequate section balances expensive asphalt against cheap granular thickness.",
    },
    {
      id: "pave-mr-cbr",
      topic: "flexible-aashto",
      prompt: "A subgrade with CBR 7.5% has resilient modulus M_r of about:",
      choices: ["7.5 MPa", "75 MPa", "750 MPa", "0.75 MPa"],
      answer: 1,
      points: 20,
      explanation: "M_r ≈ 10 × CBR = 75 MPa — the subgrade's stiffness, and the weakest input in the design.",
    },
    {
      id: "pave-westergaard",
      topic: "rigid-pavement",
      core: true,
      prompt: "Westergaard's interior stress falls with slab thickness to the:",
      choices: ["First power", "Square — 20 mm more slab cuts the stress by about a fifth", "Fourth power", "It does not depend on thickness"],
      answer: 1,
      points: 20,
      explanation: "σ ∝ 1/h² — thickness is the most powerful variable in the rigid design.",
    },
    {
      id: "pave-stress-ratio",
      topic: "rigid-pavement",
      prompt: "The worked slab's governing (edge) stress ratio is 0.54. What follows?",
      choices: [
        "The slab will fail at once — the edge stress exceeds the strength",
        "The slab is not overstressed (2.42 < 4.5 MPa), but the edge has a finite fatigue life — repeated loading matters there",
        "The slab needs to be thicker before it can carry any wheel",
        "The interior ratio is what governs, so the edge can be ignored",
      ],
      answer: 1,
      points: 20,
      explanation: "SR_e = 2.415/4.5 = 0.54 — above 0.45, so the edge fatigues over repetitions; below the strength, so it is not an overstress. The interior ratio (0.36) is below 0.45 and effectively never fatigues.",
    },
    {
      id: "pave-load-position",
      topic: "rigid-pavement",
      prompt: "Westergaard's interior loading (wheel mid-slab) gives:",
      choices: [
        "The highest stress — edge and corner loads are lower",
        "The lowest stress — edge and corner loads are higher, and the design must check all three",
        "The same stress as edge loading",
        "No stress at all",
      ],
      answer: 1,
      points: 20,
      explanation: "Interior is the kindest case. A slab that passes mid-slab can still fail at the edge.",
    },
    {
      id: "pave-compaction-density",
      topic: "materials-compaction",
      prompt: "A granular base compacted to 90% of its Proctor maximum instead of 98% will:",
      choices: [
        "Perform the same — density does not matter",
        "Lose much of its layer coefficient, so the SN the design counted on is not there and the pavement ruts early",
        "Become stronger",
        "Only affect the asphalt, not the base",
      ],
      answer: 1,
      points: 20,
      explanation: "Compaction is where designs are won or lost — the field density must match the laboratory density the design assumed.",
    },
    {
      id: "order-pave-traffic",
      kind: "order-steps",
      topic: "traffic-loading",
      core: true,
      prompt:
        "Finding the design ESALs follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PAVEMENT_TRAFFIC_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Daily ESALs first, then the growth factor, then the design ESALs, then the traffic class as a check.",
    },
    {
      id: "order-pave-flexible",
      kind: "order-steps",
      topic: "flexible-aashto",
      prompt:
        "Checking a flexible pavement section follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PAVEMENT_FLEXIBLE_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Subgrade modulus first, then each layer's contribution, then the total against the required SN.",
    },
    {
      id: "pave-sn-num",
      topic: "flexible-aashto",
      core: true,
      prompt:
        "A flexible pavement has 4 in of asphalt (a₁ = 0.44), 6 in of base (a₂ = 0.14, m₂ = 1.0) and 8 in of subbase (a₃ = 0.11, m₃ = 1.0). What structural number does it provide?",
      choices: ["3.48", "3.56", "87", "2.60"],
      answer: 0,
      points: 20,
      explanation:
        "SN = 0.44×4 + 0.14×6 + 0.11×8 = 1.76 + 0.84 + 0.88 = 3.48 — each layer's coefficient times its thickness, drainage factors applied.",
    },
    {
      id: "pave-esal-num",
      topic: "traffic-loading",
      prompt:
        "A road carries 100 trucks/day at 1.5 ESALs each, over 20 years (growth factor 26.87), with directional distribution 0.5 and lane factor 0.8. What are the design ESALs?",
      choices: ["0.59 million", "1.47 million", "0.74 million", "5.9 million"],
      answer: 0,
      points: 20,
      explanation:
        "ESALs = 100×1.5×365×26.87×0.5×0.8 = 588,000 — the growth factor already carries the 20 years, so the daily traffic is annualised once, not twice.",
    },
  ],
};
