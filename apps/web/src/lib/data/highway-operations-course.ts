import type { Course } from "./learn";
import { SIGHT_DISTANCE_EXAMPLE } from "@/lib/compute/sight-distance-example";
import { HIGHWAY_CAPACITY_EXAMPLE } from "@/lib/compute/highway-capacity-example";
import { SIGNAL_TIMING_EXAMPLE } from "@/lib/compute/signal-timing-example";

/** Highway operations (400 level, Surveying & Highways track).
 *
 *  Sight distance, highway capacity and signal timing — the three
 *  operations questions a road carries after it is aligned and paved.
 *  All three worked examples are the engine's own output (modules
 *  trn.sight_distance, trn.highway_capacity and trn.signal_timing) —
 *  no hand-verified example remains for this course. The road is the
 *  same one throughout where the numbers allow: the 100 km/h design
 *  speed of the sight-distance road is the road whose freeway segment
 *  and signalised junction are then operated.
 *
 *  Checkpoints (3 per lesson, against the worked example just taught) are
 *  in this file; the CheckpointExampleRef members and the exampleByRef
 *  entries live in lib/data/learn.ts and lib/learn/checkpoints.ts.
 *  Track-exam questions are in lib/data/exam-questions-water-surveying.ts
 *  under the "highway-operations" key. Nothing here re-derives a number.
 */
export const HIGHWAY_OPERATIONS_COURSE: Course = {
  id: "highway-operations",
  title: "Highway operations: sight distance, capacity & signals",
  level: "Advanced",
  domain: "Transportation",
  curriculumLevel: 400,
  prerequisites: ["horizontal-vertical-alignment", "pavement-design"],
  icon: "grid",
  summary:
    "Operate the road once it is built: how far a driver must see to stop, how much traffic a freeway segment can carry and at what level of service, and how long a signal cycle should be and how its green is shared.",
  outcomes: [
    "Compute stopping, decision and passing sight distance from speed, reaction time, friction and grade",
    "Convert a demand volume into a flow rate, a v/c ratio, a density and a level of service for a freeway or multilane segment",
    "Time a fixed-time signal by Webster's method: optimum cycle, practical cycle, green splits, pedestrian minimum green and delay",
    "Say when a method refuses — oversaturated flow, an out-of-scope free-flow speed, a sight distance that is not there",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "stopping-sight-distance",
      title: "Stopping sight distance",
      minutes: 10,
      summary:
        "A driver must see far enough to react and stop. The distance is two parts — reaction, then braking — and the grade helps uphill and hurts downhill.",
      objectives: [
        "Split SSD into perception–reaction distance and braking distance",
        "Apply the grade with the correct sign",
        "State the assumed reaction time and friction, and change them when the project values are known",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Every sight-distance question starts the same way: a driver sees an object, takes time to react, and then brakes. The **stopping sight distance (SSD)** is the distance covered in both parts. The reaction part is steady speed times reaction time; the braking part comes from stopping a moving mass against friction, helped or hurt by the grade.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "V", name: "Design speed", role: "given", unit: "km/h" },
            { symbol: "t", name: "Perception–reaction time", role: "given", unit: "s" },
            { symbol: "f", name: "Coefficient of braking friction", role: "given", unit: "" },
            { symbol: "G", name: "Grade, signed (+ uphill)", role: "given", unit: "%" },
            { symbol: "d_{pr}", name: "Perception–reaction distance", role: "derived", unit: "m" },
            { symbol: "d_{br}", name: "Braking distance", role: "derived", unit: "m" },
            { symbol: "SSD", name: "Stopping sight distance", role: "derived", unit: "m" },
          ],
        },
        {
          kind: "math",
          latex: "SSD = 0.278\\,V\\,t + \\dfrac{V^2}{254\\,(f + G)}",
          caption: "Metric form (V in km/h, SSD in m). The 0.278 converts km/h to m/s; the 254 folds in g and the same conversion. US form: 1.47·V·t + V²/(30·(f + G)) with V in mph and SSD in ft.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The grade sign",
          text: "G is positive uphill: the denominator is f + G, so an upgrade shortens the braking distance and a downgrade lengthens it. On the golden road — 100 km/h on a 4% downgrade — the denominator is 0.35 − 0.04 = 0.31, and braking alone takes 127.00 m.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Assumed values, stated plainly",
          text: "The reaction time (2.5 s, the AASHTO design value) and the braking friction (0.35, wet pavement) are assumptions, not measurements. A dry road stops shorter and an inattentive driver longer — change both when the project values are known, and say so in the report.",
        },
        {
          kind: "prose",
          text: "Two more sight distances use the same braking distance. **Decision sight distance** keeps the braking part and stretches the reaction time for a manoeuvre that needs a decision (here 5.0 s, giving 266.00 m). **Passing sight distance** is the four-part overtaking manoeuvre — initial move, time in the opposing lane, clearance, and the opposing vehicle's travel — and it is only reported when all six of its inputs are supplied, because no phase time or clearance is assumed.",
        },
        {
          kind: "math",
          latex: "PSD = d_1 + d_2 + d_3 + d_4, \\qquad d_1 = 0.278\\,t_1\\left(V - m + \\dfrac{a\\,t_1}{2}\\right)",
          caption: "Passing sight distance: the four parts of the overtaking manoeuvre. d2 and d4 are the passing and opposing vehicles' travel in the opposing lane; d3 is the clearance, supplied, never assumed.",
        },
        {
          kind: "worked",
          example: SIGHT_DISTANCE_EXAMPLE,
          note: "Engine example — module trn.sight_distance, AASHTO Green Book. Follow the worked calculation: reaction, braking, the check against the 210 m available, then decision and passing sight distance.",
        },
        {
          kind: "checkpoint",
          key: "ssd-sum",
          type: "fill-value",
          exampleRef: "sight-distance",
          stepIndex: 2,
          prompt: "What is the stopping sight distance on this road?",
        },
        {
          kind: "checkpoint",
          key: "ssd-braking",
          type: "fill-value",
          exampleRef: "sight-distance",
          stepIndex: 1,
          prompt: "What is the braking distance on the 4% downgrade?",
        },
        {
          kind: "checkpoint",
          key: "ssd-formula",
          type: "pick-formula",
          exampleRef: "sight-distance",
          stepIndex: 2,
          formulaLatex: SIGHT_DISTANCE_EXAMPLE.provenance.formulaLatex,
          formulaId: "sd_ssd",
          prompt: "Which formula gives the stopping sight distance?",
        },
      ],
    },
    {
      id: "highway-capacity-los",
      title: "Highway capacity & level of service",
      minutes: 11,
      summary:
        "A freeway segment carries so many passenger cars per hour per lane. Convert the demand, compare it with the capacity for the free-flow speed, and read the level of service off the density.",
      objectives: [
        "Convert a demand volume into a flow rate with PHF, lanes and the heavy-vehicle factor",
        "Read the capacity per lane from the free-flow speed",
        "Compute v/c and density, and read LOS from the density thresholds",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A freeway does not carry vehicles — it carries **passenger cars per hour per lane**. The conversion strips out the peak (the peak-hour factor), spreads the volume over the lanes, and corrects for heavy vehicles, which take up more than one car's worth of road. Only then can the demand be compared with what the segment can carry.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "V", name: "Hourly demand volume", role: "given", unit: "veh/h" },
            { symbol: "PHF", name: "Peak-hour factor", role: "given", unit: "" },
            { symbol: "N", name: "Lanes in the direction", role: "given", unit: "" },
            { symbol: "f_{HV}", name: "Heavy-vehicle factor", role: "derived", unit: "" },
            { symbol: "v_p", name: "Demand flow rate", role: "derived", unit: "pc/h/ln" },
            { symbol: "FFS", name: "Free-flow speed", role: "given", unit: "mph" },
            { symbol: "c", name: "Capacity", role: "derived", unit: "pc/h/ln" },
            { symbol: "D", name: "Density", role: "derived", unit: "pc/mi/ln" },
            { symbol: "LOS", name: "Level of service", role: "derived", unit: "" },
          ],
        },
        {
          kind: "math",
          latex: "v_p = \\dfrac{V}{PHF \\cdot N \\cdot f_{HV} \\cdot f_p}, \\qquad f_{HV} = \\dfrac{1}{1 + P_T(E_T - 1) + P_R(E_R - 1)}",
          caption: "Demand flow rate and the heavy-vehicle factor (passenger-car equivalents E_T / E_R by terrain: level 1.5 / 1.2, rolling 2.5 / 2.0, mountainous 4.5 / 4.0).",
        },
        {
          kind: "prose",
          text: "Capacity per lane depends on the free-flow speed: a 70–75 mph freeway carries 2,400 passenger cars per hour per lane, 65 mph carries 2,350, 60 mph 2,300 and 55 mph 2,250. The **volume-to-capacity ratio** v/c = v_p / c says how full the road is; the **density** D = v_p / S says how crowded it feels — and the level of service follows the density: A at or below 11, B at 18, C at 26, D at 35, E at 45 passenger cars per mile per lane, F above that or when v/c passes 1.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The speed assumption",
          text: "Density here is computed at the free-flow speed — the HCM speed–flow curve (speed falling as flow approaches capacity) is not modelled. Near capacity the true density, and the true LOS, can be worse than reported: treat a LOS close to a threshold, or a v/c above about 0.85, as indicative, not definitive.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Out of scope, refused",
          text: "Weaving sections, ramps, merge/diverge areas and intersections are not basic freeway segments — this method does not answer them. A free-flow speed below the capacity table's floor (55 mph freeway, 45 mph multilane) has no capacity in this module and is refused, not guessed.",
        },
        {
          kind: "worked",
          example: HIGHWAY_CAPACITY_EXAMPLE,
          note: "Engine example — module trn.highway_capacity, Highway Capacity Manual, 6th edition, Chapter 12. A three-lane freeway at 4,500 veh/h: v/c = 0.713, density 24.46 pc/mi/ln, LOS C.",
        },
        {
          kind: "checkpoint",
          key: "cap-vp",
          type: "fill-value",
          exampleRef: "highway-capacity",
          stepIndex: 1,
          prompt: "What is the demand flow rate on this segment?",
        },
        {
          kind: "checkpoint",
          key: "cap-vc",
          type: "fill-value",
          exampleRef: "highway-capacity",
          stepIndex: 4,
          prompt: "What is the volume-to-capacity ratio?",
        },
        {
          kind: "checkpoint",
          key: "cap-density",
          type: "fill-value",
          exampleRef: "highway-capacity",
          stepIndex: 5,
          prompt: "What is the density on this segment?",
        },
      ],
    },
    {
      id: "signal-timing-webster",
      title: "Signal timing — Webster's optimum cycle",
      minutes: 11,
      summary:
        "A fixed-time signal is timed from its flow ratios: how much of the cycle each phase needs, the shortest cycle that serves them all, and how the green is shared — plus the pedestrian crossing and the delay each approach suffers.",
      objectives: [
        "Compute a phase flow ratio and the sum Y",
        "Apply Webster's optimum cycle and round it to a practical cycle",
        "Split the green in proportion to the flow ratios and check the pedestrian minimum",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A signalised intersection is a sharing problem: several conflicting movements take turns using the same space. Each phase has a **flow ratio** y = q/s — its demand flow against its saturation flow, the rate it discharges at when the queue is saturated. The sum Y of the critical ratios says how much of the cycle the traffic itself needs; the rest is lost time.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "q", name: "Demand flow on the phase", role: "given", unit: "veh/h" },
            { symbol: "s", name: "Saturation flow of the phase", role: "given", unit: "veh/h" },
            { symbol: "y", name: "Flow ratio q/s", role: "derived", unit: "" },
            { symbol: "Y", name: "Sum of the critical flow ratios", role: "derived", unit: "" },
            { symbol: "L", name: "Total lost time per cycle", role: "given", unit: "s" },
            { symbol: "C_o", name: "Webster optimum cycle", role: "derived", unit: "s" },
            { symbol: "C", name: "Practical cycle", role: "derived", unit: "s" },
            { symbol: "g", name: "Effective green", role: "derived", unit: "s" },
          ],
        },
        {
          kind: "math",
          latex: "C_o = \\dfrac{1.5\\,L + 5}{1 - Y}, \\qquad g_i = \\dfrac{y_i}{Y}\\,(C - L)",
          caption: "Webster's optimum cycle (1958) and the green split: the practical cycle is the optimum rounded up to the next 5 s, and the greens share C − L in proportion to the flow ratios.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "When no cycle exists",
          text: "At Y ≥ 1 the intersection is oversaturated: the demand cannot be cleared in any cycle length, and Webster's formula divides by zero. The engine refuses that case — no cycle, no greens, no delay — rather than returning a meaningless number. The answer then is more capacity or less demand, not a longer cycle.",
        },
        {
          kind: "prose",
          text: "Two more checks ride on the same timing. A **pedestrian minimum green** is the crossing time — crossing distance over walking speed (1.2 m/s assumed, slower for elderly or school crossings) — and the phase's green must reach it. **Webster average delay** per approach combines the uniform delay of waiting for the green with the random delay of arriving in bunches; it is defined only while a phase's degree of saturation stays below 1.",
        },
        {
          kind: "worked",
          example: SIGNAL_TIMING_EXAMPLE,
          note: "Engine example — module trn.signal_timing, Webster (1958). Y = 0.5833, optimum cycle 40.80 s, practical cycle 45 s, greens 21.14 s / 15.86 s, pedestrian minimum 11.67 s covered, delay 12.97 / 16.97 s per vehicle.",
        },
        {
          kind: "checkpoint",
          key: "sig-cycle",
          type: "fill-value",
          exampleRef: "signal-timing",
          stepIndex: 3,
          prompt: "What is Webster's optimum cycle length?",
        },
        {
          kind: "checkpoint",
          key: "sig-green-ns",
          type: "fill-value",
          exampleRef: "signal-timing",
          stepIndex: 5,
          prompt: "What is the effective green for the North–South phase?",
        },
        {
          kind: "checkpoint",
          key: "sig-formula",
          type: "pick-formula",
          exampleRef: "signal-timing",
          stepIndex: 3,
          formulaLatex: SIGNAL_TIMING_EXAMPLE.provenance.formulaLatex,
          formulaId: "sig_webster_cycle",
          prompt: "Which formula gives Webster's optimum cycle length?",
        },
      ],
    },
  ],
  quiz: [
    // ── Stopping sight distance ───────────────────────────────────────────
    {
      id: "ssd-parts",
      topic: "stopping-sight-distance",
      core: true,
      prompt: "Stopping sight distance is the sum of which two distances?",
      choices: [
        "Braking distance and curve length",
        "Perception–reaction distance and braking distance",
        "Decision distance and passing distance",
        "Reaction distance and curve radius",
      ],
      answer: 1,
      points: 20,
      explanation: "SSD = perception–reaction distance + braking distance: the distance covered while the driver reacts, then while the vehicle brakes.",
    },
    {
      id: "ssd-num",
      topic: "stopping-sight-distance",
      core: true,
      prompt: "A road is designed for 100 km/h with reaction time 2.5 s, braking friction 0.35 and a 4% downgrade. The reaction distance is 69.50 m and the braking distance is 127.00 m. What is the SSD?",
      choices: ["57.50 m", "196.50 m", "127.00 m", "266.00 m"],
      answer: 1,
      points: 20,
      explanation: "SSD = 69.50 + 127.00 = 196.50 m. The 266.00 m figure is the decision sight distance with a 5.0 s decision time.",
    },
    {
      id: "ssd-grade",
      topic: "stopping-sight-distance",
      prompt: "The same 100 km/h road on a 4% upgrade instead of a 4% downgrade has a braking distance of 100.94 m (against 127.00 m downhill). Why?",
      choices: [
        "The grade is steeper uphill",
        "Gravity helps braking uphill (f + G grows) and hurts it downhill (f + G shrinks)",
        "The reaction time is shorter uphill",
        "Friction is higher uphill",
      ],
      answer: 1,
      points: 20,
      explanation: "The braking denominator is f + G with G signed: uphill G = +0.04 gives 0.39, downhill G = −0.04 gives 0.31. A larger denominator means a shorter stop.",
    },
    {
      id: "ssd-assumed",
      topic: "stopping-sight-distance",
      prompt: "The SSD calculation uses t = 2.5 s and f = 0.35. What are these?",
      choices: [
        "Measured values for this road",
        "AASHTO design / wet-pavement assumptions — stated, and changeable when the project values are known",
        "Legal minimums that cannot be changed",
        "Values the engine measures from the traffic count",
      ],
      answer: 1,
      points: 20,
      explanation: "2.5 s is the AASHTO design reaction time and 0.35 the assumed wet-pavement braking friction. Both are assumptions, not measurements.",
    },
    {
      id: "psd-num",
      topic: "stopping-sight-distance",
      prompt: "A passing manoeuvre at 80 km/h has d1 = 77.84 m, d2 = 222.40 m, clearance d3 = 30 m and d4 = 222.40 m. What is the passing sight distance?",
      choices: ["552.64 m", "522.64 m", "300.24 m", "630.48 m"],
      answer: 0,
      points: 20,
      explanation: "PSD = d1 + d2 + d3 + d4 = 77.84 + 222.40 + 30 + 222.40 = 552.64 m.",
    },
    {
      id: "order-ssd",
      kind: "order-steps",
      topic: "stopping-sight-distance",
      core: true,
      prompt: "The engine computes SSD in a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: SIGHT_DISTANCE_EXAMPLE.steps.slice(0, 3).map((s) => ({ label: s.label })),
      points: 20,
      explanation: "Reaction distance first, then braking distance (it needs the same speed, friction and grade), then their sum — the SSD.",
    },
    // ── Highway capacity & LOS ────────────────────────────────────────────
    {
      id: "cap-vp",
      topic: "highway-capacity-los",
      core: true,
      prompt: "A freeway carries 4,500 veh/h with PHF 0.92, 3 lanes and f_HV = 0.9524. What is the demand flow rate v_p?",
      choices: ["1,500 pc/h/ln", "1,711.96 pc/h/ln", "2,400 pc/h/ln", "4,500 pc/h/ln"],
      answer: 1,
      points: 20,
      explanation: "v_p = 4500 / (0.92 × 3 × 0.9524 × 1.0) = 1,711.96 pc/h/ln.",
    },
    {
      id: "cap-los",
      topic: "highway-capacity-los",
      core: true,
      prompt: "That segment's density is 24.46 pc/mi/ln and v/c = 0.713. What is its level of service?",
      choices: ["LOS B", "LOS C", "LOS D", "LOS E"],
      answer: 1,
      points: 20,
      explanation: "LOS follows density: A ≤ 11, B ≤ 18, C ≤ 26. At 24.46 the segment is LOS C — and v/c = 0.713 confirms it is within capacity.",
    },
    {
      id: "cap-fhv",
      topic: "highway-capacity-los",
      prompt: "With 10% trucks on level terrain (E_T = 1.5), what is the heavy-vehicle factor f_HV?",
      choices: ["1.0000", "0.9524", "0.9000", "1.0500"],
      answer: 1,
      points: 20,
      explanation: "f_HV = 1 / (1 + 0.10 × (1.5 − 1)) = 1 / 1.05 = 0.9524.",
    },
    {
      id: "cap-flw",
      topic: "highway-capacity-los",
      prompt: "A freeway lane is 11 ft wide. What is the HCM lane-width adjustment f_LW?",
      choices: ["1.9 mph", "6.6 mph", "0.0 mph", "4.5 mph"],
      answer: 0,
      points: 20,
      explanation:
        "HCM Exhibit 12-20: a 12 ft lane needs no adjustment (0.0 mph), 11 ft costs 1.9 mph and 10 ft costs 6.6 mph. The adjustment is subtracted from the base free-flow speed, so narrower lanes mean a lower FFS.",
    },
    {
      id: "cap-speed-assumption",
      topic: "highway-capacity-los",
      prompt: "Density here is computed at the free-flow speed. What does that mean near capacity?",
      choices: [
        "The reported density is exact at any flow",
        "The HCM speed–flow curve is not modelled, so the true density and LOS can be worse than reported",
        "Capacity is higher than the table says",
        "LOS is always one letter worse",
      ],
      answer: 1,
      points: 20,
      explanation: "Speed really falls as flow approaches capacity, which raises density. Holding speed at FFS makes the reported density optimistic near capacity.",
    },
    {
      id: "order-capacity",
      kind: "order-steps",
      topic: "highway-capacity-los",
      prompt: "The engine rates a freeway segment in a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: HIGHWAY_CAPACITY_EXAMPLE.steps.slice(0, 5).map((s) => ({ label: s.label })),
      points: 20,
      explanation: "Heavy-vehicle factor first (it converts the volume), then the flow rate, then the free-flow speed, then capacity, then v/c — each step needs the one before it.",
    },
    // ── Signal timing ─────────────────────────────────────────────────────
    {
      id: "sig-y",
      topic: "signal-timing-webster",
      core: true,
      prompt: "Two phases have flow ratios y = 0.3333 and y = 0.2500. What is Y, the sum of the critical flow ratios?",
      choices: ["0.0833", "0.5833", "1.0000", "0.4167"],
      answer: 1,
      points: 20,
      explanation: "Y = 0.3333 + 0.2500 = 0.5833.",
    },
    {
      id: "sig-cycle",
      topic: "signal-timing-webster",
      core: true,
      prompt: "With Y = 0.5833 and total lost time L = 8 s, Webster's optimum cycle is 40.80 s. What practical cycle does the engine use, and why?",
      choices: [
        "40 s — the optimum rounded down",
        "45 s — the optimum rounded up to the next 5 s, for a real controller",
        "50 s — the next 10 s step",
        "40.80 s — the optimum exactly",
      ],
      answer: 1,
      points: 20,
      explanation: "C = 45 s: the optimum rounded up to the next 5 s, because a signal controller works in whole seconds. The greens are then split on the 45 s cycle.",
    },
    {
      id: "sig-green",
      topic: "signal-timing-webster",
      core: true,
      prompt: "On the 45 s cycle with L = 8 s, the North–South phase (y = 0.3333, Y = 0.5833) gets how much effective green?",
      choices: ["15.86 s", "18.50 s", "21.14 s", "37.00 s"],
      answer: 2,
      points: 20,
      explanation: "g = (y/Y)·(C − L) = (0.3333/0.5833)·37 = 21.14 s. The East–West phase gets 15.86 s; together they sum to 37 s = C − L.",
    },
    {
      id: "sig-oversat",
      topic: "signal-timing-webster",
      prompt: "The flow ratios sum to Y = 1.17. What does the engine do?",
      choices: [
        "Returns a very long cycle",
        "Refuses — no Webster cycle exists at Y ≥ 1, and no cycle, greens or delay are reported",
        "Uses the practical cycle of 120 s",
        "Splits the green evenly",
      ],
      answer: 1,
      points: 20,
      explanation: "At Y ≥ 1 the demand cannot be cleared in any cycle length and Webster's formula divides by zero — the honest answer is refusal, not a meaningless number.",
    },
    {
      id: "sig-ped",
      topic: "signal-timing-webster",
      prompt: "A 14 m pedestrian crossing at 1.2 m/s needs how much minimum green, and does the 21.14 s North–South green cover it?",
      choices: [
        "16.80 s — not covered",
        "11.67 s — covered",
        "14.00 s — covered",
        "21.14 s — exactly covered",
      ],
      answer: 1,
      points: 20,
      explanation: "t_ped = 14 / 1.2 = 11.67 s, and the allocated green is 21.14 s — adequate.",
    },
    {
      id: "order-signal",
      kind: "order-steps",
      topic: "signal-timing-webster",
      prompt: "The engine times a signal in a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: SIGNAL_TIMING_EXAMPLE.steps.slice(2, 7).map((s) => ({ label: s.label })),
      points: 20,
      explanation: "Sum the flow ratios first (Y decides whether a cycle exists at all), then Webster's optimum, then the practical cycle, then the green splits, then the green-time check.",
    },
  ],
};
