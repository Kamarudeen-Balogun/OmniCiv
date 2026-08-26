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
 *  scoring is plain deterministic arithmetic (never the LLM). */
export type QuizQuestion = {
  id: string;
  prompt: string;
  promptMath?: string; // optional displayed equation shown with the prompt
  choices: string[];
  mathChoices?: boolean; // typeset each choice as math (formulas / symbols)
  answer: number; // index into `choices`
  points: number;
  explanation: string;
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
  quiz: [
    {
      id: "q1",
      prompt: "A point in a saturated soil has total normal stress σ = 250 kPa and pore water pressure u = 90 kPa. What is the effective normal stress σ′?",
      choices: ["160 kPa", "340 kPa", "90 kPa", "250 kPa"],
      answer: 0,
      points: 20,
      explanation: "σ′ = σ − u = 250 − 90 = 160 kPa. Effective stress is total minus pore pressure.",
    },
    {
      id: "q2",
      prompt: "A triaxial test fails at σ₃ = 200 kPa and σ₁ = 560 kPa. What is the radius t of its Mohr circle?",
      choices: ["180 kPa", "380 kPa", "360 kPa", "80 kPa"],
      answer: 0,
      points: 20,
      explanation: "t = (σ₁ − σ₃)/2 = (560 − 200)/2 = 180 kPa. The radius is half the deviator stress.",
    },
    {
      id: "q3",
      prompt: "For that same test (σ₃ = 200, σ₁ = 560 kPa), where does the circle centre s sit on the σ-axis?",
      choices: ["380 kPa", "180 kPa", "760 kPa", "280 kPa"],
      answer: 0,
      points: 20,
      explanation: "s = (σ₁ + σ₃)/2 = (560 + 200)/2 = 380 kPa. The centre is the mean of the principal stresses.",
    },
    {
      id: "q4",
      prompt: "A best-fit stress-point line has slope tan α = 0.412. What is the effective friction angle φ′?",
      choices: ["24.3°", "22.4°", "0.412°", "41.2°"],
      answer: 0,
      points: 20,
      explanation: "φ′ = arcsin(tan α) = arcsin(0.412) ≈ 24.3°, not the stress-point slope α = 22.4° itself.",
    },
    {
      id: "q5",
      prompt: "Which equation is the Mohr–Coulomb failure criterion?",
      choices: [
        "\\tau_f = c' + \\sigma'\\,\\tan\\varphi'",
        "\\tau_f = \\sigma' - u",
        "\\sigma' = c' + \\tau_f\\,\\tan\\varphi'",
        "\\tau_f = \\dfrac{\\sigma_1 + \\sigma_3}{2}",
      ],
      mathChoices: true,
      answer: 0,
      points: 20,
      explanation: "Shear strength grows linearly with effective normal stress: τ_f = c′ + σ′·tan φ′.",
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
  title: "Beam statics: reactions, SFD & BMD",
  level: "Intermediate",
  domain: "Structural",
  icon: "activity",
  summary:
    "Solve a simply-supported beam from equilibrium alone: find the reactions, build the shear-force and bending-moment diagrams, and locate the maximum moment — verified against the live engine.",
  outcomes: [
    "Classify supports and test a beam for static determinacy",
    "Find support reactions from ΣM = 0 and ΣFy = 0",
    "Construct SFD/BMD and locate the maximum bending moment",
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
  ],
  quiz: [
    {
      id: "q1",
      prompt: "A beam on a pin at one end and a roller at the other, under vertical loads only, is:",
      choices: [
        "Statically determinate — solvable by equilibrium alone",
        "Statically indeterminate — needs compatibility",
        "A mechanism — unstable",
        "Determinate only if it is symmetric",
      ],
      answer: 0,
      points: 20,
      explanation: "Two effective vertical reactions and two useful equations (ΣFy, ΣM) — determinate, solved by equilibrium.",
    },
    {
      id: "q2",
      prompt: "A span L = 8 m carries a full-span UDL w = 10 kN/m plus a point load P = 40 kN at mid-span. What is the total applied load W?",
      choices: ["120 kN", "80 kN", "440 kN", "100 kN"],
      answer: 0,
      points: 20,
      explanation: "W = w·L + P = 10·8 + 40 = 80 + 40 = 120 kN.",
    },
    {
      id: "q3",
      prompt: "For that beam (symmetric loading), what is each support reaction?",
      choices: ["60 kN", "120 kN", "40 kN", "80 kN"],
      answer: 0,
      points: 20,
      explanation: "By symmetry R_A = R_B = W/2 = 120/2 = 60 kN.",
    },
    {
      id: "q4",
      prompt: "What is the maximum bending moment for that beam?",
      promptMath: "M_{max} = \\dfrac{wL^2}{8} + \\dfrac{PL}{4}",
      choices: ["160 kN·m", "80 kN·m", "240 kN·m", "120 kN·m"],
      answer: 0,
      points: 20,
      explanation: "M_max = wL²/8 + PL/4 = (10·8²)/8 + (40·8)/4 = 80 + 80 = 160 kN·m at mid-span.",
    },
    {
      id: "q5",
      prompt: "Along the span, the bending moment reaches its maximum where the shear force is:",
      choices: ["Zero (or jumps through zero at a point load)", "Maximum", "Equal to the reaction", "Negative"],
      answer: 0,
      points: 20,
      explanation: "Because dM/dx = V, M is stationary where V = 0 — or at a point load where V jumps through zero.",
    },
  ],
  status: "available",
};

/* ── Breadth: disciplines whose modules are coming online. ─────────────────── */
const SOON: Course[] = [
  {
    id: "bearing-capacity",
    title: "Shallow foundations & bearing capacity",
    level: "Advanced",
    domain: "Geotechnical",
    icon: "cube",
    summary: "Terzaghi and Meyerhof bearing-capacity theory, factors, and settlement checks for shallow footings.",
    outcomes: [],
    lessons: [],
    quiz: [],
    passPct: 70,
    status: "soon",
  },
  {
    id: "open-channel",
    title: "Open-channel flow",
    level: "Intermediate",
    domain: "Hydraulics",
    icon: "activity",
    summary: "Specific energy, critical depth and the Manning equation for uniform flow in channels.",
    outcomes: [],
    lessons: [],
    quiz: [],
    passPct: 70,
    status: "soon",
  },
  {
    id: "slope-stability",
    title: "Slope stability basics",
    level: "Advanced",
    domain: "Geotechnical",
    icon: "layers",
    summary: "Method-of-slices limit equilibrium and the factor of safety against rotational failure.",
    outcomes: [],
    lessons: [],
    quiz: [],
    passPct: 70,
    status: "soon",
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

/** Total points available on a course's test. */
export function coursePoints(course: Course): number {
  return course.quiz.reduce((sum, q) => sum + q.points, 0);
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
    quizCount: course.quiz.length,
    totalPoints: coursePoints(course),
    passPct: course.passPct,
    status: course.status,
    lessons: course.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, summary: l.summary })),
  };
}
