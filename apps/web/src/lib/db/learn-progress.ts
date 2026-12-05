import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import type { CourseProgress } from "@/lib/data/learn";
import { EMPTY_PROGRESS } from "@/lib/data/learn";
import { visibleCheckpointKey } from "@/lib/db/courses";

/**
 * Live reads for Learn-mode progress. The authoritative store is
 * `course_progress` (one row per user × learning-path), which mirrors the
 * `CourseProgress` shape the UI renders. (A per-lesson `progress` table
 * also exists in the schema, but nothing ever read its `status` — the
 * write actions stopped mirroring into it in Dec 2026, audit finding
 * #18 — so the course-level aggregate is all we read here.)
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
    lastVisitedAt: row.last_visited_at ?? null,
  };
}

/** slug → { path uuid, pass mark } for every course this identity can see
 *  (global + workspace). The pass mark travels with the id so the progress
 *  map can judge mastery without a second round-trip per course. */
async function visiblePathIdBySlug(
  db: DbClient,
  workspaceId: string,
): Promise<Map<string, { id: string; passPct: number }>> {
  const { data, error } = await db
    .from("learning_paths")
    .select("id,slug,pass_pct")
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`);
  if (error) throw new Error(`learn-progress paths: ${error.message}`);
  const map = new Map<string, { id: string; passPct: number }>();
  for (const p of data ?? []) if (p.slug) map.set(p.slug, { id: p.id, passPct: p.pass_pct ?? 70 });
  return map;
}

/**
 * Course slugs the learner holds a TRACK certificate for. A track
 * certificate is only issued after the learner mastery-passed every
 * course test in the track AND passed the track exam — so it is proof the
 * gate was met at issue time. The progress map re-derives `passed` from
 * today's checkpoint rows, which go stale when a re-publish adds or
 * re-keys checkpoint blocks after the pass (re-run failure 9,
 * 2026-12-02: Surveying & Highways showed "2 of 3 passed" next to a
 * legitimate certificate — one course row carried best_score 100 with
 * passed=false, and the checkpoint derivation vetoed it). A held track
 * certificate therefore restores the pass for its courses; it can only
 * add passes, never take one away. Best-effort: a missing table (or any
 * read error) returns no slugs and the map falls back to the derivation.
 * The certificate itself is never touched.
 */
async function certifiedCourseSlugs(db: DbClient, userId: string): Promise<Set<string>> {
  const out = new Set<string>();
  try {
    const { data, error } = await db
      .from("track_certificates")
      .select("courses")
      .eq("user_id", userId);
    if (error || !data) return out;
    for (const row of data) {
      const courses = (row as { courses?: unknown }).courses;
      if (!Array.isArray(courses)) continue;
      for (const c of courses) {
        if (c && typeof c === "object" && typeof (c as { slug?: unknown }).slug === "string") {
          out.add((c as { slug: string }).slug);
        }
      }
    }
  } catch {
    /* pre-migration or unreadable — no override */
  }
  return out;
}

/**
 * Progress for every course, keyed by course slug — for the Learn catalog.
 * Courses with no saved progress are simply absent (the UI falls back to the
 * empty state). Reads are batched (progress rows + one checkpoint-completeness
 * map for all paths), so this stays a fixed handful of round-trips regardless
 * of catalog size.
 */
export async function fetchCourseProgressMap(): Promise<Record<string, CourseProgress>> {
  const { db, userId, workspaceId } = await getDbContext();
  const bySlug = await visiblePathIdBySlug(db, workspaceId);
  if (bySlug.size === 0) return {};

  const pathIds = [...bySlug.values()].map((v) => v.id);
  const slugByPath = new Map([...bySlug].map(([slug, v]) => [v.id, slug]));
  const passPctByPath = new Map([...bySlug].map(([, v]) => [v.id, v.passPct]));

  // `passed` is derived from mastery here, not read off the stored flag:
  // rows passed before the mastery rule (Learn step 2) were recorded on the
  // test alone, so the flag can still say "passed" for a course whose
  // lesson checks were never done. Same rule as CourseOverview.
  const [{ data, error }, checkpointsByPath, certified] = await Promise.all([
    db.from("course_progress").select("*").eq("user_id", userId).in("path_id", pathIds),
    fetchCourseCheckpointsMap(db, userId, pathIds),
    certifiedCourseSlugs(db, userId),
  ]);
  if (error) throw new Error(`fetchCourseProgressMap: ${error.message}`);

  const out: Record<string, CourseProgress> = {};
  for (const row of data ?? []) {
    const slug = slugByPath.get(row.path_id);
    if (!slug) continue;
    const p = toProgress(row);
    const passPct = passPctByPath.get(row.path_id) ?? 70;
    const checkpointsDone = checkpointsByPath.get(row.path_id) ?? true;
    out[slug] = {
      ...p,
      passed:
        (p.bestScorePct != null && p.bestScorePct >= passPct && checkpointsDone) ||
        certified.has(slug),
    };
  }
  // A held track certificate also restores the pass for a course with NO
  // progress row at all (re-run failure 9, 2026-12-02: the Levelling row
  // was deleted after the pass, so the map had no entry and the track page
  // read "2 of 3 passed" next to a legitimate certificate — while the
  // Learn list, reading the same map, could not agree with it). The
  // certificate is proof the gate was met at issue time; the restored
  // entry carries no test score or lessons — only the pass — so nothing
  // is invented, and the track page and the list now derive from the same
  // map. Courses outside the visible catalog are never added.
  for (const slug of certified) {
    if (bySlug.has(slug) && !out[slug]) out[slug] = { ...EMPTY_PROGRESS, passed: true };
  }
  return out;
}

/** Progress for a single course (empty baseline if none saved yet).
 *  Same pass rule as the map — mastery (test + checkpoints) or a held
 *  track certificate covering the course — so the course page and the
 *  track page can never disagree about the same course. */
export async function fetchCourseProgress(courseSlug: string): Promise<CourseProgress> {
  const { db, userId, workspaceId } = await getDbContext();
  const { data: path, error: pErr } = await db
    .from("learning_paths")
    .select("id,pass_pct")
    .eq("slug", courseSlug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (pErr) throw new Error(`fetchCourseProgress(${courseSlug}) path: ${pErr.message}`);
  if (!path) return EMPTY_PROGRESS;

  const [{ data, error }, checkpointsDone, certified] = await Promise.all([
    db
      .from("course_progress")
      .select("*")
      .eq("user_id", userId)
      .eq("path_id", path.id)
      .maybeSingle(),
    courseCheckpointsComplete(db, userId, path.id),
    certifiedCourseSlugs(db, userId),
  ]);
  if (error) throw new Error(`fetchCourseProgress(${courseSlug}): ${error.message}`);
  // No row at all: a held track certificate covering this course still
  // restores the pass (same rule as the map — re-run failure 9: a deleted
  // row must not read as "not passed" next to a legitimate certificate).
  // The restored entry carries no test score or lessons — only the pass.
  if (!data) return certified.has(courseSlug) ? { ...EMPTY_PROGRESS, passed: true } : EMPTY_PROGRESS;
  const p = toProgress(data);
  const passPct = path.pass_pct ?? 70;
  return {
    ...p,
    passed:
      (p.bestScorePct != null && p.bestScorePct >= passPct && checkpointsDone) ||
      certified.has(courseSlug),
  };
}

/**
 * Stamp the last-visited time for a course — called when the learner opens
 * the course page or any lesson in it. Best-effort: a failed stamp never
 * blocks the page (the banner simply falls back to the last stamped visit).
 * The migration that adds `last_visited_at` must be applied first; until
 * then the column is missing (42703) and the stamp is a silent no-op.
 * The upsert only touches the visit stamp — it never changes scores,
 * attempts, lessons or the pass, and a fresh row takes the column defaults.
 */
export async function touchCourseVisit(courseSlug: string): Promise<void> {
  try {
    const { db, userId, workspaceId } = await getDbContext();
    const bySlug = await visiblePathIdBySlug(db, workspaceId);
    const path = bySlug.get(courseSlug);
    if (!path) return;
    const { error } = await db.from("course_progress").upsert(
      { user_id: userId, path_id: path.id, last_visited_at: new Date().toISOString() },
      { onConflict: "user_id,path_id" },
    );
    if (error) return; // column missing (migration not applied) — silent no-op
  } catch {
    /* best-effort: never block the page */
  }
}

/**
 * Whether every checkpoint in the course is passed — the second half of the
 * mastery pass (Learn step 2). It checks the checkpoint rows directly: a
 * course whose lessons carry no checkpoint blocks at all is vacuously
 * complete, and the test alone decides the pass there. Lesson completion
 * already gates on its own checkpoints, so this is normally equivalent to
 * "all lessons complete" — but it stays true to the checkpoint rows, which
 * is what mastery is defined on.
 */
export async function courseCheckpointsComplete(
  db: DbClient,
  userId: string,
  pathId: string,
): Promise<boolean> {
  const { data: lessons, error: lErr } = await db
    .from("lessons")
    .select("id")
    .eq("path_id", pathId);
  if (lErr) throw new Error(`courseCheckpointsComplete lessons: ${lErr.message}`);
  const lessonIds = (lessons ?? []).map((l) => l.id);
  if (lessonIds.length === 0) return true;

  const { data: blocks, error: bErr } = await db
    .from("lesson_blocks")
    .select("lesson_id,kind,content")
    .in("lesson_id", lessonIds)
    .eq("kind", "checkpoint");
  if (bErr) throw new Error(`courseCheckpointsComplete blocks: ${bErr.message}`);
  const allKeys: string[] = [];
  for (const row of blocks ?? []) {
    // Visible checks only — a stored checkpoint the reader drops is
    // invisible, so no student can ever pass it; counting it here vetoed
    // the course pass forever (same defect as the lesson gate, 2026-12-04).
    const key = visibleCheckpointKey(row);
    if (key) allKeys.push(`${row.lesson_id}:${key}`);
  }
  if (allKeys.length === 0) return true;

  const { data: passed, error: pErr } = await db
    .from("lesson_checkpoints")
    .select("lesson_id,checkpoint_key")
    .eq("user_id", userId)
    .eq("correct", true)
    .in("lesson_id", lessonIds);
  if (pErr) throw new Error(`courseCheckpointsComplete passed: ${pErr.message}`);
  const passedSet = new Set((passed ?? []).map((r) => `${r.lesson_id}:${r.checkpoint_key}`));
  return allKeys.every((k) => passedSet.has(k));
}

/**
 * Checkpoint completeness for many courses at once — the same rule as
 * courseCheckpointsComplete (a course whose lessons carry no checkpoint
 * blocks is vacuously complete), batched into three reads instead of three
 * per course. Used by the progress map so the catalog's "Passed" state is
 * judged on mastery, not on the stored flag.
 */
async function fetchCourseCheckpointsMap(
  db: DbClient,
  userId: string,
  pathIds: string[],
): Promise<Map<string, boolean>> {
  const result = new Map<string, boolean>(pathIds.map((id) => [id, true]));
  const { data: lessons, error: lErr } = await db
    .from("lessons")
    .select("id,path_id")
    .in("path_id", pathIds);
  if (lErr) throw new Error(`fetchCourseCheckpointsMap lessons: ${lErr.message}`);
  const rows = lessons ?? [];
  if (rows.length === 0) return result;
  const lessonIds = rows.map((l) => l.id);
  const pathByLesson = new Map(rows.map((l) => [l.id, l.path_id]));

  const { data: blocks, error: bErr } = await db
    .from("lesson_blocks")
    .select("lesson_id,content")
    .in("lesson_id", lessonIds)
    .eq("kind", "checkpoint");
  if (bErr) throw new Error(`fetchCourseCheckpointsMap blocks: ${bErr.message}`);
  const keysByPath = new Map<string, string[]>();
  for (const row of blocks ?? []) {
    const key = visibleCheckpointKey({ kind: "checkpoint", content: row.content });
    if (!key) continue;
    const pid = pathByLesson.get(row.lesson_id);
    if (!pid) continue;
    const arr = keysByPath.get(pid) ?? [];
    arr.push(`${row.lesson_id}:${key}`);
    keysByPath.set(pid, arr);
  }
  if ([...keysByPath.values()].every((a) => a.length === 0)) return result;

  const { data: passed, error: pErr } = await db
    .from("lesson_checkpoints")
    .select("lesson_id,checkpoint_key")
    .eq("user_id", userId)
    .eq("correct", true)
    .in("lesson_id", lessonIds);
  if (pErr) throw new Error(`fetchCourseCheckpointsMap passed: ${pErr.message}`);
  const passedSet = new Set((passed ?? []).map((r) => `${r.lesson_id}:${r.checkpoint_key}`));
  for (const [pid, keys] of keysByPath) result.set(pid, keys.every((k) => passedSet.has(k)));
  return result;
}

/** Slug wrapper for pages: checkpoint completeness for one course. */
export async function fetchCourseCheckpointsComplete(courseSlug: string): Promise<boolean> {
  const { db, userId, workspaceId } = await getDbContext();
  const { data: path, error: pErr } = await db
    .from("learning_paths")
    .select("id")
    .eq("slug", courseSlug)
    .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
    .maybeSingle();
  if (pErr) throw new Error(`fetchCourseCheckpointsComplete(${courseSlug}) path: ${pErr.message}`);
  if (!path) return true;
  return courseCheckpointsComplete(db, userId, path.id);
}

/**
 * Checkpoint completeness for many users across many courses at once —
 * the class roster read. Returns the `${userId}:${pathId}` keys whose
 * every checkpoint is passed. A course whose lessons carry no checkpoint
 * blocks is vacuously complete for every user, so those keys are all
 * present. Same three reads as the single-user map, plus one user filter.
 */
export async function fetchCheckpointsCompleteForUsers(
  db: DbClient,
  userIds: string[],
  pathIds: string[],
): Promise<Set<string>> {
  const done = new Set<string>();
  if (userIds.length === 0 || pathIds.length === 0) return done;
  const { data: lessons, error: lErr } = await db
    .from("lessons")
    .select("id,path_id")
    .in("path_id", pathIds);
  if (lErr) throw new Error(`fetchCheckpointsCompleteForUsers lessons: ${lErr.message}`);
  const rows = lessons ?? [];
  const pathByLesson = new Map(rows.map((l) => [l.id, l.path_id]));
  // A path with no lessons has nothing to complete — complete for everyone.
  for (const pid of pathIds) {
    if (!rows.some((l) => l.path_id === pid)) {
      for (const uid of userIds) done.add(`${uid}:${pid}`);
    }
  }
  if (rows.length === 0) return done;
  const lessonIds = rows.map((l) => l.id);

  const { data: blocks, error: bErr } = await db
    .from("lesson_blocks")
    .select("lesson_id,content")
    .in("lesson_id", lessonIds)
    .eq("kind", "checkpoint");
  if (bErr) throw new Error(`fetchCheckpointsCompleteForUsers blocks: ${bErr.message}`);
  const keysByPath = new Map<string, string[]>();
  for (const row of blocks ?? []) {
    const key = visibleCheckpointKey({ kind: "checkpoint", content: row.content });
    if (!key) continue;
    const pid = pathByLesson.get(row.lesson_id);
    if (!pid) continue;
    const arr = keysByPath.get(pid) ?? [];
    arr.push(`${row.lesson_id}:${key}`);
    keysByPath.set(pid, arr);
  }
  // A path with no checkpoint blocks is vacuously complete for everyone.
  for (const pid of pathIds) {
    if ((keysByPath.get(pid) ?? []).length === 0) {
      for (const uid of userIds) done.add(`${uid}:${pid}`);
    }
  }
  const pathsWithKeys = [...keysByPath.entries()]
    .filter(([, keys]) => keys.length > 0)
    .map(([pid]) => pid);
  if (pathsWithKeys.length === 0) return done;

  const { data: passed, error: pErr } = await db
    .from("lesson_checkpoints")
    .select("user_id,lesson_id,checkpoint_key")
    .in("user_id", userIds)
    .eq("correct", true)
    .in("lesson_id", lessonIds);
  if (pErr) throw new Error(`fetchCheckpointsCompleteForUsers passed: ${pErr.message}`);
  const passedSet = new Set(
    (passed ?? []).map((r) => `${r.user_id}:${r.lesson_id}:${r.checkpoint_key}`),
  );
  for (const pid of pathsWithKeys) {
    const keys = keysByPath.get(pid) ?? [];
    for (const uid of userIds) {
      if (keys.every((k) => passedSet.has(`${uid}:${k}`))) done.add(`${uid}:${pid}`);
    }
  }
  return done;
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
