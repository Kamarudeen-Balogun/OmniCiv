-- Notifications: in-app inbox + email preferences.
--
-- Rules (documented in docs/HANDOVER.md):
--   * One row per recipient. A notification is never sent to its own actor.
--   * Writes go through the service-role client (lib/db/notifications.ts),
--     the same pattern as audit_log: the app inserts for other members, so
--     a user-scoped INSERT policy cannot express it. Reads and mark-read
--     go through the user-scoped client under the policies below.
--   * Email is best-effort and never load-bearing: the in-app row always
--     exists first; mail is sent only when RESEND_API_KEY is configured
--     and the recipient has email enabled for that kind.
--   * Kinds: report_submitted, report_reviewed, report_approved,
--     report_sent_back, comment, comment_reply, mention, invite_accepted,
--     shared.
--   * Preferences default to email on for everything; the user can turn
--     email off per group (comments, sign-off) in Settings.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'report_submitted', 'report_reviewed', 'report_approved',
    'report_sent_back', 'comment', 'comment_reply', 'mention',
    'invite_accepted', 'shared'
  )),
  title text not null,
  body text not null default '',
  target_type text check (target_type in ('report', 'analysis')),
  target_id uuid,
  project_id uuid references public.projects (id) on delete set null,
  link text,
  actor_id uuid references public.profiles (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx
  on public.notifications (user_id, read_at, created_at desc);
create index if not exists notifications_workspace_idx
  on public.notifications (workspace_id, created_at desc);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email_enabled boolean not null default true,
  email_on_comments boolean not null default true,
  email_on_signoff boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

drop policy if exists "notifications: own read" on public.notifications;
create policy "notifications: own read" on public.notifications
  for select using (user_id = (select auth.uid()));

drop policy if exists "notifications: own update" on public.notifications;
create policy "notifications: own update" on public.notifications
  for update using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "notifications: own delete" on public.notifications;
create policy "notifications: own delete" on public.notifications
  for delete using (user_id = (select auth.uid()));

drop policy if exists "notification_preferences: own read" on public.notification_preferences;
create policy "notification_preferences: own read" on public.notification_preferences
  for select using (user_id = (select auth.uid()));

drop policy if exists "notification_preferences: own write" on public.notification_preferences;
create policy "notification_preferences: own write" on public.notification_preferences
  for all using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
