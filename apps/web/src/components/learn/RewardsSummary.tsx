import Link from "next/link";
import type { Route } from "next";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import type { LearnSummary } from "@/lib/db/learn-rewards";
import { formatMultiplier } from "@/lib/learn/rewards";

/**
 * RewardsSummary — the Learn step-3 shelf: lifetime points, daily streak,
 * and the badge collection. Two shapes:
 *
 *  - Full (Learn hub): points + streak side by side, then every badge —
 *    earned in full colour, locked dimmed with what it takes.
 *  - Compact (dashboard): points + streak, then the earned badges only,
 *    with a count and a link to Learn.
 *
 * Nothing is hard-locked behind points or badges — they are a record of
 * what the learner already did, not a gate. Points are multiplied by the
 * day streak (×1 on day 1, +0.1 each day, up to ×2), and a streak broken
 * by exactly one missed day can be restored by learning the next day.
 * While the migration is unapplied the totals are flagged honestly
 * (points count test bests only, streak unavailable) instead of showing
 * a made-up zero. The same honesty applies when the ledger exists but
 * its total is short of what the learner's saved achievements should
 * have banked (pointsMayBeIncomplete): the total is shown as possibly
 * incomplete, never asserted as complete.
 */
export function RewardsSummary({
  summary,
  compact = false,
  bare = false,
}: {
  summary: LearnSummary;
  compact?: boolean;
  /** Bare: no outer card or margin — for the rewards modal, which supplies
   *  its own panel. Only the full (Learn hub) shape supports it; the
   *  compact dashboard shape keeps its card. */
  bare?: boolean;
}) {
  const earned = summary.badges.filter((b) => b.earned);

  const pointsBlock = (
    <div>
      <p className="text-xs text-muted">Lifetime points</p>
      <p className="mono mt-1 text-2xl font-semibold tracking-tight">{summary.points}</p>
      <p className="mt-0.5 text-xs text-faint">
        {summary.pointsIncomplete
          ? "Test points only for now — check and lesson points count once the database update is applied."
          : summary.pointsMayBeIncomplete
            ? "This total looks short of what your passed checks, lessons and tests should have earned — some awards may not have been recorded."
            : "From tests, checks and lessons — retakes never double-count."}
      </p>
      {summary.pointsToday ? (
        <p className="mt-1 text-xs text-muted">
          +{summary.pointsToday.total} earned today
          {summary.pointsToday.last ? (
            <>
              {" · "}
              {summary.pointsToday.last.source === "test"
                ? "Test passed"
                : summary.pointsToday.last.source === "lesson"
                  ? "Lesson completed"
                  : "Checkpoint passed"}
              {summary.pointsToday.last.courseSlug ? ` · ${summary.pointsToday.last.courseSlug}` : ""}
              {", "}
              {new Date(summary.pointsToday.last.at).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );

  const streakBlock = (
    <div>
      <p className="text-xs text-muted">Day streak</p>
      <p className="mono mt-1 text-2xl font-semibold tracking-tight">
        {summary.streak == null ? "—" : `${summary.streak} ${summary.streak === 1 ? "day" : "days"}`}
      </p>
      <p className="mt-0.5 text-xs text-faint">
        {summary.streakState?.kind === "restorable"
          ? `Your ${summary.streakState.preBreak}-day streak broke yesterday — learn today to restore it.`
          : summary.streak == null
            ? "Streaks start once the database update is applied."
            : summary.multiplier > 1
              ? `${formatMultiplier(summary.multiplier)} today — every point you earn is multiplied. A missed day resets the streak.`
              : "Learn on consecutive days — each day adds ×0.1 to your points, up to ×2. A missed day resets the streak."}
      </p>
    </div>
  );

  if (compact) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Your learning</h2>
          <Link href="/learn" className="text-xs font-medium text-primary hover:underline">
            Learn →
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {pointsBlock}
          {streakBlock}
        </div>
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs text-muted">
            {summary.certificates === 0
              ? "No certificates yet — complete a track to earn one."
              : `${summary.certificates} ${summary.certificates === 1 ? "certificate" : "certificates"} earned — `}
            {summary.certificates > 0 ? (
              <Link href="/certificates" className="font-medium text-primary hover:underline">
                view them
              </Link>
            ) : null}
          </p>
        </div>
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs text-muted">
            {earned.length === 0
              ? "No badges yet — pass your first check to earn one."
              : `${earned.length} of ${summary.badges.length} badges`}
          </p>
          {earned.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {earned.map(({ def }) => (
                <span
                  key={def.id}
                  title={def.description}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
                >
                  <Icon name={def.icon} size={13} />
                  {def.title}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={bare ? "" : "card mb-6 p-4 sm:p-5"}>
      <div className="grid grid-cols-2 gap-4">
        {pointsBlock}
        {streakBlock}
      </div>
      <p className="mt-3 text-xs text-muted">
        Points are multiplied by your day streak: ×1 on day 1, +0.1 each day, up to ×2.
        Miss exactly one day and learning the next day restores your streak.
      </p>
      <p className="mt-3 text-xs text-muted">
        {summary.certificates === 0
          ? "No certificates yet — complete a track to earn one; the list is just below."
          : `${summary.certificates} ${summary.certificates === 1 ? "certificate" : "certificates"} earned — see the list below.`}
      </p>
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Badges</h2>
          <Chip variant={earned.length > 0 ? "verified" : "neutral"}>
            {earned.length} of {summary.badges.length} earned
          </Chip>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.badges.map(({ def, earned: isEarned }) => (
            <div
              key={def.id}
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                isEarned ? "border-accent/40 bg-accent/5" : "border-border opacity-70"
              }`}
            >
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                  isEarned ? "bg-accent/15 text-accent" : "bg-surface-2 text-faint"
                }`}
              >
                <Icon name={isEarned ? def.icon : "lock"} size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{def.title}</p>
                <p className="mt-0.5 text-xs text-muted">{def.description}</p>
                <p className="mt-1 text-[0.7rem] font-medium uppercase tracking-wider text-faint">
                  {isEarned ? "Earned" : "Locked"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
