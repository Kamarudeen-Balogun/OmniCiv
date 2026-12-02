import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchStudentProfile } from "@/lib/db/classes";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Student profile — the lecturer's view of ONE student's full record in
 * THIS class, all in one place: identity, overall standing, and every
 * assigned course.
 *
 * Everything here is READ-ONLY: the page renders the student's class
 * record and nothing on it writes anything. There is no answer/submit
 * control anywhere on this page, and the record-attempt action refuses
 * lecturers server-side, so a profile can never record an attempt.
 *
 * PRIVACY: only class-scoped data reaches this page (see
 * fetchStudentProfile). The student's personal projects, analyses,
 * personal points, personal progress and certificates are never read
 * and never appear here.
 */
export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string; studentId: string }>;
}) {
  const { id, studentId } = await params;
  const res = await fetchStudentProfile(id, studentId);

  if (!res.ok) {
    return (
      <>
        <PageHeader
          title="Profile unavailable"
          subtitle="A student profile shows one student's record in this class."
          eyebrow="Student profile"
        />
        <p className="card p-4 text-sm text-muted">{res.error}</p>
        <Link href={`/classes/${id}` as Route} className="btn btn-ghost mt-4 h-10">
          <Icon name="arrow-left" size={16} /> Back to the class
        </Link>
      </>
    );
  }

  const { profile } = res;
  const joined = formatDate(profile.student.joinedAt);

  return (
    <>
      <PageHeader
        title={profile.student.name}
        subtitle={[profile.className, profile.student.matricNumber ? `Matric: ${profile.student.matricNumber}` : null, joined ? `Joined ${joined}` : null].filter(Boolean).join(" · ")}
        eyebrow="Student profile"
        actions={
          <>
            <Link href={`/classes/${profile.classId}` as Route} className="btn btn-ghost h-10">
              <Icon name="arrow-left" size={16} /> Exit profile
            </Link>
            <Chip variant="info">Read-only</Chip>
          </>
        }
      />

      <div className="card mb-4 space-y-2 border-primary/40 p-4">
        <p className="flex items-start gap-2 text-sm font-medium">
          <Icon name="user" size={16} className="mt-px shrink-0" />
          Student profile — {profile.student.name}&apos;s record in {profile.className}.
        </p>
        <p className="text-sm text-muted">
          Read-only; nothing here can be changed. No attempt, point or certificate is ever
          written from this page.
        </p>
        <div>
          <Link href={`/classes/${profile.classId}` as Route} className="btn btn-primary h-10">
            <Icon name="arrow-left" size={16} /> Exit profile
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="card p-4">
            <h2 className="mb-3 font-medium">Overall standing in this class</h2>
            {profile.overallScore != null && profile.overallRank != null ? (
              <>
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="mono text-3xl font-semibold tracking-tight">
                    {profile.overallScore}%
                  </span>
                  <span className="text-sm">
                    Rank #{profile.overallRank} of {profile.rankedStudents}
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted">
                  {profile.attemptedCourses} of {profile.assignedCourses} courses attempted ·{" "}
                  {profile.passedCourses} passed
                </p>
                <p className="mt-1 text-xs text-muted">
                  Overall score is the mean of the best class-test scores across attempted
                  courses only — a course never attempted does not count.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                No class attempts yet — overall standing appears after the first class test.
              </p>
            )}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-medium">Courses in this class</h2>
              <span className="text-xs text-muted">{profile.courses.length} assigned</span>
            </div>
            {profile.courses.length === 0 ? (
              <p className="text-sm text-muted">Nothing assigned yet.</p>
            ) : (
              <ul className="space-y-3">
                {profile.courses.map((c) => (
                  <li key={c.courseSlug} className="rounded-lg border border-border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-medium">{c.title}</p>
                      {c.passed ? <Chip variant="verified">Passed</Chip> : null}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span>
                        {c.lessonsDone}/{c.lessonsTotal} lessons
                      </span>
                      {c.bestScorePct != null ? (
                        <>
                          <span>best {c.bestScorePct}%</span>
                          <span className="text-muted">
                            {c.bestAttempt != null
                              ? `best on trial ${c.bestAttempt}`
                              : "best trial —"}
                            {" · "}
                            {c.attempts}/{c.maxTrials} trials
                          </span>
                        </>
                      ) : (
                        <span className="text-muted">no test yet</span>
                      )}
                      <span className="text-muted">
                        {c.rank != null ? `rank #${c.rank}` : "not ranked yet"}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <div className="card space-y-1 p-4 text-sm">
            <p className="font-medium">Identity in this class</p>
            <p className="text-muted">{profile.student.name}</p>
            {profile.student.matricNumber ? (
              <p className="text-muted">Matric: {profile.student.matricNumber}</p>
            ) : (
              <p className="text-muted">No matric number yet — they joined before identity was collected.</p>
            )}
            {profile.student.email ? (
              <p className="truncate text-muted">{profile.student.email}</p>
            ) : null}
            {joined ? <p className="text-muted">Joined {joined}</p> : null}
            <p className="pt-1">
              <Chip variant="neutral">Student</Chip>
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/classes/${profile.classId}` as Route} className="btn btn-primary h-10">
              <Icon name="arrow-left" size={16} /> Exit profile
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
