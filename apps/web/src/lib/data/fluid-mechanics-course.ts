import type { Course } from "./learn";
import type { PlotSpec } from "@/lib/compute/types";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import {
  FLUID_PRESSURE_EXAMPLE,
  FLUID_VENTURI_EXAMPLE,
} from "@/lib/compute/fluid-mechanics-examples";

/** Fluid mechanics fundamentals (200 level, Water & Hydraulics track).
 *
 *  Pressure, continuity, Bernoulli, Reynolds number and laminar versus
 *  turbulent flow — the foundation for pipe flow and open channels. All
 *  five worked examples are engine-driven: the hydrostatics and Venturi
 *  examples run modules hyd.hydrostatic_pressure and hyd.venturi_meter
 *  (White — Fluid Mechanics), and the pipe-flow, Manning and
 *  hydraulic-jump lessons reuse the engine's own PIPE_FLOW_EXAMPLE,
 *  MANNING_EXAMPLE and HYDRAULIC_JUMP_EXAMPLE. No hand-verified example
 *  remains for this course. One honest correction from the conversion:
 *  the hand pressure example printed "49.05 + 101.3 = 150.38 kPa", but
 *  that sum is 150.35 kPa (150.38 is what the unrounded standard
 *  atmosphere 101.325 kPa gives) — the engine reports the sum of the
 *  stated inputs, and the quiz is corrected to match. Track-exam values
 *  in exam-questions-water-surveying.ts come only from this course's
 *  worked examples.
 */
export const FLUID_MECHANICS_COURSE: Course = {
  id: "fluid-mechanics",
  title: "Fluid mechanics fundamentals",
  level: "Intermediate",
  domain: "Hydraulics",
  curriculumLevel: 200,
  prerequisites: ["engineering-mathematics"],
  icon: "activity",
  summary:
    "Pressure, continuity, Bernoulli, Reynolds number and laminar versus turbulent flow — the foundation for pipe flow and open channels.",
  outcomes: [
    "Calculate hydrostatic pressure and the force on a submerged surface",
    "Apply continuity and Bernoulli — including the Venturi meter",
    "Decide laminar versus turbulent flow from the Reynolds number",
    "Find head loss by Darcy–Weisbach, and discharge by Manning's equation",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "pressure",
      title: "Pressure — hydrostatics",
      minutes: 9,
      summary:
        "Still water presses harder with depth: p = ρgh, and the force on a surface is the centroid pressure times the area.",
      objectives: [
        "Calculate hydrostatic pressure at a depth",
        "Find the total force on a submerged surface, and tell gauge from absolute pressure",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Still water has no shear — it can only press, and it presses equally in every direction. The pressure at a depth h is p = ρgh: density times gravity times depth. A metre of water is 9.81 kPa, so at 5 m down the water presses with 49.05 kPa — about half an atmosphere — on every square metre of whatever sits there. The pressure grows linearly with depth, which is why the pressure distribution on a vertical gate is a triangle: zero at the surface, maximum at the bottom.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "p", name: "Pressure", role: "derived", unit: "kPa" },
            { symbol: "\\rho", name: "Fluid density (water 1,000 kg/m³)", role: "given", unit: "kg/m³" },
            { symbol: "g", name: "Gravity", role: "given", unit: "m/s²" },
            { symbol: "h", name: "Depth below the free surface", role: "given", unit: "m" },
            { symbol: "F", name: "Total hydrostatic force", role: "derived", unit: "kN" },
          ],
        },
        {
          kind: "math",
          latex: "p = \\rho g h, \\qquad F = p_c A, \\qquad p_{abs} = p_{gauge} + p_{atm}",
          caption: "Pressure grows with depth; force is the centroid pressure times the area.",
        },
        {
          kind: "prose",
          text: "The total force on a surface is the pressure at its **centroid** times its area — the triangle's average is its middle value. The worked gate is 2 m tall and 1 m wide with its top 2 m down: the centroid sits at 3 m, the pressure there is 29.43 kPa, and the force is 58.86 kN — about the weight of six tonnes, pushing on a 2 m² gate. And the pressure that matters for the force is the **gauge** pressure: the atmosphere presses on the dry side of the gate too, so the two atmospheric pushes cancel and only the water's 29.43 kPa counts.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Pressure is also a head",
          text: "Divide a pressure by ρg and you get a head — a depth of water. 49.05 kPa IS a 5 m head. Engineers swap between kPa and metres of head constantly; the worked example shows the same number both ways.",
        },
        {
          kind: "worked",
          example: FLUID_PRESSURE_EXAMPLE,
          note: "Engine example — module hyd.hydrostatic_pressure, White — Fluid Mechanics.",
        },
        {
          kind: "checkpoint",
          key: "press-p5",
          type: "fill-value",
          exampleRef: "fluid-pressure",
          stepIndex: 0,
          prompt: "What is the gauge pressure at 5 m depth, in kPa?",
        },
        {
          kind: "checkpoint",
          key: "press-force",
          type: "pick-formula",
          exampleRef: "fluid-pressure",
          stepIndex: 1,
          prompt: "Which formula gives the total force on the gate?",
        },
      ],
    },
    {
      id: "continuity-bernoulli",
      title: "Continuity and Bernoulli",
      minutes: 10,
      summary:
        "What flows in must flow out — and where water speeds up, its pressure falls. The Venturi meter turns that trade into a measurement.",
      objectives: [
        "Apply continuity Q = AV through a change of section",
        "Use Bernoulli's equation to find the pressure change, and read a Venturi meter",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Water is (for our purposes) incompressible: the volume that enters a pipe each second must leave it each second. That is **continuity**, Q = AV — discharge equals area times velocity. Narrow the pipe and the same discharge must go faster: halve the diameter, quarter the area, quadruple the velocity. The worked Venturi meter takes 0.1 m³/s through a 0.3 m pipe at 1.41 m/s and squeezes it through a 0.15 m throat at 5.66 m/s.",
        },
        {
          kind: "math",
          latex: "Q = AV, \\qquad \\frac{p}{\\rho g} + \\frac{V^2}{2g} + z = H",
          caption: "Continuity, and Bernoulli: pressure head + velocity head + elevation head = total head.",
        },
        {
          kind: "prose",
          text: "**Bernoulli's equation** says the total head H is constant along a streamline when there is no loss: pressure head, velocity head and elevation head trade against each other. In a horizontal Venturi the elevation does not change, so the speed-up must be paid for in pressure — the throat's pressure falls by 15.01 kPa, a head difference of 1.53 m that two standpipes would show directly. That pressure drop IS the measurement: measure it and you know the discharge.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Bernoulli is ideal — real flow loses head",
          text: "Bernoulli assumes no friction and no loss. A real Venturi loses a little head, so it reads slightly less than the ideal 15.01 kPa — the difference is the meter's coefficient, found by calibration. The next lesson is about that loss.",
        },
        {
          kind: "worked",
          example: FLUID_VENTURI_EXAMPLE,
          note: "Engine example — module hyd.venturi_meter, White — Fluid Mechanics. The upstream velocity is the same flow the engine's pipe-flow example carries.",
        },
        {
          kind: "checkpoint",
          key: "vent-v2",
          type: "fill-value",
          exampleRef: "fluid-venturi",
          stepIndex: 3,
          prompt: "What is the velocity in the 0.15 m throat, in m/s?",
        },
        {
          kind: "checkpoint",
          key: "vent-dp",
          type: "pick-formula",
          exampleRef: "fluid-venturi",
          stepIndex: 4,
          prompt: "Which formula gives the pressure drop to the throat?",
        },
      ],
    },
    {
      id: "reynolds-pipe-flow",
      title: "Reynolds number and pipe friction",
      minutes: 10,
      summary:
        "Laminar or turbulent is decided by one number — and the friction factor, hence the head loss, follows from it.",
      objectives: [
        "Calculate the Reynolds number and classify the flow",
        "Find the friction factor and the Darcy–Weisbach head loss",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Water in a pipe flows in one of two ways: **laminar**, in smooth parallel layers, or **turbulent**, in a churning mix. Which one is decided by the **Reynolds number**, Re = VD/ν — velocity times diameter over viscosity. Below about 2,000 the flow is laminar; above about 4,000 it is turbulent; between the two it is transitional and unpredictable. The worked pipe carries 0.1 m³/s through a 0.3 m pipe at 1.41 m/s: Re = 422,722, firmly turbulent — as almost all water supply flow is.",
        },
        {
          kind: "math",
          latex: "Re = \\frac{VD}{\\nu}, \\qquad h_f = f\\,\\frac{L}{D}\\,\\frac{V^2}{2g}",
          caption: "Reynolds number, and Darcy–Weisbach: head loss grows with length and with the square of velocity.",
        },
        {
          kind: "prose",
          text: "Head loss follows **Darcy–Weisbach**: h_f = f·(L/D)·(V²/2g). The friction factor f comes from the **Colebrook equation**, which ties it to the Reynolds number and the relative roughness ε/D — smooth pipes and rough pipes, fast flow and slow flow, all on one curve, the Moody chart. The worked 1 km pipe loses 5.18 m of head to friction: over a kilometre, the water gives up 5.18 m of its total head to the pipe wall. Double the velocity and the loss quadruples — the V² is why pumping costs explode at high flow.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Head loss is energy, spent",
          text: "A head loss of 5.18 m means each kilogram of water surrenders 5.18 m × g of energy to friction over the kilometre. It does not come back — Bernoulli's constant total head only holds when there is no loss, and in a real pipe there always is.",
        },
        {
          kind: "worked",
          example: PIPE_FLOW_EXAMPLE,
          note: "Engine example — module hyd.pipe_flow, Darcy–Weisbach with Colebrook–White.",
        },
        {
          kind: "checkpoint",
          key: "pipe-hf",
          type: "fill-value",
          exampleRef: "fluid-pipe",
          stepIndex: 5,
          prompt: "What is the friction head loss over the 1 km pipe, in m?",
        },
        {
          kind: "checkpoint",
          key: "pipe-darcy",
          type: "pick-formula",
          exampleRef: "fluid-pipe",
          stepIndex: 5,
          prompt: "Which formula gives the friction head loss?",
        },
      ],
    },
    {
      id: "open-channel-manning",
      title: "Open channels — Manning's equation",
      minutes: 10,
      summary:
        "In an open channel the water has a free surface, and Manning's equation — with the hydraulic radius — gives the discharge.",
      objectives: [
        "Calculate area, wetted perimeter and hydraulic radius of a trapezoidal channel",
        "Find velocity and discharge from Manning's equation, and classify the flow by Froude number",
      ],
      blocks: [
        {
          kind: "prose",
          text: "An open channel — a drain, a canal, a river — differs from a pipe in one way that changes everything: the water has a free surface at atmospheric pressure, so the flow is driven by the slope of the bed, not by pressure. The discharge comes from **Manning's equation**, V = (1/n)·R^(2/3)·S^(1/2): roughness n, bed slope S, and the **hydraulic radius** R = A/P — the flow area divided by the wetted perimeter, the length of channel wall the water actually touches.",
        },
        {
          kind: "figure",
          title: "Trapezoidal channel section",
          caption: "Bottom width 6 m, depth 2 m, side slopes 2H:1V — area 20 m², wetted perimeter 14.94 m, hydraulic radius 1.34 m.",
          plot: MANNING_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "math",
          latex: "R = \\frac{A}{P}, \\qquad V = \\frac{1}{n}\\,R^{2/3} S^{1/2}, \\qquad Q = VA, \\qquad Fr = \\frac{V}{\\sqrt{gD}}",
          caption: "Hydraulic radius, Manning's equation, continuity, and the Froude number.",
        },
        {
          kind: "prose",
          text: "The worked trapezoidal channel — 6 m bottom, 2 m deep, 2H:1V sides, n = 0.025, slope 0.001 — carries 30.72 m³/s at 1.54 m/s. Its **Froude number** Fr = 0.41 is below 1, so the flow is **subcritical**: slow and deep, and a disturbance can travel upstream against it. Above Fr = 1 the flow is supercritical — fast and shallow, and nothing travels upstream. The Froude number is the open-channel twin of the Mach number, and it decides the next lesson entirely.",
        },
        {
          kind: "worked",
          example: MANNING_EXAMPLE,
          note: "Engine example — module hyd.manning, Chow (1959).",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The Froude number, stated every time",
          text: "Every Manning run now says whether the flow is subcritical or supercritical and why: Fr = 0.410 < 1, so the trapezoid (b = 6 m, y = 2 m, S = 0.001) is subcritical; steepen the slope to 0.02 and Fr = 1.835 > 1, supercritical. A normal depth that cannot exist says so too — a 1.0 m pipe at S = 0.005 cannot carry 10 m³/s, so there is no normal depth to find.",
        },
        {
          kind: "checkpoint",
          key: "mann-q",
          type: "fill-value",
          exampleRef: "fluid-manning",
          stepIndex: 4,
          prompt: "What is the discharge of the trapezoidal channel, in m³/s?",
        },
        {
          kind: "checkpoint",
          key: "mann-vel",
          type: "pick-formula",
          exampleRef: "fluid-manning",
          stepIndex: 3,
          prompt: "Which formula gives the mean velocity in the channel?",
        },
      ],
    },
    {
      id: "hydraulic-jump",
      title: "The hydraulic jump",
      minutes: 9,
      summary:
        "Supercritical flow meets subcritical flow and jumps — gaining depth, losing energy, and settling the flow down.",
      objectives: [
        "Calculate the sequent depth from the upstream Froude number",
        "Find the energy lost across the jump and the critical depth",
      ],
      blocks: [
        {
          kind: "prose",
          text: "When fast, shallow, supercritical flow is forced to slow down — at the foot of a spillway, say — it does not slow down gradually. It **jumps**: the depth rises abruptly from y₁ to the **sequent depth** y₂, the surface churns white, and a chunk of energy is lost to turbulence. The worked jump takes water 0.5 m deep at 6 m/s (Fr₁ = 2.71, supercritical) and throws it up to 1.68 m deep at Fr₂ = 0.44 (subcritical), dissipating 0.49 m of head in the churning.",
        },
        {
          kind: "math",
          latex: "\\frac{y_2}{y_1} = \\frac{1}{2}\\left(-1 + \\sqrt{1 + 8Fr_1^2}\\right), \\qquad \\Delta E = \\frac{(y_2 - y_1)^3}{4y_1 y_2}",
          caption: "Bélanger's sequent-depth equation, and the energy lost across the jump.",
        },
        {
          kind: "prose",
          text: "The jump is an energy dissipator by design — that is why stilling basins sit at the foot of spillways: better the energy dies in a controlled jump than in the riverbed downstream. The **critical depth** y_c = 0.97 m sits between the two: the depth at which, for this discharge, the specific energy is at its minimum. Upstream of it the flow is supercritical, downstream subcritical, and the jump is the bridge between them.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The jump only runs one way",
          text: "A jump goes from supercritical to subcritical and loses energy — it never runs backwards. A subcritical flow cannot jump up to supercritical; it would have to gain energy, and the second law forbids it.",
        },
        {
          kind: "worked",
          example: HYDRAULIC_JUMP_EXAMPLE,
          note: "Engine example — module hyd.hydraulic_jump, Bélanger momentum equation.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The jump type is a band, not a guess",
          text: "Fr₁ = 2.709 falls in 2.5 ≤ Fr₁ < 4.5, so an oscillating jump (USBR/Chow); Fr₁ = 1.122 is undular, Fr₁ = 10.709 is strong. And Fr₁ = 0.958 ≤ 1 means no jump forms at all — the run is an anomaly, not a jump.",
        },
        {
          kind: "checkpoint",
          key: "jump-y2",
          type: "fill-value",
          exampleRef: "fluid-jump",
          stepIndex: 2,
          prompt: "What is the sequent depth after the jump, in m?",
        },
        {
          kind: "checkpoint",
          key: "jump-seq",
          type: "pick-formula",
          exampleRef: "fluid-jump",
          stepIndex: 2,
          prompt: "Which formula gives the sequent depth?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "fluid-p-formula",
      topic: "pressure",
      core: true,
      mathChoices: true,
      prompt: "The hydrostatic pressure at a depth h in water is:",
      choices: ["p = \\rho g h", "p = \\rho h / g", "p = g / \\rho h", "p = \\rho g / h"],
      answer: 0,
      points: 20,
      explanation: "p = ρgh — 9.81 kPa per metre of water. At 5 m that is 49.05 kPa.",
    },
    {
      id: "fluid-gauge-abs",
      topic: "pressure",
      prompt: "A gauge reads 49.05 kPa at 5 m depth. The absolute pressure there is:",
      choices: ["49.05 kPa", "101.3 kPa", "150.35 kPa — gauge plus atmospheric", "0 kPa"],
      answer: 2,
      points: 20,
      explanation: "Absolute = gauge + atmospheric: 49.05 + 101.3 = 150.35 kPa.",
    },
    {
      id: "fluid-force-centroid",
      topic: "pressure",
      prompt: "The total hydrostatic force on a submerged surface is calculated from the pressure at:",
      choices: [
        "The deepest point of the surface",
        "The centroid of the surface",
        "The free surface",
        "The shallowest point of the surface",
      ],
      answer: 1,
      points: 20,
      explanation: "F = p_c·A — the pressure at the centroid times the area. The worked gate's centroid is at 3 m.",
    },
    {
      id: "fluid-continuity",
      topic: "continuity-bernoulli",
      core: true,
      mathChoices: true,
      prompt: "Continuity for incompressible flow states:",
      choices: ["Q = AV", "Q = A / V", "Q = V - A", "Q = A + V"],
      answer: 0,
      points: 20,
      explanation: "Q = AV — discharge is area times velocity, constant along the pipe.",
    },
    {
      id: "fluid-venturi-direction",
      topic: "continuity-bernoulli",
      prompt: "In the Venturi meter, the throat (narrow section) has, compared with the upstream pipe:",
      choices: [
        "Higher velocity and higher pressure",
        "Higher velocity and lower pressure",
        "Lower velocity and lower pressure",
        "Lower velocity and higher pressure",
      ],
      answer: 1,
      points: 20,
      explanation: "Continuity speeds the water up (1.41 → 5.66 m/s) and Bernoulli makes the pressure fall by 15.01 kPa.",
    },
    {
      id: "fluid-bernoulli-heads",
      topic: "continuity-bernoulli",
      prompt: "Bernoulli's total head H is the sum of:",
      choices: [
        "Pressure head, velocity head and elevation head",
        "Pressure and temperature only",
        "Velocity and discharge only",
        "Friction loss and minor loss only",
      ],
      answer: 0,
      points: 20,
      explanation: "H = p/ρg + V²/2g + z. The three heads trade against each other along a streamline.",
    },
    {
      id: "fluid-reynolds",
      topic: "reynolds-pipe-flow",
      core: true,
      prompt: "A pipe flow has Reynolds number 422,722. The flow is:",
      choices: ["Laminar", "Transitional", "Turbulent", "Still"],
      answer: 2,
      points: 20,
      explanation: "Above about 4,000 the flow is turbulent — the worked pipe's Re = 422,722 is firmly turbulent.",
    },
    {
      id: "fluid-friction-factor",
      topic: "reynolds-pipe-flow",
      prompt: "The Darcy friction factor f in the Colebrook equation depends on:",
      choices: [
        "The pipe length only",
        "The Reynolds number and the relative roughness ε/D",
        "The discharge only",
        "The pipe material's density",
      ],
      answer: 1,
      points: 20,
      explanation: "Colebrook ties f to Re and ε/D — fast flow and rough walls both raise the friction.",
    },
    {
      id: "fluid-hf-velocity",
      topic: "reynolds-pipe-flow",
      prompt: "If the velocity in a pipe doubles (same pipe, same length), the Darcy–Weisbach head loss:",
      choices: ["Doubles", "Quadruples — h_f grows with V²", "Halves", "Stays the same"],
      answer: 1,
      points: 20,
      explanation: "h_f = f·(L/D)·(V²/2g) — double V and the V² term quadruples the loss.",
    },
    {
      id: "fluid-manning-formula",
      topic: "open-channel-manning",
      core: true,
      mathChoices: true,
      prompt: "Manning's equation for the mean velocity in an open channel is:",
      choices: [
        "V = \\frac{1}{n}\\,R^{2/3} S^{1/2}",
        "V = n\\,R^{2/3} S^{1/2}",
        "V = \\frac{1}{n}\\,R^{1/2} S^{2/3}",
        "V = R\\,S / n",
      ],
      answer: 0,
      points: 20,
      explanation: "V = (1/n)·R^(2/3)·S^(1/2) — smoother (smaller n) and steeper (larger S) both mean faster.",
    },
    {
      id: "fluid-hydraulic-radius",
      topic: "open-channel-manning",
      prompt: "The hydraulic radius R of a channel is:",
      choices: [
        "The depth of flow",
        "The flow area divided by the wetted perimeter",
        "The top width divided by the depth",
        "The wetted perimeter divided by the area",
      ],
      answer: 1,
      points: 20,
      explanation: "R = A/P — the worked channel's 20 m² over 14.94 m of wetted perimeter gives R = 1.34 m.",
    },
    {
      id: "fluid-froude-sub",
      topic: "open-channel-manning",
      prompt: "A channel flow has Froude number 0.41. The flow is:",
      choices: [
        "Supercritical — fast and shallow",
        "Subcritical — slow and deep, and a disturbance can travel upstream",
        "Critical",
        "Laminar",
      ],
      answer: 1,
      points: 20,
      explanation: "Fr < 1 is subcritical: the worked channel's 1.54 m/s at 2 m depth is slow and deep.",
    },
    {
      id: "fluid-jump-direction",
      topic: "hydraulic-jump",
      core: true,
      prompt: "Across a hydraulic jump, the flow goes from:",
      choices: [
        "Subcritical to supercritical, gaining energy",
        "Supercritical to subcritical, losing energy to turbulence",
        "Laminar to turbulent",
        "Critical to subcritical with no loss",
      ],
      answer: 1,
      points: 20,
      explanation: "The jump runs one way only: Fr 2.71 → 0.44, depth 0.5 → 1.68 m, 0.49 m of head lost.",
    },
    {
      id: "fluid-critical-depth",
      topic: "hydraulic-jump",
      prompt: "The critical depth y_c for a given discharge is the depth at which:",
      choices: [
        "The velocity is zero",
        "The specific energy is at its minimum",
        "The Froude number is zero",
        "The channel is dry",
      ],
      answer: 1,
      points: 20,
      explanation: "At y_c the specific energy is minimum — the worked jump's y_c = 0.97 m sits between the 0.5 m upstream and 1.68 m downstream depths.",
    },
    {
      id: "order-fluid-pipe",
      kind: "order-steps",
      topic: "reynolds-pipe-flow",
      core: true,
      prompt:
        "Finding the friction head loss in a pipe follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: PIPE_FLOW_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Area, then velocity from continuity, then Reynolds number, then the friction factor, then Darcy–Weisbach.",
    },
    {
      id: "graph-jump-energy",
      kind: "read-graph",
      topic: "hydraulic-jump",
      prompt:
        "Read the specific-energy curve of the worked hydraulic jump: what is the specific energy at the upstream depth of 0.5 m? Give your answer in m (within 5%).",
      plot: HYDRAULIC_JUMP_EXAMPLE.plot as PlotSpec,
      expected: 2.33,
      unit: "m",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The upstream point sits at depth 0.5 m, energy 2.33 m — the high-energy, supercritical side of the curve.",
    },
  ],
};
