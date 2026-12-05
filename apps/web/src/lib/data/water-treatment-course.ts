import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import {
  WATER_DISINFECTION_EXAMPLE,
  WATER_FILTRATION_EXAMPLE,
} from "@/lib/compute/water-treatment-examples";

/** Water supply & treatment design (400 level, Water & Hydraulics track).
 *
 *  From source to tap: treatment trains, sizing and the hydraulics of a
 *  water works. All four worked examples are engine examples —
 *  sedimentation and the oxygen sag reuse their own modules, and
 *  filtration (env.water_filtration) and disinfection
 *  (env.water_disinfection) are engine-driven too. The plant is the same
 *  one throughout (10,000 m³/day), so the lessons build on each other.
 *  Track-exam values in exam-questions-water-surveying.ts come only from
 *  this course's worked examples.
 */
export const WATER_TREATMENT_COURSE: Course = {
  id: "water-treatment",
  title: "Water supply & treatment design",
  level: "Advanced",
  domain: "Environmental",
  curriculumLevel: 400,
  prerequisites: ["sedimentation-settling", "pressure-pipe-flow"],
  icon: "beaker",
  summary:
    "From source to tap: treatment trains, sizing and the hydraulics of a water works.",
  outcomes: [
    "Read raw-water quality against drinking-water standards",
    "Size a sedimentation basin from settling velocity and overflow rate",
    "Size rapid sand filters and set the chlorine dose by the CT rule",
    "Judge a river's self-purification from the oxygen sag",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "source-quality",
      title: "Source water and what 'safe' means",
      minutes: 7,
      summary:
        "Treatment starts with the source. Turbidity, colour, pathogens and chemistry decide the treatment train — and the WHO guideline values decide whether it worked.",
      objectives: [
        "Name the raw-water qualities that drive treatment choice",
        "State the drinking-water standards the treated water must meet",
      ],
      blocks: [
        {
          kind: "prose",
          text: "No treatment train is chosen in the abstract — it is chosen for a source. A clear upland reservoir needs little more than disinfection; a turbid river in the rains needs the full train: coagulation, flocculation, sedimentation, filtration, disinfection. The qualities that decide are **turbidity** (the cloudiness that hides pathogens and shields them from chlorine), **colour** (dissolved organics), **pathogens** (bacteria, viruses, protozoa like Giardia and Cryptosporidium), and **chemistry** (iron, manganese, hardness, pH).",
        },
        {
          kind: "prose",
          text: "The target is the **WHO Guidelines for Drinking-water Quality**: zero E. coli in 100 mL, turbidity below 1 NTU (ideally below 0.3 after filtration), and a free chlorine residual of 0.2–0.5 mg/L at the tap. Those numbers are the reason every later lesson exists — the sedimentation basin exists to get turbidity down, the filter exists to get it down further, and the chlorine exists to keep the water safe all the way to the tap.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Turbidity is the master variable",
          text: "High turbidity does three harms at once: it carries pathogens, it shields them from disinfectant, and it consumes the chlorine meant to kill them. That is why the treatment train attacks turbidity first and disinfects last.",
        },
      ],
    },
    {
      id: "coagulation-flocculation",
      title: "Coagulation and flocculation — making particles settleable",
      minutes: 8,
      summary:
        "Colloidal particles will not settle on their own. Coagulant neutralises their charge, flocculation grows them into flocs, and then — and only then — can they settle.",
      objectives: [
        "Explain why colloids do not settle without coagulation",
        "Describe the jar test and what it sets",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The particles that make water turbid are **colloids** — so small (under a micrometre) that they never settle, held apart by the negative charge on their surfaces. **Coagulation** adds a coagulant, usually aluminium sulphate (alum) or ferric chloride, whose positive ions neutralise that charge so the particles can stick. **Flocculation** then stirs them gently — slow paddles, 20–30 minutes — so the destabilised particles collide and grow into **flocs** big enough to settle. Too fast and the flocs break; too slow and they never meet.",
        },
        {
          kind: "prose",
          text: "The dose is found by the **jar test**: six beakers of the raw water, six different coagulant doses, rapid mix, slow mix, settle, and measure the turbidity left. The lowest dose that gets the turbidity down is the plant's dose — and it changes with the season, so the test is repeated whenever the raw water changes. Under-dosing leaves turbidity; over-dosing leaves aluminium in the treated water and money in the river.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Coagulation is the gate",
          text: "If coagulation fails, everything downstream fails with it: the basin passes turbidity, the filter clogs, and the chlorine is consumed before it can disinfect. A treatment plant is only as good as its jar test.",
        },
      ],
    },
    {
      id: "sedimentation",
      title: "Sedimentation — Stokes, overflow rate and removal",
      minutes: 9,
      summary:
        "Flocs settle under gravity. Stokes' law gives the settling velocity, the overflow rate gives the cut-off size, and the basin's removal follows from the two.",
      objectives: [
        "Calculate a particle's settling velocity from Stokes' law",
        "Use the overflow rate to judge what a basin removes",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Once flocs are big enough, gravity does the work. A particle's **settling velocity** follows Stokes' law: v_s = g(ρ_p − ρ)d²/(18μ) — it grows with the square of the diameter, which is why flocculation matters so much. A 0.02 mm fine-sand particle in water at 20 °C settles at 0.3595 mm/s. The basin's **surface overflow rate** v_o = Q/A is the cut-off: any particle settling faster than v_o is fully removed, any slower is removed in proportion v_s/v_o. At Q = 8,000 m³/day over 200 m², v_o = 40 m/d and the basin removes 77.64% of the 0.02 mm particles.",
        },
        {
          kind: "math",
          latex: "v_s = \\frac{g(\\rho_p - \\rho)d^2}{18\\mu}, \\qquad v_o = \\frac{Q}{A}, \\qquad E = \\frac{v_s}{v_o}",
          caption: "Stokes' settling velocity, the overflow rate, and the removal efficiency.",
        },
        {
          kind: "prose",
          text: "The detention time — 1.8 hours here — is a check, not the design variable: the basin is sized by area (the overflow rate), and the depth follows from the time the water needs to spend in it. The ideal-basin removal of 77.64% is optimistic — real basins short-circuit and resuspend, so the design carries margin, and the filter downstream catches what the basin misses.",
        },
        {
          kind: "figure",
          title: "Settling velocity vs particle diameter (log–log)",
          caption:
            "The engine's v_s–d sweep for fine sand in water at 20 °C: the Stokes d² slope below Re_p = 1 (≈ 0.104 mm) bending through the transitional band toward the Newton √d slope. The operating particle (0.02 mm, 0.3595 mm/s) sits on the Stokes limb; the overflow-rate cut-off v_o = 40 m/d fixes the critical fully-removed size d* ≈ 0.0227 mm.",
          plot: SEDIMENTATION_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "worked",
          example: SEDIMENTATION_EXAMPLE,
          note: "Engine example — the same calculation as the sedimentation-settling course, on the same particle and basin.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Re_p decides the drag law",
          text: "Re_p ≤ 1 → Stokes closed form; 1 < Re_p < 1000 → transitional, iterated; Re_p ≥ 1000 → Newton. Verified: 0.02 mm silt Re_p ≈ 0.007 (Stokes), 1 mm sand Re_p ≈ 175 (transitional, v_s ≈ 175 mm/s), 5 mm grain Re_p ≈ 2560 (Newton).",
        },
        {
          kind: "checkpoint",
          key: "sed-removal",
          type: "fill-value",
          exampleRef: "water-sedimentation",
          stepIndex: 5,
          prompt: "What fraction of the 0.02 mm particles does the basin remove, in %?",
        },
        {
          kind: "checkpoint",
          key: "sed-removal-formula",
          type: "pick-formula",
          exampleRef: "water-sedimentation",
          stepIndex: 5,
          prompt: "Which formula gives the removal efficiency?",
        },
      ],
    },
    {
      id: "filtration-disinfection",
      title: "Filtration and disinfection — the final barriers",
      minutes: 10,
      summary:
        "The filter catches what the basin missed; the chlorine kills what the filter cannot catch. Sizing the beds and setting the dose by the CT rule.",
      objectives: [
        "Size rapid sand filter beds from flow and filtration rate",
        "Set the chlorine dose and check it by the CT rule",
      ],
      blocks: [
        {
          kind: "prose",
          text: "After sedimentation the water is clearer but not clean: fine particles and most pathogens remain. **Rapid sand filtration** passes it down through a bed of sand at about 5 m/h — the particles are strained and adsorbed in the top few centimetres. The sizing is one division: area = flow ÷ rate. A 10,000 m³/day plant needs 83.33 m², built as four beds of 21 m² (the 20.83 m² each is rounded up, so the real rate is 4.96 m/h, just under the design rate). One bed at a time goes out of service for **backwash** — clean water pumped up through the bed for ten minutes, which takes 4.2% of production — but with one bed out the remaining three carry the whole flow at 6.61 m/h, above the design rate, so the plant runs faster during backwash or carries a standby bed. A filter run ends when the head loss gets too high or the turbidity breaks through; either way, it is backwashed, not run harder.",
        },
        {
          kind: "math",
          latex: "A = \\frac{Q}{v}, \\qquad CT = C \\times t, \\qquad D = \\text{demand} + \\text{residual}",
          caption: "Filter area, the CT rule, and the chlorine dose.",
        },
        {
          kind: "prose",
          text: "Disinfection is the last barrier, and it is governed by one product: **CT = concentration × contact time**. The worked plant doses 1.5 mg/L (1.0 mg/L of demand plus a 0.5 mg/L residual) with 30 minutes of contact. The regulated concentration is the residual at the tank outlet, not the dose — so CT = 0.5 × 30 = 15 mg·min/L, not 45. The requirement, read from the USEPA CT table for 3-log Giardia at 10 °C and pH 7.0, is 106 mg·min/L: the plant falls short by 91, about seven times over. It needs 212 minutes of contact at this residual (or a much higher residual) to meet the table. The plant uses 15 kg of chlorine a day — the chemical bill, and the storage and safety case that goes with it.",
        },
        {
          kind: "worked",
          example: WATER_FILTRATION_EXAMPLE,
          note: "Engine example — rapid sand filtration sizing on the worked plant (module env.water_filtration).",
        },
        {
          kind: "worked",
          example: WATER_DISINFECTION_EXAMPLE,
          note: "Engine example — chlorination on the worked plant (module env.water_disinfection).",
        },
        {
          kind: "callout",
          tone: "define",
          title: "CT is concentration × time — and which concentration?",
          text: "The regulated C is the residual at the contact-tank outlet (0.5 mg/L here), not the applied dose D (demand + residual, 1.5 mg/L). Using the dose overstated the worked plant's CT threefold — 45 instead of 15. The requirement comes from the USEPA CT table: 106 mg·min/L for 3-log Giardia at 10 °C and pH 7.0, interpolated between the 0.4 and 0.6 mg/L rows. The old '45' was roughly the 25 °C value, not the 10 °C one — and the plant that looked 'met exactly' actually fails by about seven times.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "One bed out is a second design check",
          text: "With one bed out the rate rises to 6.61 m/h against the 5 m/h design rate on the 10,000 m³/day plant (4 × 21 m² beds); the plant still filters, but faster than designed.",
        },
        {
          kind: "checkpoint",
          key: "filter-area",
          type: "fill-value",
          exampleRef: "water-filtration",
          stepIndex: 1,
          prompt: "What total filter area does the 10,000 m³/day plant need, in m²?",
        },
        {
          kind: "checkpoint",
          key: "filter-actual-rate",
          type: "fill-value",
          exampleRef: "water-filtration",
          stepIndex: 3,
          prompt: "On the four rounded-up beds of 21 m², what is the actual filtration rate, in m/h?",
        },
        {
          kind: "checkpoint",
          key: "chlorine-ct-formula",
          type: "pick-formula",
          exampleRef: "water-disinfection",
          stepIndex: 1,
          prompt: "Which formula gives the disinfection achieved (CT)?",
        },
        {
          kind: "checkpoint",
          key: "chlorine-daily",
          type: "fill-value",
          exampleRef: "water-disinfection",
          stepIndex: 3,
          prompt: "How much chlorine does the plant use in a day, in kg/day?",
        },
      ],
    },
    {
      id: "distribution-wastewater",
      title: "Distribution and the river — the oxygen sag",
      minutes: 8,
      summary:
        "Treated water must stay safe to the tap, and treated wastewater must not suffocate the river. The Streeter–Phelps sag shows how a river recovers — and how far downstream the damage reaches.",
      objectives: [
        "Explain the oxygen sag and what sets its depth and location",
        "State why a discharge consent is a load, not just a concentration",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The water that leaves the plant travels in pipes to the tap, and the chlorine residual is what keeps it safe on the way — which is why the residual, not just the dose, is regulated. The water that leaves a town as wastewater goes the other way: treated, then discharged to a river, where its remaining organic load consumes oxygen as it decays. The **Streeter–Phelps oxygen sag** describes the result: the dissolved oxygen falls downstream of the outfall as deoxygenation outruns reaeration, bottoms out at the critical point, then recovers as the river reaerates.",
        },
        {
          kind: "math",
          latex: "t_c = \\frac{1}{k_r - k_d}\\ln\\!\\left[\\frac{k_r}{k_d}\\left(1 - \\frac{D_0(k_r - k_d)}{k_d L_0}\\right)\\right], \\qquad DO_{min} = DO_{sat} - D_c",
          caption: "Critical time of the sag, and the minimum dissolved oxygen.",
        },
        {
          kind: "prose",
          text: "In the worked river — ultimate BOD 20 mg/L, k_d = 0.3/day, k_r = 0.6/day, saturation 9 mg/L — the sag bottoms 1.96 days downstream, 67.7 km away, at a minimum DO of 3.44 mg/L. That number is the test: most fish need at least 4–5 mg/L, so this discharge would stress the river at the sag. The consent that fixes it is a **load** (kilograms of BOD per day), not just a concentration — dilution is not treatment, and a bigger river does not make a bigger discharge acceptable.",
        },
        {
          kind: "worked",
          example: DO_SAG_EXAMPLE,
          note: "Engine example — the Streeter–Phelps sag on the worked river.",
        },
        {
          kind: "checkpoint",
          key: "do-min",
          type: "fill-value",
          exampleRef: "water-dosag",
          stepIndex: 4,
          prompt: "What is the minimum dissolved oxygen in the river, in mg/L?",
        },
        {
          kind: "checkpoint",
          key: "do-min-formula",
          type: "pick-formula",
          exampleRef: "water-dosag",
          stepIndex: 4,
          prompt: "Which formula gives the minimum dissolved oxygen?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "wt-turbidity",
      topic: "source-quality",
      core: true,
      prompt: "Why is turbidity the master variable in treatment?",
      choices: [
        "It makes the water look bad",
        "It carries pathogens, shields them from disinfectant, and consumes the chlorine meant to kill them",
        "It is the hardest thing to measure",
        "It raises the pH",
      ],
      answer: 1,
      points: 20,
      explanation: "High turbidity does three harms at once — which is why the train attacks turbidity first and disinfects last.",
    },
    {
      id: "wt-who",
      topic: "source-quality",
      prompt: "The WHO guideline for E. coli in drinking water is:",
      choices: ["Zero in 100 mL", "Below 10 in 100 mL", "Below 100 in 100 mL", "No guideline — it is aesthetic only"],
      answer: 0,
      points: 20,
      explanation: "Zero E. coli in 100 mL, turbidity below 1 NTU, and a free chlorine residual of 0.2–0.5 mg/L at the tap.",
    },
    {
      id: "wt-colloid",
      topic: "coagulation-flocculation",
      core: true,
      prompt: "Colloidal particles do not settle on their own because:",
      choices: [
        "They are too heavy",
        "Their negative surface charge holds them apart",
        "The water is too cold",
        "They dissolve",
      ],
      answer: 1,
      points: 20,
      explanation: "Coagulant neutralises the charge so they can stick; flocculation then grows them into settleable flocs.",
    },
    {
      id: "wt-jar-test",
      topic: "coagulation-flocculation",
      prompt: "The jar test sets:",
      choices: [
        "The basin's detention time",
        "The lowest coagulant dose that gets the turbidity down",
        "The filter's backwash rate",
        "The chlorine residual",
      ],
      answer: 1,
      points: 20,
      explanation: "Six beakers, six doses — the lowest dose that works is the plant's dose, and it is repeated whenever the raw water changes.",
    },
    {
      id: "wt-stokes",
      topic: "sedimentation",
      core: true,
      mathChoices: true,
      prompt: "Stokes' settling velocity grows with particle diameter to the:",
      choices: ["First power", "Square — which is why flocculation matters so much", "Fourth power", "Square root"],
      answer: 1,
      points: 20,
      explanation: "v_s ∝ d² — doubling the diameter quadruples the settling velocity.",
    },
    {
      id: "wt-overflow",
      topic: "sedimentation",
      prompt: "A basin's surface overflow rate v_o = Q/A is:",
      choices: [
        "The flow velocity through the basin",
        "The cut-off settling velocity — particles settling faster than v_o are fully removed",
        "The detention time",
        "The removal efficiency",
      ],
      answer: 1,
      points: 20,
      explanation: "At v_o = 40 m/d the basin removes 77.64% of the 0.02 mm particles — slower settlers are removed in proportion v_s/v_o.",
    },
    {
      id: "wt-filter-area",
      topic: "filtration-disinfection",
      core: true,
      prompt: "A 10,000 m³/day plant filtering at 5 m/h needs how much filter area?",
      choices: ["83.33 m²", "50 m²", "416.67 m²", "2,000 m²"],
      answer: 0,
      points: 20,
      explanation: "A = Q/v = 416.67 ÷ 5 = 83.33 m² — four beds of 21 m².",
    },
    {
      id: "wt-backwash",
      topic: "filtration-disinfection",
      prompt: "Backwash takes 4.2% of the plant's production. The lesson is:",
      choices: [
        "Backwash is free",
        "The plant must be sized on net, not gross, production",
        "Backwash should be skipped",
        "Filters never need backwashing",
      ],
      answer: 1,
      points: 20,
      explanation: "420 m³/day goes back through the filters — the plant's output is what is left after backwash.",
    },
    {
      id: "wt-ct",
      topic: "filtration-disinfection",
      prompt: "Disinfection is governed by CT = concentration × time. The worked plant achieves CT = 15 mg·min/L against a requirement of 106. It is:",
      choices: [
        "Comfortably safe",
        "Met exactly, with no margin — colder water or higher demand would break it",
        "Twice what is needed",
        "Not enough",
      ],
      answer: 3,
      points: 20,
      explanation: "15 against 106 — the plant fails the CT check by a factor of seven. It needs 212 minutes of contact at this residual to meet the table.",
    },
    {
      id: "wt-chlorine-dose",
      topic: "filtration-disinfection",
      prompt: "The chlorine dose is the demand plus the residual because:",
      choices: [
        "The residual is wasted chlorine",
        "Dosing to the demand alone leaves zero residual at the tap — and the residual is what keeps the water safe on the way there",
        "The demand is measured at the tap",
        "Chlorine evaporates",
      ],
      answer: 1,
      points: 20,
      explanation: "Dose = 1.0 + 0.5 = 1.5 mg/L. The residual protects the water all the way to the tap.",
    },
    {
      id: "wt-sag",
      topic: "distribution-wastewater",
      core: true,
      prompt: "In the oxygen sag, the dissolved oxygen falls downstream of an outfall because:",
      choices: [
        "The river gets warmer",
        "Deoxygenation (BOD decay) outruns reaeration, until the load is spent and the river recovers",
        "The flow slows down",
        "Fish consume it all",
      ],
      answer: 1,
      points: 20,
      explanation: "The sag bottoms at the critical point — 1.96 days and 67.7 km downstream in the worked river — then the river recovers.",
    },
    {
      id: "wt-do-sat",
      topic: "distribution-wastewater",
      prompt: "A stream is at 20 °C. What is its saturation dissolved oxygen DO_sat (fresh water, 1 atm)?",
      choices: ["9.09 mg/L", "7.56 mg/L", "8.26 mg/L", "14.62 mg/L"],
      answer: 0,
      points: 20,
      explanation:
        "The Benson–Krause equation (APHA 4500-O) gives 9.09 mg/L at 20 °C. Warmer water holds less oxygen: 8.26 at 25 °C and 7.56 at 30 °C; 14.62 is the 0 °C value.",
    },
    {
      id: "wt-do-min",
      topic: "distribution-wastewater",
      prompt: "The worked river's minimum DO is 3.44 mg/L. Most fish need 4–5 mg/L, so:",
      choices: [
        "The discharge is fine",
        "The discharge would stress the river at the sag — the load must be cut",
        "The river needs more flow",
        "The sag does not matter",
      ],
      answer: 1,
      points: 20,
      explanation: "DO_min = 3.44 mg/L is below the 4–5 mg/L fish need. The consent is a load — dilution is not treatment.",
    },
    {
      id: "order-wt-filtration",
      kind: "order-steps",
      topic: "filtration-disinfection",
      core: true,
      prompt:
        "Sizing the filter beds follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: WATER_FILTRATION_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Hourly flow first, then total area, then area per filter, then the actual rate on the rounded-up beds, then the backwash check.",
    },
    {
      id: "order-wt-disinfection",
      kind: "order-steps",
      topic: "filtration-disinfection",
      prompt:
        "Setting the chlorine dose follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: WATER_DISINFECTION_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Dose first, then CT, then the check against the requirement, then the daily chemical use.",
    },
    {
      id: "wt-filter-num",
      topic: "filtration-disinfection",
      core: true,
      prompt:
        "A 10,000 m³/day plant filters at 5 m/h. How much filter area does it need?",
      choices: ["83.3 m²", "2,000 m²", "416.7 m²", "16.7 m²"],
      answer: 0,
      points: 20,
      explanation:
        "Q = 10,000/24 = 416.7 m³/h; A = Q/rate = 416.7/5 = 83.3 m² — the daily flow must become an hourly flow before the rate applies.",
    },
    {
      id: "wt-ct-num",
      topic: "filtration-disinfection",
      prompt:
        "A chlorine residual of 0.5 mg/L is held for a contact time of 30 minutes. What CT is achieved?",
      choices: ["15 mg·min/L", "30 mg·min/L", "0.5 mg·min/L", "60 mg·min/L"],
      answer: 0,
      points: 20,
      explanation:
        "CT = 0.5×30 = 15 mg·min/L — the worked plant's value, against a requirement of 106: it fails, and the contact time (or the residual) must grow.",
    },
    {
      id: "wt-dose-num",
      topic: "filtration-disinfection",
      prompt:
        "A water has a chlorine demand of 1.5 mg/L and the target residual is 0.5 mg/L. What dose is applied?",
      choices: ["2.0 mg/L", "1.5 mg/L", "1.0 mg/L", "0.5 mg/L"],
      answer: 0,
      points: 20,
      explanation:
        "Dose = demand + residual = 1.5 + 0.5 = 2.0 mg/L — the demand is consumed first, and only what is left over protects the water in the pipes.",
    },
  ],
};
