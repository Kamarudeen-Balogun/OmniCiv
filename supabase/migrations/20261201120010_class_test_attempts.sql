-- Class tests: attempts live in the classroom, not in personal Learn.
--
-- Two rules this table exists for (owner, 2026-12-01):
--   1. A class test has a maximum of THREE trials.
--   2. The classroom is separate from personal achievements: a student who
--      already passed the course on their own still does the class test
--      again, and nothing done in class ever changes their personal points,
--      badges, certificates or personal best score.
--
-- Before this table the roster read the personal course_progress rows
-- (see 20261201120007_classes.sql: "the roster reads the existing
-- course_progress rows"), so a prior personal pass showed as Passed in the
-- class without the student doing anything in class. From here the roster
-- reads ONLY these rows for score and pass: a student with no row here
-- shows "no test yet" and is never Passed in the class, whatever their
-- personal record says. Lessons done still counts what the student worked
-- through in Learn (lessons are learned once; the TEST is what the class
-- re-takes), and checkpoints are the same shared lesson checks the mastery
-- rule already uses — but the score, the trial budget and the pass are
-- class-only.
--
-- One row per (class, student, assigned course). `attempts` is the trial
-- budget used (0..3); `best_score_pct` / `best_points` are the class
-- attempt's own best; `passed` is a snapshot written at submit time (test
-- at/above the pass mark AND all checkpoints passed) — the roster
-- re-derives it live from best score + current checkpoint state, the same
-- way the personal roster derived it from best score + checkpoints.
-- Per-question history is NOT kept for class attempts: quiz_attempt_answers
-- has no class column, and mixing class answers into the personal history
-- would confuse the personal attempt numbers. The class record is the
-- aggregate only.
--
-- Unassigning a course does NOT delete these rows: the trial budget is per
-- class + course, and deleting on unassign would let a re-assign reset the
-- 3-trial cap. Rows die with the class (on delete cascade).
--
-- RLS note: Learn server actions run as the signed-in user (service role
-- only in demo mode), so the student must be able to insert/update their
-- OWN row — the same shape as course_progress. The server action still
-- validates membership + assignment before writing; RLS is only the
-- own-row floor.

create table if not exists public.class_test_attempts (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null,
  course_slug text not null,
  attempts int not null default 0 check (attempts >= 0),
  best_score_pct numeric,
  best_points int not null default 0,
  passed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (class_id, user_id, course_slug)
);
create index if not exists class_test_attempts_user_idx on public.class_test_attempts (user_id);
create index if not exists class_test_attempts_course_idx on public.class_test_attempts (course_slug);

alter table public.class_test_attempts enable row level security;

drop policy if exists "class_test_attempts: select own or lecturer" on public.class_test_attempts;
create policy "class_test_attempts: select own or lecturer" on public.class_test_attempts
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_class_lecturer(class_id));

drop policy if exists "class_test_attempts: insert own" on public.class_test_attempts;
create policy "class_test_attempts: insert own" on public.class_test_attempts
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "class_test_attempts: update own" on public.class_test_attempts;
create policy "class_test_attempts: update own" on public.class_test_attempts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "class_test_attempts: delete lecturer" on public.class_test_attempts;
create policy "class_test_attempts: delete lecturer" on public.class_test_attempts
  for delete to authenticated
  using (private.is_class_lecturer(class_id));
