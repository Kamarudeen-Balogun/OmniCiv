-- ── Discipline tracks + track exam + track certificates ──
-- Owner-approved 2026-12-01: certificates move from one per course to ONE
-- PER COMPLETED DISCIPLINE TRACK. A track certificate is earned by
-- mastery-passing every course test in the track AND passing the track exam
-- (random questions from all the track's courses, /100, pass 70%, max 3
-- attempts, timed from the drawn mix, capped at 2h30m).
--
-- Three new tables + two new columns on learning_paths:
--   discipline_tracks   — the 4 tracks, synced from TRACKS in lib/data/learn.ts
--                          by Publish reference content (same pattern as
--                          COURSES → learning_paths).
--   learning_paths.exam_theory / exam_calc — the track-exam question banks
--                          per course (JSONB, synced from code like `quiz`).
--   track_exam_attempts — one row per (user, track, attempt 1..3). `questions`
--                          stores the drawn attempt server-side (including
--                          answer keys and theory marking guides — never sent
--                          wholesale to the client); `answers` the submitted
--                          answers; `per_course` the per-course breakdown used
--                          for the fail feedback ("revise these courses").
--   track_certificates  — one row per (user, track), mirroring
--                          learn_certificates. Already-issued COURSE
--                          certificates stay in learn_certificates and stay
--                          valid; no NEW per-course certificates are issued
--                          (the Learn actions stop calling issueCertificate).
--
-- RLS note: Learn server actions run as the signed-in user, so the student
-- must be able to insert/update their OWN exam attempt rows — the same shape
-- as class_test_attempts. The server action still validates the unlock
-- (all course tests passed) and the 3-attempt cap before writing; RLS is
-- only the own-row floor. Certificates are written by server actions and
-- read by their owner (public verification reads through the service-role
-- client by code, like learn_certificates).
--
-- AFTER APPLYING: regenerate database.types.ts
--   supabase gen types typescript --project-id fdphksquwusmblpiumwp
-- (the web code queries these tables, so the generated types must include
-- them before typecheck passes).

create table if not exists public.discipline_tracks (
  slug text primary key,
  title text not null,
  blurb text not null default '',
  course_slugs text[] not null default '{}',
  position int not null default 0
);
create index if not exists discipline_tracks_position_idx
  on public.discipline_tracks (position);

alter table public.discipline_tracks enable row level security;

drop policy if exists "discipline_tracks: read" on public.discipline_tracks;
create policy "discipline_tracks: read" on public.discipline_tracks
  for select to authenticated
  using (true);

alter table public.learning_paths
  add column if not exists exam_theory jsonb not null default '[]'::jsonb,
  add column if not exists exam_calc jsonb not null default '[]'::jsonb;

create table if not exists public.track_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  track_slug text not null,
  attempt_no int not null check (attempt_no between 1 and 3),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  score_pct int,
  passed boolean not null default false,
  per_course jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, track_slug, attempt_no)
);
create index if not exists track_exam_attempts_user_idx
  on public.track_exam_attempts (user_id);
create index if not exists track_exam_attempts_track_idx
  on public.track_exam_attempts (track_slug);

alter table public.track_exam_attempts enable row level security;

drop policy if exists "track_exam_attempts: select own" on public.track_exam_attempts;
create policy "track_exam_attempts: select own" on public.track_exam_attempts
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "track_exam_attempts: insert own" on public.track_exam_attempts;
create policy "track_exam_attempts: insert own" on public.track_exam_attempts
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "track_exam_attempts: update own" on public.track_exam_attempts;
create policy "track_exam_attempts: update own" on public.track_exam_attempts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table if not exists public.track_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  track_slug text not null,
  verification_code text not null unique,
  recipient_name text not null,
  track_title text not null,
  exam_score_pct int not null,
  courses jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default now(),
  unique (user_id, track_slug)
);
create index if not exists track_certificates_user_idx
  on public.track_certificates (user_id);
create index if not exists track_certificates_code_idx
  on public.track_certificates (verification_code);

alter table public.track_certificates enable row level security;

drop policy if exists "track_certificates: own read" on public.track_certificates;
create policy "track_certificates: own read" on public.track_certificates
  for select to authenticated
  using (user_id = (select auth.uid()));
