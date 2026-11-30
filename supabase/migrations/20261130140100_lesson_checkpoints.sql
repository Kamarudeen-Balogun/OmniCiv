-- ── lesson_checkpoints (new): per-lesson interactive checkpoint state ──
-- Learn step 1: lessons stop being read-only. Each checkpoint block a student
-- attempts gets one row here (one per user × lesson × checkpoint key), so
-- lesson completion can be gated on actually passing the checkpoints instead
-- of a "Mark complete" click that checks nothing.
--
-- Rows are written by the Learn server actions (service_role bypasses RLS);
-- the policy below lets a signed-in user read/write only their own rows.
-- No existing rows are touched: this only adds the new table.
create table if not exists public.lesson_checkpoints (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  lesson_id       uuid not null references public.lessons(id) on delete cascade,
  checkpoint_key  text not null,
  type            text not null check (type in ('fill-value', 'pick-formula')),
  correct         boolean not null default false,
  attempts        int not null default 0,
  updated_at      timestamptz not null default now(),
  unique (user_id, lesson_id, checkpoint_key)
);

alter table public.lesson_checkpoints enable row level security;

create policy "lesson_checkpoints: own all" on public.lesson_checkpoints
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
