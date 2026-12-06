import Link from "next/link";
import { fetchOverallBoard } from "@/lib/db/classes";
import { OverallExportButton } from "@/components/classes/OverallExportButton";
import { Icon } from "@/components/ui/Icon";

export const dynamic = "force-dynamic";

/**
 * /classes/overall — the lecturer's overall-best board: one ranking
 * across every class they created, combining each student's best
 * class-test scores AND lessons done across every assigned course.
 *
 * A student who teaches nothing sees only their own overall row — the
 * filtering happens server-side in fetchOverallBoard, so no other
 * student's score ever reaches the page. Empty state is plain text.
 * Mobile-safe: card rows, no wide table.
 *
 * The formula is stated right here with the scores, not buried
 * elsewhere: overall score = the average of a student's best class-test
 * scores across the courses they have attempted. A course never
 * attempted does not count. Ties go to more lessons completed, then
 * fewer trials used, then name.
 */
export default async function OverallBestPage() {
  const result = await fetchOverallBoard();
  if (!result.ok) {
    return (
      <div className="space-y-4">
        <Link href="/classes" className="btn btn-ghost h-9 w-fit">
          <Icon name="arrow-left" size={16} /> Classes
        </Link>
        <div className="card p-6">
          <h1 className="text-lg font-semibold">Overall best</h1>
          <p className="mt-2 text-sm text-muted">{result.error}</p>
        </div>
      </div>
    );
  }
  const board = result.board;
  const isLecturer = board.viewerKind === "lecturer";
  const classNames = board.classes.map((c) => c.name).join(", ");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/classes" className="btn btn-ghost h-9">
          <Icon name="arrow-left" size={16} /> Classes
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">Overall best</h1>
          <p className="text-sm leading-relaxed text-muted">
            {isLecturer ? `Across your classes: ${classNames}` : `Across your classes: ${classNames}`}
          </p>
        </div>
        {isLecturer && board.ranked.length > 0 ? <OverallExportButton /> : null}
      </div>

      <p className="rounded-xl border border-border bg-surface-muted px-3 py-2 text-xs leading-relaxed text-muted">
        Overall score = the average of each student&apos;s best class-test scores across the courses they
        have attempted. A course never attempted does not count. Ties go to more lessons completed, then
        fewer trials used, then name. Class tests only — personal Learn points never count here.
      </p>

      {isLecturer && board.hiddenClassNames.length > 0 ? (
        <p className="rounded-xl border border-info bg-info-soft/60 px-3 py-2 text-xs leading-relaxed">
          Hidden from students in: {board.hiddenClassNames.join(", ")} — those classes are not
          in this board. Turn on the leaderboard in a class&apos;s settings to share it.
        </p>
      ) : null}

      {board.ranked.length === 0 ? (
        <div className="card p-6 text-sm text-muted">No class attempts yet.</div>
      ) : (
        <ol className="space-y-3">
          {board.ranked.map((row) => (
            <li key={row.userId} className="card p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {row.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{row.name}</span>
                    {row.matricNumber ? (
                      <span className="text-xs text-muted">{row.matricNumber}</span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {row.classNames.join(", ")}
                    {" · "}
                    {row.lessonsDone}/{row.lessonsTotal} lessons
                    {" · "}
                    {row.firstTryPasses} first-try pass{row.firstTryPasses === 1 ? "" : "es"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {row.courses.map((c) => (
                      <span key={`${c.classId}:${c.courseSlug}`} className="rounded-full bg-surface-muted px-2 py-0.5">
                        {c.title}: {c.bestScorePct != null ? `${c.bestScorePct}%` : "—"}
                        {c.bestAttempt != null ? ` (trial ${c.bestAttempt})` : ""}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-lg font-bold">{row.overallScore}%</div>
                  <div className="text-[11px] text-muted">overall</div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {isLecturer && board.notAttempted.length > 0 ? (
        <section className="card p-4">
          <h2 className="text-sm font-semibold">Not yet attempted</h2>
          <p className="mt-1 text-xs text-muted">
            These students have not taken any class test in your classes yet.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {board.notAttempted.map((s) => (
              <li key={s.userId} className="text-muted">
                {s.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
