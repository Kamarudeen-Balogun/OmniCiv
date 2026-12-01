-- Backfill best_attempt for the one class-test row that predates the
-- column. NOT a migration — run once after
-- 20261201195600_class_test_attempts_best_attempt.sql is applied, then
-- keep this file as the record (same pattern as
-- backfill-learn-points-2026-12-01.sql).
--
-- The only class_test_attempts row in existence (2026-12-01 ~19:50 WAT):
-- TEST class "TEST Verify 2026-12-01" (2511880b-0a3f-4055-aaa2-70b50c3432bf),
-- student "Test Student" (admin account kayb32851@gmail.com, matric
-- TST/26/1202), course beam-statics, 3 attempts, best 100%. The live
-- class checks A+B (19:42–19:50 WAT) observed trial 1 scoring 100%, so
-- the best came from trial 1 — best_attempt = 1.
--
-- Guarded: only rows with best 100% on 3 attempts in that class+course
-- are touched, and only while best_attempt is still null. Any other
-- pre-column rows (none are known) stay NULL and display "—" on the
-- board.

update public.class_test_attempts
set best_attempt = 1
where class_id = '2511880b-0a3f-4055-aaa2-70b50c3432bf'
  and course_slug = 'beam-statics'
  and attempts = 3
  and best_score_pct = 100
  and best_attempt is null;
