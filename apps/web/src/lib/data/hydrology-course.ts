import type { Course } from "./learn";
import {
  HYDRO_FLOOD_EXAMPLE,
  HYDRO_HYDROGRAPH_EXAMPLE,
  HYDRO_INFILTRATION_EXAMPLE,
  HYDRO_RATIONAL_EXAMPLE,
} from "@/lib/compute/hydrology-examples";

/** Hydrology & water resources (300 level, Water & Hydraulics track).
 *
 *  Rainfall, runoff and hydrographs — how much water a catchment delivers
 *  to the channel. All four worked examples are engine examples
 *  (hyd.rational_runoff, hyd.unit_hydrograph, hyd.flood_frequency,
 *  hyd.infiltration — Chow, Applied Hydrology), imported verbatim from
 *  the compute library, so the course teaches the exact numbers the
 *  platform computes. The catchment is the same 2.5 km² throughout, so
 *  the lessons build on each other. The intensity stays a given input,
 *  read from the local IDF curves — it is never calculated. Track-exam
 *  values in exam-questions-water-surveying.ts come only from this
 *  course's worked examples.
 */
export const HYDROLOGY_COURSE: Course = {
  id: "hydrology",
  title: "Hydrology & water resources",
  level: "Intermediate",
  domain: "Hydraulics",
  curriculumLevel: 300,
  prerequisites: [],
  icon: "activity",
  summary:
    "Rainfall, runoff and hydrographs — how much water a catchment delivers to the channel.",
  outcomes: [
    "Estimate a peak discharge with the rational method",
    "Find the time of concentration and read a design intensity from IDF curves",
    "Turn rainfall excess into a hydrograph and check that its volume closes",
    "Estimate a design flood from a record of annual maxima",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "rainfall-runoff",
      title: "Rainfall to runoff — the rational method",
      minutes: 9,
      summary:
        "Only part of the rain becomes runoff. The rational method turns intensity, area and a coefficient into a peak discharge.",
      objectives: [
        "State what the runoff coefficient means",
        "Calculate a peak discharge with the rational method",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Rain falls on a catchment and only part of it reaches the channel — the rest infiltrates, ponds, or evaporates. The fraction that runs off is the **runoff coefficient** C: near 0.9 for roofs and asphalt, 0.2–0.4 for grass and forest, higher when the ground is already wet. The **rational method** turns that fraction into a peak discharge: Q = C·i·A/3.6, with i the rainfall intensity in mm/hr and A the area in km² — the 3.6 converts the units into m³/s.",
        },
        {
          kind: "math",
          latex: "Q_p = \\frac{C\\,i\\,A}{3.6}",
          caption: "The rational method — peak discharge from intensity, area and coefficient.",
        },
        {
          kind: "prose",
          text: "The worked catchment is 2.5 km² with C = 0.45, under 80 mm/hr of rain: Q = 25.0 m³/s, or 10 m³/s per km². The method is deliberately simple — it assumes the rain falls uniformly over the whole catchment at a constant intensity, which is only reasonable for small catchments (under ~5 km²) and short storms. For a large river basin it would be badly wrong; the hydrograph lesson is the honest tool for those.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The coefficient is the whole judgement",
          text: "C is not measured — it is chosen from tables by land use, soil and slope, and it carries the largest uncertainty in the whole calculation. Two engineers can honestly pick C = 0.35 and C = 0.55 for the same catchment and get peaks 60% apart. State the C you used, and why.",
        },
        {
          kind: "worked",
          example: HYDRO_RATIONAL_EXAMPLE,
          note: "Engine example — the rational method on the worked catchment (module hyd.rational_runoff).",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The 5 km² condition, stated",
          text: "A = 2.5 km² ≤ 5 km², so the rational method's small-catchment condition holds (Qp = 25.0 m³/s); at A = 8 km² the method is stretched past its range and a hydrograph method is needed.",
        },
        {
          kind: "checkpoint",
          key: "rat-q",
          type: "fill-value",
          exampleRef: "hydro-rational",
          stepIndex: 2,
          prompt: "What is the peak discharge of the worked catchment, in m³/s?",
        },
        {
          kind: "checkpoint",
          key: "rat-formula",
          type: "pick-formula",
          exampleRef: "hydro-rational",
          stepIndex: 2,
          prompt: "Which formula gives the peak discharge?",
        },
      ],
    },
    {
      id: "time-of-concentration",
      title: "Time of concentration and IDF curves",
      minutes: 8,
      summary:
        "How long water takes to cross the catchment decides which storm to design for — and the IDF curves give its intensity.",
      objectives: [
        "Calculate the time of concentration by Kirpich's formula",
        "Explain why the design storm duration equals Tc",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A storm shorter than the **time of concentration** Tc ends before the farthest water reaches the outlet — only part of the catchment contributes, and the peak is smaller. A storm longer than Tc covers the whole catchment but at a lower intensity. The worst case is a storm lasting exactly Tc: the whole catchment contributing at the highest intensity that lasts that long. That is why the design duration is Tc, and why Tc is the first thing to calculate.",
        },
        {
          kind: "math",
          latex: "T_c = 0.01947\\,L^{0.77}\\,S^{-0.385}",
          caption: "Kirpich's formula — L in metres, S as a fraction, Tc in minutes.",
        },
        {
          kind: "prose",
          text: "Kirpich's formula needs only the longest flow path and the slope: the worked catchment's 800 m at 2% gives Tc = 15.1 minutes. The intensity then comes from the **IDF curves** — intensity–duration–frequency curves, built from the local rain record — read at a 15-minute duration for the chosen return period. Short storms are more intense: the 15-minute intensity of 80 mm/hr is far above the hourly intensity for the same return period, which is why a short, sharp storm is the one that floods the drain.",
        },
        {
          kind: "worked",
          example: HYDRO_RATIONAL_EXAMPLE,
          note: "The same worked example as the last lesson — this time read the time-of-concentration step. Engine example (module hyd.rational_runoff).",
        },
        {
          kind: "checkpoint",
          key: "tc-value",
          type: "fill-value",
          exampleRef: "hydro-rational",
          stepIndex: 0,
          prompt: "What is the time of concentration of the worked catchment, in minutes?",
        },
      ],
    },
    {
      id: "hydrographs",
      title: "Hydrographs — the catchment's answer to rain",
      minutes: 10,
      summary:
        "A hydrograph plots discharge against time. Its volume is the runoff, its peak is the design number, and the two must agree.",
      objectives: [
        "Find rainfall excess and runoff volume from a storm",
        "Get the peak from a triangular hydrograph and check the volume",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **hydrograph** is the catchment's answer to a storm: discharge plotted against time, rising to a peak and falling back to baseflow. Only the **rainfall excess** — rain minus losses — becomes runoff, so the first step is always the water balance: an 80 mm storm with 30 mm of losses leaves 50 mm of excess. Over 2.5 km² that is 125,000 m³ of water, and the area under the hydrograph must equal exactly that volume. If it does not, the hydrograph is wrong.",
        },
        {
          kind: "math",
          latex: "P_e = P - L, \\qquad V = P_e\\,A, \\qquad Q_p = \\frac{2V}{T_b}",
          caption: "Excess, volume, and the triangular peak — the area under the hydrograph is the runoff volume.",
        },
        {
          kind: "prose",
          text: "A triangular hydrograph is the simplest honest shape: its area is half the base times the height, so the peak is Qp = 2V/T_b. The worked storm's 125,000 m³ over a 6-hour base peaks at 11.57 m³/s — and the average flow is exactly half the peak, 5.79 m³/s, which is the triangle checking itself. A real hydrograph rises faster than it falls, but the triangle is close enough for a first design, and the volume check is what makes it trustworthy: any hydrograph whose area is not the runoff volume is not a hydrograph of that storm.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Peak is not volume",
          text: "Two storms can deliver the same 125,000 m³ with very different peaks — a short sharp storm peaks high, a long gentle one peaks low. Drains and culverts are sized on the peak; reservoirs and flood storage are sized on the volume. Know which one your structure needs.",
        },
        {
          kind: "worked",
          example: HYDRO_HYDROGRAPH_EXAMPLE,
          note: "Engine example — the triangular hydrograph on the worked storm (module hyd.unit_hydrograph).",
        },
        {
          kind: "checkpoint",
          key: "hydro-qp",
          type: "fill-value",
          exampleRef: "hydro-hydrograph",
          stepIndex: 2,
          prompt: "What is the peak discharge of the triangular hydrograph, in m³/s?",
        },
        {
          kind: "checkpoint",
          key: "hydro-peak-formula",
          type: "pick-formula",
          exampleRef: "hydro-hydrograph",
          stepIndex: 2,
          prompt: "Which formula gives the peak of a triangular hydrograph?",
        },
      ],
    },
    {
      id: "flood-frequency",
      title: "Flood frequency — the 100-year flood",
      minutes: 10,
      summary:
        "A record of annual maxima, fitted to a Gumbel distribution, gives the flood with a 1% chance in any year.",
      objectives: [
        "Explain what a return period means — and what it does not",
        "Estimate a design flood from a record of annual maxima",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **return period** T is not a schedule. A 100-year flood has a 1% chance of being equalled or exceeded in any single year — it can happen twice in a decade, and a 20-year record will most likely never contain one. The design flood is therefore estimated, not observed: take the annual maximum flows, fit a probability distribution, and read off the flow with the chosen exceedance probability. The **Gumbel distribution** is the standard fit for annual maxima.",
        },
        {
          kind: "math",
          latex: "Q_T = u + \\beta\\,y_T, \\qquad y_T = -\\ln\\left(-\\ln\\left(1 - \\tfrac{1}{T}\\right)\\right)",
          caption: "The Gumbel quantile — location plus scale times the reduced variate.",
        },
        {
          kind: "prose",
          text: "The worked record has twenty annual maxima with mean 45 m³/s and standard deviation 12 m³/s. The Gumbel scale is β = 9.36 m³/s and the location u = 39.60 m³/s; for T = 100 years the reduced variate is 4.60, giving Q₁₀₀ = 82.6 m³/s — nearly twice the mean annual maximum. Twenty years of record is short for a 100-year estimate, and the result is an extrapolation: its uncertainty is large, and a longer record or a regional analysis would narrow it.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The record is the limit",
          text: "Extrapolating a 20-year record to a 100-year flood is the weakest link in the whole calculation — the distribution's tail is being asked to say more than the data knows. Say so when you quote the number, and never present it as measured.",
        },
        {
          kind: "worked",
          example: HYDRO_FLOOD_EXAMPLE,
          note: "Engine example — the Gumbel 100-year flood on the worked record (module hyd.flood_frequency).",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Short record? Say so on the answer",
          text: "Q₁₀₀ = 82.6 m³/s from a 20-year record is an extrapolation with large uncertainty; the same estimate from a 40-year record carries no short-record warning. The record length is now stated on the flood step itself, not just in the limitations.",
        },
        {
          kind: "checkpoint",
          key: "flood-q100",
          type: "fill-value",
          exampleRef: "hydro-flood",
          stepIndex: 3,
          prompt: "What is the 100-year flood of the worked record, in m³/s?",
        },
        {
          kind: "checkpoint",
          key: "flood-quantile",
          type: "pick-formula",
          exampleRef: "hydro-flood",
          stepIndex: 3,
          prompt: "Which formula gives the T-year flood?",
        },
      ],
    },
    {
      id: "infiltration-losses",
      title: "Losses — infiltration and the Φ-index",
      minutes: 8,
      summary:
        "Not all rain runs off. The Φ-index spreads a storm's losses evenly — a simple, honest first estimate of what the catchment keeps.",
      objectives: [
        "Close a storm's water balance: rainfall = runoff + losses",
        "Calculate the Φ-index and use it to find the rainfall excess of an hour",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Before any rain becomes runoff it must get past the losses: **interception** on leaves, **depression storage** in puddles, and above all **infiltration** into the soil. Infiltration is fastest at the start of a storm, when the soil is dry, and slows as the soil wets — Horton's curve describes the decay. The **Φ-index** is the blunt version: spread the total losses evenly over the storm, and any hour raining harder than Φ contributes runoff, any hour at or below it contributes none.",
        },
        {
          kind: "math",
          latex: "\\Phi = \\frac{L}{t}, \\qquad P_e = P - L",
          caption: "The Φ-index, and the water balance it comes from.",
        },
        {
          kind: "prose",
          text: "The worked storm drops 60 mm in 3 hours and produces 24 mm of runoff: 36 mm is lost, a Φ-index of 12 mm/hr. In an hour raining 20 mm, 8 mm becomes excess; in an hour raining 10 mm, none does. The Φ-index is crude — real infiltration decays through the storm, so early hours lose more than late ones — but it closes the water balance, and for a design storm it is the standard first estimate. The hydrograph lesson's 30 mm of losses is the same idea applied to the 80 mm storm.",
        },
        {
          kind: "worked",
          example: HYDRO_INFILTRATION_EXAMPLE,
          note: "Engine example — the Φ-index of the worked storm (module hyd.infiltration).",
        },
        {
          kind: "checkpoint",
          key: "phi-value",
          type: "fill-value",
          exampleRef: "hydro-infiltration",
          stepIndex: 3,
          prompt: "What is the Φ-index of the worked storm, in mm/hr?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "hydro-rational-formula",
      topic: "rainfall-runoff",
      core: true,
      mathChoices: true,
      prompt: "The rational method for peak discharge is:",
      choices: [
        "Q_p = \\frac{C\\,i\\,A}{3.6}",
        "Q_p = C\\,i\\,A \\times 3.6",
        "Q_p = \\frac{i\\,A}{C}",
        "Q_p = C + i + A",
      ],
      answer: 0,
      points: 20,
      explanation: "Q = C·i·A/3.6 — the 3.6 converts mm/hr over km² into m³/s.",
    },
    {
      id: "hydro-c-meaning",
      topic: "rainfall-runoff",
      prompt: "The runoff coefficient C is:",
      choices: [
        "The fraction of rainfall that becomes runoff — near 0.9 for roofs, 0.2–0.4 for grass",
        "The speed of the runoff in m/s",
        "The catchment area in km²",
        "The rainfall intensity in mm/hr",
      ],
      answer: 0,
      points: 20,
      explanation: "C is the runoff fraction. The worked catchment's 0.45 means 45% of the rain runs off.",
    },
    {
      id: "hydro-rational-limits",
      topic: "rainfall-runoff",
      prompt: "The rational method is reasonable for:",
      choices: [
        "Any catchment, however large",
        "Small catchments (under ~5 km²) with uniform rainfall",
        "Only river basins over 100 km²",
        "Only storms lasting several days",
      ],
      answer: 1,
      points: 20,
      explanation: "It assumes uniform rain at constant intensity over the whole catchment — only credible when the catchment is small.",
    },
    {
      id: "hydro-tc-meaning",
      topic: "time-of-concentration",
      core: true,
      prompt: "The time of concentration Tc is:",
      choices: [
        "The duration of the longest storm on record",
        "The time for water from the farthest point of the catchment to reach the outlet",
        "The time the rain takes to infiltrate",
        "The return period of the design storm",
      ],
      answer: 1,
      points: 20,
      explanation: "Tc is the catchment's travel time — the worked catchment's is 15.1 minutes.",
    },
    {
      id: "hydro-duration-tc",
      topic: "time-of-concentration",
      prompt: "The design storm duration is taken equal to Tc because:",
      choices: [
        "Shorter storms are always more intense",
        "At duration Tc the whole catchment contributes at the highest intensity that lasts that long — the worst case",
        "Longer storms always give higher peaks",
        "The IDF curves only exist at Tc",
      ],
      answer: 1,
      points: 20,
      explanation: "Shorter than Tc, only part of the catchment contributes; longer, the intensity is lower. Duration Tc is the peak.",
    },
    {
      id: "hydro-excess",
      topic: "hydrographs",
      prompt: "Rainfall excess is:",
      choices: [
        "Rainfall minus losses — the part that becomes runoff",
        "Rainfall plus losses",
        "The peak discharge of the hydrograph",
        "The baseflow of the river",
      ],
      answer: 0,
      points: 20,
      explanation: "Pe = P − L: the worked storm's 80 − 30 = 50 mm of excess over 2.5 km² is 125,000 m³.",
    },
    {
      id: "hydro-volume-check",
      topic: "hydrographs",
      prompt: "The area under a hydrograph must equal:",
      choices: [
        "The peak discharge",
        "The runoff volume of the storm",
        "The rainfall total",
        "The catchment area",
      ],
      answer: 1,
      points: 20,
      explanation: "The hydrograph's area IS the runoff volume — 125,000 m³ for the worked storm. If it does not match, the hydrograph is wrong.",
    },
    {
      id: "hydro-triangular-peak",
      topic: "hydrographs",
      prompt: "For a triangular hydrograph with runoff volume V and base time T_b, the peak is:",
      choices: ["Q_p = V / T_b", "Q_p = 2V / T_b", "Q_p = V \\times T_b", "Q_p = V / (2T_b)"],
      answer: 1,
      points: 20,
      explanation: "A triangle's area is half base times height, so the peak is twice the volume over the base — 11.57 m³/s here.",
    },
    {
      id: "hydro-return-period",
      topic: "flood-frequency",
      core: true,
      prompt: "A 100-year flood means:",
      choices: [
        "A flood that happens exactly once every 100 years",
        "A flood with a 1% chance of being equalled or exceeded in any single year",
        "The largest flood in 100 years of record",
        "A flood that cannot happen twice in a century",
      ],
      answer: 1,
      points: 20,
      explanation: "Return period is a probability, not a schedule — a 100-year flood can happen twice in a decade.",
    },
    {
      id: "hydro-gumbel-inputs",
      topic: "flood-frequency",
      prompt: "The Gumbel estimate of a design flood needs, from the record of annual maxima:",
      choices: [
        "Only the largest flood ever recorded",
        "The mean and the standard deviation of the annual maxima",
        "The catchment area and slope",
        "The rainfall intensity and duration",
      ],
      answer: 1,
      points: 20,
      explanation: "Mean 45 and standard deviation 12 m³/s give β = 9.36 and u = 39.60, and Q₁₀₀ = 82.6 m³/s.",
    },
    {
      id: "hydro-phi-meaning",
      topic: "infiltration-losses",
      core: true,
      prompt: "The Φ-index of a storm is:",
      choices: [
        "The peak rainfall intensity",
        "The steady loss rate that, spread over the storm, accounts for all the losses",
        "The total runoff depth",
        "The infiltration rate at the start of the storm",
      ],
      answer: 1,
      points: 20,
      explanation: "Φ = L/t = 36/3 = 12 mm/hr — any hour raining harder than 12 mm/hr contributes runoff.",
    },
    {
      id: "hydro-horton",
      topic: "infiltration-losses",
      prompt: "Real infiltration through a storm:",
      choices: [
        "Stays constant from start to finish",
        "Is fastest at the start, when the soil is dry, and slows as the soil wets",
        "Is slowest at the start and speeds up",
        "Stops entirely after the first hour",
      ],
      answer: 1,
      points: 20,
      explanation: "Horton's decay: dry soil drinks fast, wet soil slowly. The Φ-index ignores this and spreads the losses evenly — a simplification to state, not hide.",
    },
    {
      id: "order-hydro-rational",
      kind: "order-steps",
      topic: "rainfall-runoff",
      core: true,
      prompt:
        "Applying the rational method follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: HYDRO_RATIONAL_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Time of concentration first, then the intensity for that duration, then the rational formula, then the specific discharge as a check.",
    },
    {
      id: "order-hydro-flood",
      kind: "order-steps",
      topic: "flood-frequency",
      prompt:
        "Estimating a design flood by Gumbel follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: HYDRO_FLOOD_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Scale, then location, then the reduced variate for the return period, then the quantile itself.",
    },
    {
      id: "hydro-rational-num",
      topic: "rainfall-runoff",
      core: true,
      prompt:
        "The rational method: a catchment of A = 2 ha has runoff coefficient C = 0.6 under a storm of intensity i = 100 mm/h. What is the peak discharge?",
      choices: ["0.33 m³/s", "120 m³/s", "0.12 m³/s", "3.33 m³/s"],
      answer: 0,
      points: 20,
      explanation:
        "Q = C·i·A/360 = 0.6×100×2/360 = 0.33 m³/s — the 360 converts mm/h over hectares into m³/s.",
    },
    {
      id: "hydro-tri-num",
      topic: "hydrographs",
      prompt:
        "A triangular hydrograph has runoff volume V = 36,000 m³ and base time T_b = 12 hours. What is its peak discharge?",
      choices: ["1.67 m³/s", "0.83 m³/s", "3.33 m³/s", "12 m³/s"],
      answer: 0,
      points: 20,
      explanation:
        "V = ½·Q_p·T_b, so Q_p = 2V/T_b = 72,000/43,200 = 1.67 m³/s — the triangle's area is the volume.",
    },
  ],
};
