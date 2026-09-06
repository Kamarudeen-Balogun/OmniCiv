/**
 * Learn mode — the course catalog, lesson content, and end-of-course tests.
 *
 * The product promise carries straight into learning: lessons are built on the
 * *same* verified engine used for real work, so what you learn is exactly what
 * you compute. Concepts are taught the way an engineer writes them up — declare
 * the nomenclature (correct symbols) first, then derive — and every worked
 * result is a live `VerifiablePanel` with its diagram and step-by-step
 * calculation. After the lessons the user is tested; a correct answer earns
 * points; passing needs a minimum score; failing means retaking the course.
 *
 * Content shape mirrors the eventual `courses` / `lessons` / `quiz_questions`
 * tables. Worked examples and diagrams are reused verbatim from the compute
 * library so nothing here re-derives a number.
 */
import type { Parameter, PlotSpec, WorkedExample } from "@/lib/compute/types";
import type { IconName } from "@/components/ui/Icon";
import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { BEAM_EXAMPLE } from "@/lib/compute/beam-example";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { DIRECT_SHEAR_EXAMPLE } from "@/lib/compute/direct-shear-example";
import { MANNING_EXAMPLE, MANNING_CIRCULAR_EXAMPLE } from "@/lib/compute/manning-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import {
  RC_BEAM_FLEXURE_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import {
  RC_BEAM_SHEAR_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import {
  COLUMN_BUCKLING_EXAMPLE,
  COLUMN_BUCKLING_EC3_EXAMPLE,
  COLUMN_BUCKLING_AISC_EXAMPLE,
} from "@/lib/compute/column-buckling-example";
import { RC_COLUMN_EXAMPLE } from "@/lib/compute/rc-column-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";

export type Level = "Beginner" | "Intermediate" | "Advanced";

/** A block of lesson content — a small discriminated union so lessons are
 *  structured (prose, math, nomenclature, diagrams, full worked examples)
 *  rather than one opaque string, and can reuse the compute components. */
export type LessonBlock =
  | { kind: "prose"; text: string } // paragraph; **double-star** marks bold
  | { kind: "heading"; text: string }
  | { kind: "callout"; tone: "note" | "define" | "warn"; title?: string; text: string }
  | { kind: "math"; latex: string; caption?: string } // a displayed equation
  | { kind: "params"; title?: string; parameters: Parameter[] } // nomenclature
  | { kind: "figure"; title?: string; caption?: string; plot: PlotSpec } // a diagram
  | { kind: "worked"; example: WorkedExample; note?: string }; // full VerifiablePanel

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  objectives: string[];
  blocks: LessonBlock[];
};

/** One multiple-choice test question. The correct answer is the fixed key;
 *  scoring is plain deterministic arithmetic (never the LLM).
 *
 *  `topic` and `core` drive test assembly ([[quiz]] · buildQuizAttempt): a bank
 *  holds more questions than any one test asks, and each attempt is a randomised
 *  selection that still covers the basics. `core` marks a fundamental that every
 *  attempt must include; `topic` groups questions so every concept is represented. */
export type QuizQuestion = {
  id: string;
  prompt: string;
  promptMath?: string; // optional displayed equation shown with the prompt
  choices: string[];
  mathChoices?: boolean; // typeset each choice as math (formulas / symbols)
  answer: number; // index into `choices`
  points: number;
  explanation: string;
  topic?: string; // concept group (usually a lesson id) for coverage
  core?: boolean; // a fundamental every attempt must ask
};

export type Course = {
  id: string;
  title: string;
  level: Level;
  domain: string;
  icon: IconName;
  summary: string;
  outcomes: string[];
  lessons: Lesson[];
  quiz: QuizQuestion[];
  passPct: number; // pass mark, e.g. 70
  status: "available" | "soon";
};

/* ──────────────────────────────────────────────────────────────────────────
   Course 1 — Mohr–Coulomb failure & the triaxial test  (Geotechnical)
   Grounded in the live triaxial module: the same circles, φ′ and c′.
   ────────────────────────────────────────────────────────────────────────── */
const MOHR_COULOMB: Course = {
  id: "mohr-coulomb",
  title: "Mohr–Coulomb failure & the triaxial test",
  level: "Intermediate",
  domain: "Geotechnical",
  icon: "layers",
  summary:
    "How soil shear strength is defined, why effective stress governs it, and how φ′ and c′ are recovered from a set of triaxial tests — verified against the live engine.",
  outcomes: [
    "Compute effective stress and state the Mohr–Coulomb strength criterion",
    "Draw the Mohr circle of stress and read its centre and radius",
    "Fit a failure envelope to triaxial data and recover φ′ and c′",
  ],
  passPct: 70,
  lessons: [
    {
      id: "effective-stress",
      title: "Effective stress & shear strength",
      minutes: 8,
      summary:
        "Terzaghi's principle: it is the effective stress carried by the soil skeleton — not total stress — that controls strength and deformation.",
      objectives: [
        "Separate total stress into effective stress and pore pressure",
        "Write the Mohr–Coulomb shear-strength equation with correct symbols",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A saturated soil is a two-phase material: a skeleton of solid grains and water filling the pores. When you load it, part of the load is carried by grain-to-grain contact and part by pressure in the pore water. Terzaghi's principle of **effective stress** says that strength and volume change depend only on the part carried by the skeleton.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "\\sigma", name: "Total normal stress", role: "given", unit: "kPa" },
            { symbol: "u", name: "Pore water pressure", role: "given", unit: "kPa" },
            { symbol: "\\sigma'", name: "Effective normal stress", role: "derived", unit: "kPa" },
            { symbol: "\\tau_f", name: "Shear strength on the failure plane", role: "derived", unit: "kPa" },
            { symbol: "c'", name: "Effective cohesion", role: "given", unit: "kPa" },
            { symbol: "\\varphi'", name: "Effective angle of shearing resistance", role: "given", unit: "°" },
          ],
        },
        {
          kind: "math",
          latex: "\\sigma' = \\sigma - u",
          caption: "Effective stress = total stress minus pore water pressure.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Mohr–Coulomb criterion",
          text: "Failure occurs on a plane when the shear stress reaches the available shear strength, which grows linearly with the effective normal stress on that plane.",
        },
        {
          kind: "math",
          latex: "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
          caption: "The strength envelope: a line of slope tan φ′ and intercept c′ in (σ′, τ) space.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Why effective stress?",
          text: "Raise the water table and total stress barely changes, but pore pressure rises, so σ′ falls and the soil weakens. Most stability failures are really effective-stress failures.",
        },
        {
          kind: "worked",
          example: TRIAXIAL_EXAMPLE,
          note: "The live triaxial result makes the effective-stress relationship concrete: follow the engine's inputs, transformations, and verified strength output.",
        },
      ],
    },
    {
      id: "mohr-circle",
      title: "The Mohr circle of stress",
      minutes: 9,
      summary:
        "A triaxial specimen is loaded by a cell pressure and an axial stress. The complete 2-D stress state is one circle; its centre and radius are the stress-path coordinates s and t.",
      objectives: [
        "Identify the principal stresses in a triaxial test",
        "Compute the centre s and radius t of the Mohr circle",
      ],
      blocks: [
        {
          kind: "prose",
          text: "In a triaxial test the confining (cell) pressure acts all around the sample — that is the minor principal stress **σ₃**. The ram adds axial stress until the sample fails; the total axial stress is the major principal stress **σ₁**. With no shear on those faces they are principal planes, so the whole 2-D stress state plots as a single Mohr circle.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "\\sigma_3", name: "Confining (minor principal) stress", role: "given", unit: "kPa" },
            { symbol: "\\sigma_1", name: "Axial (major principal) stress at failure", role: "given", unit: "kPa" },
            { symbol: "s", name: "Mohr circle centre = mean stress", role: "derived", unit: "kPa" },
            { symbol: "t", name: "Mohr circle radius = max shear stress", role: "derived", unit: "kPa" },
          ],
        },
        {
          kind: "math",
          latex: "s = \\dfrac{\\sigma_1 + \\sigma_3}{2}, \\qquad t = \\dfrac{\\sigma_1 - \\sigma_3}{2}",
          caption: "Centre on the σ-axis (mean stress) and radius (maximum shear stress).",
        },
        {
          kind: "prose",
          text: "Every point on the circle is the (σ, τ) pair acting on some plane through the sample. The top of the circle is the plane of maximum shear; the failure plane is where the circle first touches the strength envelope.",
        },
        {
          kind: "figure",
          title: "Two triaxial tests as Mohr circles",
          caption:
            "Each circle is one test. The larger the deviator stress (σ₁ − σ₃), the larger the radius. The envelope is tangent to both — that tangency is what the next lesson fits.",
          plot: TRIAXIAL_EXAMPLE.plot as PlotSpec,
        },
        {
          kind: "worked",
          example: TRIAXIAL_EXAMPLE,
          note: "The same live result supplies both the circles and the numeric stress values. Use the panel to check the centre and radius calculations.",
        },
      ],
    },
    {
      id: "fit-envelope",
      title: "Fitting the envelope: recovering φ′ and c′",
      minutes: 11,
      summary:
        "Run several tests, plot the stress-point (s, t) for each, fit a straight line, then convert its slope and intercept into the true strength parameters φ′ and c′.",
      objectives: [
        "Fit the stress-point line t = a + s·tan α to test data",
        "Convert (a, α) into φ′ and c′ and verify against the engine",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Rather than eyeball a line tangent to several circles, engineers plot one **stress point** (s, t) per test — the top of each circle — and fit a straight line to those points. That line, the Kf-line, has slope tan α and intercept a.",
        },
        {
          kind: "math",
          latex: "t = a + s\\,\\tan\\alpha",
          caption: "Best-fit stress-point line (linear regression of t on s).",
        },
        {
          kind: "prose",
          text: "The stress-point line is not the failure envelope itself — it connects circle tops, while the envelope is tangent to the circles. A little geometry converts one to the other:",
        },
        {
          kind: "math",
          latex: "\\sin\\varphi' = \\tan\\alpha, \\qquad c' = \\dfrac{a}{\\cos\\varphi'}",
          caption: "Convert the fitted (a, α) into the Mohr–Coulomb parameters φ′ and c′.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Common mistake",
          text: "Reporting the stress-point slope α as the friction angle. φ′ = arcsin(tan α), which is always larger than α — mixing them up under-predicts strength.",
        },
        {
          kind: "worked",
          example: TRIAXIAL_EXAMPLE,
          note: "The live engine result for two tests. Follow the Worked Calculation — the same s and t from the last lesson, fitted and converted to φ′ = 24.3° and c′ = 25.8 kPa. Every number is cross-checkable by hand.",
        },
      ],
    },
  ],
  // A bank larger than any one test asks: each attempt is a randomised subset
  // that always covers the fundamentals (core) and every topic. Answer keys sit
  // in varied positions and are re-shuffled per attempt (see lib/learn/quiz.ts).
  quiz: [
    // ── Effective stress & shear strength ──────────────────────────────────
    {
      id: "es-def",
      topic: "effective-stress",
      core: true,
      prompt:
        "A point in a saturated soil has total normal stress σ = 250 kPa and pore water pressure u = 90 kPa. What is the effective normal stress σ′?",
      choices: ["340 kPa", "160 kPa", "90 kPa", "250 kPa"],
      answer: 1,
      points: 20,
      explanation: "σ′ = σ − u = 250 − 90 = 160 kPa. Effective stress is total minus pore pressure.",
    },
    {
      id: "es-num2",
      topic: "effective-stress",
      prompt: "At another point σ = 180 kPa and the pore pressure is u = 60 kPa. What is σ′?",
      choices: ["120 kPa", "240 kPa", "60 kPa", "108 kPa"],
      answer: 0,
      points: 20,
      explanation: "σ′ = σ − u = 180 − 60 = 120 kPa.",
    },
    {
      id: "es-governs",
      topic: "effective-stress",
      prompt: "Terzaghi's principle says that soil strength and volume change are governed by:",
      choices: [
        "The total stress alone",
        "The pore water pressure alone",
        "The effective stress carried by the soil skeleton",
        "The overburden depth alone",
      ],
      answer: 2,
      points: 20,
      explanation:
        "Strength and deformation depend on the effective stress — the part of the load carried grain-to-grain, σ′ = σ − u.",
    },
    {
      id: "es-watertable",
      topic: "effective-stress",
      prompt:
        "The water table rises while total stress at a point stays essentially unchanged. What happens to the soil's shear strength?",
      choices: [
        "It increases, because u rises",
        "It is unaffected by pore pressure",
        "It decreases, because σ′ falls",
        "It decreases, because σ increases",
      ],
      answer: 2,
      points: 20,
      explanation:
        "u rises, so σ′ = σ − u falls; strength τ_f = c′ + σ′·tan φ′ drops with σ′. Most stability failures are effective-stress failures.",
    },
    {
      id: "es-criterion",
      topic: "effective-stress",
      core: true,
      prompt: "Which equation is the Mohr–Coulomb failure criterion?",
      choices: [
        "\\tau_f = \\sigma' - u",
        "\\sigma' = c' + \\tau_f\\,\\tan\\varphi'",
        "\\tau_f = \\dfrac{\\sigma_1 + \\sigma_3}{2}",
        "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
      ],
      mathChoices: true,
      answer: 3,
      points: 20,
      explanation: "Shear strength grows linearly with effective normal stress: τ_f = c′ + σ′·tan φ′.",
    },
    // ── The Mohr circle of stress ──────────────────────────────────────────
    {
      id: "mc-radius",
      topic: "mohr-circle",
      core: true,
      prompt: "A triaxial test fails at σ₃ = 200 kPa and σ₁ = 560 kPa. What is the radius t of its Mohr circle?",
      choices: ["380 kPa", "360 kPa", "180 kPa", "80 kPa"],
      answer: 2,
      points: 20,
      explanation: "t = (σ₁ − σ₃)/2 = (560 − 200)/2 = 180 kPa. The radius is half the deviator stress.",
    },
    {
      id: "mc-centre",
      topic: "mohr-circle",
      core: true,
      prompt: "For that same test (σ₃ = 200, σ₁ = 560 kPa), where does the circle centre s sit on the σ-axis?",
      choices: ["380 kPa", "180 kPa", "760 kPa", "280 kPa"],
      answer: 0,
      points: 20,
      explanation: "s = (σ₁ + σ₃)/2 = (560 + 200)/2 = 380 kPa. The centre is the mean of the principal stresses.",
    },
    {
      id: "mc-deviator",
      topic: "mohr-circle",
      prompt: "What is the deviator stress (σ₁ − σ₃) for that test (σ₃ = 200, σ₁ = 560 kPa)?",
      choices: ["180 kPa", "760 kPa", "380 kPa", "360 kPa"],
      answer: 3,
      points: 20,
      explanation: "Deviator stress = σ₁ − σ₃ = 560 − 200 = 360 kPa — twice the circle radius.",
    },
    {
      id: "mc-confining",
      topic: "mohr-circle",
      prompt: "In a triaxial test, the confining (cell) pressure acts all around the sample. Which stress is it?",
      choices: [
        "The major principal stress σ₁",
        "The minor principal stress σ₃",
        "The shear stress on the failure plane",
        "The mean stress s",
      ],
      answer: 1,
      points: 20,
      explanation: "The all-round cell pressure is the minor principal stress σ₃; the ram adds axial stress up to σ₁.",
    },
    {
      id: "mc-maxshear",
      topic: "mohr-circle",
      prompt: "A specimen has σ₁ = 300 kPa and σ₃ = 100 kPa. What is the maximum shear stress acting in it?",
      choices: ["200 kPa", "100 kPa", "400 kPa", "150 kPa"],
      answer: 1,
      points: 20,
      explanation: "Maximum shear = circle radius t = (σ₁ − σ₃)/2 = (300 − 100)/2 = 100 kPa (at the top of the circle).",
    },
    // ── Fitting the envelope: φ′ and c′ ────────────────────────────────────
    {
      id: "fe-phi",
      topic: "fit-envelope",
      core: true,
      prompt: "A best-fit stress-point line has slope tan α = 0.412. What is the effective friction angle φ′?",
      choices: ["22.4°", "41.2°", "24.3°", "0.412°"],
      answer: 2,
      points: 20,
      explanation: "φ′ = arcsin(tan α) = arcsin(0.412) ≈ 24.3°, not the stress-point slope α = 22.4° itself.",
    },
    {
      id: "fe-cohesion",
      topic: "fit-envelope",
      prompt:
        "The fitted stress-point line has intercept a = 23.5 kPa and the friction angle is φ′ = 24.3°. What is the effective cohesion c′?",
      choices: ["23.5 kPa", "25.8 kPa", "21.4 kPa", "9.7 kPa"],
      answer: 1,
      points: 20,
      explanation: "c′ = a / cos φ′ = 23.5 / cos 24.3° = 23.5 / 0.911 ≈ 25.8 kPa.",
    },
    {
      id: "fe-mistake",
      topic: "fit-envelope",
      prompt: "Why is reporting the stress-point slope α directly as the friction angle φ′ a mistake?",
      choices: [
        "φ′ = arcsin(tan α) is larger than α, so it under-predicts strength",
        "α and φ′ are always equal, so it makes no difference",
        "φ′ is smaller than α, so it over-predicts strength",
        "α is measured in radians and φ′ in degrees",
      ],
      answer: 0,
      points: 20,
      explanation: "Because sin φ′ = tan α, φ′ = arcsin(tan α) > α. Using α under-predicts φ′ and therefore the strength.",
    },
    {
      id: "fe-sin",
      topic: "fit-envelope",
      prompt: "The conversion is sin φ′ = tan α. If φ′ = 30°, what is the stress-point slope tan α?",
      choices: ["0.577", "0.866", "0.500", "0.300"],
      answer: 2,
      points: 20,
      explanation: "tan α = sin φ′ = sin 30° = 0.500.",
    },
  ],
  status: "available",
};

/* ──────────────────────────────────────────────────────────────────────────
   Course 2 — Beam statics: reactions, SFD & BMD  (Structural)
   Grounded in the live beam module: the same reactions and diagrams.
   ────────────────────────────────────────────────────────────────────────── */
const BEAM_STATICS: Course = {
  id: "beam-statics",
  title: "Beam analysis: reactions, SFD, BMD & deflection",
  level: "Intermediate",
  domain: "Structural",
  icon: "activity",
  summary:
    "Solve any prismatic beam — determinate (simply-supported, overhanging, cantilever) or indeterminate (continuous, propped-cantilever, fixed-fixed): find the reactions, build the shear-force and bending-moment diagrams, locate the maximum moment and the points of contraflexure, and compute the deflected shape δ(x) once the flexural rigidity EI is known — all verified against the live engine.",
  outcomes: [
    "Classify supports and test a beam for static determinacy",
    "Find support reactions from ΣM = 0 and ΣFy = 0",
    "Construct SFD/BMD and locate the maximum bending moment",
    "Handle cantilevers, overhangs, partial/trapezoidal loads and applied couples",
    "Solve indeterminate beams by compatibility and find the deflection δ_max from EI",
  ],
  passPct: 70,
  lessons: [
    {
      id: "supports-equilibrium",
      title: "Supports, loads & equilibrium",
      minutes: 8,
      summary:
        "A pin and a roller give a statically determinate beam — three equilibrium equations, three unknowns. Everything else follows from equilibrium.",
      objectives: [
        "Distinguish pin and roller supports and count reactions",
        "State the three planar equilibrium equations",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A **simply-supported** beam rests on a pin at one end and a roller at the other. A roller provides one reaction (vertical); a pin provides two (vertical and horizontal). With only vertical loads there are three unknown reactions... but here the horizontal one is zero, leaving two vertical reactions to find.",
        },
        {
          kind: "params",
          title: "Nomenclature",
          parameters: [
            { symbol: "L", name: "Span between supports", role: "given", unit: "m" },
            { symbol: "w", name: "Uniformly distributed load", role: "given", unit: "kN/m" },
            { symbol: "P_i", name: "Concentrated (point) load", role: "given", unit: "kN" },
            { symbol: "R_A", name: "Left support reaction", role: "derived", unit: "kN" },
            { symbol: "R_B", name: "Right support reaction", role: "derived", unit: "kN" },
          ],
        },
        {
          kind: "math",
          latex: "\\sum F_x = 0, \\qquad \\sum F_y = 0, \\qquad \\sum M = 0",
          caption: "Planar static equilibrium: three independent equations.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Statical determinacy",
          text: "Unknown reactions = 3 (pin: 2, roller: 1). Equations = 3. Equal, so the beam is statically determinate — solvable by equilibrium alone, no material properties needed.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Sign convention",
          text: "Take upward forces and sagging moments as positive, and be consistent. A sagging moment puts the bottom fibre in tension — the usual convention for the BMD.",
        },
        {
          kind: "worked",
          example: BEAM_EXAMPLE,
          note: "The live beam result ties the support model to a complete equilibrium solution. Inspect the verified reactions before moving on.",
        },
      ],
    },
    {
      id: "reactions",
      title: "Reactions from equilibrium",
      minutes: 9,
      summary:
        "Take moments about one support to isolate the other reaction, then use vertical equilibrium. A moment check about the far end confirms the answer.",
      objectives: [
        "Replace a UDL by its resultant at its centroid",
        "Solve for R_A and R_B and check ΣM at the other support",
      ],
      blocks: [
        {
          kind: "prose",
          text: "For reactions, a uniformly distributed load w over the span acts like a single resultant of magnitude w·L placed at mid-span. Taking moments about support A removes R_A from the equation (its lever arm is zero), leaving one unknown:",
        },
        {
          kind: "math",
          latex: "R_B = \\dfrac{\\sum P_i\\,a_i + \\tfrac{1}{2}\\,w\\,L^2}{L}",
          caption: "Moment equilibrium about A (ΣM_A = 0), solved for R_B. Here a_i is the distance of load P_i from A.",
        },
        {
          kind: "math",
          latex: "R_A = \\Big(\\sum P_i + w\\,L\\Big) - R_B",
          caption: "Vertical equilibrium (ΣFy = 0): the reactions carry the total applied load.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Always check",
          text: "Independently take ΣM about B. If it does not close to zero, a lever arm or a load is wrong. The engine reports this equilibrium check on every run.",
        },
        {
          kind: "prose",
          text: "For a symmetric load case — a central point load plus a full-span UDL — symmetry alone tells you R_A = R_B = ½·(total load). That is a free sanity check before you trust the algebra.",
        },
        {
          kind: "worked",
          example: BEAM_EXAMPLE,
          note: "Use the live result to reproduce the resultant-load and support-reaction checks described above.",
        },
      ],
    },
    {
      id: "sfd-bmd",
      title: "Shear-force & bending-moment diagrams",
      minutes: 12,
      summary:
        "Walk along the span accumulating shear, integrate to get moment, and use dM/dx = V to locate the maximum moment exactly — at a load point or where the shear crosses zero.",
      objectives: [
        "Relate load, shear and moment through dV/dx and dM/dx",
        "Locate and evaluate the maximum bending moment",
      ],
      blocks: [
        {
          kind: "prose",
          text: "The **shear force** V(x) at a section is the net vertical force to one side; the **bending moment** M(x) is the net moment about that section. They are linked by calculus — shear is the slope of the moment diagram:",
        },
        {
          kind: "math",
          latex: "\\dfrac{dV}{dx} = -w(x), \\qquad \\dfrac{dM}{dx} = V(x)",
          caption: "A UDL gives a linear shear diagram and a parabolic moment diagram.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Where is the moment maximum?",
          text: "Since dM/dx = V, the bending moment is stationary where the shear is zero — or at a point load, where the shear jumps through zero. Evaluate M there exactly; never read the peak off the curve.",
        },
        {
          kind: "worked",
          example: BEAM_EXAMPLE,
          note: "The live engine result: L = 8 m, w = 10 kN/m and a 40 kN load at mid-span. Reactions of 60 kN each (symmetry), and M_max = wL²/8 + PL/4 = 80 + 80 = 160 kN·m at the centre, where the shear passes through zero. The diagrams are drawn to scale from the sampled V(x) and M(x).",
        },
      ],
    },
    {
      id: "general-beams",
      title: "Cantilevers, overhangs & general loads",
      minutes: 11,
      summary:
        "The same equilibrium extends to any statically-determinate beam: count restraints to test stability, then handle fixed ends, overhangs, partial and trapezoidal loads, applied couples, and the points of contraflexure.",
      objectives: [
        "Count support restraints and classify a beam as mechanism, determinate or indeterminate",
        "Recognise cantilevers, overhangs, distributed bands and applied couples",
        "Interpret hogging moments and locate points of contraflexure",
      ],
      blocks: [
        {
          kind: "prose",
          text: "A pin-and-roller span is only the simplest determinate beam. Replace one end with a **built-in (fixed)** support and you have a **cantilever**; slide a support inside the span and the beam **overhangs** it. Each still obeys the same equilibrium — you only have to check there are exactly enough restraints to hold the beam without over-restraining it.",
        },
        {
          kind: "math",
          latex:
            "r \\;=\\; \\sum_{\\text{supports}} r_i, \\quad r_i = \\begin{cases} 1 & \\text{pin / roller} \\\\ 2 & \\text{fixed} \\end{cases}",
          caption: "Restraint count for transverse loading, weighed against the two equations ΣF_y = 0 and ΣM = 0.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Mechanism, determinate, indeterminate",
          text: "r < 2 is a **mechanism** — too few restraints, the beam is unstable. r = 2 is **statically determinate** — solvable by equilibrium alone (a cantilever's fixed end supplies both, r = 2). r > 2 is **statically indeterminate** — equilibrium is not enough; you need compatibility (moment distribution, slope-deflection), which continuous and fixed-fixed beams require.",
        },
        {
          kind: "prose",
          text: "Loads generalise too. A **distributed band** need not cover the whole span — it can act from 2 m to 4 m and again from 6 m to 7 m — and its intensity may be uniform or ramp linearly (a **triangular or trapezoidal** load). To find reactions, replace each band by its resultant (its area) acting at its centroid; a triangle's centroid is one-third from its tall edge. An **applied couple** — a concentrated moment — makes the bending-moment diagram jump by its magnitude at its point of action.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Hogging and contraflexure",
          text: "A cantilever's moment is **hogging** (negative) everywhere — largest at the wall — putting the top fibre in tension. An overhanging beam has sagging within the span and hogging over the overhang; between them the moment passes through zero at a **point of contraflexure**, where the curvature reverses. The engine locates every one.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Try it on the live engine",
          text: "Open a new Beam analysis and switch the support preset to Cantilever, or add a Custom support inside the span for an overhang, then add a partial distributed band or an applied moment. The reactions, SFD, BMD and points of contraflexure are solved and drawn for whatever you build — the same verified module behind this course.",
        },
      ],
    },
    {
      id: "indeterminate-deflection",
      title: "Indeterminate beams & deflections",
      minutes: 12,
      summary:
        "When restraints outnumber the equilibrium equations, compatibility closes the gap — continuous, propped and fixed-fixed beams solved by the direct-stiffness method — and the deflected shape δ(x) follows from the flexural rigidity EI.",
      objectives: [
        "Find the degree of static indeterminacy and state the compatibility conditions",
        "Explain how the direct-stiffness method solves an indeterminate beam",
        "Relate curvature to M/EI, compute δ_max, and get I from a section shape",
      ],
      blocks: [
        {
          kind: "prose",
          text: "Add one restraint too many — a third support under a **continuous** beam, a prop on a **cantilever**, or a second built-in end for a **fixed-fixed** span — and equilibrium runs out of equations. The surplus is the **degree of static indeterminacy**, r − 2. What supplies the missing equations is **compatibility**: the beam is one continuous elastic member, so its deflection must be zero at every support and its slope must be zero at every built-in end.",
        },
        {
          kind: "math",
          latex: "\\text{degree of static indeterminacy} \\;=\\; r - 2",
          caption: "One extra compatibility condition is needed for each redundant restraint.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "How OmniCiv solves it",
          text: "The engine uses the direct-stiffness (matrix displacement) method: nodes at every support and load break, two freedoms per node (deflection and rotation), span loads carried as fixed-end moments, then one linear system K·d = F solved for the displacements and back-substituted for every reaction and support moment. For a prismatic beam the reactions come out independent of EI — so the reactions and BMD are correct even when no stiffness is entered.",
        },
        {
          kind: "prose",
          text: "The **deflected shape** follows from the same curvature law: the curvature at any section is the bending moment divided by the **flexural rigidity EI** — Young's modulus E times the section's second moment of area I. Integrate M(x)/EI once for the slope and again for the deflection, fixing the two constants with the support conditions. Stiffer beams (larger E or larger I) deflect less, and deflection grows sharply with span — as L³ or L⁴.",
        },
        {
          kind: "math",
          latex:
            "EI\\,\\dfrac{d^2 y}{dx^2} = M(x), \\qquad \\delta_{\\max}^{\\,SS,\\,UDL} = \\dfrac{5\\,w\\,L^4}{384\\,EI}, \\qquad \\delta_{\\text{tip}}^{\\,\\text{cant.}} = \\dfrac{P\\,L^3}{3\\,EI}",
          caption: "The elastic-curve equation, with two classic closed forms the engine reproduces exactly.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Second moment of area from a section",
          text: "If a problem gives the section instead of I: a solid rectangle b wide and h deep has I = bh³/12; a solid circle of diameter d has I = πd⁴/64. Enter the section and OmniCiv shows the I step, then uses EI = E·I for the deflection — every number still shows its work.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Try it on the live engine",
          text: "Open a new Beam analysis, set the preset to Propped cantilever or add a third support for a continuous beam, then tick 'Section & material' and enter E with a rectangular section. Run it: the reactions, the hogging moment over the supports, the points of contraflexure and the deflected-shape panel with δ_max are all solved and drawn by the same verified module behind this course.",
        },
      ],
    },
  ],
  quiz: [
    // ── Supports, loads & equilibrium ──────────────────────────────────────
    {
      id: "se-determinate",
      topic: "supports-equilibrium",
      core: true,
      prompt: "A beam on a pin at one end and a roller at the other, under vertical loads only, is:",
      choices: [
        "Statically indeterminate — needs compatibility",
        "Statically determinate — solvable by equilibrium alone",
        "A mechanism — unstable",
        "Determinate only if it is symmetric",
      ],
      answer: 1,
      points: 20,
      explanation: "Two effective vertical reactions and two useful equations (ΣF_y, ΣM) — determinate, solved by equilibrium.",
    },
    {
      id: "se-reactions",
      topic: "supports-equilibrium",
      prompt: "How many reaction components does a pin support provide, and a roller?",
      choices: ["Pin 1, roller 1", "Pin 2, roller 2", "Pin 2, roller 1", "Pin 3, roller 1"],
      answer: 2,
      points: 20,
      explanation: "A pin resists in two directions (vertical + horizontal); a roller resists in one (perpendicular to its plane).",
    },
    {
      id: "se-equations",
      topic: "supports-equilibrium",
      prompt: "How many independent equilibrium equations are available for a planar (2-D) beam?",
      choices: ["Three: ΣF_x, ΣF_y, ΣM", "Two: ΣF_y, ΣM", "Six", "One: ΣM"],
      answer: 0,
      points: 20,
      explanation: "In-plane statics gives three: ΣF_x = 0, ΣF_y = 0 and ΣM = 0.",
    },
    {
      id: "se-sign",
      topic: "supports-equilibrium",
      prompt: "With the usual sign convention, a sagging (positive) bending moment puts which fibre in tension?",
      choices: ["The top fibre", "The bottom fibre", "The neutral axis", "Neither — both in compression"],
      answer: 1,
      points: 20,
      explanation: "A sagging moment bows the beam concave-up, stretching the bottom fibre — the convention used for the BMD.",
    },
    // ── Reactions from equilibrium ─────────────────────────────────────────
    {
      id: "re-total",
      topic: "reactions",
      core: true,
      prompt:
        "A span L = 8 m carries a full-span UDL w = 10 kN/m plus a point load P = 40 kN at mid-span. What is the total applied load W?",
      choices: ["80 kN", "440 kN", "120 kN", "100 kN"],
      answer: 2,
      points: 20,
      explanation: "W = w·L + P = 10·8 + 40 = 80 + 40 = 120 kN.",
    },
    {
      id: "re-symmetric",
      topic: "reactions",
      core: true,
      prompt: "For that beam (symmetric loading, W = 120 kN), what is each support reaction?",
      choices: ["60 kN", "120 kN", "40 kN", "80 kN"],
      answer: 0,
      points: 20,
      explanation: "By symmetry R_A = R_B = W/2 = 120/2 = 60 kN.",
    },
    {
      id: "re-udl-resultant",
      topic: "reactions",
      prompt:
        "For finding reactions, a full-span UDL of w = 10 kN/m over L = 8 m is replaced by a single resultant of what magnitude, acting where?",
      choices: ["40 kN at the quarter-point", "80 kN at mid-span", "10 kN at mid-span", "80 kN at the support"],
      answer: 1,
      points: 20,
      explanation: "Resultant = w·L = 10·8 = 80 kN, acting at the centroid of the load — mid-span.",
    },
    {
      id: "re-asym",
      topic: "reactions",
      prompt: "A single point load P = 60 kN sits 2 m from A on a 6 m simple span (no other load). Taking ΣM about A, what is R_B?",
      choices: ["40 kN", "30 kN", "20 kN", "60 kN"],
      answer: 2,
      points: 20,
      explanation: "ΣM_A = 0: R_B·6 = 60·2 ⇒ R_B = 120/6 = 20 kN (and R_A = 60 − 20 = 40 kN).",
    },
    {
      id: "re-check",
      topic: "reactions",
      prompt: "After solving for the reactions, what is the independent check that they are right?",
      choices: [
        "Take ΣM about the other support and confirm it closes to zero",
        "Confirm both reactions are equal",
        "Confirm the span times the UDL equals R_A",
        "Re-measure the beam length",
      ],
      answer: 0,
      points: 20,
      explanation: "A moment sum about the far support must independently close to zero; if it doesn't, a lever arm or load is wrong.",
    },
    // ── Shear-force & bending-moment diagrams ──────────────────────────────
    {
      id: "sb-mmax",
      topic: "sfd-bmd",
      core: true,
      prompt: "For the L = 8 m beam with w = 10 kN/m and P = 40 kN at mid-span, what is the maximum bending moment?",
      promptMath: "M_{max} = \\dfrac{wL^2}{8} + \\dfrac{PL}{4}",
      choices: ["80 kN·m", "160 kN·m", "240 kN·m", "120 kN·m"],
      answer: 1,
      points: 20,
      explanation: "M_max = wL²/8 + PL/4 = (10·8²)/8 + (40·8)/4 = 80 + 80 = 160 kN·m at mid-span.",
    },
    {
      id: "sb-vzero",
      topic: "sfd-bmd",
      core: true,
      prompt: "Along the span, the bending moment reaches its maximum where the shear force is:",
      choices: ["Maximum", "Equal to the reaction", "Zero (or jumps through zero at a point load)", "Negative"],
      answer: 2,
      points: 20,
      explanation: "Because dM/dx = V, M is stationary where V = 0 — or at a point load where V jumps through zero.",
    },
    {
      id: "sb-dmdx",
      topic: "sfd-bmd",
      prompt: "What is the calculus relationship between the bending moment M(x) and the shear force V(x)?",
      choices: ["\\dfrac{dM}{dx} = V", "\\dfrac{dV}{dx} = M", "M = V\\,x^2", "\\dfrac{dM}{dx} = -w"],
      mathChoices: true,
      answer: 0,
      points: 20,
      explanation: "Shear is the slope of the moment diagram: dM/dx = V (while dV/dx = −w).",
    },
    {
      id: "sb-udl-only",
      topic: "sfd-bmd",
      prompt: "A simply-supported beam carries only a UDL w = 12 kN/m over L = 6 m. What is the maximum bending moment (M = wL²/8)?",
      choices: ["36 kN·m", "54 kN·m", "108 kN·m", "27 kN·m"],
      answer: 1,
      points: 20,
      explanation: "M_max = wL²/8 = 12·6²/8 = 12·36/8 = 54 kN·m at mid-span.",
    },
    {
      id: "sb-point-only",
      topic: "sfd-bmd",
      prompt: "A simply-supported beam carries only a central point load P = 40 kN on span L = 8 m. What is the maximum moment (M = PL/4)?",
      choices: ["160 kN·m", "40 kN·m", "80 kN·m", "320 kN·m"],
      answer: 2,
      points: 20,
      explanation: "M_max = PL/4 = 40·8/4 = 80 kN·m under the load at mid-span.",
    },
    // ── Cantilevers, overhangs & general loads ─────────────────────────────
    {
      id: "gb-cantilever-det",
      topic: "general-beams",
      core: true,
      prompt: "A cantilever is built in (fixed) at one end and free at the other. Is it statically determinate?",
      choices: [
        "No — a fixed end makes it indeterminate",
        "Yes — the fixed end supplies two restraints (r = 2), matched by the two equations",
        "Only if it also carries a UDL",
        "No — it is a mechanism",
      ],
      answer: 1,
      points: 20,
      explanation:
        "A fixed support gives a vertical reaction and a fixing moment (r = 2); with ΣF_y = 0 and ΣM = 0 that is exactly determinate.",
    },
    {
      id: "gb-restraint-count",
      topic: "general-beams",
      prompt: "For transverse loading, how many restraints does a fixed support contribute, and a roller?",
      choices: ["Fixed 1, roller 1", "Fixed 2, roller 1", "Fixed 3, roller 2", "Fixed 2, roller 2"],
      answer: 1,
      points: 20,
      explanation: "A fixed end resists vertical translation and rotation (2); a roller resists translation only (1).",
    },
    {
      id: "gb-indeterminate",
      topic: "general-beams",
      prompt: "A beam has a total restraint count r = 4 against the two equilibrium equations. It is:",
      choices: [
        "A mechanism",
        "Statically determinate",
        "Statically indeterminate to degree 2",
        "Statically indeterminate to degree 4",
      ],
      answer: 2,
      points: 20,
      explanation: "Degree of indeterminacy = r − 2 = 4 − 2 = 2; it needs compatibility, not equilibrium alone.",
    },
    {
      id: "gb-cantilever-mmax",
      topic: "general-beams",
      core: true,
      prompt:
        "A cantilever of length L carries a full-length UDL w. What is the magnitude of the maximum (hogging) moment at the wall?",
      promptMath: "M = \\dfrac{wL^2}{2}",
      choices: ["wL²/8", "wL²/2", "wL²/4", "wL"],
      answer: 1,
      points: 20,
      explanation:
        "The resultant wL acts at L/2 from the wall, so the fixing moment is wL·(L/2) = wL²/2 — four times a simple span's wL²/8.",
    },
    {
      id: "gb-contraflexure",
      topic: "general-beams",
      prompt: "A point of contraflexure on a bending-moment diagram is where:",
      choices: [
        "The shear force is maximum",
        "The bending moment passes through zero and changes sign (sagging ↔ hogging)",
        "The deflection is zero",
        "A support is located",
      ],
      answer: 1,
      points: 20,
      explanation: "At contraflexure the moment is zero and the curvature reverses — sagging on one side, hogging on the other.",
    },
    {
      id: "gb-couple",
      topic: "general-beams",
      prompt: "An applied couple (a concentrated moment) at a section causes the bending-moment diagram to:",
      choices: [
        "Stay continuous with no change",
        "Jump (step) by the magnitude of the couple at that section",
        "Drop to zero",
        "Change slope but not value",
      ],
      answer: 1,
      points: 20,
      explanation: "A concentrated moment produces a step discontinuity in M(x) equal to the couple; the shear is unaffected.",
    },
    // ── Indeterminate beams & deflections ──────────────────────────────────
    {
      id: "id-degree",
      topic: "indeterminate-deflection",
      core: true,
      prompt: "A propped cantilever is built in (fixed) at one end and has a roller prop at the other. What is its degree of static indeterminacy?",
      choices: ["0 — it is determinate", "1", "2", "3"],
      answer: 1,
      points: 20,
      explanation: "Restraints r = 2 (fixed) + 1 (roller) = 3; degree of indeterminacy = r − 2 = 1.",
    },
    {
      id: "id-compatibility",
      topic: "indeterminate-deflection",
      core: true,
      prompt: "For an indeterminate beam, what supplies the extra equations that equilibrium alone cannot?",
      choices: [
        "Compatibility — the deflected shape must match the supports",
        "A larger factor of safety",
        "Assuming the beam is perfectly rigid",
        "Nothing — such beams cannot be solved",
      ],
      answer: 0,
      points: 20,
      explanation: "Compatibility conditions — zero deflection at each support, zero slope at each fixed end — close the gap the two equilibrium equations leave.",
    },
    {
      id: "id-ei-reactions",
      topic: "indeterminate-deflection",
      prompt: "For a prismatic (constant-EI) indeterminate beam, do the support reactions depend on the value of EI?",
      choices: [
        "Yes — you must know EI to find the reactions",
        "No — for a prismatic beam the reactions are independent of EI",
        "Only for a cantilever",
        "Only when there is a UDL",
      ],
      answer: 1,
      points: 20,
      explanation: "For a prismatic beam the redundants cancel EI, so reactions and the BMD solve even with no stiffness entered; EI is needed only for the deflection.",
    },
    {
      id: "id-ss-udl-defl",
      topic: "indeterminate-deflection",
      core: true,
      prompt: "Which expression gives the maximum deflection of a simply-supported beam under a full-span UDL w over span L?",
      choices: ["\\dfrac{wL^4}{8EI}", "\\dfrac{5wL^4}{384EI}", "\\dfrac{PL^3}{3EI}", "\\dfrac{wL^3}{24EI}"],
      mathChoices: true,
      answer: 1,
      points: 20,
      explanation: "The standard result is δ_max = 5wL⁴/(384EI) at mid-span; a larger EI gives a smaller deflection.",
    },
    {
      id: "id-rect-inertia",
      topic: "indeterminate-deflection",
      prompt: "A solid rectangular section is b = 100 mm wide and h = 300 mm deep. Its second moment of area about the bending axis is (I = bh³/12):",
      choices: ["2.25 × 10⁻⁴ m⁴", "9.0 × 10⁻⁴ m⁴", "7.5 × 10⁻⁵ m⁴", "2.7 × 10⁻³ m⁴"],
      answer: 0,
      points: 20,
      explanation: "I = bh³/12 = 0.1 · 0.3³/12 = 0.1 · 0.027/12 = 2.25 × 10⁻⁴ m⁴.",
    },
  ],
  status: "available",
};

/* ── Breadth: disciplines whose modules are coming online. ─────────────────── */
const SOON: Course[] = [
  {
    id: "bearing-capacity",
    title: "Shallow foundations & bearing capacity",
    level: "Intermediate",
    domain: "Geotechnical",
    icon: "cube",
    summary: "Terzaghi and Meyerhof bearing-capacity theory, factors, and settlement checks for shallow footings.",
    outcomes: [
      "Classify soil consistency and gradation from laboratory results",
      "Explain how compaction and water content affect foundation performance",
      "Choose bearing-capacity inputs and recognize settlement risk",
    ],
    lessons: [
      {
        id: "soil-characterization",
        title: "Soil characterization for foundations",
        minutes: 8,
        summary: "Use consistency limits and grain-size results to build the soil description that a footing design depends on.",
        objectives: ["Interpret liquid and plastic limits", "Distinguish fine- and coarse-grained behaviour"],
        blocks: [
          { kind: "prose", text: "Foundation capacity begins with a defensible soil description. **Plasticity** indicates how a fine-grained soil responds to water, while gradation describes the size distribution that controls packing and drainage." },
          { kind: "math", latex: "PI = LL - PL", caption: "Plasticity index: the range of water contents over which soil behaves plastically." },
          { kind: "worked", example: ATTERBERG_EXAMPLE, note: "The live Atterberg result demonstrates how consistency limits become a classification-ready soil description." },
        ],
      },
      {
        id: "compaction-and-capacity",
        title: "Compaction and bearing resistance",
        minutes: 9,
        summary: "Connect dry density and moisture content to the quality of a compacted foundation layer.",
        objectives: ["Read the optimum moisture content", "Explain why density affects capacity and settlement"],
        blocks: [
          { kind: "prose", text: "Compaction increases contact between particles and reduces voids. The Proctor curve gives the **maximum dry density** and the moisture content at which field effort is most effective." },
          { kind: "callout", tone: "warn", title: "Do not chase density alone", text: "A density target without its moisture range can produce a brittle, poorly bonded layer or an under-compacted one. Report both values." },
          { kind: "worked", example: COMPACTION_EXAMPLE, note: "Follow the live Proctor calculation to see optimum moisture content and maximum dry density reported together." },
        ],
      },
      {
        id: "settlement-screening",
        title: "Settlement screening",
        minutes: 8,
        summary: "Screen a foundation investigation for compressibility clues before detailed bearing-capacity calculations.",
        objectives: ["Use particle distribution as an early screening tool", "Separate strength checks from serviceability checks"],
        blocks: [
          { kind: "prose", text: "A footing can satisfy ultimate capacity and still perform poorly in service. Particle-size distribution helps identify drainage and packing behaviour, but settlement requires its own deformation assessment." },
          { kind: "callout", tone: "define", title: "Two limit states", text: "Ultimate capacity asks whether the ground will fail. Settlement asks whether the movement will be acceptable. A sound design checks both." },
          { kind: "worked", example: PARTICLE_SIZE_EXAMPLE, note: "The live sieve analysis provides the verified gradation metrics used in the screening discussion." },
        ],
      },
    ],
    quiz: [
      { id: "bc-pi", topic: "soil-characterization", core: true, prompt: "What is the plasticity index?", choices: ["LL + PL", "LL − PL", "PL − LL", "LL / PL"], mathChoices: true, answer: 1, points: 20, explanation: "PI is the difference between the liquid limit and plastic limit: PI = LL − PL." },
      { id: "bc-fines", topic: "soil-characterization", prompt: "Which result most directly describes the distribution of particle sizes?", choices: ["Gradation curve", "Pore pressure", "Bearing factor", "Water table elevation"], answer: 0, points: 20, explanation: "A particle-size distribution or gradation curve shows how mass is distributed across size fractions." },
      { id: "bc-proctor", topic: "compaction-and-capacity", core: true, prompt: "The peak of a Proctor curve identifies the:", choices: ["Liquid limit", "Maximum dry density", "Undrained shear strength", "Critical depth"], answer: 1, points: 20, explanation: "The peak gives maximum dry density, paired with its optimum moisture content." },
      { id: "bc-moisture", topic: "compaction-and-capacity", prompt: "Why is optimum moisture content reported with maximum dry density?", choices: ["Density is independent of water", "It identifies the most effective moisture condition for compaction", "It measures footing width", "It replaces settlement analysis"], answer: 1, points: 20, explanation: "The moisture condition strongly affects the density achieved by a given compactive effort." },
      { id: "bc-limits", topic: "settlement-screening", core: true, prompt: "A complete foundation design should check:", choices: ["Ultimate capacity only", "Settlement only", "Both ultimate capacity and acceptable settlement", "Only the soil colour"], answer: 2, points: 20, explanation: "Strength and serviceability are separate limit states and both must be satisfied." },
      { id: "bc-gradation", topic: "settlement-screening", prompt: "A gradation result is most useful as an early clue about:", choices: ["Particle packing and drainage", "The exact footing settlement", "The concrete strength", "The support reaction"], answer: 0, points: 20, explanation: "Gradation informs packing and drainage behaviour but does not by itself calculate settlement." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "open-channel",
    title: "Open-channel flow",
    level: "Intermediate",
    domain: "Hydraulics",
    icon: "activity",
    summary: "Specific energy, critical depth and the Manning equation for uniform flow in channels — in any section, solving for any unknown.",
    outcomes: ["Apply the Manning equation to uniform flow in any section", "Find normal depth from a discharge by iteration", "Recognize critical-flow conditions", "Explain the hydraulic jump and energy loss"],
    lessons: [
      {
        id: "uniform-flow",
        title: "Uniform flow and Manning's equation",
        minutes: 9,
        summary: "Relate discharge, roughness, area and hydraulic radius in a prismatic channel.",
        objectives: ["Define hydraulic radius", "Use Manning's equation with consistent units"],
        blocks: [
          { kind: "prose", text: "In uniform flow, depth and velocity remain constant along a prismatic channel. The bed slope supplies the energy lost to resistance, and Manning's equation captures that balance through roughness and hydraulic radius." },
          { kind: "math", latex: "Q = \\dfrac{1}{n}\\,A\\,R^{2/3}\\,S^{1/2}", caption: "Manning's equation for discharge Q." },
          { kind: "worked", example: MANNING_EXAMPLE, note: "The live Manning result computes the discharge and hydraulic quantities for the worked channel geometry." },
        ],
      },
      {
        id: "any-section",
        title: "Any section & solving for the unknown",
        minutes: 10,
        summary: "Extend Manning to circular pipes running part-full, and solve for whichever quantity is unknown — normal depth, slope or roughness.",
        objectives: ["Form part-full circular geometry from the fill angle θ", "Find normal depth from a discharge by iteration"],
        blocks: [
          { kind: "prose", text: "Everything after the geometry — R, V, Q, T, Fr — is the same for any section; only the area and wetted perimeter change with the shape. The most common real case is a **circular pipe running part-full**, whose geometry follows from the fill angle θ subtended by the water surface." },
          { kind: "math", latex: "\\theta = 2\\arccos\\!\\left(1 - \\dfrac{2y}{D}\\right), \\quad A = \\dfrac{D^2}{8}(\\theta - \\sin\\theta), \\quad P = \\dfrac{D\\,\\theta}{2}", caption: "Part-full circular geometry from the fill angle θ (radians)." },
          { kind: "callout", tone: "warn", title: "Peak discharge is near 94% full", text: "As a pipe nears full bore its wetted perimeter grows faster than its area, so Q(y) peaks around y ≈ 0.94D then dips to the full-bore value. Normal depth is read on the sub-maximum branch." },
          { kind: "prose", text: "Real problems usually give the discharge and ask for the depth. Manning's Q(y) is monotone on the sub-maximum branch, so the **normal depth** is bracketed and squeezed by **bisection** — an iterative solve shown step by step. The **bed slope** S = (Qn/AR^{2/3})² and the **roughness** n = AR^{2/3}√S / Q invert the equation in closed form." },
          { kind: "worked", example: MANNING_CIRCULAR_EXAMPLE, note: "The live Manning result solves for normal depth in a 1.2 m pipe carrying 1.5 m³/s: y_n = 0.676 m, found by the bisection trace shown, then the full hydraulic picture follows — every value cross-checkable from its worked steps." },
        ],
      },
      {
        id: "critical-flow",
        title: "Specific energy and critical depth",
        minutes: 9,
        summary: "Use specific energy to identify the minimum-energy depth and the transition between flow regimes.",
        objectives: ["Define specific energy", "Recognize the critical condition"],
        blocks: [
          { kind: "prose", text: "Specific energy is measured relative to the channel bed. For a fixed discharge, the critical depth is the depth at which specific energy is minimum and the Froude number is one." },
          { kind: "math", latex: "E = y + \\dfrac{V^2}{2g}", caption: "Specific energy in a rectangular channel." },
          { kind: "worked", example: HYDRAULIC_JUMP_EXAMPLE, note: "The live hydraulic result provides a numerical reference for depth, velocity and energy changes." },
        ],
      },
      {
        id: "hydraulic-jump",
        title: "The hydraulic jump",
        minutes: 8,
        summary: "Understand the abrupt change from supercritical to subcritical flow and its role in energy dissipation.",
        objectives: ["Identify supercritical and subcritical flow", "Explain why a jump dissipates energy"],
        blocks: [
          { kind: "callout", tone: "define", title: "Hydraulic jump", text: "A hydraulic jump is a rapid transition from shallow, fast supercritical flow to deeper, slower subcritical flow, accompanied by substantial energy loss." },
          { kind: "prose", text: "The jump is governed by momentum rather than conservation of specific energy. Its controlled energy dissipation is useful downstream of spillways and outlets." },
          { kind: "worked", example: HYDRAULIC_JUMP_EXAMPLE, note: "The live hydraulic-jump result gives the paired sequent depths and the energy dissipated across the jump — the exact transition described above, every value cross-checkable from its worked steps." },
        ],
      },
    ],
    quiz: [
      { id: "oc-manning", topic: "uniform-flow", core: true, prompt: "In Manning's equation, which property represents channel roughness?", choices: ["n", "A", "R", "S"], mathChoices: true, answer: 0, points: 20, explanation: "The Manning roughness coefficient n represents boundary resistance." },
      { id: "oc-radius", topic: "uniform-flow", prompt: "Hydraulic radius is defined as:", choices: ["A / wetted perimeter", "Wetted perimeter / A", "Q / S", "y / V"], answer: 0, points: 20, explanation: "R = A/P, where P is the wetted perimeter." },
      { id: "oc-fill-angle", topic: "any-section", core: true, prompt: "For a circular pipe running part-full, the flow area is found from:", choices: ["The fill angle θ subtended by the water surface", "The pipe diameter alone", "The bed slope", "The Froude number"], answer: 0, points: 20, explanation: "θ = 2·arccos(1 − 2y/D) sets A = (D²/8)(θ − sinθ) and P = Dθ/2." },
      { id: "oc-normal-depth", topic: "any-section", prompt: "Given a discharge, the normal depth is found by:", choices: ["A single closed-form formula", "Iteration (bracketing then bisection) on Q(y)", "Reading it off the Froude number", "Assuming the pipe is full"], answer: 1, points: 20, explanation: "Q(y) is monotone on the sub-maximum branch, so the depth is bracketed and squeezed by bisection." },
      { id: "oc-pipe-peak", topic: "any-section", prompt: "A circular pipe carries its maximum discharge at about:", choices: ["50% full", "75% full", "94% full", "Exactly full (100%)"], answer: 2, points: 20, explanation: "Near full bore the wetted perimeter outgrows the area, so Q peaks around y ≈ 0.94D then dips to the full-bore value." },
      { id: "oc-critical", topic: "critical-flow", core: true, prompt: "At critical flow, the Froude number is:", choices: ["0", "Less than 0", "1", "Infinite"], answer: 2, points: 20, explanation: "Critical flow occurs at Fr = 1." },
      { id: "oc-energy", topic: "critical-flow", prompt: "For fixed discharge, critical depth corresponds to:", choices: ["Maximum specific energy", "Minimum specific energy", "Zero velocity", "Zero depth"], answer: 1, points: 20, explanation: "Critical depth is the minimum of the specific-energy curve for a fixed discharge." },
      { id: "oc-jump", topic: "hydraulic-jump", core: true, prompt: "A hydraulic jump changes flow from:", choices: ["Subcritical to supercritical", "Supercritical to subcritical", "Uniform to stagnant", "Laminar to solid"], answer: 1, points: 20, explanation: "The jump is a rapid supercritical-to-subcritical transition." },
      { id: "oc-loss", topic: "hydraulic-jump", prompt: "What happens to specific energy across a hydraulic jump?", choices: ["It increases", "It is unchanged", "It decreases through dissipation", "It becomes negative"], answer: 2, points: 20, explanation: "The jump dissipates mechanical energy as turbulence and heat." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "slope-stability",
    title: "Slope stability basics",
    level: "Advanced",
    domain: "Geotechnical",
    icon: "layers",
    summary: "Method-of-slices limit equilibrium and the factor of safety against rotational failure.",
    outcomes: ["Define driving and resisting forces", "Interpret factor of safety", "Explain how effective stress controls slope stability"],
    lessons: [
      {
        id: "failure-mechanisms",
        title: "Slope failure mechanisms",
        minutes: 8,
        summary: "Identify the forces and soil conditions that create a potential slip surface.",
        objectives: ["Distinguish driving from resisting action", "Recognize rotational failure geometry"],
        blocks: [
          { kind: "prose", text: "A slope becomes unstable when the shear demand along a potential slip surface exceeds the available strength. Geometry, loading, groundwater and material strength all contribute to that balance." },
          { kind: "math", latex: "FS = \\dfrac{\\text{available shear strength}}{\\text{mobilized shear stress}}", caption: "Factor of safety compares resistance with demand." },
          { kind: "worked", example: DIRECT_SHEAR_EXAMPLE, note: "The live direct-shear result shows how measured soil strength becomes an input to stability reasoning." },
        ],
      },
      {
        id: "effective-stress-slope",
        title: "Groundwater and effective stress",
        minutes: 9,
        summary: "See why rising pore pressure reduces the strength available along a slip surface.",
        objectives: ["Apply effective stress to a slope", "Explain rainfall and drawdown effects"],
        blocks: [
          { kind: "math", latex: "\\tau_f = c' + (\\sigma - u)\\tan\\varphi'", caption: "Pore pressure u reduces the effective normal stress and available strength." },
          { kind: "callout", tone: "warn", title: "Water is a stability load", text: "A rise in pore pressure can reduce resistance without changing the soil's total overburden. Rapid drawdown can also leave high pore pressure while external water support disappears." },
          { kind: "worked", example: TRIAXIAL_EXAMPLE, note: "The live triaxial result provides the verified effective-stress and friction parameters used in this slope-stability discussion." },
        ],
      },
      {
        id: "slices-and-fs",
        title: "Slices and the factor of safety",
        minutes: 11,
        summary: "Break a potential sliding mass into slices and assemble a limit-equilibrium check.",
        objectives: ["Explain what a slice contributes", "Interpret a calculated factor of safety"],
        blocks: [
          { kind: "prose", text: "Method-of-slices approaches divide the potential sliding mass into vertical slices. Each slice contributes weight, pore pressure, normal force and shear resistance; the method combines them around the assumed slip surface." },
          { kind: "callout", tone: "note", title: "Model discipline", text: "A factor of safety is conditional on the geometry, material parameters, groundwater model and equilibrium assumptions. Report those assumptions with the result." },
          { kind: "worked", example: COMPACTION_EXAMPLE, note: "The live compaction result reinforces the importance of documenting material state and field assumptions alongside a stability calculation." },
        ],
      },
    ],
    quiz: [
      { id: "ss-definition", topic: "failure-mechanisms", core: true, prompt: "Factor of safety is the ratio of:", choices: ["Demand to resistance", "Resistance to demand", "Slope angle to height", "Water to soil"], answer: 1, points: 20, explanation: "FS compares available resistance with mobilized demand." },
      { id: "ss-driving", topic: "failure-mechanisms", prompt: "Which is commonly a driving action for a slope?", choices: ["The weight of the sliding mass", "Cohesion", "Frictional resistance", "A drainage blanket"], answer: 0, points: 20, explanation: "The mass weight contributes to the downslope driving action; cohesion and friction resist it." },
      { id: "ss-pore", topic: "effective-stress-slope", core: true, prompt: "If total stress stays fixed and pore pressure rises, effective stress:", choices: ["Rises", "Falls", "Becomes total stress", "Is unchanged"], answer: 1, points: 20, explanation: "Effective stress is σ′ = σ − u, so increasing u reduces σ′." },
      { id: "ss-rain", topic: "effective-stress-slope", prompt: "Why can prolonged rainfall reduce slope stability?", choices: ["It always increases cohesion", "It can raise pore pressure and reduce effective stress", "It removes all driving forces", "It makes the slope frictionless by definition"], answer: 1, points: 20, explanation: "Infiltration can raise pore pressure, reducing the effective normal stress and shear strength." },
      { id: "ss-slices", topic: "slices-and-fs", core: true, prompt: "Why is a potential sliding mass divided into slices?", choices: ["To remove gravity", "To account for forces and resistance along segments of the slip surface", "To guarantee FS = 1", "To avoid defining groundwater"], answer: 1, points: 20, explanation: "Slices allow the method to assemble weight, pore pressure, normal force and resistance along the assumed surface." },
      { id: "ss-assumptions", topic: "slices-and-fs", prompt: "A reported slope factor of safety should be accompanied by:", choices: ["Only a rounded number", "The geometry, parameters and groundwater assumptions", "The weather forecast only", "No model information"], answer: 1, points: 20, explanation: "The result is conditional on the model and its assumptions, which must be documented." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "reinforced-concrete-beam",
    title: "Reinforced concrete beam design",
    level: "Intermediate",
    domain: "Structural",
    icon: "activity",
    summary: "Analyse and design reinforced-concrete sections for bending — rectangular or flanged, singly or doubly reinforced, to Eurocode 2 or ACI 318 — grounded in the live engine.",
    outcomes: [
      "Relate reinforcement to moment of resistance via the lever arm",
      "Analyse a section's capacity, or design the steel for a given moment",
      "Handle flanged and doubly-reinforced sections, and compare EC2 with ACI 318",
    ],
    lessons: [
      {
        id: "flexural-reinforcement",
        title: "Flexural reinforcement and the lever arm",
        minutes: 10,
        summary: "Use the internal stress couple (compression in concrete, tension in steel) to define the lever arm and relate it to bending moment.",
        objectives: ["Explain the stress couple and neutral axis", "Calculate the lever arm d from reinforcement position and concrete depth"],
        blocks: [
          { kind: "prose", text: "In a reinforced beam, concrete carries compression near the top, and steel reinforcement carries tension near the bottom. The distance between their resultant forces — the **lever arm** — determines how much moment the section can resist." },
          { kind: "params", title: "Key reinforcement geometry", parameters: [
            { symbol: "b", name: "Beam width", role: "given", unit: "mm" },
            { symbol: "h", name: "Total beam depth", role: "given", unit: "mm" },
            { symbol: "d", name: "Effective depth (to reinforcement centroid)", role: "given", unit: "mm" },
            { symbol: "A_s", name: "Area of tension reinforcement", role: "given", unit: "mm²" },
            { symbol: "z", name: "Lever arm (distance between force resultants)", role: "derived", unit: "mm" },
          ] },
          { kind: "math", latex: "M_R = A_s \\,f_y\\,z", caption: "Moment of resistance: steel area × yield strength × lever arm." },
          { kind: "worked", example: RC_BEAM_FLEXURE_EXAMPLE, note: "The live RC beam result shows the steel force, concrete compression, and the verified lever arm from the worked section analysis." },
        ],
      },
      {
        id: "moment-capacity-check",
        title: "Moment of resistance and capacity checks",
        minutes: 10,
        summary: "Compute the moment of resistance and verify that the section can resist the applied moment with adequate margin.",
        objectives: ["Calculate M_R from section geometry and steel", "Check M_R ≥ M_applied and interpret the utilization"],
        blocks: [
          { kind: "prose", text: "Once you know the lever arm and steel area, the moment of resistance M_R is fixed. A capacity check confirms M_R ≥ applied moment; the ratio M_R / M_applied is the capacity margin." },
          { kind: "math", latex: "\\text{Capacity ratio} = \\dfrac{M_R}{M_{applied}}", caption: "A ratio > 1.0 means the section is adequate; closer to 1.0 means a more efficient design." },
          { kind: "callout", tone: "note", title: "Design vs. check", text: "A capacity check verifies a proposed section. If the ratio < 1.0, increase steel area, concrete depth, or both and recalculate." },
          { kind: "worked", example: RC_BEAM_FLEXURE_EXAMPLE, note: "Use the live engine result to verify the moment capacity and see how the utilization is reported." },
        ],
      },
      {
        id: "shear-reinforcement",
        title: "Shear reinforcement and stirrups",
        minutes: 10,
        summary: "Size vertical shear reinforcement (stirrups) to carry shear force and satisfy spacing limits.",
        objectives: ["Relate stirrup area to shear capacity", "Check stirrup spacing and quantity along the span"],
        blocks: [
          { kind: "prose", text: "Shear reinforcement — usually small-diameter vertical bars (stirrups) around the beam perimeter — carries the shear force that concrete alone cannot resist. Stirrup spacing is tighter near supports where shear is highest." },
          { kind: "math", latex: "V_s = \\dfrac{A_{sv}\\,f_y\\,d}{s}", caption: "Shear capacity from stirrups: stirrup area × steel strength × depth ÷ spacing." },
          { kind: "callout", tone: "warn", title: "Spacing limits", text: "Stirrups cannot be spaced too far apart or the concrete between them will crack in shear. Maximum spacing is typically d/2 or 300 mm, whichever is smaller." },
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "Shear is a separate limit state from bending. The live RC beam shear result sizes the links on a 300 × 500 C30 section for V_Ed = 400 kN — the dedicated shear module (its own course) sizes links to EC2's variable-strut truss or ACI 318's V_c + V_s, or checks the resistance of given links." },
        ],
      },
      {
        id: "any-section-codes",
        title: "Any section, either code — analysis or design",
        minutes: 12,
        summary: "Go beyond the singly-reinforced rectangle: flanged and doubly-reinforced sections, designing the steel for a given moment, and switching between Eurocode 2 and ACI 318 on the same section.",
        objectives: [
          "Design a section for a demand moment M_Ed (the inverse problem)",
          "Recognise when compression steel is required, and how flanged sections differ",
          "Compare an EC2 capacity with the ACI 318 φM_n on the same section",
        ],
        blocks: [
          { kind: "prose", text: "The same internal couple answers two opposite questions. **Analysis** takes the steel and returns the capacity M_Rd. **Design** takes the demand moment M_Ed and returns the steel you must provide. The bridge is the dimensionless demand ratio K = M_Ed/(b·d²·f_ck): compare it with the balanced limit K′, and if K ≤ K′ the section is singly-reinforced and A_s = M_Ed/(f_yd·z)." },
          { kind: "math", latex: "K = \\dfrac{M_{Ed}}{b\\,d^{2}\\,f_{ck}}, \\qquad A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z}\\;\\;(K \\le K')", caption: "The K-method: if the demand ratio is within the balanced limit, size the tension steel directly." },
          { kind: "worked", example: RC_BEAM_FLEXURE_DESIGN_EXAMPLE, note: "Design on the same 300 × 450 C30/500 section: given M_Ed = 247.56 kN·m, K = 0.136 < K′ = 0.167, so it is singly-reinforced and A_s = 1470 mm² — the exact inverse of the capacity example in lesson 1." },
          { kind: "callout", tone: "note", title: "Flanged & doubly-reinforced", text: "A T/L section behaves like a wide rectangle of width b_f while the stress block stays in the flange; once it reaches the web the compression is split flange-plus-web. When K > K′, compression steel A′_s at depth d′ is added so the section can carry more moment while staying ductile." },
          { kind: "prose", text: "Switching codes changes only the stress block and the safety format. **ACI 318** uses the Whitney block (0.85 f′_c over a = β₁c) with specified material strengths, then reduces the nominal strength by a factor φ set by the net tensile strain — φ = 0.90 for a tension-controlled section, falling toward 0.65 as it becomes compression-controlled." },
          { kind: "worked", example: RC_BEAM_FLEXURE_ACI_EXAMPLE, note: "The identical section to ACI 318: β₁ = 0.836, tension-controlled so φ = 0.90, giving φM_n = 265.9 kN·m — compare with the EC2 M_Rd = 247.56 kN·m to see how the two codes' factors differ." },
        ],
      },
    ],
    quiz: [
      { id: "rc-couple", topic: "flexural-reinforcement", core: true, prompt: "In a reinforced beam, bending moment is carried by:", choices: ["Steel alone", "Concrete alone", "A compression–tension couple (stress resultants in concrete and steel)", "Water pressure"], answer: 2, points: 20, explanation: "Concrete carries compression at the top, steel carries tension at the bottom; their forces form a couple that resists moment." },
      { id: "rc-lever", topic: "flexural-reinforcement", prompt: "The lever arm z is the distance between:", choices: ["The supports", "The steel and the neutral axis", "The resultants of the compression and tension forces", "The top and bottom of the beam"], answer: 2, points: 20, explanation: "The lever arm is the perpendicular distance between the compression and tension force resultants." },
      { id: "rc-mcheck", topic: "moment-capacity-check", core: true, prompt: "A section with M_R = 200 kN·m must resist M_applied = 160 kN·m. The capacity ratio is:", choices: ["0.8", "1.25", "200", "360"], answer: 1, points: 20, explanation: "Capacity ratio = M_R / M_applied = 200 / 160 = 1.25 (the section has 25% margin)." },
      { id: "rc-design", topic: "moment-capacity-check", prompt: "If the capacity ratio is < 1.0, the section is:", choices: ["Adequate", "Inadequate — requires larger depth or more steel", "Perfectly optimized", "No information"], answer: 1, points: 20, explanation: "A ratio < 1.0 means M_R < M_applied, so the section cannot carry the applied moment." },
      { id: "rc-shear", topic: "shear-reinforcement", core: true, prompt: "Why is stirrup spacing typically smaller near the supports?", choices: ["To reduce cost", "Because shear force is larger near supports", "To make the beam stiffer", "Because the architect requires it"], answer: 1, points: 20, explanation: "Shear force is maximum at the supports, so more stirrups (closer spacing) are needed there." },
      { id: "rc-spacing", topic: "shear-reinforcement", prompt: "If the effective depth d = 500 mm, a typical maximum stirrup spacing is:", choices: ["d = 500 mm", "d/2 = 250 mm or 300 mm (whichever is smaller)", "1000 mm", "100 mm everywhere"], answer: 1, points: 20, explanation: "Maximum stirrup spacing is usually limited to d/2 or 300 mm — whichever is smaller — to prevent shear cracks." },
      { id: "rc-design-mode", topic: "any-section-codes", core: true, prompt: "In design mode the engine is given M_Ed and returns:", choices: ["The applied load", "The required area of steel A_s", "The span length", "The concrete grade"], answer: 1, points: 20, explanation: "Design is the inverse of analysis: given the demand moment M_Ed, the module sizes the required tension steel A_s (and compression steel A′_s when needed)." },
      { id: "rc-k-method", topic: "any-section-codes", prompt: "In the K-method, K ≤ K′ tells you that:", choices: ["The beam has failed", "A singly-reinforced section is adequate (no compression steel needed)", "The concrete has cracked", "The span is too long"], answer: 1, points: 20, explanation: "K is the demand ratio and K′ the balanced limit; K ≤ K′ means the concrete can carry the compression ductilely, so the section is singly-reinforced." },
      { id: "rc-aci-phi", topic: "any-section-codes", prompt: "In ACI 318, a tension-controlled section uses a strength-reduction factor φ of:", choices: ["0.65", "0.75", "0.90", "1.00"], answer: 2, points: 20, explanation: "A tension-controlled section (net tensile strain ε_t ≥ 0.005) uses φ = 0.90; φ falls toward 0.65 as the section becomes compression-controlled." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "concrete-strength-quality",
    title: "Concrete strength and quality",
    level: "Beginner",
    domain: "Materials",
    icon: "cube",
    summary: "Distinguish cube and cylinder strength, understand characteristic strength and batch acceptance, and interpret quality results.",
    outcomes: ["Compare cube and cylinder test procedures", "Define and calculate characteristic strength", "Evaluate quality acceptance and batch compliance"],
    lessons: [
      {
        id: "test-procedures",
        title: "Cube and cylinder tests",
        minutes: 9,
        summary: "Understand why concrete is tested two ways and how the results relate to in-place strength.",
        objectives: ["Distinguish cube (UK/EU) from cylinder (US/Canada) strength", "Explain the shape effect on test result"],
        blocks: [
          { kind: "prose", text: "Concrete strength is measured by crushing samples in a testing machine. The **cube test** (100 mm sides, UK and EU) and **cylinder test** (φ 150 mm × 300 mm, US and Canada) produce slightly different results because of shape — a cube is less likely to fail at a corner than a cylinder, so cube strength is typically 5–15% higher than cylinder strength for the same concrete." },
          { kind: "math", latex: "f'_c \\approx 0.8–0.85\\,f_{cube}", caption: "Approximate conversion: cylinder strength is 80–85% of cube strength." },
          { kind: "callout", tone: "note", title: "Age of test", text: "Standard tests are performed at 28 days, unless otherwise specified. Early tests (7 days) can give clues but must not be used for acceptance." },
          { kind: "worked", example: CONCRETE_STRENGTH_EXAMPLE, note: "The live cube-test result shows the crush load, calculated strength, and quality evaluation against the specified grade." },
        ],
      },
      {
        id: "characteristic-strength",
        title: "Characteristic strength and acceptance",
        minutes: 9,
        summary: "Learn how to derive characteristic strength from test batches and when concrete meets specification.",
        objectives: ["Calculate characteristic strength from sample statistics", "Understand the concept of 5% exclusion"],
        blocks: [
          { kind: "prose", text: "Concrete is not uniform — samples from the same batch vary slightly. **Characteristic strength** is the value below which no more than 5% of future results are expected to fall. It is calculated from a batch of test cubes as the mean minus 1.64 standard deviations." },
          { kind: "math", latex: "f_k = \\bar{f} - 1.64\\,s", caption: "Characteristic strength: mean minus 1.64 standard deviations (5% exclusion level)." },
          { kind: "callout", tone: "warn", title: "Do not confuse test result with strength", text: "A single test result is not the characteristic strength. Batch acceptance requires a minimum of 3–6 cube results (depending on standard), and the characteristic value is derived statistically." },
          { kind: "worked", example: CONCRETE_STRENGTH_EXAMPLE, note: "Use the live test summary to see how sample variation is handled and the characteristic strength is reported." },
        ],
      },
      {
        id: "batch-variability",
        title: "Batch variability and quality control",
        minutes: 8,
        summary: "Recognize factors that cause strength scatter and interpret quality reports.",
        objectives: ["Identify common sources of variability", "Respond to out-of-spec results"],
        blocks: [
          { kind: "prose", text: "Concrete strength depends on cement content, water/cement ratio, curing temperature, and workmanship. Small changes in any of these can shift results. Good quality control reduces scatter; poor control produces large variability and lower characteristic strength." },
          { kind: "callout", tone: "define", title: "Quality assurance", text: "A quality plan specifies how materials are sourced, mix design is verified, samples are taken, and results are reported. Compliance with the plan is prerequisite to batch acceptance." },
          { kind: "prose", text: "If a batch result falls below the characteristic strength requirement, the concrete is rejected. If results scatter widely, the producer must investigate — curing, water content, or material issues may be to blame." },
          { kind: "worked", example: FLEXURAL_STRENGTH_EXAMPLE, note: "The live flexural-test result demonstrates another quality metric — modulus of rupture — and how strength is verified for acceptance." },
        ],
      },
    ],
    quiz: [
      { id: "cs-shape", topic: "test-procedures", core: true, prompt: "Cube strength is typically ____ cylinder strength for the same concrete:", choices: ["Equal to", "5–15% higher than", "50% higher than", "Unpredictable compared to"], answer: 1, points: 20, explanation: "Cube shape makes corner failure less likely, so cube test results are 5–15% higher than cylinder results." },
      { id: "cs-age", topic: "test-procedures", prompt: "What is the standard age for concrete strength testing?", choices: ["7 days", "14 days", "28 days", "1 year"], answer: 2, points: 20, explanation: "28-day strength is the standard test age for acceptance and design (unless early-age testing is specified)." },
      { id: "cs-fk", topic: "characteristic-strength", core: true, prompt: "Characteristic strength is:", choices: ["The average of all test results", "The mean minus 1.64 standard deviations (5% exclusion level)", "The highest result", "Always 30 MPa"], answer: 1, points: 20, explanation: "f_k is derived statistically to ensure 95% of results will exceed it." },
      { id: "cs-batch", topic: "characteristic-strength", prompt: "A batch of 6 cube results has mean = 32 MPa and std dev = 2 MPa. What is the characteristic strength?", choices: ["32 MPa", "28.7 MPa", "34 MPa", "6 MPa"], answer: 1, points: 20, explanation: "f_k = mean − 1.64·s = 32 − 1.64×2 = 32 − 3.28 = 28.7 MPa." },
      { id: "cs-scatter", topic: "batch-variability", core: true, prompt: "Which factor typically causes the largest scatter in concrete cube strength?", choices: ["The brand of cement", "Water/cement ratio variability during batching", "The time of day", "The day of the week"], answer: 1, points: 20, explanation: "Water/cement ratio is the dominant driver of strength; small changes in this ratio cause large scatter." },
      { id: "cs-reject", topic: "batch-variability", prompt: "A batch result is below the required characteristic strength. The concrete should be:", choices: ["Accepted anyway", "Rejected or core-tested for verification", "Covered with a different color paint", "Used after 1 year"], answer: 1, points: 20, explanation: "Batches below the spec must be rejected unless non-destructive tests or cores confirm the in-place strength is adequate." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "column-buckling",
    title: "Column buckling and slenderness",
    level: "Advanced",
    domain: "Structural",
    icon: "activity",
    summary: "Predict the elastic (Euler) buckling load, interpret slenderness, and get the real design resistance to Eurocode 3 and AISC 360 — for any section — verified against the live engine.",
    outcomes: ["Calculate the Euler critical load", "Define and interpret slenderness ratio", "Compute the EC3 design resistance N_b,Rd and the AISC design strength φ_c·P_n", "Read the slenderness curve and solve for the maximum length"],
    lessons: [
      {
        id: "euler-buckling",
        title: "Elastic (Euler) buckling",
        minutes: 10,
        summary: "Derive the critical load at which an ideal column suddenly becomes unstable.",
        objectives: ["Explain why buckling is a stability problem, not a strength problem", "Calculate P_cr from geometry and material"],
        blocks: [
          { kind: "prose", text: "A slender column under axial load does not crush like a short stocky column. Instead, it suddenly bows sideways — it **buckles**. The load at which this instability occurs is the **critical load** P_cr, predicted by Euler's formula." },
          { kind: "math", latex: "P_{\\text{cr}} = \\dfrac{\\pi^2\\,E\\,I}{(K\\,L)^2}", caption: "Euler formula: critical buckling load depends on stiffness (E·I) and effective length (K·L)." },
          { kind: "params", title: "Buckling parameters", parameters: [
            { symbol: "E", name: "Elastic modulus (steel or concrete)", role: "given", unit: "GPa" },
            { symbol: "I", name: "Second moment of area", role: "given", unit: "mm⁴" },
            { symbol: "L", name: "Unsupported length", role: "given", unit: "mm" },
            { symbol: "K", name: "Effective length factor (end conditions)", role: "given", unit: "—" },
          ] },
          { kind: "callout", tone: "note", title: "Effective length K·L", text: "The effective length depends on how the column ends are supported. Fixed–fixed (K = 0.5), pin–pin (K = 1.0), and cantilever (K = 2.0) give very different critical loads for the same length." },
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "The live column-buckling result shows the critical load for a given geometry and material, cross-checkable by hand calculation." },
        ],
      },
      {
        id: "slenderness-limits",
        title: "Slenderness ratio and practical limits",
        minutes: 10,
        summary: "Understand why thin, tall columns are vulnerable and when buckling dominates over crushing.",
        objectives: ["Define slenderness ratio λ", "Interpret limits on λ for different materials and conditions"],
        blocks: [
          { kind: "prose", text: "The **slenderness ratio** λ = (K·L)/r compares the effective length to the radius of gyration r = √(I/A). A large λ means the column is slender and buckling governs; a small λ means crushing governs." },
          { kind: "math", latex: "\\lambda = \\dfrac{K\\,L}{r}, \\quad r = \\sqrt{\\dfrac{I}{A}}", caption: "Slenderness ratio: effective length ÷ radius of gyration." },
          { kind: "callout", tone: "warn", title: "Limits vary by code", text: "Different design standards set maximum slenderness ratios — e.g., λ ≤ 250 for steel member, λ ≤ 15 for concrete. Exceeding these requires special justification." },
          { kind: "prose", text: "The transition from crushing (low λ) to buckling (high λ) is a continuum. Modern codes use interaction formulas that blend both modes smoothly." },
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "Use the live result to see slenderness calculated and evaluated against practical limits." },
        ],
      },
      {
        id: "buckling-in-design",
        title: "Buckling checks in design workflows",
        minutes: 9,
        summary: "Integrate buckling checks into a practical design procedure.",
        objectives: ["Follow the buckling check sequence", "Revise a column when buckling ratio is inadequate"],
        blocks: [
          { kind: "prose", text: "A column design requires two checks: (1) **strength check** — axial load ≤ material capacity, and (2) **buckling check** — axial load ≤ P_cr (or load ≤ reduced capacity for slenderness). Both must pass." },
          { kind: "math", latex: "P_{\\text{applied}} \\leq \\min(P_{\\text{crush}}, P_{\\text{cr}})", caption: "Capacity must satisfy both crushing and buckling." },
          { kind: "callout", tone: "note", title: "Iteration", text: "If buckling governs, increase the section size (larger I), reduce effective length (better end conditions), or switch materials (higher E). Then recalculate." },
          { kind: "prose", text: "The Euler load is the ideal ceiling. The real **design resistance** — the next lesson — reduces it for imperfections and yielding via a code buckling curve. That reduced capacity, not P_cr, is what the applied load is checked against in practice." },
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "The live engine result shows the effective length, slenderness and Euler critical load; the design-resistance reduction is applied in the next lesson." },
        ],
      },
      {
        id: "code-resistance",
        title: "Any section, real code resistance (EC3 & AISC)",
        minutes: 12,
        summary: "Turn the ideal Euler load into a real design resistance to Eurocode 3 and AISC 360, for any section shape.",
        objectives: ["Compute the EC3 reduction χ and design resistance N_b,Rd", "Compute the AISC critical stress F_cr and design strength φ_c·P_n", "Read the slenderness curve"],
        blocks: [
          { kind: "prose", text: "Real columns never reach the Euler load — initial crookedness, residual stresses and eccentric load make them buckle sooner. Design codes capture this with a **reduction curve** that drops the squash load A·f_y down to a design resistance, using the non-dimensional slenderness λ̄ = √(A·f_y/N_cr)." },
          { kind: "math", latex: "\\bar\\lambda = \\sqrt{\\dfrac{A f_y}{N_{cr}}}, \\quad \\chi = \\dfrac{1}{\\Phi + \\sqrt{\\Phi^{2} - \\bar\\lambda^{2}}} \\le 1, \\quad N_{b,Rd} = \\dfrac{\\chi\\,A\\,f_y}{\\gamma_{M1}}", caption: "Eurocode 3 §6.3.1: the reduction factor χ from the buckling curve, and the design buckling resistance." },
          { kind: "callout", tone: "define", title: "Buckling curves a0–d", text: "The imperfection factor α (0.13 / 0.21 / 0.34 / 0.49 / 0.76 for curves a0 / a / b / c / d) is chosen from the section type and buckling axis. A worse curve (higher α) means a lower χ." },
          { kind: "worked", example: COLUMN_BUCKLING_EC3_EXAMPLE, note: "The same 100×100 steel column to EC3, curve c: λ̄ = 1.227, χ = 0.4213, so N_b,Rd = 1158.46 kN — only 63 % of the ideal Euler load of 1827.70 kN." },
          { kind: "prose", text: "AISC 360 §E3 does the same thing in stress. The elastic stress F_e = π²E/(L_e/r)² is compared with the limit 4.71√(E/F_y): a stockier column (below the limit) is **inelastic**, F_cr = 0.658^(F_y/F_e)·F_y; a more slender one is **elastic**, F_cr = 0.877·F_e. The LRFD design strength is φ_c·P_n with φ_c = 0.90." },
          { kind: "math", latex: "F_{cr} = \\begin{cases} 0.658^{\\,F_y/F_e}\\,F_y & L_e/r \\le 4.71\\sqrt{E/F_y} \\\\ 0.877\\,F_e & \\text{otherwise}\\end{cases}, \\quad \\phi_c P_n = 0.90\\,F_{cr} A_g", caption: "AISC 360 §E3: the inelastic/elastic split for the critical stress, and the LRFD design strength." },
          { kind: "worked", example: COLUMN_BUCKLING_AISC_EXAMPLE, note: "The same column to AISC: λ = 103.92 ≤ 127.02, so the inelastic branch gives F_cr = 146.50 MPa and φ_c·P_n = 1318.48 kN — sitting between the Euler ideal and the EC3 resistance." },
          { kind: "prose", text: "The slenderness curve ties it together: the Euler branch χ = 1/λ̄² is the ceiling, the flat χ = 1 is the squash cap, and the code curve runs below both. The engine also inverts the whole calculation — give a target load and it returns the longest column that carries it." },
        ],
      },
    ],
    quiz: [
      { id: "cb-stability", topic: "euler-buckling", core: true, prompt: "Column buckling is best described as a:", choices: ["Crushing failure", "Stability problem (sudden sideways bowing)", "Material problem", "Fatigue problem"], answer: 1, points: 20, explanation: "Buckling is a stability instability — the column suddenly bows, not a gradual material failure." },
      { id: "cb-pcr", topic: "euler-buckling", prompt: "In Euler's formula P_cr = π²·E·I/(K·L)², which term represents material stiffness?", choices: ["K·L", "E·I", "π²", "A"], answer: 1, points: 20, explanation: "E (elastic modulus) and I (second moment of area) together form the bending stiffness E·I." },
      { id: "cb-lambda", topic: "slenderness-limits", core: true, prompt: "Slenderness ratio λ increases when:", choices: ["Length increases and radius of gyration decreases", "The column becomes shorter", "The load increases", "The concrete cure time extends"], answer: 0, points: 20, explanation: "λ = (K·L)/r, so λ increases with length and decreases with section size (which increases r)." },
      { id: "cb-modes", topic: "slenderness-limits", prompt: "A column with λ = 20 is governed by:", choices: ["Buckling only", "Crushing only", "Both crushing and buckling (interaction)", "Neither"], answer: 1, points: 20, explanation: "Low slenderness means the column is stocky; crushing (strength) limits capacity, buckling is not critical." },
      { id: "cb-check", topic: "buckling-in-design", core: true, prompt: "If a column fails the buckling check (load > P_cr), the best remedy is:", choices: ["Accept the load anyway", "Increase the section size or improve end conditions", "Reduce the material strength", "Test in the field"], answer: 1, points: 20, explanation: "Increasing section size (larger I or radius of gyration) or reducing effective length (K·L) raises the critical load." },
      { id: "cb-both", topic: "buckling-in-design", prompt: "A column design must satisfy:", choices: ["Only the strength check", "Only the buckling check", "Both strength and buckling checks", "Neither"], answer: 2, points: 20, explanation: "Both checks must pass. The applied load must not exceed the material capacity AND must not exceed the buckling resistance." },
      { id: "cb-chi", topic: "code-resistance", core: true, prompt: "In Eurocode 3, the reduction factor χ:", choices: ["Increases the Euler load above the ideal value", "Reduces the squash load A·f_y to a real design resistance (χ ≤ 1)", "Equals the slenderness ratio", "Is always exactly 1.0"], answer: 1, points: 20, explanation: "χ ≤ 1 folds imperfections and yielding into N_b,Rd = χ·A·f_y/γ_M1, always below the ideal capacity." },
      { id: "cb-lambdabar", topic: "code-resistance", prompt: "The non-dimensional slenderness λ̄ is defined as:", choices: ["L_e/r", "√(A·f_y/N_cr)", "π√(E/f_y)", "K·L"], answer: 1, points: 20, explanation: "λ̄ = √(A·f_y/N_cr) compares the squash load to the Euler load; it sets where the column sits on the buckling curve." },
      { id: "cb-aisc", topic: "code-resistance", core: true, prompt: "In AISC 360 §E3, a column with L_e/r ≤ 4.71√(E/F_y) is:", choices: ["Elastic — F_cr = 0.877·F_e", "Inelastic — F_cr = 0.658^(F_y/F_e)·F_y", "Exempt from any buckling check", "Always tension-controlled"], answer: 1, points: 20, explanation: "Below the limit the column is stocky enough to buckle inelastically, so the 0.658^… branch applies; above it, the elastic 0.877·F_e branch governs." },
      { id: "cb-maxlen", topic: "code-resistance", prompt: "Solving for the maximum length asks:", choices: ["The shortest column that fails", "The longest column that still carries a target load", "The load at a fixed length", "The radius of gyration"], answer: 1, points: 20, explanation: "The max-length inverse finds the longest column whose capacity still meets the target load — closed-form for Euler, iterative for the code curves." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "rc-beam-shear",
    title: "RC beam shear (Eurocode 2 & ACI 318)",
    level: "Advanced",
    domain: "Structural",
    icon: "cube",
    summary: "Size the shear links of a reinforced-concrete beam, or check the shear resistance of a given section — by Eurocode 2's variable-strut-inclination truss or ACI 318's V_c + V_s, for any section — grounded in the live engine.",
    outcomes: [
      "Explain shear as an internal strut-and-tie truss",
      "Design the links for a given shear, or check the resistance of a section with given links",
      "Apply the EC2 variable-strut method and recognise the web-crushing limit",
      "Compare an EC2 link design with the ACI 318 V_c + V_s result on the same section",
    ],
    lessons: [
      {
        id: "shear-truss",
        title: "Shear as a strut-and-tie truss",
        minutes: 10,
        summary: "See how a cracked beam carries shear as an internal truss of concrete struts and steel ties.",
        objectives: ["Identify the chords, struts and ties of the shear truss", "Explain why vertical links are needed once the concrete cracks diagonally"],
        blocks: [
          { kind: "prose", text: "Once a beam cracks diagonally it no longer carries shear as a solid body. It becomes an internal **truss**: the concrete near the top is the compression chord, the longitudinal tension steel is the bottom chord, the concrete between the diagonal cracks forms inclined **struts**, and the vertical shear links are the **ties** that hang the load between the chords." },
          { kind: "params", title: "Shear truss geometry", parameters: [
            { symbol: "b_w", name: "Web width (shear-carrying)", role: "given", unit: "mm" },
            { symbol: "d", name: "Effective depth to tension steel", role: "given", unit: "mm" },
            { symbol: "z", name: "Lever arm for shear (≈ 0.9d)", role: "derived", unit: "mm" },
            { symbol: "\\theta", name: "Strut inclination", role: "derived", unit: "°" },
            { symbol: "A_{sw}, s", name: "Link area per set & spacing", role: "given", unit: "mm², mm" },
          ] },
          { kind: "math", latex: "V_{Rd,s} = \\dfrac{A_{sw}}{s}\\,z\\,f_{ywd}\\,\\cot\\theta", caption: "The links act as the ties: the shear they carry rises with their intensity A_sw/s, the lever arm z and how many cracks each set crosses (cot θ)." },
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "The live shear result shows the truss geometry and the link intensity for a 300 × 500 C30 section under V_Ed = 400 kN — the same strut-and-tie model drawn in the figure." },
        ],
      },
      {
        id: "ec2-variable-strut",
        title: "The EC2 variable-strut method",
        minutes: 11,
        summary: "Choose the strut angle to minimise the links, and stop at the web-crushing limit.",
        objectives: ["Explain why a flatter strut needs fewer links", "Compute V_Rd,max and recognise when the web crushes"],
        blocks: [
          { kind: "prose", text: "Eurocode 2 (§6.2.3) lets you **choose** the strut angle θ between 21.8° and 45° (1.0 ≤ cot θ ≤ 2.5). A flatter strut (larger cot θ) crosses more links, so each set shares less of the shear and less steel is needed — but only up to the point where the concrete struts crush. Design therefore uses the flattest strut θ = 21.8° whenever the web-crushing limit allows, and steepens θ only as the demand approaches that limit." },
          { kind: "math", latex: "V_{Rd,max} = \\dfrac{\\alpha_{cw}\\,b_w\\,z\\,\\nu_1\\,f_{cd}}{\\cot\\theta + \\tan\\theta}, \\qquad \\dfrac{A_{sw}}{s} = \\dfrac{V_{Ed}}{z\\,f_{ywd}\\,\\cot\\theta}", caption: "The web-crushing (strut) limit, and the required link intensity once θ is fixed; ν₁ = 0.6(1 − f_ck/250)." },
          { kind: "callout", tone: "warn", title: "The web can crush", text: "If V_Ed exceeds V_Rd,max even at θ = 45°, the concrete struts crush before the links can yield. No amount of shear reinforcement helps — the section must be enlarged or the concrete strengthened. The engine reports this honestly rather than returning an unattainable spacing." },
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "V_Rd,max at cot θ = 2.5 is 491.6 kN ≥ V_Ed = 400 kN, so the flattest strut θ = 21.8° is used and A_sw/s = 0.8178 mm²/mm — above the code minimum, and comfortably below the crushing ceiling." },
        ],
      },
      {
        id: "capacity-and-aci",
        title: "Checking a section, and the ACI 318 approach",
        minutes: 12,
        summary: "Reverse the question to check a given section, then compare the EC2 truss with ACI's V_c + V_s split on the same beam.",
        objectives: [
          "Check the shear resistance of a section with given links (the inverse problem)",
          "Split the ACI resistance into the concrete V_c and stirrup V_s contributions",
          "Compare an EC2 link design with the ACI 318 result on the identical section",
        ],
        blocks: [
          { kind: "prose", text: "**Analysis** reverses the design question: the links are given and the resistance is the unknown. The links act as ties (resistance V_Rd,s) while the web concrete forms the struts (crushing limit V_Rd,max); the shear resistance is the smaller of the two. If the links govern the section is under-reinforced in shear and can be strengthened; if the web-crushing limit governs the section is at its concrete ceiling." },
          { kind: "math", latex: "V_{Rd} = \\min\\!\\big(V_{Rd,s},\\; V_{Rd,max}\\big)", caption: "The shear resistance is the lesser of the link-tie resistance and the web-crushing limit." },
          { kind: "worked", example: RC_BEAM_SHEAR_CAPACITY_EXAMPLE, note: "The inverse of the design example on the same 300 × 500 C30 section: links A_sw = 157 mm² at s = 200 mm give V_Rd,s = 383.99 kN, which governs over V_Rd,max = 491.56 kN, so V_Rd = 383.99 kN." },
          { kind: "prose", text: "**ACI 318** (§22.5) fixes the strut at 45° and splits the resistance into a concrete contribution V_c and a stirrup contribution V_s, reducing the nominal total by φ = 0.75. The concrete carries V_c = 0.17·λ·√f′_c·b_w·d; the stirrups make up the balance V_s = V_u/φ − V_c, giving A_v/s = V_s/(f_yt·d). V_s is capped at 0.66√f′_c·b_w·d — ACI's equivalent of the web-crushing limit." },
          { kind: "math", latex: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d, \\qquad V_s = \\dfrac{V_u}{\\phi} - V_c, \\qquad \\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}", caption: "ACI 318 §22.5: the concrete contribution, the required stirrup shear and the stirrup intensity." },
          { kind: "worked", example: RC_BEAM_SHEAR_ACI_EXAMPLE, note: "The same 300 × 500 section under V_u = 400 kN to ACI: V_c = 139.67 kN, V_s = 393.66 kN, A_v/s = 1.5747 mm²/mm — nearly double the EC2 A_sw/s = 0.8178 on the identical section, because ACI's fixed 45° strut crosses fewer links than EC2's flat 21.8° strut." },
        ],
      },
    ],
    quiz: [
      { id: "sh-truss", topic: "shear-truss", core: true, prompt: "In the shear truss model of a cracked beam, the vertical links act as the:", choices: ["Compression chord", "Concrete struts", "Ties that hang the load between the chords", "Bottom tension chord"], answer: 2, points: 20, explanation: "The concrete forms the struts and the top/bottom chords; the vertical links are the ties carrying load between them." },
      { id: "sh-linkforce", topic: "shear-truss", prompt: "In V_Rd,s = (A_sw/s)·z·f_ywd·cot θ, increasing the link spacing s:", choices: ["Increases the shear carried by the links", "Decreases the shear carried by the links", "Has no effect", "Changes the strut angle"], answer: 1, points: 20, explanation: "A larger spacing s lowers the intensity A_sw/s, so the links carry less shear — closer links carry more." },
      { id: "sh-theta", topic: "ec2-variable-strut", core: true, prompt: "In the EC2 variable-strut method, choosing a flatter strut (θ = 21.8°, cot θ = 2.5) instead of θ = 45°:", choices: ["Requires more links", "Requires fewer links (each set crosses more cracks)", "Crushes the concrete immediately", "Is not permitted"], answer: 1, points: 20, explanation: "A flatter strut crosses more links, so each shares less shear and less steel is needed — provided the web-crushing limit V_Rd,max is not exceeded." },
      { id: "sh-crush", topic: "ec2-variable-strut", prompt: "If V_Ed exceeds V_Rd,max even at θ = 45°, the correct action is:", choices: ["Add more links", "Reduce the link spacing to zero", "Enlarge the section or strengthen the concrete", "Ignore the limit"], answer: 2, points: 20, explanation: "V_Rd,max is the web-crushing limit — the struts crush before the links can yield. More links do not help; the section or concrete must change." },
      { id: "sh-govern", topic: "capacity-and-aci", core: true, prompt: "When checking a section, the shear resistance V_Rd is taken as:", choices: ["The larger of V_Rd,s and V_Rd,max", "The smaller of V_Rd,s (links) and V_Rd,max (web crushing)", "Always V_Rd,max", "The sum of the two"], answer: 1, points: 20, explanation: "V_Rd = min(V_Rd,s, V_Rd,max): the section fails at whichever comes first — the links yielding or the web crushing." },
      { id: "sh-aci-split", topic: "capacity-and-aci", core: true, prompt: "ACI 318 splits the shear resistance into:", choices: ["Only a stirrup term", "A concrete contribution V_c plus a stirrup contribution V_s", "Only a concrete term", "A moment and an axial term"], answer: 1, points: 20, explanation: "ACI uses V_n = V_c + V_s with a fixed 45° strut, then applies φ = 0.75 — unlike EC2, which assigns all shear to the truss and varies θ." },
      { id: "sh-code-compare", topic: "capacity-and-aci", prompt: "On the identical section and shear, EC2 typically needs fewer links than ACI 318 because:", choices: ["EC2 ignores the concrete", "EC2's flatter strut (down to 21.8°) crosses more links than ACI's fixed 45°", "ACI uses a higher steel strength", "EC2 uses a larger φ factor"], answer: 1, points: 20, explanation: "EC2's variable strut can flatten to 21.8°, so each link set crosses more cracks; ACI fixes the strut at 45°, so its links each carry more and more steel is required." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "rc-column",
    title: "RC column design (N–M interaction)",
    level: "Advanced",
    domain: "Structural",
    icon: "cube",
    summary: "Build the axial–moment interaction diagram of a short reinforced-concrete column from strain compatibility, find the moment capacity at a given axial load, and check a demand point against the envelope — for a rectangular or circular section by Eurocode 2 or ACI 318, grounded in the live engine.",
    outcomes: [
      "Explain why a column's strength is an interaction diagram, not a single number",
      "Locate the four anchor points — squash load, balanced point, pure bending and pure tension",
      "Find the moment capacity M_Rd at a given axial load, or check a demand pair (N_Ed, M_Ed)",
      "Compare the EC2 rectangular stress block with the ACI 318 Whitney block and φ factor",
    ],
    lessons: [
      {
        id: "why-interaction",
        title: "Why a column has an interaction diagram",
        minutes: 10,
        summary: "See why axial load and moment cannot be checked separately, and how the (N, M) envelope is built.",
        objectives: ["Explain the coupling between axial load and moment", "Read a demand point against the interaction envelope"],
        blocks: [
          { kind: "prose", text: "A beam has one bending capacity; a column does not. Adding axial compression first **helps** — it closes the tension crack and lets the section carry more moment — until the concrete reaches its crushing strain, after which more axial load **reduces** the moment it can also carry. The full strength is therefore a curve in the (N, M) plane, the **interaction diagram**, and a demand point (N_Ed, M_Ed) is safe only when it falls inside that envelope." },
          { kind: "prose", text: "Every point on the curve is a different **neutral-axis depth c**, found from the same rule as a beam: plane sections stay plane, the concrete crushes at its ultimate strain ε_cu, and the steel is elastic–perfectly-plastic to ±f_yd. Sweeping c from a fully-cracked tension state to full compression traces the whole envelope." },
          { kind: "params", title: "Interaction parameters", parameters: [
            { symbol: "N_{Ed}", name: "Factored axial load", role: "given", unit: "kN" },
            { symbol: "M_{Ed}", name: "Factored moment (check mode)", role: "given", unit: "kN·m" },
            { symbol: "c", name: "Neutral-axis depth", role: "derived", unit: "mm" },
            { symbol: "\\varepsilon_{cu}", name: "Ultimate concrete strain", role: "derived", unit: "—" },
            { symbol: "M_{Rd}", name: "Moment capacity at N_Ed", role: "derived", unit: "kN·m" },
          ] },
          { kind: "worked", example: RC_COLUMN_EXAMPLE, note: "The live rc_column result builds the whole envelope for a 300 × 500 mm EC2 column and returns the moment capacity at the axial demand — every anchor and the neutral-axis depth shown and cross-checkable." },
        ],
      },
      {
        id: "anchor-points",
        title: "The four anchor points",
        minutes: 10,
        summary: "Pin down the envelope with the squash load, balanced point, pure bending and pure tension — no iteration needed.",
        objectives: ["Compute the squash load N₀ and pure-tension anchor N_t", "Locate the balanced point and explain compression- vs tension-controlled failure"],
        blocks: [
          { kind: "prose", text: "The whole envelope is pinned down by four points that need no iteration. The **squash load** N₀ is the pure axial capacity — the entire concrete and all the steel in compression. The **pure-tension** capacity N_t is all the steel yielding in tension with the concrete cracked out. Between them, the **balanced point** is where the extreme tension steel just reaches yield as the concrete crushes, and **pure bending** M₀ is the moment when the net axial force is zero." },
          { kind: "math", latex: "N_0 = \\sigma(A_g - A_{st}) + f_{yd}A_{st}, \\quad N_t = -f_{yd}A_{st}, \\quad c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu} + \\varepsilon_y}\\,d", caption: "Squash load, pure-tension anchor, and the balanced neutral-axis depth (ε_y = f_yd/E_s)." },
          { kind: "callout", tone: "warn", title: "Compression- vs tension-controlled", text: "Above the balanced point (N > N_bal) the concrete crushes before the steel yields — a brittle, compression-controlled failure. Below it the steel yields first, giving warning by deflection and cracking. Codes reward the ductile region, ACI 318 by raising φ from 0.65 toward 0.90 as the net tensile strain grows." },
          { kind: "worked", example: RC_COLUMN_EXAMPLE, note: "The result reports N₀ = 3778.3 kN, N_t = −1278.3 kN and the balanced point at c = 277.59 mm — here the axial demand N_Ed = 1107.57 kN lands exactly on the balanced nose, so the moment capacity equals the balanced moment M_bal = 408.0 kN·m." },
        ],
      },
      {
        id: "codes-and-sections",
        title: "EC2, ACI 318 and any section",
        minutes: 12,
        summary: "Compare the EC2 rectangular block with the ACI Whitney block, and generalise to rectangular or circular sections.",
        objectives: ["State the EC2 and ACI concrete stress blocks and design strengths", "Solve for the moment capacity or check a utilisation, for a rectangular or circular section"],
        blocks: [
          { kind: "prose", text: "Eurocode 2 models the compression zone as a rectangular block of depth λ·c at a uniform stress η·f_cd, with f_cd = α_cc·f_ck/γ_c (α_cc = 0.85, γ_c = 1.5), f_yd = f_yk/γ_s (γ_s = 1.15) and ε_cu = 0.0035 up to C50/60. Summing the block and every reinforcement layer at its own strain gives N(c) and M(c) for any neutral-axis depth." },
          { kind: "math", latex: "f_{cd} = \\dfrac{\\alpha_{cc} f_{ck}}{\\gamma_c}, \\quad f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}, \\quad \\text{block: depth } \\lambda c \\text{ at } \\eta f_{cd}, \\;\\; \\varepsilon_{cu} = 0.0035", caption: "EC2 §3.1.7 design strengths and the rectangular stress-block geometry." },
          { kind: "prose", text: "ACI 318 uses the equivalent rectangular (Whitney) block: stress 0.85·f'_c over a depth a = β₁·c, with β₁ = 0.85 for f'_c ≤ 28 MPa (reducing by 0.05 per 7 MPa above, floor 0.65) and ε_cu = 0.003. The nominal capacity is reduced by φ, which rises from 0.65 (compression-controlled) to 0.90 (tension-controlled), and a tied column's axial strength is capped at 0.80·φ·P₀." },
          { kind: "math", latex: "\\sigma = 0.85\\,f'_c, \\quad a = \\beta_1 c, \\quad \\varepsilon_{cu} = 0.003, \\quad \\phi P_n \\le 0.80\\,\\phi P_0 \\;(\\text{tied})", caption: "ACI 318 §22.2 / §22.4: the Whitney block, its depth factor, and the tied-column axial cap." },
          { kind: "callout", tone: "define", title: "Any section, either question", text: "A rectangular column takes b × h with steel per face; a circular column takes the diameter D with n bars on a ring. And one machine answers two questions — solve for the moment capacity M_Rd at a given N_Ed, or check a demand pair (N_Ed, M_Ed) and report util = M_Ed/M_Rd ≤ 1." },
          { kind: "figure", title: "N–M interaction diagram", caption: "The interaction envelope for the worked EC2 column, from pure tension through pure bending and the balanced point to the squash load, with the demand point marked on the balanced nose.", plot: RC_COLUMN_EXAMPLE.plot as PlotSpec },
        ],
      },
    ],
    quiz: [
      { id: "rcc-envelope", topic: "why-interaction", core: true, prompt: "A short column's strength is best described as:", choices: ["A single axial capacity", "A single moment capacity", "An interaction envelope of (N, M) pairs", "Independent of the moment"], answer: 2, points: 20, explanation: "Axial load and moment are coupled — the strength is a curve in the (N, M) plane, and a demand point is safe only inside that envelope." },
      { id: "rcc-coupling", topic: "why-interaction", prompt: "Adding a moderate axial compression to a column section:", choices: ["Always reduces the moment it can carry", "First increases the moment capacity, then reduces it past the balanced point", "Has no effect on moment capacity", "Removes the need for reinforcement"], answer: 1, points: 20, explanation: "Compression first closes the tension crack and raises moment capacity; beyond the balanced point extra axial load reduces the moment the section can also carry." },
      { id: "rcc-c", topic: "why-interaction", prompt: "Each point on the interaction diagram corresponds to a different:", choices: ["Concrete grade", "Neutral-axis depth c", "Column length", "Load factor"], answer: 1, points: 20, explanation: "Sweeping the neutral-axis depth c through strain compatibility traces the whole envelope; each c gives one compatible (N, M) pair." },
      { id: "rcc-squash", topic: "anchor-points", core: true, prompt: "The squash load N₀ is:", choices: ["The pure-bending moment", "The pure axial capacity — all concrete and steel in compression", "The load at first cracking", "Always negative"], answer: 1, points: 20, explanation: "N₀ = σ(A_g − A_st) + f_yd·A_st is the capacity with zero moment, the top anchor of the diagram." },
      { id: "rcc-balanced", topic: "anchor-points", core: true, prompt: "At the balanced point:", choices: ["The column carries no axial load", "The extreme tension steel yields just as the concrete crushes", "The moment is zero", "The concrete is uncracked"], answer: 1, points: 20, explanation: "The balanced point is the transition where the extreme tension steel reaches yield exactly as the concrete reaches ε_cu — separating compression- and tension-controlled behaviour." },
      { id: "rcc-controlled", topic: "anchor-points", prompt: "A column loaded above the balanced point (N > N_bal) fails in a:", choices: ["Ductile, tension-controlled way", "Brittle, compression-controlled way (concrete crushes first)", "Way that needs no design check", "Pure shear mode"], answer: 1, points: 20, explanation: "Above the balanced point the concrete crushes before the steel yields — a brittle, compression-controlled failure with little warning." },
      { id: "rcc-blocks", topic: "codes-and-sections", core: true, prompt: "The EC2 rectangular block and the ACI 318 Whitney block are both:", choices: ["Exact stress distributions", "Simplified equivalent compression blocks that give the same resultant force and lever arm", "Only valid for circular sections", "Identical in depth and stress"], answer: 1, points: 20, explanation: "Both replace the true parabolic concrete stress with an equivalent rectangle (λc at η·f_cd for EC2; β₁c at 0.85f'_c for ACI) chosen to match the compression resultant and its position." },
      { id: "rcc-phi", topic: "codes-and-sections", prompt: "In ACI 318, the strength-reduction factor φ for a column:", choices: ["Is fixed at 1.0", "Rises from 0.65 (compression-controlled) toward 0.90 (tension-controlled)", "Falls as the section becomes more ductile", "Applies only to the axial load"], answer: 1, points: 20, explanation: "φ rewards ductility — 0.65 for compression-controlled sections rising to 0.90 once the section is tension-controlled." },
      { id: "rcc-check", topic: "codes-and-sections", prompt: "Checking a demand pair (N_Ed, M_Ed) means:", choices: ["Confirming N_Ed = N₀", "Finding M_Rd at that N_Ed and confirming M_Ed/M_Rd ≤ 1", "Ignoring the axial load", "Testing the column in the lab"], answer: 1, points: 20, explanation: "The check finds the moment capacity M_Rd at the given axial load and reports the utilisation util = M_Ed/M_Rd; the point is inside the envelope when util ≤ 1." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "traverse-surveying",
    title: "Traverse surveying and adjustment",
    level: "Intermediate",
    domain: "Surveying",
    icon: "folder",
    summary: "Measure a closed traverse loop, calculate closure error, apply the Bowditch correction, and compute coordinates — verified against the live engine.",
    outcomes: ["Understand closed-loop traverse methodology", "Calculate and distribute closure error", "Compute final coordinates and enclosed area"],
    lessons: [
      {
        id: "traverse-closure",
        title: "Closed traverse and closure error",
        minutes: 10,
        summary: "Measure angles and distances around a closed loop; identify why the loop does not close perfectly.",
        objectives: ["Explain the sources of traverse error", "Calculate angular and linear closure"],
        blocks: [
          { kind: "prose", text: "A **closed traverse** returns to its starting point. In theory, the sum of interior angles should equal (n−2)×180°, and the sum of (east, north) components should be zero. In practice, measurement errors cause small **closure errors** in both angle and position." },
          { kind: "math", latex: "\\text{Angular misclosure} = \\sum \\text{angles} - (n-2)\\times 180°", caption: "The sum of interior angles should equal this geometric total." },
          { kind: "math", latex: "\\text{Linear misclosure} = \\sqrt{(\\Sigma E)^2 + (\\Sigma N)^2}", caption: "East and north components should each sum to zero; their residuals define the closing error." },
          { kind: "callout", tone: "note", title: "Acceptable tolerances", text: "Traverse standards set limits (e.g., angular: 30\" √n, linear: 1:5000 relative accuracy). Closure within tolerance means the traverse is valid for adjustment." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The live traverse result shows the measured angles, calculated closure errors, and whether they fall within specified limits." },
        ],
      },
      {
        id: "bowditch-adjustment",
        title: "Bowditch and transit rule adjustments",
        minutes: 10,
        summary: "Distribute closure errors back to the measured values using standard proportional methods.",
        objectives: ["Apply Bowditch rule (proportional to traverse length)", "Understand when transit rule (proportional to coordinates) is preferred"],
        blocks: [
          { kind: "prose", text: "The **Bowditch rule** (most common) assumes errors are random and proportional to distance traversed. Each leg's error correction is (leg length / total perimeter) × total misclosure." },
          { kind: "math", latex: "\\text{Correction to leg } i = -\\dfrac{\\ell_i}{\\ell_{\\text{total}}} \\times \\text{misclosure}", caption: "Bowditch rule: distribute total error proportionally to segment length." },
          { kind: "callout", tone: "define", title: "Transit rule", text: "The transit rule corrects based on the latitude and departure (projected coordinates) rather than measured length. It assumes systematic directional bias." },
          { kind: "prose", text: "After corrections are applied, coordinates are recomputed from the adjusted leg lengths and angles, ensuring the loop closes exactly." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The live Bowditch result shows the corrections applied to each leg and the final adjusted coordinates." },
        ],
      },
      {
        id: "coordinates-area",
        title: "Coordinates and enclosed area",
        minutes: 9,
        summary: "Transform traverse data into a coordinate list and calculate the enclosed area using the shoelace formula.",
        objectives: ["Accumulate latitudes and departures into northing and easting", "Apply the shoelace (coordinate) method for area"],
        blocks: [
          { kind: "prose", text: "From adjusted leg lengths and bearings, each leg's **latitude** (north component) and **departure** (east component) are computed. Accumulated from the starting point, these give coordinates for each traverse vertex." },
          { kind: "math", latex: "\\text{Area} = \\frac{1}{2}\\left|\\sum_{i=1}^{n} (E_i\\,N_{i+1} - E_{i+1}\\,N_i)\\right|", caption: "Shoelace formula: area from the sequence of coordinates." },
          { kind: "callout", tone: "note", title: "Sign convention", text: "Traverse vertices traversed counterclockwise give positive area; clockwise give negative. Take the absolute value." },
          { kind: "prose", text: "The final report includes a coordinate table (latitudes, departures, cumulative northing/easting) and the enclosed area, ready for mapping or further design." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The live traverse result includes the full coordinate table and computed area, cross-checkable by hand." },
        ],
      },
    ],
    quiz: [
      { id: "ts-closure", topic: "traverse-closure", core: true, prompt: "A closed traverse's interior angles should sum to:", choices: ["180°", "360°", "(n−2)×180°", "(n+2)×180°"], answer: 2, points: 20, explanation: "For an n-sided polygon, the sum of interior angles is (n−2)×180°." },
      { id: "ts-linear", topic: "traverse-closure", prompt: "Linear misclosure is computed from:", choices: ["The sum of all measured distances", "The east and north components that fail to sum to zero", "The bearing differences", "The angular misclosure"], answer: 1, points: 20, explanation: "In a closed traverse, Σ East should be 0 and Σ North should be 0; their residuals define linear misclosure." },
      { id: "ts-bowditch", topic: "bowditch-adjustment", core: true, prompt: "Bowditch rule corrects each leg proportionally to:", choices: ["Its bearing", "Its length (as a fraction of total perimeter)", "The azimuth", "The latitude only"], answer: 1, points: 20, explanation: "Bowditch assumes errors are random; correction to each leg = (leg length / total perimeter) × total misclosure." },
      { id: "ts-transit", topic: "bowditch-adjustment", prompt: "The transit rule is preferred when:", choices: ["Distances are suspect", "Angles are suspect (systematic directional bias)", "No closure is expected", "The traverse is extremely short"], answer: 1, points: 20, explanation: "Transit rule corrects based on latitude/departure (projected coordinates), not distance — useful when angle measurement is less reliable." },
      { id: "ts-shoelace", topic: "coordinates-area", core: true, prompt: "The shoelace formula computes area from:", choices: ["Only the perimeter", "Only the coordinates", "The sum of all angles", "The distances alone"], answer: 1, points: 20, explanation: "Area = 0.5 × |Σ(E_i·N_{i+1} − E_{i+1}·N_i)| — a coordinate-based calculation." },
      { id: "ts-sign", topic: "coordinates-area", prompt: "If a traverse is traversed clockwise, the shoelace formula gives:", choices: ["Positive area", "Negative area (take absolute value for final result)", "Zero area", "Undefined"], answer: 1, points: 20, explanation: "Sign depends on traversal direction; always use the absolute value for the final enclosed area." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "horizontal-vertical-alignment",
    title: "Horizontal and vertical alignment",
    level: "Intermediate",
    domain: "Transportation",
    icon: "arrow-right",
    summary: "Design circular curves for horizontal alignment and parabolic curves for vertical alignment — verified against the live engine.",
    outcomes: ["Design circular horizontal curves with proper geometry", "Compute vertical parabolic curves and sight-distance checks", "Integrate superelevation and spiral transitions"],
    lessons: [
      {
        id: "circular-curves",
        title: "Circular curve geometry and setout",
        minutes: 10,
        summary: "Relate the curve radius to deflection angle and design radii for road speed and superelevation.",
        objectives: ["Calculate tangent, arc, and chord lengths", "Compute and setout deflection angles for curve staking"],
        blocks: [
          { kind: "prose", text: "A circular horizontal curve connects two straight-line tangents. The **curve radius** R is chosen to limit centripetal acceleration for the design speed. From R and the deflection angle Δ (the angle between the two tangents), all curve geometry follows." },
          { kind: "math", latex: "T = R\\,\\tan(\\Delta/2), \\quad L = \\dfrac{\\pi\\,R\\,\\Delta}{180°}, \\quad C = 2R\\,\\sin(\\Delta/2)", caption: "Tangent length T, arc length L, and chord length C in terms of radius R and deflection Δ." },
          { kind: "callout", tone: "note", title: "Superelevation", text: "Steeper curves and higher speeds require superelevation (banking) to help vehicles stay on the curve. Standard practice limits superelevation to 5–10% depending on climate." },
          { kind: "worked", example: CIRCULAR_CURVE_EXAMPLE, note: "The live circular-curve result shows the curve parameters, setout angles, and staking table for field implementation." },
        ],
      },
      {
        id: "vertical-curves-sight",
        title: "Vertical curves and sight distance",
        minutes: 11,
        summary: "Design parabolic vertical curves that meet sight-distance and comfort criteria.",
        objectives: ["Relate curve length to grade change and sight distance", "Check stopping and passing sight distances"],
        blocks: [
          { kind: "prose", text: "A **vertical curve** is a parabola that smoothly connects two grades. The curve length K (related to the change in grade Δg and required sight distance S) is chosen so that drivers can see far enough to stop safely." },
          { kind: "math", latex: "L = K\\,\\Delta g, \\quad K = \\dfrac{S^2}{2h}", caption: "Vertical curve length in terms of sight distance S and eye height h." },
          { kind: "callout", tone: "warn", title: "Minimum sight distance", text: "Stopping sight distance must be checked first; passing sight distance (where applicable) is much longer. Inadequate vertical-curve length creates a sag that blocks sight lines." },
          { kind: "worked", example: VERTICAL_CURVE_EXAMPLE, note: "The live vertical-curve result shows the parabolic profile, sight-distance check, and whether the design is safe." },
        ],
      },
      {
        id: "spiral-superelevation",
        title: "Spiral transitions and superelevation",
        minutes: 9,
        summary: "Understand why spirals are needed and how superelevation is ramped to avoid sudden lateral forces.",
        objectives: ["Explain the spiral transition principle", "Design a superelevation runoff"],
        blocks: [
          { kind: "prose", text: "An abrupt transition from a straight to a circular curve produces a sudden lateral acceleration — uncomfortable and potentially unsafe. A **spiral** (clothoid) transition gradually increases curvature from 0 (tangent) to the full circular radius, smoothing the transition." },
          { kind: "math", latex: "r\\,s = A^2", caption: "Clothoid spiral: radius times arc length equals constant A² (the spiral parameter)." },
          { kind: "callout", tone: "note", title: "Superelevation runoff", text: "The banking (superelevation) is ramped along the spiral length, increasing gradually from 0 on the tangent to full value on the circular curve. Standard practice limits the rate of change (e.g., 1% per station or 1% per 30 m)." },
          { kind: "prose", text: "Modern road standards often require spirals for safety and rider comfort; older standards sometimes omit them for simple low-speed curves." },
          { kind: "worked", example: CIRCULAR_CURVE_EXAMPLE, note: "The live result shows both the circular curve and any spiral transitions, with superelevation ramping shown along the alignment." },
        ],
      },
    ],
    quiz: [
      { id: "hva-tangent", topic: "circular-curves", core: true, prompt: "The tangent length T of a circular curve is:", choices: ["R × Δ", "R × tan(Δ/2)", "R × sin(Δ/2)", "R × Δ/180"], answer: 1, points: 20, explanation: "T is the distance from the deflection point (intersection of tangents) to the curve start, equal to R·tan(Δ/2)." },
      { id: "hva-arc", topic: "circular-curves", prompt: "For R = 500 m and Δ = 30°, the arc length L is approximately:", choices: ["262 m", "134 m", "866 m", "15 m"], answer: 0, points: 20, explanation: "L = π·R·Δ/180° = π·500·30/180 ≈ 262 m." },
      { id: "hva-vcurve", topic: "vertical-curves-sight", core: true, prompt: "A vertical curve's length is primarily driven by:", choices: ["The speed limit", "The required sight distance", "The time of day", "The season"], answer: 1, points: 20, explanation: "Sight distance determines the minimum curve length to ensure drivers can see obstacles and stop safely." },
      { id: "hva-ssd", topic: "vertical-curves-sight", prompt: "Stopping sight distance must be checked on:", choices: ["Horizontal curves only", "Vertical curves only", "Both horizontal and vertical curves", "Neither"], answer: 2, points: 20, explanation: "Both curve types must meet sight-distance requirements: horizontal curves use superelevation and road width; vertical curves use length." },
      { id: "hva-spiral", topic: "spiral-superelevation", core: true, prompt: "A spiral transition is used to:", choices: ["Reduce cost", "Gradually increase curvature and avoid sudden lateral acceleration", "Increase speed", "Eliminate superelevation"], answer: 1, points: 20, explanation: "A spiral gradually transitions from zero curvature (tangent) to full circular curvature, providing comfort and safety." },
      { id: "hva-super", topic: "spiral-superelevation", prompt: "Superelevation is ramped along the spiral to avoid:", choices: ["Vertical curves", "Sudden changes in lateral acceleration", "Horizontal visibility", "Pavement width"], answer: 1, points: 20, explanation: "The rate of superelevation change is limited (e.g., 1% per station) to keep centrifugal effects smooth and safe." },
    ],
    passPct: 70,
    status: "available",
  },
];

export const COURSES: Course[] = [MOHR_COULOMB, BEAM_STATICS, ...SOON];

/* ── Selectors ─────────────────────────────────────────────────────────────── */
export function getCourse(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}

export function getLesson(courseId: string, lessonId: string): Lesson | undefined {
  return getCourse(courseId)?.lessons.find((l) => l.id === lessonId);
}

/** Total points authored in a course's whole question bank. */
export function coursePoints(course: Course): number {
  return course.quiz.reduce((sum, q) => sum + q.points, 0);
}

/**
 * How many questions a test actually asks, derived from the bank's size so a
 * more substantial course (a bigger bank) asks more — bounded to [5, 10] and
 * never more than the bank holds. Deterministic, so the course overview can
 * promise exactly what a randomised attempt will ask (see lib/learn/quiz.ts).
 */
export function quizAskCount(bankLength: number): number {
  if (bankLength <= 0) return 0;
  const desired = Math.round(bankLength * 0.6);
  return Math.min(bankLength, Math.max(5, Math.min(10, desired)));
}

/** Points a test is worth = asked-count × per-question points. Banks use
 *  uniform points, so this matches every randomised attempt exactly. */
export function quizAskPoints(bank: QuizQuestion[]): number {
  if (bank.length === 0) return 0;
  return quizAskCount(bank.length) * bank[0].points;
}

export const LEVEL_VARIANT: Record<Level, "verified" | "info" | "assumption"> = {
  Beginner: "verified",
  Intermediate: "info",
  Advanced: "assumption",
};

/** Serializable, client-safe view of a course (no need to ship lesson blocks
 *  to catalog/overview client components). */
export type CourseMeta = {
  id: string;
  title: string;
  level: Level;
  domain: string;
  icon: IconName;
  summary: string;
  outcomes: string[];
  lessonCount: number;
  quizCount: number;
  totalPoints: number;
  passPct: number;
  status: "available" | "soon";
  lessons: { id: string; title: string; minutes: number; summary: string }[];
};

/**
 * A learner's progress in one course. The authoritative copy lives in the
 * `course_progress` table (keyed by user + learning-path); this is the
 * client-safe shape the Learn UI renders. `completedLessons` holds public
 * (per-course) lesson ids — the same ids the lesson URLs use.
 */
export type CourseProgress = {
  completedLessons: string[];
  bestScorePct: number | null;
  bestPoints: number;
  passed: boolean;
  attempts: number;
};

/** Zero state for a course the learner hasn't touched yet. */
export const EMPTY_PROGRESS: CourseProgress = {
  completedLessons: [],
  bestScorePct: null,
  bestPoints: 0,
  passed: false,
  attempts: 0,
};

export function courseMeta(course: Course): CourseMeta {
  return {
    id: course.id,
    title: course.title,
    level: course.level,
    domain: course.domain,
    icon: course.icon,
    summary: course.summary,
    outcomes: course.outcomes,
    lessonCount: course.lessons.length,
    quizCount: quizAskCount(course.quiz.length),
    totalPoints: quizAskPoints(course.quiz),
    passPct: course.passPct,
    status: course.status,
    lessons: course.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, summary: l.summary })),
  };
}
