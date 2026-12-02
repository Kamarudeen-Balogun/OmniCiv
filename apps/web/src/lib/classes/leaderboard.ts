/**
 * Class leaderboard — pure ranking rules, no database here.
 *
 * Owner's rules (2026-12-01): each student's ranking point is their
 * HIGHEST class-test pass — their best score across their trials — and
 * the board shows WHICH trial gave them that point, so the lecturer can
 * spot who passed well on the first try.
 *
 * Ranking: best score descending. Ties break by fewer trials used, then
 * the earliest trial that produced the best score, then name. Two
 * students who tie on score, trials used AND best trial share a rank
 * (competition ranking: 1, 2, 2, 4). A student with no class attempt is
 * not ranked at all.
 */

export type LeaderboardEntry = {
  userId: string;
  name: string;
  /** Best class-test score; null until the first class trial. */
  bestScorePct: number | null;
  /** The trial (1–max) that produced the best score; null when unknown
      (rows written before best_attempt existed). */
  bestAttempt: number | null;
  /** Class trials used (0–max). */
  attempts: number;
  passed: boolean;
};

export type RankedLeaderboardEntry = LeaderboardEntry & { rank: number };

export type LeaderboardBuild = {
  /** Attempters, ranked. */
  ranked: RankedLeaderboardEntry[];
  /** Students with no class attempt — never ranked. */
  notAttempted: LeaderboardEntry[];
};

/** Strictly better on the ranking keys (score, trials, best trial) — name
    only orders the display, it never decides a rank. */
function strictlyBetter(a: LeaderboardEntry, b: LeaderboardEntry): boolean {
  const aScore = a.bestScorePct ?? -1;
  const bScore = b.bestScorePct ?? -1;
  if (aScore !== bScore) return aScore > bScore;
  if (a.attempts !== b.attempts) return a.attempts < b.attempts;
  const aTrial = a.bestAttempt ?? Number.POSITIVE_INFINITY;
  const bTrial = b.bestAttempt ?? Number.POSITIVE_INFINITY;
  return aTrial < bTrial;
}

function compareEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (strictlyBetter(a, b)) return -1;
  if (strictlyBetter(b, a)) return 1;
  return a.name.localeCompare(b.name);
}

/**
 * Assign competition ranks to an already-sorted list: rank = 1 + the number
 * of entries strictly better than this one, so ties on every ranking key
 * share a rank and the next rank skips (1, 2, 2, 4). Shared with the
 * overall-best board, whose ranking keys differ but whose rank rule is
 * the same.
 */
export function assignCompetitionRanks<T extends object>(
  sorted: T[],
  strictlyBetter: (a: T, b: T) => boolean,
): (T & { rank: number })[] {
  return sorted.map((entry, i) => {
    let rank = 1;
    for (let j = 0; j < i; j++) {
      if (strictlyBetter(sorted[j], entry)) rank++;
    }
    return { ...entry, rank };
  });
}

/**
 * Rank the attempters. Entries with no score go to `notAttempted`
 * unranked. Ties on score + trials + best trial share a rank.
 */
export function buildLeaderboard(entries: LeaderboardEntry[]): LeaderboardBuild {
  const ranked = entries
    .filter((e) => e.bestScorePct != null)
    .sort(compareEntries);
  return {
    ranked: assignCompetitionRanks(ranked, strictlyBetter),
    notAttempted: entries.filter((e) => e.bestScorePct == null),
  };
}

/**
 * Which trial the best score came from, after a new submission.
 *
 * - First attempt sets it (the best is whatever this trial scored).
 * - A strictly higher score moves it to this trial.
 * - An equal or lower score keeps the EARLIEST trial that reached the
 *   best — so a student who passed well on trial 1 keeps "trial 1" even
 *   if they match the score again later.
 * - A row whose best predates the best_attempt column keeps null until a
 *   later trial beats it.
 */
export function nextBestAttempt(
  currentBestScorePct: number | null,
  currentBestAttempt: number | null,
  scorePct: number,
  attemptNo: number,
): number | null {
  if (currentBestScorePct == null) return attemptNo;
  if (scorePct > currentBestScorePct) return attemptNo;
  return currentBestAttempt;
}
