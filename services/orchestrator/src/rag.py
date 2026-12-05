"""Retrieval-augmented answers about the standards ("Ask the standards").

The corpus is OmniCiv's own reference library — the standards, formulas,
lessons and methods already in Supabase — chunked into knowledge_chunks
and embedded with Gemini gemini-embedding-001, truncated to 768 dims via
outputDimensionality (the free lane the orchestrator already keys; the
previous model, text-embedding-004, was retired by Google — the model list
no longer offers it and the API answers 404 — so ingest embedded 0 rows
until this switch). Retrieval is a LangChain chain
(langchain-core RunnableSequence): retrieve -> draft -> verify. The vector
store is Supabase pgvector, reached over the pooler connection
(SUPABASE_DB_URL); the match_knowledge_chunks RPC does the cosine search.

Honest scope, stated in every decline: the library holds bibliographic
records, formulas, lesson text and method summaries — NOT the full text
of the standards themselves. An answer may only use the retrieved
passages. A question the passages do not cover is declined, never
answered from general knowledge; a clause number, value or standard the
passages do not name is never invented (the number guard checks numbers,
and a citation naming a source outside the retrieved set fails the
answer and falls back to the template). A question naming a standard code
is answered only from that standard's passages — retrieval filters to
them, and when none is relevant the run declines and says whether the
standard itself is missing from the catalogue. A draft that itself opens
by refusing is honoured as a decline with no sources attached, instead
of being presented as "answered" with unrelated passages listed.

When embeddings are unavailable (no Gemini key) retrieval falls back to
a keyword search over the same chunks, so the feature still answers
from the library instead of dying. When the database is unreachable, or
no chunks have been ingested yet, the endpoint says so plainly.
"""

from __future__ import annotations

import json
import os
import re
import time

import litellm
import psycopg
from langchain_core.runnables import RunnableLambda
from psycopg.rows import dict_row

from . import guard, llm  # noqa: F401  (llm import normalises no_proxy for LiteLLM)
from .prompts import load_system_prompt

EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIMS = 768
EMBED_BATCH = 50
# Pause between embed batches: the free embedding lane rate-limits
# bursts (live failure 2026-12-01: 2 batches in, the 3rd hit a 429
# quota error). Ten batches spaced 5 s apart spread the run over
# ~1 minute of request time instead of firing them back-to-back.
EMBED_PACING_S = 5.0
# Retry waits for a rate-limited batch, in seconds (10 + 20 + 40 = 70 s
# worst case per batch). Only used by ingest, which passes
# retries=len(EMBED_RETRY_BACKOFF_S); the question path calls
# embed_texts() with retries=0 so a quota error falls back to keyword
# search at once instead of hanging the answer for 70 s.
EMBED_RETRY_BACKOFF_S = (10.0, 20.0, 40.0)
TOP_K = 5
# Candidate pool the reranker picks the top-k from: the vector search
# returns 20, the cross-encoder re-orders them by the question, and only
# the best 5 reach the draft. A passage the vector search ranked 6th–20th
# can still win when it answers the question better.
RETRIEVE_K = 20

# Indirection so tests can record sleeps instead of waiting them out.
_sleep = time.sleep

SYSTEM_PROMPT = load_system_prompt()

_STOPWORDS = frozenset(
    "what does say about the for and with how much many when where which "
    "this that from into over under per are was were has have had not but "
    "the a an of to in is it its as by on at do does did can could should "
    "would there here then than so such more most other some any all each "
    "about between through during before after above below use used using "
    "value values number clause part section standard standards".split()
)

# A standard code as a person writes it: BS 8110-1, BS EN 1992-1-1,
# ACI 318, ASTM C39, AASHTO LRFD, Eurocode 2, IS 456, NIS 87.
# Case-SENSITIVE on purpose: the codes are always written uppercase,
# and a case-insensitive "IS" would match the English word "is" in
# prose ("cover is 30 mm" → false "IS 30").
_CODE_RE = re.compile(
    r"\b(?:BS(?:\s+EN)?|ACI|ASTM|AASHTO|IS|NIS|SON)\s*\d[\w.\-:]*"
    r"|\bEurocode\s*\d\b",
)

_EUROCODE_RE = re.compile(r"^EUROCODE\s*(\d)$")

# Phrases a draft opens with when it refuses — the model itself judging
# the passages do not cover the question (live example 2026-12-01: the
# Martian-building-code draft opened "The supplied passages contain no
# information about a Martian building code…"). Anchored to the opening
# by _draft_declines, so a partial answer that merely notes a gap later
# is not mistaken for a refusal.
_REFUSAL_PHRASES = (
    "no information about",
    "no relevant information",
    "do not cover",
    "does not cover",
    "don't cover",
    "doesn't cover",
    "not covered",
    "cannot answer",
    "cannot provide an answer",
    "can't answer",
    "unable to answer",
    "none of the passages",
)


def _asked_codes(question: str) -> list[str]:
    """Standard codes the question names, normalised for matching.

    "Eurocode 2" is rewritten to "BS EN 1992": the library catalogues
    Eurocodes under their BS EN numbers, and a question naming "Eurocode 2"
    means BS EN 1992-1-1. The code pattern is case-SENSITIVE (see _CODE_RE).
    """
    codes: list[str] = []
    for m in _CODE_RE.finditer(question or ""):
        code = _norm_code(m.group(0))
        eu = _EUROCODE_RE.match(code)
        if eu:
            code = f"BS EN 199{eu.group(1)}"
        if code not in codes:
            codes.append(code)
    return codes


def _codes_match(asked: str, held: str) -> bool:
    """Prefix-tolerant code match — the same rule the invented-citation
    check uses: "BS 8110" matches the held "BS 8110-1", and vice versa."""
    if not asked or not held:
        return False
    a = _norm_code(asked)
    h = _norm_code(held)
    return a == h or a.startswith(h) or h.startswith(a)


def _chunk_matches_codes(chunk: dict, asked: list[str]) -> bool:
    """True when a chunk may answer a question naming `asked` codes.

    A chunk catalogued under a code matches when the code matches
    (prefix-tolerant). A chunk with NO code catalogued — every lesson
    chunk: no lesson carries a standard_id, so all 157 have
    standard_code "" — cannot misattribute a standard, so it passes
    when its own text names one of the asked codes (the one-way-slabs
    lesson teaches BS 8110's Table 3.25 and says so in its text). A
    chunk naming no asked code — an EC2 lesson for a BS 8110 question
    — still drops, so standard separation holds (live failure
    2026-12-01: wrong-standard passages presented as sources).
    """
    code = ((chunk.get("metadata") or {}).get("standard_code") or "")
    if code:
        return any(_codes_match(a, code) for a in asked)
    content_codes = _asked_codes(chunk.get("content") or "")
    return any(_codes_match(a, c) for a in asked for c in content_codes)


def _filter_relevant(question: str, chunks: list[dict]) -> list[dict]:
    """Keep only the retrieved passages that can answer the question.

    A question naming a standard code (BS 8110, ACI 318, Eurocode 2, …)
    is answered only from passages of that standard — standard
    separation (GUARDRAILS §6): Eurocode passages must never stand in
    for a BS 8110 question. A question naming no code keeps every
    retrieved passage; the draft itself judges coverage there
    (see _draft_declines).
    """
    asked = _asked_codes(question)
    if not asked:
        return list(chunks)
    return [c for c in chunks if _chunk_matches_codes(c, asked)]


def _draft_declines(draft: str) -> bool:
    """True when the draft itself opens by refusing: its first paragraph
    says the passages do not cover the question. Anchored to the opening
    so a partial answer that merely notes a gap later is not mistaken
    for a refusal — a real answer leads with the answer, a refusal
    leads with the refusal."""
    head = (draft or "").strip().split("\n\n", 1)[0].lower()
    return any(p in head for p in _REFUSAL_PHRASES)


class EmbeddingFailed(Exception):
    """Gemini embeddings could not be produced (no key, or the call failed)."""


class RetrievalUnavailable(Exception):
    """Standards search is not configured (no SUPABASE_DB_URL)."""


class RetrievalFailed(Exception):
    """The reference library could not be reached or the query was empty."""


# A provider error can echo the request back — URL query, header dump —
# key included. The ingest response carries the embedding error to the
# admin UI so a failure is diagnosable, so anything credential-shaped is
# redacted before it leaves the service. "API key not valid" stays: it
# names no value, and it is exactly the diagnosis an admin needs.
_CREDENTIAL_RE = re.compile(
    r"(?i)(api[_-]?key|x-goog-api-key|authorization|key)\s*[:=]\s*"
    r"(?:bearer\s+)?[\"']?[A-Za-z0-9_\-.]{8,}[\"']?"
)
_TOKEN_RE = re.compile(r"\b(?:sk-[A-Za-z0-9_\-]{8,}|hsurr:[A-Za-z0-9_\-]+)\b")


def sanitise_embedding_error(text: str, limit: int = 300) -> str:
    """Redact credential-shaped fragments from a provider error, then trim."""
    cleaned = _CREDENTIAL_RE.sub(r"\1=<redacted>", text)
    cleaned = _TOKEN_RE.sub("<redacted>", cleaned)
    cleaned = " ".join(cleaned.split())
    return cleaned[:limit].rstrip()


# ── embeddings ──────────────────────────────────────────────────────────

def _is_rate_limit(exc: Exception) -> bool:
    """True when an embedding failure is a quota / rate limit (429).

    LiteLLM surfaces these as RateLimitError (status_code 429) or as a
    wrapped provider error whose message carries the 429 / quota text
    ("You exceeded your current quota"). Only these are worth retrying:
    a 404 (retired model) or a bad key will fail the same way every
    time, so retrying them would only burn 70 s of backoff.
    """
    if getattr(exc, "status_code", None) == 429:
        return True
    text = f"{type(exc).__name__} {exc}".lower()
    return (
        "429" in text
        or "rate limit" in text
        or "rate_limit" in text
        or "ratelimit" in text
        or "quota" in text
        or "resource exhausted" in text
        or "resourceexhausted" in text
    )


def embed_texts(texts: list[str], retries: int = 0) -> list[list[float]]:
    """Embed texts with Gemini gemini-embedding-001 via LiteLLM.

    The model returns 3072 dims by default, so the call asks for 768 —
    the knowledge_chunks column is vector(768) and there is no migration
    for a wider column. LiteLLM maps `dimensions` to the Gemini
    `outputDimensionality` parameter. No temperature — embeddings are
    deterministic by definition. Raises EmbeddingFailed when no key is
    set, the reply is unreadable, or the dimensions are not the
    documented 768.

    `retries` is the number of extra attempts on a rate-limit error
    only, with EMBED_RETRY_BACKOFF_S waits between them; any other
    failure raises at once. Ingest passes retries=3; the question path
    passes 0, so a quota error falls back to keyword search immediately.
    """
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise EmbeddingFailed("No embedding provider is configured.")
    clean = [t.strip() for t in texts]
    if any(not t for t in clean):
        raise EmbeddingFailed("Cannot embed an empty passage.")
    resp = None
    for attempt in range(retries + 1):
        try:
            resp = litellm.embedding(
                model=f"gemini/{EMBEDDING_MODEL}",
                input=clean,
                api_key=key,
                dimensions=EMBEDDING_DIMS,
                timeout=60,
            )
            break
        except Exception as exc:  # noqa: BLE001 — LiteLLM wraps provider errors
            if attempt < retries and _is_rate_limit(exc):
                _sleep(EMBED_RETRY_BACKOFF_S[
                    min(attempt, len(EMBED_RETRY_BACKOFF_S) - 1)
                ])
                continue
            raise EmbeddingFailed(f"Embedding failed: {exc}") from exc
    try:
        vectors = [list(item["embedding"]) for item in resp.data]
    except (KeyError, IndexError, TypeError, AttributeError) as exc:
        raise EmbeddingFailed("Embedding reply was unreadable.") from exc
    if len(vectors) != len(clean) or any(
        len(v) != EMBEDDING_DIMS for v in vectors
    ):
        raise EmbeddingFailed(
            f"Embedding reply had the wrong shape "
            f"(expected {EMBEDDING_DIMS} dims)."
        )
    return vectors


# ── database ────────────────────────────────────────────────────────────

def _connect():
    """Pooler connection, or RetrievalUnavailable when not configured."""
    url = os.environ.get("SUPABASE_DB_URL", "").strip()
    if not url:
        raise RetrievalUnavailable(
            "Standards search is not set up yet — the database "
            "connection is missing."
        )
    try:
        # prepare_threshold=None: psycopg3 auto-prepares any query run 5+
        # times on a connection as _pg3_0, _pg3_1, ... — but SUPABASE_DB_URL
        # is Supabase's transaction-mode PgBouncer (port 6543), which shares
        # server sessions across clients, so a second client landing on the
        # same server session re-PREPAREs _pg3_0 and Postgres refuses
        # ("prepared statement _pg3_0 already exists"). Disabling server-side
        # prepared statements entirely is the standard fix for
        # transaction-mode poolers; the ingest runs the same INSERT once per
        # chunk, so it hit this on every rebuild.
        return psycopg.connect(url, connect_timeout=10, prepare_threshold=None)
    except Exception as exc:  # noqa: BLE001 — operational errors are plain
        raise RetrievalFailed(
            f"The reference library could not be reached: {exc}"
        ) from exc


def _vec_literal(vec: list[float]) -> str:
    return "[" + ",".join(str(float(x)) for x in vec) + "]"


def _chunk_from_row(row: dict, retrieval: str) -> dict:
    meta = row.get("metadata") or {}
    return {
        "id": str(row.get("id")),
        "content": row.get("content") or "",
        "metadata": meta,
        "standard_id": str(row["standard_id"]) if row.get("standard_id") else None,
        "domain": row.get("domain"),
        "source_type": row.get("source_type"),
        "similarity": row.get("similarity"),
        "retrieval": retrieval,
    }


def _resolve_standard_id(conn, code: str) -> str | None:
    with conn.cursor() as cur:
        cur.execute("select id from standards where code = %s", (code,))
        row = cur.fetchone()
        if row:
            return str(row[0])
        cur.execute(
            "select id from standards where lower(code) = lower(%s)", (code,)
        )
        row = cur.fetchone()
        return str(row[0]) if row else None


def _held_standard_codes(conn) -> list[str]:
    with conn.cursor() as cur:
        cur.execute("select code from standards")
        return [str(r[0]) for r in cur.fetchall()]


def _resolve_named_codes(conn, asked: list[str]) -> list[dict]:
    """For each code the question names, the catalogue code that matches
    it (prefix-tolerant), or None when the library holds no such standard
    — so a decline can say plainly whether the standard itself is
    missing, or only a passage on the question is."""
    held = _held_standard_codes(conn)
    return [
        {"asked": code,
         "held": next((h for h in held if _codes_match(code, h)), None)}
        for code in asked
    ]


def _vector_search(conn, embedding: list[float], k: int,
                   standard_id: str | None, domain: str | None) -> list[dict]:
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "select * from match_knowledge_chunks(%s::vector, %s, %s, %s)",
            (_vec_literal(embedding), k, standard_id, domain),
        )
        return [_chunk_from_row(r, "vector") for r in cur.fetchall()]


def _keywords(question: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", question.lower())
    seen: list[str] = []
    for w in words:
        if len(w) >= 3 and w not in _STOPWORDS and w not in seen:
            seen.append(w)
        if len(seen) == 8:
            break
    return seen


def _keyword_search(conn, question: str, k: int,
                    standard_id: str | None, domain: str | None) -> list[dict]:
    """ILIKE fallback: works on rows whose embedding is still NULL, so the
    feature answers from the library even before embeddings exist."""
    terms = _keywords(question)
    if not terms:
        return []
    patterns = [f"%{t}%" for t in terms]
    scored = " + ".join(
        "(case when content ilike %s then 1 else 0 end)" for _ in terms
    )
    matched = " or ".join("content ilike %s" for _ in terms)
    sql = (
        "select id, content, metadata, standard_id, domain, source_type, "
        f"({scored}) as similarity "
        "from knowledge_chunks "
        f"where ({matched}) "
        "and (%s::uuid is null or standard_id = %s) "
        "and (%s::text is null or domain = %s) "
        "order by similarity desc limit %s"
    )
    params: list = patterns + patterns + [
        standard_id, standard_id, domain, domain, k,
    ]
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(sql, params)
        return [_chunk_from_row(r, "keyword") for r in cur.fetchall()]


def _chunk_count(conn) -> int:
    with conn.cursor() as cur:
        cur.execute("select count(*) from knowledge_chunks")
        row = cur.fetchone()
        return int(row[0]) if row else 0


def _lexical_score(question: str, content: str) -> int:
    """Deterministic relevance: how many of the question's keywords the
    passage contains. The rerank fallback when the cross-encoder cannot
    load — no model, no download, no extra dependency."""
    terms = _keywords(question)
    hay = (content or "").lower()
    return sum(1 for t in terms if t in hay)


def _best_window(question: str, content: str, width: int = 2000) -> str:
    """The passage window the reranker sees: the width-char span holding
    the most of the question's keywords, not just the head.

    A lesson chunk is one 3000-char block, and the sentence that answers
    a question can sit at its tail — the one-way-slabs lesson states the
    Table 3.25 minimum at char 2788, so a head-only slice hid the rule
    from the cross-encoder entirely (live failure 2026-12-04: the lesson
    reached the pool but the rerank cut it). Short content and a question
    with no keywords keep the head slice, as before. Scored by distinct
    terms first, then total hits, so a window that merely repeats one
    word cannot beat a window that covers the whole question.
    """
    text = content or ""
    if len(text) <= width:
        return text
    terms = _keywords(question)
    if not terms:
        return text[:width]
    hay = text.lower()
    step = max(50, len(text) // 100)
    best_start, best_key = 0, None
    for start in range(0, len(text), step):
        window = hay[start:start + width]
        key = (
            sum(1 for t in terms if t in window),
            sum(window.count(t) for t in terms),
        )
        if best_key is None or key > best_key:
            best_key, best_start = key, start
    return text[best_start:best_start + width]


def _window_hits(question: str, content: str) -> tuple[int, int]:
    """(distinct question terms, total hits) in the passage's best
    window — the relevance signal both rerank paths share."""
    window = _best_window(question, content or "").lower()
    terms = _keywords(question)
    return (
        sum(1 for t in terms if t in window),
        sum(window.count(t) for t in terms),
    )


def _rerank_lexical(question: str, chunks: list[dict], k: int) -> list[dict]:
    """Deterministic relevance: how many of the question's keywords the
    passage's best window contains. The rerank fallback when the
    cross-encoder cannot load — no model, no download, no extra
    dependency. Scored on the window, not the whole chunk, so a long
    lesson whose answer sits at its tail is not buried under short
    passages that merely repeat one keyword (live failure 2026-12-04:
    ten chunks tied at 3 distinct terms and the lesson ranked 10th)."""
    scored = sorted(
        chunks,
        key=lambda c: (
            *_window_hits(question, c.get("content", "")),
            c.get("similarity") or 0,
        ),
        reverse=True,
    )
    return scored[:k]


_RANKER = None  # lazy FlashRank singleton — loaded on first rerank only


def _flashranker():
    """The cross-encoder reranker, loaded lazily on first use. FlashRank
    0.2.10 defaults to ms-marco-TinyBERT-L-2-v2: a 3.26 MB model that
    loads in ~0.2 s and reranks 20 passages in ~20 ms on CPU at ~96 MB
    RSS (measured 2026-12-04) — light enough for the Render free tier,
    where the model re-downloads per deploy (ephemeral disk) and the
    first rerank pays the ~6 s download. Any failure (no network, no
    cache) raises, and the caller falls back to the lexical rerank."""
    global _RANKER
    if _RANKER is None:
        from flashrank import Ranker

        _RANKER = Ranker(cache_dir=os.environ.get("FLASHRANK_CACHE_DIR", "/tmp"))
    return _RANKER


def _rrf_fuse(*orders: list[dict], k_rrf: int = 60) -> list[dict]:
    """Reciprocal-rank fusion of several full orders of the same chunks:
    each chunk scores the sum of 1/(k_rrf + rank) across the orders
    (ranks 1-based), highest first. The standard parameter-light way to
    combine rankers without calibrating their scores against each other —
    here the cross-encoder's scores and the lexical hit counts live on
    unrelated scales, so a score-weighted blend would be arbitrary. The
    sort is stable, so a chunk ranked the same in every order keeps its
    input order."""
    scores: dict[int, float] = {}
    for order in orders:
        for rank, chunk in enumerate(order, 1):
            scores[id(chunk)] = scores.get(id(chunk), 0.0) + 1.0 / (k_rrf + rank)
    by_id = {id(c): c for order in orders for c in order}
    return sorted(by_id.values(), key=lambda c: scores.get(id(c), 0.0), reverse=True)


def _rerank(question: str, chunks: list[dict], k: int) -> tuple[list[dict], str, str | None]:
    """Rerank the candidate pool down to k. Returns (chunks, method,
    fallback_reason). The final order is the reciprocal-rank fusion of
    the FlashRank cross-encoder order and the lexical window order:
    FlashRank is strong on topical relevance but saturates — short
    method summaries all score ~0.999 while a long lesson passage
    scores anywhere from 0.001 to 0.989 for the same question, so the
    passage that actually states the rule can fall out of the cut
    entirely (live failure 2026-12-04: "minimum steel" — the lesson
    stating Table 3.25 / 0.13% ranked 13th of 14). The lexical order
    rewards the passage whose best window most densely contains the
    question's terms. When the model cannot load, the lexical rerank
    alone is used. Never raises — a failed rerank must not fail the
    answer; the vector order is the last resort."""
    if len(chunks) <= k:
        return chunks, "none", None
    try:
        ranker = _flashranker()
        from flashrank import RerankRequest

        by_id = {str(c.get("id")): c for c in chunks}
        passages = [
            {"id": str(c.get("id")), "text": _best_window(question, c.get("content") or "")}
            for c in chunks
        ]
        ranked = ranker.rerank(RerankRequest(query=question, passages=passages))
        flash_order = [by_id[str(r["id"])] for r in ranked if str(r["id"]) in by_id]
        # The reranker returns every passage it was given; keep the
        # originals for any it drops (it should not, but never lose a
        # passage to a library quirk).
        if len(flash_order) < len(chunks):
            seen = {id(c) for c in flash_order}
            flash_order += [c for c in chunks if id(c) not in seen]
        lexical_order = _rerank_lexical(question, chunks, len(chunks))
        return _rrf_fuse(flash_order, lexical_order)[:k], "hybrid", None
    except Exception as exc:  # noqa: BLE001 — rerank must never fail retrieval
        return (
            _rerank_lexical(question, chunks, k),
            "lexical",
            sanitise_embedding_error(str(exc), 120),
        )


def retrieve(question: str, standard_code: str | None = None,
             domain: str | None = None, k: int = TOP_K) -> tuple[list[dict], dict]:
    """Retrieve the passages a standards question may be answered from.

    Returns (chunks, meta). meta carries the retrieval kind ("vector" /
    "keyword" / "none"), and — when a standard code was named but the
    library has no such standard — "standard_not_found" plus the code, so
    the answer can say so plainly instead of guessing. When the question
    names a standard code, only passages from that standard are returned
    (the relevance gate): if none is relevant, meta carries "no_relevant"
    plus "named_codes" (each asked code with the held catalogue code, or
    None), and chunks is empty, so the run declines instead of listing
    unrelated passages as sources.
    """
    q = (question or "").strip()
    if not q:
        raise RetrievalFailed("Ask a question about the standards first.")
    conn = _connect()
    try:
        standard_id = (
            _resolve_standard_id(conn, standard_code)
            if standard_code else None
        )
        if standard_code and standard_id is None:
            return [], {"retrieval": "none", "standard_not_found": standard_code}
        pool_k = max(k, RETRIEVE_K)
        keyword_only = False
        try:
            vec = embed_texts([q])[0]
            chunks = _vector_search(conn, vec, pool_k, standard_id, domain)
            retrieval = "vector"
        except EmbeddingFailed:
            chunks = _keyword_search(conn, q, pool_k, standard_id, domain)
            retrieval = "keyword"
            keyword_only = True
        meta: dict = {"retrieval": retrieval}
        # Hybrid recall (live failure 2026-12-04): the vector index is
        # IVFFlat with lists=100 over 627 rows, so an index-assisted
        # top-k scans a single Voronoi cell and can miss the true
        # neighbours entirely — "What does BS 8110 say about minimum
        # steel?" returned Eurocode/geotech chunks (sims 0.52–0.60)
        # while the exact scan ranks the one-way-slabs lesson 7th
        # (0.685). Merge the exact keyword search into the pool
        # (dedup by id) so a passage the index fumbled still reaches
        # the gate and the reranker — which, not the keyword match,
        # decides what answers. The gate still enforces standard
        # separation on the merged pool, and a failed keyword search
        # never fails the answer.
        merged = 0
        if not keyword_only:
            try:
                seen = {c.get("id") for c in chunks}
                for extra in _keyword_search(conn, q, pool_k, standard_id, domain):
                    if extra.get("id") not in seen:
                        seen.add(extra.get("id"))
                        chunks.append(extra)
                        merged += 1
            except Exception:  # noqa: BLE001 — keyword merge is recall insurance
                pass
        meta["keyword_merged"] = merged
        # Relevance gate (live failure 2026-12-01): "What does BS 8110 say
        # about concrete cover?" retrieved five passages — BS EN 1994-1-1,
        # BS 8500-1, an EC2 lesson, BS EN 1996-1-1, Mosley — none from
        # BS 8110 and none about cover, yet the answer presented them as
        # "From the standards library" sources. A question naming a
        # standard is answered only from that standard's passages; when
        # none is relevant the run declines instead of listing strangers
        # as sources. The held check runs even when nothing was retrieved
        # at all, so the decline can name the missing standard. The gate
        # runs on the candidate POOL now, so a relevant passage the vector
        # search ranked 6th–20th is no longer lost before the rerank.
        asked = _asked_codes(q)
        if asked:
            relevant = _filter_relevant(q, chunks)
            if not relevant:
                meta["no_relevant"] = True
                meta["named_codes"] = _resolve_named_codes(conn, asked)
            chunks = relevant
        # Method summaries are fallback passages (live failure
        # 2026-12-04): a method summary states no rule, value or
        # clause — it only points at a calculation — yet the
        # cross-encoder scores short summaries ~0.999 while the long
        # lessons that state the rule score ~0.001, so 11 of 18 gate
        # survivors were methods and the top 5 held no passage stating
        # Table 3.25 / 0.13%. A standards answer is built from
        # reference passages (standards, formulas, lessons); method
        # summaries answer only when nothing else covers the question.
        reference = [c for c in chunks if c.get("source_type") != "method"]
        if reference:
            meta["methods_dropped"] = len(chunks) - len(reference)
            chunks = reference
        # Rerank the pool down to k: the cross-encoder reads the question
        # against each passage, so the passages that answer the question
        # win over passages that merely share its words.
        chunks, rerank_method, rerank_fallback = _rerank(q, chunks, k)
        meta["rerank"] = rerank_method
        if rerank_fallback:
            meta["rerank_fallback"] = rerank_fallback
        if not chunks and _chunk_count(conn) == 0:
            meta["index_empty"] = True
        return chunks, meta
    except (RetrievalUnavailable, RetrievalFailed):
        raise
    except Exception as exc:  # noqa: BLE001 — DB errors are plain
        raise RetrievalFailed(
            f"The reference library could not be searched: {exc}"
        ) from exc
    finally:
        conn.close()


# ── answer drafting ─────────────────────────────────────────────────────

def build_rag_message(question: str, chunks: list[dict]) -> str:
    lines = [
        f"Question: {question}",
        "",
        "RETRIEVED PASSAGES — the ONLY sources you may use. Answer only "
        "from these passages. Cite the source code in square brackets, "
        "e.g. [BS 8110-1], for every claim that comes from a passage. If "
        "the passages do not cover the question, say so plainly — do not "
        "answer from general knowledge. Never invent a clause number, a "
        "value, or a standard. Never quote a number that is not in the "
        "passages.",
        "",
    ]
    for i, c in enumerate(chunks, 1):
        meta = c.get("metadata") or {}
        code = meta.get("standard_code") or ""
        title = meta.get("title") or ""
        head = f"{code} — {title}" if code and title else (code or title or "Reference")
        lines.append(f"[{i}] {head}")
        lines.append(c.get("content") or "")
        lines.append("")
    lines.append(
        "Answer in plain, precise language — no more than 3-6 sentences, "
        "and only what the question asks: no background the question did "
        "not ask for, no restating of the whole clause. The full clause is "
        "linked alongside this answer, so this reply is the answer, not "
        "the clause. When the question asks what a standard says about a "
        "topic in general, open with the general rule itself — the clause "
        "or table's own statement and its numbers, in plain words — "
        "before any worked example. A worked example's computed numbers "
        "belong to that example, never to the rule: never write that a "
        "table 'gives' a number that only an example computed from it. "
        "State the rule first, then the example as an illustration, if "
        "the question needs one. End with the source codes you used, as "
        "a short list."
    )
    return "\n".join(lines)


def _norm_code(code: str) -> str:
    return re.sub(r"\s+", " ", code.strip()).upper()


def _slugify_code(code: str) -> str:
    """Canonical slug for a standard code — mirrors the web's
    knowledge-slug.ts and the SQL slug backfill exactly (lowercase,
    runs of non-alphanumerics to one dash, no leading/trailing dash),
    so a standard row with a NULL slug still resolves to the same
    /knowledge/<slug> URL the web serves."""
    return re.sub(r"[^a-z0-9]+", "-", code.lower()).strip("-")


def _slug_for_code(code: str, slug_by_code: dict[str, str]) -> str | None:
    """Knowledge slug for a cited code — exact match first, then the
    prefix-tolerant rule the rest of the module uses ("BS 8110" names
    "BS 8110-1"). None when the library holds no such standard."""
    if not code:
        return None
    if code in slug_by_code:
        return slug_by_code[code]
    for held, slug in slug_by_code.items():
        if _codes_match(code, held):
            return slug
    return None


def _cited_codes(text: str) -> list[str]:
    return [_norm_code(m.group(0)) for m in _CODE_RE.finditer(text or "")]


def _citations_for(chunks: list[dict]) -> list[dict]:
    seen: set[str] = set()
    out: list[dict] = []
    for c in chunks:
        meta = c.get("metadata") or {}
        code = meta.get("standard_code") or ""
        title = meta.get("title") or ""
        # A standards answer's Sources point at the reference, never
        # at a run-analysis page: a chunk that names its standard (slug
        # in metadata, set at ingest) cites the standard's Knowledge
        # page. Chunks ingested before the slug landed keep their
        # stored href; the web tier rewrites those too
        # (citation-links.ts), so no stale row can surface a run link.
        slug = meta.get("standard_slug") or ""
        href = f"/knowledge/{slug}" if slug else meta.get("href")
        key = f"{code}|{title}|{href or ''}"
        if key in seen:
            continue
        seen.add(key)
        out.append({"code": code, "title": title, "href": href})
    return out


def _retrieve_step(payload: dict) -> dict:
    chunks, meta = retrieve(
        payload["question"],
        payload.get("standard_code"),
        payload.get("domain"),
    )
    return {**payload, "chunks": chunks, "meta": meta}


def _draft_step(payload: dict) -> dict:
    if not payload["chunks"]:
        return {**payload, "provider": "none", "model": None, "draft": None}
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": build_rag_message(payload["question"], payload["chunks"])},
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed:
        return {**payload, "provider": "template", "model": None, "draft": None}
    return {**payload, "provider": provider, "model": model, "draft": text}


def _verify_step(payload: dict) -> dict:
    """Guard the draft, then shape the final answer dict.

    Declines: a named standard the library does not hold; an empty index;
    no passage from the named standard covering the question; no passage
    covering the question at all. A draft that quotes a number no
    passage states, or cites a source outside the retrieved set, is
    replaced by the template answer built only from the passages. A draft
    that itself opens by refusing — the passages do not cover the question
    — is honoured as a decline with no sources attached, instead of being
    presented as "answered" with the unrelated passages listed.
    """
    question = payload["question"]
    chunks = payload["chunks"]
    meta = payload["meta"]
    citations = _citations_for(chunks)
    base = {
        "retrieved": len(chunks),
        "retrieval": meta.get("retrieval", "none"),
        "citations": citations,
    }
    if meta.get("standard_not_found"):
        code = meta["standard_not_found"]
        return {
            **base,
            "kind": "declined",
            "answer": (
                f"The library has no standard matching {code} — check the "
                "code, or browse the Knowledge library for what is "
                "catalogued."
            ),
            "answered_by": {"provider": "none", "model": None},
            "guarded": False,
            "unavailable": None,
        }
    if not chunks:
        if meta.get("index_empty"):
            answer = (
                "The standards search index has not been built yet — ask "
                "the workspace admin to rebuild it from Settings, then ask "
                "again."
            )
        elif meta.get("no_relevant"):
            # The question named a standard, but no passage from it covers
            # the question. Say which: a standard the library does not
            # hold at all is named as missing; a held standard is named
            # as held-but-uncovering, so the user can rephrase or ask
            # about a standard the library does hold.
            named = meta.get("named_codes") or []
            missing = [n["asked"] for n in named if not n.get("held")]
            held = [n["held"] for n in named if n.get("held")]
            if missing:
                answer = (
                    f"The library does not cover {missing[0]} — there is "
                    "no standard matching that code in the catalogue. "
                    "Check the code, or browse the Knowledge library for "
                    "what is catalogued."
                )
            elif held:
                answer = (
                    f"The library holds {held[0]}, but it does not cover "
                    "this question. Try rephrasing, or describe it as a "
                    "problem to solve instead."
                )
            else:
                answer = (
                    "The reference library does not cover that yet — it holds "
                    "the standards catalogue, formulas, lessons and method "
                    "summaries, not the full text of the standards themselves. "
                    "Try rephrasing, or describe it as a problem to solve "
                    "instead."
                )
        else:
            answer = (
                "The reference library does not cover that yet — it holds "
                "the standards catalogue, formulas, lessons and method "
                "summaries, not the full text of the standards themselves. "
                "Try rephrasing, or describe it as a problem to solve "
                "instead."
            )
        return {
            **base,
            "kind": "declined",
            "answer": answer,
            "answered_by": {"provider": "none", "model": None},
            "guarded": False,
            "unavailable": None,
        }
    draft = payload.get("draft")
    provider = payload.get("provider", "none")
    model = payload.get("model")
    guarded = False
    if draft is not None and _draft_declines(draft):
        # The model itself judged the passages do not cover the question:
        # honour that as a decline with no sources, instead of presenting
        # the answer as "answered" with the unrelated passages attached
        # (live failure 2026-12-01: the Martian-building-code question
        # came back "answered" with five unrelated citations, while its
        # own draft said the passages contain no information about it).
        return {
            **base,
            "citations": [],
            "kind": "declined",
            "answer": (
                "The reference library does not cover that yet — it holds "
                "the standards catalogue, formulas, lessons and method "
                "summaries, not the full text of the standards themselves. "
                "Try rephrasing, or describe it as a problem to solve "
                "instead."
            ),
            "answered_by": {"provider": provider, "model": model},
            "guarded": False,
            "unavailable": None,
        }
    if draft is None:
        answer = guard.template_rag_answer(question, chunks)
    else:
        texts = [c.get("content") or "" for c in chunks]
        bad = guard.check_narrative_texts(draft, texts)
        allowed = [_norm_code(c.get("code", "")) for c in citations if c.get("code")]
        invented = [
            code for code in _cited_codes(draft)
            if not any(
                code == a or a.startswith(code) or code.startswith(a)
                for a in allowed
            )
        ]
        if bad or invented:
            answer = guard.template_rag_answer(question, chunks)
            guarded = True
        else:
            answer = draft
    return {
        **base,
        "kind": "answered",
        "answer": answer,
        "answered_by": {"provider": provider, "model": model},
        "guarded": guarded,
        "unavailable": None,
    }


def ask(question: str, standard_code: str | None = None,
        domain: str | None = None) -> dict:
    """Ask the standards: retrieve -> draft -> verify (LangChain chain)."""
    chain = (
        RunnableLambda(_retrieve_step)
        | RunnableLambda(_draft_step)
        | RunnableLambda(_verify_step)
    )
    return chain.invoke({
        "question": question,
        "standard_code": standard_code,
        "domain": domain,
    })


# ── ingest ──────────────────────────────────────────────────────────────

def _flatten_text(value) -> str:
    """Recursively collect every string from lesson-block JSON content."""
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        return " ".join(_flatten_text(v) for v in value.values())
    if isinstance(value, list):
        return " ".join(_flatten_text(v) for v in value)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return str(value)
    return ""


def _present(*parts: str | None) -> str:
    return " ".join(p.strip() for p in parts if p and p.strip())


_UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I
)


def _uuid_or_none(value) -> str | None:
    """knowledge_chunks.source_id is UUID, but formula and method ids are
    TEXT ('specified_check', 'beam_simply_supported', …). Passing a text
    id as source_id makes Postgres abort the whole ingest with
    'invalid input syntax for type uuid' — so only a real UUID survives
    and anything else becomes NULL. The chunk_key already identifies
    formula/method chunks, and nothing the chat reads uses source_id.
    """
    if value is None:
        return None
    text = str(value)
    return text if _UUID_RE.match(text) else None


def _build_chunks(conn) -> list[dict]:
    """One chunk per standard / formula / lesson / method in the library.

    Metadata carries the citation the chat renders (code, title, href).
    Lesson hrefs resolve through the course slug (lesson slugs are
    namespaced "course:lesson", as in knowledge.ts); a lesson without a
    course gets no href rather than a broken one. Every chunk also
    carries standard_slug — the Knowledge page of the standard it
    cites — so a standards answer's Sources point at the reference:
    _citations_for prefers /knowledge/<standard_slug> over the stored
    href, and a method chunk's stored href IS its standard's page (a
    run link must never appear as a citation). A lesson's slug comes
    from its primary lesson_references row; its standard_code stays ""
    and its content is untouched, so the relevance gate and the
    embeddings are unaffected.
    """
    chunks: list[dict] = []
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(
            "select id, code, title, family, domain, publisher, "
            "edition_year, source_url, slug from standards order by code"
        )
        standards = {str(r["id"]): r for r in cur.fetchall()}
        cur.execute(
            "select id, name, latex, notes, standard_id, module_key "
            "from formulas order by name"
        )
        formulas = cur.fetchall()
        cur.execute(
            "select l.id, l.title, l.objective, l.summary, l.slug, "
            "l.standard_id, l.domain, lp.slug as course_slug "
            "from lessons l left join learning_paths lp "
            "on lp.id = l.path_id order by l.title"
        )
        lessons = cur.fetchall()
        cur.execute(
            "select lb.lesson_id, lb.content from lesson_blocks lb "
            "order by lb.lesson_id, lb.order"
        )
        blocks: dict[str, list] = {}
        for r in cur.fetchall():
            blocks.setdefault(str(r["lesson_id"]), []).append(r["content"])
        cur.execute(
            "select id, name, summary, standards, status, href "
            "from method_catalog order by name"
        )
        methods = cur.fetchall()
        cur.execute(
            "select lr.lesson_id, s.code, s.slug "
            "from lesson_references lr join standards s "
            "on s.id = lr.standard_id "
            "order by lr.lesson_id, lr.sort_order"
        )
        # A lesson's primary standard (first by sort_order) — lessons
        # carry no standard_id, so without this their chunks cite no
        # standard at all. Stored as metadata only: the chunk CONTENT
        # is untouched, so no embedding is reset on re-ingest.
        lesson_standard: dict[str, dict] = {}
        for r in cur.fetchall():
            lesson_standard.setdefault(str(r["lesson_id"]), r)

    # Code -> Knowledge slug for citation resolution. A standard row
    # with a NULL slug resolves through the slugified code, mirroring
    # the web's knowledge-slug fallback exactly.
    slug_by_code: dict[str, str] = {}
    for s in standards.values():
        slug_by_code[s["code"]] = s.get("slug") or _slugify_code(s["code"])

    for r in standards.values():
        code = r["code"]
        content = _present(
            f"{code} — {r['title'] or code}.",
            f"Family: {r['family']}." if r.get("family") else None,
            f"Domain: {r['domain']}." if r.get("domain") else None,
            f"Publisher: {r['publisher']}." if r.get("publisher") else None,
            f"Edition: {r['edition_year']}." if r.get("edition_year") else None,
            f"Source: {r['source_url']}" if r.get("source_url") else None,
        )
        chunks.append({
            "chunk_key": f"standard:{r['id']}",
            "source_type": "standard",
            "source_id": _uuid_or_none(r["id"]),
            "standard_id": str(r["id"]),
            "domain": r.get("domain"),
            "content": content,
            "metadata": {
                "standard_code": code,
                "title": r["title"] or code,
                "href": f"/knowledge/{slug_by_code[code]}",
                "standard_slug": slug_by_code[code],
            },
        })
    for r in formulas:
        std = standards.get(str(r["standard_id"])) if r.get("standard_id") else None
        content = _present(
            f"Formula: {r['name']}.",
            f"{r['latex']}" if r.get("latex") else None,
            f"{r['notes']}" if r.get("notes") else None,
            f"Standard: {std['code']}." if std else None,
            f"Method: {r['module_key']}." if r.get("module_key") else None,
        )
        chunks.append({
            "chunk_key": f"formula:{r['id']}",
            "source_type": "formula",
            "source_id": _uuid_or_none(r["id"]),
            "standard_id": str(r["standard_id"]) if r.get("standard_id") else None,
            "domain": std.get("domain") if std else None,
            "content": content,
            "metadata": {
                "standard_code": std["code"] if std else "",
                "title": r["name"],
                "href": f"/knowledge/{slug_by_code[std['code']]}" if std else None,
                "standard_slug": slug_by_code.get(std["code"]) if std else None,
            },
        })
    for r in lessons:
        std = standards.get(str(r["standard_id"])) if r.get("standard_id") else None
        body = _flatten_text(blocks.get(str(r["id"]), []))
        content = _present(
            f"Lesson: {r['title']}.",
            f"{r['objective']}" if r.get("objective") else None,
            f"{r['summary']}" if r.get("summary") else None,
            f"Standard: {std['code']}." if std else None,
            body,
        )[:3000]
        bare = (r["slug"] or "").split(":", 1)[-1]
        # The lesson's primary standard, for citation resolution only.
        # standard_code stays "" on purpose: the relevance gate treats
        # code-less chunks by their text (a comparison lesson names
        # several codes), and this metadata must not change that.
        # Content is untouched, so no embedding is reset on re-ingest.
        ref = lesson_standard.get(str(r["id"]))
        ref_slug = _slug_for_code(ref["code"], slug_by_code) if ref else None
        chunks.append({
            "chunk_key": f"lesson:{r['id']}",
            "source_type": "lesson",
            "source_id": _uuid_or_none(r["id"]),
            "standard_id": str(r["standard_id"]) if r.get("standard_id") else None,
            "domain": r.get("domain"),
            "content": content,
            "metadata": {
                "standard_code": std["code"] if std else "",
                "title": r["title"],
                "href": (
                    f"/learn/{r['course_slug']}/lessons/{bare}"
                    if r.get("course_slug") and bare else None
                ),
                "standard_slug": ref_slug,
            },
        })
    for r in methods:
        stds = [s for s in (r.get("standards") or []) if s]
        content = _present(
            f"Method: {r['name']}.",
            f"{r['summary']}" if r.get("summary") else None,
            f"Standards: {', '.join(stds)}." if stds else None,
            f"Status: {r['status']}." if r.get("status") else None,
        )
        first_slug = _slug_for_code(stds[0], slug_by_code) if stds else None
        chunks.append({
            "chunk_key": f"method:{r['id']}",
            "source_type": "method",
            "source_id": _uuid_or_none(r["id"]),
            "standard_id": None,
            "domain": None,
            "content": content,
            "metadata": {
                "standard_code": stds[0] if stds else "",
                "title": r["name"],
                # A method chunk cites the standard it applies, not the
                # run page: a standards answer's Sources must point at
                # the reference. The run link lives on the method's own
                # page, not in a citation.
                "href": f"/knowledge/{first_slug}" if first_slug else (r.get("href") or "/methods"),
                "standard_slug": first_slug,
            },
        })
    return chunks


_UPSERT = """
insert into knowledge_chunks
  (chunk_key, source_type, source_id, standard_id, domain, content,
   embedding, metadata)
values (%s, %s, %s, %s, %s, %s, %s::vector, %s::jsonb)
on conflict (chunk_key) do update set
  source_type = excluded.source_type,
  source_id = excluded.source_id,
  standard_id = excluded.standard_id,
  domain = excluded.domain,
  content = excluded.content,
  -- Keep the existing embedding when the content did not change, so a
  -- re-run resumes instead of re-embedding everything: the ingest
  -- upserts every row with embedding NULL, and a plain
  -- `embedding = excluded.embedding` used to wipe all vectors first —
  -- the 2026-12-01 re-run destroyed the 100 already embedded, then
  -- hit the same 429 wall from batch 0. Only genuinely changed
  -- content (stale vector) is reset to NULL for re-embedding.
  embedding = case when knowledge_chunks.content is not distinct from
    excluded.content then knowledge_chunks.embedding
    else excluded.embedding end,
  metadata = excluded.metadata
"""


def ingest() -> dict:
    """Rebuild the standards search index from the library.

    Content rows are stored FIRST (embedding kept when the content is
    unchanged — see _UPSERT — so a re-run resumes from the vectors it
    already has), so keyword search works immediately; embeddings are
    then filled in batches for the chunks that still lack one. If
    embedding fails, the rows stay and the counts say so honestly —
    the index still answers, by keyword, instead of dying. Stale
    chunks (a standard / lesson / method since removed) are deleted.

    Live failure 2026-12-01: the Rebuild indexed 496 passages, embedded
    100, then stopped on a Gemini 429 quota error — and a re-run
    restarted from batch 0, re-embedding the 100 already done (the old
    upsert had NULLed them) and hitting the same wall. This run now:
    (1) skips chunks that already have an embedding — `embedded` in the
    counts is the TOTAL embedded in the index after the run, not just
    this run's batches, so a resumed run reports 496/496 when it
    finishes; (2) retries a rate-limited batch up to 3 times with
    10/20/40 s backoff instead of aborting; (3) pauses EMBED_PACING_S
    between batches. Progress is committed per batch, so even a run
    that still fails keeps what it embedded and the next re-run picks
    up where it stopped.

    Timeout bound (the Settings call aborts at 280 s — see the web
    route's AbortSignal, maxDuration 300): a cold full run is 10
    batches × (one LiteLLM call, ~2–8 s, + 5 s pacing) ≈ 70–130 s;
    a batch that rate-limits burns at most 70 s of backoff, and the
    run aborts honestly on the first batch that exhausts its retries,
    so the realistic worst case stays inside 280 s. No backgrounding
    needed — and if the quota is exhausted for the day, no schedule
    saves the run; resume is what saves the NEXT one.
    """
    conn = _connect()
    try:
        chunks = _build_chunks(conn)
        counts = {
            "standards": 0, "formulas": 0, "lessons": 0, "methods": 0,
            "total": len(chunks), "embedded": 0, "embedding_error": None,
        }
        for c in chunks:
            counts[{"standard": "standards", "formula": "formulas",
                    "lesson": "lessons", "method": "methods"}[c["source_type"]]] += 1
        with conn.cursor() as cur:
            for c in chunks:
                cur.execute(_UPSERT, (
                    c["chunk_key"], c["source_type"], c["source_id"],
                    c["standard_id"], c["domain"], c["content"],
                    None, json.dumps(c["metadata"]),
                ))
            keys = [c["chunk_key"] for c in chunks]
            cur.execute(
                "select chunk_key from knowledge_chunks "
                "where chunk_key like 'standard:%' or chunk_key like 'formula:%' "
                "or chunk_key like 'lesson:%' or chunk_key like 'method:%'"
            )
            stale = [r[0] for r in cur.fetchall() if r[0] not in set(keys)]
            for key in stale:
                cur.execute(
                    "delete from knowledge_chunks where chunk_key = %s", (key,)
                )
            counts["removed_stale"] = len(stale)
        conn.commit()
        # Resume: chunks whose vectors survived the upsert (content
        # unchanged) are already embedded — count them and skip them.
        with conn.cursor() as cur:
            cur.execute(
                "select chunk_key from knowledge_chunks "
                "where embedding is not null"
            )
            already = {r[0] for r in cur.fetchall()}
        todo = [c for c in chunks if c["chunk_key"] not in already]
        counts["embedded"] = len(chunks) - len(todo)
        # Embed in batches; a failure leaves the rows for keyword search,
        # and the completed batches stay committed for the next re-run.
        try:
            for bi in range(0, len(todo), EMBED_BATCH):
                if bi:
                    _sleep(EMBED_PACING_S)
                batch = todo[bi:bi + EMBED_BATCH]
                vectors = embed_texts(
                    [c["content"] for c in batch],
                    retries=len(EMBED_RETRY_BACKOFF_S),
                )
                with conn.cursor() as cur:
                    for c, vec in zip(batch, vectors):
                        cur.execute(
                            "update knowledge_chunks set embedding = %s::vector "
                            "where chunk_key = %s",
                            (_vec_literal(vec), c["chunk_key"]),
                        )
                conn.commit()
                counts["embedded"] += len(batch)
        except EmbeddingFailed as exc:
            # Sanitised: the counts travel to the admin UI, so the error
            # must diagnose the failure without ever carrying a key.
            counts["embedding_error"] = sanitise_embedding_error(str(exc))
        return counts
    except (RetrievalUnavailable, RetrievalFailed):
        raise
    except Exception as exc:  # noqa: BLE001 — DB errors are plain
        raise RetrievalFailed(f"The index could not be rebuilt: {exc}") from exc
    finally:
        conn.close()
