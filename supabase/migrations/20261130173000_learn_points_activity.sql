-- ── learn_points + learn_activity (new): lifetime points and daily streaks ──
-- Learn step 3: points, streaks and badges. The test already pays 20 points
-- per question (best attempt per course, in course_progress.best_points);
-- this ledger adds the rest of the economy — 10 points per checkpoint first
-- passed, 20 per lesson first completed — one row per (user, source, id),
-- so re-doing something already earned pays nothing and a retake never
-- erases what was earned. learn_activity records one row per (user, day,
-- kind) for the days a learner passed a checkpoint, completed a lesson or
-- attempted a test, which is what the streak counts.
--
-- Rows are written by the Learn server actions (service_role bypasses RLS);
-- the policies below let a signed-in user read only their own rows. Code
-- degrades gracefully when the tables are absent: points fall back to the
-- test bests and the streak shows as unavailable until the migration is
-- applied. No existing rows are touched: this only adds the new tables.
create table if not exists public.learn_points (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  source      text not null check (source in ('checkpoint', 'lesson', 'test')),
  source_id   text not null,
  points      int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, source, source_id)
);

create index if not exists learn_points_user_idx
  on public.learn_points (user_id);

alter table public.learn_points enable row level security;

create policy "learn_points: own read" on public.learn_points
  for select to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.learn_activity (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  kind          text not null check (kind in ('checkpoint', 'lesson', 'test')),
  created_at    timestamptz not null default now(),
  unique (user_id, activity_date, kind)
);

create index if not exists learn_activity_user_date_idx
  on public.learn_activity (user_id, activity_date);

alter table public.learn_activity enable row level security;

create policy "learn_activity: own read" on public.learn_activity
  for select to authenticated
  using (user_id = (select auth.uid()));
