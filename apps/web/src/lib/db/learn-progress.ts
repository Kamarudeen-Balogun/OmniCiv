import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import type { CourseProgress } from "@/lib/data/learn";
import { EMPTY_PROGRESS } from "@/lib/data/learn";

/**
 * Live reads for Learn-mode progress. The authoritative store is
 * `course_progress` (one row per user × learning-path), which mirrors the
 * `CourseProgress` shape the UI renders. Lesson completion is also normalised
 * into the per-lesson `progress` table by the write actions, but the UI only
 * needs the course-level aggregate, so that's all we read here.
 *
 * Everything is scoped to the resolved identity from `getDbContext()` — the
 * demo user while auth is off, the session user once it's on — and to
 * learning-paths that identity can actually see (global catalog + own
 * workspace), so progress can never be read or attributed across tenants.
 */
type DbClient = SupabaseClient<Database>;

function toProgress(row: Tables<"course_progress">): CourseProgress {
  return {
    completedLessons: row.completed_lessons ?? [],
    bestScorePct: row.best_score_pct != null ? Number(row.best_score_pct) : null,
    bestPoints: row.best_points ?? 0,
    passed: row.passed ?? false,
    attempts: row.attempts ?? 0,
  };
}

/** slug → path uuid for every course this identity can see (global + workspace). */
async function visiblePathIdBySlug(db: DbClient, workspaceId: string): Promise<Map<string, string>> {
  const { data, error } = await db
    .from("learning_paths")
    .select("id,slug")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`);
  if (error) throw new Error(`learn-progress paths: ${error.message}`);
  const map = new Map<string, string>();
  for (const p of data ?? []) if (p.slug) map.set(p.slug, p.id);
  return map;
}

/**
 * Progress for every course, keyed by course slug — for the Learn catalog.
 * Courses with no saved progress are simply absent (the UI falls back to the
 * empty state), so this stays a single round-trip regardless of catalog size.
 */
export async function fetchCourseProgressMap(): Promise<Record<string, CourseProgress>> {
  const { db, userId, workspaceId } = await getDbContext();
  const bySlug = await visiblePathIdBySlug(db, workspaceId);
  if (bySlug.size === 0) return {};

  const pathIds = [...bySlug.values()];
  const slugByPath = new Map([...bySlug].map(([slug, id]) => [id, slug]));

  const { data, error } = await db
    .from("course_progress")
    .select("*")
    .eq("user_id", userId)
    .in("path_id", pathIds);
  if (error) throw new Error(`fetchCourseProgressMap: ${error.message}`);

  const out: Record<string, CourseProgress> = {};
  for (const row of data ?? []) {
    const slug = slugByPath.get(row.path_id);
    if (slug) out[slug] = toProgress(row);
  }
  return out;
}

/** Progress for a single course (empty baseline if none saved yet). */
export async function fetchCourseProgress(courseSlug: string): Promise<CourseProgress> {
  const { db, userId, workspaceId } = await getDbContext();
  const { data: path, error: pErr } = await db
    .from("learning_paths")
    .select("id")
    .eq("slug", courseSlug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (pErr) throw new Error(`fetchCourseProgress(${courseSlug}) path: ${pErr.message}`);
  if (!path) return EMPTY_PROGRESS;

  const { data, error } = await db
    .from("course_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("path_id", path.id)
    .maybeSingle();
  if (error) throw new Error(`fetchCourseProgress(${courseSlug}): ${error.message}`);
  return data ? toProgress(data) : EMPTY_PROGRESS;
}

export type LessonCheckpointState = { correct: boolean; attempts: number };

/**
 * Checkpoint state for one lesson, keyed by checkpoint key — for the lesson
 * reader. Lessons with no checkpoints (or no attempts yet) come back empty.
 */
export async function fetchLessonCheckpointState(
  courseSlug: string,
  lessonId: string,
): Promise<Record<string, LessonCheckpointState>> {
  const { db, userId, workspaceId } = await getDbContext();
  const { data: path, error: pErr } = await db
    .from("learning_paths")
    .select("id")
    .eq("slug", courseSlug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (pErr) throw new Error(`fetchLessonCheckpointState(${courseSlug}) path: ${pErr.message}`);
  if (!path) return {};

  const { data: lesson, error: lErr } = await db
    .from("lessons")
    .select("id")
    .eq("path_id", path.id)
    .in("slug", [`${courseSlug}:${lessonId}`, lessonId])
    .maybeSingle();
  if (lErr) throw new Error(`fetchLessonCheckpointState(${courseSlug}:${lessonId}): ${lErr.message}`);
  if (!lesson) return {};

  const { data, error } = await db
    .from("lesson_checkpoints")
    .select("checkpoint_key,correct,attempts")
    .eq("user_id", userId)
    .eq("lesson_id", lesson.id);
  if (error) throw new Error(`fetchLessonCheckpointState(${courseSlug}:${lessonId}): ${error.message}`);

  const out: Record<string, LessonCheckpointState> = {};
  for (const row of data ?? []) {
    out[row.checkpoint_key] = { correct: row.correct, attempts: row.attempts };
  }
  return out;
}
