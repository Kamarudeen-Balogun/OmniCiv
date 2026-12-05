-- ── Report reviewers accumulate (R1, 2026-12-05) ─────────────────────────
-- Bug: reports.reviewed_by holds ONE id, so each review overwrote the
-- last — a second reviewer erased the first from the sign-off card.
--
-- report_reviewers is the real list: one row per (report, reviewer), in
-- review order (reviewed_at, earliest first). A reviewer who reviews again
-- adds nothing — the (report_id, reviewer_id) key makes a repeat review a
-- no-op, never a duplicate row.
--
-- reports.reviewed_by / reviewed_at are KEPT as the legacy mirror of the
-- FIRST reviewer (earliest reviewed_at), so old reads and the
-- "reviewed before approving" check keep working. The list is the
-- authority; the mirror is a convenience. Backfilled from reviewed_by
-- below, so no recorded review is lost.
--
-- After applying: notify PostgREST so the new table is visible to the API
-- (`notify pgrst, 'reload schema';` — included at the end of this file;
-- re-run it if the migration is applied through a path that swallows it).
create table if not exists public.report_reviewers (
  report_id   uuid not null references public.reports (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id),
  reviewed_at timestamptz not null default now(),
  primary key (report_id, reviewer_id)
);

create index if not exists report_reviewers_report_at_idx
  on public.report_reviewers (report_id, reviewed_at asc);

alter table public.report_reviewers enable row level security;

create policy "report_reviewers: project access" on public.report_reviewers
  for all to authenticated
  using (
    exists (
      select 1 from public.reports r
      join public.projects p on p.id = r.project_id
      join public.memberships m on m.workspace_id = p.workspace_id
      where r.id = report_reviewers.report_id
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.reports r
      join public.projects p on p.id = r.project_id
      join public.memberships m on m.workspace_id = p.workspace_id
      where r.id = report_reviewers.report_id
        and m.user_id = (select auth.uid())
    )
  );

-- Backfill: every review recorded in the single slot becomes the first row
-- of the list (its reviewed_at, else the report's creation time).
insert into public.report_reviewers (report_id, reviewer_id, reviewed_at)
select id, reviewed_by, coalesce(reviewed_at, created_at, now())
from public.reports
where reviewed_by is not null
on conflict (report_id, reviewer_id) do nothing;

notify pgrst, 'reload schema';
