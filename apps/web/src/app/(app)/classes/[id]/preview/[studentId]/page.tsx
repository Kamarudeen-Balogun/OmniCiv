import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchClassPreview } from "@/lib/db/classes";
import type { RosterStudentProgress } from "@/lib/classes/progress";

export const dynamic = "force-dynamic";

function formatDue(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Student preview — the class exactly as one enrolled student sees it.
 *
 * The lecturer opens this from the class page instead of joining as a
 * student (joining is refused). Everything here is READ-ONLY: the page
 * renders the student's class view — assignments + their progress, their
 * leaderboard row, their class-test state — and nothing on it writes
 * anything. There is no answer/submit control anywhere on this page,
 * and the record-attempt action refuses lecturers server-side, so a
 * preview can never record an attempt.
 *
 * PRIVACY: only class-scoped data reaches this page (see
 * fetchClassPreview). The student's personal projects, analyses,
 * personal points, personal progress and certificates are never read
 * and never appear here.
 */
export default async function ClassPreviewPage({
  params,
}: {
  params: Promise<{ id: string; studentId: string }>;
}) {
  const { id, studentId } = await params;
  const res = await fetchClassPreview(id, studentId);

  if (!res.ok) {
    return (
      <>
        <PageHeader
          title="Preview unavailable"
          subtitle="Student preview shows a class as one of its students sees it."
          eyebrow="Class preview"
        />
        <p className="card p-4 text-sm text-muted">{res.error}</p>
        <Link href={`/classes/${id}` as Route} className="btn btn-ghost mt-4 h-10">
          <Icon name="arrow-left" size={16} /> Back to the class
        </Link>
      </>
    );
  }

  const { preview } = res;
  const firstName = preview.student.name.split(" ")[0] ?? preview.student.name;
  const progressByCourse = new Map<string, RosterStudentProgress>();
  for (const row of preview.progress) {
    progressByCourse.set(row.courseSlug, row);
  }

  return (
    <>
      <PageHeader
        title={preview.className}
        subtitle={[preview.institution, preview.term].filter(Boolean).join(" · ") || "No institution set"}
        eyebrow="Class preview"
        actions={
          <>
            <Link href={`/classes/${preview.classId}` as Route} className="btn btn-ghost h-10">
              <Icon name="arrow-left" size={16} /> Exit preview
            </Link>
            <Chip variant="info">Preview</Chip>
          </>
        }
      />

      <div className="card mb-4 space-y-2 border-primary/40 p-4">
        <p className="flex items-start gap-2 text-sm font-medium">
          <Icon name="user" size={16} className="mt-px shrink-0" />
          Preview — you&apos;re seeing this class as {preview.student.name} sees it.
        </p>
        <p className="text-sm text-muted">
          Nothing you do here is recorded. Class tests are read-only in preview — they
          can&apos;t be answered here, and no attempt, point or certificate is ever written.
        </p>
        <div>
          <Link href={`/classes/${preview.classId}` as Route} className="btn btn-primary h-10">
            <Icon name="arrow-left" size={16} /> Exit preview
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-medium">Assigned courses</h2>
              <span className="text-xs text-muted">{preview.assignments.length} assigned</span>
            </div>
            <p className="mb-3 text-sm text-muted">
              Showing {firstName}&apos;s view of each course. Class tests are read-only here —
              the state below is theirs, and answering isn&apos;t possible in preview.
            </p>
            {preview.assignments.length === 0 ? (
              <p className="text-sm text-muted">Nothing assigned yet.</p>
            ) : (
              <ul className="space-y-3">
                {preview.assignments.map((a) => {
                  const due = formatDue(a.dueAt);
                  const mine = progressByCourse.get(a.courseSlug);
                  return (
                    <li key={a.courseSlug} className="rounded-lg border border-border p-3">
                      <div className="min-w-0">
                        <p className="font-medium">{a.title}</p>
                        <p className="text-xs text-muted">
                          {a.lessonsTotal} lessons
                          {due ? ` · due ${due}` : ""}
                        </p>
                      </div>
                      {mine ? <ProgressLine row={mine} /> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="font-medium">Leaderboard</h2>
              <span className="text-xs text-muted">{firstName}&apos;s rows only</span>
            </div>
            <p className="mb-3 text-sm text-muted">
              Ranked by best score. {firstName} sees only their own row — other students&apos;
              scores are visible to their lecturer only.
            </p>
            {preview.boards.length === 0 ? (
              <p className="text-sm text-muted">
                Nothing assigned yet — the board starts once a course is assigned.
              </p>
            ) : (
              <div className="space-y-4">
                {preview.boards.map((b) => (
                  <div key={b.courseSlug}>
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <h3 className="min-w-0 truncate text-sm font-medium">{b.title}</h3>
                      <span className="shrink-0 text-xs text-muted">pass mark {b.passPct}%</span>
                    </div>
                    {b.ranked.length === 0 ? (
                      <p className="text-sm text-muted">
                        {b.viewerNotAttempted
                          ? `${firstName} hasn't taken the class test yet — their rank will show here after their first trial.`
                          : "No class attempts yet."}
                      </p>
                    ) : (
                      <ol className="space-y-2">
                        {b.ranked.map((row) => (
                          <li
                            key={row.userId}
                            className="flex items-center gap-3 rounded-lg border border-border p-3"
                          >
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 font-semibold">
                              {row.rank}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">{row.name}</p>
                              <p className="text-xs text-muted">
                                {row.bestAttempt != null
                                  ? `Best on trial ${row.bestAttempt}`
                                  : "Best trial —"}
                                {" · "}
                                {row.attempts}/3 trials
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="mono text-xl font-semibold tracking-tight">
                                {row.bestScorePct}%
                              </p>
                              {row.passed ? (
                                <Chip variant="verified">Passed</Chip>
                              ) : (
                                <span className="text-xs text-muted">Not passed</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-medium">Members</h2>
              <span className="text-xs text-muted">
                {preview.members.length} member{preview.members.length === 1 ? "" : "s"}
              </span>
            </div>
            <ul className="space-y-2">
              {preview.members.map((m) => (
                <li key={m.userId} className="flex items-center gap-2 text-sm">
                  <Icon
                    name={m.role === "lecturer" ? "users" : "user"}
                    size={15}
                    className="shrink-0 text-muted"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {m.name ?? m.email ?? "Member"}
                    {m.userId === preview.student.userId ? " (previewing as them)" : ""}
                  </span>
                  <Chip variant={m.role === "lecturer" ? "info" : "neutral"}>
                    {m.role === "lecturer" ? "Lecturer" : "Student"}
                  </Chip>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-4">
          <div className="card space-y-1 p-4 text-sm">
            <p className="font-medium">Their identity in this class</p>
            <p className="text-muted">
              {preview.student.name}
              {preview.student.matricNumber
                ? ` · Matric: ${preview.student.matricNumber}`
                : ""}
            </p>
          </div>
          <div className="card space-y-2 p-4 text-sm text-muted">
            <p className="font-medium text-foreground">How progress is counted</p>
            <p>
              Class tests are separate from your own Learn progress. Each assigned course gets
              its own test in this class with 3 trials — a course you already passed on your own
              still needs its own class attempts, and class results never change your personal
              points, badges or certificates. Lessons done counts what you worked through in
              Learn; the score and the pass shown here are from this class only. A course counts
              as passed only when the class score meets the pass mark and every checkpoint in it
              is passed.
            </p>
            <p>Only your lecturer sees your progress. Other students see your name, not your scores.</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/classes/${preview.classId}` as Route} className="btn btn-primary h-10">
              <Icon name="arrow-left" size={16} /> Exit preview
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

/** One student's state on one course: lessons, class test score, trials, passed. */
function ProgressLine({ row }: { row: RosterStudentProgress }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <span>
        {row.lessonsDone}/{row.lessonsTotal} lessons
      </span>
      {row.bestScorePct != null ? <span>best {row.bestScorePct}%</span> : <span className="text-muted">no test yet</span>}
      <span className="text-muted">
        {row.classAttempts}/3 trials
      </span>
      {row.passed ? <Chip variant="verified">Passed</Chip> : null}
    </span>
  );
}
