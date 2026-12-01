-- Class leaderboard: record WHICH trial produced the best score.
--
-- Owner's rules (2026-12-01): each student's ranking point is their
-- HIGHEST class-test pass (best score across their 3 trials), and the
-- board shows which trial gave them that point, so the lecturer can spot
-- who passed well on the first try.
--
-- `best_attempt` (1–3) is the attempt number that set best_score_pct.
-- The web action writes it on every class-test submission: the first
-- attempt sets it, a strictly higher score moves it, an equal or lower
-- score keeps the earliest trial. Rows written before this column
-- existed keep NULL and display "—" on the board.
--
-- No RLS change: the existing "select own or lecturer" / "insert own" /
-- "update own" policies are per-table, not per-column, so they already
-- cover this column. The code degrades gracefully until this migration
-- is applied (the action and the leaderboard read retry without the
-- column on 42703).

alter table public.class_test_attempts
  add column if not exists best_attempt smallint
  check (best_attempt >= 1 and best_attempt <= 3);

comment on column public.class_test_attempts.best_attempt is
  'Trial (1-3) that produced best_score_pct; null when the best predates this column.';
