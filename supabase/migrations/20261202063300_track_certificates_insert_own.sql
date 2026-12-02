-- ── Track certificates: the missing INSERT policy ──
-- 20261201210000_track_certificates_exam.sql created track_certificates
-- with ONLY the "own read" SELECT policy. The certificate is written by
-- server actions (issueTrackCertificate) running as the signed-in student,
-- so the INSERT was denied by RLS (42501) and every claim silently
-- failed: issueTrackCertificate swallowed the error and returned null,
-- and the claim action reported the misleading "certificate store isn't
-- ready yet". Live-verified 2026-12-02: the exam flow works end to end
-- (Surveying & Highways, mide: 0%, 85%, 95% passes) but no certificate
-- was ever issued.
--
-- This adds the own-row INSERT, mirroring track_exam_attempts
-- "insert own" in the same migration. The SELECT policy already covers
-- the `.select("verification_code")` the insert returns, and the
-- 23505 fallback re-read — no other policy is needed (the code never
-- updates or deletes track_certificates).
--
-- DO NOT APPLY via a push — the parent applies migrations. After
-- applying, the student re-claims from the exam page (or the claim
-- button on the result view); the passed attempt is already recorded,
-- so no re-take is needed.

drop policy if exists "track_certificates: insert own" on public.track_certificates;
create policy "track_certificates: insert own" on public.track_certificates
  for insert to authenticated
  with check (user_id = (select auth.uid()));
