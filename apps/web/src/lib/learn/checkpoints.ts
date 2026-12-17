import { TRIAXIAL_EXAMPLE } from "@/lib/compute/triaxial-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import { COLUMN_BUCKLING_EXAMPLE } from "@/lib/compute/column-buckling-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { MANNING_EXAMPLE } from "@/lib/compute/manning-example";
import { HYDRAULIC_JUMP_EXAMPLE } from "@/lib/compute/hydraulic-jump-example";
import {
  MATHS_BEAM_CALCULUS_EXAMPLE,
  MATHS_BEAM_ODE_EXAMPLE,
  MATHS_MATRIX_EXAMPLE,
} from "@/lib/compute/engineering-maths-examples";
import {
  SOM_AXIAL_EXAMPLE,
  SOM_BENDING_EXAMPLE,
  SOM_SHEAR_EXAMPLE,
  SOM_TORSION_EXAMPLE,
} from "@/lib/compute/strength-of-materials-examples";
import {
  FLUID_PRESSURE_EXAMPLE,
  FLUID_VENTURI_EXAMPLE,
} from "@/lib/compute/fluid-mechanics-examples";
import { ATTERBERG_EXAMPLE } from "@/lib/compute/atterberg-example";
import { PARTICLE_SIZE_EXAMPLE } from "@/lib/compute/particle-size-example";
import { AGGREGATE_GRADING_EXAMPLE } from "@/lib/compute/aggregate-grading-example";
import { STEEL_TENSILE_EXAMPLE } from "@/lib/compute/steel-tensile-example";
import { SLUMP_EXAMPLE } from "@/lib/compute/slump-example";
import { COMPACTION_EXAMPLE } from "@/lib/compute/compaction-example";
import { SOIL_PHASE_EXAMPLE } from "@/lib/compute/soil-index-examples";
import {
  HYDRO_FLOOD_EXAMPLE,
  HYDRO_HYDROGRAPH_EXAMPLE,
  HYDRO_INFILTRATION_EXAMPLE,
  HYDRO_RATIONAL_EXAMPLE,
} from "@/lib/compute/hydrology-examples";
import { COLUMN_BUCKLING_EC3_EXAMPLE } from "@/lib/compute/column-buckling-example";
import {
  STEEL_CONNECTION_AISC_EXAMPLE,
  STEEL_CONNECTION_BS5950_EXAMPLE,
  STEEL_CONNECTION_EXAMPLE,
  STEEL_TENSION_AISC_EXAMPLE,
  STEEL_TENSION_BS5950_EXAMPLE,
  STEEL_TENSION_EXAMPLE,
} from "@/lib/compute/steel-design-examples";
import {
  STEEL_BEAM_AISC_EXAMPLE,
  STEEL_BEAM_EC3_EXAMPLE,
  STEEL_BEAM_EXAMPLE,
} from "@/lib/compute/steel-beam-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import {
  SETTLEMENT_EXAMPLE,
  SETTLEMENT_SCHMERTMANN_EXAMPLE,
  SETTLEMENT_TOTAL_EXAMPLE,
} from "@/lib/compute/settlement-example";
import {
  PILE_EXAMPLE,
  PILE_GROUP_EXAMPLE,
  PAD_EXAMPLE,
  STRIP_EXAMPLE,
  RAFT_EXAMPLE,
  COMBINED_EXAMPLE,
} from "@/lib/compute/deep-foundations-examples";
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
import { BAR_BENDING_SCHEDULE_EXAMPLE } from "@/lib/compute/bar-bending-schedule-example";
import { CONCRETE_MIX_DESIGN_EXAMPLE } from "@/lib/compute/concrete-mix-design-example";
import { EARTHWORK_VOLUMES_EXAMPLE } from "@/lib/compute/earthwork-volumes-example";
import { BEAM_DEFLECTION_EXAMPLE } from "@/lib/compute/beam-deflection-example";
import {
  WIND_LOAD_EC1_EXAMPLE,
  WIND_LOAD_EXAMPLE,
} from "@/lib/compute/wind-load-example";
import {
  SEISMIC_BASE_SHEAR_EC8_EXAMPLE,
  SEISMIC_BASE_SHEAR_EXAMPLE,
} from "@/lib/compute/seismic-base-shear-example";
import { STEEL_COLUMN_EXAMPLE } from "@/lib/compute/steel-column-example";
import {
  PAVEMENT_FLEXIBLE_EXAMPLE,
  PAVEMENT_RIGID_EXAMPLE,
  PAVEMENT_TRAFFIC_EXAMPLE,
} from "@/lib/compute/pavement-design-examples";
import { DO_SAG_EXAMPLE } from "@/lib/compute/do-sag-example";
import { SIGHT_DISTANCE_EXAMPLE } from "@/lib/compute/sight-distance-example";
import { HIGHWAY_CAPACITY_EXAMPLE } from "@/lib/compute/highway-capacity-example";
import { SIGNAL_TIMING_EXAMPLE } from "@/lib/compute/signal-timing-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import {
  WATER_DISINFECTION_EXAMPLE,
  WATER_FILTRATION_EXAMPLE,
} from "@/lib/compute/water-treatment-examples";
import { PUMP_SIZING_EXAMPLE } from "@/lib/compute/pump-sizing-example";
import { WATER_DEMAND_EXAMPLE } from "@/lib/compute/water-demand-example";
import { SEWER_DESIGN_EXAMPLE } from "@/lib/compute/sewer-design-example";
import {
  RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_EXAMPLE,
} from "@/lib/compute/rc-beam-flexure-example";
import {
  RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_EXAMPLE,
} from "@/lib/compute/rc-beam-shear-example";
import {
  RC_COLUMN_BS8110_BIAXIAL_EXAMPLE,
  RC_COLUMN_BS8110_EXAMPLE,
  RC_COLUMN_CHECK_EXAMPLE,
  RC_COLUMN_EXAMPLE,
} from "@/lib/compute/rc-column-example";
import { RC_SECTION_EXAMPLE } from "@/lib/compute/rc-section-example";
import {
  PAD_FOOTING_ACI_EXAMPLE,
  PAD_FOOTING_EC2_EXAMPLE,
} from "@/lib/compute/pad-footing-example";
import { STRIP_FOOTING_ACI_EXAMPLE } from "@/lib/compute/strip-footing-example";
import { RAFT_FOUNDATION_ACI_EXAMPLE } from "@/lib/compute/raft-foundation-example";
import { COMBINED_FOOTING_ACI_EXAMPLE } from "@/lib/compute/combined-footing-example";
import {
  RC_SLAB_ACI_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { PILE_CAPACITY_ACI_EXAMPLE } from "@/lib/compute/pile-capacity-example";
import { RC_SLAB_EXAMPLE } from "@/lib/compute/rc-slab-example";
import { RC_SLAB_TWO_WAY_EXAMPLE } from "@/lib/compute/rc-slab-two-way-example";
import { RC_SLAB_DDM_EXAMPLE } from "@/lib/compute/rc-slab-ddm-example";
import type { CalcStep, WorkedExample } from "@/lib/compute/types";
import {
  CHECKPOINT_EXAMPLE_REFS,
  type CheckpointExampleRef,
  type LessonBlock,
} from "@/lib/data/learn";

/**
 * Interactive lesson checkpoints (Learn step 1).
 *
 * A checkpoint is a small check on the worked calculation the lesson just
 * taught — fill in one value, or pick the formula that computes a step. Every
 * expected value and every formula comes from the engine's own worked example
 * (`TRIAXIAL_EXAMPLE` steps / provenance); nothing here authors a number.
 *
 * Pure functions only — no server-only imports — so both the server render
 * (LessonContent) and the client island (CheckpointBlock) can use them.
 */

/** One checkpoint's saved state, as stored in `lesson_checkpoints`. */
export type CheckpointState = { correct: boolean; attempts: number };

/** A checkpoint block with every engine value resolved — what the client
 *  component renders and checks against. Plain data only (serializable). */
export type CheckpointData =
  | {
      kind: "fill-value";
      key: string;
      label: string;
      expression: string; // first equation of the step, symbolic LaTeX
      symbol: string; // LHS of that equation, e.g. "\\sigma_3'"
      expected: number;
      unit: string | null;
      prompt?: string;
    }
  | {
      kind: "pick-formula";
      key: string;
      label: string;
      choices: string[]; // LaTeX, in deterministic order
      answerIndex: number;
      /** Step label each choice's formula comes from, parallel to `choices` —
       *  so a wrong pick can be answered with what that formula is actually
       *  for ("that formula finds the neutral-axis depth") instead of a bare
       *  "try another". The correct choice's label is this step's label; a
       *  distractor from another method carries its method's title too
       *  ("{label} — {method title}"). */
      choiceLabels: string[];
      formulaId: string;
      prompt?: string;
    };

/** Fill-value answers must land within ±1% of the engine step's value. */
export const CHECKPOINT_TOLERANCE = 0.01;

/**
 * Client-side event fired when a checkpoint newly passes. The lesson footer
 * listens for it so its "n of N done" count updates together with the pass,
 * instead of waiting for the server round-trip + router refresh to land (on a
 * slow connection the old count would sit there a pass behind).
 */
export const CHECKPOINT_PASSED_EVENT = "omniciv:checkpoint-passed";
export type CheckpointPassedDetail = { lessonId: string; key: string };
export function notifyCheckpointPassed(lessonId: string, key: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CheckpointPassedDetail>(CHECKPOINT_PASSED_EVENT, {
      detail: { lessonId, key },
    }),
  );
}

/** The worked example a checkpoint checks against. Triaxial first, frame
 *  second — extend this map when another course grows checkpoints.
 *
 *  Exported: the lesson reader (lib/db/courses.ts) resolves worked/figure/
 *  checkpoint references through this same map, so the render path and the
 *  checkpoint path can never disagree about which example a ref names. */
export function exampleByRef(ref: CheckpointExampleRef): WorkedExample | undefined {
  if (ref === "triaxial") return TRIAXIAL_EXAMPLE;
  if (ref === "frame") return FRAME_EXAMPLE;
  if (ref === "maths-calculus") return MATHS_BEAM_CALCULUS_EXAMPLE;
  if (ref === "maths-matrix") return MATHS_MATRIX_EXAMPLE;
  if (ref === "maths-ode") return MATHS_BEAM_ODE_EXAMPLE;
  if (ref === "som-axial") return SOM_AXIAL_EXAMPLE;
  if (ref === "som-bending") return SOM_BENDING_EXAMPLE;
  if (ref === "som-shear") return SOM_SHEAR_EXAMPLE;
  if (ref === "som-torsion") return SOM_TORSION_EXAMPLE;
  if (ref === "som-buckling") return COLUMN_BUCKLING_EXAMPLE;
  if (ref === "fluid-pressure") return FLUID_PRESSURE_EXAMPLE;
  if (ref === "fluid-venturi") return FLUID_VENTURI_EXAMPLE;
  if (ref === "fluid-pipe") return PIPE_FLOW_EXAMPLE;
  if (ref === "fluid-manning") return MANNING_EXAMPLE;
  if (ref === "fluid-jump") return HYDRAULIC_JUMP_EXAMPLE;
  if (ref === "soil-phase") return SOIL_PHASE_EXAMPLE;
  if (ref === "soil-atterberg") return ATTERBERG_EXAMPLE;
  if (ref === "soil-psd") return PARTICLE_SIZE_EXAMPLE;
  if (ref === "mat-grading") return AGGREGATE_GRADING_EXAMPLE;
  if (ref === "mat-tensile") return STEEL_TENSILE_EXAMPLE;
  if (ref === "mat-slump") return SLUMP_EXAMPLE;
  if (ref === "soil-compaction") return COMPACTION_EXAMPLE;
  if (ref === "hydro-rational") return HYDRO_RATIONAL_EXAMPLE;
  if (ref === "hydro-hydrograph") return HYDRO_HYDROGRAPH_EXAMPLE;
  if (ref === "hydro-flood") return HYDRO_FLOOD_EXAMPLE;
  if (ref === "hydro-infiltration") return HYDRO_INFILTRATION_EXAMPLE;
  if (ref === "steel-tension") return STEEL_TENSION_EXAMPLE;
  if (ref === "steel-tension-bs5950") return STEEL_TENSION_BS5950_EXAMPLE;
  if (ref === "steel-tension-aisc") return STEEL_TENSION_AISC_EXAMPLE;
  if (ref === "steel-ec3") return COLUMN_BUCKLING_EC3_EXAMPLE;
  if (ref === "steel-connection") return STEEL_CONNECTION_EXAMPLE;
  if (ref === "steel-connection-bs5950") return STEEL_CONNECTION_BS5950_EXAMPLE;
  if (ref === "steel-connection-aisc") return STEEL_CONNECTION_AISC_EXAMPLE;
  if (ref === "steel-beam") return STEEL_BEAM_EXAMPLE;
  if (ref === "steel-beam-ec3") return STEEL_BEAM_EC3_EXAMPLE;
  if (ref === "steel-beam-aisc") return STEEL_BEAM_AISC_EXAMPLE;
  if (ref === "deep-bearing") return BEARING_CAPACITY_EXAMPLE;
  if (ref === "deep-pile") return PILE_EXAMPLE;
  if (ref === "deep-group") return PILE_GROUP_EXAMPLE;
  if (ref === "deep-pad") return PAD_EXAMPLE;
  if (ref === "deep-strip") return STRIP_EXAMPLE;
  if (ref === "deep-raft") return RAFT_EXAMPLE;
  if (ref === "deep-combined") return COMBINED_EXAMPLE;
  if (ref === "gi-spt") return SPT_CORRELATION_EXAMPLE;
  if (ref === "gi-cpt-sand") return CPT_SAND_EXAMPLE;
  if (ref === "gi-cpt-clay") return CPT_CLAY_EXAMPLE;
  if (ref === "gi-perm-ch") return PERMEABILITY_CONSTANT_HEAD_EXAMPLE;
  if (ref === "gi-perm-fh") return PERMEABILITY_FALLING_HEAD_EXAMPLE;
  if (ref === "gi-perm-hazen") return PERMEABILITY_HAZEN_EXAMPLE;
  if (ref === "gi-cbr") return CBR_EXAMPLE;
  if (ref === "gi-cbr-repeat") return CBR_REPEAT_EXAMPLE;
  if (ref === "site-bbs") return BAR_BENDING_SCHEDULE_EXAMPLE;
  if (ref === "site-mix") return CONCRETE_MIX_DESIGN_EXAMPLE;
  if (ref === "site-earthwork") return EARTHWORK_VOLUMES_EXAMPLE;
  if (ref === "site-deflection") return BEAM_DEFLECTION_EXAMPLE;
  if (ref === "rc-slab") return RC_SLAB_EXAMPLE;
  if (ref === "rc-slab-two-way") return RC_SLAB_TWO_WAY_EXAMPLE;
  if (ref === "rc-slab-ddm") return RC_SLAB_DDM_EXAMPLE;
  if (ref === "pavement-traffic") return PAVEMENT_TRAFFIC_EXAMPLE;
  if (ref === "pavement-flexible") return PAVEMENT_FLEXIBLE_EXAMPLE;
  if (ref === "pavement-rigid") return PAVEMENT_RIGID_EXAMPLE;
  if (ref === "sight-distance") return SIGHT_DISTANCE_EXAMPLE;
  if (ref === "highway-capacity") return HIGHWAY_CAPACITY_EXAMPLE;
  if (ref === "signal-timing") return SIGNAL_TIMING_EXAMPLE;
  if (ref === "water-sedimentation") return SEDIMENTATION_EXAMPLE;
  if (ref === "water-filtration") return WATER_FILTRATION_EXAMPLE;
  if (ref === "water-disinfection") return WATER_DISINFECTION_EXAMPLE;
  if (ref === "water-dosag") return DO_SAG_EXAMPLE;
  if (ref === "ws-pump") return PUMP_SIZING_EXAMPLE;
  if (ref === "ws-demand") return WATER_DEMAND_EXAMPLE;
  if (ref === "ws-sewer") return SEWER_DESIGN_EXAMPLE;
  if (ref === "design-frame") return FRAME_EXAMPLE;
  if (ref === "design-beam") return RC_BEAM_FLEXURE_EXAMPLE;
  if (ref === "design-column") return RC_COLUMN_EXAMPLE;
  if (ref === "rc-column-biaxial") return RC_COLUMN_BS8110_BIAXIAL_EXAMPLE;
  if (ref === "design-bearing") return BEARING_CAPACITY_EXAMPLE;
  if (ref === "design-drain") return MANNING_EXAMPLE;
  if (ref === "settlement-elastic") return SETTLEMENT_EXAMPLE;
  if (ref === "settlement-schmertmann") return SETTLEMENT_SCHMERTMANN_EXAMPLE;
  if (ref === "settlement-total") return SETTLEMENT_TOTAL_EXAMPLE;
  if (ref === "safety-wind-asce") return WIND_LOAD_EXAMPLE;
  if (ref === "safety-wind-ec") return WIND_LOAD_EC1_EXAMPLE;
  if (ref === "safety-seis-asce") return SEISMIC_BASE_SHEAR_EXAMPLE;
  if (ref === "safety-seis-ec8") return SEISMIC_BASE_SHEAR_EC8_EXAMPLE;
  if (ref === "safety-steel") return STEEL_COLUMN_EXAMPLE;
  return undefined;
}

/** First equation of a (possibly multi-equation) step expression. Engine
 *  steps join independent equations with \quad — the checkpoint asks for the
 *  value of the first one, which is the step's `value`. */
export function firstEquation(expression: string): string {
  const first = expression.split(/\\quad|\\qquad/)[0] ?? expression;
  return first.replace(/,\s*$/, "").trim();
}

/** The symbol a fill-value checkpoint asks for: the LHS of its equation. */
export function equationSymbol(expression: string): string {
  return (firstEquation(expression).split("=")[0] ?? "").trim();
}

/** Display unit for a step — the engine stores degrees as "deg". */
export function displayUnit(unit: string | null | undefined): string | null {
  if (!unit) return null;
  return unit === "deg" ? "°" : unit;
}

/** FNV-1a string hash — deterministic ordering without Math.random, so the
 *  server render and the client agree on choice order. */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Every worked example the checkpoints can draw distractors from, as
 *  (title, step) pairs — built once, lazily, so the pool costs one pass over
 *  the bundled examples per page load. Deterministic: refs are in
 *  CHECKPOINT_EXAMPLE_REFS order, steps in trace order. */
type DistractorPoolEntry = { title: string; step: CalcStep };
let distractorPool: DistractorPoolEntry[] | null = null;

/**
 * Alternate-standard variants of the same methods (EC2/ACI versions of a
 * BS 8110 method and vice versa). No checkpoint ref points at them, so the
 * ref loop below never sees them — but they are the richest source of
 * same-quantity distractors (another code's A_s,min, another code's f_yd).
 * Add a new standard variant here when a method gains one.
 */
const VARIANT_EXAMPLES: WorkedExample[] = [
  PAD_FOOTING_EC2_EXAMPLE,
  PAD_FOOTING_ACI_EXAMPLE,
  STRIP_FOOTING_ACI_EXAMPLE,
  RAFT_FOUNDATION_ACI_EXAMPLE,
  COMBINED_FOOTING_ACI_EXAMPLE,
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_ACI_EXAMPLE,
  RC_BEAM_FLEXURE_DESIGN_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_EXAMPLE,
  RC_BEAM_FLEXURE_ACI_DESIGN_EXAMPLE,
  RC_BEAM_SHEAR_EXAMPLE,
  RC_BEAM_SHEAR_ACI_EXAMPLE,
  RC_BEAM_SHEAR_CAPACITY_EXAMPLE,
  RC_BEAM_SHEAR_ACI_CAPACITY_EXAMPLE,
  PILE_CAPACITY_ACI_EXAMPLE,
  RC_COLUMN_BS8110_EXAMPLE,
  RC_COLUMN_CHECK_EXAMPLE,
  RC_SECTION_EXAMPLE,
];

function getDistractorPool(): DistractorPoolEntry[] {
  if (distractorPool) return distractorPool;
  const pool: DistractorPoolEntry[] = [];
  for (const ref of CHECKPOINT_EXAMPLE_REFS) {
    const ex = exampleByRef(ref);
    if (!ex) continue;
    for (const step of ex.steps) pool.push({ title: ex.title, step });
  }
  for (const ex of VARIANT_EXAMPLES) {
    for (const step of ex.steps) pool.push({ title: ex.title, step });
  }
  distractorPool = pool;
  return pool;
}

/**
 * Pick-formula choices: the correct formula plus three distractors, in a
 * deterministic order keyed by the checkpoint key. Returns null when three
 * distinct distractors cannot be supplied.
 *
 * The distractors are REAL formulas — never invented — drawn in two passes:
 * 1. Same quantity, from anywhere: steps whose first equation finds the
 *    same symbol (e.g. other standards' f_yd, other methods' A_s,min).
 *    These are the other code's version, or another method's version, of
 *    the same quantity — so the student must know which one fits THIS
 *    calculation, not just which choice mentions the symbol. A distractor
 *    from another method carries its method's title in its label
 *    ("{label} — {method title}"), so a wrong pick can be answered with
 *    where that formula belongs.
 * 2. Same example, different formula (the old behaviour): other steps of
 *    this calculation, for quantities with no same-symbol match anywhere.
 * Steps with neither a usable formula nor a numeric value are revealed,
 * not asked (planGuidedSolve falls back to a fill-value question, and to
 * null — revealed — when even that is impossible).
 */
function buildChoices(
  example: WorkedExample,
  targetFormulaId: string,
  correctLatex: string,
  key: string,
  targetStep: CalcStep,
): { choices: string[]; answerIndex: number; choiceLabels: string[] } | null {
  const seen = new Set<string>([correctLatex]);
  const distractors: { latex: string; label: string }[] = [];
  const take = (latex: string, label: string) => {
    if (distractors.length >= 3) return;
    if (!latex || seen.has(latex)) return;
    seen.add(latex);
    distractors.push({ latex, label });
  };

  // Pass 1 — same quantity, real formulas from anywhere. Only when the
  // correct formula is an equation (an expression with no "=" has no
  // left-hand symbol to match on).
  if (correctLatex.includes("=")) {
    const targetSymbol = equationSymbol(correctLatex);
    const sameSymbol = getDistractorPool()
      .filter(({ step }) => (step.formulaId ?? "") !== targetFormulaId)
      .map(({ step, title }) => ({ step, title, latex: firstEquation(step.expression) }))
      .filter(({ latex }) => latex && equationSymbol(latex) === targetSymbol)
      .sort((a, b) => {
        const fa = a.step.formulaId ?? "";
        const fb = b.step.formulaId ?? "";
        if (fa !== fb) return fa < fb ? -1 : 1;
        if (a.title !== b.title) return a.title < b.title ? -1 : 1;
        return 0; // stable sort keeps pool (trace) order within a title
      });
    for (const { step, title, latex } of sameSymbol) {
      if (distractors.length >= 3) break;
      // A live engine trace has its own step objects, so same-method is
      // judged by the method title, not by object identity.
      take(latex, title === example.title ? step.label : `${step.label} — ${title}`);
    }
  }

  // Pass 2 — fill the rest from this example's other steps, as before.
  if (distractors.length < 3) {
    const ordered = example.steps
      .map((s, i) => ({ step: s, index: i }))
      .filter(({ step }) => (step.formulaId ?? "") !== targetFormulaId)
      .sort((a, b) => {
        const fa = a.step.formulaId ?? "";
        const fb = b.step.formulaId ?? "";
        if (fa !== fb) return fa < fb ? -1 : 1;
        return a.index - b.index;
      });
    for (const { step } of ordered) {
      if (distractors.length >= 3) break;
      take(firstEquation(step.expression), step.label);
    }
  }

  if (distractors.length < 3) return null;
  const pairs = [{ latex: correctLatex, label: targetStep.label }, ...distractors].sort(
    (a, b) => hashString(`${key}|${a.latex}`) - hashString(`${key}|${b.latex}`),
  );
  return {
    choices: pairs.map((p) => p.latex),
    answerIndex: pairs.findIndex((p) => p.latex === correctLatex),
    choiceLabels: pairs.map((p) => p.label),
  };
}

/**
 * Resolve a checkpoint block against its worked example. Returns null when
 * the reference, the step, or the expected value cannot be resolved — the
 * block is then dropped, exactly like an unresolvable figure/worked block.
 */
export function resolveCheckpoint(
  block: Extract<LessonBlock, { kind: "checkpoint" }>,
): CheckpointData | null {
  const example = exampleByRef(block.exampleRef);
  if (!example) return null;
  return resolveTraceCheckpoint(example, block.stepIndex, block.type, block.key, {
    formulaId: block.formulaId ?? undefined,
    formulaLatex: block.formulaLatex ?? undefined,
    prompt: block.prompt,
  });
}

/**
 * Resolve one checkpoint against ANY worked example — the engine trace of a
 * wizard run, not just a lesson's bundled example. This is what the
 * guided-solve wizard uses: every expected value and formula comes from the
 * trace itself, so the engine checks the user's step against its own numbers.
 */
export function resolveTraceCheckpoint(
  example: WorkedExample,
  stepIndex: number,
  type: "fill-value" | "pick-formula",
  key: string,
  opts?: { formulaId?: string; formulaLatex?: string; prompt?: string },
): CheckpointData | null {
  const step = example.steps[stepIndex];
  if (!step) return null;

  if (type === "fill-value") {
    if (typeof step.value !== "number") return null;
    const expression = firstEquation(step.expression);
    if (!expression) return null;
    return {
      kind: "fill-value",
      key,
      label: step.label,
      expression,
      symbol: equationSymbol(step.expression),
      expected: step.value,
      unit: displayUnit(step.unit),
      prompt: opts?.prompt,
    };
  }

  const formulaId = opts?.formulaId ?? step.formulaId ?? undefined;
  const correctLatex = opts?.formulaLatex ?? firstEquation(step.expression);
  if (!formulaId || !correctLatex) return null;
  const built = buildChoices(example, formulaId, correctLatex, key, step);
  if (!built) return null;
  return {
    kind: "pick-formula",
    key,
    label: step.label,
    choices: built.choices,
    answerIndex: built.answerIndex,
    choiceLabels: built.choiceLabels,
    formulaId,
    prompt: opts?.prompt,
  };
}

/** One question in a guided solve: which trace step it checks, and how. */
export type GuidedQuestion = {
  stepIndex: number;
  type: "fill-value" | "pick-formula";
  key: string;
};

/**
 * Plan a guided solve over an engine trace: one question per step that can
 * carry one. A formula is asked about the FIRST time it appears in the trace
 * ("pick the formula for this step"); later steps using the same formula ask
 * for the value instead ("pick the value this step gives"). Steps with
 * neither a usable formula nor a numeric value are revealed, not asked.
 * Deterministic — same trace, same plan — so the server render and the
 * client agree, and a re-run of the same inputs asks the same questions.
 */
export function planGuidedSolve(example: WorkedExample): GuidedQuestion[] {
  const seenFormulas = new Set<string>();
  const plan: GuidedQuestion[] = [];
  example.steps.forEach((step, i) => {
    const key = `guided:${i}`;
    const formulaId = step.formulaId ?? undefined;
    if (formulaId && !seenFormulas.has(formulaId)) {
      seenFormulas.add(formulaId);
      if (resolveTraceCheckpoint(example, i, "pick-formula", key)) {
        plan.push({ stepIndex: i, type: "pick-formula", key });
        return;
      }
    }
    if (typeof step.value === "number") {
      plan.push({ stepIndex: i, type: "fill-value", key });
    }
    // No usable question — the step is revealed without asking.
  });
  return plan;
}

/** Within ±1% of the engine value (exact match when the expected value is 0).
 *  A 1e-9 epsilon keeps the exact boundary inclusive despite float dust. */
export function checkFillValue(input: number, expected: number): boolean {
  if (!Number.isFinite(input)) return false;
  if (expected === 0) return input === 0;
  return Math.abs(input - expected) <= CHECKPOINT_TOLERANCE * Math.abs(expected) + 1e-9;
}
