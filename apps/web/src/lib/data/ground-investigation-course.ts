import type { Course } from "./learn";
import {
  SPT_CORRELATION_EXAMPLE,
  CPT_SAND_EXAMPLE,
  CPT_CLAY_EXAMPLE,
} from "@/lib/compute/spt-cpt-correlation-example";
import {
  PERMEABILITY_CONSTANT_HEAD_EXAMPLE,
  PERMEABILITY_FALLING_HEAD_EXAMPLE,
  PERMEABILITY_HAZEN_EXAMPLE,
} from "@/lib/compute/permeability-example";
import {
  CBR_EXAMPLE,
  CBR_REPEAT_EXAMPLE,
} from "@/lib/compute/cbr-example";

/** Ground investigation: SPT, CPT, permeability & CBR (300 level,
 * Geotechnical track).
 *
 *  Reading the ground before designing on it: the SPT blow count
 *  corrected to (N1)60 and correlated to friction angle and relative
 *  density, the CPT cone sounding reduced to friction angle in sand,
 *  undrained strength in clay and a soil behaviour type, the
 *  laboratory permeability tests and the Hazen estimate, and the
 *  California Bearing Ratio with its repeat rule and the resilient
 *  modulus. Every worked example is the engine's own output (modules
 *  geotech.spt_cpt_correlation, geotech.permeability and geotech.cbr,
 *  BS defaults). Every correlation is labelled EMPIRICAL in the
 *  examples, with its named source and stated range — and the course
 *  teaches that a correlation estimates a property, it does not
 *  measure it.
 *  Track-exam values in exam-questions-geotechnical.ts come from
 *  this course's worked examples (see the wiring spec).
 */
export const GROUND_INVESTIGATION_COURSE: Course = {
  id: "ground-investigation",
  title: "Ground investigation: SPT, CPT, permeability & CBR",
  level: "Intermediate",
  domain: "Geotechnical",
  curriculumLevel: 300,
  prerequisites: ["soil-index-properties", "mohr-coulomb"],
  icon: "layers",
  summary:
    "Reading the ground before designing on it: SPT blow counts corrected to (N1)60, CPT soundings reduced to strength, permeability from head tests and the Hazen estimate, and the California Bearing Ratio for the subgrade.",
  outcomes: [
    "Correct a raw SPT blow count to N60 and (N1)60, naming each correction factor and its source",
    "Estimate friction angle and relative density from (N1)60 — and say when the correlation refuses to answer",
    "Reduce a CPT sounding to friction angle in sand, undrained strength in clay, and a soil behaviour type",
    "Calculate hydraulic conductivity from constant-head and falling-head tests, and state what the Hazen estimate is and is not",
    "Calculate the CBR at 2.5 mm and 5.0 mm, apply the repeat rule, and find the resilient modulus where it applies",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "why-investigate",
      title: "Why investigate — and what the SPT measures",
      minutes: 8,
      summary:
        "No foundation design starts without knowing the ground. The SPT is the oldest in-situ test: a hammer, a split-spoon sampler, and a count of blows — and a set of corrections that turn that count into something comparable.",
      objectives: [
        "State what a site investigation must answer before a foundation is designed",
        "Describe the SPT procedure and the raw blow count N",
        "Name the five corrections that turn N into (N1)60",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A foundation design is only as good as the ground model behind it. Before a footing is sized, someone has to answer three questions about the ground: **what soil is it**, **how strong is it**, and **how does water move through it**. The site investigation answers them with a mix of boreholes, in-situ tests and laboratory tests — and this course covers the four tests a civil engineer meets first: the SPT, the CPT, the permeability test and the CBR test.",
        },
        {
          kind: "prose",
          text: "The **Standard Penetration Test** is the oldest of them. A 63.5 kg hammer drops 760 mm onto a drill rod, driving a split-spoon sampler into the soil at the bottom of a borehole. The blows are counted over 300 mm of penetration, after a 150 mm seating drive — that count is the raw blow count **N**. It is a crude test: the same soil gives a different N with a different hammer, a longer rod, a wider borehole, or a sampler without its liners. So the raw count is never used as it stands. Five corrections turn it into a comparable number: energy, rod length, sampler, borehole diameter, and the overburden stress at the test depth.",
        },
        {
          kind: "math",
          latex: "(N_1)_{60} = N \\cdot C_E \\cdot C_R \\cdot C_S \\cdot C_B \\cdot C_n",
          caption: "The corrected blow count: every factor is stated in the worked calculation, with its source.",
        },
        {
          kind: "prose",
          text: "The worked example below is a clean case — every correction is 1.00, so the corrected count equals the raw count — which makes it the right place to learn the shape of the calculation before the corrections start biting. The next lesson works a case where every correction is active, and shows what the corrected count is then used for.",
        },
        {
          kind: "worked",
          example: SPT_CORRELATION_EXAMPLE,
          note: "Engine example — module geotech.spt_cpt_correlation, mode spt, BS EN ISO 22476-3. The corrections are Skempton (1986) and Liao & Whitman (1986); the correlations are Wolff (1989) — fit to Peck et al. (1974) — and Skempton (1986).",
        },
        {
          kind: "checkpoint",
          key: "gi-n60",
          type: "fill-value",
          exampleRef: "gi-spt",
          stepIndex: 3,
          prompt: "What is the energy-corrected blow count N60 of the worked SPT?",
        },
        {
          kind: "checkpoint",
          key: "gi-n1-60",
          type: "fill-value",
          exampleRef: "gi-spt",
          stepIndex: 4,
          prompt: "What is the overburden-normalised blow count (N1)60 of the worked SPT?",
        },
      ],
    },
    {
      id: "spt-correlations",
      title: "From (N1)60 to friction angle — and where the correlation stops",
      minutes: 10,
      summary:
        "The corrected blow count is an index, not a strength. Two empirical correlations turn it into a friction angle and a relative density — and both carry a stated range, outside which they refuse rather than extrapolate.",
      objectives: [
        "Apply the Wolff (1989) friction-angle correlation and state its range",
        "Apply the Skempton relative-density correlation and state what soil it is for",
        "Explain why an empirical correlation is an estimate, not a measurement",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A blow count is not a friction angle. The link between them is **empirical**: somebody tested many sands in the laboratory, measured their friction angles, and fitted a curve through the blow counts. Wolff (1989) fitted this one to the Peck, Hanson & Thornburn (1974) chart: **φ′ = 27.1 + 0.3·(N1)60 − 0.00054·(N1)60²**, stated for (N1)60 between 4 and 50. Skempton (1986) fitted the relative density the same way: **Dr = √((N1)60/60)**, for normally consolidated quartz sands, up to (N1)60 = 60.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "A correlation estimates — it does not measure",
          text: "A friction angle from a blow count is an estimate with the scatter of every sand that went into the fit. It is good enough to plan with and to check a laboratory result against; it is not a substitute for a shear test where the design depends on it. And outside the stated range the correlation says nothing at all — the engine refuses it and reports an anomaly, rather than extrapolating a curve past the soils it was fitted to.",
        },
        {
          kind: "prose",
          text: "The worked SPT below is the same clean case as the last lesson (N = 20, σ′_v = 100 kPa, every correction 1.00, so (N1)60 = 20.00). Its friction angle is 32.9° and its relative density 57.7% — a medium-dense sand. Compare it with the correction-heavy case in the engine's golden test: N = 25 at σ′_v = 200 kPa with a 55% hammer, a 5 m rod, no liners and a 150 mm borehole gives (N1)60 = 17.36, φ′ = 32.1° and Dr = 53.8%. The raw count was higher, but the ground is not stronger — the corrections did their job.",
        },
        {
          kind: "worked",
          example: SPT_CORRELATION_EXAMPLE,
          note: "Engine example — module geotech.spt_cpt_correlation, mode spt. Both correlations are labelled EMPIRICAL in the steps, with their named source and stated range.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "The cap, and the refusal",
          text: "C_n = √(100/σ′_v) is capped at 2.0 — at σ′_v = 10 kPa the raw 3.16 is cut to 2.00 and (N1)60 = 40.00. And at (N1)60 = 70 the φ′ and D_r correlations are withheld, not extrapolated.",
        },
        {
          kind: "checkpoint",
          key: "gi-phi",
          type: "fill-value",
          exampleRef: "gi-spt",
          stepIndex: 5,
          prompt: "What friction angle does the Wolff (1989) correlation give for the worked SPT, in degrees?",
        },
        {
          kind: "checkpoint",
          key: "gi-dr",
          type: "fill-value",
          exampleRef: "gi-spt",
          stepIndex: 6,
          prompt: "What relative density does the Skempton correlation give for the worked SPT, in percent?",
        },
        {
          kind: "checkpoint",
          key: "gi-phi-formula",
          type: "pick-formula",
          exampleRef: "gi-spt",
          stepIndex: 5,
          prompt: "Which formula gives the friction angle from (N1)60?",
        },
      ],
    },
    {
      id: "cpt-sounding",
      title: "The CPT: a continuous sounding, strength at every depth",
      minutes: 12,
      summary:
        "Where the SPT stops every 1.5 m to count blows, the CPT pushes a cone steadily and records resistance continuously. The cone resistance becomes a friction angle in sand, an undrained strength in clay, and — with the sleeve friction — a soil behaviour type.",
      objectives: [
        "Explain what qc, qt and fs each measure",
        "Reduce a sand sounding to a friction angle (Robertson & Campanella 1983)",
        "Reduce a clay sounding to undrained strength, and read the behaviour-type index",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The **Cone Penetration Test** pushes a 60° cone into the ground at a steady 20 mm/s and records the resistance continuously — no borehole, no hammer, no counting. The cone resistance **qc** is the push force over the cone area; the sleeve friction **fs** is the drag on a sleeve behind the cone; and where pore pressure **u2** is measured behind the cone, the corrected total resistance is **qt = qc + u2·(1 − a)**, with a the cone area ratio. A sounding is a profile, not a point: strength at every depth, not one number per borehole.",
        },
        {
          kind: "prose",
          text: "In sand the cone resistance becomes a friction angle by Robertson & Campanella (1983): **φ′ = arctan[0.1 + 0.38·log10(qt/σ′_v)]**, stated for qt/σ′_v between 10 and 1000 in uncemented, predominantly quartz sands. In clay it becomes an undrained strength: **su = (qt − σv)/Nk**, with the cone factor Nk — usually 15, in the range 10–20 — calibrated against laboratory tests. And with the sleeve friction, Robertson (1990) turns the pair into a soil behaviour type index **Ic**, which names the soil: above 3.60 organic clay, 2.95–3.60 clay, 2.60–2.95 silt mixture, 2.05–2.60 sand mixture, 1.31–2.05 sand, below 1.31 gravelly sand.",
        },
        {
          kind: "prose",
          text: "The sand sounding below reads qc = 8000 kPa at σ′_v = 100 kPa — a ratio of 80, well inside the correlation's range — giving φ′ = 39.5° and Ic = 2.00, in the sand zone. The clay sounding reads qc = 1200 kPa at σv = 150 kPa with Nk = 15, giving su = 70.0 kPa. Same instrument, two soils, two different reductions — which is why the soil type is an input, not something the module guesses.",
        },
        {
          kind: "worked",
          example: CPT_SAND_EXAMPLE,
          note: "Engine example — module geotech.spt_cpt_correlation, mode cpt, sand, BS EN ISO 22476-1. The friction angle is EMPIRICAL (Robertson & Campanella 1983).",
        },
        {
          kind: "checkpoint",
          key: "gi-cpt-phi",
          type: "fill-value",
          exampleRef: "gi-cpt-sand",
          stepIndex: 1,
          prompt: "What friction angle does the Robertson & Campanella correlation give for the worked sand sounding, in degrees?",
        },
        {
          kind: "checkpoint",
          key: "gi-cpt-ic",
          type: "fill-value",
          exampleRef: "gi-cpt-sand",
          stepIndex: 2,
          prompt: "What is the soil behaviour type index Ic of the worked sand sounding?",
        },
        {
          kind: "worked",
          example: CPT_CLAY_EXAMPLE,
          note: "Engine example — module geotech.spt_cpt_correlation, mode cpt, clay, BS EN ISO 22476-1. The undrained strength is EMPIRICAL and depends on Nk.",
        },
        {
          kind: "checkpoint",
          key: "gi-cpt-su",
          type: "fill-value",
          exampleRef: "gi-cpt-clay",
          stepIndex: 1,
          prompt: "What undrained shear strength su does the worked clay sounding give, in kPa?",
        },
      ],
    },
    {
      id: "permeability",
      title: "Permeability: how fast water moves, and the Hazen shortcut",
      minutes: 10,
      summary:
        "Hydraulic conductivity from the laboratory: the constant-head test for permeable soils, the falling-head test for the rest, and the Hazen estimate from the grading curve — labelled as the estimate it is.",
      objectives: [
        "Calculate k from a constant-head test by Darcy's law",
        "Calculate k from a falling-head test",
        "State the Hazen estimate's limits and refuse it outside them",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Water moves through soil by Darcy's law: the flow is proportional to the hydraulic gradient, and the constant of proportionality is the hydraulic conductivity **k**. The laboratory measures it two ways. In the **constant-head test** — for sands and gravels — water flows under a steady head difference h, the volume V collected in time t is measured, and **k = V·L/(A·h·t)** for a specimen of length L and area A. In the **falling-head test** — for silts and clays, where a constant-head test would take forever — the head in a standpipe of area a falls from h1 to h2 in time t, and **k = (a·L/(A·t))·ln(h1/h2)**.",
        },
        {
          kind: "prose",
          text: "There is also a shortcut that needs no test at all. **Hazen's estimate, k ≈ C·D10²** (k in cm/s, D10 in cm, C usually 100), reads the permeability off the grading curve's effective size. It is an estimate for clean, fairly uniform sands with D10 between 0.1 and 3.0 mm — and only that. A gap-graded soil, a silty sand or a D10 outside the range, and the estimate says nothing: the engine refuses it rather than extrapolating. The worked examples below show all three: a constant-head test giving k = 8.333e-04 m/s, a falling-head test giving k = 2.310e-05 m/s, and a Hazen estimate of k = 4.0e-04 m/s from D10 = 0.2 mm — all three in the clean-sand band.",
        },
        {
          kind: "worked",
          example: PERMEABILITY_CONSTANT_HEAD_EXAMPLE,
          note: "Engine example — module geotech.permeability, mode constant_head, BS 1377-5.",
        },
        {
          kind: "checkpoint",
          key: "gi-perm-ch",
          type: "fill-value",
          exampleRef: "gi-perm-ch",
          stepIndex: 0,
          prompt: "What hydraulic conductivity does the worked constant-head test give, in m/s? (Give it in scientific notation, e.g. 8.333e-04.)",
        },
        {
          kind: "worked",
          example: PERMEABILITY_FALLING_HEAD_EXAMPLE,
          note: "Engine example — module geotech.permeability, mode falling_head, BS 1377-5.",
        },
        {
          kind: "checkpoint",
          key: "gi-perm-fh",
          type: "fill-value",
          exampleRef: "gi-perm-fh",
          stepIndex: 0,
          prompt: "What hydraulic conductivity does the worked falling-head test give, in m/s? (Give it in scientific notation, e.g. 2.31e-05.)",
        },
        {
          kind: "worked",
          example: PERMEABILITY_HAZEN_EXAMPLE,
          note: "Engine example — module geotech.permeability, mode hazen. An ESTIMATE from the grading curve, not a measured permeability.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Hazen refuses, it does not extrapolate",
          text: "Hazen's k ≈ 100·D10² is stated for D10 = 0.1–3.0 mm only (D10 = 0.2 mm gives k = 4.000e-4 m/s). At D10 = 5 mm the estimate is withheld entirely.",
        },
        {
          kind: "checkpoint",
          key: "gi-perm-hazen",
          type: "fill-value",
          exampleRef: "gi-perm-hazen",
          stepIndex: 0,
          prompt: "What hydraulic conductivity does the Hazen estimate give for D10 = 0.2 mm, in m/s?",
        },
      ],
    },
    {
      id: "cbr-subgrade",
      title: "CBR: the subgrade's number, and the repeat rule",
      minutes: 10,
      summary:
        "The California Bearing Ratio sizes pavements from the subgrade up. Two plunger loads, two standard loads, one governing value — and a rule about which value governs that the test itself enforces.",
      objectives: [
        "Calculate the CBR at 2.5 mm and 5.0 mm penetration",
        "Apply the repeat rule to choose the governing CBR",
        "Find the resilient modulus where the correlation applies, and say why it stops at CBR 10",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A pavement is only as good as the ground under it, and the **California Bearing Ratio** is the number that says how good that ground is. A 50 mm plunger is driven into a compacted specimen and the loads at 2.5 mm and 5.0 mm penetration are read. Each is expressed as a percentage of the load a standard crushed rock takes at the same penetration — under BS 1377-4, 13.2 kN at 2.5 mm and 20.0 kN at 5.0 mm (ASTM D1883: 13.34 kN and 20.02 kN) — so **CBR_2.5 = P_2.5/13.2 × 100** and **CBR_5.0 = P_5.0/20.0 × 100**.",
        },
        {
          kind: "prose",
          text: "Which value governs is a rule, not a choice. The 2.5 mm value governs — **unless** the 5.0 mm value is higher, in which case the test must be repeated; only if the repeat confirms the higher value does the 5.0 mm CBR govern. The worked examples show both sides: the first specimen reads 1.0 kN at 2.5 mm and 1.4 kN at 5.0 mm, giving 7.44% and 6.94% — the 2.5 mm value governs, a fair subgrade. The second reads 3.0 kN and 5.0 kN, giving 22.32% and 24.80% — the 5.0 mm value is higher and the repeat confirmed it, so 24.80% governs, an excellent subgrade. Without that confirmed repeat, the higher value is never adopted: the run reports an anomaly and keeps the 2.5 mm value.",
        },
        {
          kind: "prose",
          text: "The design number that follows is the **resilient modulus, Mr = 10 × CBR** (MPa), the Heukelom & Klomp correlation — the same one the flexible-pavement module uses for its subgrade stiffness. It is empirical and stated for CBR ≤ 10, so the first specimen gets Mr = 74.4 MPa and the second gets none: above CBR 10 the correlation is withheld, not extrapolated.",
        },
        {
          kind: "worked",
          example: CBR_EXAMPLE,
          note: "Engine example — module geotech.cbr, BS 1377-4. The 2.5 mm value governs; the resilient modulus is EMPIRICAL (Heukelom & Klomp, CBR ≤ 10).",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Which band, and when M_r stops",
          text: "The governing CBR always names its band (7.44% is fair subgrade, 5–8%). Above CBR 10 the Heukelom & Klomp M_r = 10·CBR correlation is withheld — a CBR of 14.88% reports no resilient modulus.",
        },
        {
          kind: "checkpoint",
          key: "gi-cbr-25",
          type: "fill-value",
          exampleRef: "gi-cbr",
          stepIndex: 0,
          prompt: "What is the CBR at 2.5 mm penetration for the worked specimen, in percent?",
        },
        {
          kind: "checkpoint",
          key: "gi-cbr-gov",
          type: "fill-value",
          exampleRef: "gi-cbr",
          stepIndex: 2,
          prompt: "What is the governing CBR of the worked specimen, in percent?",
        },
        {
          kind: "checkpoint",
          key: "gi-cbr-mr",
          type: "fill-value",
          exampleRef: "gi-cbr",
          stepIndex: 3,
          prompt: "What resilient modulus does the Heukelom & Klomp correlation give for the worked specimen, in MPa?",
        },
        {
          kind: "worked",
          example: CBR_REPEAT_EXAMPLE,
          note: "Engine example — module geotech.cbr, BS 1377-4. The 5.0 mm value governs because the repeat confirmed it; the resilient modulus is withheld above CBR 10.",
        },
        {
          kind: "checkpoint",
          key: "gi-cbr-repeat-gov",
          type: "fill-value",
          exampleRef: "gi-cbr-repeat",
          stepIndex: 2,
          prompt: "What is the governing CBR of the repeat-confirmed specimen, in percent?",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "gi-q-spt-corrections",
      prompt:
        "A raw SPT blow count N is never used as it stands. Which five corrections turn it into (N1)60?",
      choices: [
        "Energy, rod length, sampler, borehole diameter and overburden",
        "Energy, rod length, sampler, water table and soil type",
        "Hammer weight, drop height, rod length, borehole diameter and overburden",
        "Energy, rod length, sampler, borehole diameter and plasticity index",
      ],
      answer: 0,
      points: 20,
      topic: "why-investigate",
      core: true,
      explanation:
        "Five corrections: energy CE = ER/60, rod length CR, sampler CS, borehole diameter CB (all Skempton 1986) and overburden Cn (Liao & Whitman 1986). Hammer weight and drop height are inside the energy ratio; soil type and plasticity are not corrections.",
    },
    {
      id: "gi-q-cn-cap",
      prompt:
        "The overburden correction is Cn = √(pa/σ′_v) with pa = 100 kPa. At very shallow depth σ′_v is small, so Cn grows — what stops it growing without limit?",
      choices: [
        "Cn is capped at 2.0",
        "Cn is capped at 1.0 — it can never exceed the value at 100 kPa",
        "σ′_v is floored at 100 kPa, so Cn is always 1.0 or less",
        "Nothing — Cn grows as σ′_v falls, without limit",
      ],
      answer: 0,
      points: 20,
      topic: "why-investigate",
      core: true,
      explanation:
        "Cn is capped at 2.0 (Liao & Whitman 1986). Without the cap, a test a few centimetres down would inflate the blow count without bound.",
    },
    {
      id: "gi-q-phi-range",
      prompt:
        "The Wolff (1989) friction-angle fit to Peck, Hanson & Thornburn (1974) — φ′ = 27.1 + 0.3·(N1)60 − 0.00054·(N1)60² — is stated for (N1)60 between 4 and 50. A sounding gives (N1)60 = 60. What does the engine do?",
      choices: [
        "It refuses the friction angle, keeps the corrected blow count, and reports an anomaly",
        "It extrapolates the curve to (N1)60 = 60 and reports the angle",
        "It caps (N1)60 at 50 and reports the angle for 50",
        "It reports the angle but flags it as an estimate",
      ],
      answer: 0,
      points: 20,
      topic: "spt-correlations",
      core: true,
      explanation:
        "Outside the stated range the correlation is not extrapolated: the measured corrections are still returned, the angle is withheld, and the run reports an anomaly with the reason stated.",
    },
    {
      id: "gi-q-cpt-soil",
      prompt:
        "A CPT sounding gives qc = 8000 kPa in sand and qc = 1200 kPa in clay. Why does the module need the soil type as an input instead of deciding it from qc alone?",
      choices: [
        "Because the reduction is different: sand gives a friction angle (Robertson & Campanella), clay gives an undrained strength (qt − σv)/Nk",
        "Because qc is measured in different units in sand and in clay",
        "Because the cone has to be changed between sand and clay",
        "Because the soil type sets the overburden correction Cn",
      ],
      answer: 0,
      points: 20,
      topic: "cpt-sounding",
      core: true,
      explanation:
        "Sand and clay are reduced by different correlations — a friction angle for sand, su = (qt − σv)/Nk for clay — so the soil type is an input the user states, never something the module guesses from qc.",
    },
    {
      id: "gi-q-ic-zone",
      prompt:
        "A CPT sounding gives a soil behaviour type index Ic = 2.00. Which Robertson (1990) zone is that?",
      choices: [
        "Sand — clean sand to silty sand",
        "Sand mixture — silty sand to sandy silt",
        "Silt mixture — clayey silt to silty clay",
        "Clay — clay to silty clay",
      ],
      answer: 0,
      points: 20,
      topic: "cpt-sounding",
      explanation:
        "Ic = 2.00 sits in the 1.31–2.05 band: sand — clean sand to silty sand. The sand-mixture band starts at 2.05.",
    },
    {
      id: "gi-q-perm-modes",
      prompt:
        "Which permeability test suits a clay, and why?",
      choices: [
        "Falling-head: a constant-head test on a clay would take too long to collect a measurable volume",
        "Constant-head: the falling-head test cannot measure low permeabilities",
        "The Hazen estimate: clays have a well-defined D10",
        "Neither: permeability cannot be measured on a clay",
      ],
      answer: 0,
      points: 20,
      topic: "permeability",
      explanation:
        "The falling-head test suits the less permeable soils: the head falls measurably in a standpipe where a constant-head test would collect almost nothing in the timed interval. The Hazen estimate is for clean sands only.",
    },
    {
      id: "gi-q-hazen",
      prompt:
        "The Hazen estimate k ≈ C·D10² is used on a soil with D10 = 5.0 mm. What happens?",
      choices: [
        "The estimate is refused (anomaly): D10 = 5.0 mm is outside the stated 0.1–3.0 mm range for clean sands",
        "The estimate is computed with D10 = 5.0 mm and reported as usual",
        "D10 is capped at 3.0 mm and the estimate is computed from that",
        "The module switches to a constant-head calculation instead",
      ],
      answer: 0,
      points: 20,
      topic: "permeability",
      core: true,
      explanation:
        "The Hazen estimate is stated for clean sands with D10 = 0.1–3.0 mm. Outside that range it is refused, not extrapolated — the run reports an anomaly with the reason stated.",
    },
    {
      id: "gi-q-cbr-rule",
      prompt:
        "A CBR test gives 22.32% at 2.5 mm and 24.80% at 5.0 mm, and the test was NOT repeated. Which value governs, and what does the engine report?",
      choices: [
        "The 2.5 mm value (22.32%) governs, and the run reports an anomaly telling the user to repeat the test",
        "The 5.0 mm value (24.80%) governs, because it is higher",
        "The average (23.56%) governs",
        "Neither governs — the run reports an anomaly with no CBR at all",
      ],
      answer: 0,
      points: 20,
      topic: "cbr-subgrade",
      core: true,
      explanation:
        "The 5.0 mm value governs only when the repeat confirms it. Without a confirmed repeat the 2.5 mm value governs, the run reports an anomaly, and the repeat is stated as the required next step.",
    },
    {
      id: "gi-q-mr-range",
      prompt:
        "The resilient modulus Mr = 10 × CBR is reported for a specimen with governing CBR 7.44%, but not for one with governing CBR 24.80%. Why?",
      choices: [
        "The Heukelom & Klomp correlation is stated for CBR ≤ 10 — above that it is withheld, not extrapolated",
        "Mr is only defined for fair subgrades, not excellent ones",
        "The 24.80% specimen was not soaked, so Mr cannot be computed",
        "Mr needs the 5.0 mm value to govern, and it does not here",
      ],
      answer: 0,
      points: 20,
      topic: "cbr-subgrade",
      explanation:
        "Mr = 10 × CBR (Heukelom & Klomp) is an empirical correlation stated for CBR ≤ 10. Above that the correlation is withheld, not extrapolated — the CBR itself is still reported.",
    },
    {
      id: "order-gi-spt",
      kind: "order-steps",
      topic: "spt-correlations",
      prompt:
        "Correcting an SPT blow count follows a fixed sequence. Put these steps in the order the engine does them — first step at the top.",
      steps: SPT_CORRELATION_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Energy correction first, then the rod-length, sampler and borehole corrections, then the overburden correction, then N60 and (N1)60, and the two empirical correlations last — friction angle, then relative density.",
    },
    {
      id: "order-gi-cbr",
      kind: "order-steps",
      topic: "cbr-subgrade",
      prompt:
        "A CBR calculation follows a fixed sequence. Put these steps in the order the engine does them — first step at the top.",
      steps: CBR_EXAMPLE.steps.map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "CBR at 2.5 mm first, then CBR at 5.0 mm, then the governing value by the repeat rule, and the resilient modulus last — only where the correlation applies.",
    },
    {
      id: "gi-cn-num",
      topic: "why-investigate",
      core: true,
      prompt:
        "The overburden correction is C_n = √(p_a/σ′_v) with p_a = 100 kPa. At a shallow depth where σ′_v = 25 kPa, what is C_n?",
      choices: ["2.0 (capped)", "4.0", "1.0", "0.5"],
      answer: 0,
      points: 20,
      explanation:
        "C_n = √(100/25) = √4 = 2.0 — exactly at the cap. Below 25 kPa the formula would give more, but the cap stops it at 2.0.",
    },
    {
      id: "gi-n160-num",
      topic: "spt-correlations",
      core: true,
      prompt:
        "A raw SPT count is N = 20. The energy correction is C_E = 0.6, the overburden correction C_N = 1.5, and the rod, sampler and borehole corrections are all 1.0. What is (N1)60?",
      choices: ["18", "30", "12", "20"],
      answer: 0,
      points: 20,
      explanation:
        "(N1)60 = N·C_E·C_R·C_S·C_B·C_N = 20×0.6×1.5 = 18 — every correction multiplies in, and the raw count is never used as it stands.",
    },
    {
      id: "gi-phi-num",
      topic: "spt-correlations",
      prompt:
        "The Wolff (1989) correlation — the fit to Peck, Hanson & Thornburn (1974) — is φ′ = 27.1 + 0.3·(N1)60 − 0.00054·(N1)60². For (N1)60 = 20, what is φ′?",
      choices: ["32.9°", "33.1°", "30.1°", "38.2°"],
      answer: 0,
      points: 20,
      explanation:
        "φ′ = 27.1 + 6 − 0.216 = 32.9° — the small quadratic term bends the line down at high blow counts.",
    },
    {
      id: "gi-cbr-num",
      topic: "cbr-subgrade",
      core: true,
      prompt:
        "A CBR test records a plunger load of 2.8 kN at 2.5 mm penetration. The standard load at 2.5 mm is 13.2 kN. What is the CBR?",
      choices: ["21.2%", "13.2%", "2.8%", "4.7%"],
      answer: 0,
      points: 20,
      explanation:
        "CBR = 2.8/13.2 × 100 = 21.2% — the measured load as a percentage of the standard load for a crushed-stone reference.",
    },
    {
      id: "gi-mr-num",
      topic: "cbr-subgrade",
      prompt:
        "A specimen's governing CBR is 7.44%. What resilient modulus does the Heukelom & Klomp correlation report?",
      choices: ["74.4 MPa", "744 MPa", "7.44 MPa", "0.744 MPa"],
      answer: 0,
      points: 20,
      explanation:
        "M_r = 10 × CBR = 74.4 MPa — reported only because 7.44% is inside the correlation's stated CBR ≤ 10 range.",
    },
    {
      id: "gi-ic-num",
      topic: "cpt-sounding",
      prompt:
        "A CPT sounding gives a soil behaviour type index I_c = 3.40. Which Robertson (1990) zone is that?",
      choices: [
        "Clay — clay to silty clay",
        "Sand — clean sand to silty sand",
        "Silt mixture — clayey silt to silty clay",
        "Sand mixture — silty sand to sandy silt",
      ],
      answer: 0,
      points: 20,
      explanation:
        "I_c 2.95–3.60 is the clay zone — the cone meets a fine, cohesive soil, so the sounding is read as undrained strength, not friction angle.",
    },
  ],
};
