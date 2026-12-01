-- Public API (v1) + outbound webhooks.
--
-- API keys: personal Bearer keys for /api/v1/*. The full key is shown once
-- at creation and never stored — only its sha256 hash lives here, so a
-- database read can never leak a usable key. Keys are scoped
-- (compute:run, analyses:read, projects:read) and revocable; last_used_at
-- is updated on each authenticated call.
--
-- Webhook endpoints: outbound subscriptions — OmniCiv POSTs a signed JSON
-- event to the subscriber's URL when something happens in their projects
-- (analysis.completed, report.status_changed, project.member_added). The
-- secret signs every delivery (HMAC-SHA256, Svix-style t,v1); it must be
-- stored retrievable because it signs, not verifies — it is random,
-- per-endpoint, and revocable by deleting the endpoint. Deliveries are
-- logged per attempt with the HTTP status, so a dead endpoint is visible
-- instead of silently dropping events.
--
-- api_key_usage: fixed-window rate-limit counters, one row per key per
-- minute (60 requests/minute/key in v1). A DB counter survives restarts
-- and deploys, unlike an in-memory map on a single free-tier instance.
-- The day cap is deliberately not here — the security-hardening pass
-- revisits limits globally.

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}'::text[],
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists api_keys_owner_idx
  on public.api_keys (user_id, created_at desc);
create index if not exists api_keys_hash_idx
  on public.api_keys (key_hash);

create table if not exists public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null check (char_length(url) between 1 and 2048),
  events text[] not null default '{}'::text[],
  secret text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists webhook_endpoints_owner_idx
  on public.webhook_endpoints (user_id, created_at desc);

create table if not exists public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  endpoint_id uuid not null references public.webhook_endpoints (id) on delete cascade,
  event text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'delivered', 'failed')),
  response_status integer,
  error text,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists webhook_deliveries_endpoint_idx
  on public.webhook_deliveries (endpoint_id, created_at desc);

create table if not exists public.api_key_usage (
  key_id uuid not null references public.api_keys (id) on delete cascade,
  window_start timestamptz not null,
  requests integer not null default 0,
  primary key (key_id, window_start)
);

alter table public.api_keys enable row level security;
alter table public.webhook_endpoints enable row level security;
alter table public.webhook_deliveries enable row level security;
alter table public.api_key_usage enable row level security;

-- Owner-only: a key/endpoint belongs to the user who created it. Deliveries
-- are readable through their endpoint's owner; usage rows are never read
-- through the cookie client (the API route uses the service role).
drop policy if exists "api_keys: owner" on public.api_keys;
create policy "api_keys: owner" on public.api_keys
  for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "webhook_endpoints: owner" on public.webhook_endpoints;
create policy "webhook_endpoints: owner" on public.webhook_endpoints
  for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "webhook_deliveries: owner" on public.webhook_deliveries;
create policy "webhook_deliveries: owner" on public.webhook_deliveries
  for select to authenticated using (
    exists (
      select 1 from public.webhook_endpoints e
      where e.id = webhook_deliveries.endpoint_id and e.user_id = auth.uid()
    )
  );

comment on table public.api_keys is
  'Personal API keys for /api/v1 (Bearer auth). Only the sha256 hash is stored; the full key is shown once at creation.';
comment on table public.webhook_endpoints is
  'Outbound webhook subscriptions: OmniCiv POSTs signed JSON events to the subscriber URL. Secret signs deliveries (HMAC-SHA256).';
comment on table public.webhook_deliveries is
  'One row per webhook delivery attempt, with the HTTP status — a dead endpoint is visible, never silent.';
comment on table public.api_key_usage is
  'Fixed-window rate-limit counters: one row per API key per minute (v1 limit 60 requests/minute/key).';

-- Atomic counter bump for the rate limit: one round trip, no read-then-
-- write race. Security definer so the API route can call it through the
-- service-role client; the function only ever touches the caller's own
-- key row (the key id comes from the authenticated key, never the body).
create or replace function public.bump_api_key_usage(p_key_id uuid, p_window timestamptz)
returns integer language sql security definer set search_path = '' as $$
  insert into public.api_key_usage (key_id, window_start, requests)
  values (p_key_id, p_window, 1)
  on conflict (key_id, window_start)
  do update set requests = public.api_key_usage.requests + 1
  returning requests;
$$;
