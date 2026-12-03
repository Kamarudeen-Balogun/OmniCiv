-- Calculation reports — persist the last re-run verdict (2026-12-03).
--
-- The flag-detail fix made the admin detail page re-run a calculation and
-- show a true MATCH verdict, but the verdict lived only in the page's
-- client state: reload the page and the button was back with no stored
-- verdict, so an admin who re-ran, saw MATCH, reloaded and found it gone
-- would think it never ran. These columns record the last re-run on the
-- report row itself: when it ran, what the verdict was, which engine and
-- module versions ran it, and the comparison rows — so a fresh load shows
-- the stored verdict and a newer re-run replaces it.
--
-- Only a completed comparison is stored: 'match' (fresh run agrees with
-- the reported value), 'differs' (it does not), 'no-comparison' (the
-- report carries no stored result to compare against, so nothing was
-- judged). A re-run that never ran — engine unavailable, no stored
-- inputs — stores nothing and never overwrites a previous verdict.
-- last_re_run_values is the comparison rows (ResultCheck[]: key, label,
-- unit, stored, fresh, match) — the same shape the detail page renders.
--
-- No RLS change: the existing reporter-or-admin read and admin update
-- policies cover the new columns. The write happens through the admin's
-- own session (the admin update policy), never the service role.

alter table public.calculation_reports
  add column if not exists last_re_run_at timestamptz,
  add column if not exists last_re_run_verdict text,
  add column if not exists last_re_run_engine_version text,
  add column if not exists last_re_run_module_version text,
  add column if not exists last_re_run_values jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'calculation_reports_last_re_run_verdict_check'
  ) then
    alter table public.calculation_reports
      add constraint calculation_reports_last_re_run_verdict_check
      check (last_re_run_verdict is null or last_re_run_verdict in ('match', 'differs', 'no-comparison'));
  end if;
end $$;

comment on column public.calculation_reports.last_re_run_at is
  'When the last admin re-run of this report ran; null when no re-run has been stored.';
comment on column public.calculation_reports.last_re_run_verdict is
  'Verdict of the last stored re-run: match, differs, or no-comparison (no stored result to compare against). Null when no re-run has been stored; a re-run that never ran (engine unavailable, no stored inputs) stores nothing.';
comment on column public.calculation_reports.last_re_run_engine_version is
  'Engine version that produced the last stored re-run; null when none stored.';
comment on column public.calculation_reports.last_re_run_module_version is
  'Module version that produced the last stored re-run; null when none stored.';
comment on column public.calculation_reports.last_re_run_values is
  'Comparison rows of the last stored re-run (ResultCheck[]: key, label, unit, stored, fresh, match); null when none stored.';
