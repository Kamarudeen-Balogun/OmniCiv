-- Student/lecturer programme: Classes.
--
-- A lecturer creates a class (e.g. "CVE 302 — Structural Analysis"),
-- students join with a short shareable code, the lecturer assigns Learn
-- courses (optionally with a due date) and watches a roster of each
-- student's progress per assigned course. Progress itself is NOT copied
-- here: the roster reads the existing course_progress / lesson_checkpoints
-- / learn_certificates rows, so a class never disagrees with Learn.
--
-- Classes are NOT workspace-scoped: a lecturer's students each have their
-- own personal workspace. Membership is by user_id only.
--
-- Member rows are written through the service-role client by the create /
-- join actions (same shape as project_members: a user-scoped insert cannot
-- express "knows the join code"), so there is deliberately no INSERT policy
-- for class_members. Reads and lecturer-managed writes go through RLS.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  institution text,
  term text,
  join_code text not null unique,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists classes_created_by_idx on public.classes (created_by);
create index if not exists classes_join_code_idx on public.classes (join_code);

create table if not exists public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('lecturer', 'student')),
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index if not exists class_members_user_idx on public.class_members (user_id);

create table if not exists public.class_assignments (
  class_id uuid not null references public.classes (id) on delete cascade,
  course_slug text not null,
  due_at timestamptz,
  assigned_by uuid,
  created_at timestamptz not null default now(),
  primary key (class_id, course_slug)
);
create index if not exists class_assignments_course_idx on public.class_assignments (course_slug);

-- Role of the caller on one class: the member row, or 'lecturer' when they
-- created the class (the creator is also written a lecturer member row, so
-- the second branch is only a fallback for rows created before that).
create or replace function private.class_role(c uuid)
returns text language sql security definer set search_path = '' stable as $$
  select coalesce(
    (select m.role from public.class_members m
      where m.class_id = c and m.user_id = (select auth.uid())),
    (select 'lecturer' from public.classes cl
      where cl.id = c and cl.created_by = (select auth.uid()))
  );
$$;

create or replace function private.is_class_member(c uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select private.class_role(c) is not null;
$$;

create or replace function private.is_class_lecturer(c uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select private.class_role(c) = 'lecturer';
$$;

alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.class_assignments enable row level security;

drop policy if exists "classes: select member" on public.classes;
create policy "classes: select member" on public.classes
  for select to authenticated
  using (private.is_class_member(id) or created_by = (select auth.uid()));
drop policy if exists "classes: insert creator" on public.classes;
create policy "classes: insert creator" on public.classes
  for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "classes: update creator" on public.classes;
create policy "classes: update creator" on public.classes
  for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));
drop policy if exists "classes: delete creator" on public.classes;
create policy "classes: delete creator" on public.classes
  for delete to authenticated using (created_by = (select auth.uid()));

drop policy if exists "class_members: select member" on public.class_members;
create policy "class_members: select member" on public.class_members
  for select to authenticated using (private.is_class_member(class_id));
drop policy if exists "class_members: delete lecturer or self" on public.class_members;
create policy "class_members: delete lecturer or self" on public.class_members
  for delete to authenticated
  using (private.is_class_lecturer(class_id) or user_id = (select auth.uid()));

drop policy if exists "class_assignments: select member" on public.class_assignments;
create policy "class_assignments: select member" on public.class_assignments
  for select to authenticated using (private.is_class_member(class_id));
drop policy if exists "class_assignments: write lecturer" on public.class_assignments;
create policy "class_assignments: write lecturer" on public.class_assignments
  for all to authenticated
  using (private.is_class_lecturer(class_id))
  with check (private.is_class_lecturer(class_id));
