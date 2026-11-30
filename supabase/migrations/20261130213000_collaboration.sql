-- Collaboration: workspace invites + comments on analyses and reports.
--
-- Rules (documented in docs/HANDOVER.md):
--   * Roles are owner / admin / member. Owner and admin invite, change
--     roles and remove members; any member comments.
--   * Review and approval are the trust-critical steps: in a workspace
--     with more than one member, the reviewer and the approver must not be
--     the report's creator. In a one-member workspace the creator may
--     review and approve their own work (solo use must keep working).
--   * An invite is an unguessable token link, valid 7 days. Accepting it
--     creates the membership with the invited role.
--
-- RLS follows the membership pattern used by analysis_versions: a row is
-- visible to members of its workspace. Comment edits/deletes are the
-- author or an owner/admin. Invite creation is owner/admin only.
-- Code enforces the same rules (defence in depth + honest errors when
-- the service-role client bypasses RLS in demo mode).

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'member')),
  token text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz
);
create index if not exists workspace_invites_workspace_idx
  on public.workspace_invites (workspace_id);
create index if not exists workspace_invites_token_idx
  on public.workspace_invites (token);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  target_type text not null check (target_type in ('analysis', 'report')),
  target_id uuid not null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  parent_id uuid references public.comments (id) on delete cascade,
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists comments_target_idx
  on public.comments (workspace_id, target_type, target_id, created_at);
create index if not exists comments_parent_idx
  on public.comments (parent_id);

alter table public.workspace_invites enable row level security;
alter table public.comments enable row level security;

drop policy if exists "workspace_invites: member read" on public.workspace_invites;
create policy "workspace_invites: member read" on public.workspace_invites
  for select using (
    exists (
      select 1 from public.memberships m
      where m.workspace_id = workspace_invites.workspace_id
        and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "workspace_invites: owner/admin write" on public.workspace_invites;
create policy "workspace_invites: owner/admin write" on public.workspace_invites
  for all using (
    exists (
      select 1 from public.memberships m
      where m.workspace_id = workspace_invites.workspace_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
  ) with check (
    exists (
      select 1 from public.memberships m
      where m.workspace_id = workspace_invites.workspace_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
  );

drop policy if exists "comments: member read" on public.comments;
create policy "comments: member read" on public.comments
  for select using (
    exists (
      select 1 from public.memberships m
      where m.workspace_id = comments.workspace_id
        and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "comments: member insert" on public.comments;
create policy "comments: member insert" on public.comments
  for insert with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.memberships m
      where m.workspace_id = comments.workspace_id
        and m.user_id = (select auth.uid())
    )
  );

drop policy if exists "comments: author or owner/admin write" on public.comments;
create policy "comments: author or owner/admin write" on public.comments
  for update using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.memberships m
      where m.workspace_id = comments.workspace_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
  ) with check (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.memberships m
      where m.workspace_id = comments.workspace_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
  );

drop policy if exists "comments: author or owner/admin delete" on public.comments;
create policy "comments: author or owner/admin delete" on public.comments
  for delete using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.memberships m
      where m.workspace_id = comments.workspace_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
  );
