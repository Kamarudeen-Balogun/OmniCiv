-- ── One-time backfill: rebuild the Learn points / streak ledger ──
-- Run AFTER supabase/migrations/20261201190000_learn_award_write_policies.sql
-- is applied. This is NOT a migration — do not move it into
-- supabase/migrations/ (the migration runner must never pick it up).
-- Run it once with the parent's SQL helper; re-running it is safe.
--
-- Why: the award tables were SELECT-only until the policy migration, so
-- every awardPoints / recordActivity / issueCertificate insert failed
-- with RLS 42501 and was silently swallowed. The aggregates DID land
-- (course_progress, lesson_checkpoints, progress), so the ledger can be
-- rebuilt from them. Idempotent: every statement is INSERT ... ON
-- CONFLICT DO NOTHING, so rows already written (e.g. awards earned after
-- the policy fix) are never overwritten — and a post-fix "max" award
-- stays in sync with course_progress.best_points on its own, so no
-- reconciliation step is needed.
--
-- What it rebuilds (points match lib/learn/rewards.ts: lesson 20,
-- checkpoint 10; source_id formats match the awardPoints call sites in
-- app/(app)/learn/actions.ts exactly):
--   learn_points 'test' rows       — course_progress.best_points, one per
--                                    (user, course) with attempts > 0
--   learn_points 'lesson' rows     — 20 pts per completed lesson, from
--                                    course_progress.completed_lessons
--   learn_points 'checkpoint' rows — 10 pts per first-passed checkpoint,
--                                    from lesson_checkpoints (correct=true)
--   learn_activity 'checkpoint' days — one row per (user, UTC day) a
--                                    checkpoint was passed
--   learn_activity 'lesson' days     — one row per (user, UTC day) a
--                                    lesson was completed
-- All activity dates are UTC, matching recordActivity (toISOString date).
--
-- What it CANNOT rebuild (the data is gone — say so, do not guess):
--   quiz_attempt_answers per-question history (0 rows live; the answers
--     were never stored). New attempts record history again once the
--     INSERT policy is in place.
--   learn_activity 'test' days: no surviving timestamp says which day a
--     test was attempted (course_progress.updated_at also moves on lesson
--     completion, so it cannot stand in for a test day). Streaks rebuild
--     from checkpoint/lesson days, which cover the same active days for
--     any learner who worked through lessons.
--   learn_certificates rows: already-passed learners claim theirs on the
--     course page (CertificateCard -> claimCertificateAction ->
--     issueCertificate), which succeeds once the INSERT policy is in
--     place. The claim re-checks mastery server-side (test at/above the
--     pass mark AND every checkpoint done) and hands back the existing
--     code if one was already issued — no backfill row is needed or
--     wanted here, because the certificate snapshots the earner's name
--     at issue time and must come from the live claim, not a bulk insert.

-- 1. Test points: best attempt per course (attempts > 0 only — a row with
--    no attempt has no test award to rebuild).
insert into public.learn_points (user_id, source, source_id, points)
select cp.user_id, 'test', lp.slug, coalesce(cp.best_points, 0)
from public.course_progress cp
join public.learning_paths lp on lp.id = cp.path_id
where cp.attempts > 0
  and lp.slug is not null
on conflict (user_id, source, source_id) do nothing;

-- 2. Lesson points: 20 per completed lesson.
insert into public.learn_points (user_id, source, source_id, points)
select cp.user_id, 'lesson', lp.slug || ':' || lesson_id, 20
from public.course_progress cp
join public.learning_paths lp on lp.id = cp.path_id
cross join lateral unnest(cp.completed_lessons) as lesson_id
where lp.slug is not null
on conflict (user_id, source, source_id) do nothing;

-- 3. Checkpoint points: 10 per first-passed checkpoint. The lesson public
--    id is the part after the colon in lessons.slug ("course:lesson"), or
--    the whole slug when it is stored bare; the course slug comes from
--    learning_paths via lessons.path_id (authoritative, never parsed).
insert into public.learn_points (user_id, source, source_id, points)
select
  lc.user_id,
  'checkpoint',
  lp.slug || ':' ||
    (case when position(':' in l.slug) > 0
          then split_part(l.slug, ':', 2)
          else l.slug end)
    || ':' || lc.checkpoint_key,
  10
from public.lesson_checkpoints lc
join public.lessons l on l.id = lc.lesson_id
join public.learning_paths lp on lp.id = l.path_id
where lc.correct = true
  and l.slug is not null
  and lp.slug is not null
on conflict (user_id, source, source_id) do nothing;

-- 4. Activity days: checkpoint passes (UTC date, matching recordActivity).
insert into public.learn_activity (user_id, activity_date, kind)
select lc.user_id, (lc.updated_at at time zone 'UTC')::date, 'checkpoint'
from public.lesson_checkpoints lc
where lc.correct = true
on conflict (user_id, activity_date, kind) do nothing;

-- 5. Activity days: lesson completions (UTC date, matching recordActivity).
insert into public.learn_activity (user_id, activity_date, kind)
select p.user_id, (p.updated_at at time zone 'UTC')::date, 'lesson'
from public.progress p
where p.status = 'complete'
on conflict (user_id, activity_date, kind) do nothing;

-- Verification (read-only): row counts + lifetime points per user.
-- Expect, from the pre-fix aggregates: learn_points > 0 (260 best_points
-- in course_progress alone, plus 20/lesson and 10/checkpoint), and
-- learn_activity > 0. learn_certificates stays 0 until already-passed
-- learners claim on the course page; quiz_attempt_answers stays 0
-- (history is gone — see the header).
select 'learn_points' as table_name, count(*) as rows from public.learn_points
union all
select 'learn_activity', count(*) from public.learn_activity
union all
select 'learn_certificates', count(*) from public.learn_certificates
union all
select 'quiz_attempt_answers', count(*) from public.quiz_attempt_answers;

select user_id, sum(points) as lifetime_points
from public.learn_points
group by user_id
order by lifetime_points desc;
