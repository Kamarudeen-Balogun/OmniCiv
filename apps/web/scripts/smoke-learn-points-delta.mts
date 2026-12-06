/**
 * Smoke: Learn points actually added per attempt (D3).
 *
 * The live defect, test-pass section 5 (2026-12-06): mide retook the
 * Mohr–Coulomb test twice at 100% and each result page claimed "This
 * attempt earned +200 points", while the lifetime total correctly stayed
 * at 1,385 — retakes never double-count, so the total was right and the
 * message was wrong. Root cause: submitQuizAttempt returned the
 * attempt's full multiplied points as `pointsAwarded`, while the ledger
 * (`awardPoints`, "max" mode) only keeps the best per course — on a
 * retake that doesn't beat the best, the ledger adds 0.
 *
 * The fix: `awardPoints` returns `{ banked, added }` — the points the
 * call actually added to the lifetime total — and the test path reports
 * `added`. The lesson/checkpoint paths already gated their "+N points"
 * on the award actually banking, so they were never wrong; only the
 * test path claimed points it didn't add. The "max" path also returns
 * `best` — the row's value after the call (the standing best) — so
 * the result page can restate it on a 0-add retake ("Best attempt: N
 * points — already counted", owner-approved 2026-12-06). "once" has
 * no best and returns none.
 *
 * Cases: "once" (lesson/checkpoint) banks the first time and 0 after;
 * "max" (test) banks the first best, adds 0 on an equal or worse
 * retake, and adds only the improvement on a better retake; a missing
 * ledger table banks nothing and claims nothing.
 *
 * Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ~/workspace/omniciv-diagnosis/stub-react-register.mjs scripts/smoke-learn-points-delta.mts
 * (--tsconfig BEFORE --import; the reverse order fails with
 * `node: bad option: --tsconfig`. The stub register stands in for
 * `react` — whose `cache` the supabase server module imports — and
 * for `server-only`, both of which plain node cannot load.) Exit 1 on
 * any failed case.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/db/database.types";
import { awardPoints } from "../src/lib/db/learn-rewards";

type Row = {
  user_id: string;
  source: string;
  source_id: string;
  points: number;
  updated_at?: string;
};

/** In-memory `learn_points` table: the only table awardPoints touches. */
class FakeLearnPoints {
  private rows = new Map<string, Row>();
  private filters: Array<[string, unknown]> = [];

  select(_columns: string): this {
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push([column, value]);
    return this;
  }

  async maybeSingle(): Promise<{ data: { points: number } | null }> {
    const row = [...this.rows.values()].find((r) =>
      this.filters.every(([k, v]) => (r as unknown as Record<string, unknown>)[k] === v),
    );
    this.filters = [];
    return { data: row ? { points: row.points } : null };
  }

  async insert(row: Row): Promise<{ error: { code: string } | null }> {
    const key = `${row.user_id}|${row.source}|${row.source_id}`;
    if (this.rows.has(key)) return { error: { code: "23505" } };
    this.rows.set(key, row);
    return { error: null };
  }

  async upsert(row: Row, _opts: unknown): Promise<{ error: { code: string } | null }> {
    const key = `${row.user_id}|${row.source}|${row.source_id}`;
    this.rows.set(key, row);
    return { error: null };
  }

  pointsFor(userId: string, source: string, sourceId: string): number | null {
    return this.rows.get(`${userId}|${source}|${sourceId}`)?.points ?? null;
  }
}

/** A client whose `learn_points` read throws — the table-absent path. */
class BrokenLearnPoints extends FakeLearnPoints {
  override async maybeSingle(): Promise<{ data: { points: number } | null }> {
    throw new Error("relation learn_points does not exist");
  }
}

const table = new FakeLearnPoints();
const db = { from: (_table: string) => table } as unknown as SupabaseClient<Database>;
const brokenTable = new BrokenLearnPoints();
const brokenDb = { from: (_table: string) => brokenTable } as unknown as SupabaseClient<Database>;

let failures = 0;
async function check(name: string, actual: unknown, expected: unknown): Promise<void> {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

// "once" (lesson / checkpoint): first completion banks, a repeat banks 0.
await check(
  "once first lesson banks 20",
  await awardPoints(db, "u1", "lesson", "mohr:lesson-1", 20, "once"),
  { banked: true, added: 20 },
);
await check(
  "once repeat lesson banks 0",
  await awardPoints(db, "u1", "lesson", "mohr:lesson-1", 20, "once"),
  { banked: false, added: 0 },
);
await check("once row stays 20", table.pointsFor("u1", "lesson", "mohr:lesson-1"), 20);

// "max" (test): the live D3 case — first pass banks, retakes add 0,
// a better retake adds only the improvement. Every call also reports
// `best`, the standing best after the call.
await check(
  "max first pass 200 banks 200",
  await awardPoints(db, "u1", "test", "mohr-coulomb", 200, "max"),
  { banked: true, added: 200, best: 200 },
);
await check(
  "max retake same 200 adds 0",
  await awardPoints(db, "u1", "test", "mohr-coulomb", 200, "max"),
  { banked: true, added: 0, best: 200 },
);
await check(
  "max retake worse 150 adds 0",
  await awardPoints(db, "u1", "test", "mohr-coulomb", 150, "max"),
  { banked: true, added: 0, best: 200 },
);
await check(
  "max retake better 320 adds 120",
  await awardPoints(db, "u1", "test", "mohr-coulomb", 320, "max"),
  { banked: true, added: 120, best: 320 },
);
await check("max row ends at 320", table.pointsFor("u1", "test", "mohr-coulomb"), 320);

// "max" from nothing, 0 points: banks nothing, adds nothing; the
// standing best is 0 (known, not missing).
await check(
  "max zero from nothing adds 0",
  await awardPoints(db, "u2", "test", "mohr-coulomb", 0, "max"),
  { banked: true, added: 0, best: 0 },
);

// Ledger missing (migration not applied): best-effort — nothing banked,
// nothing claimed, no throw.
await check(
  "max table missing banks nothing",
  await awardPoints(brokenDb, "u1", "test", "mohr-coulomb", 200, "max"),
  { banked: false, added: 0 },
);

if (failures > 0) {
  console.error(`${failures} smoke check(s) failed`);
  process.exit(1);
}
console.log("learn-points-delta smoke: all checks passed");
