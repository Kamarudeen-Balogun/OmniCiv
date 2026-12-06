import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import {
  fetchClassLeaderboard,
  type LeaderboardCourseBoard,
} from "@/lib/db/classes";

export const dynamic = "force-dynamic";

/**
 * Class leaderboard — one board per assigned course.
 *
 * Owner's rules (2026-12-01): each student's ranking point is their
 * HIGHEST class-test pass (best score across their trials), and the
 * board shows WHICH trial gave them that point. Ties: fewer trials used,
 * then the earliest best trial, then name.
 *
 * Visibility: the lecturer sees the full board; a student sees only
 * their own row (enforced in fetchClassLeaderboard, server-side — the
 * other rows never reach this page for a student).
 */
export default async function ClassLeaderboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await fetchClassLeaderboard(id);

  if (!res.ok) {
    return (
      <>
        <PageHeader
          title="Leaderboard"
          subtitle="Rankings for this class's tests."
          eyebrow="Class"
        />
        <p className="card p-4 text-sm text-muted">{res.error}</p>
        <Link href="/classes" className="btn btn-ghost mt-4 h-10">
          <Icon name="arrow-left" size={16} /> Back to classes
        </Link>
      </>
    );
  }

  const { board } = res;
  const isLecturer = board.myRole === "lecturer";

  return (
    <>
      <PageHeader
        title="Leaderboard"
        subtitle={`${board.className} · Ranked by each student's best class-test score.`}
        eyebrow="Class"
        actions={
          <Link href={`/classes/${board.classId}` as Route} className="btn btn-ghost h-10">
            <Icon name="arrow-left" size={16} /> Back to the class
          </Link>
        }
      />

      <p className="mb-4 text-sm text-muted">
        Ranked by best score. Ties go to fewer trials used, then the earliest best trial,
        then name.{" "}
        {isLecturer
          ? board.leaderboardVisible
            ? "Only you, the lecturer, see the full board — students see only their own row."
            : "Students can't see this board yet — it is hidden until you share it in the class settings."
          : "You see only your own row — other students' scores are visible to your lecturer only."}
      </p>

      {isLecturer && !board.leaderboardVisible ? (
        <p className="card mb-4 border border-info bg-info-soft/60 p-4 text-sm">
          Students can&apos;t see this board yet. Turn on the leaderboard in the class settings
          to share it — this page stays your preview until then.{" "}
          <Link href={`/classes/${board.classId}` as Route} className="font-medium underline">
            Open the class
          </Link>
        </p>
      ) : null}

      {board.boards.length === 0 ? (
        <p className="card p-4 text-sm text-muted">
          Nothing assigned yet — assign a course to start the board.
        </p>
      ) : (
        <div className="space-y-4">
          {board.boards.map((b) => (
            <BoardCard key={b.courseSlug} board={b} classId={board.classId} isLecturer={isLecturer} />
          ))}
        </div>
      )}
    </>
  );
}

function BoardCard({
  board,
  classId,
  isLecturer,
}: {
  board: LeaderboardCourseBoard;
  classId: string;
  isLecturer: boolean;
}) {
  return (
    <section className="card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="min-w-0 truncate font-medium">{board.title}</h2>
        <span className="shrink-0 text-xs text-muted">pass mark {board.passPct}%</span>
      </div>

      {board.ranked.length === 0 ? (
        <p className="text-sm text-muted">
          {board.viewerNotAttempted
            ? "You haven't taken the class test yet — your rank will show here after your first trial."
            : "No class attempts yet."}
        </p>
      ) : (
        <ol className="space-y-2">
          {board.ranked.map((row) => (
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
                  {row.bestAttempt != null ? `Best on trial ${row.bestAttempt}` : "Best trial —"}
                  {" · "}
                  {row.attempts}/{board.maxTrials} trials
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="mono text-xl font-semibold tracking-tight">{row.bestScorePct}%</p>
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

      {board.viewerNotAttempted && board.ranked.length === 0 ? (
        <Link
          href={`/learn/${board.courseSlug}?class=${classId}` as Route}
          className="btn btn-primary mt-3 h-10"
        >
          Take the class test
          <Icon name="arrow-right" size={16} />
        </Link>
      ) : null}

      {isLecturer && board.notAttempted.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Not yet attempted: {board.notAttempted.map((s) => s.name).join(", ")}
        </p>
      ) : null}
    </section>
  );
}
