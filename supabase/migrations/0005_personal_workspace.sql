-- ── OmniCiv: personal workspace on signup ────────────────────────
-- After 0002/0003, a new auth user got a `profiles` row but no
-- workspace — so they couldn't create projects (projects require a
-- workspace_id, and RLS requires membership). Here we extend the
-- signup trigger to also create a personal workspace; the existing
-- `on_workspace_created` trigger then grants the 'owner' membership.
--
-- The function lives in `private` (moved there by 0003); we
-- create-or-replace it in place. security definer + search_path=''
-- means every object is schema-qualified.
--
-- (Applied remotely as migration `personal_workspace_on_signup`;
--  committed here for local↔remote parity.)

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;

  -- One personal workspace per user (guard keeps this idempotent).
  if not exists (select 1 from public.workspaces w where w.owner_id = new.id) then
    insert into public.workspaces (name, type, owner_id)
    values (
      coalesce(nullif(new.raw_user_meta_data->>'full_name', ''),
               split_part(new.email, '@', 1)) || '''s workspace',
      'personal',
      new.id
    );
  end if;

  return new;
end;
$$;

-- Backfill: any pre-existing profile that owns no workspace gets one.
-- The on_workspace_created trigger issues the owner membership.
insert into public.workspaces (name, type, owner_id)
select coalesce(nullif(p.full_name, ''), 'My') || '''s workspace', 'personal', p.id
from public.profiles p
where not exists (select 1 from public.workspaces w where w.owner_id = p.id);
