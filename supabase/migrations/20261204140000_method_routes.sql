-- ── OmniCiv: method route index for retrieval-based chat routing ────────
-- The chat's method vocabulary used to be a hardcoded 16-method list in
-- the web tier (apps/web/src/lib/solve-from-photo/methods.ts). The live
-- catalog is 142 methods (84 live, verified 2026-12-04) — far past what
-- any classify prompt can carry, and a hand list goes stale on every new
-- module. So routing is retrieval: each live method gets one route row
-- (name + summary + standards + category, as embedding text) and the
-- follow-up / pick paths query the top-k by cosine similarity instead of
-- pasting the catalog into the prompt.
--
-- method_routes is keyed by the catalog slug (method_catalog.id is text,
-- the url slug). The orchestrator's index step (services/orchestrator/src/
-- router.py) upserts these rows, keeping the stored embedding when the
-- route text is unchanged (same resume pattern as knowledge_chunks) and
-- deleting rows for methods that left the live set. No vector index: 84
-- rows scan trivially, and an ivfflat index would need training rows the
-- table will never have.
--
-- RLS mirrors method_catalog (read for authenticated); the orchestrator
-- reaches the table over the direct pooler connection.

create table if not exists public.method_routes (
  method_key text primary key references public.method_catalog(id) on delete cascade,
  route_text text not null,
  route_hash text not null,
  embedding vector(768),
  updated_at timestamptz not null default now()
);

alter table public.method_routes enable row level security;

create policy "method_routes: read" on public.method_routes
  for select to authenticated using (true);

create or replace function match_method_routes(
  query_embedding vector(768),
  match_count int default 5
)
returns table (
  method_key text,
  similarity float
)
language sql stable as $$
  select
    mr.method_key,
    1 - (mr.embedding <=> query_embedding) as similarity
  from method_routes mr
  where mr.embedding is not null
  order by mr.embedding <=> query_embedding
  limit match_count;
$$;
