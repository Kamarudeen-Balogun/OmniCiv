/**
 * Smoke: Learn result-page points wording (D3 follow-up).
 *
 * The live defect, D3 verification (2026-12-06 ~08:20 WAT): after the
 * D3 fix, a 0-add retake correctly showed "This attempt earned +0
 * points — retakes never double-count." — but the same result page
 * still headed "You scored 100% and earned 200 points." with a
 * "Points earned 200 / 200" stat. To the student, "earned 200
 * points" is a claim of points gained, and on a retake that banks 0
 * that claim is false, even though the numbers are also the test's
 * own score.
 *
 * The fix: `resultPointsCopy` (lib/learn/rewards.ts) decides the
 * wording from `pointsAwarded` — the points the attempt actually
 * added. On a 0-add retake the pass sub-line drops its "and earned
 * N points" clause and the stat is relabelled "Test score"; the
 * score itself (100%, 200 / 200) stays visible. A first pass is
 * unchanged, and class tests (no pointsAwarded) keep their existing
 * wording.
 *
 * Cases: first pass banks its full score; a streak-priced first pass
 * banks the multiplied delta; an improved retake banks only the
 * improvement — and the heading's number is now the delta too
 * (`earnedClausePoints`); a 0-add retake shows no earned clause and
 * the "Test score" label; a class test is unchanged. Best-attempt line
 * (`bestAttemptLine`, owner-approved 2026-12-06): a 0-add retake with
 * a known best restates it ("Best attempt: 200 points — already
 * counted"); everywhere else — first pass, improved retake, class
 * test, unknown best, zero best — no line. The number the line prints
 * is the EARNED best (course_progress.bestPoints, what the action
 * passes since 2026-12-06), not the ledger's banked best: mide's first
 * Mohr–Coulomb pass earned 200 but banked 220 (×1.1 streak), and the
 * live page restating 220 read wrong next to the course page's 200.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-learn-result-copy.mts
 * (plain tsx — rewards.ts has no server-only imports. Exit 1 on any
 * failed case.)
 */
import { bestAttemptLine, earnedClausePoints, resultPointsCopy } from "../src/lib/learn/rewards";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

// First pass: the attempt banked its full test score — clause shown,
// stat still "Points earned".
check("first pass 200 shows earned clause", resultPointsCopy(200), {
  showEarnedClause: true,
  statLabel: "Points earned",
});

// First pass at a streak: the banked delta is the multiplied amount
// (200 × 1.2) — clause shown, stat unchanged.
check("first pass streak-priced 240 shows earned clause", resultPointsCopy(240), {
  showEarnedClause: true,
  statLabel: "Points earned",
});

// Improved retake: only the improvement was banked (+50) — clause
// shown, and the clause's number is the delta (50), not the test
// score (200).
check("improved retake +50 shows earned clause", resultPointsCopy(50), {
  showEarnedClause: true,
  statLabel: "Points earned",
});

// The live D3 case: 0-add retake — no earned clause, stat is the test
// score, not points earned.
check("0-add retake hides earned clause", resultPointsCopy(0), {
  showEarnedClause: false,
  statLabel: "Test score",
});

// Class test: no pointsAwarded (banks no Learn points) — wording
// unchanged.
check("class test keeps earned wording", resultPointsCopy(undefined), {
  showEarnedClause: true,
  statLabel: "Points earned",
});

// The earned clause's number is the delta actually banked, not the
// attempt's test score — except class tests, which fall back to the
// attempt score (they carry no pointsAwarded).
check("clause number: first pass prints the full score", earnedClausePoints(200, 200), 200);
check("clause number: streak-priced first pass prints the delta", earnedClausePoints(240, 200), 240);
check("clause number: improved retake prints only the improvement", earnedClausePoints(50, 200), 50);
check("clause number: class test falls back to the attempt score", earnedClausePoints(undefined, 100), 100);

// Best-attempt line: only a 0-add retake with a known, positive best
// restates it — the +0 claim becomes verifiable on the spot.
check(
  "best line: 0-add retake restates the best",
  bestAttemptLine(0, 200),
  "Best attempt: 200 points — already counted",
);
// The live 2026-12-06 defect: mide's banked best was 220 (200 earned
// × 1.1 streak) but her earned best — and the course page — said 200.
// The action now passes the earned best, so the line reads 200, the
// number the student can check on the spot.
check(
  "best line: earned best 200, not banked 220",
  bestAttemptLine(0, 200),
  "Best attempt: 200 points — already counted",
);
check("best line: first pass shows nothing", bestAttemptLine(200, 200), null);
check("best line: improved retake shows nothing", bestAttemptLine(50, 200), null);
check("best line: class test shows nothing", bestAttemptLine(undefined, undefined), null);
check("best line: unknown best shows nothing", bestAttemptLine(0, undefined), null);
check("best line: zero best shows nothing", bestAttemptLine(0, 0), null);

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("learn-result-copy smoke: all checks passed");
