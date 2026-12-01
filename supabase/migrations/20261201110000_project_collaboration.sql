-- ── OmniCiv: per-project collaboration (viewer/editor invites) ─────
--
-- Replaces the workspace-wide sharing model (20261130213000) with
-- per-project invites. The workspace is now just the account container:
-- each user owns their personal workspace; sharing happens per project.
--
--   * project_members: who can see a project, and as what.
--     viewer — see the project (datasets, analyses, reports) + comment.
--     editor — viewer + edit inputs, run analyses, create/edit reports,
--              review. Neither can invite.
--   * project_invites: one pending invite per (project, email), token link
--     valid 7 days. Accepting adds the project membership.
--   * The project creator and the workspace owner manage a project
--     (invite, remove, change roles). They are the same person in
--     practice — projects are created in the creator's own workspace —
--     but both are checked, as the owner decided.
--   * Sign-off gates (reports.ts) read project members, not workspace
--     members; comments carry the project they belong to.
--
-- RLS: the project-access helpers are redefined so every project-scoped
-- policy follows automatically. Datasets / analyses / reports keep their
-- "project access" shape, now meaning "workspace owner or project
-- member"; writes additionally need the editor role.
--
-- RETIREMENT — read before applying:
--   * `memberships` STAYS. It is the workspace-ownership record (every
--     user has an owner row; the signup trigger, the RLS helpers and the
--     workspace policies all depend on it). It is not sharing state.
--   * `workspace_invites` is dropped ONLY if it holds no rows. The owner
--     must confirm it is empty in the Supabase dashboard Table Editor
--     before applying this migration. If it is not empty the table is
--     left in place (the new code never reads it) and nothing is lost.
--   * `comments` keeps its workspace_id and gains project_id, backfilled
--     from the commented analysis/report. Rows whose target is gone keep
--     a NULL project_id and stay visible to their workspace members.

-- ── Tables ────────────────────────────────────────────────────────

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('viewer', 'editor')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create index if not exists project_members_project_idx
  on public.project_members (project_id);
create index if not exists project_members_user_idx
  on public.project_members (user_id);

create table if not exists public.project_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  email text not null,
  role text not null check (role in ('viewer', 'editor')),
  token text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index if not exists project_invites_project_idx
  on public.project_invites (project_id);
create index if not exists project_invites_token_idx
  on public.project_invites (token);
-- One pending invite per (project, email).
create unique index if not exists project_invites_pending_unique
  on public.project_invites (project_id, email)
  where accepted_at is null and revoked_at is null;

-- Comments gain the project they belong to (backfilled from the target).
alter table public.comments
  add column if not exists project_id uuid references public.projects (id) on delete cascade;
create index if not exists comments_project_idx
  on public.comments (project_id);
update public.comments c
  set project_id = a.project_id
  from public.analyses a
  where c.target_type = 'analysis' and c.target_id = a.id and c.project_id is null;
update public.comments c
  set project_id = r.project_id
  from public.reports r
  where c.target_type = 'report' and c.target_id = r.id and c.project_id is null;

-- ── Helpers (private schema, SECURITY DEFINER — same pattern as 0002/0003:
--    the helpers run as the table owner, so their inner queries bypass RLS
--    and policy-on-A-queries-B cannot recurse) ─────────────────────

-- My role on a project: 'owner' (workspace owner, or the project creator),
-- 'editor' / 'viewer' (project member), or NULL (no access).
create or replace function private.project_role(p uuid)
returns text language sql security definer set search_path = '' stable as $$
  select case
    when exists (
      select 1 from public.projects pr
      join public.memberships m on m.workspace_id = pr.workspace_id
      where pr.id = p and m.user_id = (select auth.uid()) and m.role = 'owner'
    ) then 'owner'
    when exists (
      select 1 from public.projects pr
      where pr.id = p and pr.created_by = (select auth.uid())
    ) then 'owner'
    else (
      select pm.role from public.project_members pm
      where pm.project_id = p and pm.user_id = (select auth.uid())
    )
  end;
$$;

-- Project access is now: workspace owner, project creator, or project member.
-- Every project-scoped policy reads through this, so redefining it here
-- moves datasets / analyses / reports / children to per-project access.
create or replace function private.can_access_project(p uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select private.project_role(p) is not null;
$$;

create or replace function private.can_edit_project(p uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select private.project_role(p) in ('owner', 'editor');
$$;

create or replace function private.can_manage_project(p uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select private.project_role(p) = 'owner';
$$;

create or replace function private.can_access_analysis(a uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analyses an
    where an.id = a and private.can_access_project(an.project_id)
  );
$$;

create or replace function private.can_edit_analysis(a uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analyses an
    where an.id = a and private.can_edit_project(an.project_id)
  );
$$;

create or replace function private.can_access_result(r uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analysis_results ar
    join public.analyses an on an.id = ar.analysis_id
    where ar.id = r and private.can_access_project(an.project_id)
  );
$$;

create or replace function private.can_edit_result(r uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.analysis_results ar
    join public.analyses an on an.id = ar.analysis_id
    where ar.id = r and private.can_edit_project(an.project_id)
  );
$$;

create or replace function private.can_access_report(rep uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.reports r
    where r.id = rep and private.can_access_project(r.project_id)
  );
$$;

create or replace function private.can_edit_report(rep uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.reports r
    where r.id = rep and private.can_edit_project(r.project_id)
  );
$$;

-- Profiles stay readable between people who share a project, in either
-- direction (member ↔ member, member ↔ workspace owner), so names render
-- on comments and in the People list.
create or replace function private.shares_workspace_with(other uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1
    from public.memberships m1
    join public.memberships m2 on m1.workspace_id = m2.workspace_id
    where m1.user_id = (select auth.uid()) and m2.user_id = other
  ) or exists (
    select 1
    from public.project_members pm1
    join public.project_members pm2 on pm1.project_id = pm2.project_id
    where pm1.user_id = (select auth.uid()) and pm2.user_id = other
  ) or exists (
    select 1
    from public.projects pr
    join public.project_members pm on pm.project_id = pr.id
    join public.memberships m on m.workspace_id = pr.workspace_id and m.role = 'owner'
    where pm.user_id = other and m.user_id = (select auth.uid())
  ) or exists (
    select 1
    from public.projects pr
    join public.project_members pm on pm.project_id = pr.id
    join public.memberships m on m.workspace_id = pr.workspace_id and m.role = 'owner'
    where pm.user_id = (select auth.uid()) and m.user_id = other
  );
$$;

-- ── Policies ──────────────────────────────────────────────────────

-- Projects: anyone who can access the project can read it; only the
-- workspace owner / project creator manages it. Creating stays
-- workspace-scoped (a project is created in your own workspace).
drop policy if exists "projects: member all" on public.projects;
create policy "projects: select access" on public.projects
  for select to authenticated using (private.can_access_project(id));
create policy "projects: insert own workspace" on public.projects
  for insert to authenticated with check (private.is_workspace_member(workspace_id));
create policy "projects: update edit" on public.projects
  for update to authenticated
  using (private.can_edit_project(id))
  with check (private.can_edit_project(id));
create policy "projects: delete owner" on public.projects
  for delete to authenticated using (private.can_manage_project(id));

-- Datasets / analyses / reports: read for anyone with access, writes for
-- owner/editor only. Viewers read and comment; they cannot write.
drop policy if exists "datasets: project access" on public.datasets;
create policy "datasets: select access" on public.datasets
  for select to authenticated using (private.can_access_project(project_id));
create policy "datasets: insert edit" on public.datasets
  for insert to authenticated with check (private.can_edit_project(project_id));
create policy "datasets: update edit" on public.datasets
  for update to authenticated
  using (private.can_edit_project(project_id))
  with check (private.can_edit_project(project_id));
create policy "datasets: delete edit" on public.datasets
  for delete to authenticated using (private.can_edit_project(project_id));

drop policy if exists "analyses: project access" on public.analyses;
create policy "analyses: select access" on public.analyses
  for select to authenticated using (private.can_access_project(project_id));
create policy "analyses: insert edit" on public.analyses
  for insert to authenticated with check (private.can_edit_project(project_id));
create policy "analyses: update edit" on public.analyses
  for update to authenticated
  using (private.can_edit_project(project_id))
  with check (private.can_edit_project(project_id));
create policy "analyses: delete edit" on public.analyses
  for delete to authenticated using (private.can_edit_project(project_id));

drop policy if exists "reports: project access" on public.reports;
create policy "reports: select access" on public.reports
  for select to authenticated using (private.can_access_project(project_id));
create policy "reports: insert edit" on public.reports
  for insert to authenticated with check (private.can_edit_project(project_id));
create policy "reports: update edit" on public.reports
  for update to authenticated
  using (private.can_edit_project(project_id))
  with check (private.can_edit_project(project_id));
create policy "reports: delete edit" on public.reports
  for delete to authenticated using (private.can_edit_project(project_id));

-- Analysis children + report sections: same split, through the parent.
drop policy if exists "results: analysis access" on public.analysis_results;
create policy "results: select access" on public.analysis_results
  for select to authenticated using (private.can_access_analysis(analysis_id));
create policy "results: write edit" on public.analysis_results
  for insert to authenticated with check (private.can_edit_analysis(analysis_id));
create policy "results: update edit" on public.analysis_results
  for update to authenticated
  using (private.can_edit_analysis(analysis_id))
  with check (private.can_edit_analysis(analysis_id));
create policy "results: delete edit" on public.analysis_results
  for delete to authenticated using (private.can_edit_analysis(analysis_id));

drop policy if exists "plots: analysis access" on public.plots;
create policy "plots: select access" on public.plots
  for select to authenticated using (private.can_access_analysis(analysis_id));
create policy "plots: write edit" on public.plots
  for insert to authenticated with check (private.can_edit_analysis(analysis_id));
create policy "plots: update edit" on public.plots
  for update to authenticated
  using (private.can_edit_analysis(analysis_id))
  with check (private.can_edit_analysis(analysis_id));
create policy "plots: delete edit" on public.plots
  for delete to authenticated using (private.can_edit_analysis(analysis_id));

drop policy if exists "provenance: analysis access" on public.provenance_records;
create policy "provenance: select access" on public.provenance_records
  for select to authenticated using (private.can_access_analysis(analysis_id));
create policy "provenance: write edit" on public.provenance_records
  for insert to authenticated with check (private.can_edit_analysis(analysis_id));
create policy "provenance: update edit" on public.provenance_records
  for update to authenticated
  using (private.can_edit_analysis(analysis_id))
  with check (private.can_edit_analysis(analysis_id));
create policy "provenance: delete edit" on public.provenance_records
  for delete to authenticated using (private.can_edit_analysis(analysis_id));

drop policy if exists "steps: result access" on public.calculation_steps;
create policy "steps: select access" on public.calculation_steps
  for select to authenticated using (private.can_access_result(result_id));
create policy "steps: write edit" on public.calculation_steps
  for insert to authenticated with check (private.can_edit_result(result_id));
create policy "steps: update edit" on public.calculation_steps
  for update to authenticated
  using (private.can_edit_result(result_id))
  with check (private.can_edit_result(result_id));
create policy "steps: delete edit" on public.calculation_steps
  for delete to authenticated using (private.can_edit_result(result_id));

drop policy if exists "report_sections: report access" on public.report_sections;
create policy "report_sections: select access" on public.report_sections
  for select to authenticated using (private.can_access_report(report_id));
create policy "report_sections: write edit" on public.report_sections
  for insert to authenticated with check (private.can_edit_report(report_id));
create policy "report_sections: update edit" on public.report_sections
  for update to authenticated
  using (private.can_edit_report(report_id))
  with check (private.can_edit_report(report_id));
create policy "report_sections: delete edit" on public.report_sections
  for delete to authenticated using (private.can_edit_report(report_id));

-- Comments: anyone with project access reads and comments; delete/resolve
-- is the author or an owner/editor. Rows whose target is gone (project_id
-- NULL) keep the old workspace rule so nothing already written vanishes.
drop policy if exists "comments: member read" on public.comments;
drop policy if exists "comments: member insert" on public.comments;
drop policy if exists "comments: author or owner/admin write" on public.comments;
drop policy if exists "comments: author or owner/admin delete" on public.comments;
create policy "comments: select access" on public.comments
  for select to authenticated using (
    (project_id is not null and private.can_access_project(project_id))
    or (project_id is null and private.is_workspace_member(workspace_id))
  );
create policy "comments: insert access" on public.comments
  for insert to authenticated with check (
    author_id = (select auth.uid())
    and (
      (project_id is not null and private.can_access_project(project_id))
      or (project_id is null and private.is_workspace_member(workspace_id))
    )
  );
create policy "comments: update author or editor" on public.comments
  for update to authenticated using (
    author_id = (select auth.uid())
    or (project_id is not null and private.can_edit_project(project_id))
    or (project_id is null and private.is_workspace_admin(workspace_id))
  ) with check (
    author_id = (select auth.uid())
    or (project_id is not null and private.can_edit_project(project_id))
    or (project_id is null and private.is_workspace_admin(workspace_id))
  );
create policy "comments: delete author or editor" on public.comments
  for delete to authenticated using (
    author_id = (select auth.uid())
    or (project_id is not null and private.can_edit_project(project_id))
    or (project_id is null and private.is_workspace_admin(workspace_id))
  );

-- Project members + invites. Member rows are written by the invite-accept
-- flow through the service-role client, so there is deliberately no INSERT
-- policy for project_members: a user-scoped insert cannot express it.
alter table public.project_members enable row level security;
alter table public.project_invites enable row level security;

drop policy if exists "project_members: select access" on public.project_members;
create policy "project_members: select access" on public.project_members
  for select to authenticated using (private.can_access_project(project_id));
drop policy if exists "project_members: update manage" on public.project_members;
create policy "project_members: update manage" on public.project_members
  for update to authenticated
  using (private.can_manage_project(project_id))
  with check (private.can_manage_project(project_id));
drop policy if exists "project_members: delete manage" on public.project_members;
create policy "project_members: delete manage" on public.project_members
  for delete to authenticated using (private.can_manage_project(project_id));

drop policy if exists "project_invites: select access" on public.project_invites;
create policy "project_invites: select access" on public.project_invites
  for select to authenticated using (private.can_access_project(project_id));
drop policy if exists "project_invites: insert manage" on public.project_invites;
create policy "project_invites: insert manage" on public.project_invites
  for insert to authenticated with check (private.can_manage_project(project_id));
drop policy if exists "project_invites: update manage" on public.project_invites;
create policy "project_invites: update manage" on public.project_invites
  for update to authenticated
  using (private.can_manage_project(project_id))
  with check (private.can_manage_project(project_id));
-- No delete policy for invites: revoking is an update (revoked_at).

-- ── Retire the workspace invite table, only when it is empty ────────
-- The owner confirms emptiness in the Table Editor before applying. If
-- rows exist (a pending workspace invite was never answered) the table
-- is left in place and the new code simply never reads it.
do $$
begin
  if not exists (select 1 from public.workspace_invites) then
    drop table if exists public.workspace_invites cascade;
  end if;
end $$;
