-- ── OmniCiv: cloud sync for chat threads ─────────────────────────────
-- The chat's threads live in each browser's localStorage only, so the
-- owner's history is split: old chats sit in Chrome, others in the
-- in-app browser, and a cleared browser wipes them. Cloud sync (owner-
-- approved 2026-12-04) keeps one copy per thread under his account in
-- Supabase, merged with whatever the browser already holds — union of
-- both sides, never a drop on first sync — while localStorage stays the
-- offline working copy.
--
-- One row per thread, keyed by the thread id the web already uses
-- (uid()). turns is TEXT ONLY: the web strips every photo byte before
-- the upsert (chat-sync.ts), so no image ever leaves the device. picker
-- and memory ride along so a resumed thread keeps its place and its
-- rolling summary. updated_at is the merge clock — the web writes the
-- thread's own updatedAt (ms) and the newest copy wins per thread.
--
-- Deletes are soft (deleted_at): a delete on one device must also drop
-- the thread from another device that still holds it locally. A hard
-- delete would let the other device's next merge resurrect it; a
-- soft-deleted row tells the merge to drop the local copy instead.
-- Old soft-deleted rows can be hard-deleted by a later cleanup; nothing
-- in the web depends on them surviving.
--
-- RLS: the owner only, always. The browser client uses the anon /
-- publishable key, so the table is unreachable except through these
-- policies (user_id = auth.uid()).
--
-- After applying: NOTIFY pgrst so PostgREST picks up the new table
-- (see ~/workspace/notify-pgrst.sql).

create table if not exists public.chat_threads (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New chat',
  turns jsonb not null default '[]'::jsonb,
  picker jsonb,
  memory jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.chat_threads enable row level security;

create policy "chat_threads: owner full access" on public.chat_threads
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create index if not exists chat_threads_user_updated_idx
  on public.chat_threads (user_id, updated_at desc);
