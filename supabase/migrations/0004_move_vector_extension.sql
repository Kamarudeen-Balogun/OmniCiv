-- ── OmniCiv: relocate pgvector out of `public` ───────────────────
-- Resolves security-advisor lint 0014 ("extension in public schema").
-- Keeping pgvector in `public` puts its functions/operators on the API
-- surface and pollutes the default search path; `extensions` is the
-- schema Supabase reserves for exactly this.
--
-- Safe in place: the vector type and the ivfflat `vector_cosine_ops`
-- opclass are referenced by OID, so `knowledge_chunks.embedding
-- vector(1536)` and `idx_chunks_embedding` follow the extension
-- automatically. The database search_path already includes
-- `extensions`, so unqualified `vector(...)` / `<=>` keep resolving.
--
-- (Applied remotely as migration 20260823033347; committed here for
--  local↔remote parity so a fresh `supabase db reset` reproduces prod.)

alter extension vector set schema extensions;
