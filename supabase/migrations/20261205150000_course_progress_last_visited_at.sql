-- Learn hub Continue banner: remember the last course the learner opened.
--
-- `updated_at` only moves on progress writes (lesson completion, test
-- attempts) — opening a course without doing anything never stamped it, so
-- the banner could not know which course was visited last. The banner now
-- shows the last-visited qualifying course (started but incomplete, or
-- lessons done but test not taken; never a test-taken course), so the visit
-- needs its own timestamp, stamped on every course/lesson page open.
alter table public.course_progress
  add column if not exists last_visited_at timestamptz;

comment on column public.course_progress.last_visited_at is
  'Last time the learner opened this course (course page or any lesson in it). Drives the Learn hub Continue banner.';

-- Backfill from the last progress write so courses with history keep a
-- sensible visit time instead of reading as never visited.
update public.course_progress
  set last_visited_at = updated_at
  where last_visited_at is null;
