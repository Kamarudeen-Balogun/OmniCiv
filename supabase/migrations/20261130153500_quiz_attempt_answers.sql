-- ── quiz_attempt_answers (new): per-question test attempt history ──
-- Learn step 2: the test is reformed — new question types (order-the-steps,
-- read-the-graph), server-side re-grading, and a mastery pass. The server
-- today only stores aggregates (course_progress: attempts, best score, best
-- points, passed). Each attempt's per-question answers now get one row here
-- (one per user × course × attempt number × question), so a learner's
-- history is checkable question by question and a retake never erases it.
--
-- Rows are written by recordAttemptAction (service_role bypasses RLS); the
-- policy below lets a signed-in user read only their own rows. No existing
-- rows are touched: this only adds the new table.
create table if not exists public.quiz_attempt_answers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  path_id       uuid not null references public.learning_paths(id) on delete cascade,
  attempt_no    int not null,
  question_id   text not null,
  question_type text not null check (question_type in ('mcq', 'order-steps', 'read-graph')),
  correct       boolean not null default false,
  points_earned int not null default 0,
  answer        jsonb not null default 'null'::jsonb,
  created_at    timestamptz not null default now(),
  unique (user_id, path_id, attempt_no, question_id)
);

create index if not exists quiz_attempt_answers_user_path_idx
  on public.quiz_attempt_answers (user_id, path_id, attempt_no);

alter table public.quiz_attempt_answers enable row level security;

create policy "quiz_attempt_answers: own read" on public.quiz_attempt_answers
  for select to authenticated
  using (user_id = (select auth.uid()));
