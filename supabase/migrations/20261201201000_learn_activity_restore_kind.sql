-- ── learn_activity: a 'restore' kind (streak multiplier + restore) ──
--
-- A streak broken by exactly one missed day can be restored by learning
-- the next day. The restore writes one row for the missed day with
-- kind = 'restore'. The streak walk (lib/learn/rewards.ts currentStreak)
-- bridges such a row without counting it as a day, so a 5-day streak
-- missed by one day and restored returns as 6 — not 1 (lost) and not 7
-- (the missed day is forgiven, not learned). Two or more missed days
-- lose the streak for good; no restore row is ever written for those.
--
-- No RLS change: the existing "own all" policy on learn_activity already
-- lets a signed-in user insert their own rows. No existing rows are
-- touched: this only widens the kind check. The code degrades gracefully
-- until this lands — the restore insert fails the check and the streak
-- simply restarts at 1 instead of failing the action that triggered it.
alter table public.learn_activity drop constraint if exists learn_activity_kind_check;
alter table public.learn_activity add constraint learn_activity_kind_check check (kind in ('checkpoint', 'lesson', 'test', 'restore'));
