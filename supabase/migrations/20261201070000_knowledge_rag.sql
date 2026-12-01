-- ── OmniCiv: RAG search over the reference library ─────────────────────
-- knowledge_chunks was created in 0001 with embedding vector(1536) —
-- sized for an OpenAI embedding model that was never wired, and no
-- embeddings were ever stored (the column is all NULL — the Knowledge
-- library's own docstring says so). The free embedding lane is Gemini
-- text-embedding-004 (768 dims, same key the orchestrator already uses
-- for narration and vision), so the column moves to vector(768).
-- USING NULL is deliberate: there is no stored embedding to convert.
--
-- Also: a stable chunk_key for idempotent ingest upserts, and the
-- match_knowledge_chunks RPC the orchestrator's retrieval calls.

drop index if exists idx_chunks_embedding;

alter table knowledge_chunks
  alter column embedding type vector(768) using null::vector(768);

create index idx_chunks_embedding on knowledge_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

alter table knowledge_chunks add column if not exists chunk_key text;

create unique index if not exists idx_chunks_key on knowledge_chunks (chunk_key);

create or replace function match_knowledge_chunks(
  query_embedding vector(768),
  match_count int default 5,
  filter_standard_id uuid default null,
  filter_domain text default null
)
returns table (
  id uuid,
  content text,
  metadata jsonb,
  standard_id uuid,
  domain text,
  source_type text,
  similarity float
)
language sql stable as $$
  select
    kc.id, kc.content, kc.metadata, kc.standard_id, kc.domain, kc.source_type,
    1 - (kc.embedding <=> query_embedding) as similarity
  from knowledge_chunks kc
  where kc.embedding is not null
    and (filter_standard_id is null or kc.standard_id = filter_standard_id)
    and (filter_domain is null or kc.domain = filter_domain)
  order by kc.embedding <=> query_embedding
  limit match_count;
$$;
