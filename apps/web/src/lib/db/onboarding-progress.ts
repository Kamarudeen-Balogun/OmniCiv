import "server-only";
import { getDbContext } from "@/lib/db/context";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { fetchCourseProgressMap } from "@/lib/db/learn-progress";
import { EXAMPLE_PROJECT_SLUG } from "@/lib/db/onboarding";
import type { PracticeCategoryId } from "@/lib/data/practice-categories";

/**
 * First-run onboarding state — every item derived from saved data, never from
 * a click on the checklist itself. "Own" means the user did it themselves:
 * the example project OmniCiv seeds at signup (and its two seeded analyses)
 * never counts, so a brand-new account honestly starts at zero.
 *
 *   • category — the practice pack picked at join (null until chosen).
 *   • hasOwnProject — a project exists that isn't the seeded example.
 *   • hasOwnAnalysis — an analysis exists under a project that isn't the
 *     seeded example (the two seeded ones don't count).
 *   • hasLessonStarted — a lesson completed, or a checkpoint attempted: the
 *     only server-side traces that a user actually worked through a lesson.
 *     Opening a lesson page alone leaves no record, so it doesn't count.
 *
 * The fifth item — exploring the methods catalog — has no server-side trace
 * at all (catalog visits are browser-local "recently used"), so the checklist
 * component derives it client-side from localStorage instead.
 */
export type OnboardingProgress = {
  category: PracticeCategoryId | null;
  hasOwnProject: boolean;
  hasOwnAnalysis: boolean;
  hasLessonStarted: boolean;
};

export async function fetchOnboardingProgress(): Promise<OnboardingProgress> {
  const { db, userId, workspaceId } = await getDbContext();

  const [category, ownProjectIds, progress, checkpoints] = await Promise.all([
    fetchMyPracticeCategory(),
    // Own projects: everything in this workspace except the seeded example.
    db
      .from("projects")
      .select("id")
      .eq("workspace_id", workspaceId)
      .neq("slug", EXAMPLE_PROJECT_SLUG)
      .then((r) => (r.data ?? []).map((p) => p.id)),
    fetchCourseProgressMap(),
    // Any checkpoint row at all = the user worked a lesson's interactive part.
    db
      .from("lesson_checkpoints")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .then((r) => r.count ?? 0),
  ]);

  const hasOwnProject = ownProjectIds.length > 0;
  // Analyses under own projects only; guard the empty case so we never issue
  // an `.in(…, [])` that would match everything.
  let hasOwnAnalysis = false;
  if (ownProjectIds.length > 0) {
    const { count, error } = await db
      .from("analyses")
      .select("id", { count: "exact", head: true })
      .in("project_id", ownProjectIds);
    if (!error) hasOwnAnalysis = (count ?? 0) > 0;
  }

  const hasLessonStarted =
    checkpoints > 0 ||
    Object.values(progress).some((p) => p.completedLessons.length > 0);

  return { category, hasOwnProject, hasOwnAnalysis, hasLessonStarted };
}

/** True when every server-derived item is done (the catalog item is separate). */
export function serverItemsDone(p: OnboardingProgress): boolean {
  return p.category !== null && p.hasOwnProject && p.hasOwnAnalysis && p.hasLessonStarted;
}
