/**
 * Smoke for the points write-health signal (audit finding #17).
 *
 * Exercises the pure floor/predicate in src/lib/learn/rewards.ts — no DB,
 * no network. Run: `node scripts/smoke-points-health.mts` from apps/web.
 * Node 24 strips the types from the imported .ts file; the `import type`
 * of IconName is erased, so no `@/` alias resolution is needed.
 */
import {
  CHECKPOINT_POINTS,
  LESSON_POINTS,
  expectedPointsMinimum,
  ledgerIsShort,
} from "../src/lib/learn/rewards.ts";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = Object.is(actual, expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${String(actual)}, want ${String(expected)}`);
}

// Base values: checkpoint 10, lesson 20.
check("checkpoint base", CHECKPOINT_POINTS, 10);
check("lesson base", LESSON_POINTS, 20);

// Floor: 3 checks + 2 lessons + 60 test-best points = 130.
const floor = expectedPointsMinimum({ checkpointsPassed: 3, lessonsCompleted: 2, testBestTotal: 60 });
check("floor 3 checks + 2 lessons + 60 test", floor, 130);

// No achievements, empty ledger: a true 0, not a failure.
check("floor with nothing earned", expectedPointsMinimum({ checkpointsPassed: 0, lessonsCompleted: 0, testBestTotal: 0 }), 0);
check("empty ledger, no achievements: not short", ledgerIsShort(0, 0), false);

// Ledger exactly at the floor: healthy.
check("ledger at floor: not short", ledgerIsShort(130, floor), false);

// Ledger above the floor (streak multipliers only ever add): healthy.
check("ledger above floor (multipliers): not short", ledgerIsShort(200, floor), false);

// Ledger below the floor: awards failed to land.
check("ledger below floor: short", ledgerIsShort(129, floor), true);

// Dec-1 mode: achievements recorded, ledger empty.
check("Dec-1 mode (achievements, 0 ledger): short", ledgerIsShort(0, floor), true);

// Ledger absent (table missing): unknown, not short — pointsIncomplete covers it.
check("ledger null: not short", ledgerIsShort(null, floor), false);

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("points-health smoke: all checks passed");
