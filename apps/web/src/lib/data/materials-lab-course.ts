import type { Course } from "./learn";
import { AGGREGATE_GRADING_EXAMPLE } from "@/lib/compute/aggregate-grading-example";
import { STEEL_TENSILE_EXAMPLE } from "@/lib/compute/steel-tensile-example";
import { SLUMP_EXAMPLE } from "@/lib/compute/slump-example";

/** Materials lab: aggregate grading, steel tensile, slump (200 level,
 *  Materials domain).
 *
 *  The three lab tests that prove the materials going into the concrete are
 *  what the specification asked for: the aggregate is sieved and judged
 *  against its envelope and by its fineness modulus (module
 *  mat.aggregate_grading, ASTM C136); the steel coupon is pulled to
 *  fracture and reduced to yield, ultimate, elongation and modulus (module
 *  mat.steel_tensile, BS EN ISO 6892-1); the fresh concrete's slump is
 *  reported and classified (module mat.slump, BS EN 12350-2 test,
 *  BS EN 206 classes). Every worked number is the engine's own output.
 *
 *  Checkpoints are in this file: the checkpoint exampleRef union
 *  (lib/data/learn.ts) carries "mat-grading", "mat-tensile" and "mat-slump",
 *  resolved in lib/learn/checkpoints.ts. The quiz below is in-course and
 *  needs no registration. Exam banks (3 theory + 6 calc) live in
 *  lib/data/exam-questions-structures.ts under the "materials-lab" key.
 */
export const MATERIALS_LAB_COURSE: Course = {
  id: "materials-lab",
  title: "Materials lab: aggregates, steel & slump",
  level: "Beginner",
  domain: "Materials",
  curriculumLevel: 200,
  prerequisites: ["concrete-strength-quality"],
  icon: "beaker",
  summary:
    "Prove the materials before they go into the work: sieve the aggregate and judge it against its envelope, pull a steel coupon to fracture, and classify the fresh concrete's slump.",
  outcomes: [
    "Run a sieve analysis: percent passing per sieve, fineness modulus, and the envelope check",
    "Reduce a steel tensile test: yield strength, ultimate strength, elongation and modulus",
    "Report a slump to the nearest 10 mm and classify it S1–S5 under BS EN 206",
    "Say what a failed check means — and what to do instead of averaging it away",
  ],
  passPct: 70,
  status: "available",
  lessons: [
    {
      id: "aggregate-grading",
      title: "Aggregate grading — sieves, envelope, fineness modulus",
      minutes: 10,
      summary:
        "A sieve stack turns a pile of aggregate into a grading curve. The percent passing at each sieve is checked against the specified envelope, and one number — the fineness modulus — summarises how coarse the sample is.",
      objectives: [
        "Work out the percent passing each sieve from the retained masses",
        "Form the fineness modulus from the cumulative retained percentages",
        "Judge a grading against a specified envelope, sieve by sieve",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Concrete is mostly aggregate — roughly three-quarters of its volume — so the aggregate's grading decides how the mix packs, how much paste it needs, and how it finishes. The test is simple: dry the sample, shake it through a nested stack of sieves of decreasing aperture, and weigh what each sieve catches. The **percent passing** each sieve is the cumulative story: P = 100·(M − retained so far)/M. A grading curve plots those percentages against the aperture on a log scale, and the curve is what the specification judges.",
        },
        {
          kind: "math",
          latex: "P_j = 100\\,\\dfrac{M - \\sum_{i \\le j} m_i}{M}, \\qquad FM = \\dfrac{1}{100}\\sum C_i",
          caption: "Percent passing at each sieve, and the fineness modulus from the cumulative percentages retained.",
        },
        {
          kind: "prose",
          text: "The worked sample is 1,000 g of fine aggregate: 10 g on the 4.75 mm sieve, 60 g on 2.36 mm, 150 g on 1.18 mm, 280 g on 0.600 mm, 280 g on 0.300 mm, 150 g on 0.150 mm, and 70 g in the pan. The cumulative retained masses are 10, 70, 220, 500, 780 and 930 g, so the percent passing is 99, 93, 78, 50, 22 and 7%. The **fineness modulus** adds the cumulative percentages retained on the standard doubling series — 150 µm, 300 µm, 600 µm, 1.18, 2.36, 4.75 mm here — and divides by 100: (1 + 7 + 22 + 50 + 78 + 93)/100 = 2.51. For a fine aggregate ASTM C33 asks for 2.3–3.1, so 2.51 passes. Only sieves of the standard series enter the sum; the pan never does.",
        },
        {
          kind: "prose",
          text: "The FM is a summary, not the acceptance test — two different gradings can share an FM. The acceptance test is the **envelope**: the specification states a minimum and maximum percent passing at each sieve, and every sieve must sit inside its band. The worked sample's envelope is 95–100% at 4.75 mm, 80–100% at 2.36 mm, 50–85% at 1.18 mm, 25–60% at 0.600 mm, 10–30% at 0.300 mm and 2–10% at 0.150 mm — all six pass, with the tightest margin 1.0 percentage point at 4.75 mm (99% passing against a 100% ceiling). The envelope comes from the job specification, quoted by the user: this module carries no standard's grading table inside it, because a table that cannot be verified here must not be presented as the standard.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "This is not the soil sieve analysis",
          text: "The geotechnical sieve analysis (geotech.particle_size) reads D10/D30/D60 off the same kind of curve and classifies the soil with Cu/Cc and a USCS symbol. None of that applies here: an aggregate is judged against its specified envelope and by its fineness modulus. Same sieves, different question — do not quote a Cu for a concrete sand.",
        },
        {
          kind: "worked",
          example: AGGREGATE_GRADING_EXAMPLE,
          note: "Engine example — module mat.aggregate_grading, ASTM C136.",
        },
        {
          kind: "checkpoint",
          key: "agg-fm",
          type: "fill-value",
          exampleRef: "mat-grading",
          stepIndex: 2,
          prompt: "What is the fineness modulus of the worked sample?",
        },
        {
          kind: "checkpoint",
          key: "agg-passing-formula",
          type: "pick-formula",
          exampleRef: "mat-grading",
          stepIndex: 1,
          prompt: "Which formula gives the percent passing each sieve?",
        },
        {
          kind: "checkpoint",
          key: "agg-envelope",
          type: "fill-value",
          exampleRef: "mat-grading",
          stepIndex: 4,
          prompt: "What is the worst envelope margin for the worked grading, in percentage points?",
        },
      ],
    },
    {
      id: "steel-tensile",
      title: "Steel tensile test — yield, ultimate, elongation",
      minutes: 10,
      summary:
        "Pull a coupon until it breaks, and read the three numbers the specification asks for: the yield strength, the ultimate strength, and how far it stretched before it broke.",
      objectives: [
        "Reduce a yield load and a maximum load to strengths over the coupon area",
        "Work out the percentage elongation from the gauge lengths",
        "Read the modulus off the elastic part of the test, and say what the fu/fy ratio means",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **tensile test** pulls a coupon — a round bar or a flat — in a testing machine until it breaks, to BS EN ISO 6892-1. The machine records the load and the extension; the operator reads three things off the test: the **yield load** P_y, where the steel stops behaving elastically; the **maximum load** P_max, the most the bar ever carried; and the **final gauge length** L_u, measured on the two broken pieces fitted back together. Each is divided by the coupon's own geometry to give the properties the specification asks for.",
        },
        {
          kind: "math",
          latex: "f_y = \\dfrac{P_y}{A}, \\qquad f_u = \\dfrac{P_{max}}{A}, \\qquad A\\% = \\dfrac{L_u - L_0}{L_0}\\cdot 100",
          caption: "Yield strength, ultimate strength, and percentage elongation after fracture.",
        },
        {
          kind: "prose",
          text: "The worked coupon is a 12 mm round bar with a 60 mm gauge length: A = π·12²/4 = 113.10 mm². The yield load is 55 kN, so f_y = 55,000/113.10 = 486.31 MPa; the maximum load is 68 kN, so f_u = 68,000/113.10 = 601.25 MPa. The pieces measure 69 mm after fracture, so the elongation is (69 − 60)/60·100 = 15.00% — and that number only means something with its gauge length quoted beside it, because a shorter gauge stretches proportionally more. The ratio f_u/f_y = 1.236 is the strain-hardening reserve: the bar carries a quarter more after yielding before it breaks. A ratio near 1.0 would mean it breaks almost as soon as it yields.",
        },
        {
          kind: "prose",
          text: "The **modulus** comes from the straight, elastic part of the test: three load–extension readings — (10 kN, 0.0265 mm), (20 kN, 0.0531 mm), (30 kN, 0.0796 mm) — give stresses 88.4, 176.8 and 265.3 MPa against strains 0.000442, 0.000885 and 0.001327, and the least-squares slope through the origin is E = 199,925 MPa, about 200 GPa, as steel should be. The specified minima in the example — 460 MPa yield, 550 MPa ultimate, 12% elongation — come from the product standard for the grade under test, supplied by the user: the module carries no grade table, so it never invents a pass mark. And the yield load itself is the operator's reading (upper yield R_eH, or the 0.2% proof load R_p0.2 where the steel shows no distinct yield point) — the module does not pick a yield point off a curve it has not seen.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Contradictory data is refused, not averaged",
          text: "If the maximum load comes in below the yield load, or the final gauge length is shorter than the original, the numbers contradict themselves and the module reports an anomaly with no results at all. A broken coupon cannot shrink, and a bar cannot break below its yield. Re-check the readings — do not average the problem away.",
        },
        {
          kind: "worked",
          example: STEEL_TENSILE_EXAMPLE,
          note: "Engine example — module mat.steel_tensile, BS EN ISO 6892-1.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "A ratio of 1.0 means no reserve",
          text: "f_u/f_y = 1.236 on the 12 mm bar golden (f_y 486.31, f_u 601.25 MPa, E ≈ 199,925 MPa, elongation 15.00%); a ratio of 1.000 means the bar breaks as soon as it yields.",
        },
        {
          kind: "checkpoint",
          key: "steel-fy",
          type: "fill-value",
          exampleRef: "mat-tensile",
          stepIndex: 1,
          prompt: "What is the yield strength of the worked coupon, in MPa?",
        },
        {
          kind: "checkpoint",
          key: "steel-elongation",
          type: "fill-value",
          exampleRef: "mat-tensile",
          stepIndex: 4,
          prompt: "What is the percentage elongation of the worked coupon?",
        },
        {
          kind: "checkpoint",
          key: "steel-modulus-formula",
          type: "pick-formula",
          exampleRef: "mat-tensile",
          stepIndex: 5,
          prompt: "Which formula gives the modulus of elasticity from the elastic readings?",
        },
        {
          kind: "prose",
          text: "Do not confuse this with the design calculation in struct.steel_tension, which sizes a flat bar with bolt holes to EC3, BS 5950 or AISC. That module designs a member; this one reduces a lab test. One proves the steel you bought, the other proves the steel you drew.",
        },
      ],
    },
    {
      id: "slump-workability",
      title: "Slump — one measurement, one class",
      minutes: 8,
      summary:
        "The slump test gives a single number: how far a cone of fresh concrete drops when the mould is lifted. The standard reports it to the nearest 10 mm and maps it to a consistence class, S1 to S5.",
      objectives: [
        "Report a slump to the nearest 10 mm, the way BS EN 12350-2 reports it",
        "Map a reported slump to its BS EN 206 consistence class",
        "Recognise a shear or collapse slump — and why it gets no class at all",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The **slump test** (BS EN 12350-2) is the oldest workability test on site: fill a 300 mm cone with fresh concrete, lift the mould straight up, and measure how far the concrete subsides. That drop, in millimetres, is the whole measurement — a slump test produces a single number, not a computation. The honest computation in it is two steps: report the result to the **nearest 10 mm**, and map it to the **consistence class** BS EN 206 defines. The classes are S1 10–40 mm, S2 50–90 mm, S3 100–150 mm, S4 160–210 mm and S5 220 mm and above — stiff at the bottom, flowing at the top.",
        },
        {
          kind: "math",
          latex: "s_{rep} = 10\\cdot\\mathrm{round}\\!\\left(\\dfrac{s}{10}\\right), \\qquad S1\\ 10\\text{–}40,\\quad S2\\ 50\\text{–}90,\\quad S3\\ 100\\text{–}150,\\quad S4\\ 160\\text{–}210,\\quad S5\\ \\ge 220\\ \\mathrm{mm}",
          caption: "Reported slump, and the BS EN 206 slump classes.",
        },
        {
          kind: "prose",
          text: "The worked measurement is a 75 mm true slump: reported as 80 mm (nearest 10 mm), it falls in S2 (50–90 mm) — medium workability, holds its shape in a trench, needs poker vibration. The mix was ordered to S2, so the specified class is met. Note the rounding matters at the edges: a 45 mm slump reports as 50 mm and is S2, while a 5 mm slump reports as 10 mm and is S1. A slump below 10 mm — reported 0 mm — falls below the S1 range entirely, and BS EN 206 assigns it no class: the mix is stiffer than the table covers, and the module says so rather than forcing it into S1.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Shear or collapse means repeat the test",
          text: "Sometimes the cone does not subside evenly: part of it shears away (shear slump) or the whole cone collapses. That is not a true slump — the measurement does not represent the mix — so no class is assigned at all and the test is repeated on a fresh sample. A collapse is information about the mix (it is far too wet, or the cone was lifted wrongly), not a number to file.",
        },
        {
          kind: "worked",
          example: SLUMP_EXAMPLE,
          note: "Engine example — module mat.slump, BS EN 12350-2 test, BS EN 206 classes.",
        },
        {
          kind: "checkpoint",
          key: "slump-reported",
          type: "fill-value",
          exampleRef: "mat-slump",
          stepIndex: 0,
          prompt: "What is the reported slump of the worked measurement, in mm?",
        },
        {
          kind: "checkpoint",
          key: "slump-class",
          type: "fill-value",
          exampleRef: "mat-slump",
          stepIndex: 1,
          prompt: "What consistence class number (1–5) does the worked measurement fall in?",
        },
        {
          kind: "prose",
          text: "One caution: the slump measures consistence only. It says nothing about strength — a high slump can mean a wet mix rather than a good one, and a mix that slumps 200 mm because somebody added water is weaker, not better. Judge the slump against the class ordered, and judge the strength on the cubes.",
        },
      ],
    },
    {
      id: "when-a-test-fails",
      title: "When a lab test fails — retest, investigate, don't average",
      minutes: 7,
      summary:
        "A failed check is the lab doing its job. What happens next depends on which check failed — and none of the answers is to quietly average the bad result away.",
      objectives: [
        "State what to do when a grading breaks its envelope, a coupon misses its minimum, or a slump misses its class",
        "Distinguish a bad sample from a bad material",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Every module in this course reports a failed check as an **anomaly** — flagged, never silently corrected. What you do next depends on the failure. A grading that breaks its envelope at one sieve (say the 0.300 mm passing is 22% against a 25% minimum) is a grading problem: check the sieving first — a torn sieve mesh or a sample that was not dry will move the curve — then re-sieve a fresh sample before blaming the stockpile. A coupon that misses its specified minimum is a material problem until proved otherwise: check the coupon (was it cut from the bar correctly, was the gauge length right?) and test a second coupon from the same bar before rejecting the batch.",
        },
        {
          kind: "prose",
          text: "A slump that misses its class is usually a batching problem: too much or too little water, or a load that has been in the truck too long. Re-test a fresh sample from the same load — a shear or collapse slump always means a re-test — and if the re-test agrees, the batch is adjusted or rejected, not argued with. And a single coupon or a single slump never proves anything about a batch: acceptance needs the sampling the specification requires, spread across the delivery. The lab's job is to say what the material is; the engineer's job is to decide what to do about it.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "The three tests together",
          text: "The aggregate grading, the steel tensile test and the slump test answer three different questions — is the aggregate right, is the steel right, is the fresh concrete workable — and a batch of concrete needs all three. The cube test in the concrete-strength course answers the fourth: is the hardened concrete strong enough. No one of them substitutes for the others.",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "matlab-fm-sum",
      topic: "aggregate-grading",
      core: true,
      prompt: "The fineness modulus is:",
      choices: [
        "The average sieve aperture, in millimetres",
        "The sum of the cumulative percentages retained on the standard sieve series, divided by 100",
        "The percent passing the 0.150 mm sieve",
        "The total sample mass divided by the number of sieves",
      ],
      answer: 1,
      points: 20,
      explanation: "FM = ΣCᵢ/100 over the doubling series (150 µm–75 mm). The worked sample gives (1+7+22+50+78+93)/100 = 2.51.",
    },
    {
      id: "matlab-fm-window",
      topic: "aggregate-grading",
      core: true,
      prompt: "The worked fine aggregate has FM = 2.51. Against the ASTM C33 fine-aggregate window it:",
      choices: ["Fails — too fine", "Passes — the window is 2.3–3.1", "Fails — too coarse", "Cannot be judged — FM has no window"],
      answer: 1,
      points: 20,
      explanation: "ASTM C33 asks 2.3–3.1 for a fine aggregate, and 2.51 sits inside it.",
    },
    {
      id: "matlab-envelope-margin",
      topic: "aggregate-grading",
      prompt: "The worked grading passes its envelope at every sieve. The tightest margin is:",
      choices: ["3.0 points at 0.150 mm", "1.0 point at 4.75 mm", "7.0 points at 1.18 mm", "10.0 points at 0.600 mm"],
      answer: 1,
      points: 20,
      explanation: "At 4.75 mm the passing is 99% against a 100% ceiling — 1.0 percentage point. The next tightest is 3.0 at 0.150 mm.",
    },
    {
      id: "matlab-fm-not-acceptance",
      topic: "aggregate-grading",
      prompt: "Two different gradings can share the same fineness modulus. The acceptance test is therefore:",
      choices: ["The FM alone", "The envelope check, sieve by sieve", "The total sample mass", "The pan mass"],
      answer: 1,
      points: 20,
      explanation: "FM is a single index and two curves can share it — the envelope (each sieve inside its band) is what accepts or rejects a grading.",
    },
    {
      id: "matlab-steel-fy",
      topic: "steel-tensile",
      core: true,
      prompt: "A 12 mm bar (A = 113.10 mm²) yields at 55 kN. Its yield strength is:",
      choices: ["400.00 MPa", "486.31 MPa", "550.00 MPa", "601.25 MPa"],
      answer: 1,
      points: 20,
      explanation: "f_y = P_y/A = 55,000/113.10 = 486.31 MPa.",
    },
    {
      id: "matlab-steel-elongation",
      topic: "steel-tensile",
      core: true,
      prompt: "A coupon with gauge length 60 mm measures 69 mm after fracture. Its percentage elongation is:",
      choices: ["9.00%", "13.75%", "15.00%", "69.00%"],
      answer: 2,
      points: 20,
      explanation: "A = (69 − 60)/60·100 = 15.00%. Quote the gauge length with the value — elongation depends on it.",
    },
    {
      id: "matlab-steel-modulus",
      topic: "steel-tensile",
      prompt: "The worked coupon's modulus from its three elastic readings is 199,925 MPa. That is:",
      choices: ["Far too low for steel — the readings must be wrong", "About 200 GPa, as steel should be", "The yield strength in different units", "Only valid for round bars"],
      answer: 1,
      points: 20,
      explanation: "Steel's modulus is about 200 GPa; 199,925 MPa is the least-squares slope of the three elastic readings through the origin.",
    },
    {
      id: "matlab-steel-yield-reading",
      topic: "steel-tensile",
      prompt: "The yield load used in the reduction is:",
      choices: [
        "Picked by the module off the load–extension curve",
        "The operator's reading — upper yield R_eH, or the 0.2% proof load where there is no distinct yield point",
        "Always 0.2% of the maximum load",
        "Read off the fineness modulus",
      ],
      answer: 1,
      points: 20,
      explanation: "The module does not pick a yield point off a curve it has not seen — P_y is an input, identified under BS EN ISO 6892-1.",
    },
    {
      id: "matlab-slump-s2",
      topic: "slump-workability",
      core: true,
      prompt: "A true slump of 75 mm reports as 80 mm and classifies as:",
      choices: ["S1 (10–40 mm)", "S2 (50–90 mm)", "S3 (100–150 mm)", "S4 (160–210 mm)"],
      answer: 1,
      points: 20,
      explanation: "75 mm rounds to 80 mm (nearest 10 mm), which falls in the S2 range 50–90 mm.",
    },
    {
      id: "matlab-slump-classes",
      topic: "slump-workability",
      prompt: "The BS EN 206 slump classes are:",
      choices: [
        "S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 mm",
        "S1 0–50, S2 50–100, S3 100–150, S4 150–200, S5 ≥ 200 mm",
        "S1 10–40, S2 40–80, S3 80–120, S4 120–160, S5 ≥ 160 mm",
        "S1–S5 are strength classes, not slump classes",
      ],
      answer: 0,
      points: 20,
      explanation: "S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 mm — the BS EN 206 table.",
    },
    {
      id: "matlab-slump-shear",
      topic: "slump-workability",
      core: true,
      prompt: "The cone shears during the slump test. The correct action is:",
      choices: [
        "Record the slump anyway — a number is a number",
        "Assign the nearest class and note the shear",
        "Assign no class and repeat the test on a fresh sample",
        "Average it with the previous load's slump",
      ],
      answer: 2,
      points: 20,
      explanation: "A shear slump is not a true slump — the measurement does not represent the mix, so no class is assigned and the test is repeated.",
    },
    {
      id: "matlab-slump-below-s1",
      topic: "slump-workability",
      prompt: "A slump reports as 0 mm. Under BS EN 206 it:",
      choices: ["Is class S1 — the lowest class", "Is class S0", "Gets no class — it falls below the S1 range", "Is automatically rejected"],
      answer: 2,
      points: 20,
      explanation: "S1 starts at 10 mm. A reported 0 mm is below the table, so no class is assigned — the mix is stiffer than the classes cover.",
    },
    {
      id: "matlab-fu-num",
      topic: "steel-tensile",
      core: true,
      prompt:
        "A 12 mm bar (A = 113.10 mm²) yields at 55 kN and breaks at 68 kN. What is its ultimate tensile strength?",
      choices: ["601 MPa", "486 MPa", "550 MPa", "680 MPa"],
      answer: 0,
      points: 20,
      explanation:
        "f_u = 68,000/113.10 = 601 MPa — the breaking load over the original area, higher than the 486 MPa yield, as it must be.",
    },
    {
      id: "matlab-fm-num",
      topic: "aggregate-grading",
      prompt:
        "The cumulative percentages retained on the standard sieve series sum to 251. What is the fineness modulus?",
      choices: ["2.51", "25.1", "0.251", "251"],
      answer: 0,
      points: 20,
      explanation:
        "FM = 251/100 = 2.51 — the worked fine aggregate's value, inside the ASTM C33 window of 2.3–3.1.",
    },
    {
      id: "matlab-elong-num",
      topic: "steel-tensile",
      prompt:
        "A coupon with gauge length 50 mm measures 57.5 mm after fracture. What is its percentage elongation?",
      choices: ["15%", "7.5%", "115%", "10%"],
      answer: 0,
      points: 20,
      explanation:
        "Elongation = (57.5 − 50)/50 = 15% — the stretch after fracture as a share of the original gauge length.",
    },
    {
      id: "matlab-slump-s3",
      topic: "slump-workability",
      prompt:
        "A slump test reports 120 mm. Under BS EN 206, which consistence class is that?",
      choices: ["S3", "S2", "S4", "S1"],
      answer: 0,
      points: 20,
      explanation:
        "S3 covers 100–150 mm — a workable, pumpable mix. (S2 is 50–90 mm, S4 is 160–210 mm.)",
    },
    {
      id: "matlab-mass-num",
      topic: "aggregate-grading",
      prompt:
        "A 1 m length of Y16 bar weighs 1.58 kg. What does a 12 m length weigh?",
      choices: ["19.0 kg", "1.58 kg", "12 kg", "38 kg"],
      answer: 0,
      points: 20,
      explanation:
        "1.58×12 = 19.0 kg — unit weight times length, the same multiplication the bar schedule runs mark by mark.",
    },
  ],
};
