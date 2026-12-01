-- ── Learn award tables: let the signed-in user write their own rows ──
-- Bug, proved 2026-12-01 from code + live data: dashboard "Lifetime
-- points" and "Day streak" are frozen at 0 even though the aggregates
-- record real achievements (course_progress holds 260 best_points across
-- 3 users; two users passed a course at 100%). Each award table below had
-- exactly ONE policy — SELECT for the owner — so every award insert ran
-- as the signed-in user, failed with RLS 42501, and was silently
-- swallowed by the best-effort catches in awardPoints / recordActivity /
-- issueCertificate. learn_points, learn_activity, quiz_attempt_answers
-- and learn_certificates all hold 0 rows globally on the live site.
--
-- The original migrations claim "Rows are written by the Learn server
-- actions (service_role bypasses RLS)". That is false on the live site:
-- getDbContext() (apps/web/src/lib/db/context.ts) returns the
-- request-scoped session client in auth mode; the service-role admin
-- client is used only in demo mode (AUTH_DISABLED). The fix is policies,
-- not a routing change: each table gets the same "own all" policy its
-- sibling aggregate tables already have (course_progress,
-- lesson_checkpoints, progress), so a signed-in user can insert/update
-- only their own rows. No service-role change, no code change — the
-- award calls start succeeding exactly as written.
--
-- Tables covered (one "own all" policy each, replacing "own read"):
--   learn_points         — awardPoints: plain insert ("once") + upsert ("max",
--                          which needs the UPDATE leg of FOR ALL)
--   learn_activity       — recordActivity: plain insert
--   quiz_attempt_answers — recordAttemptAction: plain insert
--   learn_certificates   — issueCertificate: plain insert (+ the existing
--                          SELECT leg for the 23505 already-issued fallback)
-- After this migration is applied, run
-- supabase/backfill-learn-points-2026-12-01.sql once to rebuild the
-- ledger from the surviving aggregates.
-- Ordering: this file's timestamp (20261201190000) is after the class
-- attempts migration (20261201120010) and after every table-creating
-- migration it touches, so the tables exist when it runs.

-- learn_points: own read -> own all
drop policy if exists "learn_points: own read" on public.learn_points;
create policy "learn_points: own all" on public.learn_points
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- learn_activity: own read -> own all
drop policy if exists "learn_activity: own read" on public.learn_activity;
create policy "learn_activity: own all" on public.learn_activity
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- quiz_attempt_answers: own read -> own all
drop policy if exists "quiz_attempt_answers: own read" on public.quiz_attempt_answers;
create policy "quiz_attempt_answers: own all" on public.quiz_attempt_answers
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- learn_certificates: own read -> own all
drop policy if exists "learn_certificates: own read" on public.learn_certificates;
create policy "learn_certificates: own all" on public.learn_certificates
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Bookkeeping: migration 20261130173000 (learn_points + learn_activity)
-- was applied by direct SQL and never recorded in schema_migrations
-- (last recorded entry is 20261028063720, 2026-10-28). Record it now so
-- future history checks agree with reality. Safe to re-run: the
-- ON CONFLICT clause makes it a no-op if the row already exists.
insert into supabase_migrations.schema_migrations (version)
values ('20261130173000')
on conflict (version) do nothing;
