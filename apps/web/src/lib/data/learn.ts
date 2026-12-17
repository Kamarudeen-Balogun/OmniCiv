import { TRUSS_COURSE } from "./truss-course";
import { FRAME_COURSE } from "./frame-course";
import { ENGINEERING_MATHEMATICS_COURSE } from "./engineering-mathematics-course";
import { STRENGTH_OF_MATERIALS_COURSE } from "./strength-of-materials-course";
import { FLUID_MECHANICS_COURSE } from "./fluid-mechanics-course";
import { SOIL_INDEX_PROPERTIES_COURSE } from "./soil-index-properties-course";
import { HYDROLOGY_COURSE } from "./hydrology-course";
import { STEEL_DESIGN_COURSE } from "./steel-design-course";
import { STRUCTURAL_SAFETY_COURSE } from "./structural-safety-course";
import { DEEP_FOUNDATIONS_COURSE } from "./deep-foundations-course";
import { MATERIALS_LAB_COURSE } from "./materials-lab-course";
import { GROUND_INVESTIGATION_COURSE } from "./ground-investigation-course";
import { SETTLEMENT_COURSE } from "./settlement-course";
import { SITE_QUANTITIES_COURSE } from "./site-quantities-course";
import { PAVEMENT_DESIGN_COURSE } from "./pavement-design-course";
import { HIGHWAY_OPERATIONS_COURSE } from "./highway-operations-course";
import { WATER_TREATMENT_COURSE } from "./water-treatment-course";
import { WATER_SUPPLY_DRAINAGE_COURSE } from "./water-supply-drainage-course";
import { DESIGN_PROJECT_COURSE } from "./design-project-course";
import { PROFESSIONAL_PRACTICE_COURSE } from "./professional-practice-course";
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
import {
  RC_SLAB_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_ACI_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import { CONCRETE_STRENGTH_EXAMPLE } from "@/lib/compute/concrete-strength-example";
import { FLEXURAL_STRENGTH_EXAMPLE } from "@/lib/compute/flexural-strength-example";
import {
  COLUMN_BUCKLING_EXAMPLE,
  COLUMN_BUCKLING_EC3_EXAMPLE,
  COLUMN_BUCKLING_AISC_EXAMPLE,
} from "@/lib/compute/column-buckling-example";
import { RC_COLUMN_EXAMPLE, RC_COLUMN_BS8110_BIAXIAL_EXAMPLE } from "@/lib/compute/rc-column-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { LEVELLING_FIELD_LESSON, LEVELLING_FIELD_QUIZ } from "./levelling-field-content";
import { TRAVERSE_FIELD_LESSON, TRAVERSE_FIELD_QUIZ } from "./traverse-field-content";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";

export type Level = "Beginner" | "Intermediate" | "Advanced";

/** The worked example a checkpoint checks against. One source of truth for
 *  every file that mentions a checkpoint ref (learn.ts, guides.ts,
 *  checkpoints.ts, db/courses.ts) — add a new ref here, then add the example
 *  to `exampleByRef` in lib/learn/checkpoints.ts. The runtime list also
 *  feeds the guided-solve distractor pool (checkpoints.ts): every example
 *  here is a source of real formulas for the same quantity. */
export const CHECKPOINT_EXAMPLE_REFS = [
  "triaxial",
  "frame",
  "maths-calculus",
  "maths-matrix",
  "maths-ode",
  "som-axial",
  "som-bending",
  "som-shear",
  "som-torsion",
  "som-buckling",
  "fluid-pressure",
  "fluid-venturi",
  "fluid-pipe",
  "fluid-manning",
  "fluid-jump",
  "soil-phase",
  "soil-atterberg",
  "soil-psd",
  "soil-compaction",
  "mat-grading",
  "mat-tensile",
  "mat-slump",
  "hydro-rational",
  "hydro-hydrograph",
  "hydro-flood",
  "hydro-infiltration",
  "steel-tension",
  "steel-tension-bs5950",
  "steel-tension-aisc",
  "steel-ec3",
  "steel-connection",
  "steel-connection-bs5950",
  "steel-connection-aisc",
  "steel-beam",
  "steel-beam-ec3",
  "steel-beam-aisc",
  "deep-bearing",
  "deep-pile",
  "deep-group",
  "deep-pad",
  "deep-strip",
  "deep-raft",
  "deep-combined",
  "rc-slab",
  "rc-slab-two-way",
  "rc-slab-ddm",
  "pavement-traffic",
  "pavement-flexible",
  "pavement-rigid",
  "sight-distance",
  "highway-capacity",
  "signal-timing",
  "water-sedimentation",
  "water-filtration",
  "water-disinfection",
  "water-dosag",
  "ws-pump",
  "ws-demand",
  "ws-sewer",
  "site-bbs",
  "site-mix",
  "site-earthwork",
  "site-deflection",
  "design-frame",
  "design-beam",
  "design-column",
  "design-bearing",
  "design-drain",
  "rc-column-biaxial",
  "settlement-elastic",
  "settlement-schmertmann",
  "settlement-total",
  "safety-wind-asce",
  "safety-wind-ec",
  "safety-seis-asce",
  "safety-seis-ec8",
  "safety-steel",
  "gi-spt",
  "gi-cpt-sand",
  "gi-cpt-clay",
  "gi-perm-ch",
  "gi-perm-fh",
  "gi-perm-hazen",
  "gi-cbr",
  "gi-cbr-repeat",
] as const;

export type CheckpointExampleRef = (typeof CHECKPOINT_EXAMPLE_REFS)[number];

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
  | { kind: "worked"; example: WorkedExample; note?: string } // full VerifiablePanel
  | {
      kind: "checkpoint";
      key: string; // stable per-lesson key, e.g. "eff-s3-1"
      type: "fill-value" | "pick-formula";
      exampleRef: CheckpointExampleRef; // the worked example the checkpoint checks against
      stepIndex: number; // index into that example's steps[]
      formulaLatex?: string; // pick-formula only: the correct choice when it is not a step expression — sourced from the example's provenance, never invented
      formulaId?: string; // pick-formula only: answer key when it differs from the step's formulaId
      prompt?: string; // the question; defaults to the step label
    }; // interactive check on the worked calculation just taught — always AFTER the teaching blocks

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  objectives: string[];
  blocks: LessonBlock[];
};

/** One test question. The correct answer is the fixed key; scoring is plain
 *  deterministic arithmetic (never the LLM).
 *
 *  Three kinds share one bank and one assembly (see lib/learn/quiz.ts):
 *  - `mcq` (the default when `kind` is absent): pick one of `choices`;
 *    `answer` is the index of the correct choice.
 *  - `order-steps`: put the worked-calculation steps in the order the engine
 *    does them. `steps` lists the step labels in the CORRECT order (the
 *    engine's steps[] order); the attempt shuffles how they are shown, and
 *    the student's answer is their reordering as canonical step indices.
 *  - `read-graph`: read one value off the figure (`plot`) and type it in.
 *    `expected` is the engine value behind the figure, checked within
 *    `tolerance` (default 5% — a graph read is an estimate, not a calculation).
 *
 *  `topic` and `core` drive test assembly ([[quiz]] · buildQuizAttempt): a bank
 *  holds more questions than any one test asks, and each attempt is a randomised
 *  selection that still covers the basics. `core` marks a fundamental that every
 *  attempt must include; `topic` groups questions so every concept is represented.
 *  `scenario` groups questions built on the SAME numbers or worked example
 *  (e.g. the radius/centre/deviator trio on one triaxial test): an attempt
 *  takes at most one question per scenario, so the same numbers never come
 *  up twice in one test — the trio rotates across attempts instead. */
export type QuizQuestion = {
  id: string;
  prompt: string;
  promptMath?: string; // optional displayed equation shown with the prompt
  points: number;
  explanation: string;
  topic?: string; // concept group (usually a lesson id) for coverage
  core?: boolean; // a fundamental every attempt must ask
  scenario?: string; // shared numbers/worked example — at most one per attempt
} & (
  | {
      kind?: "mcq";
      choices: string[];
      mathChoices?: boolean; // typeset each choice as math (formulas / symbols)
      answer: number; // index into `choices`
    }
  | {
      kind: "order-steps";
      steps: { label: string }[]; // canonical (correct) order — engine steps[] order
      displayOrder?: number[]; // set by buildQuizAttempt: initial shown order (indices into steps)
    }
  | {
      kind: "read-graph";
      plot: PlotSpec; // the figure the value is read off
      expected: number; // engine value behind the figure
      unit: string | null;
      tolerance?: number; // relative tolerance, default 0.05
    }
);

/**
 * A written/theory track-exam question. `guide` is the marking guide —
 * the points the answer must make to earn full marks. It is NEVER sent to
 * the client and never stored in a client-visible attempt: the server-side
 * judge scores the student's written answer against it, and the result
 * page states the mark was judged against the guide, not engine-verified.
 * `points` is always 1: the exam scores every question equally (see
 * lib/learn/track-exam.ts), and the judge returns a 0..1 fraction.
 */
export type TheoryQuestion = {
  id: string;
  prompt: string;
  guide: string[]; // expected points, each a short checkable statement
  points: number;
};

/**
 * A calculation track-exam question. `expected` is the ENGINE value for the
 * inputs given in the prompt — taken from a worked example in this course's
 * lessons (see `source`), never invented. The student's typed answer is
 * checked within `tolerance` (default 2% — a calculation, not a graph
 * read). `source` names the lesson + worked example the value comes from,
 * so any reviewer can verify it.
 */
export type CalculationQuestion = {
  id: string;
  prompt: string; // includes the given inputs
  expected: number; // engine value behind the prompt
  unit: string | null;
  tolerance?: number; // relative tolerance, default 0.02
  points: number;
  source: string; // lesson id + worked-example reference, e.g. "beam-statics:beam"
};

/** Publish state of a course. "soon" is an authored coming-soon course;
    "unpublished" is a DB row whose status is null — publish never ran
    for it, so it is not "coming soon", it simply was never published. */
export type CourseStatus = "available" | "soon" | "unpublished";

/** Chip text for a course that is not available yet — the exact wording the
 *  catalog card shows. Available courses carry no status chip, so this
 *  returns null for them. Pure, so the smoke test can pin the wording
 *  without rendering the page (audit finding 16, 2026-12-02: no
 *  unpublished course exists live — all 19 are available — so the
 *  "Not published yet" wording is verified by the smoke, not by a live
 *  card; a live card appears the moment a row goes unpublished). */
export function courseStatusChipLabel(status: CourseStatus): string | null {
  if (status === "soon") return "Coming soon";
  if (status === "unpublished") return "Not published yet";
  return null;
}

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
  status: CourseStatus;
  /** NUC BMAS B.Eng year this course belongs to (100 = foundations … 500 =
   *  capstone design & practice). The Learn hub groups by this, not by `level`
   *  (which is difficulty: Beginner / Intermediate / Advanced). */
  curriculumLevel: CurriculumLevel;
  /** Course ids whose ideas this course builds on, in dependency order. The
   *  student follows the path — nothing is hard-locked behind a prerequisite. */
  prerequisites: string[];
  /** Track-exam questions for this course (authored in lib/data/exam-questions-*.ts,
   *  synced to learning_paths.exam_theory / exam_calc). Optional: absent means
   *  none authored yet; the exam draw treats a missing bank as empty. */
  examTheory?: TheoryQuestion[];
  examCalc?: CalculationQuestion[];
};

/* ── Curriculum: the NUC BMAS B.Eng Civil Engineering progression ────────
   Learn follows the 5-year B.Eng curriculum the way a university teaches it:
   100 level foundations → 200 level the discipline's basics → 300 level core
   analysis → 400 level design & application → 500 level capstone design and
   professional practice. The shape is the standard civil engineering degree
   anywhere (the NUC BMAS is the Nigerian instance of it), so the path reads
   naturally to any civil engineering student.
   - `curriculumLevel` + `prerequisites` on each Course are the metadata.
   - `CURRICULUM_PATH` is the full path in learning order (course ids and gap
     ids interleaved, dependencies first). The Learn hub sorts by it; the
     COURSES array order below is authoring order, NOT path order.
   - `CURRICULUM_GAPS` are BMAS topics with no course yet. They are shown on
     the path as planned entries — never as live courses — so the next course
     builds know what to write. When a gap gets written, give the new course
     the gap's id, level and prerequisites, and remove the gap entry.
   - The gap list covers calculation/analysis topics (OmniCiv's scope), not
     the whole BMAS syllabus: drawing, workshop practice and general studies
     are real parts of the degree but not courses this platform teaches.
   Adding a course: set its curriculumLevel + prerequisites, add its id to
   CURRICULUM_PATH in dependency order, and re-publish reference content
   (Settings → Publish reference content) so the live DB sees it. */

export type CurriculumLevel = 100 | 200 | 300 | 400 | 500;

export const CURRICULUM_LEVELS: { level: CurriculumLevel; title: string; blurb: string }[] = [
  { level: 100, title: "Foundations", blurb: "The maths and mechanics every later course stands on." },
  { level: 200, title: "The discipline's basics", blurb: "Statics, materials, surveying and fluids — the tools of the trade." },
  { level: 300, title: "Core analysis", blurb: "Soil, water and structures analysed — the engineer at work." },
  { level: 400, title: "Design & application", blurb: "From analysis to something that can be built — to a code." },
  { level: 500, title: "Capstone design & practice", blurb: "A whole project, designed end to end, and how the profession runs one." },
];

/** A BMAS topic with no course yet. Shown on the path as a planned entry. */
export type CurriculumGap = {
  id: string;
  title: string;
  level: CurriculumLevel;
  domain: string;
  icon: IconName;
  summary: string;
  /** Course and gap ids this topic builds on. */
  dependsOn: string[];
};

export const CURRICULUM_GAPS: CurriculumGap[] = [];

/** The full learning path in order (100 → 500, dependencies first): course
 *  ids and gap ids interleaved. 37 courses = 30 steps + foundation-settlement (G1) + site-quantities (G2) + structural-safety (G3) + water-supply-drainage (G4) + ground-investigation (G5) + highway-operations (G6) + materials-lab (G7). */
export const CURRICULUM_PATH: string[] = [
  // 100 — Foundations
  "engineering-mathematics",
  // 200 — The discipline's basics
  "concrete-strength-quality",
  "materials-lab",
  "beam-statics",
  "strength-of-materials",
  "levelling-reduction",
  "truss-analysis",
  "fluid-mechanics",
  "traverse-surveying",
  // 300 — Core analysis
  "soil-index-properties",
  "site-quantities",
  "mohr-coulomb",
  "ground-investigation",
  "slope-stability",
  "open-channel",
  "pressure-pipe-flow",
  "indeterminate-structures",
  "hydrology",
  "horizontal-vertical-alignment",
  // 400 — Design & application
  "bearing-capacity",
  "lateral-earth-pressure",
  "consolidation",
  "foundation-settlement",
  "sedimentation-settling",
  "reinforced-concrete-beam",
  "column-buckling",
  "steel-design",
  "structural-safety",
  "deep-foundations",
  "pavement-design",
  "highway-operations",
  "water-treatment",
  "water-supply-drainage",
  "rc-beam-shear",
  "rc-column",
  // 500 — Capstone design & practice
  "design-project",
  "professional-practice",
];

/** Position of an id on the path (0-based); unknown ids sort last. */
export function curriculumIndex(id: string): number {
  const i = CURRICULUM_PATH.indexOf(id);
  return i < 0 ? CURRICULUM_PATH.length : i;
}

/** Title of a course or a planned gap, for "Requires: …" / "Builds on: …" labels. */
export function curriculumTitle(id: string): string | undefined {
  return getCourse(id)?.title ?? CURRICULUM_GAPS.find((g) => g.id === id)?.title;
}

/* ── Discipline tracks: certificates are earned per TRACK, not per course ──
   One certificate per completed track (owner, 2026-12-01): a student earns
   it by mastery-passing every course test in the track and then passing the
   track exam (random questions from all the track's courses, /100, pass
   70% — see lib/learn/track-exam.ts). Per-course certificates are no longer
   issued; already-issued ones stay valid. The 12 planned gap courses join
   these tracks when they land (the tracks grow; the exam pools grow with
   them, no rework). `courseIds` are in prerequisite order — the same order
   as CURRICULUM_PATH (note: rc-column requires column-buckling, so
   column-buckling sits before rc-beam-shear and rc-column here, even though
   the first draft listed it last). indeterminate-structures is a live course
   but belongs to no track yet — it joins Structures when the gap courses
   land, or the owner places it. Synced to the discipline_tracks table by
   Publish reference content, like COURSES → learning_paths. */

export type DisciplineTrack = {
  slug: string;
  title: string;
  blurb: string;
  /** Course ids in prerequisite order. */
  courseIds: string[];
};

export const TRACKS: DisciplineTrack[] = [
  {
    slug: "structures-concrete",
    title: "Structures & Concrete",
    blurb: "From beam reactions to reinforced concrete design — the structure, analysed and designed to a code.",
    courseIds: [
      "concrete-strength-quality",
      "materials-lab",
      "beam-statics",
      "strength-of-materials",
      "truss-analysis",
      "site-quantities",
      "indeterminate-structures",
      "reinforced-concrete-beam",
      "column-buckling",
      "steel-design",
      "structural-safety",
      "rc-beam-shear",
      "rc-column",
    ],
  },
  {
    slug: "geotechnical",
    title: "Geotechnical",
    blurb: "Soil behaviour, stability and foundations — what the ground will carry, and for how long.",
    courseIds: [
      "soil-index-properties",
      "mohr-coulomb",
      "ground-investigation",
      "slope-stability",
      "bearing-capacity",
      "lateral-earth-pressure",
      "consolidation",
      "foundation-settlement",
      "deep-foundations",
    ],
  },
  {
    slug: "water-hydraulics",
    title: "Water & Hydraulics",
    blurb: "Water moving and settling — channels, pipes and what drops out of suspension.",
    courseIds: ["fluid-mechanics", "open-channel", "pressure-pipe-flow", "hydrology", "sedimentation-settling", "water-treatment", "water-supply-drainage"],
  },
  {
    slug: "surveying-highways",
    title: "Surveying & Highways",
    blurb: "Measuring the ground and setting out the road — levels, traverses and alignment.",
    courseIds: ["levelling-reduction", "traverse-surveying", "horizontal-vertical-alignment", "pavement-design", "highway-operations"],
  },
];

export function getTrack(slug: string): DisciplineTrack | undefined {
  return TRACKS.find((t) => t.slug === slug);
}

/** Every course in exactly one track (indeterminate-structures excepted — see above). */
export function trackOfCourse(courseId: string): DisciplineTrack | undefined {
  return TRACKS.find((t) => t.courseIds.includes(courseId));
}

/* ──────────────────────────────────────────────────────────────────────────
   Course 1 — Mohr–Coulomb failure & the triaxial test  (Geotechnical)
   Grounded in the triaxial module: the same circles, φ′ and c′.
   ────────────────────────────────────────────────────────────────────────── */
const MOHR_COULOMB: Course = {
  id: "mohr-coulomb",
  title: "Mohr–Coulomb failure & the triaxial test",
  level: "Intermediate",
  domain: "Geotechnical",
  curriculumLevel: 300,
  prerequisites: [],
  icon: "layers",
  summary:
    "How soil shear strength is defined, why effective stress governs it, and how φ′ and c′ are recovered from a set of triaxial tests — verified against the engine.",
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
          note: "The triaxial result makes the effective-stress relationship concrete: follow the engine's inputs, transformations, and verified strength output.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "When the total envelope sits above the effective one",
          text: "φ_cu (19.43°) normally sits below φ′ (24.27°) because positive pore pressure flattens the total envelope. If φ_cu comes out above φ′ with positive pore pressures (21.25° vs 18.75° in one probe), check the data; with negative pore pressures it is real dilatant behaviour.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "A negative c is not a result",
          text: "A fitted intercept of c = −10.000 kPa has no physical meaning — treat the soil as cohesionless and check the data. And R² = 0.6018 < 0.90 means the straight envelope itself fits poorly.",
        },
        // Check yourself — the teaching above is what these check.
        {
          kind: "checkpoint",
          key: "eff-s3-1",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 6,
        },
        {
          kind: "checkpoint",
          key: "eff-s3-2",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 12,
        },
        {
          kind: "checkpoint",
          key: "mc-criterion",
          type: "pick-formula",
          exampleRef: "triaxial",
          stepIndex: 13,
          formulaLatex: TRIAXIAL_EXAMPLE.provenance.formulaLatex,
          formulaId: "mohr_coulomb_shear",
          prompt: "Which formula is the Mohr–Coulomb failure criterion?",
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
          text: "In a conventional triaxial **compression** test, the confining (cell) pressure acts all around the sample — that is the minor principal stress **σ₃**. The ram adds axial stress until the sample fails; the total axial stress is the major principal stress **σ₁**. (In an extension test the roles swap.) With no shear on those faces they are principal planes, so the whole 2-D stress state plots as a single Mohr circle.",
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
          note: "The same result supplies both the circles and the numeric stress values. Use the panel to check the centre and radius calculations.",
        },
        // Check yourself — the teaching above is what these check.
        {
          kind: "checkpoint",
          key: "deviator-q",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 4,
        },
        {
          kind: "checkpoint",
          key: "sigma1-1",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 5,
        },
        {
          kind: "checkpoint",
          key: "q-formula",
          type: "pick-formula",
          exampleRef: "triaxial",
          stepIndex: 4,
          prompt: "Which formula gives the deviator stress q?",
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
          text: "Reporting the stress-point slope α as the friction angle. φ′ = arcsin(tan α) — valid while tan α ≤ 1 (α < 45°); it is always larger than α in that range. A fit with tan α > 1 cannot be converted: re-check the data. Mixing them up under-predicts strength.",
        },
        {
          kind: "worked",
          example: TRIAXIAL_EXAMPLE,
          note: "The engine result for two tests. Follow the Worked Calculation — the same s and t from the last lesson, fitted and converted to φ′ = 24.27° and c′ = 25.26 kPa. Every number is cross-checkable by hand.",
        },
        // Check yourself — the teaching above is what these check.
        {
          kind: "checkpoint",
          key: "phi-prime",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 14,
        },
        {
          kind: "checkpoint",
          key: "c-prime",
          type: "fill-value",
          exampleRef: "triaxial",
          stepIndex: 15,
        },
        {
          kind: "checkpoint",
          key: "c-formula",
          type: "pick-formula",
          exampleRef: "triaxial",
          stepIndex: 15,
          prompt: "Which formula converts the fitted intercept a into the effective cohesion c′?",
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
      id: "es-overburden-sigmav",
      topic: "effective-stress",
      prompt:
        "A dry soil profile has 2 m of soil at γ = 18 kN/m³ over 3 m at γ = 19 kN/m³. What is the total vertical stress σ_v at 5 m depth?",
      choices: ["93 kPa", "90 kPa", "95 kPa", "57 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "σ_v = Σγ·Δz = 18×2 + 19×3 = 36 + 57 = 93 kPa. Each layer contributes its own unit weight over its own thickness — a single average weight over the full depth gets it wrong.",
    },
    {
      id: "es-overburden-effective",
      topic: "effective-stress",
      prompt:
        "A profile has 2 m of soil at γ = 17 kN/m³ above the water table (at 2 m depth), then 3 m of saturated soil at γ_sat = 20 kN/m³. What is the effective vertical stress σ′_v at 5 m depth?",
      choices: ["64.6 kPa", "94.0 kPa", "29.4 kPa", "123.4 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "σ_v = 17×2 + 20×3 = 94 kPa; u = 9.81×3 = 29.43 kPa below the water table; σ′_v = 94 − 29.43 = 64.57 ≈ 64.6 kPa. The saturated weight counts in σ_v, but the pore pressure carries part of it.",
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
      scenario: "triaxial-200-560",
      prompt:
        "A triaxial test fails at σ₃′ = 200 kPa and σ₁′ = 560 kPa. What is the radius of its Mohr circle — the t-value, (σ₁′ − σ₃′)/2?",
      choices: ["380 kPa", "360 kPa", "180 kPa", "80 kPa"],
      answer: 2,
      points: 20,
      explanation: "t = (σ₁′ − σ₃′)/2 = (560 − 200)/2 = 180 kPa. The radius is half the deviator stress.",
    },
    {
      id: "mc-centre",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-200-560",
      prompt: "A triaxial test fails at σ₃′ = 200 kPa and σ₁′ = 560 kPa. Where does the circle centre s′ sit on the σ′-axis?",
      choices: ["380 kPa", "180 kPa", "760 kPa", "280 kPa"],
      answer: 0,
      points: 20,
      explanation: "s′ = (σ₁′ + σ₃′)/2 = (560 + 200)/2 = 380 kPa. The centre is the mean of the principal stresses.",
    },
    {
      id: "mc-deviator",
      topic: "mohr-circle",
      scenario: "triaxial-200-560",
      prompt: "A triaxial test fails at σ₃′ = 200 kPa and σ₁′ = 560 kPa. What is the deviator stress (σ₁′ − σ₃′)?",
      choices: ["180 kPa", "760 kPa", "380 kPa", "360 kPa"],
      answer: 3,
      points: 20,
      explanation: "Deviator stress = σ₁′ − σ₃′ = 560 − 200 = 360 kPa — twice the circle radius.",
    },
    // ── Specimen 1 core variants ─────────────────────────────────────────
    // The worked example's FIRST specimen, effective stresses σ₃′ = 100,
    // σ₁′ = 317.72 kPa (TRIAXIAL_EXAMPLE). A third core group (2026-12-06
    // bank expansion): the bank had only 7 core groups and one attempt
    // spends 6, so retakes could not keep the full 6-core mix fresh.
    // All three share the scenario "triaxial-100-318" — at most one per
    // attempt. Prompts carry the primed effective symbols, as the worked
    // example labels them; answers equal the example's own t / s′ / q.
    {
      id: "mc-radius-s1",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-100-318",
      prompt:
        "A triaxial test fails at σ₃′ = 100 kPa and σ₁′ = 317.72 kPa. What is the radius of its Mohr circle — the t-value, (σ₁′ − σ₃′)/2?",
      choices: ["217.7 kPa", "208.9 kPa", "108.9 kPa", "317.7 kPa"],
      answer: 2,
      points: 20,
      explanation:
        "t = (σ₁′ − σ₃′)/2 = (317.72 − 100)/2 = 108.86 ≈ 108.9 kPa. The radius is half the deviator stress — the same t the worked calculation lists for specimen 1.",
    },
    {
      id: "mc-centre-s1",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-100-318",
      prompt:
        "A triaxial test fails at σ₃′ = 100 kPa and σ₁′ = 317.72 kPa. Where does the circle centre s′ sit on the σ′-axis?",
      choices: ["108.9 kPa", "208.9 kPa", "417.7 kPa", "317.7 kPa"],
      answer: 1,
      points: 20,
      explanation:
        "s′ = (σ₁′ + σ₃′)/2 = (317.72 + 100)/2 = 208.86 ≈ 208.9 kPa. The centre is the mean of the effective principal stresses — the same s′ the worked calculation lists for specimen 1.",
    },
    {
      id: "mc-deviator-s1",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-100-318",
      prompt:
        "A triaxial test fails at σ₃′ = 100 kPa and σ₁′ = 317.72 kPa. What is the deviator stress (σ₁′ − σ₃′)?",
      choices: ["108.9 kPa", "417.7 kPa", "208.9 kPa", "217.7 kPa"],
      answer: 3,
      points: 20,
      explanation:
        "Deviator stress = σ₁′ − σ₃′ = 317.72 − 100 = 217.72 ≈ 217.7 kPa — twice the circle radius, the same q the worked calculation lists for specimen 1.",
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
      prompt: "A specimen has effective stresses σ₁′ = 360 kPa and σ₃′ = 140 kPa. What is the maximum shear stress acting in it?",
      choices: ["220 kPa", "110 kPa", "500 kPa", "180 kPa"],
      answer: 1,
      points: 20,
      explanation: "Maximum shear = circle radius t = (σ₁′ − σ₃′)/2 = (360 − 140)/2 = 110 kPa (at the top of the circle).",
    },
    // Order the steps: the engine reduces each specimen in a fixed sequence,
    // and each step needs the one before it. Labels come straight from the
    // worked example's steps[] — the correct order IS the engine order.
    {
      id: "order-specimen1",
      kind: "order-steps",
      topic: "mohr-circle",
      core: true,
      prompt:
        "The engine reduces specimen 1 in a fixed sequence. Put these steps in the order they are done — first step at the top.",
      steps: TRIAXIAL_EXAMPLE.steps.slice(1, 7).map((s) => ({ label: s.label })),
      points: 20,
      explanation:
        "Strain first (it corrects the area), then corrected area, then deviator force from the proving ring, then deviator stress, then σ₁, then the effective stresses. Each step needs the one before it.",
    },
    // Read the graph: the failure envelope is drawn on the Mohr-circle figure.
    // Both figure reads share one scenario ("triaxial-envelope-figure"):
    // they read two values off the SAME figure, so the sampler must treat
    // them as one question — at most one per attempt, and a retake avoids
    // the figure when the previous attempt used it (2026-12-06: the live
    // φ′ version on one attempt was followed by the c′ version on the
    // next, the same figure twice in a row).
    {
      id: "graph-phi",
      kind: "read-graph",
      topic: "mohr-circle",
      scenario: "triaxial-envelope-figure",
      prompt:
        "Read the failure envelope on the figure: what is the effective friction angle φ′ — the angle of the envelope to the σ-axis? Give your answer in degrees (within 5%).",
      plot: TRIAXIAL_EXAMPLE.plot as PlotSpec,
      expected: 24.27,
      unit: "°",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The envelope rises at φ′ = 24.27° to the σ-axis — the same value the worked calculation recovers from the fitted slope tan α = 0.4110.",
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
    // Order the steps: from reduced test data to the strength parameters.
    {
      id: "order-envelope",
      kind: "order-steps",
      topic: "fit-envelope",
      prompt:
        "From reduced test data to the strength parameters: put these steps in the order the engine does them.",
      steps: [6, 13, 14, 15].map((i) => ({ label: TRIAXIAL_EXAMPLE.steps[i].label })),
      points: 20,
      explanation:
        "Reduce each test to its effective stresses, fit the stress-point line through them, convert the slope to φ′, then the intercept to c′.",
    },
    // Read the graph: the envelope's τ-intercept is the cohesion.
    // Same figure as graph-phi — shares its scenario (see above).
    {
      id: "graph-cohesion",
      kind: "read-graph",
      topic: "fit-envelope",
      scenario: "triaxial-envelope-figure",
      prompt:
        "Read the failure envelope on the figure: what is the effective cohesion c′ — the intercept where the envelope meets the τ-axis? Give your answer in kPa (within 5%).",
      plot: TRIAXIAL_EXAMPLE.plot as PlotSpec,
      expected: 25.26,
      unit: "kPa",
      tolerance: 0.05,
      points: 20,
      explanation:
        "The envelope meets the τ-axis at c′ = 25.26 kPa — the same value the worked calculation recovers from the fitted intercept a = 23.02 kPa.",
    },
    {
      id: "mc-circle-fresh",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-150-450",
      prompt:
        "A triaxial test fails at σ₃′ = 150 kPa and σ₁′ = 450 kPa. What is the radius of its Mohr circle?",
      choices: ["150 kPa", "300 kPa", "225 kPa", "75 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "Radius t = (σ₁′ − σ₃′)/2 = (450 − 150)/2 = 150 kPa — half the deviator stress, the t-value of this test's stress point.",
    },
    {
      id: "mc-centre-fresh",
      topic: "mohr-circle",
      core: true,
      scenario: "triaxial-150-450",
      prompt:
        "A triaxial test fails at σ₃′ = 150 kPa and σ₁′ = 450 kPa. Where does the circle centre s′ sit on the σ′-axis?",
      choices: ["300 kPa", "150 kPa", "450 kPa", "600 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "Centre s′ = (σ₁′ + σ₃′)/2 = (450 + 150)/2 = 300 kPa — the mean of the two principal stresses.",
    },
    {
      id: "mc-tau-num",
      topic: "effective-stress",
      core: true,
      prompt:
        "A soil has c′ = 10 kPa and φ′ = 30°. At an effective normal stress σ′ = 200 kPa, what is its shear strength τ_f?",
      choices: ["125.5 kPa", "210 kPa", "115.5 kPa", "10 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "τ_f = c′ + σ′·tan φ′ = 10 + 200×0.577 = 125.5 kPa — cohesion plus the frictional part, which grows with the effective stress.",
    },
    {
      id: "mc-phi-num",
      topic: "fit-envelope",
      prompt:
        "A stress-point line has slope tan α = 0.5. What is the effective friction angle φ′?",
      choices: ["30°", "26.6°", "45°", "60°"],
      answer: 0,
      points: 20,
      explanation:
        "sin φ′ = tan α = 0.5, so φ′ = arcsin(0.5) = 30° — the stress-point slope is always smaller than the friction angle it encodes.",
    },
    {
      id: "mc-cohesion-num",
      topic: "fit-envelope",
      prompt:
        "A fitted stress-point line has intercept a = 20 kPa and the friction angle is φ′ = 30°. What is the effective cohesion c′?",
      choices: ["23.1 kPa", "20 kPa", "17.3 kPa", "40 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "c′ = a/cos φ′ = 20/0.866 = 23.1 kPa — the intercept a is the cohesion projected onto the t-axis, so it must be divided back out.",
    },
    {
      id: "mc-maxshear-fresh",
      topic: "mohr-circle",
      prompt:
        "A specimen has effective stresses σ₁′ = 500 kPa and σ₃′ = 200 kPa. What is the maximum shear stress acting in it?",
      choices: ["150 kPa", "300 kPa", "350 kPa", "100 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "τ_max = (σ₁′ − σ₃′)/2 = (500 − 200)/2 = 150 kPa — the radius of the Mohr circle, acting on planes at 45° to the principal planes.",
    },
    {
      id: "mc-eff-num",
      topic: "effective-stress",
      prompt:
        "A triaxial specimen has σ₁ = 400 kPa, σ₃ = 100 kPa and pore pressure u = 40 kPa. What is the effective major principal stress σ₁′?",
      choices: ["360 kPa", "400 kPa", "60 kPa", "300 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "σ₁′ = σ₁ − u = 400 − 40 = 360 kPa — Terzaghi's principle: the pore pressure carries none of the shear strength.",
    },
    {
      id: "units-stress-kpa",
      topic: "effective-stress",
      prompt:
        "A triaxial cell pressure is stated as 30,000 kPa. In MPa — the unit the Mohr–Coulomb criterion is usually written in — it is:",
      choices: ["30 MPa", "300 MPa", "3 MPa", "0.03 MPa"],
      answer: 0,
      points: 20,
      explanation:
        "1 MPa = 1000 kPa, so 30,000 ÷ 1000 = 30 MPa. A pressure left in kPa while the cohesion is in MPa mixes units by 1000×.",
    },
    {
      id: "units-strength-mpa",
      topic: "effective-stress",
      prompt:
        "Concrete strength f_ck is 30 MPa. In kPa it is:",
      choices: ["30,000 kPa", "3,000 kPa", "300,000 kPa", "30 kPa"],
      answer: 0,
      points: 20,
      explanation:
        "1 MPa = 1000 kPa, so 30 × 1000 = 30,000 kPa. Strengths are stated in MPa, but a formula in kPa needs the conversion first.",
    },
  ],
  status: "available",
};

/* ──────────────────────────────────────────────────────────────────────────
   Course 2 — Beam statics: reactions, SFD & BMD  (Structural)
   Grounded in the beam module: the same reactions and diagrams.
   ────────────────────────────────────────────────────────────────────────── */
const BEAM_STATICS: Course = {
  id: "beam-statics",
  title: "Beam analysis: reactions, SFD, BMD & deflection",
  level: "Intermediate",
  domain: "Structural",
  curriculumLevel: 200,
  prerequisites: [],
  icon: "activity",
  summary:
    "Solve any prismatic beam — determinate (simply-supported, overhanging, cantilever) or indeterminate (continuous, propped-cantilever, fixed-fixed): find the reactions, build the shear-force and bending-moment diagrams, locate the maximum moment and the points of contraflexure, and compute the deflected shape δ(x) once the flexural rigidity EI is known — all verified against the engine.",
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
        "A pin and a roller give a statically determinate beam — three equilibrium equations, three unknowns (two of them effective under vertical loads only — see lesson 4). Everything else follows from equilibrium.",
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
          text: "Unknown reactions = 3 (pin: 2, roller: 1). Equations = 3. Equal, so the beam is statically determinate — solvable by equilibrium alone, no material properties needed. A fixed (built-in) end restrains horizontal and vertical translation and rotation — three reaction components in full 2-D. In this course we usually work with transverse (vertical) loads only, so the horizontal component is zero and we count the two effective restraints (vertical reaction, fixing moment); the third restraint is still there.",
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
          note: "The beam result ties the support model to a complete equilibrium solution. Inspect the verified reactions before moving on.",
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
          caption: "Moment equilibrium about A (ΣM_A = 0), solved for R_B, for a full-span UDL w plus point loads P_i. For a partial band, replace ½wL² by (resultant of the band) × (distance of its centroid from A). Here a_i is the distance of load P_i from A.",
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
          note: "Use the result to reproduce the resultant-load and support-reaction checks described above.",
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
          note: "The engine result: L = 8 m, w = 10 kN/m and a 40 kN load at mid-span. Reactions of 60 kN each (symmetry), and M_max = wL²/8 + PL/4 = 80 + 80 = 160 kN·m at the centre, where the shear passes through zero. The diagrams are drawn to scale from the sampled V(x) and M(x).",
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
            "r_{\\text{transverse}} \\;=\\; \\sum_{\\text{supports}} r_i, \\quad r_i = \\begin{cases} 1 & \\text{pin / roller (vertical only)} \\\\ 2 & \\text{fixed (vertical + moment)} \\end{cases}",
          caption: "Transverse restraint count, weighed against the two equations ΣF_y = 0 and ΣM = 0. Full 2-D counts are pin 2, roller 1, fixed 3 — the horizontal restraint is set aside here because there are no horizontal loads. In this course r counts transverse restraints only; the truss and frame courses count r as full reaction components (fixed = 3) — same letter, different count; check which count a formula uses.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "Mechanism, determinate, indeterminate",
          text: "For transverse loading — no horizontal loads, so the two equations are ΣF_y = 0 and ΣM = 0 — r < 2 is a **mechanism** — too few restraints, the beam is unstable. r = 2 is **statically determinate** — solvable by equilibrium alone (a cantilever's fixed end supplies the two transverse restraints, a vertical reaction and a fixing moment; in full 2-D it supplies a third, horizontal, restraint, and there are three equations, so it is still determinate). r > 2 is **statically indeterminate** — equilibrium is not enough; you need compatibility (moment distribution, slope-deflection), which continuous and fixed-fixed beams require.",
        },
        {
          kind: "prose",
          text: "Loads generalise too. A **distributed band** need not cover the whole span — it can act from 2 m to 4 m and again from 6 m to 7 m — and its intensity may be uniform or ramp linearly (a **triangular or trapezoidal** load). To find reactions, replace each band by its resultant (its area) acting at its centroid; a triangle's centroid is one-third from its tall edge. An **applied couple** — a concentrated moment — makes the bending-moment diagram jump by its magnitude at its point of action.",
        },
        {
          kind: "callout",
          tone: "define",
          title: "Hogging and contraflexure",
          text: "Under downward loading, a cantilever's moment is **hogging** (negative) everywhere — largest at the wall — putting the top fibre in tension. An overhanging beam has sagging within the span and hogging over the overhang; between them the moment passes through zero at a **point of contraflexure**, where the curvature reverses. The engine locates every one.",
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
          text: "Add one restraint too many — a third support under a **continuous** beam, a prop on a **cantilever**, or a second built-in end for a **fixed-fixed** span — and equilibrium runs out of equations. The surplus is the **degree of static indeterminacy**, r − 2 (transverse loading only — the two equations ΣF_y and ΣM; in full 2-D it is r − 3 against the three equations). What supplies the missing equations is **compatibility**: the beam is one continuous elastic member, so its deflection must be zero at every support and its slope must be zero at every built-in end.",
        },
        {
          kind: "math",
          latex: "\\text{degree (transverse loading only)} \\;=\\; r - 2; \\quad \\text{degree (full 2-D)} \\;=\\; r - 3",
          caption: "Transverse loading counts against ΣF_y and ΣM; full 2-D counts against all three equilibrium equations. One extra compatibility condition is needed for each redundant restraint.",
        },
        {
          kind: "callout",
          tone: "note",
          title: "How OmniCiv solves it",
          text: "The engine uses the direct-stiffness (matrix displacement) method: nodes at every support and load break, two freedoms per node (deflection and rotation), span loads carried as fixed-end moments, then one linear system K·d = F solved for the displacements and back-substituted for every reaction and support moment. For a prismatic beam the reactions come out independent of EI — so the reactions and BMD are correct even when no stiffness is entered — for applied loads with no support settlement, temperature change or fabrication misfit (any of those makes the reactions depend on the stiffnesses).",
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
      explanation: "Two effective vertical reactions (the pin's horizontal component is zero under vertical loads only) and two useful equations (ΣF_y, ΣM) — determinate, solved by equilibrium.",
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
      explanation: "In-plane statics gives three: ΣF_x = 0, ΣF_y = 0 and ΣM = 0. For transverse loading only — no horizontal loads — ΣF_x = 0 is already satisfied, so the two remaining equations, ΣF_y and ΣM, decide the beam; that is the counting the indeterminacy questions use.",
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
      prompt: "For that simply-supported beam (symmetric loading, W = 120 kN), what is each support reaction?",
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
      prompt: "For the simply-supported L = 8 m beam with w = 10 kN/m and P = 40 kN at mid-span, what is the maximum bending moment?",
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
      prompt: "A cantilever is built in (fixed) at one end and free at the other. For transverse loading only, is it statically determinate?",
      choices: [
        "No — a fixed end makes it indeterminate",
        "Yes — for transverse loading, the fixed end supplies two restraints (r = 2), matched by the two equations",
        "Only if it also carries a UDL",
        "No — it is a mechanism",
      ],
      answer: 1,
      points: 20,
      explanation:
        "A fixed support gives a vertical reaction and a fixing moment (r = 2); with ΣF_y = 0 and ΣM = 0 that is exactly determinate — for transverse loading only. In full 2-D a fixed end supplies a third, horizontal restraint and there are three equations, so it is still determinate.",
    },
    {
      id: "gb-restraint-count",
      topic: "general-beams",
      prompt: "For transverse loading, how many restraints does a fixed support contribute, and a roller?",
      choices: ["Fixed 1, roller 1", "Fixed 2, roller 1", "Fixed 3, roller 2", "Fixed 2, roller 2"],
      answer: 1,
      points: 20,
      explanation: "For transverse loading only: a fixed end resists vertical translation and rotation (2 — its horizontal restraint is not counted because there are no horizontal loads); a roller resists translation normal to its plane only (1, vertical here). In full 2-D a fixed end supplies 3 restraints.",
    },
    {
      id: "gb-indeterminate",
      topic: "general-beams",
      prompt: "A beam has a total restraint count r = 4 against the two transverse equilibrium equations (ΣF_y, ΣM). It is:",
      choices: [
        "A mechanism",
        "Statically determinate",
        "Statically indeterminate to degree 2",
        "Statically indeterminate to degree 4",
      ],
      answer: 2,
      points: 20,
      explanation: "Degree of indeterminacy = r − 2 = 4 − 2 = 2 — for transverse loading only. In full 2-D the restraints are counted again (each fixed end adds a horizontal restraint), and the degree is that full count minus 3.",
    },
    {
      id: "gb-cantilever-mmax",
      topic: "general-beams",
      core: true,
      prompt:
        "A cantilever of length L carries a full-length UDL w. What is the magnitude of the maximum (hogging) moment at the wall?",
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
      prompt: "A propped cantilever is built in (fixed) at one end and has a roller prop at the other. For transverse loading only, what is its degree of static indeterminacy?",
      choices: ["0 — it is determinate", "1", "2", "3"],
      answer: 1,
      points: 20,
      explanation: "Restraints r = 2 (fixed) + 1 (roller) = 3; degree of indeterminacy = r − 2 = 1 — for transverse loading only, the two equations ΣF_y and ΣM. In full 2-D the fixed end adds a horizontal restraint (r = 4) and the count is r − 3, still 1.",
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
      explanation: "Compatibility conditions — zero deflection at each support, zero slope at each fixed end — close the gap the two transverse equilibrium equations (ΣF_y, ΣM) leave.",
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
      explanation: "For a prismatic beam the redundants cancel EI, so reactions and the BMD solve even with no stiffness entered; EI is needed only for the deflection — for applied loads with no support settlement, temperature change or fabrication misfit (any of those makes the reactions depend on the stiffnesses).",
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
    {
      id: "units-span-mm",
      topic: "reactions",
      prompt:
        "A simply supported beam spans 8000 mm and carries a 12 kN point load at midspan. The moment formula needs the span in metres. The span in metres is:",
      choices: ["8 m", "80 m", "0.8 m", "800 m"],
      answer: 0,
      points: 20,
      explanation:
        "8000 mm ÷ 1000 = 8 m. A span left in mm and fed straight into M = PL/4 gives a moment 1000× too big.",
    },
    {
      id: "units-load-n",
      topic: "reactions",
      prompt:
        "A column load is stated as 120,000 N. In kN — the unit footing and frame formulas use — it is:",
      choices: ["120 kN", "12 kN", "1200 kN", "0.12 kN"],
      answer: 0,
      points: 20,
      explanation:
        "120,000 N ÷ 1000 = 120 kN. A load in newtons combined with a pressure in kPa (kN/m²) must be converted first.",
    },
    {
      id: "units-moment-knm",
      topic: "sfd-bmd",
      prompt:
        "A design moment is stated as 250 kN·m. In N·m it is:",
      choices: ["250,000 N·m", "25,000 N·m", "2,500,000 N·m", "250 N·m"],
      answer: 0,
      points: 20,
      explanation:
        "1 kN·m = 1000 N·m, so 250 × 1000 = 250,000 N·m. The kN·m in the question and the N·m a stress formula expects differ by 1000×.",
    },
    {
      id: "units-inertia-mm4",
      topic: "indeterminate-deflection",
      prompt:
        "A section's second moment of area is given as 200 × 10⁶ mm⁴. In m⁴ — the unit E·I needs for a deflection in metres — it is:",
      choices: ["2 × 10⁻⁴ m⁴", "2 × 10⁻² m⁴", "2 × 10⁻⁶ m⁴", "200 m⁴"],
      answer: 0,
      points: 20,
      explanation:
        "1 mm⁴ = (10⁻³ m)⁴ = 10⁻¹² m⁴, so 200 × 10⁶ × 10⁻¹² = 2 × 10⁻⁴ m⁴. Mixing mm⁴ with E in Pa (N/m²) is the classic deflection error — convert I to m⁴ first.",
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
    curriculumLevel: 400,
    prerequisites: ["mohr-coulomb"],
    icon: "layers",
    summary: "Build the ultimate bearing capacity of a shallow footing from the three-term equation q_ult = c·N_c + q·N_q + ½γB·N_γ — for any footing shape, drained or undrained, by Terzaghi, Meyerhof or Eurocode 7 — then find the allowable capacity or size the least footing for a load, grounded in the engine.",
    outcomes: [
      "Explain the general shear-failure mechanism and the three-term bearing-capacity equation",
      "Compute the factors N_c, N_q, N_γ and apply shape, depth and inclination corrections",
      "Distinguish drained (c′, φ′) from undrained (φ = 0) analysis and place the water table's effect",
      "Find the allowable capacity by a global FS or EC7 partial factors, and size a footing for a load",
    ],
    lessons: [
      {
        id: "failure-and-equation",
        title: "The failure mechanism and the three-term equation",
        minutes: 10,
        summary: "See how a footing fails in shear and why the ultimate capacity is a sum of cohesion, surcharge and self-weight terms.",
        objectives: ["Describe the general shear-failure mechanism", "State the three-term equation and what each term contributes"],
        blocks: [
          { kind: "prose", text: "Load a footing until the ground gives way and it does not settle gently — it fails in **shear**. A rigid wedge of soil under the base is driven down, pushing radial shear fans out to the sides that heave passive wedges up and away. **Ultimate bearing capacity** q_ult is the contact pressure that forms this mechanism." },
          { kind: "prose", text: "Terzaghi (1943) showed the pressure needed is the sum of three independent resistances: the soil's **cohesion**, the **surcharge** q = γ·D_f of ground beside the footing at founding level, and the **self-weight** of the failing wedge (which grows with the width B). Each is carried by a bearing-capacity factor — N_c, N_q, N_γ — that depends only on the friction angle φ." },
          { kind: "math", latex: "q_{ult} = c\\,N_c + q\\,N_q + \\tfrac12\\,\\gamma B\\,N_\\gamma, \\qquad q = \\gamma D_f", caption: "The three-term superposition for a strip footing: cohesion, surcharge and self-weight." },
          { kind: "params", title: "Parameters", parameters: [
            { symbol: "B", name: "Footing width (diameter if circular)", role: "given", unit: "m" },
            { symbol: "D_f", name: "Founding depth below ground", role: "given", unit: "m" },
            { symbol: "\\gamma", name: "Soil unit weight", role: "given", unit: "kN/m³" },
            { symbol: "c", name: "Cohesion: c′ drained, c_u undrained", role: "given", unit: "kPa" },
            { symbol: "\\varphi'", name: "Angle of shearing resistance", role: "given", unit: "°" },
            { symbol: "N_c, N_q, N_\\gamma", name: "Bearing-capacity factors", role: "derived", unit: "—" },
            { symbol: "q_{ult}", name: "Ultimate bearing capacity", role: "derived", unit: "kPa" },
          ] },
          { kind: "worked", example: BEARING_CAPACITY_EXAMPLE, note: "The bearing_capacity result assembles the three-term equation for a 2 m strip footing 1 m deep in a drained sand (φ′ = 30°): every factor, the surcharge and self-weight terms and the ultimate capacity are shown and cross-checkable." },
        ],
      },
      {
        id: "factors-and-drainage",
        title: "Bearing-capacity factors and drainage",
        minutes: 11,
        summary: "Compute the factors by Terzaghi, Meyerhof or EC7, choose drained or undrained, and apply the shape, depth and inclination corrections.",
        objectives: ["Compute N_c, N_q, N_γ and correct for a real footing", "Choose the drainage condition and place the water table"],
        blocks: [
          { kind: "prose", text: "The methods share the physics but differ in N_γ and their corrections. **Terzaghi (1943)** uses closed forms for N_c and N_q, N_γ from his published table, and empirical shape constants, no depth factors. **Meyerhof (1963)** adopts the Prandtl–Reissner N_q and adds full shape, depth and inclination factors. **Eurocode 7** shares that N_q, sets N_γ = 2(N_q−1)tanφ, and factors the ground strength." },
          { kind: "math", latex: "N_q = e^{\\pi\\tan\\varphi}\\tan^2\\!\\left(45+\\tfrac{\\varphi}{2}\\right), \\;\\; N_c = (N_q-1)\\cot\\varphi, \\;\\; N_\\gamma = (N_q-1)\\tan(1.4\\varphi)\\;\\text{(Mey.)}", caption: "Meyerhof factors; EC7 uses N_γ = 2(N_q−1)tanφ, Terzaghi interpolates N_γ from his published table (Bowles 1988)." },
          { kind: "prose", text: "A real footing is not a vertically-loaded strip, so each term is multiplied by a **shape** factor s, a **depth** factor d and a load-**inclination** factor i. A square or circular footing carries more than a strip; a deeper footing more again; an inclined load, less." },
          { kind: "prose", text: "The **drainage** condition sets which strength you use. A **drained** analysis uses effective-stress c′, φ′ (sand, or the long term). An **undrained** analysis is the short-term clay case: φ = 0 collapses the factors to N_c = 5.14 (5.7 Terzaghi), N_q = 1 and **N_γ = 0**, so the self-weight term vanishes." },
          { kind: "callout", tone: "warn", title: "Where is the water table?", text: "A water table inside the failure zone replaces γ with the submerged γ′ ≈ γ − 9.81 kN/m³ in the self-weight term, roughly halving it. Net capacity q_net = q_ult − q is what settlement and safety are judged on, since the excavated soil already imposed q." },
          { kind: "callout", tone: "define", title: "Every correction states its branch", text: "Shape, depth and inclination corrections each state which rule applied. A strip footing takes no shape correction (all s = 1.0); Meyerhof with φ < 10° sets s_q = s_γ = 1.0. Terzaghi and EC7 carry no depth factors, and Meyerhof with D_f = 0 takes d = 1.0. A vertical load takes no inclination reduction (all i = 1.0); a load steeper than the friction angle (α ≥ φ) drives i_γ to zero, so the self-weight term carries nothing." },
          { kind: "worked", example: BEARING_CAPACITY_EXAMPLE, note: "For this Meyerhof case N_c = 30.14, N_q = 18.40, N_γ = 15.67; with the depth factors and the surcharge (q = 18 kPa) the three terms give q_ult = 666.4 kPa — the cohesion term is zero here because it is a clean sand (c′ = 0)." },
        ],
      },
      {
        id: "allowable-and-sizing",
        title: "Allowable capacity, EC7 and sizing a footing",
        minutes: 10,
        summary: "Turn the ultimate capacity into a safe working value by a global FS or EC7 partial factors, and size the least footing that carries a load.",
        objectives: ["Compute the allowable capacity and load, or the EC7 design resistance", "Size the least footing for a required load"],
        blocks: [
          { kind: "prose", text: "Terzaghi and Meyerhof give a working-stress **allowable** pressure q_all = q_ult / FS, with a single global factor of safety FS ≈ 3 covering every uncertainty at once, and an allowable load Q_all = q_all·A. Eurocode 7 instead factors the **sources** of uncertainty: design strengths φ_d = arctan(tanφ′/γ_φ) and c_d = c′/γ_c, from which a **design resistance** q_Rd is computed and checked directly against the action." },
          { kind: "math", latex: "\\text{TER/MEY:}\\; q_{all} = \\dfrac{q_{ult}}{FS},\\; Q_{all} = q_{all}A \\qquad \\text{EC7:}\\; \\varphi_d = \\arctan\\dfrac{\\tan\\varphi'}{\\gamma_\\varphi},\\; c_d = \\dfrac{c'}{\\gamma_c} \\Rightarrow q_{Rd}", caption: "Global factor of safety versus EC7 partial factors on the ground strength." },
          { kind: "callout", tone: "define", title: "Two questions, one engine", text: "Solve for the capacity of a given footing (q_ult, q_net, q_all, Q_all), or for the footing size — the least width B whose allowable capacity carries a required load Q. Sizing iterates, because the self-weight term ½γB·N_γ itself grows with B; an impossible load is reported honestly rather than fabricated." },
          { kind: "figure", title: "Bearing capacity vs footing width, and the three-term split", caption: "Left: q_ult climbs with B as the self-weight term grows, with the operating point at B = 2 m. Right: q_ult split into cohesion, surcharge and self-weight — here all surcharge (360 kPa) and self-weight (306 kPa).", plot: BEARING_CAPACITY_EXAMPLE.plot as PlotSpec },
        ],
      },
    ],
    quiz: [
      { id: "bc-mechanism", topic: "failure-and-equation", core: true, prompt: "Ultimate bearing capacity is the contact pressure at which the soil:", choices: ["Reaches its liquid limit", "Fails in shear by forming a failure mechanism under the footing", "Becomes fully saturated", "Reaches maximum dry density"], answer: 1, points: 20, explanation: "q_ult is the pressure that forms the general shear-failure mechanism — a wedge driven down, radial fans, and passive wedges heaving up." },
      { id: "bc-three-terms", topic: "failure-and-equation", core: true, prompt: "The three terms of q_ult = c·N_c + q·N_q + ½γB·N_γ represent:", choices: ["Three different footings", "Cohesion, surcharge (embedment) and soil self-weight", "Three factors of safety", "Elastic, plastic and failure stages"], answer: 1, points: 20, explanation: "The terms are the cohesion resistance, the surcharge q = γ·D_f beside the footing, and the self-weight of the failing wedge." },
      { id: "bc-surcharge", topic: "failure-and-equation", prompt: "The surcharge at founding level is:", choices: ["q = γ·D_f", "q = c·N_c", "q = ½γB", "q = q_ult/FS"], mathChoices: true, answer: 0, points: 20, explanation: "The surcharge is the overburden pressure of the soil beside the footing at its founding depth, q = γ·D_f — deeper footings are stronger." },
      { id: "bc-factors", topic: "factors-and-drainage", core: true, prompt: "The bearing-capacity factors N_c, N_q, N_γ are functions of:", choices: ["The footing width only", "The friction angle φ", "The factor of safety", "The water content"], answer: 1, points: 20, explanation: "N_c, N_q and N_γ depend only on φ; they climb steeply as φ increases, which is why dense/stiff ground carries far more." },
      { id: "bc-undrained", topic: "factors-and-drainage", core: true, prompt: "In an undrained (φ = 0) analysis:", choices: ["N_γ becomes very large", "N_c = 5.14, N_q = 1 and N_γ = 0 (no self-weight term)", "The surcharge term vanishes", "Cohesion is ignored"], answer: 1, points: 20, explanation: "With φ = 0 the factors collapse to N_c = 5.14 (5.7 Terzaghi), N_q = 1 and N_γ = 0, so q_ult = c_u·N_c·(shape·depth) + q." },
      { id: "bc-water", topic: "factors-and-drainage", prompt: "A water table rising into the failure zone:", choices: ["Increases the self-weight term", "Reduces the self-weight term by replacing γ with the submerged γ′", "Has no effect on capacity", "Only changes the cohesion"], answer: 1, points: 20, explanation: "Below the water table the effective (submerged) unit weight γ′ ≈ γ − 9.81 applies, roughly halving the ½γB·N_γ term." },
      { id: "bc-allowable", topic: "allowable-and-sizing", core: true, prompt: "The allowable bearing pressure in a working-stress method is:", choices: ["q_ult × FS", "q_ult / FS", "q_ult + q", "q_ult − ½γB"], mathChoices: true, answer: 1, points: 20, explanation: "q_all = q_ult / FS, with FS ≈ 3 covering the combined uncertainty; the allowable load is Q_all = q_all·A." },
      { id: "bc-ec7", topic: "allowable-and-sizing", prompt: "Eurocode 7 differs from a global factor of safety by:", choices: ["Using a larger single factor", "Applying partial factors to the ground strength (tanφ′, c′) to get a design resistance", "Ignoring the surcharge", "Only working for strip footings"], answer: 1, points: 20, explanation: "EC7 weakens the strengths (φ_d = arctan(tanφ′/γ_φ), c_d = c′/γ_c) and computes a design resistance q_Rd checked against the design action." },
      { id: "bc-sizing", topic: "allowable-and-sizing", prompt: "Sizing a footing for a load needs iteration because:", choices: ["The factors change with load", "The self-weight term ½γB·N_γ grows with the width B being solved for", "The cohesion depends on B", "FS depends on B"], answer: 1, points: 20, explanation: "Since capacity depends on B through the self-weight term, q_all(B)·A(B) = Q is solved by bisection for the least width B." },
      { id: "bc-terzaghi-num", topic: "failure-and-equation", core: true, prompt: "Strip footing, B = 2 m, D_f = 1 m, γ = 18 kN/m³, c′ = 10 kPa, φ′ = 30° (Terzaghi factors from Bowles: N_c = 37.16, N_q = 22.46, N_γ = 19.70). What is q_ult?", choices: ["1,130 kPa", "776 kPa", "1,445 kPa", "372 kPa"], answer: 0, points: 20, explanation: "q_ult = 10×37.16 + 18×22.46 + 0.5×18×2×19.70 = 371.6 + 404.3 + 354.6 = 1,130 kPa (engine value 1,130.43 kPa). All three terms count." },
      { id: "bc-allow-num", topic: "allowable-and-sizing", prompt: "The worked strip footing has q_ult = 1,130 kPa. With a global factor of safety FS = 3, what is the allowable pressure?", choices: ["377 kPa", "1,130 kPa", "3,390 kPa", "1,133 kPa"], answer: 0, points: 20, explanation: "q_allow = q_ult/FS = 1,130/3 = 377 kPa — the working pressure the footing may actually carry." },
      { id: "bc-surcharge-num", topic: "failure-and-equation", prompt: "A footing sits at D_f = 1 m in soil with γ = 18 kN/m³. What is the surcharge q at founding level?", choices: ["18 kPa", "36 kPa", "9 kPa", "180 kPa"], answer: 0, points: 20, explanation: "q = γ·D_f = 18×1 = 18 kPa — the weight of the soil above founding level pressing down on the failure zone." },
      { id: "bc-term-split", topic: "failure-and-equation", prompt: "In the worked strip footing (q_ult = 1,130 kPa), which of the three terms contributes the most?", choices: ["The surcharge term (404 kPa)", "The cohesion term (372 kPa)", "The self-weight term (355 kPa)", "All three are equal"], answer: 0, points: 20, explanation: "Cohesion 10×37.16 = 372, surcharge 18×22.46 = 404, self-weight 0.5×18×2×19.70 = 355 kPa. The surcharge leads — embedment pays." },
      { id: "bc-undrained-num", topic: "factors-and-drainage", core: true, prompt: "Undrained clay, c_u = 60 kPa, strip footing at D_f = 1 m (γ = 18 kN/m³). What is q_ult?", choices: ["326 kPa", "308 kPa", "368 kPa", "60 kPa"], answer: 0, points: 20, explanation: "Undrained: N_c = 5.14, N_q = 1, N_γ = 0, so q_ult = 60×5.14 + 18×1 = 308.4 + 18 = 326 kPa." },
      { id: "bc-shape", topic: "factors-and-drainage", prompt: "A square footing on the same soil as a strip footing: how does its q_ult compare?", choices: ["Higher — the cohesion term carries a 1.3 shape factor", "Lower — squares are weaker", "The same — shape does not matter", "Zero — squares cannot be analysed"], answer: 0, points: 20, explanation: "Terzaghi's square footing: q_ult = 1.3·c·N_c + q·N_q + 0.4·γ·B·N_γ — the 1.3 on cohesion lifts it above the strip." },
      { id: "bc-water-num", topic: "factors-and-drainage", prompt: "The water table rises to founding level: γ = 18 becomes γ′ = 8.2 kN/m³. For the worked strip (B = 2 m, N_γ = 19.70), what happens to the self-weight term?", choices: ["354.6 → 161.5 kPa", "354.6 → 354.6 kPa", "354.6 → 708 kPa", "354.6 → 0 kPa"], answer: 0, points: 20, explanation: "Dry: 0.5×18×2×19.70 = 354.6 kPa; submerged: 0.5×8.2×2×19.70 = 161.5 kPa. The water table roughly halves that term." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "lateral-earth-pressure",
    title: "Lateral earth pressure & retaining walls",
    level: "Intermediate",
    domain: "Geotechnical",
    curriculumLevel: 400,
    prerequisites: ["mohr-coulomb"],
    icon: "layers",
    summary:
      "How hard retained soil pushes on a wall — active, passive or at-rest — by Rankine and Coulomb, with cohesion and its tension crack, a surcharge, a water table, wall friction and a battered face. Integrate the pressure into the resultant thrust at its line of action, then check a gravity wall against overturning, sliding and base bearing, all grounded in the engine.",
    outcomes: [
      "Distinguish the active, passive and at-rest states and the wall movement each needs",
      "Compute K_a, K_p and K₀ by Rankine, Coulomb and Jaky for any backfill",
      "Build the pressure profile with cohesion, surcharge and water, and locate the resultant thrust",
      "Check a gravity wall against overturning, sliding and base bearing",
    ],
    lessons: [
      {
        id: "states-and-coefficients",
        title: "Three states and their coefficients",
        minutes: 11,
        summary: "See why a wall's movement sets the pressure, and compute the active, passive and at-rest coefficients by Rankine, Coulomb and Jaky.",
        objectives: ["Relate wall movement to the active, passive and at-rest states", "Compute K_a, K_p and K₀ for a given backfill"],
        blocks: [
          { kind: "prose", text: "How hard soil pushes on a wall depends on how the wall **moves**. Let it yield away from the fill and the soil mobilises its shear strength to help hold itself up, so the push drops to a minimum — the **active** state, K_a. Push the wall into the fill and the soil resists, so the push climbs to a maximum — the **passive** state, K_p. A wall too stiff to move sits between them at the **at-rest** state, K₀." },
          { kind: "prose", text: "**Rankine (1857)** treats the soil as a mass at shear failure against a smooth vertical wall: K_a and K_p are then reciprocals and pure functions of φ. **Coulomb (1776)** analyses the sliding soil wedge and can additionally admit wall friction δ, a battered back face and a sloping surface — Rankine is its δ = 0, vertical-wall special case." },
          { kind: "math", latex: "K_a = \\dfrac{1-\\sin\\varphi}{1+\\sin\\varphi} = \\tan^2\\!\\left(45-\\tfrac{\\varphi}{2}\\right), \\qquad K_p = \\dfrac{1}{K_a}", caption: "Rankine coefficients for a level cohesionless backfill; for φ = 30°, K_a = ⅓ and K_p = 3." },
          { kind: "prose", text: "A rigid, unyielding wall (a propped basement wall, a box culvert) never reaches the active state and must carry the larger **at-rest** pressure. Jaky's K₀ = 1 − sinφ′ is the standard estimate for normally consolidated soil; over-consolidation raises it by OCR^{sinφ′}." },
          { kind: "math", latex: "K_0 = (1-\\sin\\varphi')\\,\\mathrm{OCR}^{\\sin\\varphi'}", caption: "At-rest coefficient (Jaky, with over-consolidation); OCR = 1 recovers K₀ = 1 − sinφ′." },
          { kind: "params", title: "Parameters", parameters: [
            { symbol: "H", name: "Retained height", role: "given", unit: "m" },
            { symbol: "\\gamma", name: "Backfill unit weight", role: "given", unit: "kN/m³" },
            { symbol: "\\varphi'", name: "Angle of shearing resistance", role: "given", unit: "°" },
            { symbol: "\\delta", name: "Wall friction (Coulomb)", role: "given", unit: "°" },
            { symbol: "K_a, K_p, K_0", name: "Active / passive / at-rest coefficient", role: "derived", unit: "—" },
          ] },
          { kind: "worked", example: LATERAL_EARTH_PRESSURE_EXAMPLE, note: "The lateral_earth_pressure result computes K_a = ⅓ for a 5 m wall retaining a sand at φ′ = 30° by Rankine active — the coefficient, the pressure profile and the resultant thrust are all shown and cross-checkable." },
        ],
      },
      {
        id: "pressure-profile",
        title: "Pressure profile, cohesion, water and the thrust",
        minutes: 11,
        summary: "Turn the coefficient into the pressure down the wall — with cohesion's tension crack, a surcharge and a water table — then integrate it into the resultant thrust at its line of action.",
        objectives: ["Build the active pressure profile with cohesion, surcharge and water", "Integrate the profile into the resultant thrust and its line of action"],
        blocks: [
          { kind: "prose", text: "The lateral effective pressure at any depth is σ′_h = K·σ′_v. For a dry cohesionless backfill that is a triangle growing linearly to K γ H at the base, so the **resultant thrust** is its area P = ½K γ H², acting at the centroid — a third of the height above the base." },
          { kind: "math", latex: "P = \\tfrac12 K\\gamma H^2 + K q H + \\tfrac12\\gamma_w h_w^2, \\qquad \\bar{y} = \\dfrac{\\sum P_i\\,y_i}{\\sum P_i}", caption: "Thrust as the sum of earth-triangle, surcharge-rectangle and water-triangle, at their combined line of action ȳ." },
          { kind: "prose", text: "**Cohesion** c′ shifts the active profile down by 2c′√K_a, making it negative near the top — the soil cannot pull on the wall, so instead a **tension crack** opens to the depth z_c = 2c′/(γ√K_a) and only below that does the wall feel pressure. A **surcharge** q adds a uniform K·q at every depth." },
          { kind: "math", latex: "\\sigma'_a = K_a\\,\\sigma'_v - 2c'\\sqrt{K_a}, \\qquad z_c = \\dfrac{2c'}{\\gamma\\sqrt{K_a}}", caption: "Active pressure with cohesion and the tension-crack depth where it first reaches zero." },
          { kind: "callout", tone: "warn", title: "Water pushes far harder than soil", text: "Below the water table the fill is buoyant (γ′ ≈ γ_sat − 9.81) so its push nearly halves — but water fills the gap with a full hydrostatic pressure acting at coefficient 1, not K. Poor drainage behind a wall is the classic cause of failure; the water thrust ½γ_w h² can dwarf the earth thrust." },
          { kind: "figure", title: "Lateral-pressure distribution down the wall", caption: "The active pressure grows linearly to 30 kPa at the base of the 5 m wall; its triangular resultant P = 75 kN/m acts a third of the height above the base.", plot: LATERAL_EARTH_PRESSURE_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "wall-stability",
        title: "Does the gravity wall stand?",
        minutes: 10,
        summary: "Combine the thrust with the wall's own weight to check overturning, sliding and base bearing.",
        objectives: ["Check overturning and sliding factors of safety", "Locate the resultant on the base and find the toe/heel pressures"],
        blocks: [
          { kind: "prose", text: "A gravity wall resists the horizontal thrust with its own weight W. Three checks decide it **in the traditional working-stress approach** (EC7 instead factors the actions and the ground strength — see the bearing-capacity chapter): **Overturning**: the restoring moment of W about the toe must beat the overturning moment P_h·ȳ, FS ≥ 2. **Sliding**: base friction W·tanδ_b plus base adhesion and any passive toe resistance must beat P_h, FS ≥ 1.5. Include P_p only where the toe soil is certain to remain; otherwise neglect it." },
          { kind: "math", latex: "FS_{ot} = \\dfrac{W\\,x_W}{P_h\\,\\bar{y}}, \\qquad FS_{sl} = \\dfrac{W\\tan\\delta_b + c_b B + P_p}{P_h}", caption: "Overturning and sliding factors of safety for a gravity wall." },
          { kind: "prose", text: "**Bearing**: the resultant of W and P must land within the **middle third** of the base (eccentricity e ≤ B/6) or the heel lifts off. The base pressure then runs linearly from q_toe to q_heel, and q_toe must stay under the allowable bearing capacity of the founding soil." },
          { kind: "math", latex: "e = \\dfrac{B}{2} - \\dfrac{\\sum M_{net}}{\\sum V}, \\qquad q_{toe,heel} = \\dfrac{\\sum V}{B}\\left(1 \\pm \\dfrac{6e}{B}\\right)", caption: "Eccentricity and the linear base-pressure distribution from toe to heel." },
          { kind: "callout", tone: "define", title: "One engine, two questions", text: "Solve for the earth thrust alone — the coefficient, pressure profile and resultant on any wall — or for wall stability, where the same thrust is combined with the wall's weight to return the three factors of safety, the eccentricity and the toe/heel pressures." },
          { kind: "callout", tone: "warn", title: "When the resultant leaves the middle third", text: "If the resultant lands outside the middle third (e > B/6), the heel lifts and the base bears on a reduced contact width 3·x̄, so the toe pressure spikes. If it falls outside the base entirely (x̄ ≤ 0), the wall has overturned — there is no contact width left and the bearing pressure is unbounded. Either way the step says so in words; a toe pressure in the millions of kPa is the engine telling you the wall has already failed, not a real pressure." },
          { kind: "worked", example: LATERAL_EARTH_PRESSURE_EXAMPLE, note: "For this 5 m Rankine active wall the factors of safety come out at 3.0 against overturning and 2.31 against sliding, the resultant stays inside the middle third, and the base pressure runs from 240 kPa at the toe to 0 at the heel." },
        ],
      },
    ],
    quiz: [
      { id: "lep-states", topic: "states-and-coefficients", core: true, prompt: "The active earth-pressure state (K_a, the minimum) is reached when the wall:", choices: ["Is pushed into the soil", "Yields away from the retained soil", "Does not move at all", "Is fully saturated"], answer: 1, points: 20, explanation: "Yielding away lets the soil mobilise its shear strength to hold itself up, dropping the push to its minimum — the active state." },
      { id: "lep-passive", topic: "states-and-coefficients", core: true, prompt: "For φ′ = 30°, Rankine gives K_a = ⅓. The passive coefficient K_p is:", choices: ["Also ⅓", "3 (the reciprocal)", "1", "0"], answer: 1, points: 20, explanation: "Rankine active and passive coefficients are reciprocals, so K_p = 1/K_a = 3 — passive resistance is nine times the active push here." },
      { id: "lep-atrest", topic: "states-and-coefficients", prompt: "A rigid, unyielding wall (e.g. a propped basement wall) should be designed for:", choices: ["The active pressure K_a", "The at-rest pressure K₀", "Zero pressure", "The passive pressure K_p"], answer: 1, points: 20, explanation: "A wall too stiff to move never reaches the active state, so it carries the larger at-rest pressure, K₀ = 1 − sinφ′ (Jaky, for normally consolidated soil)." },
      { id: "lep-coulomb", topic: "states-and-coefficients", prompt: "Coulomb's theory can account for something Rankine's cannot, namely:", choices: ["The unit weight of the soil", "Wall friction δ and a battered back face", "The height of the wall", "The friction angle φ"], answer: 1, points: 20, explanation: "Coulomb analyses the sliding wedge and admits wall friction δ, a battered face and a sloping surface; Rankine is the smooth vertical-wall special case." },
      { id: "lep-thrust", topic: "pressure-profile", core: true, prompt: "For a dry cohesionless backfill the resultant active thrust per metre of wall is:", choices: ["K_a·γ·H", "½·K_a·γ·H²", "K_a·γ·H²", "2·K_a·γ·H"], mathChoices: true, answer: 1, points: 20, explanation: "The triangular pressure integrates to P = ½K_a γ H², acting at the centroid — one third of the height above the base." },
      { id: "lep-crack", topic: "pressure-profile", core: true, prompt: "A cohesive backfill in the active state opens a tension crack because:", choices: ["The soil is too dry", "Cohesion makes the computed pressure negative near the surface, and soil cannot pull on the wall", "The wall is too stiff", "The water table is too high"], answer: 1, points: 20, explanation: "Cohesion shifts the profile down by 2c′√K_a, making it negative at the top; since soil cannot pull, a crack opens to depth z_c = 2c′/(γ√K_a)." },
      { id: "lep-water", topic: "pressure-profile", prompt: "Behind a wall with no drainage, the water pressure is dangerous because it:", choices: ["Acts with coefficient K, like the soil", "Acts with a coefficient of 1 (full hydrostatic), often dwarfing the earth thrust", "Reduces the total thrust", "Only acts above the water table"], answer: 1, points: 20, explanation: "Water pushes at coefficient 1 while soil pushes at K < 1; the hydrostatic thrust ½γ_w h² can far exceed the earth thrust, so drainage is a design decision." },
      { id: "lep-overturning", topic: "wall-stability", core: true, prompt: "The overturning check on a gravity wall compares:", choices: ["Weight against thrust directly", "The restoring moment of the weight about the toe against the overturning moment of the thrust", "Toe pressure against heel pressure", "K_a against K_p"], answer: 1, points: 20, explanation: "FS_ot = (W·x_W)/(P_h·ȳ): the wall's weight provides a restoring moment about the toe that must beat the thrust's overturning moment, with FS ≥ 2." },
      { id: "lep-eccentricity", topic: "wall-stability", prompt: "To keep the whole base of a gravity wall in compression, the resultant must fall:", choices: ["At the toe", "Within the middle third of the base (e ≤ B/6)", "At the heel", "Outside the base"], answer: 1, points: 20, explanation: "If e ≤ B/6 the resultant lies in the middle third and the base pressure is compressive everywhere; beyond that the heel lifts off." },
      { id: "lep-ka-num", topic: "states-and-coefficients", core: true, prompt: "For φ′ = 30°, what is the Rankine active coefficient K_a?", choices: ["0.333", "3.0", "0.50", "1.0"], answer: 0, points: 20, explanation: "K_a = tan²(45° − φ′/2) = tan²(30°) = 0.577² = 0.333 — the wall yields away and the soil relaxes to a third of its at-rest push." },
      { id: "lep-k0-num", topic: "states-and-coefficients", prompt: "For φ′ = 30°, what is Jaky's at-rest coefficient K₀?", choices: ["0.50", "0.33", "3.0", "0.87"], answer: 0, points: 20, explanation: "K₀ = 1 − sin φ′ = 1 − 0.5 = 0.50 — the pressure a rigid, unyielding wall must be designed for." },
      { id: "lep-thrust-num", topic: "pressure-profile", core: true, prompt: "A 4 m wall retains dry cohesionless soil (K_a = ⅓, γ = 18 kN/m³). What is the active thrust per metre of wall?", choices: ["48 kN/m", "96 kN/m", "24 kN/m", "12 kN/m"], answer: 0, points: 20, explanation: "P_a = ½·K_a·γ·H² = 0.5×(1/3)×18×16 = 48 kN/m — the area of the triangular pressure diagram." },
      { id: "lep-line-num", topic: "pressure-profile", prompt: "Where does that active thrust act on the 4 m wall?", choices: ["H/3 above the base (1.33 m)", "H/2 above the base", "At the top of the wall", "At the base"], answer: 0, points: 20, explanation: "The pressure diagram is triangular, so its resultant acts at its centroid — H/3 = 1.33 m above the base." },
      { id: "lep-surcharge-num", topic: "pressure-profile", prompt: "A uniform surcharge q_s = 10 kPa sits behind the same wall (K_a = ⅓, H = 4 m). What extra thrust does it add?", choices: ["13.3 kN/m", "6.7 kN/m", "40 kN/m", "3.3 kN/m"], answer: 0, points: 20, explanation: "The surcharge adds a rectangular pressure K_a·q_s, so ΔP = (1/3)×10×4 = 13.3 kN/m — acting at mid-height, H/2." },
      { id: "lep-crack-num", topic: "pressure-profile", core: true, prompt: "A cohesive backfill has c′ = 20 kPa, γ = 18 kN/m³, K_a = ⅓. How deep is the tension crack?", choices: ["3.85 m", "2.22 m", "7.70 m", "1.11 m"], answer: 0, points: 20, explanation: "z_c = 2c′/(γ√K_a) = 40/(18×0.577) = 3.85 m — above this depth the computed pressure is negative, so the soil cracks and the pressure there is taken as zero." },
      { id: "lep-slide-num", topic: "wall-stability", prompt: "A gravity wall weighs W = 200 kN/m, faces thrust P_a = 48 kN/m, and the base friction is μ = 0.5. What is the sliding factor of safety?", choices: ["2.08", "4.17", "1.04", "0.48"], answer: 0, points: 20, explanation: "FS = μ·W/P_a = 0.5×200/48 = 2.08 — the friction under the base must hold back the thrust." },
      { id: "lep-ot-num", topic: "wall-stability", prompt: "A gravity wall has a restoring moment of 300 kN·m/m about the toe and an overturning moment of 120 kN·m/m. What is the overturning factor of safety?", choices: ["2.5", "0.4", "1.5", "3.0"], answer: 0, points: 20, explanation: "FS = restoring/overturning = 300/120 = 2.5 — comfortably above the usual 1.5 minimum for a gravity wall." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "open-channel",
    title: "Open-channel flow",
    level: "Intermediate",
    domain: "Hydraulics",
    curriculumLevel: 300,
    prerequisites: [],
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
          { kind: "worked", example: MANNING_EXAMPLE, note: "The Manning result computes the discharge and hydraulic quantities for the worked channel geometry." },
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
          { kind: "worked", example: MANNING_CIRCULAR_EXAMPLE, note: "The Manning result solves for normal depth in a 1.2 m pipe carrying 1.5 m³/s: y_n = 0.676 m, found by the bisection trace shown, then the full hydraulic picture follows — every value cross-checkable from its worked steps." },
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
          { kind: "math", latex: "E = y + \\dfrac{V^2}{2g}", caption: "Specific energy in a rectangular channel (α = 1)." },
          {
            kind: "math",
            latex: "y_c = \\left(\\dfrac{q^2}{g}\\right)^{1/3}, \\qquad E_{\\min} = \\tfrac{3}{2}\\,y_c, \\qquad Fr = 1 \\text{ at } y_c",
            caption: "Critical depth in a rectangular channel (per unit width q): the depth at which the Froude number is 1 and specific energy is minimum.",
          },
          {
            kind: "prose",
            text: "For the rectangular channel carrying q = 3 m²/s, y_c = (3²/9.81)^(1/3) = 0.972 m and E_min = 1.5 × 0.972 = 1.458 m — the minimum specific energy, at Fr = 1. The hydraulic-jump result in the next lesson carries the same critical-depth step: the jump straddles critical, y₁ = 0.5 m < y_c < y₂ = 1.682 m.",
          },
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
          { kind: "worked", example: HYDRAULIC_JUMP_EXAMPLE, note: "The hydraulic-jump result gives the paired sequent depths and the energy dissipated across the jump — the exact transition described above, every value cross-checkable from its worked steps." },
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
      { id: "oc-manning-num", topic: "uniform-flow", core: true, scenario: "oc-rect-2x1", prompt: "A rectangular channel (b = 2 m, y = 1 m, n = 0.03) runs on a slope S = 0.001. What is the discharge?", choices: ["1.33 m³/s", "0.66 m³/s", "2.66 m³/s", "2.11 m³/s"], answer: 0, points: 20, explanation: "A = 2 m², P = 4 m, R = 0.5 m; V = (1/0.03)×0.5^(2/3)×√0.001 = 0.66 m/s, so Q = V·A = 1.33 m³/s." },
      { id: "oc-vel-num", topic: "uniform-flow", scenario: "oc-rect-2x1", prompt: "In the same channel (b = 2 m, y = 1 m, n = 0.03, S = 0.001), what is the mean velocity?", choices: ["0.66 m/s", "1.33 m/s", "0.33 m/s", "2.11 m/s"], answer: 0, points: 20, explanation: "V = (1/n)·R^(2/3)·√S = (1/0.03)×0.5^(2/3)×√0.001 = 0.66 m/s — the discharge question uses the same numbers, so this is the velocity behind it." },
      { id: "oc-fr-num", topic: "critical-flow", core: true, prompt: "A channel flows at V = 2 m/s with depth y = 0.5 m. What is the Froude number — and the regime?", choices: ["0.90 — subcritical", "1.81 — supercritical", "0.45 — subcritical", "0.41 — subcritical"], answer: 0, points: 20, explanation: "Fr = V/√(g·y) = 2/√(9.81×0.5) = 0.90 < 1 — subcritical (tranquil) flow." },
      { id: "oc-yc-num", topic: "critical-flow", core: true, prompt: "A rectangular channel carries q = 2 m²/s per metre width. What is the critical depth?", choices: ["0.74 m", "0.41 m", "1.48 m", "0.20 m"], answer: 0, points: 20, explanation: "y_c = (q²/g)^(1/3) = (4/9.81)^(1/3) = 0.74 m — the depth of minimum specific energy for this discharge." },
      { id: "oc-jump-num", topic: "hydraulic-jump", prompt: "A hydraulic jump starts at y₁ = 0.3 m with Fr₁ = 4. What is the sequent depth y₂?", choices: ["1.55 m", "0.60 m", "1.20 m", "3.10 m"], answer: 0, points: 20, explanation: "y₂/y₁ = ½(−1 + √(1 + 8Fr₁²)) = ½(−1 + √129) = 5.18, so y₂ = 0.3×5.18 = 1.55 m." },
      { id: "oc-energy-num", topic: "critical-flow", prompt: "A channel flows at y = 1 m with V = 2 m/s. What is the specific energy?", choices: ["1.20 m", "1.00 m", "1.41 m", "0.80 m"], answer: 0, points: 20, explanation: "E = y + V²/2g = 1 + 4/19.62 = 1.20 m — depth plus the velocity head." },
      { id: "oc-slope-num", topic: "uniform-flow", prompt: "Manning's equation: to double the discharge (same section, same n), the bed slope must change by:", choices: ["Four times steeper", "Twice as steep", "Half as steep", "Unchanged"], answer: 0, points: 20, explanation: "Q ∝ √S, so doubling Q needs four times the slope — slope is the weakest lever in Manning's equation." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "slope-stability",
    title: "Slope stability & the factor of safety",
    level: "Advanced",
    domain: "Geotechnical",
    curriculumLevel: 300,
    prerequisites: ["mohr-coulomb"],
    icon: "layers",
    summary: "Grade any slope against shear failure — the infinite slope, Culmann's planar wedge, or a circular slip by the Fellenius and Bishop method of slices — carrying cohesion, friction, pore pressure and a surcharge, and either reporting the factor of safety or inverting for the critical height, grounded in the engine.",
    outcomes: [
      "Define the factor of safety as resistance over demand along a slip surface",
      "Apply the infinite-slope formula and show how pore pressure lowers FS",
      "Contrast the Fellenius and simplified Bishop methods for a circular slip",
    ],
    lessons: [
      {
        id: "factor-of-safety",
        title: "Strength, demand and the factor of safety",
        minutes: 9,
        summary: "Build the factor of safety from the Mohr–Coulomb strength on a slip surface over the shear it must carry.",
        objectives: ["Distinguish driving from resisting action", "State the drained strength and why effective stress governs"],
        blocks: [
          { kind: "prose", text: "A slope fails when the **shear stress** along some surface exceeds the **shear strength** the soil can mobilise there. The **factor of safety** is the ratio of the two, evaluated along the most dangerous surface: FS > 1 stands with margin, FS = 1 is limiting equilibrium, FS < 1 has already moved." },
          { kind: "math", latex: "\\tau_f = c' + (\\sigma_n - u)\\tan\\varphi', \\qquad FS = \\dfrac{\\sum \\text{resisting}}{\\sum \\text{driving}}", caption: "Mohr–Coulomb drained strength on the slip surface, and FS as resistance over demand." },
          { kind: "callout", tone: "warn", title: "Water is the usual culprit", text: "Pore pressure u cuts the effective normal stress σ_n − u, so it removes frictional strength without touching cohesion or the driving shear. Most slope failures follow rain or a rising water table — the numerator of FS shrinks while the demand stays put." },
          { kind: "worked", example: SLOPE_STABILITY_EXAMPLE, note: "The slope_stability result forms FS from first principles for a cohesionless slope at 18° with a pore-pressure ratio r_u = 0.3: σ_n = 72.36 kPa, u = 24 kPa, τ_f = 25.71 kPa against a driving τ = 23.51 kPa, giving FS = 1.094 — every value cross-checkable from its worked steps." },
          {
            kind: "callout",
            tone: "note",
            title: "The engine says so, not just the number",
            text: "The factor of safety is also a **check**: FS ≥ 1 passes the stability check and the result reads ok; FS < 1 fails it and the result reports **anomaly**. A wet Culmann wedge at FS = 0.778 reads anomaly, not ok — the number and the verdict agree. And a bare pass is not a design pass: the engine also runs an **advisory design-target check** — FS ≥ 1.5 for a permanent slope, FS ≥ 1.3 for temporary works (BS 6031:2009), or a target you set yourself. A slope at FS = 1.2 is stable but below the 1.5 target: the result still reads ok, and the check states the shortfall without flipping the verdict.",
          },
          {
            kind: "callout",
            tone: "warn",
            title: "The critical height, stated either way",
            text: "A cohesionless slope has no critical height at all — its FS (1.586 at β = 20°, φ′ = 30°) never changes with depth, so it is unconditionally stable or unsafe at that angle. A cohesive slope does: c′ = 10 kPa, β = 30° gives H_c = 6.00 m at FS = 1 — safer below it, less safe above it.",
          },
        ],
      },
      {
        id: "infinite-slope",
        title: "The infinite slope and pore water",
        minutes: 10,
        summary: "Solve a long uniform slope in closed form, and see the dry cohesionless limit and the effect of pore pressure.",
        objectives: ["Apply the infinite-slope factor of safety", "Explain the tanφ′/tanβ limit and how r_u reduces FS"],
        blocks: [
          { kind: "prose", text: "When a slope is long and uniform and the failure plane runs **parallel to the surface** at depth z, a single column of unit width captures the whole problem. FS is a closed form; for a **dry cohesionless** slope it reduces to the classic FS = tanφ′/tanβ — the slope stands as long as its angle is below the friction angle, whatever its height." },
          { kind: "math", latex: "FS = \\dfrac{c' + (\\gamma z\\cos^2\\beta - u)\\tan\\varphi'}{\\gamma z\\sin\\beta\\cos\\beta} \\;\\xrightarrow{\\,c'=0,\\ u=0\\,}\\; \\dfrac{\\tan\\varphi'}{\\tan\\beta}", caption: "Infinite-slope FS; the dry cohesionless limit is tanφ′/tanβ." },
          { kind: "math", latex: "u = r_u\\,\\gamma z \\qquad\\text{or}\\qquad u = \\gamma_w\\,z\\cos^2\\beta \\ \\ (\\text{slope-parallel seepage})", caption: "Pore pressure as an averaged ratio r_u, or from steady seepage parallel to the slope." },
          { kind: "worked", example: SLOPE_STABILITY_EXAMPLE, note: "The same 18° slope would sit comfortably above 1 when dry (tan28°/tan18° ≈ 1.64), but the pore-pressure ratio r_u = 0.3 pulls it down to FS = 1.094 — marginal, and one wet season from failure." },
          { kind: "figure", title: "Factor of safety versus slope angle", caption: "FS is high at shallow angles, crosses the green FS = 1 limit-equilibrium line near the 18° operating slope (FS = 1.094), and falls to zero around 57° where the effective normal stress vanishes at this pore pressure.", plot: SLOPE_STABILITY_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "method-of-slices",
        title: "Circular slips: Fellenius and Bishop",
        minutes: 11,
        summary: "Divide a rotational sliding mass into slices and assemble the factor of safety two classic ways.",
        objectives: ["Explain what a slice contributes to the moment balance", "Contrast the Fellenius and simplified Bishop solutions"],
        blocks: [
          { kind: "prose", text: "Most real failures are **rotational**, on a curved surface well modelled by a circular arc. The sliding mass is cut into vertical **slices**; taking moments about the circle's centre, each slice's weight drives failure through W sinα while the strength on its base resists. The two classic solutions differ only in how they treat the forces **between** slices." },
          { kind: "math", latex: "FS_{Fell} = \\dfrac{\\sum\\left[c'\\ell + (W\\cos\\alpha - u\\ell)\\tan\\varphi'\\right]}{\\sum W\\sin\\alpha}", caption: "Fellenius (ordinary): each slice resolved normal to its base — direct, generally conservative, no iteration." },
          { kind: "math", latex: "FS_{Bishop} = \\dfrac{\\sum \\dfrac{c'b + (W - ub)\\tan\\varphi'}{m_\\alpha}}{\\sum W\\sin\\alpha}, \\quad m_\\alpha = \\cos\\alpha\\left(1 + \\dfrac{\\tan\\alpha\\,\\tan\\varphi'}{FS}\\right)", caption: "Bishop simplified: FS appears on both sides through m_α, so it is solved by iteration from the Fellenius seed." },
          { kind: "callout", tone: "note", title: "Which to trust", text: "Fellenius needs no iteration and is **generally** conservative — usually a few percent below Bishop — so it is a quick lower bound, but it is not guaranteed safe in every case (notably at high pore pressure); Bishop is the everyday standard. Bishop keeps vertical equilibrium of each slice, comes out a few percent higher, and lands much closer to rigorous methods. The engine returns both from one run, and a factor of safety is always reported with the geometry, parameters and groundwater it assumed." },
          { kind: "worked", example: SLOPE_STABILITY_EXAMPLE, note: "The same engine that solves this infinite slope also builds the circular slip: choose Method of slices and it cuts the mass, sums the moments, and returns both FS(Fellenius) and the iterated FS(Bishop) — every slice's weight, base angle and pore pressure shown." },
        ],
      },
    ],
    quiz: [
      { id: "ss-stability-check", topic: "factor-of-safety", core: true, prompt: "A slope returns FS = 0.85. What does the platform report?", choices: ["ok, with FS = 0.85", "anomaly — the stability check (FS ≥ 1) fails", "A critical height instead", "Nothing — the run is rejected"], answer: 1, points: 20, explanation: "FS < 1 means the driving shear exceeds the available strength, so the slope fails the FS ≥ 1 stability check and the result reports anomaly. FS = 1 is limiting equilibrium; only FS ≥ 1 passes." },
      { id: "ss-design-target-check", topic: "factor-of-safety", core: true, prompt: "A permanent slope returns FS = 1.2. What does the platform report?", choices: ["anomaly — the design target fails", "ok — stable, but below the 1.5 design target (advisory)", "ok, with no mention of the target", "Nothing — the run is rejected"], answer: 1, points: 20, explanation: "FS = 1.2 is above 1, so the slope stands and the result reads ok. The design-target check is advisory: it states that 1.2 is below the 1.5 target for a permanent slope (BS 6031:2009) without flipping the verdict — a bare pass is not a design pass." },
      { id: "ss-definition", topic: "factor-of-safety", core: true, prompt: "The factor of safety of a slope is the ratio of:", choices: ["Demand to resistance", "Resistance to demand", "Slope angle to height", "Water to soil"], answer: 1, points: 20, explanation: "FS compares the available shear strength (resistance) with the mobilized shear stress (demand)." },
      { id: "ss-pore", topic: "factor-of-safety", core: true, prompt: "If total stress stays fixed and pore pressure rises, the available frictional strength:", choices: ["Rises", "Falls, because effective stress σ_n − u falls", "Is unchanged", "Becomes the cohesion"], answer: 1, points: 20, explanation: "Strength is c′ + (σ_n − u)tanφ′; raising u lowers the effective normal stress and so the frictional part." },
      { id: "ss-dry-limit", topic: "infinite-slope", core: true, mathChoices: true, prompt: "For a dry, cohesionless infinite slope, the factor of safety reduces to:", choices: ["tanβ / tanφ′", "tanφ′ / tanβ", "c′ / (γz)", "cosβ / cosφ′"], answer: 1, points: 20, explanation: "With c′ = 0 and u = 0 the closed form collapses to FS = tanφ′/tanβ — stable while β < φ′, regardless of height." },
      { id: "ss-ru", topic: "infinite-slope", prompt: "Raising the pore-pressure ratio r_u on an infinite slope:", choices: ["Raises FS", "Lowers FS", "Leaves FS unchanged", "Only changes the slope angle"], answer: 1, points: 20, explanation: "A larger r_u means more pore pressure u = r_u·γz, cutting the effective normal stress and the frictional strength, so FS falls." },
      { id: "ss-bishop", topic: "method-of-slices", core: true, prompt: "Bishop's simplified method is solved by iteration because:", choices: ["It ignores all slice forces", "The factor of safety appears on both sides of the equation, in m_α", "It has no closed form for the slice weight", "It requires the water table"], answer: 1, points: 20, explanation: "m_α contains FS, so FS appears on both sides; the solution starts from the Fellenius value and repeats until it settles." },
      { id: "ss-fellenius", topic: "method-of-slices", prompt: "Compared with Bishop, the Fellenius (ordinary) method is:", choices: ["Always higher", "A conservative lower bound needing no iteration", "Only valid for dry slopes", "The rigorous benchmark"], answer: 1, points: 20, explanation: "Fellenius ignores inter-slice forces and resolves each slice normal to its base, giving a direct, always-conservative FS." },
      { id: "ss-temporary-target", topic: "factor-of-safety", prompt: "BS 6031:2009 gives a design target of FS ≥ 1.3 for:", choices: ["Permanent slopes", "Temporary works", "All slopes regardless", "Only dams"], answer: 1, points: 20, explanation: "BS 6031:2009 targets FS ≥ 1.5 for permanent slopes and FS ≥ 1.3 for temporary works; the slope class selects which target the advisory design-target check uses." },
      { id: "ss-critical-height", topic: "factor-of-safety", prompt: "The critical height H_c of a cohesive slope is the height at which:", choices: ["FS = 1 (limiting equilibrium)", "FS = 1.5", "The slope angle equals φ′", "Pore pressure reaches zero"], answer: 0, points: 20, explanation: "At H_c the slope is at limiting equilibrium (FS = 1) — safer below it, less safe above it. A cohesionless slope has no critical height: its FS never changes with depth." },
      { id: "ss-inf-num", topic: "infinite-slope", core: true, prompt: "A dry, cohesionless infinite slope sits at β = 20° in soil with φ′ = 30°. What is its factor of safety?", choices: ["1.59", "0.63", "1.09", "2.00"], answer: 0, points: 20, explanation: "FS = tanφ′/tanβ = tan30°/tan20° = 0.577/0.364 = 1.59 — the dry cohesionless limit, independent of depth." },
      { id: "ss-inf-ru-num", topic: "infinite-slope", core: true, prompt: "The same slope (β = 20°, φ′ = 30°) now has pore-pressure ratio r_u = 0.3. What is its factor of safety?", choices: ["1.11", "1.59", "0.78", "0.70"], answer: 0, points: 20, explanation: "FS = (1 − r_u)·tanφ′/tanβ = 0.7×1.59 = 1.11 — the pore pressure eats 30% of the frictional strength, and the slope drops toward the 1.0 limit." },
      { id: "ss-coh-num", topic: "infinite-slope", prompt: "An infinite slope has c′ = 10 kPa, γ = 18 kN/m³, z = 3 m, β = 20°, φ′ = 25° (dry). What is its factor of safety?", choices: ["1.86", "1.28", "0.54", "3.20"], answer: 0, points: 20, explanation: "FS = (c′ + γz·cos²β·tanφ′)/(γz·sinβ·cosβ) = (10 + 22.2)/17.4 = 1.86 — the cohesion term lifts it well above the cohesionless 1.28." },
      { id: "ss-hc-num", topic: "factor-of-safety", prompt: "Culmann's critical height: c′ = 15 kPa, γ = 18 kN/m³, β = 45°, φ′ = 20°. What is H_c?", choices: ["23.6 m", "11.8 m", "47.3 m", "3.8 m"], answer: 0, points: 20, explanation: "H_c = 4c′·sinβ·cosφ′/(γ(1 − cos(β−φ′))) = 4×15×0.707×0.940/(18×0.0937) = 23.6 m — above this height the slope cannot stand." },
      { id: "ss-fs-meaning", topic: "factor-of-safety", prompt: "A permanent slope returns FS = 1.5. What does that number mean?", choices: ["Resistance exceeds demand by 50%", "The slope will fail", "The slope is at limiting equilibrium", "The factor of safety is 50%"], answer: 0, points: 20, explanation: "FS = resistance/demand = 1.5, so the available strength is half as much again as the shear the slope must carry." },
      { id: "ss-target-num", topic: "factor-of-safety", prompt: "A temporary slope returns FS = 1.35. BS 6031:2009 sets the temporary-works target at 1.3. What does the platform report?", choices: ["ok — above the 1.3 temporary target", "anomaly — below the 1.5 permanent target", "ok — no target applies", "anomaly — FS < 1"], answer: 0, points: 20, explanation: "The target follows the slope class: temporary works need only 1.3, so 1.35 passes (the advisory note records the margin). A permanent slope at 1.35 would read ok-but-below-target." },
      { id: "ss-bishop-vs", topic: "method-of-slices", prompt: "Bishop's simplified method, on the same slip circle as Fellenius, usually gives a factor of safety that is:", choices: ["Higher — Fellenius ignores interslice shear and underestimates", "Lower", "Equal, always", "Higher only in dry soil"], answer: 0, points: 20, explanation: "Fellenius drops the interslice forces entirely, which underestimates the resistance — Bishop restores the horizontal interslice forces and typically lands a few percent higher." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "pressure-pipe-flow",
    title: "Pressure pipe flow & head loss",
    level: "Intermediate",
    domain: "Hydraulics",
    curriculumLevel: 300,
    prerequisites: [],
    icon: "activity",
    summary: "Head loss in a full-bore pipe running under pressure — the velocity from continuity, the regime from the Reynolds number, the friction factor from Colebrook–White (or Swamee–Jain), and the loss from Darcy–Weisbach; the Hazen–Williams shortcut for water; minor fitting losses; and solving for whichever quantity is unknown — all grounded in the engine.",
    outcomes: [
      "Turn a discharge into a velocity and a Reynolds number, and read the flow regime",
      "Pick the right friction-factor law — laminar 64/Re, Colebrook–White or Swamee–Jain — and apply Darcy–Weisbach",
      "Use Hazen–Williams for water and add minor fitting losses",
      "Solve for the head loss, the discharge a head can drive, or the diameter a loss budget needs",
    ],
    lessons: [
      {
        id: "darcy-weisbach",
        title: "Head loss and the Darcy–Weisbach equation",
        minutes: 10,
        summary: "Turn a discharge into a velocity, sort the regime with the Reynolds number, and convert the friction factor into a head loss.",
        objectives: ["Get the velocity from continuity and the Reynolds number from it", "Apply Darcy–Weisbach hf = f·(L/D)·V²/2g"],
        blocks: [
          { kind: "prose", text: "A pipe running **full** carries flow under pressure, with no free surface: the driving force is the fall of the energy (hydraulic) grade line, and friction against the wall dissipates it. The bore fixes the flow area, **continuity** turns the discharge into a mean velocity, and the **Reynolds number** — inertial forces over viscous forces — then decides whether the flow is laminar or turbulent." },
          { kind: "params", title: "Nomenclature", parameters: [
            { symbol: "L", name: "Pipe length", role: "given", unit: "m" },
            { symbol: "D", name: "Internal diameter", role: "given", unit: "m" },
            { symbol: "Q", name: "Discharge", role: "given", unit: "m³/s" },
            { symbol: "V", name: "Mean velocity (Q/A)", role: "derived", unit: "m/s" },
            { symbol: "\\nu", name: "Kinematic viscosity", role: "given", unit: "m²/s" },
            { symbol: "Re", name: "Reynolds number (VD/ν)", role: "derived", unit: "" },
            { symbol: "f", name: "Darcy friction factor", role: "derived", unit: "" },
            { symbol: "h_f", name: "Friction head loss", role: "derived", unit: "m" },
          ] },
          { kind: "math", latex: "A = \\dfrac{\\pi}{4}D^2, \\quad V = \\dfrac{Q}{A}, \\quad Re = \\dfrac{V\\,D}{\\nu}", caption: "Flow area, mean velocity from continuity, and the Reynolds number." },
          { kind: "math", latex: "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^2}{2g}", caption: "The Darcy–Weisbach friction head loss — general for any fluid once f is known." },
          { kind: "worked", example: PIPE_FLOW_EXAMPLE, note: "The pipe-flow result works a 1 km, 300 mm cast-iron main carrying Q = 0.1 m³/s: continuity gives V = 0.1/0.070686 = 1.4147 m/s, the Reynolds number Re = 1.4147·0.3/1.004e-6 = 422,724 is turbulent, and Darcy–Weisbach turns f = 0.015218 into hf = 5.175 m — every step cross-checkable." },
          { kind: "figure", title: "The Moody chart with this pipe's operating point", caption: "The friction factor against Reynolds number on log–log axes: the laminar f = 64/Re line, the turbulent Colebrook–White curve for ε/D = 1.5×10⁻⁴, and the transitional band. The operating point Re = 422,724, f = 0.015218 is the value Darcy–Weisbach turns into 5.175 m of loss.", plot: PIPE_FLOW_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "friction-factor",
        title: "The friction factor: laminar to turbulent",
        minutes: 10,
        summary: "Choose the right friction-factor law from the regime — exact in laminar flow, implicit Colebrook–White or explicit Swamee–Jain in turbulent flow.",
        objectives: ["Use f = 64/Re in laminar flow", "Apply Colebrook–White (and its Swamee–Jain approximation) in turbulent flow"],
        blocks: [
          { kind: "prose", text: "The friction factor depends on the regime. In **laminar** flow (Re ≤ 2300) it is exactly **f = 64/Re** — independent of roughness, because the wall texture is buried in a viscous sublayer. Above the **transitional** band (2300–4000) the flow is **turbulent** and f depends on both Re and the **relative roughness ε/D** through the Colebrook–White law." },
          { kind: "math", latex: "f_{\\text{lam}} = \\dfrac{64}{Re}, \\qquad \\dfrac{1}{\\sqrt{f}} = -2\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{2.51}{Re\\sqrt{f}}\\right)", caption: "Hagen–Poiseuille (laminar) and Colebrook–White (turbulent) friction factors." },
          { kind: "callout", tone: "warn", title: "Colebrook–White is implicit", text: "f appears on both sides, so it cannot be rearranged — it is solved by iteration. The explicit Swamee–Jain formula reproduces it to within about 2 % in one evaluation and makes an excellent first guess." },
          { kind: "math", latex: "f_{\\text{SJ}} = \\dfrac{0.25}{\\left[\\log_{10}\\!\\left(\\dfrac{\\varepsilon}{3.7D} + \\dfrac{5.74}{Re^{0.9}}\\right)\\right]^2}", caption: "The explicit Swamee–Jain approximation to Colebrook–White." },
          { kind: "callout", tone: "note", title: "The Moody chart", text: "Plotting f against Re on log–log axes for a family of ε/D lines is the classic Moody chart: the laminar 64/Re line, the turbulent curves that fall then flatten to a fully-rough floor set by ε/D, and the transitional band between them. Any pipe's operating point (Re, f) sits on the curve for its own relative roughness." },
        ],
      },
      {
        id: "hazen-williams-unknowns",
        title: "Hazen–Williams, minor losses & solving for the unknown",
        minutes: 10,
        summary: "Use the water-only Hazen–Williams shortcut, add minor fitting losses, and solve for whichever quantity the problem leaves unknown.",
        objectives: ["Apply Hazen–Williams for clean-water mains", "Add minor losses ΣK·V²/2g and solve for head loss, discharge or diameter"],
        blocks: [
          { kind: "prose", text: "For clean water near 15–20 °C the empirical **Hazen–Williams** formula skips the friction factor entirely: one roughness coefficient C (higher = smoother — cast iron ≈ 130, PVC ≈ 150) drives a power law in discharge and diameter. It is quick and standard for water-distribution mains, but — unlike Darcy–Weisbach — it is dimensional, water-specific, and inaccurate outside ordinary distribution velocities." },
          { kind: "math", latex: "h_f = \\dfrac{10.67\\,L\\,Q^{1.852}}{C^{1.852}\\,D^{4.87}} \\qquad (\\text{SI, water})", caption: "The Hazen–Williams head loss." },
          { kind: "prose", text: "Bends, valves, entries and exits each shed a local head **K·V²/2g**; their coefficients sum to ΣK and add to the friction loss, **h = hf + ΣK·V²/2g**. For a long transmission main friction dominates; for a short, fitting-rich run the minor losses can be the larger part." },
          { kind: "math", latex: "h = h_f + \\Sigma K\\,\\dfrac{V^2}{2g}", caption: "Total head loss: major (friction) plus minor (fitting) losses." },
          { kind: "callout", tone: "note", title: "Solving for the unknown", text: "Real problems rarely ask only for the head loss. Head loss is direct once f is known; discharge (the flow a known available head can drive) and diameter (the smallest bore that keeps the loss within a budget) are implicit — f depends on the very velocity you are solving for — so the engine iterates. One analysis answers whichever question the network poses." },
        ],
      },
    ],
    quiz: [
      { id: "pf-darcy", topic: "darcy-weisbach", core: true, mathChoices: true, prompt: "The Darcy–Weisbach friction head loss is:", choices: ["h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{V^2}{2g}", "h_f = f\\,\\dfrac{D}{L}\\,\\dfrac{V^2}{2g}", "h_f = f\\,\\dfrac{L}{D}\\,\\dfrac{2g}{V^2}", "h_f = f\\,L\\,D\\,\\dfrac{V^2}{2g}"], answer: 0, points: 20, explanation: "hf grows with length, with the inverse of the bore, and with the square of the velocity: hf = f·(L/D)·V²/2g." },
      { id: "pf-continuity", topic: "darcy-weisbach", core: true, prompt: "The mean velocity in a full pipe carrying discharge Q is:", choices: ["V = Q·A", "V = Q/A, with A = (π/4)D²", "V = Q/D", "V = A/Q"], answer: 1, points: 20, explanation: "Continuity: V = Q/A where the full-bore area is A = (π/4)D²." },
      { id: "pf-regime", topic: "darcy-weisbach", prompt: "Flow in a pipe is treated as turbulent when the Reynolds number is roughly:", choices: ["Below 2300", "Between 2300 and 4000", "Above 4000", "Exactly 1"], answer: 2, points: 20, explanation: "Re ≤ 2300 is laminar, 2300–4000 transitional, and ≥ 4000 turbulent." },
      { id: "pf-laminar", topic: "friction-factor", core: true, prompt: "In fully laminar pipe flow the friction factor is:", choices: ["f = 64/Re, independent of roughness", "f = 0.02, a constant", "Set by ε/D only", "Given by Hazen–Williams"], answer: 0, points: 20, explanation: "Laminar flow gives f = 64/Re exactly — the wall roughness sits inside the viscous sublayer and does not matter." },
      { id: "pf-colebrook", topic: "friction-factor", core: true, prompt: "The Colebrook–White equation for the turbulent friction factor is:", choices: ["Explicit — solved in one step", "Implicit — f appears on both sides and is solved by iteration", "Valid only for laminar flow", "Independent of relative roughness"], answer: 1, points: 20, explanation: "Colebrook–White is implicit in f; it is iterated, with Swamee–Jain giving an explicit ~2 % starting estimate." },
      { id: "pf-hazen", topic: "hazen-williams-unknowns", core: true, prompt: "Compared with Darcy–Weisbach, the Hazen–Williams formula is:", choices: ["General for any fluid", "An empirical shortcut valid for clean water only", "More accurate at all velocities", "Independent of the diameter"], answer: 1, points: 20, explanation: "Hazen–Williams is dimensional and water-specific: quick for distribution mains, but not valid for other fluids or extreme velocities." },
      { id: "pf-minor", topic: "hazen-williams-unknowns", prompt: "Minor (fitting) losses from bends and valves are added as:", choices: ["ΣK·V²/2g, on top of the friction loss", "Subtracted from the friction loss", "ΣK·D/L", "Always negligible"], answer: 0, points: 20, explanation: "Each fitting sheds K·V²/2g; the coefficients sum to ΣK and the total is h = hf + ΣK·V²/2g." },
      { id: "pf-vel-num", topic: "darcy-weisbach", core: true, prompt: "A 200 mm pipe carries Q = 0.05 m³/s. What is the mean velocity?", choices: ["1.59 m/s", "0.40 m/s", "6.37 m/s", "0.25 m/s"], answer: 0, points: 20, explanation: "A = πD²/4 = π×0.2²/4 = 0.0314 m², so V = Q/A = 0.05/0.0314 = 1.59 m/s." },
      { id: "pf-hf-num", topic: "darcy-weisbach", core: true, prompt: "A pipe has f = 0.02, L = 100 m, D = 0.2 m and V = 1.5 m/s. What is the friction head loss?", choices: ["1.15 m", "11.5 m", "0.11 m", "2.29 m"], answer: 0, points: 20, explanation: "h_f = f·(L/D)·V²/2g = 0.02×500×(2.25/19.62) = 1.15 m." },
      { id: "pf-re-num", topic: "darcy-weisbach", prompt: "Water (ν = 1.0×10⁻⁶ m²/s) flows at V = 1.2 m/s in a 150 mm pipe. What is the Reynolds number — and the regime?", choices: ["180,000 — turbulent", "18,000 — turbulent", "1,800 — laminar", "1,800,000 — turbulent"], answer: 0, points: 20, explanation: "Re = V·D/ν = 1.2×0.15/10⁻⁶ = 180,000, far above 4,000 — fully turbulent." },
      { id: "pf-regime-lam", topic: "darcy-weisbach", prompt: "A pipe flow has Re = 1,500. What is the regime, and which friction law applies?", choices: ["Laminar — f = 64/Re ≈ 0.043", "Turbulent — Colebrook–White", "Transitional — Swamee–Jain", "Laminar — f = 0.02"], answer: 0, points: 20, explanation: "Re < 2,300 is laminar, and laminar flow has the exact law f = 64/Re = 64/1,500 ≈ 0.043." },
      { id: "pf-lam-num", topic: "friction-factor", core: true, prompt: "In laminar flow at Re = 800, what is the friction factor?", choices: ["0.080", "0.020", "0.125", "0.008"], answer: 0, points: 20, explanation: "f = 64/Re = 64/800 = 0.080 — exact in laminar flow, and independent of roughness." },
      { id: "pf-rough", topic: "friction-factor", prompt: "In fully rough turbulent flow, the friction factor depends on:", choices: ["Relative roughness ε/D only", "Reynolds number only", "Both Re and ε/D equally", "The pipe length"], answer: 0, points: 20, explanation: "Once the flow is fully rough the viscous sublayer is pierced by the roughness, so f stops depending on Re and follows ε/D alone." },
      { id: "pf-swamee", topic: "friction-factor", prompt: "How does the Swamee–Jain equation relate to Colebrook–White?", choices: ["It is the explicit approximation — no iteration needed", "It is exact for laminar flow", "It is valid only for smooth pipes", "It needs the Hazen–Williams C"], answer: 0, points: 20, explanation: "Swamee–Jain rearranges Colebrook–White into an explicit formula for f — same physics, solved in one step instead of by iteration." },
      { id: "pf-hw-num", topic: "hazen-williams-unknowns", core: true, prompt: "Hazen–Williams: C = 130, D = 0.2 m, L = 500 m, Q = 0.04 m³/s. What is the head loss?", choices: ["4.23 m", "42.3 m", "0.42 m", "8.46 m"], answer: 0, points: 20, explanation: "h_f = 10.67·L·Q^1.852/(C^1.852·D^4.87) = 10.67×500×0.04^1.852/(130^1.852×0.2^4.87) ≈ 4.23 m." },
      { id: "pf-minor-num", topic: "hazen-williams-unknowns", prompt: "A bend (K = 0.9) and a valve (K = 2.5) sit in a pipe with V = 2 m/s. What is the total minor loss?", choices: ["0.69 m", "0.20 m", "1.39 m", "3.40 m"], answer: 0, points: 20, explanation: "h_m = ΣK·V²/2g = 3.4×4/19.62 = 0.69 m — both fittings count, on top of the friction loss." },
      { id: "pf-solve-q", topic: "hazen-williams-unknowns", prompt: "A problem gives h_f, L, D and C and asks for the discharge Q. What is the honest approach?", choices: ["Rearrange Hazen–Williams for Q — it is explicit in Q", "Guess Q and check by trial only", "Use the laminar law f = 64/Re", "Q cannot be found from h_f"], answer: 0, points: 20, explanation: "Hazen–Williams can be inverted directly: Q = (h_f·C^1.852·D^4.87/(10.67·L))^(1/1.852). Darcy–Weisbach would need iteration because f depends on Q." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "consolidation",
    title: "Consolidation settlement & time-rate",
    level: "Advanced",
    domain: "Geotechnical",
    curriculumLevel: 400,
    prerequisites: ["mohr-coulomb"],
    icon: "layers",
    summary: "Predict how much a saturated clay layer settles under load and how long it takes — the primary settlement Sc from the e–log σ′ compression law (Cc/Cr, normally- or over-consolidated) or from mv, and Terzaghi's time factor Tv for the rate, the degree U, and cv from an oedometer — grounded in the engine.",
    outcomes: [
      "Form the primary consolidation settlement from the change in void ratio over the layer",
      "Account for stress history with the preconsolidation stress σ′p and the recompression index Cr",
      "Use Terzaghi's time factor to relate the degree of consolidation U to elapsed time and drainage",
    ],
    lessons: [
      {
        id: "compression-law",
        title: "How much: the e–log σ′ compression law",
        minutes: 10,
        summary: "Turn a load into a settlement through the change in void ratio along the virgin compression line.",
        objectives: ["Relate vertical strain to the change in void ratio", "Apply Sc = H₀·Δe/(1+e₀) with Δe from Cc"],
        blocks: [
          { kind: "prose", text: "Load saturated clay and the water takes the strain first: the excess pore pressure carries the new stress, then bleeds away slowly, transferring load to the soil skeleton. As the **effective stress** rises the **void ratio** falls and the layer settles. In one dimension the soil cannot spread sideways, so all the volume change is vertical: the strain is the void-ratio change spread over the initial solids, **ε_v = Δe/(1+e₀)**, and the settlement is that strain over the layer, **Sc = H₀·Δe/(1+e₀)**." },
          { kind: "prose", text: "Everything reduces to finding Δe. On a plot of void ratio against the **logarithm** of effective stress a clay follows a straight **virgin compression line** of slope Cc — the **compression index** — so the void ratio lost as the stress climbs from σ′₀ to σ′f is Δe = Cc·log₁₀(σ′f/σ′₀)." },
          { kind: "math", latex: "\\varepsilon_v = \\dfrac{\\Delta e}{1+e_0}, \\qquad S_c = \\dfrac{H_0}{1+e_0}\\,C_c\\,\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_0}", caption: "Primary consolidation settlement of a normally-consolidated clay from the virgin compression line." },
          { kind: "worked", example: CONSOLIDATION_EXAMPLE, note: "The consolidation result forms Sc from first principles for a 6 m normally-consolidated clay (e₀ = 0.90, Cc = 0.30) loaded from 100 to 220 kPa: Δe = 0.30·log₁₀(2.2) = 0.1027, Sc = 6·0.1027/1.90 = 0.324 m, a vertical strain of 5.4 % — every step cross-checkable." },
          { kind: "figure", title: "The e–log σ′ compression curve", caption: "The void ratio falls from 0.90 at σ′₀ = 100 kPa to 0.797 at σ′f = 220 kPa along the Cc = 0.30 virgin line; that drop of Δe = 0.1027, spread over the 6 m layer, is the 0.324 m of settlement.", plot: CONSOLIDATION_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "stress-history",
        title: "Stress history, OCR and the mv shortcut",
        minutes: 10,
        summary: "Honour a clay's memory of past stress with σ′p and Cr, and use mv when that is what the lab reports.",
        objectives: ["Classify a soil by its over-consolidation ratio", "Choose between the Cc/Cr and mv methods"],
        blocks: [
          { kind: "prose", text: "A clay remembers the greatest effective stress it has ever felt — its **preconsolidation stress σ′p**. Below σ′p it merely *re*-compresses on the much flatter **recompression line** of slope Cr (roughly Cc/5 to Cc/10), so it settles little; only past σ′p does it rejoin the steep virgin line. The **over-consolidation ratio OCR = σ′p/σ′₀** classifies it: OCR = 1 is normally consolidated, OCR > 1 over-consolidated." },
          { kind: "math", latex: "S_c = \\dfrac{H_0}{1+e_0}\\left[\\,C_r\\log_{10}\\dfrac{\\sigma'_p}{\\sigma'_0} + C_c\\log_{10}\\dfrac{\\sigma'_f}{\\sigma'_p}\\right]", caption: "The general two-part law when the load crosses σ′p: recompression up to σ′p, then virgin compression beyond. Setting σ′p = σ′₀ recovers the normally-consolidated case." },
          { kind: "prose", text: "When the oedometer is reported instead as a **coefficient of volume compressibility m_v**, the settlement is a one-liner, **Sc = m_v·Δσ′·H₀** — no void ratio, no indices. It is quick and routine, but because m_v falls as stress rises it is valid only over the stress range it was measured on; the Cc/Cr method is the more fundamental one and the only way to carry stress history." },
          { kind: "math", latex: "S_c = m_v\\,\\Delta\\sigma'\\,H_0, \\qquad OCR = \\dfrac{\\sigma'_p}{\\sigma'_0}", caption: "The volume-compressibility shortcut, and the over-consolidation ratio that decides which compression path applies." },
          { kind: "callout", tone: "note", title: "Which method", text: "Use Cc/Cr with a preconsolidation stress whenever stress history matters — an over-consolidated crust, a shallow load. Reach for mv for a quick estimate over a known stress range on a well-characterised site. The engine takes either and shows the path it used." },
        ],
      },
      {
        id: "time-rate",
        title: "How fast: Terzaghi's time factor",
        minutes: 11,
        summary: "Relate the degree of consolidation to elapsed time through Tv, the drainage path, and cv.",
        objectives: ["Use Tv = cv·t/H_dr² and the U–Tv relation", "Get the drainage path H_dr right and back-figure cv"],
        blocks: [
          { kind: "prose", text: "The rate comes from watching the excess pore pressure dissipate — one-dimensional diffusion, whose solution collapses onto a single curve linking the **average degree of consolidation U** (so the settlement so far is S(t) = U·Sc) to the **time factor T_v = c_v·t/H_dr²**. c_v is the coefficient of consolidation; H_dr is the **longest path water must travel to a drained face**. That path is decisive: drained top and bottom, H_dr = H₀/2; drained one face only, H_dr = H₀ — and since time scales with H_dr², double drainage is four times faster." },
          { kind: "math", latex: "T_v = \\dfrac{c_v\\,t}{H_{dr}^{2}}, \\quad U \\le 60\\%:\\; T_v = \\dfrac{\\pi}{4}\\Big(\\dfrac{U}{100}\\Big)^2, \\quad U > 60\\%:\\; T_v = 1.781 - 0.933\\log_{10}(100 - U)", caption: "Terzaghi's time factor and the two-branch U–T_v relation, invertible either way." },
          { kind: "callout", tone: "warn", title: "Get the drainage path right", text: "The commonest rate error is H_dr. Double drainage uses H₀/2, single drainage the full H₀ and takes four times as long to the same degree. The magnitude Sc is unaffected — only the timetable is." },
          { kind: "callout", tone: "define", title: "Two branches of the U–Tv curve", text: "Terzaghi's U–Tv relation has two branches and the calculation always says which one it used: U ≤ 60% takes the parabolic branch (T_v = πU²/4, or U = 2√(T_v/π)), U > 60% the log branch. The settlement reached at any degree is S(t) = U·Sc, and the step states the settlement still to come. A vertical strain above 50% is flagged as implausible — check m_v and Δσ before trusting it." },
          { kind: "prose", text: "c_v itself is read from the same oedometer, matching one load stage to the theory: **Casagrande's log-time** method at t₅₀ (T = 0.197) or **Taylor's √-time** method at t₉₀ (T = 0.848), with c_v = T·H_dr²/t on the specimen's own drainage path." },
          { kind: "math", latex: "c_v = \\dfrac{T\\,H_{dr}^{2}}{t}, \\qquad t_{50}:\\,T=0.197, \\qquad t_{90}:\\,T=0.848", caption: "Back-figuring the coefficient of consolidation from a laboratory compression stage." },
          { kind: "worked", example: CONSOLIDATION_EXAMPLE, note: "The same module carries the rate: choose Time to a degree, Degree at a time, or cv from oedometer and it returns Tv, the drainage path H_dr and the degree U (with S(t) = U·Sc when the soil is given) — from the same layer that settles 0.324 m in the end." },
        ],
      },
    ],
    quiz: [
      { id: "cons-strain", topic: "compression-law", core: true, prompt: "In one-dimensional consolidation the vertical strain of a clay layer equals:", choices: ["Δe·(1+e₀)", "Δe/(1+e₀)", "e₀/Δe", "Cc·Δe"], answer: 1, points: 20, explanation: "All the volume change is vertical, so ε_v = Δe/(1+e₀) and Sc = H₀·Δe/(1+e₀)." },
      { id: "cons-cc", topic: "compression-law", core: true, mathChoices: true, prompt: "For a normally-consolidated clay, the change in void ratio under a load is:", choices: ["C_c\\,(\\sigma'_f-\\sigma'_0)", "C_c\\,\\log_{10}(\\sigma'_f/\\sigma'_0)", "C_c/\\log_{10}(\\sigma'_f/\\sigma'_0)", "m_v\\,\\Delta\\sigma'"], answer: 1, points: 20, explanation: "The virgin line is straight on e–log σ′, so Δe = Cc·log₁₀(σ′f/σ′₀)." },
      { id: "cons-ocr", topic: "stress-history", core: true, prompt: "A clay with OCR = σ′p/σ′₀ greater than 1 is:", choices: ["Normally consolidated", "Over-consolidated — it recompresses on the flat Cr line below σ′p", "Unconsolidated", "Always at failure"], answer: 1, points: 20, explanation: "OCR > 1 means the soil has carried more stress in the past; below σ′p it follows the flatter recompression index Cr." },
      { id: "cons-mv", topic: "stress-history", prompt: "The settlement from the coefficient of volume compressibility is:", choices: ["Sc = mv/(Δσ′·H₀)", "Sc = mv·Δσ′·H₀", "Sc = mv·H₀/Δσ′", "Sc = Δσ′·H₀/mv"], answer: 1, points: 20, explanation: "Sc = mv·Δσ′·H₀ — valid over the stress range mv was measured on, since mv falls as stress rises." },
      { id: "cons-hdr", topic: "time-rate", core: true, prompt: "A clay layer drained by permeable sand on both its top and bottom faces has a drainage path H_dr of:", choices: ["H₀ (the full thickness)", "H₀/2 (half the thickness)", "2·H₀", "zero"], answer: 1, points: 20, explanation: "With two draining faces water travels at most half the layer, so H_dr = H₀/2 — and consolidation is four times faster than single drainage." },
      { id: "cons-tv", topic: "time-rate", core: true, prompt: "Terzaghi's time factor is defined as:", choices: ["Tv = H_dr²/(cv·t)", "Tv = cv·t/H_dr²", "Tv = cv·H_dr²/t", "Tv = t/(cv·H_dr)"], answer: 1, points: 20, explanation: "Tv = cv·t/H_dr² — dimensionless, and mapped to the degree of consolidation U by Terzaghi's curve." },
      { id: "cons-sc-worked", topic: "compression-law", core: true, prompt: "A 6 m normally-consolidated clay (e₀ = 0.90, Cc = 0.30) is loaded from 100 to 220 kPa. What is the primary settlement?", choices: ["0.324 m", "0.616 m", "0.747 m", "0.171 m"], answer: 0, points: 20, explanation: "Δe = 0.30·log₁₀(220/100) = 0.1027, then Sc = 6×0.1027/1.90 = 0.324 m — a vertical strain of 5.4%." },
      { id: "cons-strain-num", topic: "compression-law", prompt: "A clay layer shows Δe = 0.12 from an initial void ratio e₀ = 0.80. What is its vertical strain?", choices: ["6.7%", "15.0%", "9.6%", "21.6%"], answer: 0, points: 20, explanation: "ε_v = Δe/(1+e₀) = 0.12/1.80 = 0.0667 = 6.7%." },
      { id: "cons-de-fresh", topic: "compression-law", core: true, prompt: "A clay with Cc = 0.25 is loaded from σ′₀ = 80 kPa to σ′f = 320 kPa. What is the change in void ratio Δe?", choices: ["0.151", "0.602", "0.347", "0.750"], answer: 0, points: 20, explanation: "Δe = Cc·log₁₀(σ′f/σ′₀) = 0.25·log₁₀(4) = 0.25×0.602 = 0.151. The stress ratio, not the difference, goes inside the log." },
      { id: "cons-sc-mv-num", topic: "stress-history", prompt: "An oedometer reports mv = 0.0004 m²/kN. A 4 m layer is loaded by Δσ′ = 150 kPa. What is the settlement?", choices: ["240 mm", "60 mm", "600 mm", "24 mm"], answer: 0, points: 20, explanation: "Sc = mv·Δσ′·H₀ = 0.0004×150×4 = 0.24 m = 240 mm — valid over the stress range mv was measured on." },
      { id: "cons-ocr-num", topic: "stress-history", core: true, prompt: "A clay has preconsolidation stress σ′p = 240 kPa and current effective stress σ′₀ = 120 kPa. What is its OCR, and what does it mean?", choices: ["2.0 — over-consolidated", "0.5 — normally consolidated", "2.0 — normally consolidated", "0.5 — over-consolidated"], answer: 0, points: 20, explanation: "OCR = σ′p/σ′₀ = 240/120 = 2.0 > 1, so the clay is over-consolidated and recompresses on the flat Cr line below 240 kPa." },
      { id: "cons-cr-path", topic: "stress-history", prompt: "An over-consolidated clay (σ′p = 200 kPa) is loaded from σ′₀ = 100 kPa to σ′f = 150 kPa. Which index governs the settlement?", choices: ["The recompression index Cr", "The virgin compression index Cc", "The coefficient mv", "The coefficient of consolidation cv"], answer: 0, points: 20, explanation: "σ′f = 150 kPa stays below σ′p = 200 kPa, so the clay never leaves the recompression line — Cr governs, and the settlement is small." },
      { id: "cons-crosses", topic: "stress-history", prompt: "The same clay (σ′p = 200 kPa) is then loaded further, to σ′f = 300 kPa. Which compression path applies?", choices: ["Cr up to σ′p, then Cc beyond it", "Cc all the way from σ′₀", "Cr all the way to σ′f", "mv only — indices do not apply"], answer: 0, points: 20, explanation: "The load crosses σ′p, so the two-part law applies: recompression Cr from 100 to 200 kPa, then virgin compression Cc from 200 to 300 kPa." },
      { id: "cons-cr-vs-cc", topic: "stress-history", prompt: "How does the recompression index Cr compare with the compression index Cc for the same clay?", choices: ["Roughly Cc/5 to Cc/10", "5 to 10 times Cc", "Equal to Cc", "Cc squared"], answer: 0, points: 20, explanation: "Cr is much flatter than Cc — roughly Cc/5 to Cc/10 — which is why an over-consolidated clay settles so little below σ′p." },
      { id: "cons-tv-num", topic: "time-rate", core: true, prompt: "A clay has cv = 2 m²/year and drains both ways, so H_dr = 2 m. How long does it take to reach U = 50% (Tv = 0.197)?", choices: ["0.39 years (about 144 days)", "0.79 years", "0.20 years", "1.58 years"], answer: 0, points: 20, explanation: "t = Tv·H_dr²/cv = 0.197×2²/2 = 0.394 years, about 144 days. Single drainage (H_dr = 4 m) would take four times as long." },
      { id: "cons-u50-settlement", topic: "time-rate", prompt: "A layer's final settlement is Sc = 0.324 m. At a degree of consolidation U = 50%, how much has it settled so far?", choices: ["0.162 m", "0.324 m", "0.081 m", "0.648 m"], answer: 0, points: 20, explanation: "S(t) = U·Sc = 0.50×0.324 = 0.162 m — half the settlement is done, half (0.162 m) is still to come." },
      { id: "cons-cv-num", topic: "time-rate", core: true, prompt: "Taylor's √-time method: a specimen with drainage path H_dr = 10 mm reaches 90% consolidation in t₉₀ = 12 minutes. What is cv?", choices: ["7.1 mm²/min", "0.71 mm²/min", "8.5 mm²/min", "70.7 mm²/min"], answer: 0, points: 20, explanation: "cv = T·H_dr²/t = 0.848×10²/12 = 7.07 mm²/min (Taylor t₉₀, T = 0.848, on the specimen's own drainage path)." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "reinforced-concrete-beam",
    title: "Reinforced concrete beam design",
    level: "Intermediate",
    domain: "Structural",
    curriculumLevel: 400,
    prerequisites: ["beam-statics", "concrete-strength-quality"],
    icon: "activity",
    summary: "Analyse and design reinforced-concrete sections for bending — rectangular or flanged, singly or doubly reinforced, to Eurocode 2 or ACI 318 — and design a one-way RC slab as a 1 m strip, to BS 8110, Eurocode 2 or ACI 318 — grounded in the engine.",
    outcomes: [
      "Relate reinforcement to moment of resistance via the lever arm",
      "Analyse a section's capacity, or design the steel for a given moment",
      "Handle flanged and doubly-reinforced sections, and compare EC2 with ACI 318",
      "Design a one-way slab as a 1 m strip — flexure, one-way shear, minimum and distribution steel, deflection — and check punching shear at an internal column",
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
          { kind: "worked", example: RC_BEAM_FLEXURE_EXAMPLE, note: "The RC beam result shows the steel force, concrete compression, and the verified lever arm from the worked section analysis." },
          {
            kind: "callout",
            tone: "note",
            title: "The lever-arm cap, stated every time",
            text: "The lever arm is capped at 0.95d — BS 8110-1 §3.4.4.4, and the EC2 calculation applies the same cap. Every worked calculation states the check in words: when the uncapped lever arm is above 0.95d the cap governs and 0.95d is used; when it is below, the calculated lever arm stands and the step says the cap does not bite. ACI 318 applies no 0.95d cap, and its steps say so instead of staying silent.",
          },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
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
          { kind: "worked", example: RC_BEAM_FLEXURE_EXAMPLE, note: "Use the engine result to verify the moment capacity and see how the utilization is reported." },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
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
          { kind: "math", latex: "V_s = \\dfrac{A_{sv}\\,f_y\\,d}{s}", caption: "Shear capacity from stirrups, ACI 318 form (fixed 45° strut, z ≈ d). EC2 uses V_Rd,s = (A_sw/s)·z·f_ywd·cot θ — see the shear course." },
          { kind: "callout", tone: "warn", title: "Spacing limits", text: "Stirrups cannot be spaced too far apart or the concrete between them will crack in shear. ACI 318 limits spacing to d/2 (and to 600 mm) when V_s ≤ 0.33√f′_c·b_w·d, tightening to d/4 above that; EC2 allows 0.75d for vertical links. Either way the spacing must be small enough that a diagonal crack is crossed by a stirrup." },
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "Shear is a separate limit state from bending. The RC beam shear result sizes the links on a 300 × 500 C30 section for V_Ed = 400 kN — the dedicated shear module (its own course) sizes links to EC2's variable-strut truss or ACI 318's V_c + V_s, or checks the resistance of given links. The shear worked example uses α_cc = 0.85 (UK National Annex), so f_cd = 17 MPa for C30 here, the same as the flexure lessons; the engine defaults to the EC2 recommended α_cc = 1.0." },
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
          {
            kind: "callout",
            tone: "note",
            title: "Every condition, stated every time",
            text: "A calculation never leaves a condition unstated. The K step compares K with K′ and says singly or doubly reinforced; the ductility step compares x/d with its limit; the minimum-steel step says whether flexure or the minimum governs; the ACI step says whether the section is tension-controlled and which φ follows. Each one states the numbers compared and the branch taken — whether the condition bites or not.",
          },
          { kind: "math", latex: "K = \\dfrac{M_{Ed}}{b\\,d^{2}\\,f_{ck}}, \\qquad A_s = \\dfrac{M_{Ed}}{f_{yd}\\,z}\\;\\;(K \\le K')", caption: "The K-method: if the demand ratio is within the balanced limit, size the tension steel directly." },
          { kind: "worked", example: RC_BEAM_FLEXURE_DESIGN_EXAMPLE, note: "Design on the same 300 × 450 C30/500 section: given M_Ed = 247.56 kN·m, K = 0.136 < K′ = 0.167, so it is singly-reinforced and A_s = 1470 mm² — the exact inverse of the capacity example in lesson 1." },
          { kind: "callout", tone: "note", title: "Flanged & doubly-reinforced", text: "A T/L section behaves like a wide rectangle of width b_f while the stress block stays in the flange; once it reaches the web the compression is split flange-plus-web. When K > K′, compression steel A′_s at depth d′ is added so the section can carry more moment while staying ductile." },
          { kind: "prose", text: "Switching codes changes only the stress block and the safety format. **ACI 318** uses the Whitney block (0.85 f′_c over a = β₁c) with specified material strengths, then reduces the nominal strength by a factor φ set by the net tensile strain — φ = 0.90 for a tension-controlled section, falling toward 0.65 as it becomes compression-controlled." },
          { kind: "worked", example: RC_BEAM_FLEXURE_ACI_EXAMPLE, note: "The identical section to ACI 318 (f′_c = 30 MPa, so β₁ = 0.836), tension-controlled so φ = 0.90, giving φM_n = 265.9 kN·m — compare with the EC2 M_Rd = 247.56 kN·m to see how the two codes' factors differ." },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
        ],
      },
      {
        id: "rc-slab-design",
        title: "One-way RC slabs — the 1 m strip and punching",
        minutes: 16,
        summary: "Design a one-way spanning solid slab as a 1 m wide strip — flexure, minimum and distribution steel, one-way shear and deflection — then check punching shear where the slab meets a column, design a two-way slab by the BS 8110 coefficient tables, and design a two-way flat plate by the ACI 318 Direct Design Method.",
        objectives: [
          "Design a one-way slab as a 1 m strip and find the main steel for the governing moment",
          "Apply the code minimum and distribution steel, and say when the minimum governs",
          "Check one-way shear and deflection, and find the required depth",
          "Check punching shear at an internal slab–column connection",
          "Design a two-way slab by the BS 8110 coefficient tables and say when they apply",
          "Design one direction of a two-way flat plate by the ACI 318 Direct Design Method and say when it applies",
        ],
        blocks: [
          { kind: "prose", text: "A slab is the first element in the load path — slab → beam → column → foundation — and a **one-way slab** carries its load to the supports in one direction only, so it is designed as a **1 m wide strip** of slab: a beam 1000 mm wide whose load is the design pressure w_Ed in kN/m². The strip's moments and shear come from elastic analysis of a single span with the stated support condition: simply supported (wL²/8 at midspan), one end continuous (wL²/8 at the support, 9wL²/128 in the span), both ends continuous (wL²/12 at the supports, wL²/24 in the span) or cantilever (wL²/2 at the support). Flexure on the strip is the same K-method you used for beams, on a 1000 mm wide section: the demand ratio K against the balanced limit K′, the lever arm z, and A_s = M/(f_yd·z)." },
          { kind: "math", latex: "M = c\\,w\\,L^{2}, \\qquad V = c_V\\,w\\,L, \\qquad K = \\dfrac{M}{b\\,d^{2}\\,f_{cu}}, \\qquad A_s = \\dfrac{M}{f_{yd}\\,z}", caption: "Design moment and shear on the 1 m strip (c and c_V are the elastic coefficients for the support condition — 1/8 and 1/2 for a simply supported span), and the K-method for the steel." },
          { kind: "params", title: "Slab strip nomenclature", parameters: [
            { symbol: "L", name: "Effective span", role: "given", unit: "mm" },
            { symbol: "w_{Ed}", name: "Total design load, including self-weight", role: "given", unit: "kN/m²" },
            { symbol: "d, h", name: "Effective depth & overall depth", role: "given", unit: "mm" },
            { symbol: "M_{Ed}", name: "Design moment (governing, span or support)", role: "derived", unit: "kN·m/m" },
            { symbol: "A_s", name: "Required main steel (per metre)", role: "derived", unit: "mm²/m" },
            { symbol: "A_{s,trans}", name: "Transverse / distribution steel (per metre)", role: "derived", unit: "mm²/m" },
            { symbol: "V_{Ed}, V_{Rd}", name: "One-way shear demand & resistance", role: "derived", unit: "kN/m" },
            { symbol: "d_{req}", name: "Required effective depth (flexure + deflection)", role: "derived", unit: "mm" },
            { symbol: "v_{Ed}, v_{Rd}", name: "Punching shear stress & resistance", role: "derived", unit: "MPa" },
            { symbol: "N_{Ed}, b_c", name: "Column load & width (punching check)", role: "given", unit: "kN, mm" },
            { symbol: "U", name: "Governing utilisation", role: "derived", unit: "" },
          ] },
          { kind: "callout", tone: "warn", title: "The design load already includes self-weight", text: "w_Ed is the total design load per square metre including the slab self-weight — the module does not add it, because in design mode the depth is part of the answer and the self-weight depends on it. Add the slab's own weight (24 kN/m³ times the depth) to the factored imposed and dead loads before entering w_Ed." },
          { kind: "prose", text: "The worked slab is simply supported, L = 4000 mm, w_Ed = 12 kN/m², d = 185 mm, h = 210 mm, f_cu = 30 MPa, f_y = 460 MPa, to BS 8110-1 §3.5. The span moment is M_Ed = 12 × 4²/8 = 24.000 kN·m/m and the shear is V_Ed = 12 × 4/2 = 24.0 kN/m. With K = 0.0234 < K′ = 0.1558 the lever arm is capped at z = 0.95d = 175.75 mm, and flexure needs A_s = 341.4 mm²/m. The Table 3.25 minimum is 0.13% × 1000 × 210 = 273.0 mm²/m, so flexure governs — but only just. The distribution steel across the strip is the same Table 3.25 minimum, 273.0 mm²/m: steel that spreads concentrated loads and controls cracking across the strip, not steel that carries the span moment." },
          {
            kind: "callout",
            tone: "note",
            title: "Flexure conditions, stated every time",
            text: "The slab's worked calculation states each flexure condition as it is tested: K against K′ (singly reinforced here, in all three codes), the 0.95d lever-arm cap (it governs on this slab to BS 8110 and EC2 — z = 175.75 mm; ACI 318 applies no cap), and which steel governs (flexure to BS 8110 and EC2, the minimum to ACI 318). When a condition does not bite, the step says so; nothing is left for you to guess.",
          },
          { kind: "worked", example: RC_SLAB_EXAMPLE, note: "Engine example — module struct.rc_slab, BS 8110-1:1997 §3.5. One-way shear 24.0 kN/m against V_Rd = 85.8 kN/m; deflection allows L/d = 30.72 against an actual 21.62 (utilisation 0.704, governing); the required depth is 148.7 mm." },
          { kind: "prose", text: "One-way shear is checked at the support against the concrete-alone resistance — there is no shear reinforcement in a slab — and the check is conservative: no deduction is made for the load within d of the support. Here v_c = 0.4637 MPa gives V_Rd = 85.8 kN/m, more than three times the demand. **Deflection** is what governs this slab: BS 8110 checks the span/effective-depth ratio, basic ratio 20 for a simply supported span modified by the Table 3.10 factor (which depends on the steel stress and the moment) to 30.72, against an actual L/d of 21.62 — utilisation 0.704. The required depth d_req = 148.7 mm is the larger of the flexure depth (71.7 mm) and the deflection depth (148.7 mm), found by bisection — the slab is deflection-controlled, not strength-controlled, so deepening it buys more than adding steel." },
          { kind: "prose", text: "The same slab to the other two codes keeps the same moment — the load and the span do not change — but the steel and the deflection check move. To **EC2**, flexure needs 314.1 mm²/m against a §9.2.1.1 minimum of 278.6 mm²/m, so flexure governs; the transverse steel is 20% of the main steel (§9.3.1.1(2)), 62.8 mm²/m — far less than the BS 8110 distribution minimum, because EC2 sizes it from the main steel, not the gross section. One-way resistance is 100.3 kN/m, set by v_min, and the §7.4.2 deflection ratio is capped at 40K, giving an allowable l/d of 40.00 against an actual 21.62 (utilisation 0.541); the required depth is 128.6 mm. To **ACI 318**, the Whitney block needs 348.6 mm²/m, but the §7.6.1.1 minimum (0.0018·b·h for Grade 60 steel) is 378.0 mm²/m and it governs — and is also the §24.4.3.2 shrinkage-and-temperature steel. One-way φV_c = 63.6 kN/m, the lowest of the three, and deflection is the Table 7.3.1.1 minimum thickness, h_min = 200 mm against h = 210 mm (utilisation 0.952, governing); the required depth is 175.0 mm. The lesson is in the comparison: the moment is code-independent, while the minima and the deflection rules are where the codes differ — and ACI's minimum makes this slab the heaviest of the three." },
          { kind: "worked", example: RC_SLAB_EC2_EXAMPLE, note: "Engine example — module struct.rc_slab, EC2 (BS EN 1992-1-1). Same slab as the BS 8110 example." },
          { kind: "worked", example: RC_SLAB_ACI_EXAMPLE, note: "Engine example — module struct.rc_slab, ACI 318-19 Ch. 7. Same slab as the BS 8110 example." },
          { kind: "prose", text: "Where a flat slab meets a column, the column load punches through the slab on a critical perimeter around the column — at 1.5d for BS 8110 (square corners), at 2d for EC2 (rounded corners, β = 1.15 for a concentric interior load), at d/2 for ACI (φ = 0.75). The check is optional: supply the column load N_Ed and the column width b_c and the engine checks it; leave them out and the slab is designed as a one-way strip only, as in the three worked examples above. The engine's punching scenario is a check-mode run — L = 5000 mm, w = 12 kN/m², d = 250 mm, h = 275 mm, N_Ed = 500 kN on a 400 × 400 mm column, A_s,prov = 500 mm²/m each way (M_Ed = 37.5 kN·m/m, V_Ed = 30.0 kN/m). To BS 8110 the stress on the 1.5d perimeter is v = 0.4210 MPa against v_c = 0.4417 MPa (utilisation 0.953, governing); to EC2 it is v_Ed = 0.4623 MPa against v_Rd,c = 0.4999 MPa on the 2d perimeter (v_min governs, 0.925); to ACI it is v_u = 0.7614 MPa against φv_c = 1.3556 MPa on the d/2 perimeter (0.562) — but the ACI steel minimum of 495.0 mm²/m against 500 provided governs that run at 0.990. Punching is a local failure with no warning, so a utilisation near 1.0 here is a design that needs a thicker slab or a column head, not a rounding error to accept." },
          { kind: "prose", text: "A slab supported on all four sides with ly/lx ≤ 2.0 carries load in **both** directions — a two-way slab — and BS 8110 sizes it by coefficient tables instead of a strip. **Table 3.14** covers restrained panels (corners held down, provision for torsion): nine edge conditions from an interior panel (four edges continuous) through one or two edges discontinuous to four edges discontinuous. **Table 3.13** covers a panel simply supported on four sides with corners free to lift — a different case with no support moments and no torsion provision. In both tables the moment per unit width is m = β·n·l_x², with n the total design load and l_x the SHORTER span; β_sx and β_sy are read for the panel's edge condition at the ly/lx ratio, linearly interpolated between the tabulated ratios (1.0 to 2.0). The moments apply to the **middle strips** only (the middle 3/4 of the width; each edge strip is 1/8), the edge-strip steel need not exceed the Table 3.25 minimum, and the Table 3.14 moments are NOT redistributed. The tables apply to rectangular panels under a uniformly distributed load with no holes or openings; for continuous slabs the loads and spans on adjacent panels must be approximately the same. Torsion steel is still required at corners by §3.5.3.5 rules 5–7 (full at a corner simply supported on both meeting edges, half where continuous over one edge only, none where continuous over both) — the module states the rule but does not compute the amounts. EC2 has no equivalent coefficient table (it analyses the plate or uses yield-line), so the BS 8110 tables are one route — and the ACI 318 Direct Design Method (§8.10), a floor-system method for flat plates, is the other, covered next." },
          { kind: "math", latex: "m_{sx} = \\beta_{sx}\\,n\\,l_x^{2}, \\qquad m_{sy} = \\beta_{sy}\\,n\\,l_x^{2}, \\qquad \\dfrac{l_y}{l_x} \\le 2.0", caption: "Two-way slab moments by the BS 8110 coefficient tables (Tables 3.13/3.14, §3.5.3.4) — β from the panel's edge condition at the ly/lx ratio, n the total design load, l_x the shorter span." },
          { kind: "prose", text: "The worked panel is an interior panel, 5000 × 5000 mm, w_Ed = 20 kN/m², d = 150 mm, h = 175 mm, f_cu = 30 MPa, f_y = 460 MPa. At ly/lx = 1.000 the Table 3.14 coefficients are β_sx,neg 0.031, β_sx,pos 0.024, β_sy,neg 0.032, β_sy,pos 0.024, and n·l_x² = 20 × 5² = 500 kN·m/m, so m_sx,sup = 15.5, m_sx,span = 12.0, m_sy,sup = 16.0, m_sy,span = 12.0 kN·m/m. The K-method sizes the steel per moment (f_yd = 460/1.15 = 400.000 MPa, z capped at 0.95d = 142.5 mm): 271.9 mm²/m short direction, 280.7 mm²/m long direction, against a Table 3.25 minimum of 227.5 mm²/m — flexure governs both ways. Shear from Table 3.15 is V_Ed = 33.0 kN/m against V_Rd = 72.9 kN/m, and deflection (§3.5.7, basic 26, MF = 1.7765) allows l_x/d = 46.19 against an actual 33.33 — utilisation 0.722, governing; the required depth is 127.2 mm. Two honest notes from the published examples: between tabulated ratios the module interpolates linearly, while Brooker's worked example rounds the ratio UP to the next tabulated value (his 7200 × 9000 mm panel reads the 1.3 column, so his moments run ~4% above the interpolated ones — same table, different between-table rule); and both published examples size steel with 0.87·f_y, as does this module (BS 8110-1:1997, final amended text, Amd 3, 2005 — γ_m = 1.15), so the simply-supported panel's steels now match the published worked example (285.6 / 197.6 mm²/m)." },
          { kind: "worked", example: RC_SLAB_TWO_WAY_EXAMPLE, note: "Engine example — module struct.rc_slab_two_way, BS 8110-1:1997 §3.5.3 (Tables 3.13/3.14). Interior panel, 5000 × 5000 mm. Deflection governs at 0.722; the required depth is 127.2 mm." },
          { kind: "prose", text: "A flat plate designed to ACI 318 does not use coefficient tables at all — it uses the **Direct Design Method (§8.10)**, a floor-system method: the total factored static moment for one direction, M_o = q_u·l_2·l_n²/8, is first distributed along the span and then across the strip. The method only applies to a regular floor: at least three continuous spans in each direction, rectangular panels with longer/shorter ≤ 2.0, successive spans within one-third of the longer, columns offset at most 10% of the span, gravity loads only, uniformly distributed, and unfactored L/D ≤ 2. Along the span (§8.10.4) an interior span takes negative 0.65·M_o and positive 0.35·M_o; an end span of a flat plate without an edge beam takes exterior negative 0.26·M_o, positive 0.52·M_o and interior negative 0.70·M_o (Table 8.10.4.2). Across the strip (§8.10.5/§8.10.6, no beams) the column strip — 0.25·l_1 or 0.25·l_2 each side of the column centreline, whichever is smaller — takes 1.00 of the exterior negative, 0.60 of the positive and 0.75 of the interior negative moments; the middle strip takes the remainder. Steel is sized per strip location by the Whitney block (φ = 0.90, verified tension-controlled), with the §8.6.1.1 minimum of 0.0018·b·h; beam shear (Table 22.5.5.1(c)) and punching shear at the interior column (Table 22.6.5.2) are checked, and Table 8.3.1.1 sets the minimum thickness. One run designs one direction — run it again with l1 and l2 swapped for the other direction." },
          { kind: "math", latex: "M_o = \\dfrac{q_u\\,l_2\\,l_n^{2}}{8}, \\qquad M_{neg,int} = 0.65\\,M_o, \\qquad M_{pos,int} = 0.35\\,M_o", caption: "Total factored static moment and its longitudinal distribution (ACI 318-19 §8.10.3.2/§8.10.4) — end-span factors for a flat plate without edge beam are 0.26/0.52/0.70 (Table 8.10.4.2)." },
          { kind: "prose", text: "The worked floor is SkyCiv's ACI 318-19 example: a flat plate 6000 × 4000 mm, 500 mm square columns, no beams, q_u = 12.56 kN/m² (D = 7.8, L = 2.0 kN/m²), 3 × 3 spans, h = 200 mm, d = 170 mm, f′_c = 25 MPa, f_y = 420 MPa. The clear span is l_n = 6000 − 500 = 5500 mm, so M_o = 12.56 × 4 × 5.5²/8 = 189.97 kN·m. The end-span totals are 49.39 (exterior negative), 98.78 (positive) and 132.98 kN·m (interior negative); the interior-span totals are 123.48 and 66.49 kN·m. The column strip is 2000 mm wide and takes 0.75 of the interior negative, 99.73 kN·m; the Whitney block sizes its steel at 1629.2 mm² (R_n = 1.917 MPa, ε_t = 0.024) — the governing steel. Beam shear is 129.62 kN against φV_c = 254.42 kN (l_1 direction governs; the l_2 direction gives 119.07 kN against 333.39 kN) and punching shear 295.80 kN against φV_c = 563.80 kN, both comfortable; the minimum thickness (Table 8.3.1.1, 5500/30 = 183.3 mm against h = 200 mm) governs the utilisation at 0.917. Two honest notes from the published example: SkyCiv prints its strip moments as 2-dp fractions of M_o (its column-strip interior negative is 0.53·M_o = 100.68 kN·m against the exact 0.75·0.70·M_o = 99.73), and it sizes steel with the approximate lever arm A_s = M_u/(φ·0.9·d·f_y) (1740.8 mm² against the exact Whitney 1629.2) — the totals, M_o and the punching check agree exactly, but the beam check does not: SkyCiv's printed 433.50 kN is the Table 22.5.5.1 row-(a) value (0.17·0.75·√25·4000·170/1000), while row (c) gives 254.42 kN." },
          { kind: "worked", example: RC_SLAB_DDM_EXAMPLE, note: "Engine example — module struct.rc_slab_ddm, ACI 318-19 §8.10 (Direct Design Method). Flat plate 6000 × 4000 mm, longitudinal direction. Minimum thickness governs at 0.917; the governing steel is 1629.2 mm²." },
          {
            kind: "callout",
            tone: "warn",
            title: "What this module does not do",
            text: "Two-way slab moments are now computed by the RC slab — two-way method (BS 8110 Tables 3.13/3.14 only) and the RC slab — two-way design (ACI Direct Design Method) method — but the EC2 analysis approach is still out of scope, because EN 1992-1-1 publishes no coefficient table for two-way slabs: Annex I requires a proven analysis (grillage, finite element, yield line or equivalent frame), and the IStructE Manual's Table 5.3 coefficients are the BS 8110 values, not an EN clause. The §3.5.3.6 adjustment for adjacent panels with unequal conditions, torsion reinforcement amounts, and edge-strip steel beyond the Table 3.25 minimum are likewise not computed. The DDM is flat plate without beams and exterior edge without edge beam: slabs with beams, drop panels, moment transfer to columns and the Equivalent Frame Method are out of scope; a slab that needs any of those needs a fuller design, not this strip.",
          },
          // Check yourself — the teaching above is what these check.
          { kind: "checkpoint", key: "slab-moment", type: "fill-value", exampleRef: "rc-slab", stepIndex: 2, prompt: "What is the design span moment of the worked slab, in kN·m/m?" },
          { kind: "checkpoint", key: "slab-steel", type: "fill-value", exampleRef: "rc-slab", stepIndex: 3, prompt: "What is the required main steel for the worked slab, in mm²/m?" },
          { kind: "checkpoint", key: "slab-steel-formula", type: "pick-formula", exampleRef: "rc-slab", stepIndex: 3, prompt: "Which formula gives the required main steel?" },
          { kind: "checkpoint", key: "slab-minsteel", type: "fill-value", exampleRef: "rc-slab", stepIndex: 4, prompt: "What is the minimum main steel (Table 3.25) for the worked slab, in mm²/m?" },
          { kind: "checkpoint", key: "slab-shear", type: "fill-value", exampleRef: "rc-slab", stepIndex: 6, prompt: "What is the one-way shear resistance of the worked slab, in kN/m?" },
          { kind: "checkpoint", key: "slab-deflection", type: "fill-value", exampleRef: "rc-slab", stepIndex: 7, prompt: "What is the allowable span/effective-depth ratio for the worked slab?" },
          { kind: "checkpoint", key: "slab-dreq", type: "fill-value", exampleRef: "rc-slab", stepIndex: 8, prompt: "What is the required effective depth of the worked slab, in mm?" },
          { kind: "checkpoint", key: "slab-twoway-moment", type: "fill-value", exampleRef: "rc-slab-two-way", stepIndex: 3, prompt: "What is the largest design moment of the worked two-way panel, in kN·m/m?" },
          { kind: "checkpoint", key: "slab-twoway-steel", type: "fill-value", exampleRef: "rc-slab-two-way", stepIndex: 4, prompt: "What is the required steel in the long direction of the worked two-way panel, in mm²/m?" },
          { kind: "checkpoint", key: "slab-ddm-mo", type: "fill-value", exampleRef: "rc-slab-ddm", stepIndex: 2, prompt: "What is the total factored static moment M_o of the worked DDM floor, in kN·m?" },
        ],
      },
    ],
    quiz: [
      { id: "rc-couple", topic: "flexural-reinforcement", core: true, prompt: "In a reinforced beam, bending moment is carried by:", choices: ["Steel alone", "Concrete alone", "A compression–tension couple (stress resultants in concrete and steel)", "Water pressure"], answer: 2, points: 20, explanation: "In a sagging beam, concrete carries compression at the top, steel carries tension at the bottom; their forces form a couple that resists moment." },
      { id: "rc-lever", topic: "flexural-reinforcement", prompt: "The lever arm z is the distance between:", choices: ["The supports", "The steel and the neutral axis", "The resultants of the compression and tension forces", "The top and bottom of the beam"], answer: 2, points: 20, explanation: "The lever arm is the perpendicular distance between the compression and tension force resultants." },
      { id: "rc-mcheck", topic: "moment-capacity-check", core: true, prompt: "A section with M_R = 200 kN·m must resist M_applied = 160 kN·m. The capacity ratio is:", choices: ["0.8", "1.25", "200", "360"], answer: 1, points: 20, explanation: "Capacity ratio = M_R / M_applied = 200 / 160 = 1.25 (the section has 25% margin)." },
      { id: "rc-design", topic: "moment-capacity-check", prompt: "If the capacity ratio is < 1.0, the section is:", choices: ["Adequate", "Inadequate — requires larger depth or more steel", "Perfectly optimized", "No information"], answer: 1, points: 20, explanation: "A ratio < 1.0 means M_R < M_applied, so the section cannot carry the applied moment." },
      { id: "rc-shear", topic: "shear-reinforcement", core: true, prompt: "Why is stirrup spacing typically smaller near the supports?", choices: ["To reduce cost", "Because shear force is larger near supports", "To make the beam stiffer", "Because the architect requires it"], answer: 1, points: 20, explanation: "Shear force is maximum at the supports, so more stirrups (closer spacing) are needed there." },
      { id: "rc-spacing", topic: "shear-reinforcement", prompt: "If the effective depth d = 500 mm, a typical maximum stirrup spacing is:", choices: ["d = 500 mm", "d/2 = 250 mm (ACI 318 normal-shear limit)", "1000 mm", "100 mm everywhere"], answer: 1, points: 20, explanation: "ACI 318 limits spacing to d/2 (250 mm here); EC2 allows 0.75d (375 mm here). Either way the spacing must be small enough that a diagonal crack is crossed by a stirrup." },
      { id: "rc-design-mode", topic: "any-section-codes", core: true, prompt: "In design mode the engine is given M_Ed and returns:", choices: ["The applied load", "The required area of steel A_s", "The span length", "The concrete grade"], answer: 1, points: 20, explanation: "Design is the inverse of analysis: given the demand moment M_Ed, the module sizes the required tension steel A_s (and compression steel A′_s when needed)." },
      { id: "rc-k-method", topic: "any-section-codes", prompt: "In the K-method, K ≤ K′ tells you that:", choices: ["The beam has failed", "A singly-reinforced section is adequate (no compression steel needed)", "The concrete has cracked", "The span is too long"], answer: 1, points: 20, explanation: "K is the demand ratio and K′ the balanced limit; K ≤ K′ means the concrete can carry the compression ductilely, so the section is singly-reinforced." },
      { id: "rc-buildup-gk", topic: "rc-slab-design", core: true, prompt: "A slab carries self-weight 3.75, finishes 1.0 and partitions 1.0 kN/m² (all dead) plus imposed 3.0 kN/m². What is the characteristic dead load G_k?", choices: ["5.75 kN/m²", "8.75 kN/m²", "3.0 kN/m²", "12.85 kN/m²"], answer: 0, points: 20, explanation: "G_k sums the dead components only: 3.75 + 1.0 + 1.0 = 5.75 kN/m². The imposed 3.0 kN/m² is Q_k, kept separate until the combination factors it." },
      { id: "rc-buildup-wed", topic: "rc-slab-design", core: true, prompt: "G_k = 5.75 kN/m² and Q_k = 3.0 kN/m² (BS 8110). What is the factored design load w_Ed?", choices: ["12.85 kN/m²", "8.75 kN/m²", "11.70 kN/m²", "5.75 kN/m²"], answer: 0, points: 20, explanation: "BS 8110: w_Ed = 1.4·G_k + 1.6·Q_k = 1.4×5.75 + 1.6×3.0 = 8.05 + 4.80 = 12.85 kN/m². 8.75 is the unfactored total (G_k + Q_k); 11.70 is the ASCE 7 value." },
      { id: "rc-d-from", topic: "flexural-reinforcement", core: true, prompt: "A beam has overall depth h = 500 mm, cover 25 mm and one layer of T20 bars. What is the effective depth d?", choices: ["465 mm", "475 mm", "450 mm", "500 mm"], answer: 0, points: 20, explanation: "d = h − cover − Ø/2 = 500 − 25 − 20/2 = 465 mm — the bar centre sits half a diameter below the cover." },
      { id: "rc-bars-as", topic: "flexural-reinforcement", core: true, prompt: "What area of steel does 4T20 provide?", choices: ["1,256 mm²", "1,247 mm²", "804 mm²", "1,570 mm²"], answer: 0, points: 20, explanation: "One T20 bar is π·20²/4 = 314 mm²; 4 bars give 4×314 = 1,256 mm². 1,247 mm² is the required steel of the exam case — the proposal must meet or beat it, and 1,256 does." },
      { id: "rc-bars-propose", topic: "flexural-reinforcement", prompt: "A design needs A_s,req = 1,247.9 mm². Which bar arrangement does the platform propose?", choices: ["4T20 = 1,256 mm²", "4T16 = 804 mm²", "6T16 = 1,206 mm²", "3T25 = 1,473 mm²"], answer: 0, points: 20, explanation: "4T20 = 1,256 mm² is the smallest arrangement that meets the requirement — the nearest sensible proposal. 4T16 and 6T16 fall short; 3T25 overshoots by more than needed." },
      { id: "rc-selfweight", topic: "rc-slab-design", prompt: "A 250 mm thick concrete slab weighs (25 kN/m³):", choices: ["6.25 kN/m²", "25 kN/m²", "0.25 kN/m²", "62.5 kN/m²"], answer: 0, points: 20, explanation: "Self-weight = unit weight × thickness = 25 × 0.25 = 6.25 kN/m² — a dead load, added to the finishes and partitions before factoring." },
      { id: "rc-aci-phi", topic: "any-section-codes", prompt: "In ACI 318, a tension-controlled section uses a strength-reduction factor φ of:", choices: ["0.65", "0.75", "0.90", "1.00"], answer: 2, points: 20, explanation: "A tension-controlled section (net tensile strain ε_t ≥ 0.005) uses φ = 0.90; φ falls toward 0.65 as the section becomes compression-controlled." },
      { id: "rc-slab-strip", topic: "rc-slab-design", core: true, prompt: "A one-way slab is designed as:", choices: ["A 1 m wide strip — a beam 1000 mm wide loaded by the design pressure w_Ed", "A two-way plate analysed by coefficient tables", "A column with axial load only", "A footing sized by bearing pressure"], answer: 0, points: 20, explanation: "A one-way slab carries load in one direction, so the strip is a 1000 mm wide beam whose load is w_Ed in kN/m². Two-way coefficient moments are handled by the separate RC slab — two-way method (BS 8110 Tables 3.13/3.14)." },
      { id: "rc-slab-moment", topic: "rc-slab-design", core: true, prompt: "A simply supported slab spans 4000 mm under a total design load of 12 kN/m² (including self-weight). Its design span moment is:", choices: ["12.0 kN·m/m", "24.0 kN·m/m", "48.0 kN·m/m", "96.0 kN·m/m"], answer: 1, points: 20, explanation: "M_Ed = wL²/8 = 12 × 4²/8 = 24.000 kN·m/m for a simply supported span." },
      { id: "rc-slab-minsteel", topic: "rc-slab-design", core: true, prompt: "The worked BS 8110 slab needs 341.4 mm²/m of steel for flexure, and the Table 3.25 minimum is 273.0 mm²/m. The steel provided is governed by:", choices: ["The minimum — 273.0 mm²/m", "Flexure — 341.4 mm²/m", "The distribution steel alone", "Deflection, which needs no steel"], answer: 1, points: 20, explanation: "Flexure needs 341.4 mm²/m, above the 273.0 minimum, so flexure governs — but only just. In a lightly loaded slab the minimum often wins instead." },
      { id: "rc-slab-dist", topic: "rc-slab-design", prompt: "The distribution (transverse) steel in the worked BS 8110 slab is 273.0 mm²/m because:", choices: ["It is 20% of the main steel", "It is the Table 3.25 minimum (0.13% of the gross section), the same as the main-steel minimum", "It equals the flexure steel", "It is the shrinkage steel 0.0018·b·h"], answer: 1, points: 20, explanation: "BS 8110 takes the distribution steel as the Table 3.25 minimum, 0.13% × 1000 × 210 = 273.0 mm²/m. EC2 instead takes 20% of the main steel (62.8 mm²/m) and ACI takes the §24.4.3.2 shrinkage-and-temperature steel (378.0 mm²/m)." },
      { id: "rc-slab-shear", topic: "rc-slab-design", prompt: "One-way shear in a slab is carried by:", choices: ["Stirrups, as in a beam", "The concrete alone — there is no shear reinforcement in a slab", "The distribution steel", "The column head"], answer: 1, points: 20, explanation: "A slab has no stirrups; the concrete alone resists one-way shear. The worked slab's V_Rd = 83.2 kN/m is more than three times the 24.0 kN/m demand, checked at the support with no deduction for the load within d." },
      { id: "rc-slab-deflection", topic: "rc-slab-design", core: true, prompt: "What governs the worked BS 8110 slab's utilisation of 0.704?", choices: ["Flexure — the steel is at its limit", "One-way shear — 24.0 kN/m against 85.8 kN/m", "Deflection — the allowable L/d is 30.72 against an actual 21.62", "Punching — the column load is too large"], answer: 2, points: 20, explanation: "Deflection governs: the span/effective-depth check gives 21.62/30.72 = 0.704, above the 0.280 for one-way shear. The slab is deflection-controlled, so deepening it buys more than adding steel." },
      { id: "rc-slab-codes", topic: "rc-slab-design", prompt: "The same slab needs 341.4 mm²/m to BS 8110, 314.1 mm²/m to EC2 and 378.0 mm²/m to ACI 318. The ACI figure is the highest because:", choices: ["The ACI moment is larger", "The Whitney block needs more steel than the other codes", "The ACI §7.6.1.1 minimum (0.0018·b·h) governs over the 348.6 mm²/m flexure needs", "ACI uses a thinner slab"], answer: 2, points: 20, explanation: "The moment is 24.000 kN·m/m in all three codes. ACI's flexure steel is 348.6 mm²/m, but the §7.6.1.1 minimum of 378.0 mm²/m governs — and is also the shrinkage-and-temperature steel." },
      { id: "rc-slab-punch", topic: "rc-slab-design", core: true, prompt: "Punching shear at an internal column is checked on a critical perimeter at:", choices: ["1.5d from the column faces to BS 8110 (2d to EC2, d/2 to ACI 318)", "d/2 from the column faces to BS 8110 (1.5d to EC2, 2d to ACI 318)", "The column face itself in all three codes", "The edge of the slab"], answer: 0, points: 20, explanation: "BS 8110 puts the first punching perimeter at 1.5d, EC2 at 2d and ACI at d/2. In the worked check (N_Ed = 500 kN, d = 250 mm) BS 8110 gives v = 0.4210 MPa against v_c = 0.4417 MPa." },
      { id: "rc-slab-twoway-coeff", topic: "rc-slab-design", prompt: "An interior two-way panel, 5000 × 5000 mm, carries a total design load of 20 kN/m². Its Table 3.14 coefficient for the long-span support moment is β_sy,neg = 0.032. The long-span support moment is:", choices: ["12.0 kN·m/m", "16.0 kN·m/m", "20.0 kN·m/m", "32.0 kN·m/m"], answer: 1, points: 20, explanation: "m_sy,sup = β_sy,neg·n·l_x² = 0.032 × 20 × 5² = 16.000 kN·m/m — the moment uses the SHORTER span l_x in both directions." },
      { id: "rc-slab-twoway-scope", topic: "rc-slab-design", prompt: "The BS 8110 two-way coefficient tables (Tables 3.13/3.14) apply to:", choices: ["Rectangular panels on four sides under a uniformly distributed load, with ly/lx ≤ 2.0", "Any panel shape, including panels with holes or openings", "Pattern loading with different loads on adjacent panels", "Any code — EC2 and ACI 318 use the same tables"], answer: 0, points: 20, explanation: "The tables are for rectangular panels under UDL with ly/lx ≤ 2.0 (above 2.0 the panel is one-way); holes, pattern loading and unequal adjacent panels are outside them, and EC2/ACI do not codify two-way moments the same way — the BS tables are BS 8110 only, while ACI 318 uses the Direct Design Method (§8.10) and EC2 analyses the plate." },
      { id: "rc-slab-ddm-mo", topic: "rc-slab-design", prompt: "A flat-plate floor, 6000 × 4000 mm, 500 mm square columns, carries a total factored load q_u = 12.56 kN/m². By the ACI 318 Direct Design Method, the total factored static moment M_o in the long direction is:", choices: ["189.97 kN·m", "132.98 kN·m", "99.73 kN·m", "66.49 kN·m"], answer: 0, points: 20, explanation: "M_o = q_u·l_2·l_n²/8 with l_n = 6000 − 500 = 5500 mm: 12.56 × 4 × 5.5²/8 = 189.97 kN·m. The other values are the interior-negative total (132.98), the column-strip interior negative (99.73) and the interior-span positive total (66.49) — distributions of M_o, not M_o itself." },
      { id: "rc-span-moment", topic: "flexural-reinforcement", core: true, prompt: "A simply supported beam carries a uniform load w = 12 kN/m over a span L = 6 m. What is the maximum (midspan) bending moment?", choices: ["54 kN·m", "72 kN·m", "36 kN·m", "108 kN·m"], answer: 0, points: 20, explanation: "M_max = wL²/8 = 12×6²/8 = 12×36/8 = 54 kN·m at midspan. 36 kN is the support shear, not the moment; 72 kN is the total load wL." },
      { id: "rc-span-shear", topic: "shear-reinforcement", core: true, prompt: "The same beam (w = 12 kN/m, L = 6 m, simply supported) — what is the maximum shear force?", choices: ["36 kN", "72 kN", "18 kN", "54 kN"], answer: 0, points: 20, explanation: "V_max = wL/2 = 12×6/2 = 36 kN at each support; the shear is zero at midspan. 72 kN is the total load wL, and 54 kN·m is the midspan moment." },
      { id: "rc-span-mm-m", topic: "flexural-reinforcement", prompt: "A beam question gives the span as 8000 mm. The moment formula M = wL²/8 needs the span in metres. What is L in metres?", choices: ["8 m", "800 m", "0.8 m", "80 m"], answer: 0, points: 20, explanation: "8000 mm ÷ 1000 mm/m = 8 m. Forgetting the conversion and squaring 8000 instead of 8 inflates the moment a million-fold." },
      { id: "rc-ddm-direct-qu", topic: "rc-slab-design", prompt: "An ACI Direct Design Method question gives the total factored load q_u = 12.0 kN/m² directly, with no separate dead and live loads D and L. What happens?", choices: ["It runs — q_u alone is enough, and the L/D ≤ 2 limit is simply not checked", "It is refused — D and L are always required", "q_u is divided by 1.2 to recover D", "The DDM needs D and L to factor q_u first"], answer: 0, points: 20, explanation: "A direct q_u is a complete demand: the total static moment M_o = q_u·l_2·l_n²/8 needs nothing else. D and L only feed the §8.10.2.6 L/D ≤ 2 limit, so without them that limit is stated as not checked rather than blocking the run." },
      {
        id: "order-rc-slab",
        kind: "order-steps",
        topic: "rc-slab-design",
        core: true,
        prompt:
          "Designing a one-way slab follows a fixed sequence. Put these steps in the order they are done — first step at the top.",
        steps: RC_SLAB_EXAMPLE.steps.map((s) => ({ label: s.label })),
        points: 20,
        explanation:
          "Design strengths first, then the strip moments and shear, then the flexure steel and its minimum, then the distribution steel, the one-way shear and the deflection check, the required depth, and the governing utilisation last.",
      },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "concrete-strength-quality",
    title: "Concrete strength and quality",
    level: "Beginner",
    domain: "Materials",
    curriculumLevel: 200,
    prerequisites: [],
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
          { kind: "prose", text: "Concrete strength is measured by crushing samples in a testing machine. The **cube test** (150 mm sides, UK and EU) and **cylinder test** (φ 150 mm × 300 mm, US and Canada) produce slightly different results because of shape — platen restraint confines the squat cube (1:1) far more than the slender cylinder (2:1), so cube strength is typically 20–25% higher than cylinder strength for the same concrete (f′_c ≈ 0.8 × f_cube)." },
          { kind: "math", latex: "f'_c \\approx 0.8–0.85\\,f_{cube}", caption: "Approximate conversion: cylinder strength is 80–85% of cube strength." },
          { kind: "callout", tone: "note", title: "Age of test", text: "Standard tests are performed at 28 days, unless otherwise specified. Early tests (7 days) can give clues but must not be used for acceptance." },
          { kind: "worked", example: CONCRETE_STRENGTH_EXAMPLE, note: "The cube-test result shows the crush load, calculated strength, and quality evaluation against the specified grade." },
          {
            kind: "callout",
            tone: "define",
            title: "The worst group governs, not the whole mean",
            text: "EN 206 criterion 1 judges each consecutive group of 3 (initial, n < 15, Δ = 4 MPa) or 15 (continuous, Δ = 1.48·s); verified on 30/33/36 MPa cubes: f_cm 33.0, s 3.0, f_ck 28.08 MPa, conforms to specified 25 MPa.",
          },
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
          { kind: "callout", tone: "warn", title: "Do not confuse test result with strength", text: "A single test result is not the characteristic strength. Batch acceptance needs a defined sample set under the governing standard (e.g. EN 206), and the characteristic value is derived statistically." },
          { kind: "worked", example: CONCRETE_STRENGTH_EXAMPLE, note: "Use the test summary to see how sample variation is handled and the characteristic strength is reported." },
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
          { kind: "worked", example: FLEXURAL_STRENGTH_EXAMPLE, note: "The flexural-test result demonstrates another quality metric — modulus of rupture — and how strength is verified for acceptance." },
        ],
      },
    ],
    quiz: [
      { id: "cs-shape", topic: "test-procedures", core: true, prompt: "Cube strength is typically ____ cylinder strength for the same concrete:", choices: ["Equal to", "20–25% higher than", "50% higher than", "Unpredictable compared to"], answer: 1, points: 20, explanation: "Platen restraint confines the squat cube (1:1) far more than the slender cylinder (2:1), so cube results are typically 20–25% higher — f′_c ≈ 0.8 × f_cube (e.g. C30/37: 37/30 = 1.23)." },
      { id: "cs-age", topic: "test-procedures", prompt: "What is the standard age for concrete strength testing?", choices: ["7 days", "14 days", "28 days", "1 year"], answer: 2, points: 20, explanation: "28-day strength is the standard test age for acceptance and design (unless early-age testing is specified)." },
      { id: "cs-fk", topic: "characteristic-strength", core: true, prompt: "Characteristic strength is:", choices: ["The average of all test results", "The mean minus 1.64 standard deviations (5% exclusion level)", "The highest result", "Always 30 MPa"], answer: 1, points: 20, explanation: "f_k is derived statistically to ensure 95% of results will exceed it." },
      { id: "cs-batch", topic: "characteristic-strength", prompt: "A batch of 6 cube results has mean = 32 MPa and std dev = 2 MPa. What is the characteristic strength?", choices: ["32 MPa", "28.7 MPa", "34 MPa", "6 MPa"], answer: 1, points: 20, explanation: "f_k = mean − 1.64·s = 32 − 1.64×2 = 32 − 3.28 = 28.7 MPa." },
      { id: "cs-scatter", topic: "batch-variability", core: true, prompt: "Which factor typically causes the largest scatter in concrete cube strength?", choices: ["The brand of cement", "Water/cement ratio variability during batching", "The time of day", "The day of the week"], answer: 1, points: 20, explanation: "Water/cement ratio is the dominant driver of strength; small changes in this ratio cause large scatter." },
      { id: "cs-reject", topic: "batch-variability", prompt: "A batch result is below the required characteristic strength. The concrete should be:", choices: ["Accepted anyway", "Rejected or core-tested for verification", "Covered with a different color paint", "Used after 1 year"], answer: 1, points: 20, explanation: "Batches below the spec must be rejected unless non-destructive tests or cores confirm the in-place strength is adequate." },
      { id: "cs-cyl-num", topic: "test-procedures", core: true, prompt: "A cube crushes at 40 MPa. What is the equivalent cylinder strength, roughly?", choices: ["32 MPa", "40 MPa", "50 MPa", "30 MPa"], answer: 0, points: 20, explanation: "Cylinder strength is about 0.8 × cube strength (the cube's platen restraint inflates it by 20–25%), so 0.8×40 = 32 MPa." },
      { id: "cs-cube-num", topic: "test-procedures", prompt: "A cylinder test gives 28 MPa. What cube strength is expected for the same concrete?", choices: ["35 MPa", "28 MPa", "22 MPa", "42 MPa"], answer: 0, points: 20, explanation: "Cube ≈ cylinder / 0.8 = 28/0.8 = 35 MPa — the cube reads 20–25% higher than the cylinder." },
      { id: "cs-7day", topic: "test-procedures", prompt: "Why are 7-day cube results taken on site?", choices: ["They predict the 28-day strength early (about two-thirds of it)", "They replace the 28-day acceptance test", "They measure workability", "They are the specified grade"], answer: 0, points: 20, explanation: "At 7 days concrete has typically reached about two-thirds of its 28-day strength, so the early cubes flag a problem weeks before acceptance." },
      { id: "cs-fk-num2", topic: "characteristic-strength", core: true, prompt: "A batch has mean = 45 MPa and standard deviation = 3 MPa. What is the characteristic strength?", choices: ["40.1 MPa", "45 MPa", "49.9 MPa", "42.0 MPa"], answer: 0, points: 20, explanation: "f_k = mean − 1.64·s = 45 − 1.64×3 = 45 − 4.92 = 40.1 MPa." },
      { id: "cs-fk-low-sd", topic: "characteristic-strength", prompt: "Two batches both average 38 MPa. Batch A has sd = 2 MPa, Batch B sd = 5 MPa. Which has the higher characteristic strength?", choices: ["Batch A (34.7 MPa)", "Batch B (29.8 MPa)", "They are equal", "Cannot tell from the mean alone"], answer: 0, points: 20, explanation: "A: 38 − 1.64×2 = 34.7 MPa; B: 38 − 1.64×5 = 29.8 MPa. The tighter batch wins — scatter, not the mean, decides f_k." },
      { id: "cs-fk-grade", topic: "characteristic-strength", prompt: "A mix is specified as C30. Its characteristic cube strength must be at least:", choices: ["30 MPa", "35 MPa", "25 MPa", "28.7 MPa"], answer: 0, points: 20, explanation: "C30 means a 30 MPa characteristic cube strength — the grade IS the f_k the batch must achieve." },
      { id: "cs-exclusion", topic: "characteristic-strength", prompt: "Why does the characteristic-strength formula subtract 1.64 standard deviations?", choices: ["It is the 5% fractile of the normal distribution", "It is the 95% fractile", "It converts cubes to cylinders", "It is a safety factor of 1.64"], answer: 0, points: 20, explanation: "1.64 is the z-value for the 5% tail: only 5% of results fall below mean − 1.64·s, so 95% exceed f_k." },
      { id: "cs-cv-num", topic: "batch-variability", core: true, prompt: "A batch has mean 40 MPa and standard deviation 4 MPa. What is its coefficient of variation?", choices: ["10%", "4%", "16%", "0.1 MPa"], answer: 0, points: 20, explanation: "CoV = s/mean = 4/40 = 10% — the scatter as a share of the mean, so batches of different grades can be compared." },
      { id: "cs-more-tests", topic: "batch-variability", prompt: "A batch's standard deviation falls when:", choices: ["More cubes are tested and batching is controlled", "Fewer cubes are tested", "The cement brand changes", "Testing is delayed to 1 year"], answer: 0, points: 20, explanation: "More tests pin the scatter down, and tight batching control (especially water/cement ratio) shrinks it at source." },
      { id: "cs-core-test", topic: "batch-variability", prompt: "A suspect batch is core-tested. Drilled cores typically read ____ the cube strength:", choices: ["About 15% lower than", "Equal to", "About 15% higher than", "Half of"], answer: 0, points: 20, explanation: "Drilling damages the concrete, so cores read about 15% lower than companion cubes — a core result is judged against a lower bar than the cube grade." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "column-buckling",
    title: "Column buckling and slenderness",
    level: "Advanced",
    domain: "Structural",
    curriculumLevel: 400,
    prerequisites: ["beam-statics"],
    icon: "activity",
    summary: "Predict the elastic (Euler) buckling load, interpret slenderness, and get the real design resistance to Eurocode 3 and AISC 360 — for any section — verified against the engine.",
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
          { kind: "callout", tone: "note", title: "Effective length K·L", text: "The effective length depends on how the column ends are supported. Fixed–fixed (K = 0.5), pin–pin (K = 1.0), and cantilever (K = 2.0) give very different critical loads for the same length. Those are the theoretical values — AISC 360 Table C-A-7.1 recommends higher design values for fixed ends (0.65, 0.80 and 2.10 instead of 0.5, 0.7 and 2.0), and the engine designs on the design values for an AISC run (Euler and EC3 keep the theoretical K); either way the worked step states which value it used." },
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "The column-buckling result shows the critical load for a given geometry and material, cross-checkable by hand calculation." },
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
          { kind: "callout", tone: "warn", title: "Limits vary by code", text: "AISC 360 §E2 recommends KL/r preferably ≤ 200 for steel compression members (a recommendation, not a strength limit). EC2 has no fixed limit: a column is slender when λ > λ_lim = 20·A·B·C/√n (§5.8.3.1) and second-order effects must then be checked." },
          { kind: "prose", text: "The transition from crushing (low λ) to buckling (high λ) is a continuum. Modern codes use interaction formulas that blend both modes smoothly." },
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "Use the result to see slenderness calculated and evaluated against practical limits." },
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
          { kind: "worked", example: COLUMN_BUCKLING_EXAMPLE, note: "The engine result shows the effective length, slenderness and Euler critical load; the design-resistance reduction is applied in the next lesson." },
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
          { kind: "math", latex: "\\bar\\lambda = \\sqrt{\\dfrac{A f_y}{N_{cr}}}, \\quad \\Phi = \\tfrac{1}{2}[1 + \\alpha(\\bar\\lambda - 0.2) + \\bar\\lambda^{2}], \\quad \\chi = \\dfrac{1}{\\Phi + \\sqrt{\\Phi^{2} - \\bar\\lambda^{2}}} \\le 1, \\quad N_{b,Rd} = \\dfrac{\\chi\\,A\\,f_y}{\\gamma_{M1}}", caption: "Eurocode 3 §6.3.1: the reduction factor χ from the buckling curve, and the design buckling resistance. γ_M1 = 1.0 (EC3 recommended value)." },
          { kind: "callout", tone: "define", title: "Buckling curves a0–d", text: "The imperfection factor α (0.13 / 0.21 / 0.34 / 0.49 / 0.76 for curves a0 / a / b / c / d) is chosen from the section type and buckling axis. A worse curve (higher α) means a lower χ." },
          { kind: "worked", example: COLUMN_BUCKLING_EC3_EXAMPLE, note: "The same 100×100 steel column to EC3, curve c: λ̄ = 1.227, χ = 0.4213, so N_b,Rd = 1158.46 kN — only 63 % of the ideal Euler load of 1827.70 kN." },
          { kind: "callout", tone: "note", title: "When χ = 1.0 — and when it is not", text: "The curve only bites above λ̄ = 0.2. A stocky column (λ̄ = 0.123 ≤ 0.2) takes χ = 1.0 with no reduction at all; the worked column has λ̄ = 1.227 > 0.2, so the curve applies and χ = 0.4213. The worked step states which branch it took." },
          { kind: "prose", text: "AISC 360 §E3 does the same thing in stress. The elastic stress F_e = π²E/(L_e/r)² is compared with the limit 4.71√(E/F_y): a stockier column (below the limit) is **inelastic**, F_cr = 0.658^(F_y/F_e)·F_y; a more slender one is **elastic**, F_cr = 0.877·F_e. The LRFD design strength is φ_c·P_n with φ_c = 0.90." },
          { kind: "math", latex: "F_{cr} = \\begin{cases} 0.658^{\\,F_y/F_e}\\,F_y & L_e/r \\le 4.71\\sqrt{E/F_y} \\\\ 0.877\\,F_e & \\text{otherwise}\\end{cases}, \\quad \\phi_c P_n = 0.90\\,F_{cr} A_g", caption: "AISC 360 §E3: the inelastic/elastic split for the critical stress, and the LRFD design strength." },
          { kind: "worked", example: COLUMN_BUCKLING_AISC_EXAMPLE, note: "The same column to AISC: λ = 103.92 ≤ 127.02, so the inelastic branch gives F_cr = 146.50 MPa and φ_c·P_n = 1318.48 kN — sitting between the Euler ideal and the EC3 resistance." },
          { kind: "callout", tone: "note", title: "The elastic branch, for a slender column", text: "The worked column is stocky enough for the inelastic branch (λ = 103.92 ≤ 127.02). A slender one flips: at L = 8000 mm, λ = 277.13 > 127.02, so the elastic branch governs and F_cr = 0.877·F_e = 22.54 MPa. The step always states which side of the limit the column falls on." },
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
      { id: "cb-chi", topic: "code-resistance", core: true, prompt: "In Eurocode 3, the reduction factor χ:", choices: ["Increases the Euler load above the ideal value", "Reduces the squash load A·f_y to a real design resistance (χ ≤ 1)", "Equals the slenderness ratio", "Is always exactly 1.0"], answer: 1, points: 20, explanation: "χ ≤ 1 folds imperfections and yielding into N_b,Rd = χ·A·f_y/γ_M1, at or below the ideal capacity." },
      { id: "cb-lambdabar", topic: "code-resistance", prompt: "The non-dimensional slenderness λ̄ is defined as:", choices: ["L_e/r", "√(A·f_y/N_cr)", "π√(E/f_y)", "K·L"], answer: 1, points: 20, explanation: "λ̄ = √(A·f_y/N_cr) compares the squash load to the Euler load; it sets where the column sits on the buckling curve." },
      { id: "cb-aisc", topic: "code-resistance", core: true, prompt: "In AISC 360 §E3, a column with L_e/r ≤ 4.71√(E/F_y) is:", choices: ["Elastic — F_cr = 0.877·F_e", "Inelastic — F_cr = 0.658^(F_y/F_e)·F_y", "Exempt from any buckling check", "Always tension-controlled"], answer: 1, points: 20, explanation: "Below the limit the column is stocky enough to buckle inelastically, so the 0.658^… branch applies; above it, the elastic 0.877·F_e branch governs." },
      { id: "cb-maxlen", topic: "code-resistance", prompt: "Solving for the maximum length asks:", choices: ["The shortest column that fails", "The longest column that still carries a target load", "The load at a fixed length", "The radius of gyration"], answer: 1, points: 20, explanation: "The max-length inverse finds the longest column whose capacity still meets the target load — closed-form for Euler, iterative for the code curves." },
      { id: "cb-euler-num", topic: "euler-buckling", core: true, prompt: "A steel column has E = 200 GPa, I = 10×10⁶ mm⁴ and effective length L_e = 4 m. What is the Euler critical load P_cr?", choices: ["1,234 kN", "617 kN", "4,934 kN", "123 kN"], answer: 0, points: 20, explanation: "P_cr = π²·E·I/L_e² = 9.87×200,000×10×10⁶/4,000² = 1,234 kN — the load at which the ideal column bows sideways." },
      { id: "cb-lambda-num", topic: "slenderness-limits", core: true, prompt: "A column has effective length L_e = 4 m and radius of gyration r = 100 mm. What is its slenderness ratio λ?", choices: ["40", "400", "4", "25"], answer: 0, points: 20, explanation: "λ = L_e/r = 4,000/100 = 40 — a stocky column, governed more by crushing than by buckling." },
      { id: "cb-radius-num", topic: "slenderness-limits", prompt: "A section has I = 10×10⁶ mm⁴ and A = 5,000 mm². What is its radius of gyration r?", choices: ["44.7 mm", "2,000 mm", "100 mm", "22.4 mm"], answer: 0, points: 20, explanation: "r = √(I/A) = √(10×10⁶/5,000) = √2,000 = 44.7 mm — the distance from the axis at which the whole area could sit and give the same I." },
      { id: "cb-lambdabar-num", topic: "code-resistance", prompt: "A steel section has squash load A·f_y = 1,500 kN and Euler load N_cr = 1,234 kN. What is its non-dimensional slenderness λ̄?", choices: ["1.10", "1.22", "0.82", "0.91"], answer: 0, points: 20, explanation: "λ̄ = √(A·f_y/N_cr) = √(1,500/1,234) = 1.10 — above 1.0, so Euler buckling bites before the squash load is reached." },
      { id: "cb-chi-num", topic: "code-resistance", prompt: "EC3: a column has χ = 0.65, A·f_y = 1,500 kN and γ_M1 = 1.0. What is its buckling resistance N_b,Rd?", choices: ["975 kN", "1,500 kN", "2,308 kN", "650 kN"], answer: 0, points: 20, explanation: "N_b,Rd = χ·A·f_y/γ_M1 = 0.65×1,500 = 975 kN — the reduction factor χ turns the ideal squash load into a real design resistance." },
      { id: "cb-k-design", topic: "code-resistance", core: true, prompt: "For DESIGN (not the textbook theoretical value), AISC recommends an effective-length factor K for a fixed–fixed column of:", choices: ["0.65", "0.50", "1.0", "2.10"], answer: 0, points: 20, explanation: "The theoretical K for fixed–fixed is 0.5, but a real fixity is never perfect — AISC's recommended design value is 0.65. (Fixed–free is 2.10, fixed–pinned 0.80.)" },
      { id: "cb-double-length", topic: "euler-buckling", prompt: "If a column's effective length doubles (same section, same material), its Euler critical load becomes:", choices: ["One quarter", "Half", "The same", "Double"], answer: 0, points: 20, explanation: "P_cr ∝ 1/L_e² — doubling the length quarters the buckling load. Length is the most powerful lever on buckling." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "rc-beam-shear",
    title: "RC beam shear (Eurocode 2 & ACI 318)",
    level: "Advanced",
    domain: "Structural",
    curriculumLevel: 400,
    prerequisites: ["reinforced-concrete-beam"],
    icon: "cube",
    summary: "Size the shear links of a reinforced-concrete beam, or check the shear resistance of a given section — by Eurocode 2's variable-strut-inclination truss or ACI 318's V_c + V_s, for any section — grounded in the engine.",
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
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "The shear result shows the truss geometry and the link intensity for a 300 × 500 C30 section under V_Ed = 400 kN — the same strut-and-tie model drawn in the figure." },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30, the same value as the flexure and column courses. (The engine defaults to the EC2 recommended α_cc = 1.0 — supply α_cc to change it.)",
          },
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
          { kind: "worked", example: RC_BEAM_SHEAR_EXAMPLE, note: "V_Rd,max at the flattest strut θ = 21.8° (cot θ = 2.5) is 376.06 kN < V_Ed = 400 kN, so the strut steepens to θ = 23.59° (cot θ = 2.290), where V_Rd,max = 400 kN and A_sw/s = 0.9921 mm²/mm — the section is exactly at its web-crushing limit." },
          {
            kind: "callout",
            tone: "note",
            title: "A calculation never leaves a condition unstated",
            text: "The strut-angle step compares V_Ed = 400 kN with V_Rd,max = 376.06 kN at the flattest strut and says the strut steepens to θ = 23.59°; the link step compares the designed intensity A_sw/s = 0.9921 mm²/mm with the minimum 0.2629 mm²/mm and says the designed links govern; and the concrete-alone step compares the calculated v_Rd,c = 0.6393 MPa with the minimum 0.4125 MPa and says the calculated value stands. When a condition does not bite, the step says so — nothing is left for you to guess.",
          },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30, the same value as the flexure and column courses. (The engine defaults to the EC2 recommended α_cc = 1.0 — supply α_cc to change it.)",
          },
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
          { kind: "worked", example: RC_BEAM_SHEAR_CAPACITY_EXAMPLE, note: "The inverse of the design example on the same 300 × 500 C30 section: links A_sw = 157 mm² at s = 200 mm give V_Rd,s = 345.60 kN, which governs over V_Rd,max = 376.04 kN, so V_Rd = 345.60 kN." },
          {
            kind: "callout",
            tone: "note",
            title: "The resistance step names what governs",
            text: "V_Rd = min(345.60, 376.04) = 345.60 kN — the links govern, and the concrete strut has spare capacity. If the links were heavier than the web could carry, the same step would say web crushing governs instead, and the engine would flag the section as over-reinforced in shear.",
          },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30, the same value as the flexure and column courses. (The engine defaults to the EC2 recommended α_cc = 1.0 — supply α_cc to change it.)",
          },
          { kind: "prose", text: "**ACI 318** (§22.5) fixes the strut at 45° and splits the resistance into a concrete contribution V_c and a stirrup contribution V_s, reducing the nominal total by φ = 0.75. The concrete carries V_c = 0.17·λ·√f′_c·b_w·d; the stirrups make up the balance V_s = V_u/φ − V_c, giving A_v/s = V_s/(f_yt·d). V_s is capped at 0.66√f′_c·b_w·d — ACI's equivalent of the web-crushing limit." },
          { kind: "math", latex: "V_c = 0.17\\,\\lambda\\sqrt{f'_c}\\,b_w\\,d, \\qquad V_s = \\dfrac{V_u}{\\phi} - V_c, \\qquad \\dfrac{A_v}{s} = \\dfrac{V_s}{f_{yt}\\,d}", caption: "ACI 318 §22.5: the concrete contribution, the required stirrup shear and the stirrup intensity." },
          { kind: "worked", example: RC_BEAM_SHEAR_ACI_EXAMPLE, note: "The same 300 × 500 section under V_u = 400 kN to ACI: V_c = 125.70 kN, V_s = 407.63 kN, A_v/s = 1.8117 mm²/mm — about 1.8 times the EC2 A_sw/s = 0.9921 on the identical section, because ACI's fixed 45° strut crosses fewer links than EC2's flat strut." },
          {
            kind: "callout",
            tone: "note",
            title: "The ACI steps state their conditions too",
            text: "The minimum-stirrups step compares the two §9.6.3.4 terms — 0.2038 vs 0.2100 mm²/mm — and says the second governs, so (A_v/s)_min = 0.2100 mm²/mm; the required-stirrups step compares the designed 1.8117 mm²/mm with that minimum and says the designed stirrups govern. The V_s upper limit (0.66√f′_c·b_w·d = 488.02 kN) is not reached here — V_s = 407.63 kN — and the step says the limit does not bite.",
          },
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
      { id: "sh-z-num", topic: "shear-truss", core: true, prompt: "A beam has effective depth d = 500 mm. What lever arm z does EC2 use in the shear truss?", choices: ["450 mm", "500 mm", "400 mm", "550 mm"], answer: 0, points: 20, explanation: "EC2 takes z = 0.9d = 0.9×500 = 450 mm — the distance between the compression chord and the tension steel." },
      { id: "sh-fywd", topic: "shear-truss", prompt: "Link steel has f_yk = 500 MPa. What design strength f_ywd enters V_Rd,s?", choices: ["435 MPa", "500 MPa", "400 MPa", "575 MPa"], answer: 0, points: 20, explanation: "f_ywd = f_yk/γ_s = 500/1.15 = 435 MPa — the partial factor γ_s = 1.15 applies to shear steel too." },
      { id: "sh-theta-deg", topic: "shear-truss", prompt: "The flattest strut EC2 allows has cot θ = 2.5. What is the strut angle θ?", choices: ["21.8°", "45°", "26.6°", "68.2°"], answer: 0, points: 20, explanation: "θ = arctan(1/cot θ) = arctan(1/2.5) = arctan(0.4) = 21.8° — the lower limit of the variable-strut range." },
      { id: "sh-vrds-num", topic: "ec2-variable-strut", core: true, prompt: "A beam has A_sw/s = 1.0 mm²/mm, z = 400 mm, f_ywd = 435 MPa and cot θ = 2.5. What shear can the links carry, V_Rd,s?", choices: ["435 kN", "174 kN", "1,088 kN", "348 kN"], answer: 0, points: 20, explanation: "V_Rd,s = (A_sw/s)·z·f_ywd·cot θ = 1.0×400×435×2.5 = 435,000 N = 435 kN." },
      { id: "sh-asw-num", topic: "ec2-variable-strut", core: true, prompt: "V_Ed = 300 kN, z = 450 mm, f_ywd = 435 MPa, cot θ = 2.5. What link steel per millimetre is required?", choices: ["0.61 mm²/mm", "1.53 mm²/mm", "0.25 mm²/mm", "1.22 mm²/mm"], answer: 0, points: 20, explanation: "A_sw/s = V_Ed/(z·f_ywd·cot θ) = 300,000/(450×435×2.5) = 0.61 mm²/mm — e.g. 2-leg T10 links at 250 mm (0.63 mm²/mm)." },
      { id: "sh-vrdmax-num", topic: "ec2-variable-strut", prompt: "b_w = 250 mm, z = 400 mm, f_ck = 30 MPa, θ = 21.8°, α_cc = 0.85 (UK National Annex). What is the web-crushing limit V_Rd,max?", choices: ["310 kN", "364 kN", "449 kN", "898 kN"], answer: 0, points: 20, explanation: "ν₁ = 0.6(1−30/250) = 0.528, f_cd = α_cc·f_ck/γ_c = 0.85·30/1.5 = 17 MPa (UK National Annex; EC2 recommends 1.0); V_Rd,max = 250×400×0.528×17/(2.5+0.4) = 310 kN. 364 kN is the α_cc = 1.0 value; 449 kN is the θ = 45° limit; 898 kN forgets the (cot θ + tan θ) divisor." },
      { id: "sh-vc-num", topic: "capacity-and-aci", core: true, prompt: "ACI 318: f'c = 28 MPa, b_w = 300 mm, d = 500 mm, λ = 1. What is the concrete shear contribution V_c?", choices: ["135 kN", "270 kN", "121 kN", "714 kN"], answer: 0, points: 20, explanation: "V_c = 0.17·λ·√f'c·b_w·d = 0.17×√28×300×500 = 134,900 N ≈ 135 kN." },
      { id: "sh-vs-num", topic: "capacity-and-aci", prompt: "ACI 318: A_v = 100 mm², f_yt = 420 MPa, d = 500 mm, s = 150 mm. What is the stirrup contribution V_s?", choices: ["140 kN", "93 kN", "210 kN", "280 kN"], answer: 0, points: 20, explanation: "V_s = A_v·f_yt·d/s = 100×420×500/150 = 140,000 N = 140 kN — then V_n = V_c + V_s." },
      { id: "sh-check-num", topic: "capacity-and-aci", prompt: "V_Ed = 250 kN, V_Rd,s = 300 kN, V_Rd,max = 310 kN. What is V_Rd, and does the section pass?", choices: ["300 kN — passes", "310 kN — passes", "300 kN — fails", "610 kN — passes"], answer: 0, points: 20, explanation: "V_Rd = min(V_Rd,s, V_Rd,max) = min(300, 310) = 300 kN, and 250 < 300, so the section passes with 50 kN in hand. The two resistances never add." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "rc-column",
    title: "RC column design (N–M interaction)",
    level: "Advanced",
    domain: "Structural",
    curriculumLevel: 400,
    prerequisites: ["reinforced-concrete-beam", "column-buckling"],
    icon: "cube",
    summary: "Build the axial–moment interaction diagram of a short reinforced-concrete column from strain compatibility, find the moment capacity at a given axial load, and check a demand point against the envelope — for a rectangular or circular section by Eurocode 2, ACI 318 or BS 8110, including the BS 8110 §3.8.4.5 biaxial check, grounded in the engine.",
    outcomes: [
      "Explain why a column's strength is an interaction diagram, not a single number",
      "Locate the four anchor points — squash load, balanced point, pure bending and pure tension",
      "Find the moment capacity M_Rd at a given axial load, or check a demand pair (N_Ed, M_Ed)",
      "Compare the EC2 rectangular stress block with the ACI 318 Whitney block and φ factor",
      "Apply the BS 8110 §3.8.4.5 equivalent-moment check for a column bent about both axes",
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
          { kind: "worked", example: RC_COLUMN_EXAMPLE, note: "The rc_column result builds the whole envelope for a 300 × 500 mm EC2 column and returns the moment capacity at the axial demand — every anchor and the neutral-axis depth shown and cross-checkable." },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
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
          { kind: "math", latex: "N_0 = f_{cd}(A_g - A_{st}) + f_{yd}A_{st}, \\quad N_t = -f_{yd}A_{st}, \\quad c_{bal} = \\dfrac{\\varepsilon_{cu}}{\\varepsilon_{cu} + \\varepsilon_y}\\,d", caption: "Squash load, pure-tension anchor, and the balanced neutral-axis depth (ε_y = f_yd/E_s)." },
          { kind: "callout", tone: "warn", title: "Compression- vs tension-controlled", text: "Above the balanced point (N > N_bal) the concrete crushes before the steel yields — a brittle, compression-controlled failure. Below it the steel yields first, giving warning by deflection and cracking. Codes reward the ductile region, ACI 318 by raising φ from 0.65 toward 0.90 as the net tensile strain grows." },
          { kind: "worked", example: RC_COLUMN_EXAMPLE, note: "Worked section: 300 × 500 mm, C30/500, A_st = 2940 mm², d = 450 mm. The result reports N₀ = 3778.3 kN, N_t = −1278.3 kN and the balanced point at c = 277.59 mm — here the axial demand N_Ed = 1107.57 kN lands exactly on the balanced nose, so the moment capacity equals the balanced moment M_bal = 408.0 kN·m." },
          {
            kind: "callout",
            tone: "note",
            title: "What caps the axial load",
            text: "The squash load is not always the ceiling. For an ACI tied column the cap φ·0.80·P₀ bites first — on a 300 × 500 mm C30/500 section it is 2714.4 kN against a squash of 5220.0 kN. BS 8110 eq 38 caps a column without significant moments below the squash too (2814.3 kN against 3146.6 kN), while EC2 applies no separate axial cap in this module. The worked step states which cap — if any — governs. And the minimum steel can govern instead of the bending steel: BS 8110 Table 3.25 demands at least 0.4% of the gross section (600 mm² here), and the step says whether the minimum is met or must be raised.",
          },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
        ],
      },
      {
        id: "codes-and-sections",
        title: "EC2, ACI 318 and any section",
        minutes: 14,
        summary: "Compare the EC2 rectangular block with the ACI Whitney block, generalise to rectangular or circular sections, and check biaxial bending to BS 8110 §3.8.4.5.",
        objectives: ["State the EC2 and ACI concrete stress blocks and design strengths", "Solve for the moment capacity or check a utilisation, for a rectangular or circular section", "Apply the BS 8110 §3.8.4.5 equivalent-moment check for biaxial bending"],
        blocks: [
          { kind: "prose", text: "Eurocode 2 models the compression zone as a rectangular block of depth λ·c at a uniform stress η·f_cd, with f_cd = α_cc·f_ck/γ_c (α_cc = 0.85, γ_c = 1.5), f_yd = f_yk/γ_s (γ_s = 1.15) and ε_cu = 0.0035 up to C50/60. Summing the block and every reinforcement layer at its own strain gives N(c) and M(c) for any neutral-axis depth." },
          { kind: "math", latex: "f_{cd} = \\dfrac{\\alpha_{cc} f_{ck}}{\\gamma_c}, \\quad f_{yd} = \\dfrac{f_{yk}}{\\gamma_s}, \\quad \\text{block: depth } \\lambda c \\text{ at } \\eta f_{cd}, \\;\\; \\varepsilon_{cu} = 0.0035", caption: "EC2 §3.1.7 design strengths and the rectangular stress-block geometry." },
          { kind: "prose", text: "ACI 318 uses the equivalent rectangular (Whitney) block: stress 0.85·f'_c over a depth a = β₁·c, with β₁ = 0.85 for f'_c ≤ 28 MPa (reducing by 0.05 per 7 MPa above, floor 0.65) and ε_cu = 0.003. The nominal capacity is reduced by φ, which rises from 0.65 (compression-controlled) to 0.90 (tension-controlled), and a tied column's axial strength is capped at 0.80·φ·P₀." },
          { kind: "math", latex: "\\sigma = 0.85\\,f'_c, \\quad a = \\beta_1 c, \\quad \\varepsilon_{cu} = 0.003, \\quad \\phi P_n \\le 0.80\\,\\phi P_0 \\;(\\text{tied})", caption: "ACI 318 §22.2 / §22.4: the Whitney block, its depth factor, and the tied-column axial cap." },
          { kind: "callout", tone: "define", title: "Any section, either question", text: "A rectangular column takes b × h with steel per face; a circular column takes the diameter D with n bars on a ring. And one machine answers two questions — solve for the moment capacity M_Rd at a given N_Ed, or check a demand pair (N_Ed, M_Ed) and report util = M_Ed/M_Rd ≤ 1." },
          { kind: "figure", title: "N–M interaction diagram", caption: "The interaction envelope for the worked EC2 column, from pure tension through pure bending and the balanced point to the squash load, with the demand point marked on the balanced nose.", plot: RC_COLUMN_EXAMPLE.plot as PlotSpec },
          {
            kind: "callout",
            tone: "note",
            title: "Design concrete strength (EC2)",
            text: "f_cd = α_cc·f_ck/γ_c with α_cc = 0.85 (UK National Annex; EC2 recommended value 1.0) — this course uses α_cc = 0.85, so f_cd = 17 MPa for C30.",
          },
          { kind: "prose", text: "A corner column bends about **both** axes at once, and checking each axis separately overstates its strength — the two moments interact. BS 8110-1 §3.8.4.5 handles this without a full three-dimensional interaction surface: for a **symmetrically-reinforced rectangular** section, the two moments are combined into a single **equivalent uniaxial moment M′** about the governing axis, and the section is then designed for the axial load plus M′ about that one axis. Which axis governs is decided by the moment per unit effective depth: if M_x/h′ ≥ M_y/b′ the x-axis governs (eq 40), otherwise the y-axis governs (eq 41). The effective depths h′ and b′ are the distances from the compression face to the tension steel in each direction — here h′ = h − cover and b′ = b − cover, since each face carries one layer of steel at the cover. The coefficient β comes from Table 3.22 at the axial ratio N/(b·h·f_cu): 1.00 at zero axial load, falling to 0.30 at a ratio of 0.6 or more (β = 0.748 at 0.218 here, by linear interpolation between the tabulated 0.77 at 0.2 and 0.65 at 0.3)." },
          { kind: "math", latex: "M_x' = M_x + \\beta\\,\\dfrac{h'}{b'}\\,M_y \\;\\; (M_x/h' \\ge M_y/b'), \\qquad M_y' = M_y + \\beta\\,\\dfrac{b'}{h'}\\,M_x \\;\\; (M_x/h' < M_y/b'), \\qquad \\text{util} = \\dfrac{M'}{M_{R,gov}} \\le 1", caption: "BS 8110-1 §3.8.4.5 eqs 40–41: the equivalent uniaxial moment and its utilisation against the governing-axis capacity." },
          { kind: "worked", example: RC_COLUMN_BS8110_BIAXIAL_EXAMPLE, note: "Worked section: the same 300 × 500 mm BS 8110 column, now under N_Ed = 981.69 kN with M_Edx = 200 kN·m and M_Edy = 100 kN·m. The uniaxial capacities at that axial load are M_Rx = 356.88 kN·m and M_Ry = 188.31 kN·m; β = 0.748, the x-axis governs, and the equivalent moment M_x' = 334.68 kN·m sits at util 0.938 — inside the envelope." },
          {
            kind: "callout",
            tone: "note",
            title: "Every branch, stated with its numbers",
            text: "The worked steps state each condition they test. EC2: f_ck ≤ 50 MPa keeps λ and η at their constant values; above it they reduce. ACI: β₁ stays 0.85 up to 28 MPa and reduces above it (0.65 floor), and φ is 0.90 when ε_t ≥ 0.005, 0.65 when ε_t ≤ ε_ty, interpolating between — the step names the branch it took. Biaxial: β is interpolated below an axial ratio of 0.6 and floored at 0.30 at or above it, and the governing axis is decided by comparing M_x/h′ with M_y/b′ (0.4444 against 0.4000 here, so the x-axis governs).",
          },
          {
            kind: "callout",
            tone: "warn",
            title: "BS 8110 only — EC2 and ACI do it differently",
            text: "Do not carry eqs 40/41 across codes. Eurocode 2 §5.8.9 checks biaxial bending with a power law, (M_Edz/M_Rdz)^a + (M_Edy/M_Rdy)^a ≤ 1, where the exponent a rises from 1.0 to 2.0 with the axial load ratio — and ACI 318 has no simplified biaxial equation at all (the full 3D interaction surface, or the Bresler reciprocal-load approximation in commentary). This module's biaxial mode is BS 8110 only, rectangular sections only, and compressive axial load only.",
          },
          { kind: "checkpoint", key: "rcc-biaxial-meq", type: "fill-value", exampleRef: "rc-column-biaxial", stepIndex: 9, prompt: "What is the equivalent uniaxial moment M′ for the worked biaxial column, in kN·m?" },
        ],
      },
    ],
    quiz: [
      { id: "rcc-envelope", topic: "why-interaction", core: true, prompt: "A short column's strength is best described as:", choices: ["A single axial capacity", "A single moment capacity", "An interaction envelope of (N, M) pairs", "Independent of the moment"], answer: 2, points: 20, explanation: "Axial load and moment are coupled — the strength is a curve in the (N, M) plane, and a demand point is safe only inside that envelope." },
      { id: "rcc-coupling", topic: "why-interaction", prompt: "Adding a moderate axial compression to a column section:", choices: ["Always reduces the moment it can carry", "First increases the moment capacity, then reduces it past the balanced point", "Has no effect on moment capacity", "Removes the need for reinforcement"], answer: 1, points: 20, explanation: "Compression first closes the tension crack and raises moment capacity; beyond the balanced point extra axial load reduces the moment the section can also carry." },
      { id: "rcc-c", topic: "why-interaction", prompt: "Each point on the interaction diagram corresponds to a different:", choices: ["Concrete grade", "Neutral-axis depth c", "Column length", "Load factor"], answer: 1, points: 20, explanation: "Sweeping the neutral-axis depth c through strain compatibility traces the whole envelope; each c gives one compatible (N, M) pair." },
      { id: "rcc-squash", topic: "anchor-points", core: true, prompt: "The squash load N₀ (C30) is:", choices: ["The pure-bending moment", "The pure axial capacity — all concrete and steel in compression", "The load at first cracking", "Always negative"], answer: 1, points: 20, explanation: "N₀ = f_cd(A_g − A_st) + f_yd·A_st is the capacity with zero moment, the top anchor of the diagram (here f_cd = 17 MPa, giving N₀ = 3778.3 kN)." },
      { id: "rcc-balanced", topic: "anchor-points", core: true, prompt: "At the balanced point:", choices: ["The column carries no axial load", "The extreme tension steel yields just as the concrete crushes", "The moment is zero", "The concrete is uncracked"], answer: 1, points: 20, explanation: "The balanced point is the transition where the extreme tension steel reaches yield exactly as the concrete reaches ε_cu — separating compression- and tension-controlled behaviour." },
      { id: "rcc-controlled", topic: "anchor-points", prompt: "A column loaded above the balanced point (N > N_bal) fails in a:", choices: ["Ductile, tension-controlled way", "Brittle, compression-controlled way (concrete crushes first)", "Way that needs no design check", "Pure shear mode"], answer: 1, points: 20, explanation: "Above the balanced point the concrete crushes before the steel yields — a brittle, compression-controlled failure with little warning." },
      { id: "rcc-blocks", topic: "codes-and-sections", core: true, prompt: "The EC2 rectangular block and the ACI 318 Whitney block are both:", choices: ["Exact stress distributions", "Simplified equivalent compression blocks, each chosen to match the resultant force and lever arm of the true parabolic stress distribution", "Only valid for circular sections", "Identical in depth and stress"], answer: 1, points: 20, explanation: "Both replace the true parabolic concrete stress with an equivalent rectangle (λc at η·f_cd for EC2; β₁c at 0.85f'_c for ACI) chosen to match the compression resultant and its position." },
      { id: "rcc-phi", topic: "codes-and-sections", prompt: "In ACI 318, the strength-reduction factor φ for a tied column:", choices: ["Is fixed at 1.0", "Rises from 0.65 (compression-controlled) toward 0.90 (tension-controlled)", "Falls as the section becomes more ductile", "Applies only to the axial load"], answer: 1, points: 20, explanation: "φ rewards ductility — 0.65 for compression-controlled sections rising to 0.90 once the section is tension-controlled." },
      { id: "rcc-check", topic: "codes-and-sections", prompt: "Checking a demand pair (N_Ed, M_Ed) means:", choices: ["Confirming N_Ed = N₀", "Finding M_Rd at that N_Ed and confirming M_Ed/M_Rd ≤ 1", "Ignoring the axial load", "Testing the column in the lab"], answer: 1, points: 20, explanation: "The check finds the moment capacity M_Rd at the given axial load and reports the utilisation util = M_Ed/M_Rd; the point is inside the envelope when util ≤ 1." },
      { id: "rcc-biaxial", topic: "codes-and-sections", prompt: "A 300 × 500 mm BS 8110 column carries N_Ed = 981.69 kN, M_Edx = 200 kN·m and M_Edy = 100 kN·m. With β = 0.748, h′ = 450 mm and b′ = 250 mm, the equivalent uniaxial moment M′ is:", choices: ["334.68 kN·m", "300.00 kN·m", "356.88 kN·m", "200.00 kN·m"], answer: 0, points: 20, explanation: "M_x/h′ = 200/450 = 0.444 ≥ M_y/b′ = 100/250 = 0.400, so the x-axis governs (eq 40): M_x′ = 200 + 0.748·(450/250)·100 = 334.68 kN·m, checked against M_Rx = 356.88 kN·m at util 0.938." },
      { id: "rcc-n0-num", topic: "anchor-points", core: true, prompt: "A 400 × 400 mm column (f_cu = 25 MPa) carries A_s = 1,600 mm² of steel (f_y = 460 MPa). What is its BS 8110 squash load N₀?", choices: ["3,294 kN", "2,653 kN", "640 kN", "3,824 kN"], answer: 0, points: 20, explanation: "N₀ = 0.67·f_cu·A_c + 0.87·f_y·A_s = 0.67×25×158,400 + 0.87×460×1,600 = 2,653 + 640 = 3,294 kN. (A_c excludes the steel.)" },
      { id: "rcc-nbal-num", topic: "anchor-points", core: true, prompt: "A column has d = 350 mm and steel with f_y = 460 MPa (yield strain 0.002). What is the balanced neutral-axis depth x_bal?", choices: ["223 mm", "175 mm", "350 mm", "111 mm"], answer: 0, points: 20, explanation: "x_bal = d·0.0035/(0.0035 + 0.002) = 350×0.636 = 223 mm — the depth where the extreme steel yields exactly as the concrete crushes." },
      { id: "rcc-mprime-num", topic: "codes-and-sections", prompt: "A biaxial column has M_Edx = 150 kN·m, M_Edy = 80 kN·m, β = 0.8 and h′/b′ = 1.5. What is the equivalent uniaxial moment M′?", choices: ["246 kN·m", "150 kN·m", "230 kN·m", "270 kN·m"], answer: 0, points: 20, explanation: "M′ = M_Edx + β·(h′/b′)·M_Edy = 150 + 0.8×1.5×80 = 246 kN·m — the y-moment folded into an equivalent x-moment, checked against M_Rx." },
      { id: "rcc-util-num", topic: "codes-and-sections", prompt: "At the demand axial load, the section's moment resistance is M_Rd = 300 kN·m and the demand is M_Ed = 250 kN·m. What is the utilisation?", choices: ["0.83 — passes", "1.20 — fails", "0.50 — passes", "1.00 — at the limit"], answer: 0, points: 20, explanation: "Utilisation = M_Ed/M_Rd = 250/300 = 0.83 ≤ 1 — the demand pair sits inside the interaction envelope." },
      { id: "rcc-phi-num", topic: "codes-and-sections", prompt: "An ACI tied column has nominal axial strength P_n = 2,000 kN and is compression-controlled (φ = 0.65). What is its design strength φ·P_n?", choices: ["1,300 kN", "2,000 kN", "1,800 kN", "1,000 kN"], answer: 0, points: 20, explanation: "φ·P_n = 0.65×2,000 = 1,300 kN — the 0.65 factor is the price of a brittle, compression-controlled failure." },
      { id: "rcc-ec2-block", topic: "codes-and-sections", prompt: "EC2 (f_ck ≤ 50 MPa) uses λ = 0.8 for the rectangular stress block. If the neutral-axis depth is x = 200 mm, how deep is the block?", choices: ["160 mm", "200 mm", "250 mm", "100 mm"], answer: 0, points: 20, explanation: "Block depth = λ·x = 0.8×200 = 160 mm — the equivalent rectangle is shallower than the true parabolic zone but carries the same resultant." },
      { id: "rcc-min-steel", topic: "anchor-points", prompt: "BS 8110 requires at least 0.4% longitudinal steel in a column. For a 400 × 400 mm column, what is A_s,min?", choices: ["640 mm²", "1,600 mm²", "400 mm²", "800 mm²"], answer: 0, points: 20, explanation: "A_s,min = 0.004×400×400 = 640 mm² — e.g. 4T16 (804 mm²) satisfies it; less steel than this and the column is not a reinforced column." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "traverse-surveying",
    title: "Traverse surveying and adjustment",
    level: "Intermediate",
    domain: "Surveying",
    curriculumLevel: 200,
    prerequisites: ["levelling-reduction"],
    icon: "folder",
    summary: "Measure a closed traverse loop, calculate closure error, apply the Bowditch correction, and compute coordinates — verified against the engine.",
    outcomes: ["Understand closed-loop traverse methodology", "Calculate and distribute closure error", "Compute final coordinates and enclosed area"],
    lessons: [
      {
        id: "traverse-closure",
        title: "Closed traverse and closure error",
        minutes: 10,
        summary: "Measure whole-circle bearings and lengths around a closed loop; identify why the loop does not close perfectly.",
        objectives: ["Explain the sources of traverse error", "Calculate linear closure from the raw latitudes and departures"],
        blocks: [
          { kind: "prose", text: "A **closed traverse** returns to its starting point. In theory, the sum of interior angles should equal (n−2)×180°, and the sum of (east, north) components should be zero. In practice, measurement errors cause small **closure errors** in both angle and position." },
          { kind: "math", latex: "\\text{Angular misclosure} = \\sum \\text{angles} - (n-2)\\times 180°", caption: "The sum of interior angles should equal this geometric total. This is theory: the calculator below takes whole-circle bearings, not observed angles, so it performs no angular-closure check." },
          { kind: "math", latex: "\\text{Linear misclosure} = \\sqrt{(\\Sigma E)^2 + (\\Sigma N)^2}", caption: "East and north components should each sum to zero; their residuals define the closing error. The calculator derives each leg's latitude ΔN = L·cos θ and departure ΔE = L·sin θ from its bearing and length." },
          { kind: "callout", tone: "note", title: "Acceptable tolerances", text: "There is no universal tolerance. A project states its own minimum relative precision (for example 1:5000 for control work); the calculator judges the RAW closure against the limit you enter and withholds the adjustment when it fails. Angular limits, where a project states them, are checked against observed angles — not by this calculator, which takes bearings." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The traverse result shows the raw latitudes and departures, the linear misclosure and the relative precision. With no project limit supplied, no acceptance assessment is shown — enter a limit to judge the raw closure before any adjustment." },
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
          { kind: "callout", tone: "define", title: "Transit rule", text: "The transit rule corrects based on the latitude and departure (projected coordinates) rather than measured length. It assumes the angles are markedly more precise than the distances, so the error lives in the distances. It is theory here: this calculator implements the Bowditch rule only." },
          { kind: "prose", text: "After corrections are applied, coordinates are recomputed from the adjusted leg lengths and angles, ensuring the loop closes exactly. When the raw closure fails the project limit, the adjustment is withheld instead — no adjusted coordinates or area are presented as accepted output." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The Bowditch result shows the corrections applied to each leg and the final adjusted coordinates — per leg, raw latitude/departure, correction, adjusted components and the station reached." },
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
          { kind: "prose", text: "The final report includes a coordinate table (latitudes, departures, cumulative northing/easting) and the enclosed area, ready for mapping or further design. The area is computed from coordinates translated to the start station, so a large coordinate origin does not distort it. When the adjustment is withheld, no area is reported — there is no accepted closed polygon to measure." },
          { kind: "worked", example: TRAVERSE_BOWDITCH_EXAMPLE, note: "The traverse result includes the full coordinate table and computed area, cross-checkable by hand — whenever the adjustment is performed." },
        ],
      },
      TRAVERSE_FIELD_LESSON,
    ],
    quiz: [
      ...TRAVERSE_FIELD_QUIZ,
      { id: "ts-closure", topic: "traverse-closure", core: true, prompt: "A closed traverse's interior angles should sum to:", choices: ["180°", "360°", "(n−2)×180°", "(n+2)×180°"], answer: 2, points: 20, explanation: "For an n-sided polygon, the sum of interior angles is (n−2)×180°." },
      { id: "ts-linear", topic: "traverse-closure", prompt: "Linear misclosure is computed from:", choices: ["The sum of all measured distances", "The east and north components that fail to sum to zero", "The bearing differences", "The angular misclosure"], answer: 1, points: 20, explanation: "In a closed traverse, Σ East should be 0 and Σ North should be 0; their residuals define linear misclosure." },
      { id: "ts-bowditch", topic: "bowditch-adjustment", core: true, prompt: "Bowditch rule corrects each leg proportionally to:", choices: ["Its bearing", "Its length (as a fraction of total perimeter)", "The azimuth", "The latitude only"], answer: 1, points: 20, explanation: "Bowditch assumes errors are random; correction to each leg = −(leg length / total perimeter) × total misclosure — opposite in sign to the misclosure, so the adjusted traverse closes." },
      { id: "ts-transit", topic: "bowditch-adjustment", prompt: "The transit rule is preferred when:", choices: ["Distances are suspect", "Angles are suspect (systematic directional bias)", "No closure is expected", "The traverse is extremely short"], answer: 0, points: 20, explanation: "Transit rule corrects latitude/departure in proportion to |latitude| / |departure| themselves, leaving bearings nearly unaltered — the right model when angles were measured more precisely than distances (distances suspect, e.g. theodolite angles with taped sides); use Bowditch when angles and distances are comparably precise." },
      { id: "ts-shoelace", topic: "coordinates-area", core: true, prompt: "The shoelace formula computes area from:", choices: ["Only the perimeter", "Only the coordinates", "The sum of all angles", "The distances alone"], answer: 1, points: 20, explanation: "Area = 0.5 × |Σ(E_i·N_{i+1} − E_{i+1}·N_i)| — a coordinate-based calculation." },
      { id: "ts-sign", topic: "coordinates-area", prompt: "If a traverse is traversed clockwise, the shoelace formula — using the course's sum Σ(E_i·N_{i+1} − E_{i+1}·N_i) — gives:", choices: ["Positive area", "Negative area (take absolute value for final result)", "Zero area", "Undefined"], answer: 1, points: 20, explanation: "Sign depends on traversal direction; always use the absolute value for the final enclosed area." },
      { id: "trav-angles-num", topic: "traverse-closure", core: true, prompt: "A 5-sided closed traverse: what should its interior angles sum to?", choices: ["540°", "360°", "720°", "900°"], answer: 0, points: 20, explanation: "Σ interior = (n−2)×180° = 3×180° = 540° for a pentagon." },
      { id: "trav-misc-num", topic: "traverse-closure", core: true, prompt: "A closed traverse's interior angles sum to 539°58′. The traverse has 5 sides. What is the angular misclosure?", choices: ["2′ (measured 2′ short)", "2°", "22′", "0′"], answer: 0, points: 20, explanation: "Expected (5−2)×180° = 540°00′; measured 539°58′ — 2′ short. The correction (+2′) is distributed, usually equally per angle." },
      { id: "trav-linear-num", topic: "traverse-closure", prompt: "A traverse's departures fail to close by ΣΔE = +0.12 m and ΣΔN = −0.09 m. What is the linear misclosure?", choices: ["0.15 m", "0.21 m", "0.03 m", "0.12 m"], answer: 0, points: 20, explanation: "e = √(0.12² + 0.09²) = √0.0225 = 0.15 m — the 3-4-5 triangle, scaled." },
      { id: "trav-precision-num", topic: "traverse-closure", core: true, prompt: "A traverse closes with misclosure 0.15 m over a perimeter of 750 m. What is its relative precision?", choices: ["1:5000", "1:500", "1:50,000", "1:750"], answer: 0, points: 20, explanation: "Precision = e/P = 0.15/750 = 1/5000 — written 1:5000, the usual acceptance line for control work." },
      { id: "trav-bowditch-num", topic: "bowditch-adjustment", prompt: "ΣΔE = +0.12 m over a 600 m perimeter. What Bowditch correction goes on a 150 m leg's departure?", choices: ["−0.03 m", "+0.03 m", "−0.12 m", "−0.06 m"], answer: 0, points: 20, explanation: "Correction = −ΣΔE×(L/P) = −0.12×(150/600) = −0.03 m — a quarter of the error, because the leg is a quarter of the perimeter. The minus sign pulls the loop shut." },
      { id: "trav-shoelace-num", topic: "coordinates-area", prompt: "A square traverse has corners (0,0), (100,0), (100,100), (0,100). What is its enclosed area by the shoelace formula?", choices: ["10,000 m²", "40,000 m²", "5,000 m²", "20,000 m²"], answer: 0, points: 20, explanation: "Σ(E_i·N_{i+1} − E_{i+1}·N_i) = 20,000; half of it is the area: 10,000 m² — one hectare, as expected for 100×100 m." },
      { id: "trav-coord-num", topic: "coordinates-area", prompt: "From station (100, 200), a leg of 50 m runs on a whole-circle bearing of 90° (due east). What are the new coordinates?", choices: ["(150, 200)", "(100, 250)", "(150, 250)", "(50, 200)"], answer: 0, points: 20, explanation: "ΔE = 50·sin90° = 50, ΔN = 50·cos90° = 0, so the new station is (150, 200)." },
      { id: "trav-bearing-num", topic: "traverse-closure", prompt: "A leg runs on a whole-circle bearing of 135°. What are the signs of its departure ΔE and latitude ΔN?", choices: ["ΔE +, ΔN −", "ΔE −, ΔN +", "Both +", "Both −"], answer: 0, points: 20, explanation: "135° is south-east: sin135° is positive (east) and cos135° is negative (south) — ΔE +, ΔN −." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "horizontal-vertical-alignment",
    title: "Horizontal and vertical alignment",
    level: "Intermediate",
    domain: "Transportation",
    curriculumLevel: 300,
    prerequisites: ["traverse-surveying"],
    icon: "arrow-right",
    summary: "Design circular curves for horizontal alignment and parabolic curves for vertical alignment — verified against the engine.",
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
          { kind: "callout", tone: "note", title: "Superelevation", text: "Steeper curves and higher speeds require superelevation (banking) to help vehicles stay on the curve. AASHTO sets e_max between 4% and 12% depending on climate and area type (commonly 6–8%); the design e_max is a project input to the e + f balance." },
          { kind: "worked", example: CIRCULAR_CURVE_EXAMPLE, note: "The circular-curve result shows the curve parameters, setout angles, and staking table for field implementation." },
        ],
      },
      {
        id: "superelevation-radius",
        title: "Super-elevation and minimum radius",
        minutes: 12,
        summary: "Balance super-elevation and side friction to set the minimum radius, the required banking, the safe speed, or the friction demand — the point-mass model behind every horizontal curve.",
        objectives: [
          "Write the point-mass balance e + f = V²/(KR) and know the metric/US constant K",
          "Solve for whichever quantity is unknown: radius, super-elevation, safe speed, or side-friction demand",
          "Read the minimum radius R_min and the no-super-elevation radius R_nc off the design chart",
        ],
        blocks: [
          { kind: "prose", text: "The circular-curve geometry from the last lesson tells you *where* the road goes; it does not tell you whether a car can hold the lane at speed. That is set by a force balance. A vehicle rounding a curve of radius R at speed V needs a centripetal force V²/R toward the centre. Two things supply it: the **super-elevation** e — the transverse tilt (banking) of the pavement — and the **side friction** f mobilised between tyre and road." },
          { kind: "math", latex: "e + f = \\dfrac{V^2}{g\\,R} \\;\\Longrightarrow\\; e + f = \\dfrac{V^2}{K\\,R}", caption: "Point-mass balance on a banked curve. Folding g and the unit conversions into one constant: K = 127 for V in km/h and R in m (metric); K = 15 for V in mph and R in ft (US customary)." },
          { kind: "callout", tone: "define", title: "Side-friction factor f (not the tyre μ)", text: "f is not the physical tyre–pavement friction. It is the small, comfortable portion of it that AASHTO permits a designer to lean on — it falls with speed, from roughly 0.17 at 30 km/h to about 0.11 at 120 km/h. Leave f_max blank and the engine interpolates the AASHTO table for your speed; supply it and the engine uses your value." },
          { kind: "prose", text: "That single equation answers **four different design questions** depending on which quantity you leave unknown. The engine solves for whichever one you pick: (1) the **minimum radius** for a chosen speed, (2) the **super-elevation** a given radius requires, (3) the **safe speed** of an existing curve, and (4) the **side-friction demand** — how hard friction is working on a curve you already have." },
          { kind: "heading", text: "Minimum radius" },
          { kind: "prose", text: "The sharpest (smallest-radius) curve a design speed allows uses up *both* the maximum banking e_max the standard permits and the maximum side friction f_max. A gentler, larger radius exists — R_nc — beyond which the curve needs no super-elevation on a flat pavement (e = 0); with a normal 2% adverse crown the radius is larger still." },
          { kind: "math", latex: "R_{\\min} = \\dfrac{V^2}{K\\,(e_{\\max} + f_{\\max})}, \\qquad R_{nc} = \\dfrac{V^2}{K\\,f_{\\max}}", caption: "Minimum radius spends the full super-elevation and side-friction budget; R_nc = V²/(K·f_max) is the largest radius that needs no super-elevation on a flat pavement (e = 0). With a normal 2% adverse crown the radius is larger, V²/(K·(f_max − 0.02)); the engine and this lesson use the flat-pavement (e = 0) definition." },
          { kind: "worked", example: HORIZONTAL_CURVE_EXAMPLE, note: "The horizontal_curve result designs a 80 km/h curve with e_max = 0.07 and f_max = 0.15 (K = 127): R_min = 6400 / (127 × 0.22) = 229.06 m, the no-super-elevation radius R_nc = 6400 / (127 × 0.15) = 335.96 m, and the design super-elevation e_design = 0.07 — every value cross-checkable from its worked steps." },
          { kind: "figure", title: "Required super-elevation versus radius", caption: "As R shrinks the required e climbs; where it would exceed the e_max ceiling the curve is infeasible without a sharper standard. The R_min and R_nc markers bracket the design: below R_min the curve cannot be built at 80 km/h, above R_nc it needs no super-elevation.", plot: HORIZONTAL_CURVE_EXAMPLE.plot as PlotSpec },
          { kind: "callout", tone: "warn", title: "This sets the envelope, not the set-out", text: "Solving e + f = V²/(KR) fixes the radius-and-banking envelope; it does not stake the curve. Combine R with the deflection Δ and the tangent/arc/chord geometry from the circular-curve lesson to lay it out, and ramp the super-elevation in over a runoff length (next lesson) so the banking is never applied abruptly." },
        ],
      },
      {
        id: "vertical-curves-sight",
        title: "Vertical curves and sight distance",
        minutes: 11,
        summary: "Design parabolic vertical curves that meet sight-distance and comfort criteria.",
        objectives: ["Relate curve length to grade change and sight distance", "Check stopping and passing sight distances"],
        blocks: [
          { kind: "prose", text: "A **vertical curve** is a parabola that smoothly connects two grades. Its length is L = K·Δg, where K is the length per percent of grade change and Δg is the grade change in percent; K is chosen so that drivers can see far enough to stop safely, with different formulas for crest and sag curves." },
          { kind: "math", latex: "L = \\dfrac{A\\,S^2}{658}, \\quad K = \\dfrac{S^2}{658} \\;\\; (S < L)", caption: "Crest curve, sight distance S shorter than the curve length L (eye height H = 1.08 m, object height h = 0.60 m). If S > L, use L = 2S − 658/A instead." },
          {
            kind: "math",
            latex: "L = \\dfrac{A\\,S^2}{120 + 3.5S}, \\quad K = \\dfrac{S^2}{120 + 3.5S} \\;\\; (S < L)",
            caption: "Sag curve, sight distance S shorter than the curve length L (headlight sight distance). If S > L, use L = 2S − (120 + 3.5S)/A instead." },
          { kind: "callout", tone: "warn", title: "Minimum sight distance", text: "Stopping sight distance must be checked first; passing sight distance (where applicable) is much longer. Inadequate length on a **crest** blocks sight lines; on a **sag** the controls are headlight range, comfort and drainage." },
          { kind: "worked", example: VERTICAL_CURVE_EXAMPLE, note: "The vertical-curve result sets out the parabola (elevations, turning point, K = L/A). It does **not** check sight distance or the AASHTO minimum K — compare the geometric K against the sight-distance K in the table separately." },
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
          { kind: "callout", tone: "note", title: "Superelevation runoff", text: "The banking (superelevation) is ramped along the spiral length, increasing gradually from 0 on the tangent to full value on the circular curve. Runoff length is set by the relative gradient (AASHTO: 1:200 maximum for the design speed) — the banking is ramped over that length, never applied abruptly." },
          { kind: "prose", text: "Modern road standards often require spirals for safety and rider comfort; older standards sometimes omit them for simple low-speed curves." },
          { kind: "worked", example: CIRCULAR_CURVE_EXAMPLE, note: "The result shows both the circular curve and any spiral transitions, with superelevation ramping shown along the alignment." },
        ],
      },
    ],
    quiz: [
      { id: "hva-tangent", topic: "circular-curves", core: true, prompt: "The tangent length T of a circular curve is:", choices: ["R × Δ", "R × tan(Δ/2)", "R × sin(Δ/2)", "R × Δ/180"], answer: 1, points: 20, explanation: "T is the distance from the deflection point (intersection of tangents) to the curve start, equal to R·tan(Δ/2)." },
      { id: "hva-arc", topic: "circular-curves", prompt: "For R = 500 m and Δ = 30°, the arc length L is approximately:", choices: ["262 m", "134 m", "866 m", "15 m"], answer: 0, points: 20, explanation: "L = π·R·Δ/180° = π·500·30/180 ≈ 262 m." },
      { id: "hva-balance", topic: "superelevation-radius", core: true, prompt: "On a banked highway curve, the centripetal demand V²/R is balanced by:", choices: ["Super-elevation alone", "Side friction alone", "Super-elevation plus side friction (e + f = V²/KR)", "The vertical-curve length"], answer: 2, points: 20, explanation: "Both the pavement tilt e and the mobilised side friction f share the load: e + f = V²/(KR), with V in km/h and R in metres (K = 127)." },
      { id: "hva-rmin", topic: "superelevation-radius", prompt: "For V = 80 km/h, e_max = 0.07 and f_max = 0.15 (K = 127), the minimum radius is about:", choices: ["229 m", "336 m", "127 m", "500 m"], answer: 0, points: 20, explanation: "R_min = V²/(K(e_max+f_max)) = 6400/(127×0.22) = 6400/27.94 ≈ 229 m." },
      { id: "hva-rnc", topic: "superelevation-radius", prompt: "The no-super-elevation (normal-crown) radius R_nc is the:", choices: ["Smallest radius the speed allows", "Largest radius that still needs more banking than a normal crown", "Radius where friction is zero", "Radius of the spiral"], answer: 1, points: 20, explanation: "R_nc = V²/(K·f_max): above it, side friction alone carries the curve at a normal crown, taking the normal crown as e = 0; below it, super-elevation is required." },
      { id: "hva-vcurve", topic: "vertical-curves-sight", core: true, prompt: "A vertical curve's length is primarily driven by:", choices: ["The speed limit", "The required sight distance", "The time of day", "The season"], answer: 1, points: 20, explanation: "Sight distance determines the minimum curve length to ensure drivers can see obstacles and stop safely." },
      { id: "hva-ssd", topic: "vertical-curves-sight", prompt: "Stopping sight distance must be checked on:", choices: ["Horizontal curves only", "Vertical curves only", "Both horizontal and vertical curves", "Neither"], answer: 2, points: 20, explanation: "Both curve types must meet sight-distance requirements: on a horizontal curve the check is the lateral sight clearance to obstructions inside the curve; on a vertical curve it is the curve length. Superelevation governs vehicle stability on the curve, not sight distance." },
      { id: "hva-spiral", topic: "spiral-superelevation", core: true, prompt: "A spiral transition is used to:", choices: ["Reduce cost", "Gradually increase curvature and avoid sudden lateral acceleration", "Increase speed", "Eliminate superelevation"], answer: 1, points: 20, explanation: "A spiral gradually transitions from zero curvature (tangent) to full circular curvature, providing comfort and safety." },
      { id: "hva-super", topic: "spiral-superelevation", prompt: "Superelevation is ramped along the spiral to avoid:", choices: ["Vertical curves", "Sudden changes in lateral acceleration", "Horizontal visibility", "Pavement width"], answer: 1, points: 20, explanation: "The rate of superelevation change is limited by the relative gradient (AASHTO: 1:200 maximum for the design speed) to keep centrifugal effects smooth and safe." },
      { id: "hva-tangent-num", topic: "circular-curves", core: true, prompt: "A circular curve has R = 500 m and deflection angle Δ = 30°. What is the tangent length T?", choices: ["134 m", "262 m", "289 m", "268 m"], answer: 0, points: 20, explanation: "T = R·tan(Δ/2) = 500×tan15° = 500×0.268 = 134 m — the distance from the intersection point back to the start of the curve." },
      { id: "hva-chord-num", topic: "circular-curves", prompt: "For the same curve (R = 500 m, Δ = 30°), what is the long chord LC?", choices: ["259 m", "262 m", "134 m", "500 m"], answer: 0, points: 20, explanation: "LC = 2R·sin(Δ/2) = 1000×sin15° = 259 m — slightly shorter than the 262 m arc, as a chord must be." },
      { id: "hva-rmin-num", topic: "superelevation-radius", core: true, prompt: "For V = 100 km/h, e_max = 0.07 and f_max = 0.15 (K = 127), what is the minimum radius?", choices: ["358 m", "229 m", "500 m", "716 m"], answer: 0, points: 20, explanation: "R_min = V²/(K(e+f)) = 100²/(127×0.22) = 358 m. (At 80 km/h the same road needs only 229 m — speed is squared.)" },
      { id: "hva-e-num", topic: "superelevation-radius", prompt: "V = 100 km/h, R = 300 m, f = 0.10 (K = 127). What superelevation is needed?", choices: ["0.16", "0.26", "0.06", "0.36"], answer: 0, points: 20, explanation: "e = V²/(K·R) − f = 10,000/(127×300) − 0.10 = 0.262 − 0.10 = 0.16 — 16% banking, above the usual 7% maximum, so this radius is too tight for 100 km/h." },
      { id: "hva-e-neg", topic: "superelevation-radius", prompt: "The superelevation calculation gives e = −0.024. What does that mean?", choices: ["No superelevation is needed — the normal crown suffices", "The curve is impossible to build", "Use e = 0.024 banked the other way", "Double the radius"], answer: 0, points: 20, explanation: "A negative e means the available side friction alone covers the demand — the road keeps its normal crown and no banking is built." },
      { id: "hva-vcurve-num", topic: "vertical-curves-sight", core: true, prompt: "A crest curve joins grades of +2% and −3% (A = 5%). With a design K-value of 30 m per percent of grade, what is the curve length?", choices: ["150 m", "30 m", "5 m", "300 m"], answer: 0, points: 20, explanation: "L = K·A = 30×5 = 150 m — the K-value already packs the sight-distance requirement for the design speed." },
      { id: "hva-ssd-num", topic: "vertical-curves-sight", prompt: "Stopping sight distance: V = 80 km/h, reaction time 2.5 s, braking friction f = 0.35. What is the SSD?", choices: ["128 m", "56 m", "72 m", "200 m"], answer: 0, points: 20, explanation: "SSD = 0.278·V·t + V²/(254·f) = 55.6 + 72.0 = 128 m — reaction distance plus braking distance, both counted." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "sedimentation-settling",
    title: "Sedimentation & discrete particle settling",
    level: "Intermediate",
    domain: "Environmental",
    curriculumLevel: 400,
    prerequisites: [],
    icon: "sparkle",
    summary: "How a grit chamber, plain settling tank or primary clarifier removes discrete (Type I) particles — the terminal settling velocity from a force balance (Stokes' law, then the general drag law across the transitional and Newton regimes), the particle Reynolds number that sorts the regime, and the ideal-basin overflow rate vo = Q/A that turns settling velocity into removal — all grounded in the engine.",
    outcomes: [
      "Derive a particle's terminal settling velocity from the balance of submerged weight and drag",
      "Use the particle Reynolds number to pick the regime — Stokes, transitional or Newton — and the right drag law",
      "Apply the ideal-basin rule vo = Q/A and E = min(vs/vo, 1) to get removal efficiency",
      "Solve for whichever quantity is unknown: efficiency, settling velocity, required area, or the smallest fully-removed particle",
    ],
    lessons: [
      {
        id: "terminal-velocity",
        title: "Discrete settling and the terminal velocity",
        minutes: 10,
        summary: "Balance a particle's submerged weight against drag to get the constant terminal settling velocity — Stokes' law in the laminar range.",
        objectives: ["Set up the force balance submerged weight = drag", "Reduce it to Stokes' law vs = g(ρp−ρ)d²/18μ and confirm the regime with Re_p"],
        blocks: [
          { kind: "prose", text: "A **discrete** (Type I) particle is one that settles on its own, keeping its size and shape — it neither flocculates with its neighbours nor is hindered by them. Dropped into still water it **accelerates** until the upward **drag** grows to balance its net downward **submerged weight**; from then on it falls at a constant **terminal settling velocity** v_s. Sizing a grit chamber or a primary clarifier comes down to this one velocity." },
          { kind: "params", title: "Nomenclature", parameters: [
            { symbol: "d", name: "Particle diameter", role: "given", unit: "mm" },
            { symbol: "\\rho_p", name: "Particle (grain) density", role: "given", unit: "kg/m³" },
            { symbol: "\\rho", name: "Fluid density", role: "given", unit: "kg/m³" },
            { symbol: "\\mu", name: "Dynamic viscosity", role: "given", unit: "Pa·s" },
            { symbol: "\\nu", name: "Kinematic viscosity (μ/ρ)", role: "derived", unit: "m²/s" },
            { symbol: "C_D", name: "Drag coefficient", role: "derived", unit: "" },
            { symbol: "Re_p", name: "Particle Reynolds number", role: "derived", unit: "" },
            { symbol: "v_s", name: "Terminal settling velocity", role: "derived", unit: "mm/s" },
          ] },
          { kind: "prose", text: "The **submerged weight** of a sphere is its buoyant weight, (π/6)d³·(ρp−ρ)g. The **drag** is C_D·(½ρv_s²)·(π/4)d², the drag coefficient times the dynamic pressure times the frontal area. Setting them equal and solving for the velocity gives the general settling law — valid in every regime once C_D is known." },
          { kind: "math", latex: "\\underbrace{\\tfrac{\\pi}{6}d^3(\\rho_p-\\rho)g}_{\\text{submerged weight}} = \\underbrace{C_D\\,\\tfrac12\\rho v_s^2\\,\\tfrac{\\pi}{4}d^2}_{\\text{drag}} \\;\\Rightarrow\\; v_s = \\sqrt{\\dfrac{4\\,g\\,(\\rho_p-\\rho)\\,d}{3\\,C_D\\,\\rho}}", caption: "Force balance on a settling sphere and the general terminal-velocity law." },
          { kind: "prose", text: "In the **laminar** range the drag coefficient is simply C_D = 24/Re_p, and substituting it collapses the general law to a closed form independent of velocity — **Stokes' law**. It is the workhorse for the fine particles (silts and very fine sands, d ≲ 0.1 mm) that dominate plain sedimentation — grit and coarse sand fall outside Stokes (Re_p > 1) and need the general drag law." },
          { kind: "math", latex: "C_D = \\dfrac{24}{Re_p} \\;\\Rightarrow\\; v_s = \\dfrac{g\\,(\\rho_p-\\rho)\\,d^2}{18\\,\\mu}, \\qquad Re_p = \\dfrac{v_s\\,d}{\\nu}", caption: "Stokes' law (laminar, Re_p ≤ 1) and the particle Reynolds number that must confirm it." },
          { kind: "callout", tone: "warn", title: "Always check Re_p", text: "Stokes' law assumes creeping (laminar) flow around the particle, Re_p ≤ 1. Compute vs, then Re_p = vs·d/ν, and confirm it. For coarse sand and grit Re_p exceeds 1 and Stokes over-predicts the velocity — the general drag law is needed instead." },
          { kind: "worked", example: SEDIMENTATION_EXAMPLE, note: "The result works fine sand (ρp = 2650 kg/m³, d = 0.02 mm) settling in water at 20 °C: fluid properties from temperature (ρ = 998.2 kg/m³, μ = 1.00175×10⁻³ Pa·s), Stokes' law vs = 9.81·1651.8·(2×10⁻⁵)²/(18·1.00175×10⁻³) = 0.3595 mm/s, and Re_p = 7.16×10⁻³ ≤ 1 confirming the laminar regime — every step cross-checkable." },
          { kind: "figure", title: "Settling velocity vs particle diameter (log–log)", caption: "The engine's v_s–d sweep for fine sand in water at 20 °C: the Stokes d² slope below Re_p = 1 (≈ 0.104 mm) bending through the transitional band toward the Newton √d slope. The operating particle (0.02 mm, 0.3595 mm/s) sits on the Stokes limb; the overflow-rate cut-off vo = 40 m/d fixes the critical fully-removed size d* ≈ 0.0227 mm.", plot: SEDIMENTATION_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "drag-regimes",
        title: "The drag regimes: Stokes, transitional & Newton",
        minutes: 9,
        summary: "One general drag law spans creeping flow to turbulent wakes; the particle Reynolds number decides which regime — and whether the velocity must be iterated.",
        objectives: ["Write the general drag law C_D = 24/Re + 3/√Re + 0.34", "Explain why the transitional regime needs iteration and how the curve slopes change"],
        blocks: [
          { kind: "prose", text: "As the particle grows the flow around it stops being creeping: a wake forms and the drag coefficient stops following 24/Re. A single **general correlation** captures all three regimes — the laminar 24/Re term, a transitional √Re term, and a constant that is the turbulent floor." },
          { kind: "math", latex: "C_D = \\dfrac{24}{Re_p} + \\dfrac{3}{\\sqrt{Re_p}} + 0.34", caption: "The general drag law: Stokes (first term) → transitional (all three) → Newton (the constant 0.34)." },
          { kind: "prose", text: "Three regimes follow from the particle Reynolds number. In **Stokes** flow (Re_p ≤ 1) the 24/Re term dominates and vs ∝ d² — the steep limb of the curve. In the **Newton** range (Re_p ≥ 1000) C_D → 0.34 is nearly constant and vs ∝ √d — the shallow limb. Between them (**transitional**, 1 < Re_p < 1000) all three terms matter." },
          { kind: "callout", tone: "warn", title: "Why the transitional regime is implicit", text: "C_D depends on Re_p, and Re_p depends on the very velocity vs you are solving for. Outside Stokes there is no closed form: the engine iterates — guess vs, get Re_p, get C_D, recompute vs — until it converges. The worked steps show each iteration." },
          { kind: "math", latex: "v_s = \\sqrt{\\dfrac{4\\,g\\,(\\rho_p-\\rho)\\,d}{3\\,C_D(Re_p)\\,\\rho}} \\quad\\text{(iterate: } v_s \\to Re_p \\to C_D \\to v_s\\text{)}", caption: "In the transitional and Newton regimes the settling velocity is found by fixed-point iteration." },
          { kind: "callout", tone: "note", title: "Reading the log–log curve", text: "On log–log axes vs = k·d² plots as a straight line of slope 2 (Stokes) and vs = k·√d as a line of slope ½ (Newton). The full curve is the smooth bend between them — the settling-velocity chart every basin design reads its operating point off." },
        ],
      },
      {
        id: "ideal-basin",
        title: "The ideal basin: overflow rate, removal & the unknown",
        minutes: 10,
        summary: "Turn settling velocity into removal with the surface overflow rate vo = Q/A, then solve for whichever quantity the design leaves unknown.",
        objectives: ["Show that the overflow rate vo = Q/A is a critical settling velocity independent of depth", "Apply E = min(vs/vo, 1) and invert it to size a basin or find the smallest removed particle"],
        blocks: [
          { kind: "prose", text: "In an **ideal horizontal-flow basin** (uniform flow, no short-circuiting, no resuspension) a particle is carried along at the flow velocity while it settles at v_s. Follow the geometry through and the slowest particle that still reaches the floor by the outlet has a settling velocity equal to the **surface overflow rate** — the flow divided by the *plan* area, remarkably **independent of depth**." },
          { kind: "math", latex: "v_o = \\dfrac{Q}{A}", caption: "Surface overflow rate (surface loading rate) — the critical settling velocity of the ideal basin. Depth does not appear." },
          { kind: "prose", text: "Removal follows at once. A particle with **v_s ≥ v_o** settles fast enough to be **completely removed** wherever it enters; a slower one is removed only in the fraction of the depth it can fall in the detention time, v_s/v_o. That is the **ideal-basin removal rule**." },
          { kind: "math", latex: "E = \\min\\!\\left(\\dfrac{v_s}{v_o},\\,1\\right)\\times 100\\%, \\qquad t_d = \\dfrac{V}{Q} = \\dfrac{A\\,H}{Q}", caption: "Removal efficiency and the detention (retention) time — the depth reappears only in the time, not the removal." },
          { kind: "callout", tone: "note", title: "Solving for the unknown", text: "One relationship, four questions. Given a particle and a basin → the removal E. Given a particle only → its v_s. Need to fully remove a design particle → set vo = vs and get the area A = Q/vs. Given a basin → invert the settling law at vs = vo for the smallest fully-removed diameter d*. The engine answers whichever the design leaves unknown." },
          { kind: "prose", text: "For the flagship basin — Q = 8000 m³/d over A = 200 m² — the overflow rate is v_o = 40 m/d. The 0.02 mm sand settles at v_s = 31.06 m/d (0.3595 mm/s), slower than v_o, so it is only partially removed: E = 31.06/40 = **77.66 %**, with a detention time t_d = 200·3/8000 = 1.8 h. A particle would need d* ≈ 0.0227 mm to be caught completely." },
        ],
      },
    ],
    quiz: [
      { id: "sed-balance", topic: "terminal-velocity", core: true, prompt: "A discrete particle reaches its terminal settling velocity when:", choices: ["It touches the basin floor", "The upward drag balances the net (submerged) weight", "The flow becomes turbulent", "The Reynolds number reaches 1000"], answer: 1, points: 20, explanation: "The particle accelerates until drag grows to equal the submerged weight; from then on it falls at a constant terminal velocity." },
      { id: "sed-stokes", topic: "terminal-velocity", core: true, mathChoices: true, prompt: "Stokes' law for the terminal settling velocity (laminar range) is:", choices: ["v_s = \\dfrac{g(\\rho_p-\\rho)d^2}{18\\mu}", "v_s = \\dfrac{18\\mu}{g(\\rho_p-\\rho)d^2}", "v_s = \\dfrac{g(\\rho_p-\\rho)d}{18\\mu}", "v_s = \\dfrac{g\\rho d^2}{18\\mu}"], answer: 0, points: 20, explanation: "Substituting C_D = 24/Re_p into the force balance gives vs = g(ρp−ρ)d²/18μ — proportional to d² and to the density difference." },
      { id: "sed-reynolds", topic: "terminal-velocity", prompt: "Stokes' law is valid only when the particle Reynolds number Re_p is:", choices: ["≥ 1000", "Between 1 and 1000", "≤ 1 (creeping/laminar flow)", "Exactly 24"], answer: 2, points: 20, explanation: "Stokes assumes creeping laminar flow, Re_p ≤ 1. Always compute vs then Re_p = vs·d/ν to confirm it." },
      { id: "sed-dragregimes", topic: "drag-regimes", core: true, prompt: "In the general drag law C_D = 24/Re + 3/√Re + 0.34, the constant 0.34 represents:", choices: ["The laminar (Stokes) term", "The turbulent (Newton) floor", "The buoyancy correction", "The overflow rate"], answer: 1, points: 20, explanation: "At high Re_p the first two terms vanish and C_D → 0.34, the constant Newton floor of this correlation." },
      { id: "sed-iterate", topic: "drag-regimes", prompt: "In the transitional regime the settling velocity must be found by iteration because:", choices: ["The particle is not spherical", "C_D depends on Re_p, which depends on the velocity being solved for", "The fluid density is unknown", "Stokes' law has no solution"], answer: 1, points: 20, explanation: "Outside Stokes, C_D and Re_p each depend on vs, so there is no closed form — the engine iterates vs → Re_p → C_D → vs to convergence." },
      { id: "sed-overflow", topic: "ideal-basin", core: true, mathChoices: true, prompt: "The surface overflow rate of an ideal sedimentation basin is:", choices: ["v_o = \\dfrac{Q}{A}", "v_o = \\dfrac{Q}{V}", "v_o = Q\\,A", "v_o = \\dfrac{A}{Q}"], answer: 0, points: 20, explanation: "vo = Q/A, the flow over the plan (surface) area — a critical settling velocity that is independent of the basin depth." },
      { id: "sed-removal", topic: "ideal-basin", core: true, prompt: "A discrete particle with settling velocity vs < vo in an ideal basin is:", choices: ["Completely removed", "Not removed at all", "Removed in the fraction vs/vo", "Removed only if the basin is deeper"], answer: 2, points: 20, explanation: "Particles with vs ≥ vo are fully removed; slower ones are removed in the fraction vs/vo — and depth does not change this, only the detention time." },
      { id: "sed-depth", topic: "ideal-basin", prompt: "In the ideal-basin model, the removal efficiency of a discrete particle depends on the basin depth:", choices: ["Yes, deeper basins remove more", "No — removal depends on Q/A, not depth; depth sets only the detention time", "Only in the Newton regime", "Only for flocculating particles"], answer: 1, points: 20, explanation: "Overflow rate vo = Q/A has no depth term, so removal is depth-independent for Type I settling; depth appears only in the detention time td = A·H/Q." },
      { id: "sed-stokes-num", topic: "terminal-velocity", core: true, prompt: "A sand grain (d = 0.2 mm, ρ_p = 2650 kg/m³) settles in water (ρ = 1000 kg/m³, μ = 0.001 Pa·s). What is its Stokes terminal velocity?", choices: ["36 mm/s", "3.6 mm/s", "58 mm/s", "0.36 mm/s"], answer: 0, points: 20, explanation: "v_s = g(ρ_p−ρ)d²/18μ = 9.81×1650×(0.0002)²/0.018 = 0.036 m/s = 36 mm/s. Check Re_p next — Stokes only holds if it is ≤ 1." },
      { id: "sed-stokes-d2", topic: "terminal-velocity", prompt: "If a grain's diameter doubles (same density, same water), its Stokes settling velocity:", choices: ["Quadruples", "Doubles", "Halves", "Stays the same"], answer: 0, points: 20, explanation: "v_s ∝ d² in Stokes' law, so doubling d multiplies v_s by four — fine grains settle dramatically slower." },
      { id: "sed-rep-num", topic: "terminal-velocity", prompt: "A particle settles at v_s = 0.036 m/s with d = 0.2 mm in water (ν = 1.0×10⁻⁶ m²/s). What is Re_p — and does Stokes' law apply?", choices: ["7.2 — Stokes does not apply", "0.72 — Stokes applies", "72 — Stokes applies", "7.2 — Stokes applies"], answer: 0, points: 20, explanation: "Re_p = v_s·d/ν = 0.036×0.0002/10⁻⁶ = 7.2, above the Stokes limit of 1 — the flow is transitional, so the general drag law (with iteration) is needed." },
      { id: "sed-cd-stokes", topic: "drag-regimes", core: true, prompt: "At Re_p = 0.5, what is C_D from the general drag law C_D = 24/Re + 3/√Re + 0.34?", choices: ["≈ 53", "≈ 48", "≈ 0.34", "≈ 24"], answer: 0, points: 20, explanation: "C_D = 24/0.5 + 3/√0.5 + 0.34 = 48 + 4.24 + 0.34 ≈ 53 — at low Re the Stokes term dominates, but the other two still add." },
      { id: "sed-newton", topic: "drag-regimes", prompt: "In the Newton regime (Re_p above ~1000), the drag coefficient C_D is about:", choices: ["0.34 (constant)", "24/Re", "3/√Re", "1.0"], answer: 0, points: 20, explanation: "At high Re the wake dominates and C_D flattens to the constant 0.34 floor — independent of both Re and roughness." },
      { id: "sed-newton-num", topic: "drag-regimes", core: true, prompt: "A 2 mm gravel grain (ρ_p = 2650 kg/m³) settles in water in the Newton regime (C_D ≈ 0.34). What is its terminal velocity?", choices: ["0.36 m/s", "3.6 m/s", "0.036 m/s", "1.13 m/s"], answer: 0, points: 20, explanation: "v_s = √(4g(ρ_p−ρ)d/(3·C_D·ρ)) = √(4×9.81×1650×0.002/(3×0.34×1000)) = 0.36 m/s. Stokes would wrongly predict 3.6 m/s — ten times too fast." },
      { id: "sed-vo-num", topic: "ideal-basin", core: true, prompt: "A basin takes Q = 0.5 m³/s over a plan area A = 250 m². What is its surface overflow rate v_o?", choices: ["2 mm/s", "0.5 mm/s", "125 mm/s", "20 mm/s"], answer: 0, points: 20, explanation: "v_o = Q/A = 0.5/250 = 0.002 m/s = 2 mm/s — every particle settling faster than 2 mm/s is fully removed." },
      { id: "sed-removal-num", topic: "ideal-basin", prompt: "A particle settles at v_s = 1.5 mm/s in a basin with v_o = 2 mm/s. What fraction of it is removed?", choices: ["75%", "100%", "0%", "25%"], answer: 0, points: 20, explanation: "Removal = v_s/v_o = 1.5/2 = 75% — it settles slower than the overflow rate, so a quarter escapes over the weir." },
      { id: "sed-area-num", topic: "ideal-basin", prompt: "Q = 0.4 m³/s. Particles settling at v_s ≥ 1 mm/s must be fully removed. What basin area is needed?", choices: ["400 m²", "40 m²", "4,000 m²", "0.4 m²"], answer: 0, points: 20, explanation: "Full removal needs v_o ≤ 1 mm/s, so A ≥ Q/v_o = 0.4/0.001 = 400 m² — area, not depth, buys removal." },
    ],
    passPct: 70,
    status: "available",
  },
  {
    id: "levelling-reduction",
    title: "Levelling — reducing a level book",
    level: "Intermediate",
    domain: "Surveying",
    curriculumLevel: 200,
    prerequisites: [],
    icon: "activity",
    summary: "How a line of levels becomes reduced levels — the horizontal line of collimation and the backsight / intermediate / foresight readings taken from it, the two standard reductions (rise-and-fall and height of collimation), the three arithmetic checks that prove the book is self-consistent, and the misclosure-and-adjustment that closes a run onto a benchmark — every number grounded in the engine.",
    outcomes: [
      "Read a level book — datum, backsight, intermediate sight, foresight, change point — and see why each reading is where it is",
      "Reduce a full run by rise-and-fall and by height of collimation, and know why they must agree",
      "Run the three checks: ΣBS−ΣFS = last−first, ΣRise−ΣFall = last−first, and the collimation Σ-check that catches a mis-reduced intermediate sight",
      "Find the misclosure on a closed run, test it against a permissible tolerance, and distribute it so the last level closes exactly",
    ],
    lessons: [
      {
        id: "reduced-level",
        title: "The line of collimation and the reduced level",
        minutes: 10,
        summary: "A levelled telescope sweeps a horizontal plane; every staff reading is a drop from that plane, and differencing successive readings walks the reduced level along the run.",
        objectives: ["Name the readings — BS, IS, FS, change point — and the datum", "Reduce a run by the rise-and-fall method, RL_i = RL_{i-1} + rise − fall"],
        blocks: [
          { kind: "prose", text: "**Levelling** finds the height of points relative to one another. The instrument is set up and its telescope levelled, so the **line of collimation** (the line of sight) sweeps out a **horizontal plane**. A graduated **staff** held vertically on a point is read where that plane cuts it: a larger reading means the point is *lower*. Because the plane is horizontal, the **difference** between two staff readings is the difference in height between the two points — that is the whole idea." },
          { kind: "params", title: "Nomenclature", parameters: [
            { symbol: "RL", name: "Reduced level (height above datum)", role: "derived", unit: "m" },
            { symbol: "RL_0", name: "Datum reduced level (known, at BM)", role: "given", unit: "m" },
            { symbol: "BS", name: "Backsight — first reading of a set-up, on a point of known RL", role: "given", unit: "m" },
            { symbol: "IS", name: "Intermediate sight — any reading between BS and FS", role: "given", unit: "m" },
            { symbol: "FS", name: "Foresight — last reading of a set-up, before moving", role: "given", unit: "m" },
            { symbol: "\\text{CP}", name: "Change point — carries an FS (closes a set-up) and a BS (opens the next)", role: "given", unit: "" },
            { symbol: "HPC", name: "Height of plane of collimation = RL + BS", role: "derived", unit: "m" },
          ] },
          { kind: "prose", text: "A run starts on a **bench mark (BM)** of known reduced level — the **datum**. The first reading, taken back onto that known point, is the **backsight (BS)**. Readings taken forward to new points are **intermediate sights (IS)** until the last one before the instrument is moved, the **foresight (FS)**. When the sightline can reach no further the staff stays put on a **change point (CP)** while the instrument leapfrogs ahead: the same point gives an FS from the old set-up and a BS from the new one, tying the two together." },
          { kind: "prose", text: "In the **rise-and-fall** method you compare each reading with the one before it *at the same set-up*. A smaller reading means the ground rose (a **rise**); a larger reading means it fell (a **fall**). Add the rise or subtract the fall from the previous reduced level and you have the next one." },
          { kind: "math", latex: "\\text{rise/fall} = r_{i-1} - r_i \\;(>0\\ \\text{rise},\\ <0\\ \\text{fall}), \\qquad RL_i = RL_{i-1} + \\text{rise} - \\text{fall}", caption: "Rise-and-fall reduction: difference successive readings, then carry the reduced level forward." },
          { kind: "callout", tone: "note", title: "Why a change point is read twice", text: "The reduced level can only be carried across an instrument move through a point read from both set-ups. The FS closes the old set-up onto the change point; the BS on the same point re-establishes the line of collimation for the new set-up. Miss it and the two set-ups float free of each other." },
          { kind: "worked", example: LEVELLING_EXAMPLE, note: "The result reduces a two-set-up book from a datum RL of 100.000 m at BM. Rise-and-fall gives 100.500 (A), 101.000 (B), 101.200 (CP1), 101.800 (C) and 100.500 m (D); e.g. at A, BS 2.000 − IS 1.500 = +0.500 rise, so RL = 100.000 + 0.500 = 100.500 m — every step cross-checkable." },
          { kind: "figure", title: "Reduced-level profile along the run", caption: "The engine's reduced level at every station plotted against chainage: rising from the datum RL = 100.000 m at BM to 101.800 m at C then falling to 100.500 m at D. The square marks the datum, the diamond the change point CP1, open circles the intermediate sights and the filled circle the closing foresight; the dashed line is the profile after the misclosure is distributed onto the 100.480 m benchmark.", plot: LEVELLING_EXAMPLE.plot as PlotSpec },
        ],
      },
      {
        id: "collimation-checks",
        title: "Height of collimation, and the arithmetic checks",
        minutes: 10,
        summary: "The second reduction works from the height of the sightline itself; two methods that must agree, plus three checks that prove the book adds up.",
        objectives: ["Reduce a run by height of collimation, HPC = RL + BS and RL = HPC − sight", "State and apply the three arithmetic checks"],
        blocks: [
          { kind: "prose", text: "The **height of collimation (HPC)** method works from the height of the sightline. Once per set-up, add the backsight to the known reduced level of the point it was taken on: HPC = RL + BS. Then *every* point in that set-up — intermediate sights and the closing foresight alike — is simply HPC minus its own reading. It is quicker than rise-and-fall when a set-up has many intermediate sights, because you subtract from one number instead of differencing down a column." },
          { kind: "math", latex: "HPC = RL + BS \\quad(\\text{once per set-up}), \\qquad RL_i = HPC - (\\text{IS or FS})", caption: "Height-of-collimation reduction: fix the plane height per set-up, then drop every sight from it." },
          { kind: "callout", tone: "note", title: "Same levels, different bookkeeping", text: "Rise-and-fall and height of collimation are two ways of doing the same arithmetic — they return identical reduced levels at every point. They differ only in the check they carry, and in which is faster for a given book. The engine runs both and confirms they agree." },
          { kind: "prose", text: "Three **checks** prove the reduction is internally consistent. The first works for both methods: the sum of the backsights minus the sum of the foresights must equal the last reduced level minus the first. Intermediate sights never enter it — they neither open nor close a set-up." },
          { kind: "math", latex: "\\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}", caption: "The arithmetic check — the headline proof, but blind to intermediate sights." },
          { kind: "prose", text: "The **rise-and-fall check** is the same identity in that method's own terms: total rise minus total fall equals the last reduced level minus the first. The **collimation check** is the one that guards the intermediate sights the first check ignores — the sum of all reduced points equals the sum of each set-up's HPC (once per reduced point in it) minus the sum of every intermediate sight and foresight." },
          { kind: "math", latex: "\\sum\\text{Rise} - \\sum\\text{Fall} = RL_{\\text{last}} - RL_{\\text{first}}, \\qquad \\sum RL_{\\text{reduced}} = \\sum HPC\\cdot n_i - \\sum(IS + FS)", caption: "The rise/fall check and the collimation Σ-check." },
          { kind: "callout", tone: "warn", title: "Which check catches what", text: "ΣBS−ΣFS proves the set-up-to-set-up spine but says nothing about a mis-reduced intermediate sight — no BS or FS changed. Reduce an IS wrongly and only the collimation Σ-check fails. A book that passes ΣBS−ΣFS is not yet proven; run the collimation check too." },
          { kind: "prose", text: "For the worked book the two set-ups give HPC₁ = 100.000 + 2.000 = 102.000 m and, across the change point, HPC₂ = 101.200 + 1.800 = 103.000 m. All three checks agree at +0.500 m (and Σ RL(reduced) = 505.000 = 512.000 − 7.000), and both methods return the same levels — the book is self-consistent." },
        ],
      },
      {
        id: "misclosure-adjust",
        title: "Misclosure, tolerance and adjustment",
        minutes: 9,
        summary: "When a run closes on a second benchmark the computed level rarely lands exactly on it; the gap is the misclosure — test it against a tolerance, then distribute it.",
        objectives: ["Compute the misclosure against a known closing level and test it against a permissible limit", "Distribute the misclosure — by chainage or per set-up — so the last level closes exactly"],
        blocks: [
          { kind: "prose", text: "A run that starts on one bench mark and closes on another (or returns to the first) is **checked levelling**: the closing point has a *known* reduced level, so the computed value can be compared with it. The difference is the **misclosure** — the accumulated small errors of reading, refraction and collimation. It is reported in millimetres because that is the scale of what is being judged." },
          { kind: "math", latex: "e = RL_{\\text{computed}} - RL_{\\text{known}}", caption: "Misclosure — the gap between where the levels land and the known closing benchmark." },
          { kind: "prose", text: "Whether that gap is acceptable is set by a **permissible misclosure**, usually a coefficient times the square root of the run length or the number of set-ups (a common allowance is of the order of ±12√K mm for K kilometres). If |e| exceeds it, the work is rejected and re-levelled; if it is within tolerance, the small error is **distributed** back through the run." },
          { kind: "math", latex: "|e| \\le e_{\\text{allow}}, \\qquad RL_i' = RL_i - e\\cdot w_i, \\quad w_0=0,\\ w_n=1", caption: "The cumulative correction is zero at the datum and equals the negative misclosure at the closing benchmark." },
          { kind: "prose", text: "The cumulative correction weight w_i grows from zero at the start to one at the close. With a **chainage** at every station, use distance from the starting chainage divided by this run's total distance. Without distances, use completed set-ups divided by total set-ups. The final correction is −e; the datum remains fixed. The cumulative corrections are not added together. These are assumed error-sharing models, applied only after the stated closure check passes." },
          { kind: "callout", tone: "note", title: "Distance-weighted or per-set-up", text: "Give a chainage for every row and the engine weights by distance; leave them blank and it weights equally per set-up. Both are standard; distance weighting is preferred when the legs differ much in length. The choice never changes whether the run passes — only how the accepted error is shared out." },
          { kind: "prose", text: "For the worked run the computed closing level is 100.500 m against a benchmark of 100.480 m, so e = +0.020 m = +20 mm. The project's specified limit for this run is 25 mm, so it passes — note this is a looser project tolerance, not the ±12√K rule (≈ 5 mm for this 0.18 km run), under which this run would be rejected and re-levelled. Distributed by chainage (0/30/60/100/140/180 m) the correction climbs to −0.020 m at D, bringing the adjusted last level exactly onto 100.480 m." },
        ],
      },
      LEVELLING_FIELD_LESSON,
    ],
    quiz: [
      ...LEVELLING_FIELD_QUIZ,
      { id: "lvl-bs", topic: "reduced-level", core: true, prompt: "In a level book, the backsight (BS) is:", choices: ["The last reading before the instrument is moved", "The first reading of a set-up, taken on a point of known reduced level", "Any reading between the first and last", "A reading taken looking backwards down the slope"], answer: 1, points: 20, explanation: "The BS is the first reading of each set-up, taken onto a point whose RL is already known (the BM or a change point), to establish the line of collimation." },
      { id: "lvl-risefall", topic: "reduced-level", core: true, mathChoices: true, prompt: "In the rise-and-fall method the reduced level is carried forward by:", choices: ["RL_i = RL_{i-1} + \\text{rise} - \\text{fall}", "RL_i = RL_{i-1}\\times\\text{rise}", "RL_i = BS - FS", "RL_i = HPC + \\text{sight}"], answer: 0, points: 20, explanation: "Difference successive readings (rise if the reading drops, fall if it grows), then add the rise or subtract the fall from the previous RL." },
      { id: "lvl-cp", topic: "reduced-level", prompt: "A change point (CP) is read twice — once as a foresight and once as a backsight — because:", choices: ["The staff-holder made an error", "It carries the reduced level across an instrument move, closing one set-up and opening the next", "Change points are always benchmarks", "It doubles the accuracy of that reading"], answer: 1, points: 20, explanation: "The FS closes the old set-up onto the CP; the BS on the same point re-establishes the line of collimation for the new set-up, tying the two together." },
      { id: "lvl-hpc", topic: "collimation-checks", core: true, mathChoices: true, prompt: "In the height-of-collimation method, the reduced level of a point is:", choices: ["RL = HPC - (\\text{IS or FS})", "RL = HPC + BS", "RL = BS - FS", "RL = HPC\\times n"], answer: 0, points: 20, explanation: "Fix HPC = RL + BS once per set-up, then every point is HPC minus its own staff reading." },
      { id: "lvl-agree", topic: "collimation-checks", prompt: "The rise-and-fall and height-of-collimation methods:", choices: ["Give different reduced levels", "Give identical reduced levels; they differ only in the arithmetic check", "Only agree for closed runs", "Cannot both be used on one book"], answer: 1, points: 20, explanation: "They are two bookkeeping routes to the same arithmetic — the reduced levels match at every point; they carry different checks." },
      { id: "lvl-arith", topic: "collimation-checks", core: true, mathChoices: true, prompt: "The headline arithmetic check on a level book is:", choices: ["\\sum BS - \\sum FS = RL_{\\text{last}} - RL_{\\text{first}}", "\\sum BS + \\sum FS = 0", "\\sum IS = \\sum FS", "\\sum BS = \\sum FS"], answer: 0, points: 20, explanation: "The sum of backsights minus the sum of foresights must equal the change in reduced level from first to last station." },
      { id: "lvl-collcheck", topic: "collimation-checks", prompt: "A single intermediate sight is reduced wrongly in the height-of-collimation reduction. Which check will still pass?", choices: ["The collimation Σ-check", "ΣBS − ΣFS = last − first", "Both fail", "Neither exists"], answer: 1, points: 20, explanation: "ΣBS−ΣFS uses only backsights and foresights, so a bad IS leaves it unchanged; only the collimation Σ-check catches the error." },
      { id: "lvl-misclosure", topic: "misclosure-adjust", core: true, prompt: "The misclosure of a levelling run is:", choices: ["The total length levelled", "The computed closing reduced level minus the known closing reduced level", "The sum of all backsights", "The largest single staff reading"], answer: 1, points: 20, explanation: "e = RL_computed − RL_known at the closing benchmark — the accumulated error, judged against a permissible tolerance." },
      { id: "lvl-adjust", topic: "misclosure-adjust", prompt: "When distances are booked at every station, the misclosure is distributed:", choices: ["Equally to every reading", "In proportion to chainage (distance levelled)", "Only to the change points", "To the largest reading"], answer: 1, points: 20, explanation: "Errors accumulate with the length levelled, so with chainages the correction is weighted by distance; with no distances it is spread equally per set-up." },
      { id: "lvl-rl-num", topic: "reduced-level", core: true, prompt: "A backsight of 1.250 m is taken on a benchmark of RL 50.000 m. What is the height of collimation?", choices: ["51.250 m", "48.750 m", "50.000 m", "52.500 m"], answer: 0, points: 20, explanation: "HPC = RL + BS = 50.000 + 1.250 = 51.250 m — the level of the sightline above datum." },
      { id: "lvl-rl-num2", topic: "collimation-checks", prompt: "The height of collimation is 51.250 m and an intermediate sight reads 1.750 m. What is the reduced level of that point?", choices: ["49.500 m", "53.000 m", "51.250 m", "50.000 m"], answer: 0, points: 20, explanation: "RL = HPC − sight = 51.250 − 1.750 = 49.500 m — every reading is a drop from the sightline." },
      { id: "lvl-risefall-num", topic: "reduced-level", core: true, prompt: "From RL 50.000 m, the next staff readings are BS 1.250 m then IS 1.750 m. Rise or fall — and the new reduced level?", choices: ["Fall 0.500 m → RL 49.500 m", "Rise 0.500 m → RL 50.500 m", "Fall 1.750 m → RL 48.250 m", "Rise 1.250 m → RL 51.250 m"], answer: 0, points: 20, explanation: "Rise/fall = 1.250 − 1.750 = −0.500 m — a fall of 0.500 m, so RL = 50.000 − 0.500 = 49.500 m." },
      { id: "lvl-misc-corr", topic: "misclosure-adjust", prompt: "A levelling run closes 0.030 m above the closing benchmark. What correction is applied to the computed levels?", choices: ["−0.030 m", "+0.030 m", "0.000 m", "−0.060 m"], answer: 0, points: 20, explanation: "The run finished high, so the correction is −0.030 m, distributed back along the run — the misclosure is the error, the correction is its opposite." },
      { id: "lvl-tol-num", topic: "misclosure-adjust", prompt: "A levelling tolerance is 12√K mm, with K the distance in kilometres. What is the allowable misclosure for a 1 km run?", choices: ["12 mm", "1.2 mm", "120 mm", "24 mm"], answer: 0, points: 20, explanation: "12×√1 = 12 mm — the tolerance grows with the square root of the distance, because random errors accumulate that way." },
    ],
    passPct: 70,
    status: "available",
  },
];

export const COURSES: Course[] = [ENGINEERING_MATHEMATICS_COURSE, STRENGTH_OF_MATERIALS_COURSE, FLUID_MECHANICS_COURSE, SOIL_INDEX_PROPERTIES_COURSE, HYDROLOGY_COURSE, STEEL_DESIGN_COURSE, STRUCTURAL_SAFETY_COURSE, DEEP_FOUNDATIONS_COURSE, GROUND_INVESTIGATION_COURSE, SETTLEMENT_COURSE, SITE_QUANTITIES_COURSE, PAVEMENT_DESIGN_COURSE, HIGHWAY_OPERATIONS_COURSE, WATER_TREATMENT_COURSE, WATER_SUPPLY_DRAINAGE_COURSE, DESIGN_PROJECT_COURSE, PROFESSIONAL_PRACTICE_COURSE, MATERIALS_LAB_COURSE, MOHR_COULOMB, BEAM_STATICS, TRUSS_COURSE, FRAME_COURSE, ...SOON];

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
  status: CourseStatus;
  lessons: { id: string; title: string; minutes: number; summary: string; checkpointCount: number }[];
  /** NUC BMAS year + prerequisite course ids (see Course). The Learn hub
   *  groups and orders by these. */
  curriculumLevel: CurriculumLevel;
  prerequisites: string[];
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
  /** ISO timestamp of the last time the learner opened this course (course
   *  page or any lesson in it) — drives the Learn hub's Continue banner.
   *  Null when the course was never opened. */
  lastVisitedAt: string | null;
};

/** Zero state for a course the learner hasn't touched yet. */
export const EMPTY_PROGRESS: CourseProgress = {
  completedLessons: [],
  bestScorePct: null,
  bestPoints: 0,
  passed: false,
  attempts: 0,
  lastVisitedAt: null,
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
    lessons: course.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      minutes: l.minutes,
      summary: l.summary,
      // Checkpoint questions defined in this lesson's blocks (0 for most
      // lessons — only mohr-coulomb and indeterminate-structures define
      // any). The overview signposts them so they can be found; a course
      // with none passes on the test alone.
      checkpointCount: l.blocks.filter((b) => b.kind === "checkpoint").length,
    })),
    curriculumLevel: course.curriculumLevel,
    prerequisites: course.prerequisites,
  };
}
