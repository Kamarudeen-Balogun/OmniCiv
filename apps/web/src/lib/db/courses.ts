import { TRUSS_EXAMPLE } from "@/lib/compute/truss-example";
import { FRAME_EXAMPLE } from "@/lib/compute/frame-example";
import "server-only";
import { LEVELLING_FIELD_EXAMPLES } from "@/lib/data/levelling-field-content";
import { TRAVERSE_FIELD_EXAMPLES } from "@/lib/data/traverse-field-content";
import { getDbContext } from "@/lib/db/context";
import { guardNullResult } from "@/lib/db/null-guard";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import type { Parameter, PlotSpec, WorkedExample } from "@/lib/compute/types";
import type { IconName } from "@/components/ui/Icon";
import type {
  CalculationQuestion,
  CheckpointExampleRef,
  Course,
  CourseMeta,
  CurriculumLevel,
  Lesson,
  LessonBlock,
  Level,
  QuizQuestion,
  TheoryQuestion,
} from "@/lib/data/learn";
import { courseStatusOf } from "@/lib/classes/course-status";
import { getCourse, quizAskCount, quizAskPoints } from "@/lib/data/learn";
import {
  exampleByRef as checkpointExampleByRef,
  resolveCheckpoint,
} from "@/lib/learn/checkpoints";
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
import {
  PAD_EC2_EXAMPLE,
  PAD_ACI_EXAMPLE,
  STRIP_EC2_EXAMPLE,
  STRIP_ACI_EXAMPLE,
  RAFT_EC2_EXAMPLE,
  RAFT_ACI_EXAMPLE,
  COMBINED_EC2_EXAMPLE,
  COMBINED_ACI_EXAMPLE,
} from "@/lib/compute/deep-foundations-examples";
import {
  RC_SLAB_EC2_EXAMPLE,
  RC_SLAB_ACI_EXAMPLE,
} from "@/lib/compute/rc-slab-example";
import { BEARING_CAPACITY_EXAMPLE } from "@/lib/compute/bearing-capacity-example";
import { LATERAL_EARTH_PRESSURE_EXAMPLE } from "@/lib/compute/lateral-earth-pressure-example";
import { SLOPE_STABILITY_EXAMPLE } from "@/lib/compute/slope-stability-example";
import { TRAVERSE_BOWDITCH_EXAMPLE } from "@/lib/compute/traverse-bowditch-example";
import { CIRCULAR_CURVE_EXAMPLE } from "@/lib/compute/circular-curve-example";
import { VERTICAL_CURVE_EXAMPLE } from "@/lib/compute/vertical-curve-example";
import { HORIZONTAL_CURVE_EXAMPLE } from "@/lib/compute/horizontal-curve-example";
import { CONSOLIDATION_EXAMPLE } from "@/lib/compute/consolidation-example";
import { PIPE_FLOW_EXAMPLE } from "@/lib/compute/pipe-flow-example";
import { SEDIMENTATION_EXAMPLE } from "@/lib/compute/sedimentation-example";
import { LEVELLING_EXAMPLE } from "@/lib/compute/levelling-example";

/**
 * Live reads for Learn mode — the course catalog, full lesson content, and the
 * end-of-course tests, assembled from `learning_paths` / `lessons` /
 * `lesson_blocks`. Returns the exact `Course` / `CourseMeta` shapes the UI
 * renders, so pages swap the static `COURSES` selectors for these with no other
 * change.
 *
 * Worked examples and figures are NOT stored as data — they are the live
 * compute results (TRIAXIAL_EXAMPLE / BEAM_EXAMPLE). A block persists only a
 * *reference* ("triaxial" | "beam"); we re-hydrate the real object here so the
 * lesson shows the same verified numbers the engine produces. That keeps the
 * promise that nothing in a lesson re-derives a value.
 */
type DbClient = SupabaseClient<Database>;

const LEVEL: Record<string, Level> = {
  intro: "Beginner",
  core: "Intermediate",
  advanced: "Advanced",
};

/** Re-hydrate a stored worked-example reference into the live compute object. */
function exampleByRef(ref: unknown): WorkedExample | undefined {
  if (typeof ref === "string" && ref.startsWith("svy.levelling:")) return LEVELLING_FIELD_EXAMPLES[ref];
  if (typeof ref === "string" && ref.startsWith("svy.traverse_bowditch:")) return TRAVERSE_FIELD_EXAMPLES[ref];
  if (ref === "triaxial") return TRIAXIAL_EXAMPLE;
  if (ref === "beam") return BEAM_EXAMPLE;
  if (ref === "atterberg") return ATTERBERG_EXAMPLE;
  if (ref === "compaction") return COMPACTION_EXAMPLE;
  if (ref === "particle-size") return PARTICLE_SIZE_EXAMPLE;
  if (ref === "direct-shear") return DIRECT_SHEAR_EXAMPLE;
  if (ref === "manning") return MANNING_EXAMPLE;
  if (ref === "manning-circular") return MANNING_CIRCULAR_EXAMPLE;
  if (ref === "hydraulic-jump") return HYDRAULIC_JUMP_EXAMPLE;
  if (ref === "rc-beam-flexure") return RC_BEAM_FLEXURE_EXAMPLE;
  if (ref === "rc-beam-flexure-design") return RC_BEAM_FLEXURE_DESIGN_EXAMPLE;
  if (ref === "rc-beam-flexure-aci") return RC_BEAM_FLEXURE_ACI_EXAMPLE;
  if (ref === "rc-beam-shear") return RC_BEAM_SHEAR_EXAMPLE;
  if (ref === "rc-beam-shear-capacity") return RC_BEAM_SHEAR_CAPACITY_EXAMPLE;
  if (ref === "rc-beam-shear-aci") return RC_BEAM_SHEAR_ACI_EXAMPLE;
  if (ref === "concrete-strength") return CONCRETE_STRENGTH_EXAMPLE;
  if (ref === "flexural-strength") return FLEXURAL_STRENGTH_EXAMPLE;
  if (ref === "column-buckling") return COLUMN_BUCKLING_EXAMPLE;
  if (ref === "column-buckling-ec3") return COLUMN_BUCKLING_EC3_EXAMPLE;
  if (ref === "column-buckling-aisc") return COLUMN_BUCKLING_AISC_EXAMPLE;
  if (ref === "rc-column") return RC_COLUMN_EXAMPLE;
  if (ref === "bearing-capacity") return BEARING_CAPACITY_EXAMPLE;
  if (ref === "lateral-earth-pressure") return LATERAL_EARTH_PRESSURE_EXAMPLE;
  if (ref === "slope-stability") return SLOPE_STABILITY_EXAMPLE;
  if (ref === "traverse-bowditch") return TRAVERSE_BOWDITCH_EXAMPLE;
  if (ref === "circular-curve") return CIRCULAR_CURVE_EXAMPLE;
  if (ref === "vertical-curve") return VERTICAL_CURVE_EXAMPLE;
  if (ref === "horizontal-curve") return HORIZONTAL_CURVE_EXAMPLE;
  if (ref === "consolidation") return CONSOLIDATION_EXAMPLE;
  if (ref === "pipe-flow") return PIPE_FLOW_EXAMPLE;
  if (ref === "sedimentation") return SEDIMENTATION_EXAMPLE;
  if (ref === "truss-joints") return TRUSS_EXAMPLE;
  if (ref === "frame") return FRAME_EXAMPLE;
  if (ref === "levelling") return LEVELLING_EXAMPLE;
  // Per-code variants of the footing/slab worked examples — same member
  // under a different code, different numbers, so each has its own ref.
  if (ref === "deep-pad-ec2") return PAD_EC2_EXAMPLE;
  if (ref === "deep-pad-aci") return PAD_ACI_EXAMPLE;
  if (ref === "deep-strip-ec2") return STRIP_EC2_EXAMPLE;
  if (ref === "deep-strip-aci") return STRIP_ACI_EXAMPLE;
  if (ref === "deep-combined-ec2") return COMBINED_EC2_EXAMPLE;
  if (ref === "deep-combined-aci") return COMBINED_ACI_EXAMPLE;
  if (ref === "deep-raft-ec2") return RAFT_EC2_EXAMPLE;
  if (ref === "deep-raft-aci") return RAFT_ACI_EXAMPLE;
  if (ref === "rc-slab-ec2") return RC_SLAB_EC2_EXAMPLE;
  if (ref === "rc-slab-aci") return RC_SLAB_ACI_EXAMPLE;
  // Checkpoint references (maths-*, som-*, fluid-*, deep-*, gi-*, site-*,
  // steel-*, hydro-*, water-*, ws-*, design-*, settlement-*, safety-*, …)
  // resolve through the same map the checkpoint renderer uses — the lesson
  // reader and the checkpoint path must never disagree about which example
  // a ref names (2026-12-04: the reader knew only the 36 publish refs, so
  // every checkpoint on those refs was dropped at render while the
  // completion gate still counted it, stranding 71 lessons).
  return checkpointExampleByRef(ref as CheckpointExampleRef);
}
function plotByRef(ref: unknown): PlotSpec | undefined {
  const ex = exampleByRef(ref);
  return ex ? (ex.plot as PlotSpec) : undefined;
}

const courseSlugOf = (p: Tables<"learning_paths">): string => p.slug ?? p.id;

/** Lesson slugs are stored namespaced ("mohr-coulomb:effective-stress") so they
 *  are globally unique; the UI wants the bare, per-course id. */
function publicLessonId(lessonSlug: string | null, courseSlug: string, fallbackId: string): string {
  if (!lessonSlug) return fallbackId;
  const prefix = `${courseSlug}:`;
  return lessonSlug.startsWith(prefix) ? lessonSlug.slice(prefix.length) : lessonSlug;
}

function parseQuiz(quiz: Tables<"learning_paths">["quiz"]): QuizQuestion[] {
  return Array.isArray(quiz) ? (quiz as unknown as QuizQuestion[]) : [];
}

/** Track-exam banks, synced from code like `quiz` (learning_paths.exam_theory
 *  / exam_calc). Empty until the migration is applied and the content is
 *  re-published — the exam draw treats a missing bank as empty. */
function parseExamTheory(value: unknown): TheoryQuestion[] {
  return Array.isArray(value) ? (value as unknown as TheoryQuestion[]) : [];
}

function parseExamCalc(value: unknown): CalculationQuestion[] {
  return Array.isArray(value) ? (value as unknown as CalculationQuestion[]) : [];
}

/** Curriculum metadata lives in the code catalog (lib/data/learn.ts) — the
 *  authoring source — and is merged onto DB rows by slug. The DB has no
 *  columns for it, so no migration is needed and the hub is correct even
 *  before a re-publish. DB rows always come from the code catalog via
 *  syncReferenceCatalog, so the lookup hits in practice; the fallback keeps
 *  foreign/workspace rows renderable. */
function curriculumOf(slug: string): { curriculumLevel: CurriculumLevel; prerequisites: string[] } {
  const c = getCourse(slug);
  return c
    ? { curriculumLevel: c.curriculumLevel, prerequisites: c.prerequisites }
    : { curriculumLevel: 300, prerequisites: [] };
}

/** Reconstruct a typed LessonBlock from a stored {kind, content} row. Blocks
 *  whose live reference can't be resolved (figure/worked) are dropped (null). */
export function deserializeBlock(row: Tables<"lesson_blocks">): LessonBlock | null {
  const c = (row.content ?? {}) as Record<string, unknown>;
  switch (row.kind) {
    case "prose":
      return { kind: "prose", text: String(c.text ?? "") };
    case "heading":
      return { kind: "heading", text: String(c.text ?? "") };
    case "callout":
      return {
        kind: "callout",
        tone: (c.tone as "note" | "define" | "warn") ?? "note",
        title: c.title as string | undefined,
        text: String(c.text ?? ""),
      };
    case "math":
      return { kind: "math", latex: String(c.latex ?? ""), caption: c.caption as string | undefined };
    case "params":
      return {
        kind: "params",
        title: c.title as string | undefined,
        parameters: Array.isArray(c.parameters) ? (c.parameters as unknown as Parameter[]) : [],
      };
    case "figure": {
      const plot = plotByRef(c.plotRef);
      if (!plot) return null;
      return { kind: "figure", title: c.title as string | undefined, caption: c.caption as string | undefined, plot };
    }
    case "worked": {
      const example = exampleByRef(c.exampleRef);
      if (!example) return null;
      return { kind: "worked", example, note: c.note as string | undefined };
    }
    case "checkpoint": {
      // The block only stores a reference to an engine step; the step itself
      // is resolved at render time (lib/learn/checkpoints.ts), so the stored
      // numbers can never drift from the engine. Drop unresolvable refs —
      // exampleByRef below is the single source of truth for known refs.
      if (typeof c.key !== "string" || (c.type !== "fill-value" && c.type !== "pick-formula")) return null;
      if (typeof c.stepIndex !== "number") return null;
      const example = exampleByRef(c.exampleRef);
      if (!example || !example.steps[c.stepIndex]) return null;
      if (c.type === "fill-value" && typeof example.steps[c.stepIndex].value !== "number") return null;
      return {
        kind: "checkpoint",
        key: c.key,
        type: c.type,
        exampleRef: c.exampleRef as CheckpointExampleRef,
        stepIndex: c.stepIndex,
        formulaLatex: c.formulaLatex as string | undefined,
        formulaId: c.formulaId as string | undefined,
        prompt: c.prompt as string | undefined,
      };
    }
    default:
      return null;
  }
}

/** The key of a checkpoint block the student can actually see and pass, or
 *  null. A stored checkpoint only counts when it survives the exact render
 *  path — deserializeBlock (known example ref, valid step) AND
 *  resolveCheckpoint (a fillable value, or enough formula choices). The
 *  lesson-completion gate and the course-mastery gates must use this, never
 *  the raw lesson_blocks rows: a dropped block is invisible in the lesson,
 *  so no student can ever pass it, and counting it strands the lesson — and
 *  the course — uncompletable (2026-12-04: 71 lessons, ~189 checks, all on
 *  refs the reader used to drop). */
export function visibleCheckpointKey(row: { kind: string; content: unknown }): string | null {
  const block = deserializeBlock(row as Tables<"lesson_blocks">);
  if (!block || block.kind !== "checkpoint") return null;
  return resolveCheckpoint(block) ? block.key : null;
}

function toCourseMeta(
  p: Tables<"learning_paths">,
  lessons: Pick<Tables<"lessons">, "id" | "slug" | "title" | "minutes" | "summary">[],
): CourseMeta {
  const slug = courseSlugOf(p);
  const quiz = parseQuiz(p.quiz);
  const { curriculumLevel, prerequisites } = curriculumOf(slug);
  return {
    id: slug,
    title: p.title,
    level: LEVEL[p.level ?? "intro"] ?? "Beginner",
    domain: p.domain ?? "",
    icon: (p.icon ?? "layers") as IconName,
    summary: p.summary ?? "",
    outcomes: p.outcomes ?? [],
    lessonCount: lessons.length,
    quizCount: quizAskCount(quiz.length),
    totalPoints: quizAskPoints(quiz),
    passPct: p.pass_pct,
    status: courseStatusOf(p.status),
    lessons: lessons.map((l) => ({
      id: publicLessonId(l.slug, slug, l.id),
      title: l.title,
      minutes: l.minutes ?? 0,
      summary: l.summary ?? "",
      // The catalog path does not load lesson blocks, so no per-lesson
      // checkpoint count is available here. The course page builds its meta
      // from the in-memory course data (lib/data/learn.ts courseMeta),
      // which counts them for real — and it is the only CourseOverview
      // consumer, so this 0 is never displayed as a lesson marker.
      checkpointCount: 0,
    })),
    curriculumLevel,
    prerequisites,
  };
}

/** Client-safe catalog: one card per course, no lesson blocks shipped. */
export async function fetchCourseMetas(): Promise<CourseMeta[]> {
  const { db, workspaceId } = await getDbContext();
  const { data: paths, error } = await db
    .from("learning_paths")
    .select("*")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .order("sort_order");
  if (error) throw new Error(`fetchCourseMetas: ${error.message}`);
  const pathRows = paths ?? [];
  if (pathRows.length === 0) return [];

  const pathIds = pathRows.map((p) => p.id);
  const { data: lessons, error: lErr } = await db
    .from("lessons")
    .select("id,slug,title,minutes,summary,path_id,order")
    .in("path_id", pathIds)
    .order("order");
  if (lErr) throw new Error(`fetchCourseMetas.lessons: ${lErr.message}`);

  const byPath = new Map<string, typeof lessons>();
  for (const l of lessons ?? []) {
    if (!l.path_id) continue;
    const arr = byPath.get(l.path_id) ?? [];
    arr.push(l);
    byPath.set(l.path_id, arr);
  }
  return pathRows.map((p) => toCourseMeta(p, byPath.get(p.id) ?? []));
}

/** One full course by slug: path + lessons + reconstructed lesson blocks. */
export async function fetchCourse(slug: string): Promise<Course | null> {
  const { db, workspaceId } = await getDbContext();
  const { data: path, error } = await db
    .from("learning_paths")
    .select("*")
    .eq("slug", slug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (error) throw new Error(`fetchCourse(${slug}): ${error.message}`);
  // Zero rows: 404 only under a valid session — see the guard
  // (lib/db/null-guard.ts).
  if (!path) await guardNullResult();
  if (!path) return null;

  const { data: lessonRows, error: lErr } = await db
    .from("lessons")
    .select("*")
    .eq("path_id", path.id)
    .order("order");
  if (lErr) throw new Error(`fetchCourse(${slug}).lessons: ${lErr.message}`);
  const lessons = lessonRows ?? [];

  const lessonIds = lessons.map((l) => l.id);
  const blocksByLesson = new Map<string, LessonBlock[]>();
  if (lessonIds.length > 0) {
    const { data: blocks, error: bErr } = await db
      .from("lesson_blocks")
      .select("*")
      .in("lesson_id", lessonIds)
      .order("order");
    if (bErr) throw new Error(`fetchCourse(${slug}).blocks: ${bErr.message}`);
    for (const row of blocks ?? []) {
      const block = deserializeBlock(row);
      if (!block) continue;
      const arr = blocksByLesson.get(row.lesson_id) ?? [];
      arr.push(block);
      blocksByLesson.set(row.lesson_id, arr);
    }
  }

  const courseSlug = courseSlugOf(path);
  const builtLessons: Lesson[] = lessons.map((l) => ({
    id: publicLessonId(l.slug, courseSlug, l.id),
    title: l.title,
    minutes: l.minutes ?? 0,
    summary: l.summary ?? "",
    objectives: l.objectives ?? [],
    blocks: blocksByLesson.get(l.id) ?? [],
  }));

  const { curriculumLevel, prerequisites } = curriculumOf(courseSlug);

  return {
    id: courseSlug,
    title: path.title,
    level: LEVEL[path.level ?? "intro"] ?? "Beginner",
    domain: path.domain ?? "",
    icon: (path.icon ?? "layers") as IconName,
    summary: path.summary ?? "",
    outcomes: path.outcomes ?? [],
    lessons: builtLessons,
    quiz: parseQuiz(path.quiz),
    examTheory: parseExamTheory(path.exam_theory),
    examCalc: parseExamCalc(path.exam_calc),
    passPct: path.pass_pct,
    status: courseStatusOf(path.status),
    curriculumLevel,
    prerequisites,
  };
}

/** A single lesson in the context of its course (for the lesson reader), plus
 *  its position so the UI can render "Lesson 2 of 3" and next/prev. */
export async function fetchLesson(
  courseSlug: string,
  lessonId: string,
): Promise<{ course: Course; lesson: Lesson; index: number } | null> {
  const course = await fetchCourse(courseSlug);
  if (!course) return null;
  const index = course.lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) return null;
  return { course, lesson: course.lessons[index], index };
}
