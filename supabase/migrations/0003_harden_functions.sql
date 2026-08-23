-- ── OmniCiv function hardening ───────────────────────────────────
-- Resolves security-advisor lints 0028/0029 ("SECURITY DEFINER function
-- executable via /rest/v1/rpc") WITHOUT breaking RLS.
--
-- Why not just `revoke execute`? Empirically, revoking EXECUTE from
-- `authenticated` also blocks the RLS *policy* path — a SELECT that
-- triggers a policy calling the helper fails with 42501. So instead we
-- move every helper/trigger function into a `private` schema that
-- PostgREST does NOT expose over the Data API. Policy and trigger
-- references follow the function by OID, so nothing else changes.
-- `authenticated` still needs to run them during policy evaluation, so
-- it keeps USAGE on the schema + EXECUTE on the function.

create schema if not exists private;
grant usage on schema private to authenticated;

-- RLS membership/ownership helpers (called from policy bodies).
alter function public.is_workspace_member(uuid)   set schema private;
alter function public.is_workspace_admin(uuid)    set schema private;
alter function public.shares_workspace_with(uuid) set schema private;
alter function public.can_access_project(uuid)    set schema private;
alter function public.can_access_analysis(uuid)   set schema private;
alter function public.can_access_result(uuid)     set schema private;
alter function public.can_access_report(uuid)     set schema private;

-- Trigger helpers (fired by the trigger mechanism, never called directly;
-- they don't need any invoker grant, and now can't be reached via RPC).
alter function public.handle_new_user()      set schema private;
alter function public.handle_new_workspace() set schema private;
revoke execute on function private.handle_new_user()      from public;
revoke execute on function private.handle_new_workspace() from public;