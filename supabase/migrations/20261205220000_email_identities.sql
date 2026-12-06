-- ── Signup email identity (security, 2026-12-05) ─────────────────────────
-- Hole, proven live: one person could open unlimited accounts from a
-- single inbox. Supabase Auth keys accounts by the email string exactly
-- as typed, but Gmail delivers `mide85356+1@gmail.com` (and dotted
-- variants) to `mide85356@gmail.com` — the confirmation code arrives,
-- the account confirms. The app now canonicalises every signup email
-- (lowercase, strip +tag, Gmail dots dropped, googlemail → gmail) and
-- keys one account per canonical inbox in email_identities (unique).
--
-- email_identities is the identity registry: one row per user, written
-- by the signup action right after supabase.auth.signUp. The unique
-- index on canonical_email is the backstop — a race between two alias
-- signups fails the second insert, and the action deletes the
-- just-created auth user instead of leaving a duplicate behind.
-- Backfilled from auth.users after applying (parent-run SQL using the
-- same rule as lib/auth/canonical-email.ts); the demo duplicate
-- mide85356+1@gmail.com is deleted as part of that step.
--
-- signup_attempts is the DB-backed per-IP signup throttle. The old
-- in-memory limiter is per-process, which was sound on one Render
-- instance but is per-instance on Vercel serverless — the DB row is
-- the shared window. 5 attempts/hour/IP. Rows older than a day are
-- swept by the throttle call itself.
--
-- RLS is enabled with NO permissive policies: only the service role
-- (which bypasses RLS) touches these tables, through the admin client
-- in the signup action. Regular users must never read or write them.
--
-- After applying: notify PostgREST so the new tables are visible to
-- the API (`notify pgrst, 'reload schema';` — included at the end of
-- this file; re-run it if the migration is applied through a path
-- that swallows it).
create table if not exists public.email_identities (
  user_id         uuid not null primary key references auth.users (id) on delete cascade,
  canonical_email text not null unique,
  email           text not null,
  created_at      timestamptz not null default now()
);

create index if not exists email_identities_canonical_idx
  on public.email_identities (canonical_email);

alter table public.email_identities enable row level security;

create table if not exists public.signup_attempts (
  ip           text not null,
  window_start timestamptz not null,
  count        integer not null default 1,
  primary key (ip, window_start)
);

alter table public.signup_attempts enable row level security;

notify pgrst, 'reload schema';
