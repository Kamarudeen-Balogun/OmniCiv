import type { Course } from "./learn";
import { PUMP_SIZING_EXAMPLE } from "@/lib/compute/pump-sizing-example";
import { WATER_DEMAND_EXAMPLE } from "@/lib/compute/water-demand-example";
import { SEWER_DESIGN_EXAMPLE } from "@/lib/compute/sewer-design-example";

/** Water supply & drainage: pumps, demand & sewers (400 level, Water track).
 *
 *  Three design questions a water engineer answers before a pipe is laid:
 *  how much water the community needs (and when it needs it most), what
 *  pump lifts that water to where it is used, and what sewer carries it
 *  away again without solids settling in the pipe. Every worked example is
 *  the engine's own output — hyd.water_demand, hyd.pump_sizing and
 *  hyd.sewer_design — and every number in the prose below is copied from
 *  those examples.
 *  Track-exam values in exam-questions-water-surveying.ts come from this
 *  course's worked examples (see the wiring spec).
 */
export const WATER_SUPPLY_DRAINAGE_COURSE: Course = {
  id: "water-supply-drainage",
  title: "Water supply & drainage: pumps, demand & sewers",
  level: "Advanced",
  domain: "Water",
  curriculumLevel: 400,
  prerequisites: ["pressure-pipe-flow", "open-channel"],
  icon: "activity",
  summary:
    "How much water a community needs and when, the pump that lifts it there, and the gravity sewer that carries it away — demand and storage, total dynamic head and NPSH, Manning design for a self-cleansing sewer.",
  outcomes: [
    "Estimate average, peak-day and peak-hour demand from population and a stated per-capita figure — and say why that figure is an assumption, not a constant",
    "Size a service reservoir from peak-day demand plus a fire reserve",
    "Build the total dynamic head of a pumped line from static lift, friction, minor losses and residual head, and turn it into shaft power",
    "Check NPSH available against NPSH required and recognise a cavitating pump before it is bought",
    "Design a gravity sewer in a circular pipe: the smallest standard diameter carrying the design flow, the flow depth at that flow, and the self-cleansing velocity check",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "how-much-water",
      title: "How much water? Demand, peaks and storage",
      minutes: 10,
      summary:
        "Demand starts with people times a per-capita figure — and that figure is a design assumption to be stated, not a universal constant. Peaks and storage follow from it by plain multiplication.",
      objectives: [
        "Calculate average daily demand from population and per-capita use",
        "Explain why the per-capita figure is an assumption and what the WHO guidance ranges are",
        "Apply peak-day and peak-hour factors to size pipes and storage",
        "Size a service reservoir from peak-day demand plus a fire reserve",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A water scheme is sized from one multiplication: **average daily demand = population × per-capita use**. For the worked town of 10,000 people at 150 L/person/day, that is ADD = 10,000 × 150 = 1,500,000 L/day = 1,500.0 m³/day, or 17.361 L/s. Everything else in this lesson is that number, multiplied again — so the whole design stands or falls on the per-capita figure, and that figure deserves a hard look before anything else.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The per-capita figure is an assumption",
          text: "150 L/person/day is a design assumption for a piped urban supply — it is not a universal constant, and it is not measured for this town. The WHO domestic water quantity guidance puts basic access at about 20 L/person/day, intermediate access at about 50, and optimal access at 100 and above; a scheme's design figure sits above those minima and depends on the level of service, climate and fittings. The engine reports the figure it used with the result, so the demand can always be re-judged against a different one — change the figure and the whole demand follows it.",
        },
        {
          kind: "math",
          latex: "ADD = P \\cdot q, \\qquad Q_{peak,day} = ADD \\cdot f_{day}, \\qquad Q_{peak,hour} = ADD \\cdot f_{hour}, \\qquad V = Q_{peak,day} \\cdot t_{storage} + V_{fire}",
          caption: "Average demand, peak demands and service storage.",
        },
        {
          kind: "prose",
          text: "Pipes are not sized for the average — they are sized for the peaks. The worked town's peak-day demand is 1,500.0 × 1.5 = 2,250.0 m³/day (26.042 L/s) and its peak-hour demand is 1,500.0 × 2.5 = 3,750.0 m³/day (43.403 L/s): the peak hour is two and a half times the average, so a pipe sized on the average alone would run dry every morning. The peak factors (1.5 and 2.5 here) are stated design assumptions from the scheme's guideline, not measured values — small communities peak harder than large ones. Storage is the same idea in volume: half a day of peak-day demand plus a 100 m³ fire reserve gives V = 2,250.0 × 0.5 + 100 = 1,225.0 m³ of service reservoir. That is balancing and emergency storage only — it does not check whether the source can refill the reservoir, which needs the source yield.",
        },
        {
          kind: "worked",
          example: WATER_DEMAND_EXAMPLE,
          note: "Engine example — module hyd.water_demand. The worked town of 10,000 people.",
        },
        {
          kind: "checkpoint",
          key: "demand-add",
          type: "fill-value",
          exampleRef: "ws-demand",
          stepIndex: 0,
          prompt: "What is the average daily demand of the worked town, in m³/day?",
        },
        {
          kind: "checkpoint",
          key: "demand-peak-hour",
          type: "fill-value",
          exampleRef: "ws-demand",
          stepIndex: 3,
          prompt: "What is the peak-hour demand of the worked town, in m³/day?",
        },
        {
          kind: "checkpoint",
          key: "demand-storage",
          type: "fill-value",
          exampleRef: "ws-demand",
          stepIndex: 4,
          prompt: "What is the service-reservoir storage of the worked town, in m³?",
        },
      ],
    },
    {
      id: "pumping-it-there",
      title: "Pumping it there — head, power and NPSH",
      minutes: 12,
      summary:
        "A pump must produce the total dynamic head: the static lift, plus the friction and minor losses in the delivery pipe, plus the residual head at the tap. Power follows from the head — and the suction side decides whether the pump survives.",
      objectives: [
        "Build the total dynamic head from static lift, friction, minor losses and residual head",
        "Calculate water power and shaft power from the head and the efficiency",
        "Calculate NPSH available and check it against NPSH required",
        "Recognise a cavitating duty and say what fixes it",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Water does not climb on its own. A pump lifting 0.05 m³/s up 20 m through 200 m of 150 mm commercial-steel pipe must produce the **total dynamic head**: the static lift (20 m), plus the friction loss in the pipe, plus the minor losses at the fittings, plus the residual head wanted at the delivery point (5 m). The friction loss is the Darcy–Weisbach calculation from the pipe-flow lesson, reused here by the same kernel: the velocity is V = 2.8294 m/s, the Reynolds number 422,722, the friction factor f = 0.01648, so h_f = 8.965 m — and the fittings add h_minor = 2.040 m with ΣK = 5. The total dynamic head is H = 20 + 8.965 + 2.040 + 5 = 36.005 m.",
        },
        {
          kind: "math",
          latex: "H = H_{static} + h_f + h_{minor} + H_{residual}, \\qquad P_w = \\rho\\,g\\,Q\\,H, \\qquad P = \\dfrac{P_w}{\\eta}, \\qquad NPSH_a = H_{atm} - H_{vap} + z_{suction} - h_{f,suction}",
          caption: "Total dynamic head, power, and NPSH available.",
        },
        {
          kind: "prose",
          text: "Power is the head turned into watts: the water power is P_w = ρgQH = 17.661 kW, and the shaft power the motor must supply is P = P_w/η = 17.661/0.70 = 25.229 kW. The efficiency is the number that moves the answer most — 0.70 here is the default assumption, and it must be replaced with the manufacturer's efficiency at the duty flow, because the shaft power scales as 1/η. Then the suction side: NPSH available is NPSHa = 10.33 − 0.24 − 3 − 0.5 = 6.59 m — sea-level atmosphere, minus the vapour-pressure head of water at 20 °C, minus the 3 m suction lift, minus the 0.5 m lost in the suction line — against NPSHr = 4 m, a margin of 2.59 m. The pump does not cavitate on this duty.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "A cavitating pump is refused, not passed",
          text: "If NPSH available fell below NPSH required — the same duty with NPSHr = 8 m, for example — the engine returns the run as an anomaly: the head and power are still shown, because they are what the duty needs, but the run is refused and the limitation says the pump cavitates. The fixes are physical, not numerical: lower the pump, shorten or enlarge the suction line, or pick a pump with a lower NPSHr. And what this module does not do: it sizes the head and power for a stated duty flow, but it fits no pump curve and finds no operating point — that needs the manufacturer's curve, which is a different calculation.",
        },
        {
          kind: "worked",
          example: PUMP_SIZING_EXAMPLE,
          note: "Engine example — module hyd.pump_sizing, Darcy–Weisbach / Colebrook–White. The worked 0.05 m³/s duty.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Three NPSH answers, never one",
          text: "The margin step now says which of the three happened: ΔNPSH = 2.59 m ≥ 0.5 m, comfortable; ΔNPSH = 0.29 m, marginal (under the usual 0.5 m allowance); ΔNPSH = −1.41 m, the pump cavitates and the duty is refused outright. The velocity step also states the 3 m/s guide: 2.83 m/s is inside it, 3.40 m/s is above it.",
        },
        {
          kind: "checkpoint",
          key: "pump-tdh",
          type: "fill-value",
          exampleRef: "ws-pump",
          stepIndex: 6,
          prompt: "What is the total dynamic head of the worked duty, in m?",
        },
        {
          kind: "checkpoint",
          key: "pump-power",
          type: "fill-value",
          exampleRef: "ws-pump",
          stepIndex: 8,
          prompt: "What is the shaft power of the worked duty, in kW?",
        },
        {
          kind: "checkpoint",
          key: "pump-npsh",
          type: "fill-value",
          exampleRef: "ws-pump",
          stepIndex: 9,
          prompt: "What is the NPSH available of the worked duty, in m?",
        },
        {
          kind: "checkpoint",
          key: "pump-tdh-formula",
          type: "pick-formula",
          exampleRef: "ws-pump",
          stepIndex: 6,
          prompt: "Which formula gives the total dynamic head?",
        },
      ],
    },
    {
      id: "sewers-that-clean-themselves",
      title: "Sewers that clean themselves",
      minutes: 12,
      summary:
        "A gravity sewer must run fast enough to carry its solids away and slow enough not to scour itself — and it must never surcharge at its design flow. Manning in a circular pipe, sized from a standard list, decides both.",
      objectives: [
        "Calculate Manning flow in a circular pipe at full and part-full depth",
        "Pick the smallest standard diameter carrying a design flow",
        "Find the flow depth at the design flow and the velocity at that depth",
        "Apply the self-cleansing minimum and maximum velocity checks",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A gravity sewer is an open channel in a pipe: the flow runs part-full under gravity, and Manning's equation governs it — V = (1/n)·R^(2/3)·S^(1/2), with the flow area and wetted perimeter of a circular segment at the flow depth. The design question is the diameter: the worked sewer must carry 0.05 m³/s on a 0.005 slope in concrete (n = 0.013). A 225 mm pipe carries only 0.0318 m³/s full — too small — while a 300 mm pipe carries 0.0684 m³/s full, so 300 mm is the smallest standard size that can take the flow.",
        },
        {
          kind: "math",
          latex: "V = \\dfrac{1}{n}\\,R^{2/3}\\,S^{1/2}, \\qquad Q = V\\,A, \\qquad S = \\left(\\dfrac{Q\\,n}{A\\,R^{2/3}}\\right)^{2}",
          caption: "Manning velocity and discharge, and the slope that carries a design flow at a stated fill.",
        },
        {
          kind: "prose",
          text: "A pipe sized on its full-bore capacity does not run full at its design flow: the 300 mm pipe carries the 0.05 m³/s at a normal depth of y = 0.19 m — a depth ratio y/D = 0.635, about two-thirds full — with a velocity of 1.056 m/s at that depth. The self-cleansing check is not done at that velocity: for a foul sewer it is done at one-third design flow, where this sewer runs at 0.798 m/s (y/D = 0.336) — above the 0.75 m/s foul minimum, so the solids stay moving. The 1.056 m/s design-flow velocity is checked only against the 3.0 m/s maximum, so the pipe wall is not scoured. Below the minimum the solids settle and the sewer silts up; above 3.0 m/s the flow starts to scour the pipe wall and joints. Either failure is returned as an anomaly, never silently passed — and a flow no standard diameter can carry without surcharging is refused the same way. The same module can also solve the slope instead of the diameter: for the same 0.05 m³/s in a 300 mm pipe at a design fill of 0.80 D, the bed slope it needs is 0.00280 m/m (1 in 357) — but that slope is refused, because at one-third design flow the velocity is only 0.647 m/s, below the 0.75 m/s foul minimum.",
        },
        {
          kind: "worked",
          example: SEWER_DESIGN_EXAMPLE,
          note: "Engine example — module hyd.sewer_design, Manning. The worked 0.05 m³/s design flow.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Both velocity limits, every run",
          text: "Every sewer velocity now states both comparisons on their own steps: the design-flow velocity against the 3 m/s scour maximum, and the self-cleansing velocity — at one-third design flow for a foul sewer — against the 0.75 m/s minimum. V = 0.967 m/s at the stated depth passes both; V = 0.306 m/s is too slow to self-cleanse and V = 3.059 m/s would scour — both refused. The diameter step also names the governing size: 0.3 m is the first standard size carrying 0.05 m³/s because 0.225 m carries only 0.0318 m³/s.",
        },
        {
          kind: "checkpoint",
          key: "sewer-diameter",
          type: "fill-value",
          exampleRef: "ws-sewer",
          stepIndex: 0,
          prompt: "What is the smallest standard diameter carrying the design flow, in m?",
        },
        {
          kind: "checkpoint",
          key: "sewer-depth",
          type: "fill-value",
          exampleRef: "ws-sewer",
          stepIndex: 7,
          prompt: "What is the flow depth at the design flow, in m?",
        },
        {
          kind: "checkpoint",
          key: "sewer-velocity",
          type: "fill-value",
          exampleRef: "ws-sewer",
          stepIndex: 8,
          prompt: "What is the velocity at the design flow, in m/s?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "ws-demand-add",
      prompt:
        "A town of 10,000 people uses 150 L/person/day. What is its average daily demand in m³/day?",
      choices: ["150 m³/day", "1,500 m³/day", "15,000 m³/day", "150,000 m³/day"],
      answer: 1,
      points: 20,
      explanation:
        "ADD = 10,000 × 150 = 1,500,000 L/day = 1,500.0 m³/day — the worked town's own average demand.",
      topic: "how-much-water",
      core: true,
    },
    {
      id: "ws-demand-per-capita",
      prompt:
        "Why must the per-capita water-use figure be reported with a demand estimate, rather than treated as a fixed constant?",
      choices: [
        "Because it changes with the level of service, climate and fittings — it is a design assumption, and a different figure gives a different demand",
        "Because the WHO sets a different figure every year that must be looked up",
        "Because per-capita use is measured at the tap and varies by the hour",
        "Because population figures are always estimates, so the per-capita figure absorbs the error",
      ],
      answer: 0,
      points: 20,
      explanation:
        "The per-capita figure is a stated design assumption (WHO guidance: about 20 basic, 50 intermediate, 100+ optimal L/person/day). Change it and the whole demand follows — so it must travel with the result.",
      topic: "how-much-water",
      core: true,
    },
    {
      id: "ws-demand-peak",
      prompt:
        "The worked town's average demand is 1,500 m³/day and its peak-hour factor is 2.5. What is its peak-hour demand, and why does the pipe care about the peak rather than the average?",
      choices: [
        "3,750 m³/day — the pipe must carry the morning peak, and a pipe sized on the average would run dry at peak hour",
        "600 m³/day — the peak is the average divided by the factor",
        "2,250 m³/day — that is the peak-hour demand, and the average is only for storage",
        "3,750 m³/day — the peak is what the reservoir holds, and the pipe only carries the average",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Peak-hour = 1,500 × 2.5 = 3,750.0 m³/day (43.403 L/s). Pipes are sized for peaks; storage is what bridges the average to the peak.",
      topic: "how-much-water",
    },
    {
      id: "ws-pump-tdh",
      prompt:
        "A pump lifts water 20 m up a pipe that loses 8.965 m to friction and 2.040 m to fittings, and must still deliver 5 m of residual head at the top. What total dynamic head must the pump produce?",
      choices: ["26.005 m", "31.005 m", "36.005 m", "41.005 m"],
      answer: 2,
      points: 20,
      explanation:
        "H = 20 + 8.965 + 2.040 + 5 = 36.005 m — static lift plus friction plus minor losses plus residual head.",
      topic: "pumping-it-there",
      core: true,
    },
    {
      id: "ws-pump-power",
      prompt:
        "The worked duty needs 17.661 kW of water power and the pump is 70% efficient. What shaft power must the motor supply — and what happens to it if the real efficiency is 60% instead?",
      choices: [
        "25.229 kW; at 60% it rises to 29.435 kW, because shaft power scales as 1/η",
        "12.363 kW; at 60% it falls to 10.597 kW, because power scales with η",
        "25.229 kW; at 60% it stays 25.229 kW, because the head does not change",
        "17.661 kW; the efficiency only matters for the electricity bill, not the shaft",
      ],
      answer: 0,
      points: 20,
      explanation:
        "P = 17.661/0.70 = 25.229 kW. At η = 0.60 the same water power needs 17.661/0.60 = 29.435 kW — which is why the assumed efficiency must be replaced with the manufacturer's figure.",
      topic: "pumping-it-there",
      core: true,
    },
    {
      id: "ws-pump-npsh",
      prompt:
        "A pump's NPSH available is 6.59 m and its NPSH required is 8 m. What happens — and what fixes it?",
      choices: [
        "The pump cavitates and the run is refused; lower the pump, shorten or enlarge the suction line, or pick a pump with a lower NPSHr",
        "The pump runs fine — NPSH available only matters at shut-off head",
        "The pump cavitates, but raising the delivery head fixes it",
        "The pump runs fine as long as the efficiency is above 70%",
      ],
      answer: 0,
      points: 20,
      explanation:
        "NPSHa (6.59 m) below NPSHr (8 m) means cavitation: the engine returns the run as an anomaly. The fixes are physical — a lower pump, a better suction line, or a different pump — not a different number.",
      topic: "pumping-it-there",
    },
    {
      id: "ws-sewer-diameter",
      prompt:
        "A sewer must carry 0.05 m³/s on a 0.005 slope (n = 0.013). A 225 mm pipe carries 0.0318 m³/s full and a 300 mm pipe carries 0.0684 m³/s full. Which diameter is designed, and why?",
      choices: [
        "300 mm — the smallest standard size whose full-bore capacity carries the design flow",
        "225 mm — the design flow is only slightly above its capacity, and it will run full",
        "375 mm — the next size up is always chosen for safety",
        "300 mm — because the velocity is highest in the smallest pipe that works",
      ],
      answer: 0,
      points: 20,
      explanation:
        "The 225 mm pipe cannot carry 0.05 m³/s without surcharging; the 300 mm pipe can (0.0684 ≥ 0.05) and is the smallest standard size that does.",
      topic: "sewers-that-clean-themselves",
      core: true,
    },
    {
      id: "ws-sewer-velocity",
      prompt:
        "The designed 300 mm foul sewer carries its 0.05 m³/s at 1.056 m/s, and its self-cleansing velocity at one-third design flow is 0.798 m/s. The foul minimum is 0.75 m/s and the maximum is 3.0 m/s. What does the velocity tell you?",
      choices: [
        "It passes both checks: 0.798 m/s at one-third flow is above the 0.75 m/s foul minimum, and 1.056 m/s is below the 3.0 m/s maximum",
        "It fails — the velocity should be as close to 3.0 m/s as possible for a self-cleansing sewer",
        "It fails — a sewer should run at its full-bore velocity, not its part-full velocity",
        "It fails — the 0.798 m/s one-third-flow velocity is below the 0.75 m/s minimum",
      ],
      answer: 0,
      points: 20,
      explanation:
        "0.798 m/s at one-third design flow sits above the 0.75 m/s foul minimum, so solids stay moving; 1.056 m/s at the design flow sits below the 3.0 m/s maximum, so the pipe wall is not scoured.",
      topic: "sewers-that-clean-themselves",
      core: true,
    },
    {
      id: "order-ws-pump",
      kind: "order-steps",
      topic: "pumping-it-there",
      prompt:
        "Sizing a pump follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PUMP_SIZING_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Area and velocity first, then the Reynolds number and friction factor, then the friction and minor losses, then the total dynamic head, then the water and shaft power, and the NPSH check last — the suction side decides whether the sized pump may run.",
    },
    {
      id: "order-ws-demand",
      kind: "order-steps",
      topic: "how-much-water",
      prompt:
        "Estimating demand and storage follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: WATER_DEMAND_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Average demand first, then the losses gross-up, then the peak-day and peak-hour demands, and the storage last — it is sized from the peak-day demand, not the average.",
    },
    {
      id: "ws-tdh-parts",
      topic: "pumping-it-there",
      prompt:
        "The worked pump: static lift 20 m, friction 8.965 m, fittings 2.040 m, residual head 5 m. Which part of the total dynamic head is the largest?",
      choices: [
        "The static lift (20 m)",
        "The friction loss (8.965 m)",
        "The fittings (2.040 m)",
        "The residual head (5 m)",
      ],
      answer: 0,
      points: 20,
      explanation:
        "The 20 m lift dominates the 36.005 m total — but the 11 m of losses is still a third of the pump's work, and the part a designer can actually shrink.",
    },
    {
      id: "ws-power-num",
      topic: "pumping-it-there",
      core: true,
      prompt:
        "The worked duty needs 17.661 kW of water power and the pump is 70% efficient. What shaft power must the motor supply?",
      choices: ["25.23 kW", "12.36 kW", "17.66 kW", "29.44 kW"],
      answer: 0,
      points: 20,
      explanation:
        "Shaft power = water power / η = 17.661/0.70 = 25.23 kW — the motor must supply more than the water receives, because the pump wastes 30%.",
    },
    {
      id: "ws-npsh-margin",
      topic: "pumping-it-there",
      prompt:
        "A pump's NPSH available is 6.59 m and its NPSH required is 8 m. What is the NPSH margin — and the verdict?",
      choices: [
        "−1.41 m — cavitates, refused",
        "+1.41 m — passes",
        "0 m — marginal",
        "14.59 m — passes",
      ],
      answer: 0,
      points: 20,
      explanation:
        "Margin = NPSHa − NPSHr = 6.59 − 8 = −1.41 m — negative, so the pump cavitates and the run is refused until the suction side is fixed.",
    },
    {
      id: "ws-demand-num",
      topic: "how-much-water",
      prompt:
        "A town's average demand is 1,500 m³/day. Allowing 15% for losses, what is the grossed-up average demand?",
      choices: ["1,725 m³/day", "1,500 m³/day", "1,650 m³/day", "2,250 m³/day"],
      answer: 0,
      points: 20,
      explanation:
        "Grossed-up = 1,500×1.15 = 1,725 m³/day — the treatment works and the trunk main must carry the losses too, not just what reaches the taps.",
    },
    {
      id: "ws-peak-lps",
      topic: "how-much-water",
      core: true,
      prompt:
        "The worked town's peak-hour demand is 3,750 m³/day. What is that in litres per second?",
      choices: ["43.4 L/s", "3.75 L/s", "375 L/s", "62.5 L/s"],
      answer: 0,
      points: 20,
      explanation:
        "3,750 m³/day ÷ 86,400 s/day = 0.0434 m³/s = 43.4 L/s — the flow the distribution pipes are sized on.",
    },
    {
      id: "ws-lps-to-m3s",
      topic: "how-much-water",
      prompt:
        "A pipe-flow question gives the discharge as 500 L/s. The pipe-flow module takes Q in m³/s. What is Q?",
      choices: ["0.5 m³/s", "5 m³/s", "50 m³/s", "0.05 m³/s"],
      answer: 0,
      points: 20,
      explanation:
        "1 m³ = 1000 L, so 500 L/s ÷ 1000 = 0.5 m³/s. Entering 500 as m³/s would overstate the flow a thousand-fold.",
    },
    {
      id: "ws-sewer-slope",
      topic: "sewers-that-clean-themselves",
      prompt:
        "A 300 mm sewer carries 0.0684 m³/s full on a slope of 0.005. If the slope doubles to 0.01, what is its full-bore capacity?",
      choices: ["0.097 m³/s", "0.137 m³/s", "0.034 m³/s", "0.068 m³/s"],
      answer: 0,
      points: 20,
      explanation:
        "Manning: Q ∝ √S, so doubling the slope multiplies capacity by √2: 0.0684×1.414 = 0.097 m³/s.",
    },
    {
      id: "ws-sewer-partfull",
      topic: "sewers-that-clean-themselves",
      prompt:
        "The designed 300 mm sewer carries 0.05 m³/s against a full-bore capacity of 0.0684 m³/s. How full is it, by discharge?",
      choices: ["73%", "50%", "100%", "27%"],
      answer: 0,
      points: 20,
      explanation:
        "0.05/0.0684 = 73% — it runs part-full, as a sewer should: the air space above the flow is what keeps it a gravity sewer and not a pressure pipe.",
    },
  ],
};
