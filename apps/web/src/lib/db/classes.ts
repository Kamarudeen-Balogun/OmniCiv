import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/db/database.types";
import {
  generateJoinCode,
  isValidJoinCode,
  normaliseJoinCode,
} from "@/lib/classes/code";
import { validateMemberIdentity } from "@/lib/classes/identity";
import {
  CLASS_TEST_TRIALS_MAX,
  CLASS_TEST_TRIALS_MIN,
  classTrialsLeft,
  isValidMaxTrials,
  resolveMaxTrials,
} from "@/lib/classes/class-test";
import {
  buildClassRosterProgress,
  type ClassTestRow,
  type RosterStudentProgress,
} from "@/lib/classes/progress";
import {
  buildLeaderboard,
  type LeaderboardEntry,
  type RankedLeaderboardEntry,
} from "@/lib/classes/leaderboard";
import {
  buildOverallBoard,
  type OverallCourseResult,
  type OverallStudentInput,
  type OverallStudentRow,
} from "@/lib/classes/overall";
import { fetchCheckpointsCompleteForUsers } from "@/lib/db/learn-progress";
import { fetchCourseMetas } from "@/lib/db/courses";
import type { CourseStatus } from "@/lib/data/learn";
import { assignCourseRefusal } from "@/lib/classes/course-status";

type DbClient = SupabaseClient<Database>;

export type ClassRole = "lecturer" | "student";

export type ClassSummary = {
  id: string;
  name: string;
  institution: string | null;
  term: string | null;
  joinCode: string;
  myRole: ClassRole;
  memberCount: number;
  assignmentCount: number;
  createdAt: string;
  /** Lecturer-gated (2026-12-06): students see the leaderboard only
      when the lecturer turned it on for this class. Default off. */
  leaderboardVisible: boolean;
};

export type ClassMemberView = {
  userId: string;
  name: string | null;
  email: string | null;
  /** Matric number given at join time (students only; null for lecturers and
      for members who joined before identity was collected). */
  matricNumber: string | null;
  role: ClassRole;
  joinedAt: string;
  isYou: boolean;
};

export type ClassAssignmentView = {
  courseSlug: string;
  title: string;
  lessonsTotal: number;
  passPct: number;
  status: CourseStatus;
  dueAt: string | null;
  assignedBy: string | null;
  /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
  maxTrials: number;
};

export type ClassDetail = {
  id: string;
  name: string;
  institution: string | null;
  term: string | null;
  joinCode: string;
  myRole: ClassRole;
  /** Lecturer-gated (2026-12-06): students see the leaderboard only
      when this is on. False until the migration is applied, and false
      for every class until its lecturer flips the toggle. */
  leaderboardVisible: boolean;
  members: ClassMemberView[];
  assignments: ClassAssignmentView[];
  /** Lecturer: every student × assigned course. Student: only their own rows. */
  progress: RosterStudentProgress[];
  studentIds: string[];
  sharingReady: boolean;
};

const MIGRATION_ERROR =
  "Classes need the pending database update — ask the owner to apply the migration first.";

function isMissingTable(error: { code?: string } | null | undefined): boolean {
  return error?.code === "42P01";
}

/** Best-effort display names from profiles (same shape as project-members). */
async function memberNames(db: DbClient, userIds: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (!userIds.length) return names;
  try {
    const { data } = await db.from("profiles").select("id, full_name").in("id", userIds);
    for (const p of data ?? []) if (p.full_name) names.set(p.id, p.full_name);
  } catch {
    // Rows stay unnamed-but-listed.
  }
  return names;
}

/** Best-effort emails from Auth (admin client, same as project-members). */
async function memberEmails(userIds: string[]): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  if (!userIds.length) return emails;
  try {
    const admin = getAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users ?? []) {
      if (u.email) emails.set(u.id, u.email);
    }
  } catch {
    // Rows stay unnamed-but-listed.
  }
  return emails;
}

/** My role on one class: the member row, or lecturer when I created it. */
async function myClassRole(
  db: DbClient,
  userId: string,
  classId: string,
): Promise<ClassRole | null> {
  const { data: member } = await db
    .from("class_members")
    .select("role")
    .eq("class_id", classId)
    .eq("user_id", userId)
    .maybeSingle();
  if (member?.role === "lecturer" || member?.role === "student") {
    return member.role as ClassRole;
  }
  const { data: klass } = await db
    .from("classes")
    .select("created_by")
    .eq("id", classId)
    .maybeSingle();
  if (klass?.created_by === userId) return "lecturer";
  return null;
}

/** Classes I belong to, teaching first, then enrolled. */
export async function fetchMyClasses(): Promise<{
  classes: ClassSummary[];
  sharingReady: boolean;
}> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { classes: [], sharingReady: false };
  }
  const { db, userId } = ctx;
  try {
    const { data: mine, error: mErr } = await db
      .from("class_members")
      .select("class_id, role")
      .eq("user_id", userId);
    if (mErr) return { classes: [], sharingReady: !isMissingTable(mErr) };
    const rows = mine ?? [];
    if (rows.length === 0) return { classes: [], sharingReady: true };
    const ids = rows.map((r) => r.class_id);
    const roleByClass = new Map(rows.map((r) => [r.class_id, r.role as ClassRole]));
    const [classesRes, membersRes, assignmentsRes] = await Promise.all([
      // leaderboard_visible is new (20261206180000): until the migration
      // is applied the column does not exist — retry without it (42703)
      // and the classes just read as not sharing their leaderboard.
      (async () => {
        const first = await db
          .from("classes")
          .select("id, name, institution, term, join_code, created_at, leaderboard_visible")
          .in("id", ids);
        if (first.error && first.error.code === "42703") {
          return db
            .from("classes")
            .select("id, name, institution, term, join_code, created_at")
            .in("id", ids);
        }
        return first;
      })(),
      db.from("class_members").select("class_id").in("class_id", ids),
      db.from("class_assignments").select("class_id").in("class_id", ids),
    ]);
    if (classesRes.error) return { classes: [], sharingReady: !isMissingTable(classesRes.error) };
    const memberCount = new Map<string, number>();
    for (const m of membersRes.data ?? []) {
      memberCount.set(m.class_id, (memberCount.get(m.class_id) ?? 0) + 1);
    }
    const assignmentCount = new Map<string, number>();
    for (const a of assignmentsRes.data ?? []) {
      assignmentCount.set(a.class_id, (assignmentCount.get(a.class_id) ?? 0) + 1);
    }
    const out: ClassSummary[] = (classesRes.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      institution: c.institution,
      term: c.term,
      joinCode: c.join_code,
      myRole: roleByClass.get(c.id) ?? "student",
      memberCount: memberCount.get(c.id) ?? 0,
      assignmentCount: assignmentCount.get(c.id) ?? 0,
      createdAt: c.created_at,
      leaderboardVisible:
        (c as { leaderboard_visible?: boolean | null }).leaderboard_visible ?? false,
    }));
    // Teaching first, then enrolled; newest first inside each group.
    out.sort((a, b) => {
      if (a.myRole !== b.myRole) return a.myRole === "lecturer" ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return { classes: out, sharingReady: true };
  } catch {
    return { classes: [], sharingReady: false };
  }
}

/**
 * Roster progress for a set of students across the assigned courses.
 * `db` is the admin client for a lecturer (reads are own-rows only under
 * RLS) and the caller's own client for a student (own rows).
 * Reads are scoped to exactly these students and these paths.
 *
 * Score and pass come ONLY from the students' class attempts
 * (class_test_attempts) — a prior personal pass never shows here. Lessons
 * done still counts what the student worked through in Learn; the class
 * re-takes the test, not the lessons.
 */
export async function fetchRosterProgress(
  db: DbClient,
  classId: string,
  studentIds: string[],
  courses: { slug: string; title: string; maxTrials?: number | null }[],
): Promise<RosterStudentProgress[]> {
  if (studentIds.length === 0 || courses.length === 0) return [];
  const slugs = courses.map((c) => c.slug);
  const admin = getAdminClient();
  const { data: paths } = await admin
    .from("learning_paths")
    .select("id, slug, pass_pct")
    .in("slug", slugs);
  const pathBySlug = new Map<string, { id: string; passPct: number }>();
  for (const p of paths ?? []) {
    if (!p.slug) continue;
    // Prefer the shared catalog row over a workspace-authored copy of the
    // same slug (the catalog is what the assign picker lists).
    if (!pathBySlug.has(p.slug)) {
      pathBySlug.set(p.slug, { id: p.id, passPct: p.pass_pct ?? 70 });
    }
  }
  const pathIds = [...pathBySlug.values()].map((v) => v.id);
  if (pathIds.length === 0) return [];
  const titleBySlug = new Map(courses.map((c) => [c.slug, c.title]));
  const maxBySlug = new Map(courses.map((c) => [c.slug, c.maxTrials ?? null]));

  const [lessonsRes, progressRes, checkpoints, classRes] = await Promise.all([
    admin.from("lessons").select("id, path_id").in("path_id", pathIds),
    db
      .from("course_progress")
      .select("user_id, path_id, completed_lessons")
      .in("user_id", studentIds)
      .in("path_id", pathIds),
    fetchCheckpointsCompleteForUsers(db, studentIds, pathIds),
    // best_attempt is read for the overall board (first-try passes). A
    // table that predates the column answers 42703 — retry without it and
    // those rows just show an unknown best trial.
    (async () => {
      const first = await db
        .from("class_test_attempts")
        .select("user_id, course_slug, attempts, best_score_pct, best_attempt")
        .eq("class_id", classId)
        .in("user_id", studentIds)
        .in("course_slug", slugs);
      if (first.error && first.error.code === "42703") {
        return db
          .from("class_test_attempts")
          .select("user_id, course_slug, attempts, best_score_pct")
          .eq("class_id", classId)
          .in("user_id", studentIds)
          .in("course_slug", slugs);
      }
      return first;
    })(),
  ]);
  const lessonCount = new Map<string, number>();
  for (const l of lessonsRes.data ?? []) {
    if (!l.path_id) continue;
    lessonCount.set(l.path_id, (lessonCount.get(l.path_id) ?? 0) + 1);
  }
  const rosterCourses = slugs.map((slug) => {
    const p = pathBySlug.get(slug);
    return {
      slug,
      title: titleBySlug.get(slug) ?? slug,
      lessonsTotal: p ? (lessonCount.get(p.id) ?? 0) : 0,
      passPct: p?.passPct ?? 70,
      maxTrials: maxBySlug.get(slug) ?? null,
    };
  });
  // Pre-migration (class_test_attempts not created yet): the roster just
  // shows no class attempts — every student reads "no test yet", never a
  // personal pass. The class page's banner already says the database
  // update is pending when the older classes tables are missing.
  const classRows: ClassTestRow[] = (classRes.data ?? []).map((r) => ({
    user_id: r.user_id,
    course_slug: r.course_slug,
    attempts: r.attempts ?? 0,
    best_score_pct: r.best_score_pct != null ? Number(r.best_score_pct) : null,
    best_attempt:
      (r as { best_attempt?: number | null }).best_attempt ?? null,
  }));
  return buildClassRosterProgress(
    studentIds,
    rosterCourses,
    new Map(slugs.map((s) => [s, pathBySlug.get(s)?.id ?? ""])),
    classRows,
    (progressRes.data ?? []).map((r) => ({
      user_id: r.user_id,
      path_id: r.path_id,
      completed_lessons: r.completed_lessons ?? [],
    })),
    checkpoints,
  );
}

export type ClassTestState = {
  classId: string;
  className: string;
  dueAt: string | null;
  attempts: number;
  bestScorePct: number | null;
  bestPoints: number;
  passed: boolean;
  trialsLeft: number;
  /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
  maxTrials: number;
};

/**
 * Validate a class-test context for the caller: they must be a student
 * member of the class and the course must be assigned to it. Lecturers
 * don't sit class tests. Returns the class name + due date + trial
 * budget for display.
 */
export async function resolveClassTestContext(
  db: DbClient,
  userId: string,
  classId: string,
  courseSlug: string,
): Promise<
  | { ok: true; className: string; dueAt: string | null; maxTrials: number }
  | { ok: false; error: string }
> {
  const role = await myClassRole(db, userId, classId);
  if (role !== "student") {
    return { ok: false, error: "Class tests are for students in the class." };
  }
  // max_trials is new (20261202070000): until the migration is applied
  // the column does not exist — retry the read without it (42703) and
  // the assignment just reads as the default 3.
  const first = await db
    .from("class_assignments")
    .select("due_at, max_trials")
    .eq("class_id", classId)
    .eq("course_slug", courseSlug)
    .maybeSingle();
  let assignment: { due_at: string | null; max_trials?: number | null } | null = first.data;
  let aErr = first.error;
  if (first.error && first.error.code === "42703") {
    const retry = await db
      .from("class_assignments")
      .select("due_at")
      .eq("class_id", classId)
      .eq("course_slug", courseSlug)
      .maybeSingle();
    assignment = retry.data;
    aErr = retry.error;
  }
  if (aErr) {
    if (isMissingTable(aErr)) return { ok: false, error: MIGRATION_ERROR };
    return { ok: false, error: aErr.message };
  }
  if (!assignment) {
    return { ok: false, error: "That course is not assigned to this class." };
  }
  const { data: klass } = await db
    .from("classes")
    .select("name")
    .eq("id", classId)
    .maybeSingle();
  return {
    ok: true,
    className: klass?.name ?? "Class",
    dueAt: assignment.due_at ?? null,
    maxTrials: resolveMaxTrials(assignment.max_trials ?? null),
  };
}

/** The caller's class-test state for one assigned course (0 trials when new). */
export async function fetchClassTestState(
  classId: string,
  courseSlug: string,
): Promise<{ ok: true; state: ClassTestState } | { ok: false; error: string }> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to take the class test." };
  }
  const { db, userId } = ctx;
  const resolved = await resolveClassTestContext(db, userId, classId, courseSlug);
  if (!resolved.ok) return resolved;
  const { data, error } = await db
    .from("class_test_attempts")
    .select("attempts, best_score_pct, best_points, passed")
    .eq("class_id", classId)
    .eq("user_id", userId)
    .eq("course_slug", courseSlug)
    .maybeSingle();
  if (error) {
    if (isMissingTable(error)) {
      return {
        ok: false,
        error:
          "The class test store isn't ready yet — ask the owner to apply the database update, then try again.",
      };
    }
    return { ok: false, error: error.message };
  }
  const attempts = data?.attempts ?? 0;
  return {
    ok: true,
    state: {
      classId,
      className: resolved.className,
      dueAt: resolved.dueAt,
      attempts,
      bestScorePct: data?.best_score_pct != null ? Number(data.best_score_pct) : null,
      bestPoints: data?.best_points ?? 0,
      passed: data?.passed ?? false,
      trialsLeft: classTrialsLeft(attempts, resolved.maxTrials),
      maxTrials: resolved.maxTrials,
    },
  };
}

/** One class: header, members, assignments, and the progress roster. */
export async function fetchClassDetail(classId: string): Promise<{
  detail: ClassDetail | null;
  sharingReady: boolean;
}> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { detail: null, sharingReady: false };
  }
  const { db, userId } = ctx;
  try {
    // leaderboard_visible is new (20261206180000): until the migration
    // is applied the column does not exist — retry without it (42703)
    // and the class just reads as not sharing its leaderboard.
    const klassRes = await (async () => {
      const first = await db
        .from("classes")
        .select("id, name, institution, term, join_code, created_by, leaderboard_visible")
        .eq("id", classId)
        .maybeSingle();
      if (first.error && first.error.code === "42703") {
        return db
          .from("classes")
          .select("id, name, institution, term, join_code, created_by")
          .eq("id", classId)
          .maybeSingle();
      }
      return first;
    })();
    const { data: klass, error: kErr } = klassRes;
    if (kErr) return { detail: null, sharingReady: !isMissingTable(kErr) };
    if (!klass) return { detail: null, sharingReady: true };
    const myRole = await myClassRole(db, userId, classId);
    if (!myRole) return { detail: null, sharingReady: true };

    const [membersRes, assignmentsRes] = await Promise.all([
      db
        .from("class_members")
        .select("user_id, role, joined_at, full_name, matric_number")
        .eq("class_id", classId)
        .order("joined_at", { ascending: true }),
      // max_trials is new (20261202070000): until the migration is
      // applied the column does not exist — retry without it (42703)
      // and the assignments just read as the default 3.
      (async () => {
        const first = await db
          .from("class_assignments")
          .select("course_slug, due_at, assigned_by, max_trials")
          .eq("class_id", classId)
          .order("created_at", { ascending: true });
        if (first.error && first.error.code === "42703") {
          return db
            .from("class_assignments")
            .select("course_slug, due_at, assigned_by")
            .eq("class_id", classId)
            .order("created_at", { ascending: true });
        }
        return first;
      })(),
    ]);
    const memberRows = membersRes.data ?? [];
    const assignmentRows = assignmentsRes.data ?? [];
    // Pre-migration (identity columns not added yet): the class still
    // renders its banner instead of a silently empty roster — 42703 is a
    // missing column, 42P01 a missing table.
    if (membersRes.error && (membersRes.error.code === "42P01" || membersRes.error.code === "42703")) {
      return { detail: null, sharingReady: false };
    }
    const userIds = memberRows.map((m) => m.user_id);
    const [names, emails, metas] = await Promise.all([
      memberNames(db, userIds),
      memberEmails(userIds),
      fetchCourseMetas().catch(() => []),
    ]);
    const metaBySlug = new Map(metas.map((m) => [m.id, m]));
    const members: ClassMemberView[] = memberRows.map((m) => ({
      userId: m.user_id,
      // The name given at join time wins — it is what the student chose to
      // be recognised by; the profile name is only a fallback for lecturer
      // rows and members who joined before identity was collected.
      name: m.full_name ?? names.get(m.user_id) ?? null,
      email: emails.get(m.user_id) ?? null,
      matricNumber: m.matric_number ?? null,
      role: m.role as ClassRole,
      joinedAt: m.joined_at,
      isYou: m.user_id === userId,
    }));
    const assignments: ClassAssignmentView[] = assignmentRows.map((a) => {
      const meta = metaBySlug.get(a.course_slug);
      return {
        courseSlug: a.course_slug,
        title: meta?.title ?? a.course_slug,
        lessonsTotal: meta?.lessonCount ?? 0,
        passPct: meta?.passPct ?? 70,
        // No catalog meta (course removed, or the catalog read failed):
        // the course cannot be opened, so it reads as unpublished, never
        // "coming soon" — the lecturer's fix is to publish it, not wait.
        status: meta?.status ?? "unpublished",
        dueAt: a.due_at,
        assignedBy: a.assigned_by,
        maxTrials: resolveMaxTrials(
          (a as { max_trials?: number | null }).max_trials ?? null,
        ),
      };
    });

    // Roster: the lecturer sees every student; a student sees only
    // themselves. The lecturer's read goes through the admin client because
    // progress rows are own-rows only under RLS — scoped here to exactly
    // this class's students and its assigned courses. Score and pass come
    // from the class attempts only; a personal pass never shows here.
    const studentIds = memberRows
      .filter((m) => m.role === "student")
      .map((m) => m.user_id);
    const progressDb = myRole === "lecturer" ? getAdminClient() : db;
    const progressUserIds = myRole === "lecturer" ? studentIds : [userId];
    const progress = await fetchRosterProgress(
      progressDb,
      klass.id,
      progressUserIds,
      assignments.map((a) => ({ slug: a.courseSlug, title: a.title, maxTrials: a.maxTrials })),
    );

    return {
      detail: {
        id: klass.id,
        name: klass.name,
        institution: klass.institution,
        term: klass.term,
        joinCode: klass.join_code,
        myRole,
        leaderboardVisible:
          (klass as { leaderboard_visible?: boolean | null }).leaderboard_visible ?? false,
        members,
        assignments,
        progress,
        studentIds,
        sharingReady: true,
      },
      sharingReady: true,
    };
  } catch {
    return { detail: null, sharingReady: false };
  }
}

export type LeaderboardCourseBoard = {
  courseSlug: string;
  title: string;
  passPct: number;
  /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
  maxTrials: number;
  /** Ranked rows the caller may see. Lecturer: all. Student: only their own row. */
  ranked: RankedLeaderboardEntry[];
  /** Students with no class attempt for this course (lecturer only). */
  notAttempted: { userId: string; name: string }[];
  /** True when the caller is a student who has not attempted this course. */
  viewerNotAttempted: boolean;
};

export type ClassLeaderboard = {
  classId: string;
  className: string;
  myRole: ClassRole;
  /** Lecturer-gated (2026-12-06): false until the lecturer shares it. */
  leaderboardVisible: boolean;
  boards: LeaderboardCourseBoard[];
};

/**
 * One board per assigned course for a given viewer — shared by the
 * leaderboard page and the student preview, so the ranking math and the
 * visibility rule live in exactly one place.
 *
 * VISIBILITY (enforced here, server-side, not just in the UI): the full
 * board is for the lecturer only (viewerIsLecturer). Anyone else gets
 * only their own ranked row — their rank is computed from the full list
 * (which needs every score) and then the other rows are dropped before
 * anything leaves this function, per the class rule "Only your lecturer
 * sees your progress. Other students see your name, not your scores."
 * The read goes through the admin client because RLS lets a student
 * select only their own class_test_attempts rows; the filter here is
 * the enforcement.
 *
 * Pre-migration (best_attempt column not created yet): the read retries
 * without the column (42703) and those rows show "best trial unknown";
 * a missing table (42P01) just reads as no attempts.
 */
async function fetchLeaderboardBoards(
  detail: ClassDetail,
  viewerUserId: string,
  viewerIsLecturer: boolean,
): Promise<LeaderboardCourseBoard[]> {
  const slugs = detail.assignments.map((a) => a.courseSlug);
  if (slugs.length === 0) return [];
  const admin = getAdminClient();
  type AttemptRow = {
    user_id: string;
    course_slug: string;
    attempts: number | null;
    best_score_pct: number | null;
    best_attempt?: number | null;
    passed: boolean | null;
  };
  let attemptRows: AttemptRow[] = [];
  // Literal select strings (not a helper taking `string`): Supabase's
  // types only infer the row shape from a literal.
  const first = await admin
    .from("class_test_attempts")
    .select("user_id, course_slug, attempts, best_score_pct, best_attempt, passed")
    .eq("class_id", detail.id)
    .in("course_slug", slugs);
  if (first.error && first.error.code === "42703") {
    const retry = await admin
      .from("class_test_attempts")
      .select("user_id, course_slug, attempts, best_score_pct, passed")
      .eq("class_id", detail.id)
      .in("course_slug", slugs);
    if (!retry.error) attemptRows = (retry.data ?? []) as AttemptRow[];
  } else if (!first.error) {
    attemptRows = (first.data ?? []) as AttemptRow[];
  }
  const students = detail.members.filter((m) => m.role === "student");
  return detail.assignments.map((a) => {
    const rowByUser = new Map(
      attemptRows
        .filter((r) => r.course_slug === a.courseSlug)
        .map((r) => [r.user_id, r]),
    );
    const entries: LeaderboardEntry[] = students.map((s) => {
      const r = rowByUser.get(s.userId);
      return {
        userId: s.userId,
        name: s.name ?? s.email ?? "Student",
        bestScorePct: r?.best_score_pct != null ? Number(r.best_score_pct) : null,
        bestAttempt: r?.best_attempt ?? null,
        attempts: r?.attempts ?? 0,
        passed: r?.passed ?? false,
      };
    });
    const { ranked, notAttempted } = buildLeaderboard(entries);
    return {
      courseSlug: a.courseSlug,
      title: a.title,
      passPct: a.passPct,
      maxTrials: a.maxTrials,
      ranked: viewerIsLecturer
        ? ranked
        : ranked.filter((e) => e.userId === viewerUserId),
      notAttempted: viewerIsLecturer
        ? notAttempted.map((e) => ({ userId: e.userId, name: e.name }))
        : [],
      viewerNotAttempted: !viewerIsLecturer && !rowByUser.has(viewerUserId),
    };
  });
}

/**
 * Leaderboard data for one class — one board per assigned course.
 *
 * Owner's rules (2026-12-01): each student's ranking point is their
 * HIGHEST class-test pass (best score across their trials), and the
 * board shows WHICH trial gave them that point. Ties: fewer trials used,
 * then the earliest best trial, then name.
 */
export async function fetchClassLeaderboard(
  classId: string,
): Promise<{ ok: true; board: ClassLeaderboard } | { ok: false; error: string }> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to see the leaderboard." };
  }
  const { detail } = await fetchClassDetail(classId);
  if (!detail) return { ok: false, error: "Class not found." };
  const { userId } = ctx;
  const isLecturer = detail.myRole === "lecturer";
  // Lecturer-gated (2026-12-06): while the toggle is off, a student gets
  // nothing — no rows, no page. The lecturer still previews the board.
  if (!detail.leaderboardVisible && !isLecturer) {
    return { ok: false, error: "The lecturer hasn't shared this class's leaderboard yet." };
  }
  const boards = await fetchLeaderboardBoards(detail, userId, isLecturer);
  return {
    ok: true,
    board: {
      classId,
      className: detail.name,
      myRole: detail.myRole,
      leaderboardVisible: detail.leaderboardVisible,
      boards,
    },
  };
}

/** One assigned course in a student profile: the student's full record on it. */
export type StudentProfileCourseRow = {
  courseSlug: string;
  title: string;
  lessonsDone: number;
  lessonsTotal: number;
  /** Best class-test score; null until the first class trial. */
  bestScorePct: number | null;
  /** The trial (1–max) that produced the best score; null when unknown. */
  bestAttempt: number | null;
  /** Class trials used (0–max). */
  attempts: number;
  /** Trials this assignment allows — the lecturer's setting, 3 unless set. */
  maxTrials: number;
  passed: boolean;
  /** Rank on this course's board, computed from the full list first;
      null until the first class trial (unattempted students are never ranked). */
  rank: number | null;
};

/**
 * A student profile: the lecturer's view of ONE student's full record in
 * THIS class, all in one place. Not the class as the student sees it —
 * the lecturer's record of the student.
 */
export type StudentProfile = {
  classId: string;
  className: string;
  institution: string | null;
  term: string | null;
  /** Identity in this class: name, matric, email and joined date are what
      the class roster already shows the lecturer — nothing more. */
  student: {
    userId: string;
    name: string;
    matricNumber: string | null;
    email: string | null;
    joinedAt: string;
  };
  /** Mean best class-test score across attempted courses only (same
      formula as the overall-best board, 1 decimal); null until the first
      class trial. */
  overallScore: number | null;
  /** Overall rank among the class's students with a class attempt,
      computed from the full list first; null until the first trial. */
  overallRank: number | null;
  /** Students in this class with at least one class attempt. */
  rankedStudents: number;
  attemptedCourses: number;
  passedCourses: number;
  assignedCourses: number;
  /** One row per assigned course. */
  courses: StudentProfileCourseRow[];
};

/**
 * Student profile for the lecturer: one student's full record in one
 * class — identity, overall standing, and every assigned course. The
 * lecturer picks the student on the class page; joining as a student is
 * refused instead (see joinClass).
 *
 * PRIVACY BOUNDARY (owner's rule, 2026-12-01): the profile is limited
 * to the scope of the class ONLY. The student's personal projects,
 * analyses, personal points, personal progress and certificates are
 * never read here — this loader touches only class tables (classes,
 * class_members, class_assignments, class_test_attempts) plus the
 * roster's lessons-done counts, which are class-scoped data the
 * lecturer's roster already shows. The roster no longer selects the
 * personal best-score column at all (see fetchRosterProgress), so no
 * personal score ever reaches the roster or a profile.
 *
 * READ-ONLY + NON-ENROLLING: this loader performs only SELECTs — no
 * class_members row, no class_test_attempts row, no learn_activity, no
 * points and no certificate is ever written by a profile. The profile
 * page renders no answer/submit control, and the record-attempt action
 * refuses lecturers server-side (resolveClassTestContext requires a
 * student role), so a profile can never record an attempt even by a
 * hand-crafted request.
 *
 * Server-side enforcement: the caller must be a lecturer of this class
 * and the target must be an enrolled student of this class. A student
 * can never view another student's profile, and a lecturer can never
 * view a profile in a class they do not teach — both are refused here,
 * not just in the UI.
 */
export async function fetchStudentProfile(
  classId: string,
  studentUserId: string,
): Promise<{ ok: true; profile: StudentProfile } | { ok: false; error: string }> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to view a student profile." };
  }
  const { detail } = await fetchClassDetail(classId);
  if (!detail) return { ok: false, error: "Class not found." };
  if (detail.myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can view a student profile in this class." };
  }
  const student = detail.members.find(
    (m) => m.userId === studentUserId && m.role === "student",
  );
  if (!student) {
    return { ok: false, error: "That student is not in this class." };
  }
  const students = detail.members.filter((m) => m.role === "student");
  const progressByKey = new Map(
    detail.progress.map((p) => [`${p.userId}:${p.courseSlug}`, p]),
  );
  // Overall standing in THIS class: the same formula as the overall-best
  // board (mean best score over attempted courses only), ranked from the
  // full list of the class's students first.
  const inputs: OverallStudentInput[] = students.map((s) => ({
    userId: s.userId,
    name: s.name ?? s.email ?? "Student",
    matricNumber: s.matricNumber,
    courses: detail.assignments.map((a) => {
      const row = progressByKey.get(`${s.userId}:${a.courseSlug}`);
      const course: OverallCourseResult = {
        classId: detail.id,
        className: detail.name,
        courseSlug: a.courseSlug,
        title: a.title,
        bestScorePct: row?.bestScorePct ?? null,
        bestAttempt: row?.bestAttempt ?? null,
        attempts: row?.classAttempts ?? 0,
        passed: row?.passed ?? false,
        lessonsDone: row?.lessonsDone ?? 0,
        lessonsTotal: row?.lessonsTotal ?? a.lessonsTotal,
      };
      return course;
    }),
  }));
  const { ranked } = buildOverallBoard(inputs);
  const overallRow = ranked.find((r) => r.userId === studentUserId) ?? null;
  // Per-course ranks: the board is built from the full list, then only
  // the target student's row is kept — the rank shown is their true rank.
  const boards = await fetchLeaderboardBoards(detail, studentUserId, false);
  const rankByCourse = new Map(
    boards.map((b) => [b.courseSlug, b.ranked[0]?.rank ?? null]),
  );
  const myRows = detail.progress.filter((p) => p.userId === studentUserId);
  return {
    ok: true,
    profile: {
      classId: detail.id,
      className: detail.name,
      institution: detail.institution,
      term: detail.term,
      student: {
        userId: student.userId,
        name: student.name ?? student.email ?? "Student",
        matricNumber: student.matricNumber,
        email: student.email,
        joinedAt: student.joinedAt,
      },
      overallScore: overallRow?.overallScore ?? null,
      overallRank: overallRow?.rank ?? null,
      rankedStudents: ranked.length,
      attemptedCourses: overallRow?.attemptedCourses ?? 0,
      passedCourses: myRows.filter((p) => p.passed).length,
      assignedCourses: detail.assignments.length,
      courses: detail.assignments.map((a) => {
        const row = progressByKey.get(`${studentUserId}:${a.courseSlug}`);
        return {
          courseSlug: a.courseSlug,
          title: a.title,
          lessonsDone: row?.lessonsDone ?? 0,
          lessonsTotal: row?.lessonsTotal ?? a.lessonsTotal,
          bestScorePct: row?.bestScorePct ?? null,
          bestAttempt: row?.bestAttempt ?? null,
          attempts: row?.classAttempts ?? 0,
          maxTrials: a.maxTrials,
          passed: row?.passed ?? false,
          rank: rankByCourse.get(a.courseSlug) ?? null,
        };
      }),
    },
  };
}


export type OverallBoard = {
  viewerKind: "lecturer" | "student";
  /** Classes aggregated: the ones I teach (lecturer) or am in (student). */
  classes: { id: string; name: string }[];
  ranked: OverallStudentRow[];
  /** Students with no class attempt anywhere (lecturer only). */
  notAttempted: { userId: string; name: string }[];
  /** Classes in scope whose leaderboard the lecturer has NOT shared
      (lecturer only; always empty for a student). The board still shows
      them to the lecturer as a preview — students never see them here. */
  hiddenClassNames: string[];
};

/**
 * The lecturer's overall-best board — one ranking across every class
 * they created, combining each student's best class-test scores AND
 * lessons done across every assigned course in every class. The formula
 * lives in lib/classes/overall.ts (mean best score over attempted
 * courses; unattempted courses never count).
 *
 * VISIBILITY (same rule as the per-class board, enforced here,
 * server-side): the full board is for the lecturer only. A student who
 * teaches nothing gets only their own overall row — their rank is
 * computed from the full list (which needs every score) and then the
 * other rows are dropped before anything leaves this function. A user
 * who both teaches and is enrolled sees the lecturer board over the
 * classes they teach.
 *
 * LECTURER-GATED (2026-12-06): a class contributes to a student's
 * overall board only when its lecturer turned the leaderboard on. The
 * lecturer themself still sees the whole board as a preview, with the
 * unshared classes named so they know what students cannot see. When
 * none of a student's classes is shared, the board refuses outright.
 *
 * The aggregate reads through the admin client because progress rows
 * are own-rows only under RLS; membership is checked per class through
 * fetchClassDetail first, so a class the caller is not in contributes
 * nothing. Class-side data only — personal points, badges and personal
 * best scores are never read.
 */
export async function fetchOverallBoard(): Promise<
  { ok: true; board: OverallBoard } | { ok: false; error: string }
> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to see the overall board." };
  }
  const { userId } = ctx;
  const { classes } = await fetchMyClasses();
  const teaching = classes.filter((c) => c.myRole === "lecturer");
  const enrolled = classes.filter((c) => c.myRole === "student");
  const viewerKind = teaching.length > 0 ? "lecturer" : "student";
  const scope = teaching.length > 0 ? teaching : enrolled;
  if (scope.length === 0) {
    return {
      ok: false,
      error: "Join or create a class first — your overall board appears once you teach or join one.",
    };
  }
  const admin = getAdminClient();
  const byUser = new Map<string, OverallStudentInput>();
  const contributing: { id: string; name: string }[] = [];
  const hiddenClassNames: string[] = [];
  for (const summary of scope) {
    const { detail } = await fetchClassDetail(summary.id);
    if (!detail) continue;
    // Lecturer-gated (2026-12-06): a class counts towards a student's
    // overall board only when its lecturer shared the leaderboard. The
    // lecturer still sees the whole board as a preview.
    if (!detail.leaderboardVisible) {
      if (viewerKind === "lecturer") hiddenClassNames.push(detail.name);
      continue;
    }
    contributing.push({ id: summary.id, name: detail.name });
    const students = detail.members.filter((m) => m.role === "student");
    if (students.length === 0 || detail.assignments.length === 0) continue;
    const progress = await fetchRosterProgress(
      admin,
      summary.id,
      students.map((s) => s.userId),
      detail.assignments.map((a) => ({ slug: a.courseSlug, title: a.title, maxTrials: a.maxTrials })),
    );
    const progressByKey = new Map(
      progress.map((p) => [`${p.userId}:${p.courseSlug}`, p]),
    );
    for (const s of students) {
      let input = byUser.get(s.userId);
      if (!input) {
        input = {
          userId: s.userId,
          name: s.name ?? s.email ?? "Student",
          matricNumber: s.matricNumber,
          courses: [],
        };
        byUser.set(s.userId, input);
      }
      for (const a of detail.assignments) {
        const row = progressByKey.get(`${s.userId}:${a.courseSlug}`);
        const course: OverallCourseResult = {
          classId: summary.id,
          className: detail.name,
          courseSlug: a.courseSlug,
          title: a.title,
          bestScorePct: row?.bestScorePct ?? null,
          bestAttempt: row?.bestAttempt ?? null,
          attempts: row?.classAttempts ?? 0,
          passed: row?.passed ?? false,
          lessonsDone: row?.lessonsDone ?? 0,
          lessonsTotal: row?.lessonsTotal ?? a.lessonsTotal,
        };
        input.courses.push(course);
      }
    }
  }
  const { ranked, notAttempted } = buildOverallBoard([...byUser.values()]);
  // Lecturer-gated (2026-12-06): when no class in scope is shared, the
  // board refuses outright instead of showing an empty ranking — the
  // lecturer flips the toggle in the class's settings to share it.
  if (contributing.length === 0) {
    return {
      ok: false,
      error:
        viewerKind === "lecturer"
          ? "You haven't shared any class leaderboard yet — turn it on in a class's settings."
          : "No class has shared its leaderboard yet — ask your lecturer to turn it on.",
    };
  }
  return {
    ok: true,
    board: {
      viewerKind,
      classes: contributing,
      ranked: viewerKind === "lecturer" ? ranked : ranked.filter((r) => r.userId === userId),
      notAttempted: viewerKind === "lecturer" ? notAttempted : [],
      hiddenClassNames,
    },
  };
}

export type ClassReportData = {
  classId: string;
  className: string;
  institution: string | null;
  term: string | null;
  generatedISO: string;
  members: ClassMemberView[];
  assignments: ClassAssignmentView[];
  /** Lecturer: every student × assigned course. */
  progress: RosterStudentProgress[];
  /** Per-course leaderboard boards (lecturer view). */
  boards: LeaderboardCourseBoard[];
  /** Each student's overall-best standing across the lecturer's classes. */
  overallByUser: Record<string, { rank: number; overallScore: number }>;
};

/**
 * Everything the downloadable class report needs: the roster, the
 * per-course results, the per-class leaderboard, and each pupil's
 * overall-best standing. Lecturer only — the report is the lecturer's
 * record of the class. The join code is deliberately NOT included: it is
 * a shareable secret, and a downloaded file travels further than the
 * screen.
 *
 * The existing project report system cannot carry this: reports are
 * project-scoped and their sections are saved analyses (or a bill). A
 * class is not a project and its sections are roster rows, so the class
 * report is a standalone export built from this data (see
 * components/classes/ClassReportExport).
 */
export async function fetchClassReport(
  classId: string,
): Promise<{ ok: true; report: ClassReportData } | { ok: false; error: string }> {
  const { detail } = await fetchClassDetail(classId);
  if (!detail) return { ok: false, error: "Class not found." };
  if (detail.myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can download the class report." };
  }
  const lb = await fetchClassLeaderboard(classId);
  const overall = await fetchOverallBoard();
  const overallByUser: Record<string, { rank: number; overallScore: number }> = {};
  if (overall.ok) {
    for (const r of overall.board.ranked) {
      overallByUser[r.userId] = { rank: r.rank, overallScore: r.overallScore };
    }
  }
  return {
    ok: true,
    report: {
      classId,
      className: detail.name,
      institution: detail.institution,
      term: detail.term,
      generatedISO: new Date().toISOString(),
      members: detail.members,
      assignments: detail.assignments,
      progress: detail.progress,
      boards: lb.ok ? lb.board.boards : [],
      overallByUser,
    },
  };
}

export type CreateClassResult =
  | { ok: true; classId: string }
  | { ok: false; error: string };

/** Create a class; the creator is its first lecturer. */
export async function createClass(input: {
  name: string;
  institution?: string;
  term?: string;
}): Promise<CreateClassResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Give the class a name." };
  if (name.length > 120) return { ok: false, error: "Keep the name under 120 characters." };
  const institution = (input.institution ?? "").trim() || null;
  const term = (input.term ?? "").trim() || null;
  if (institution && institution.length > 120) {
    return { ok: false, error: "Keep the institution under 120 characters." };
  }
  if (term && term.length > 120) {
    return { ok: false, error: "Keep the term under 120 characters." };
  }
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to create a class." };
  }
  const { db, userId } = ctx;
  const admin = getAdminClient();
  // A join code must be unique; a collision just draws another one.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateJoinCode();
    const { data, error } = await db
      .from("classes")
      .insert({
        name,
        institution,
        term,
        join_code: code,
        created_by: userId,
      })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505" && attempt < 4) continue;
      if (isMissingTable(error)) return { ok: false, error: MIGRATION_ERROR };
      return { ok: false, error: error.message };
    }
    const { error: memberError } = await admin.from("class_members").insert({
      class_id: data.id,
      user_id: userId,
      role: "lecturer",
    });
    if (memberError) {
      // The class exists but its lecturer row did not — remove the orphan
      // class rather than leave a class nobody can manage.
      await admin.from("classes").delete().eq("id", data.id);
      return { ok: false, error: memberError.message };
    }
    return { ok: true, classId: data.id };
  }
  return { ok: false, error: "Could not pick a join code — try again." };
}

export type JoinClassResult =
  | { ok: true; classId: string; className: string }
  | { ok: false; error: string };

/**
 * Join with a code + identity. Idempotent: joining a class you are already
 * in just lands you there — and if your member row still has no identity
 * (you joined before identity was collected), joining again with your name
 * and matric number fills the blanks in. The code is the only gate — it is
 * a shared secret, so anyone who knows it can join as a student — but the
 * name + matric number on the row is what the lecturer recognises you by,
 * and a matric number already claimed in this class is refused, so two
 * accounts cannot claim the same identity.
 *
 * A lecturer can never join their own class as a student (2026-12-01: the
 * join used to stamp a student identity onto the lecturer's own row and
 * report success — a phantom membership the roster never showed as a
 * student, with no remove control for it). The refusal checks both the
 * class's creator and any existing lecturer row, and records nothing.
 */
export async function joinClass(
  rawCode: string,
  rawIdentity: { fullName: string; matricNumber: string },
): Promise<JoinClassResult> {
  const code = normaliseJoinCode(rawCode);
  if (!isValidJoinCode(code)) {
    return { ok: false, error: "That code doesn't look right — six letters and numbers." };
  }
  const checked = validateMemberIdentity(rawIdentity);
  if (!checked.ok) return { ok: false, error: checked.error };
  const { fullName, matricNumber } = checked.identity;
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in to join a class." };
  }
  const { userId } = ctx;
  const admin = getAdminClient();
  const { data: klass } = await admin
    .from("classes")
    .select("id, name, created_by")
    .eq("join_code", code)
    .maybeSingle();
  if (!klass) return { ok: false, error: "That code doesn't match a class. Check it and try again." };
  if (klass.created_by === userId) {
    return {
      ok: false,
      error: "You're the lecturer of this class — you can't join it as a student; see their profile from the class page instead.",
    };
  }
  const { data: existing } = await admin
    .from("class_members")
    .select("role, full_name, matric_number")
    .eq("class_id", klass.id)
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) {
    // A lecturer row must never gain a student identity — that was the
    // phantom membership (2026-12-01): the row kept role "lecturer" so the
    // roster showed "No students yet" while the join reported success.
    if (existing.role === "lecturer") {
      return {
        ok: false,
        error: "You're the lecturer of this class — you can't join it as a student; see their profile from the class page instead.",
      };
    }
    const storedMatric = existing.matric_number ?? null;
    if (storedMatric && storedMatric !== matricNumber) {
      return {
        ok: false,
        error: "This account already joined with a different matric number — ask your lecturer to remove it first.",
      };
    }
    // Fill in blanks only — never overwrite an identity already on the row.
    if (!existing.full_name || !storedMatric) {
      await admin
        .from("class_members")
        .update({
          full_name: existing.full_name ?? fullName,
          matric_number: storedMatric ?? matricNumber,
        })
        .eq("class_id", klass.id)
        .eq("user_id", userId);
    }
    return { ok: true, classId: klass.id, className: klass.name };
  }
  const { error } = await admin.from("class_members").insert({
    class_id: klass.id,
    user_id: userId,
    role: "student",
    full_name: fullName,
    matric_number: matricNumber,
  });
  if (error) {
    if (isMissingTable(error)) return { ok: false, error: MIGRATION_ERROR };
    // 42703: the identity columns are not there yet — same honest message.
    if (error.code === "42703") return { ok: false, error: MIGRATION_ERROR };
    // The matric-unique index: someone in this class already has it.
    if (error.message?.includes("class_members_matric_unique_idx")) {
      return {
        ok: false,
        error: "That matric number is already used in this class — check it, or ask your lecturer.",
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, classId: klass.id, className: klass.name };
}

export type SimpleResult = { ok: true } | { ok: false; error: string };

/** Leave a class. The lecturer who created it cannot leave — delete it. */
export async function leaveClass(classId: string): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const { data: klass } = await db
    .from("classes")
    .select("created_by")
    .eq("id", classId)
    .maybeSingle();
  if (klass?.created_by === userId) {
    return {
      ok: false,
      error: "You created this class — delete it instead of leaving it.",
    };
  }
  const { error } = await db
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("user_id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Lecturer removes a member. The class creator cannot be removed. */
export async function removeClassMember(
  classId: string,
  targetUserId: string,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can remove members." };
  }
  const { data: klass } = await db
    .from("classes")
    .select("created_by")
    .eq("id", classId)
    .maybeSingle();
  if (klass?.created_by === targetUserId) {
    return { ok: false, error: "The lecturer who created the class cannot be removed." };
  }
  const { error } = await db
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("user_id", targetUserId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Delete a class (creator only). Members and assignments cascade. */
export async function deleteClass(classId: string): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const { data: klass } = await db
    .from("classes")
    .select("created_by")
    .eq("id", classId)
    .maybeSingle();
  if (!klass) return { ok: false, error: "That class no longer exists." };
  if (klass.created_by !== userId) {
    return { ok: false, error: "Only the lecturer who created the class can delete it." };
  }
  const { error } = await db.from("classes").delete().eq("id", classId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Assign a course to a class (lecturer only). `maxTrials` is the trial
    budget the lecturer sets for this assignment (1–10); null/omitted
    means the default 3. */
export async function assignCourse(
  classId: string,
  courseSlug: string,
  dueAt: string | null,
  maxTrials?: number | null,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can assign courses." };
  }
  const metas = await fetchCourseMetas().catch(() => []);
  // Assign gate (audit finding #1): only an "available" course can be
  // assigned — a "soon" or "unpublished" course 404s for students, so
  // refusing here keeps the "Course assigned" toast honest.
  const refusal = assignCourseRefusal(metas.find((m) => m.id === courseSlug));
  if (refusal) return { ok: false, error: refusal };
  if (maxTrials != null && !isValidMaxTrials(maxTrials)) {
    return {
      ok: false,
      error: `Trials must be a whole number from ${CLASS_TEST_TRIALS_MIN} to ${CLASS_TEST_TRIALS_MAX}. Leave it blank for the usual 3.`,
    };
  }
  let due: string | null = null;
  if (dueAt) {
    const parsed = new Date(dueAt);
    if (Number.isNaN(parsed.getTime())) return { ok: false, error: "That due date is not a date." };
    due = parsed.toISOString();
  }
  // max_trials is new (20261202070000): until the migration is applied
  // the column does not exist — retry the insert without it (42703) and
  // the assignment just reads as the default 3.
  const first = await db.from("class_assignments").insert({
    class_id: classId,
    course_slug: courseSlug,
    due_at: due,
    assigned_by: userId,
    max_trials: maxTrials ?? null,
  });
  let error = first.error;
  if (error && error.code === "42703") {
    const retry = await db.from("class_assignments").insert({
      class_id: classId,
      course_slug: courseSlug,
      due_at: due,
      assigned_by: userId,
    });
    error = retry.error;
  }
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That course is already assigned to this class." };
    }
    if (isMissingTable(error)) return { ok: false, error: MIGRATION_ERROR };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Unassign a course (lecturer only). Students keep their own progress. */
export async function unassignCourse(
  classId: string,
  courseSlug: string,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can unassign courses." };
  }
  const { error } = await db
    .from("class_assignments")
    .delete()
    .eq("class_id", classId)
    .eq("course_slug", courseSlug);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Set or clear an assignment's trial budget (lecturer only). Students
    keep their progress and their class test rows — changing the budget
    never resets a trial. A null budget clears the setting back to the
    default 3; lowering the budget below the trials already used leaves
    the student exhausted (0 left) until the lecturer raises it again. */
export async function setAssignmentTrials(
  classId: string,
  courseSlug: string,
  maxTrials: number | null,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can change the trial budget." };
  }
  if (maxTrials != null && !isValidMaxTrials(maxTrials)) {
    return {
      ok: false,
      error: `Trials must be a whole number from ${CLASS_TEST_TRIALS_MIN} to ${CLASS_TEST_TRIALS_MAX}.`,
    };
  }
  const { error } = await db
    .from("class_assignments")
    .update({ max_trials: maxTrials })
    .eq("class_id", classId)
    .eq("course_slug", courseSlug);
  if (error) {
    if (error.code === "42703") return { ok: false, error: MIGRATION_ERROR };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Lecturer turns the class leaderboard on or off for students
    (2026-12-06). Off (the default) means students see nothing of the
    leaderboard — no link, no page, no data; the lecturer can still
    preview the board while it is off. On means students see the class
    leaderboard (their own row only) and the class counts towards the
    overall-best board. Only the creator-lecturer can update the classes
    row under RLS, so a co-lecturer's flip is refused by the database. */
export async function setLeaderboardVisible(
  classId: string,
  visible: boolean,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can change the leaderboard setting." };
  }
  const { error } = await db
    .from("classes")
    .update({ leaderboard_visible: visible })
    .eq("id", classId);
  if (error) {
    if (error.code === "42703") return { ok: false, error: MIGRATION_ERROR };
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Set or clear an assignment's due date (lecturer only). Students keep
    their progress and their class test rows — a due date is a deadline,
    not a reset. An empty date clears it. */
export async function setAssignmentDueDate(
  classId: string,
  courseSlug: string,
  dueAt: string | null,
): Promise<SimpleResult> {
  let ctx;
  try {
    ctx = await getDbContext();
  } catch {
    return { ok: false, error: "Sign in first." };
  }
  const { db, userId } = ctx;
  const myRole = await myClassRole(db, userId, classId);
  if (myRole !== "lecturer") {
    return { ok: false, error: "Only the lecturer can change due dates." };
  }
  let due: string | null = null;
  if (dueAt) {
    const parsed = new Date(dueAt);
    if (Number.isNaN(parsed.getTime())) return { ok: false, error: "That due date is not a date." };
    due = parsed.toISOString();
  }
  const { error } = await db
    .from("class_assignments")
    .update({ due_at: due })
    .eq("class_id", classId)
    .eq("course_slug", courseSlug);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Courses the lecturer can assign, in catalog order. */
export async function fetchAssignableCourses(): Promise<
  { slug: string; title: string; lessonCount: number; status: CourseStatus }[]
> {
  const metas = await fetchCourseMetas().catch(() => []);
  return metas.map((m) => ({
    slug: m.id,
    title: m.title,
    lessonCount: m.lessonCount,
    status: m.status,
  }));
}
