-- ── learn_certificates (new): accomplishment-only course certificates ──
-- Learn step 4: a certificate is earned only when a course is passed under
-- the mastery rule (test at/above the pass mark AND every checkpoint done).
-- One row per (user, course); the row IS the credential: it snapshots the
-- earner's name, the course title, the test score and the checkpoint/lesson
-- counts at issue time, so the certificate never changes if the course is
-- retaken or the profile is renamed. The verification_code is the unguessable
-- public key: anyone with /c/<code> can verify the certificate against this
-- row, and the Open Badges 3.0 assertion JSON is built from the row at read
-- time — nothing extra is stored.
--
-- Rows are written by the Learn server actions (service_role bypasses RLS);
-- the policy below lets a signed-in user read only their own rows, and the
-- public verification page reads through the service-role client by code.
-- Code degrades gracefully when the table is absent: a passed course offers
-- to claim its certificate once the migration is applied, and the hub simply
-- shows no certificates until then. No existing rows are touched: this only
-- adds the new table.
create table if not exists public.learn_certificates (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles(id) on delete cascade,
  path_id           uuid not null references public.learning_paths(id) on delete cascade,
  verification_code text not null unique,
  recipient_name    text not null,
  course_title      text not null,
  course_slug       text not null,
  score_pct         int not null,
  checkpoints_total int not null default 0,
  lessons_total     int not null default 0,
  issued_at         timestamptz not null default now(),
  unique (user_id, path_id)
);

create index if not exists learn_certificates_user_idx
  on public.learn_certificates (user_id);
create index if not exists learn_certificates_code_idx
  on public.learn_certificates (verification_code);

alter table public.learn_certificates enable row level security;

create policy "learn_certificates: own read" on public.learn_certificates
  for select to authenticated
  using (user_id = (select auth.uid()));
