import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import {
  AssignCourseForm,
  AssignmentRemoveButton,
  DeleteClassButton,
  DueDateEditButton,
  JoinCodeCard,
  LeaderboardVisibilityToggle,
  LeaveClassButton,
  MemberRemoveButton,
  StudentProfilePicker,
  TrialsEditButton,
} from "@/components/classes/ClassDetailClient";
import { ClassReportExport } from "@/components/classes/ClassReportExport";
import { fetchAssignableCourses, fetchClassDetail } from "@/lib/db/classes";
import { isOverdueAtEndOfDay } from "@/lib/dates";
import type { RosterStudentProgress } from "@/lib/classes/progress";

export const dynamic = "force-dynamic";

function formatDue(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "class"
  );
}

/** One class: assignments, the roster, and (for the lecturer) the controls. */
export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { detail, sharingReady } = await fetchClassDetail(id);

  if (!detail) {
    return (
      <>
        <PageHeader title="Class not found" subtitle="This class does not exist, or you are not a member of it." />
        <Link href="/classes" className="btn btn-ghost h-10">
          <Icon name="arrow-left" size={16} /> Back to classes
        </Link>
      </>
    );
  }

  const isLecturer = detail.myRole === "lecturer";
  const assignable = isLecturer ? await fetchAssignableCourses() : [];
  const assignedSlugs = new Set(detail.assignments.map((a) => a.courseSlug));
  const unassigned = assignable.filter((c) => !assignedSlugs.has(c.slug));
  const students = detail.members.filter((m) => m.role === "student");
  const lecturers = detail.members.filter((m) => m.role === "lecturer");
  const progressByStudent = new Map<string, RosterStudentProgress[]>();
  for (const row of detail.progress) {
    const arr = progressByStudent.get(row.userId) ?? [];
    arr.push(row);
    progressByStudent.set(row.userId, arr);
  }
  const myProgress = progressByStudent.get(
    detail.members.find((m) => m.isYou)?.userId ?? "",
  ) ?? [];

  return (
    <>
      <PageHeader
        title={detail.name}
        subtitle={[detail.institution, detail.term].filter(Boolean).join(" · ") || "No institution set"}
        actions={
          <>
            <Link href="/classes/overall" className="btn btn-ghost h-10">
              <Icon name="award" size={16} /> Overall best
            </Link>
            {isLecturer || detail.leaderboardVisible ? (
              <Link href={`/classes/${detail.id}/leaderboard` as Route} className="btn btn-ghost h-10">
                <Icon name="award" size={16} /> Leaderboard
              </Link>
            ) : null}
            <Chip variant={isLecturer ? "info" : "neutral"}>
              {isLecturer ? "Lecturer" : "Student"}
            </Chip>
          </>
        }
      />

      {!sharingReady ? (
        <p className="card mb-4 flex items-start gap-2 p-4 text-sm text-danger">
          <Icon name="shield" size={15} className="mt-px shrink-0" />
          Classes need the pending database update — ask the owner to apply the migration first.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-medium">Assigned courses</h2>
              <span className="text-xs text-muted">{detail.assignments.length} assigned</span>
            </div>
            {detail.assignments.length === 0 ? (
              <p className="text-sm text-muted">
                {isLecturer
                  ? "Nothing assigned yet — pick a course below and your students will see it here."
                  : "Nothing assigned yet — your lecturer will add courses here."}
              </p>
            ) : (
              <ul className="space-y-3">
                {detail.assignments.map((a) => {
                  const due = formatDue(a.dueAt);
                  // Overdue only once the due DATE has passed — a course
                  // due today is due, not overdue (re-run failure 8,
                  // 2026-12-02: due 2 Dec flagged Overdue on 2 Dec
                  // itself). The due day runs to end of day, local time.
                  // The rule lives in lib/dates.ts so the smoke test can
                  // exercise it without rendering the page.
                  const overdue = isOverdueAtEndOfDay(a.dueAt);
                  const mine = myProgress.find((p) => p.courseSlug === a.courseSlug);
                  // Who the chip is about: a student sees it only for
                  // their own unpassed course (the old rule). The
                  // lecturer sets the date and must see it too — for
                  // them it means at least one student still owes this
                  // course; a course every student passed is not flagged.
                  // Before this fix the chip never showed to the
                  // lecturer at all (their own progress row does not
                  // exist), so a passed date changed nothing on their
                  // screen.
                  const anyUnpassed = isLecturer
                    ? students.some((s) => {
                        const rows = progressByStudent.get(s.userId) ?? [];
                        return !rows.find((r) => r.courseSlug === a.courseSlug)?.passed;
                      })
                    : false;
                  const showOverdue =
                    overdue && (isLecturer ? anyUnpassed : mine != null && !mine.passed);
                  return (
                    <li key={a.courseSlug} className="rounded-lg border border-border p-3 sm:p-4">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            {a.status === "available" ? (
                              <Link
                                href={`/learn/${a.courseSlug}?class=${detail.id}` as Route}
                                className="min-w-0 font-medium hover:underline"
                              >
                                {a.title}
                              </Link>
                            ) : (
                              <span className="min-w-0 font-medium">{a.title}</span>
                            )}
                            {a.status !== "available" ? (
                              <Chip variant="neutral">
                                {a.status === "soon" ? "Coming soon" : "Not published yet"}
                              </Chip>
                            ) : null}
                          </div>
                          {showOverdue ? (
                            <Chip variant="danger">Overdue</Chip>
                          ) : null}
                        </div>
                        {a.status !== "available" ? (
                          <p className="text-xs text-muted">
                            {a.status === "soon"
                              ? "Coming soon — students can't open this course yet."
                              : "Not published yet — students can't open this course until it is published. Run Publish reference content in Settings, or unassign it below."}
                          </p>
                        ) : null}
                        <dl className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-lg border border-border bg-surface-2 text-center">
                          <div className="px-2 py-2">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                              Lessons
                            </dt>
                            <dd className="mt-0.5 text-sm font-medium">{a.lessonsTotal}</dd>
                          </div>
                          <div className="px-2 py-2">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                              Trials
                            </dt>
                            <dd className="mt-0.5 text-sm font-medium">
                              {a.maxTrials} {a.maxTrials === 1 ? "trial" : "trials"}
                            </dd>
                          </div>
                          <div className="px-2 py-2">
                            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                              Due
                            </dt>
                            <dd
                              className={`mt-0.5 truncate text-sm font-medium ${
                                showOverdue ? "text-danger" : ""
                              }`}
                            >
                              {due ?? "No due date"}
                            </dd>
                          </div>
                        </dl>
                        {isLecturer ? (
                          <div>
                            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                              Manage
                            </p>
                            <div className="grid gap-2 sm:grid-cols-3">
                              <DueDateEditButton
                                classId={detail.id}
                                courseSlug={a.courseSlug}
                                dueAt={a.dueAt}
                              />
                              <TrialsEditButton
                                classId={detail.id}
                                courseSlug={a.courseSlug}
                                maxTrials={a.maxTrials}
                              />
                              <AssignmentRemoveButton
                                classId={detail.id}
                                courseSlug={a.courseSlug}
                                title={a.title}
                              />
                            </div>
                          </div>
                        ) : null}
                        {mine ? (
                          <div className="border-t border-border pt-3">
                            <ProgressLine row={mine} />
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {isLecturer ? (
              <div className="mt-4 border-t border-border pt-4">
                <AssignCourseForm classId={detail.id} courses={unassigned} />
              </div>
            ) : null}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-medium">{isLecturer ? "Roster" : "Members"}</h2>
              <span className="text-xs text-muted">
                {detail.members.length} member{detail.members.length === 1 ? "" : "s"}
              </span>
            </div>
            {isLecturer ? (
              students.length === 0 ? (
                <p className="text-sm text-muted">
                  No students yet — share the join code and they will appear here with their
                  progress.
                </p>
              ) : (
                <>
                  <div className="mb-3">
                    <StudentProfilePicker
                      classId={detail.id}
                      students={students.map((s) => ({
                        userId: s.userId,
                        name: s.name ?? s.email ?? "Student",
                        matricNumber: s.matricNumber,
                      }))}
                    />
                  </div>
                  <ul className="space-y-3">
                  {students.map((s) => {
                    const rows = progressByStudent.get(s.userId) ?? [];
                    // Same aggregates as the class-report roster, over the
                    // same rows: lessons done/total, courses passed, trials
                    // used/budget. Only courses the student has touched
                    // have a row, so the strip hides until there is one.
                    const lessonsDone = rows.reduce((a, r) => a + r.lessonsDone, 0);
                    const lessonsTotal = rows.reduce((a, r) => a + r.lessonsTotal, 0);
                    const passedCount = rows.filter((r) => r.passed).length;
                    const trialsUsed = rows.reduce((a, r) => a + r.classAttempts, 0);
                    const trialsBudget = rows.reduce((a, r) => a + r.maxTrials, 0);
                    return (
                      <li key={s.userId} className="rounded-lg border border-border p-3 sm:p-4">
                        <div className="space-y-3">
                          <div>
                            <p className="font-medium">
                              {s.name ?? s.email ?? "Student"}
                              {s.isYou ? " (you)" : ""}
                            </p>
                            {s.matricNumber ? (
                              <p className="truncate text-xs text-muted">
                                Matric: {s.matricNumber}
                              </p>
                            ) : (
                              <p className="text-xs text-muted">
                                No matric number yet — they joined before identity was collected.
                              </p>
                            )}
                            {s.name && s.email ? (
                              <p className="truncate text-xs text-muted">{s.email}</p>
                            ) : null}
                          </div>
                          {rows.length > 0 ? (
                            <dl className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-lg border border-border bg-surface-2 text-center">
                              <div className="px-2 py-2">
                                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                                  Lessons
                                </dt>
                                <dd className="mt-0.5 text-sm font-medium">
                                  {lessonsDone}/{lessonsTotal}
                                </dd>
                              </div>
                              <div className="px-2 py-2">
                                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                                  Passed
                                </dt>
                                <dd className="mt-0.5 text-sm font-medium">
                                  {passedCount}/{rows.length}
                                </dd>
                              </div>
                              <div className="px-2 py-2">
                                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">
                                  Trials used
                                </dt>
                                <dd className="mt-0.5 text-sm font-medium">
                                  {trialsUsed}/{trialsBudget}
                                </dd>
                              </div>
                            </dl>
                          ) : null}
                          {detail.assignments.length === 0 ? (
                            <p className="text-xs text-muted">No courses assigned yet.</p>
                          ) : (
                            <div>
                              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                                Progress
                              </p>
                              <div className="space-y-2.5">
                                {detail.assignments.map((a) => {
                                  const row = rows.find((r) => r.courseSlug === a.courseSlug);
                                  return (
                                    <div key={a.courseSlug}>
                                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                        <span className="min-w-0">{a.title}</span>
                                        {isOverdueAtEndOfDay(a.dueAt) && !row?.passed ? (
                                          <Chip variant="danger">Overdue</Chip>
                                        ) : null}
                                      </p>
                                      {row ? (
                                        <ProgressLine row={row} />
                                      ) : (
                                        <p className="mt-0.5 text-sm text-muted">not started</p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                          <div>
                            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                              Manage
                            </p>
                            <MemberRemoveButton
                              classId={detail.id}
                              userId={s.userId}
                              name={s.name ?? s.email ?? "this student"}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                  </>
              )
            ) : (
              <ul className="space-y-2">
                {detail.members.map((m) => (
                  <li key={m.userId} className="flex items-center gap-2 text-sm">
                    <Icon name={m.role === "lecturer" ? "users" : "user"} size={15} className="shrink-0 text-muted" />
                    <span className="min-w-0 flex-1 truncate">
                      {m.name ?? m.email ?? "Member"}
                      {m.isYou ? " (you)" : ""}
                    </span>
                    <Chip variant={m.role === "lecturer" ? "info" : "neutral"}>
                      {m.role === "lecturer" ? "Lecturer" : "Student"}
                    </Chip>
                  </li>
                ))}
              </ul>
            )}
            {lecturers.length > 0 && isLecturer ? (
              <p className="mt-3 text-xs text-muted">
                Lecturers: {lecturers.map((l) => l.name ?? l.email ?? "Lecturer").join(", ")}
              </p>
            ) : null}
          </section>
        </div>

        <div className="space-y-4">
          {isLecturer ? <JoinCodeCard joinCode={detail.joinCode} /> : null}
          {isLecturer ? (
            <div className="card p-4">
              <p className="mb-3 font-medium">Leaderboard</p>
              <LeaderboardVisibilityToggle
                classId={detail.id}
                visible={detail.leaderboardVisible}
              />
            </div>
          ) : null}
          {isLecturer ? (
            <div className="card space-y-2 p-4">
              <p className="text-sm font-medium">Class report</p>
              <p className="text-xs text-muted">
                Roster, per-course results, the leaderboard and each pupil&apos;s overall-best
                standing — as a PDF or Word file.
              </p>
              <ClassReportExport classId={detail.id} fileBase={slugify(detail.name)} />
            </div>
          ) : null}
          {!isLecturer ? (
            <YourIdentityCard
              member={detail.members.find((m) => m.isYou) ?? null}
            />
          ) : null}
          <div className="card space-y-2 p-4 text-sm text-muted">
            <p className="font-medium text-foreground">How progress is counted</p>
            <p>
              Class tests are separate from your own Learn progress. Each assigned course gets
              its own test in this class, with the number of trials your lecturer set for it —
              3 unless they changed it. A course you already passed on your own
              still needs its own class attempts, and class results never change your personal
              points, badges or certificates. Lessons done counts what you worked through in
              Learn; the score and the pass shown here are from this class only. A course counts
              as passed only when the class score meets the pass mark and every checkpoint in it
              is passed. A due date is a deadline: after it passes, the class test closes and no
              more trials can be taken — a student&apos;s best score stands, and the lecturer can
              reopen it by moving the due date.
            </p>
            <p>
              {isLecturer
                ? "Only you, the lecturer, see students' progress. Students see only their own."
                : "Only your lecturer sees your progress. Other students see your name, not your scores."}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/classes" className="btn btn-ghost h-10">
              <Icon name="arrow-left" size={16} /> All classes
            </Link>
            <span className="flex-1" />
            {isLecturer ? (
              <DeleteClassButton classId={detail.id} />
            ) : (
              <LeaveClassButton classId={detail.id} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** What the lecturer sees for this student — their own name + matric number,
    so they can check it matches. Other students never see it. */
function YourIdentityCard({
  member,
}: {
  member: { name: string | null; matricNumber: string | null } | null;
}) {
  return (
    <div className="card space-y-1 p-4 text-sm">
      <p className="font-medium">Your identity in this class</p>
      <p className="text-muted">
        {member?.name ?? "No name set"}
        {member?.matricNumber ? ` · Matric: ${member.matricNumber}` : ""}
      </p>
      {!member?.matricNumber ? (
        <p className="text-xs text-muted">
          No matric number on your record yet — join the class again with your name and
          matric number and it will be added.
        </p>
      ) : null}
    </div>
  );
}

/** One student's state on one course: lessons, class test score, trials, passed.
 *  The numbers are backed by inline bars (shutdown re-run improvement, Mrs.
 *  Okonkwo): a lecturer scanning 40 students reads a bar at a glance where
 *  "7/12 lessons, best 61%" needs a parse per row. */
function ProgressLine({ row }: { row: RosterStudentProgress }) {
  const lessonsPct =
    row.lessonsTotal > 0 ? Math.round((row.lessonsDone / row.lessonsTotal) * 100) : 0;
  return (
    <span className="mt-1.5 block">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span>
          {row.lessonsDone}/{row.lessonsTotal} lessons
        </span>
        {row.bestScorePct != null ? <span>best {row.bestScorePct}%</span> : <span className="text-muted">no test yet</span>}
        <span className="text-muted">
          {row.classAttempts}/{row.maxTrials} trials
        </span>
        {row.passed ? <Chip variant="verified">Passed</Chip> : null}
      </span>
      <span className="mt-1.5 flex flex-col gap-1 sm:flex-row sm:gap-3">
        <span className="flex min-w-0 flex-1 items-center gap-2" title={`${lessonsPct}% of lessons done`}>
          <span className="w-12 shrink-0 text-xs text-faint">Lessons</span>
          <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${lessonsPct}%` }}
            />
          </span>
          <span className="w-8 shrink-0 text-right text-xs tabular-nums text-faint">{lessonsPct}%</span>
          <span className="sr-only">{row.lessonsDone} of {row.lessonsTotal} lessons done</span>
        </span>
        {row.bestScorePct != null ? (
          <span className="flex min-w-0 flex-1 items-center gap-2" title={`Best test score ${row.bestScorePct}%`}>
            <span className="w-12 shrink-0 text-xs text-faint">Score</span>
            <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <span
                className={`block h-full rounded-full ${row.passed ? "bg-accent" : "bg-warning"}`}
                style={{ width: `${Math.min(100, row.bestScorePct)}%` }}
              />
            </span>
            <span className="w-8 shrink-0 text-right text-xs tabular-nums text-faint">{row.bestScorePct}%</span>
            <span className="sr-only">Best test score {row.bestScorePct} percent</span>
          </span>
        ) : null}
      </span>
    </span>
  );
}
