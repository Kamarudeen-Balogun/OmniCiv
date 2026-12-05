"""Retrieval-based method routing — the chat's vocabulary is the live catalog.

The chat used to know methods from a hardcoded 16-method list in the web
tier (apps/web/src/lib/solve-from-photo/methods.ts). The live catalog is
142 methods (84 live, verified 2026-12-04) — far past what any classify
prompt can carry, and a hand list goes stale on every new module. So
routing is retrieval, in the semantic-router shape (aurelio-labs/
semantic-router, MIT — the mechanism, hand-rolled over the Gemini
embeddings the orchestrator already uses, because semantic-router's local
encoders need a torch stack the Render free tier cannot carry):

  * each live method has one route row in `method_routes` (name + summary
    + standards + category, plus a few example phrasings for the methods
    people actually ask for) — built by `index_method_routes()`, which
    Publish triggers, so a new module + publish is a new route with no
    code change and no manual list;
  * `retrieve_methods()` embeds the user's message, takes the top-k by
    cosine similarity against the route vectors, and passes ONLY those to
    the classifier — the orchestrator's 24-method pick cap stops mattering
    (k is 5), and the other 79 live methods are never in the prompt;
  * an explicit instruction survives retrieval: a method whose
    discriminating name words — or discriminating word PAIRS ("beam in
    shear" belongs to exactly one method, while the single word "shear"
    sits in seven names) — appear in the question is boosted to the
    top, so "Use the RC beam in flexure calculation (BS 8110)" cannot be
    out-voted by history or by a near neighbour (the live steel-beam
    mis-route, 2026-12-04). A bare family word ("beam") boosts nothing —
    it sits in four method names, so it names no method at all;
  * a low top score means "ask, don't guess": the caller shows the
    candidates as a choice instead of silently picking one.

Fallbacks, in order: vector search → keyword search over the route text
(embeddings unavailable) → the full live catalog (no route index built
yet). Every fallback is reported in the meta, never silent.

The router never computes and never supplies a number: it returns method
keys and scores only. The engine stays the only computer.
"""
from __future__ import annotations

import hashlib
import re

from . import rag

ROUTE_TOP_K = 5
# Below this top score the caller asks the user to choose instead of
# routing silently. Calibrated against the routing evals (see
# evals/routing_cases.json): a genuine method request scores well above
# this on Gemini embeddings; a vague or off-topic question scores below.
ROUTE_CONFIDENCE_THRESHOLD = 0.30
# The absolute bar is not enough on its own: bare "beam" scored 0.61 on
# THREE beam methods at once (live 2026-12-04) and still cleared 0.30,
# so the chat routed it straight to one beam with no choice UI.
# Confidence also needs a MARGIN — the winner must lead the runner-up
# by this much. 0.05 sits above embedding tie-noise (the live tie was
# 0.00) and below a genuine lead: an explicitly named method gets the
# 0.95 lexical floor while its neighbours stay at their vector scores,
# so a real request leads by ~0.1 or more. A single candidate has no
# rival (second 0.0), so its margin is its own score and it stays
# confident.
ROUTE_CONFIDENCE_MARGIN = 0.05
ROUTE_EMBED_BATCH = 50

# Example phrasings that name each method, keyed by CATALOG slug — the
# seed for the route text, so embedding similarity has more than the
# name and one summary sentence to match against. These are routing
# hints, not the vocabulary: a method with no seed utterances still
# routes from its name + summary, and a new module needs none added to
# be known. Keep them to the methods people actually ask for by voice
# (the chat's 16 bulk-form methods plus the most-confused neighbours);
# the evals suite grows them when a real question mis-routes.
ROUTE_SEED_UTTERANCES: dict[str, list[str]] = {
    "beam-simply-supported": [
        "analyse a simply supported beam",
        "beam reactions shear force and bending moment",
        "solve a beam with a uniform load",
    ],
    "rc-beam-flexure": [
        "design a reinforced concrete beam in flexure",
        "check a beam in bending",
        "size the reinforcement for a beam in flexure",
    ],
    "rc-beam-shear": [
        "design a reinforced concrete beam in shear",
        "check a beam in shear",
        "beam stirrups and links design",
    ],
    "rc-column": [
        "design a reinforced concrete column",
        "column axial load and moment interaction",
        "check a column in biaxial bending",
    ],
    "rc-slab": [
        "design a one-way reinforced concrete slab",
        "slab punching shear check",
    ],
    "rc-slab-two-way": [
        "design a two-way reinforced concrete slab",
    ],
    "rc-slab-ddm": [
        "two-way slab direct design method",
    ],
    "pad-footing": [
        "design a pad footing",
        "size a pad foundation",
        "isolated footing design",
    ],
    "strip-footing": [
        "design a strip footing",
        "continuous footing under a wall",
    ],
    "raft-foundation": [
        "design a raft foundation",
        "mat foundation design",
    ],
    "combined-footing": [
        "design a combined footing for two columns",
    ],
    "pile-capacity": [
        "axial pile capacity",
        "pile bearing capacity in clay",
    ],
    "steel-beam": [
        "design a steel beam",
        "steel beam bending buckling and deflection",
        "check a steel beam",
    ],
    "bearing-capacity": [
        "bearing capacity of a shallow foundation",
        "allowable bearing pressure of the soil",
    ],
    "manning-open-channel": [
        "open channel flow by Manning",
        "channel discharge from Manning's equation",
    ],
    "curve-setting-out": [
        "set out a circular curve",
        "circular curve deflection angles",
    ],
    "hydraulic-jump": [
        "hydraulic jump sequent depth",
    ],
    "do-sag": [
        "dissolved oxygen sag in a river",
    ],
}

# Words that never discriminate a method (family words, verbs, codes).
# Material words (steel, concrete, reinforced) and member words (column)
# are NOT here: in a head-to-head they do discriminate (steel-beam vs
# rc-beam-flexure), and the per-set check below drops them whenever they
# appear in another method's name — "steel" sits in three live names, so
# the set logic, not this list, decides that.
_GENERIC_ROUTE_WORDS = frozenset(
    "the and for design check analysis analyse analyze solve run use "
    "beam slab footing foundation "
    "method calculation calculate".split()
)


def route_text_for(method: dict) -> str:
    """The text a method is routed on: name + summary + standards +
    category + seed utterances. Plain words only — no numbers, no clause
    values — so the route text can never become a source of invented
    values downstream."""
    parts = [str(method.get("name") or "").strip()]
    summary = str(method.get("summary") or "").strip()
    if summary:
        parts.append(summary)
    standards = [s for s in (method.get("standards") or []) if s]
    if standards:
        parts.append("Standards: " + ", ".join(standards) + ".")
    category = str(method.get("category") or "").strip()
    if category:
        parts.append(f"Category: {category}.")
    for u in ROUTE_SEED_UTTERANCES.get(str(method.get("id") or ""), []):
        parts.append(u + ".")
    return " ".join(p for p in parts if p)


def route_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _live_methods(conn) -> list[dict]:
    """Live, solvable methods from the catalog — the only ones that can
    be routed to. A planned method (no module) has nothing to run, so it
    never becomes a route."""
    with conn.cursor(row_factory=rag.dict_row) as cur:
        cur.execute(
            "select id, name, summary, standards, category, domain, "
            "module_key, href from method_catalog "
            "where status = 'live' and module_key is not null "
            "order by sort_order"
        )
        return [dict(r) for r in cur.fetchall()]


_ROUTE_UPSERT = """
insert into method_routes (method_key, route_text, route_hash, embedding, updated_at)
values (%s, %s, %s, %s::vector, now())
on conflict (method_key) do update set
  route_text = excluded.route_text,
  route_hash = excluded.route_hash,
  -- Keep the stored embedding when the route text did not change, so a
  -- re-index resumes instead of re-embedding everything (same pattern
  -- as knowledge_chunks in rag.py: a plain `embedding = excluded.embedding`
  -- would wipe all vectors first, then hit the rate limit from batch 0).
  embedding = case when method_routes.route_hash = excluded.route_hash
    then method_routes.embedding else excluded.embedding end,
  updated_at = now()
"""


def index_method_routes() -> dict:
    """Rebuild the method route index from the live catalog.

    Upserts every live method's route row (embedding kept when the route
    text is unchanged), deletes rows for methods that left the live set,
    then embeds only the rows still missing a vector. Returns honest
    counts: `embedded` is the TOTAL with vectors after the run, not just
    this run's batches, so a resumed run reports total/total when it
    finishes. An embedding failure leaves the rows for keyword search
    and the counts say so — the index still routes, by keyword, instead
    of dying.
    """
    conn = rag._connect()
    try:
        methods = _live_methods(conn)
        counts = {
            "total": len(methods),
            "embedded": 0,
            "newly_embedded": 0,
            "removed_stale": 0,
            "embedding_error": None,
        }
        with conn.cursor() as cur:
            for m in methods:
                text = route_text_for(m)
                cur.execute(
                    _ROUTE_UPSERT,
                    (m["id"], text, route_hash(text), None),
                )
            live_keys = {m["id"] for m in methods}
            cur.execute("select method_key from method_routes")
            stale = [r[0] for r in cur.fetchall() if r[0] not in live_keys]
            for key in stale:
                cur.execute(
                    "delete from method_routes where method_key = %s", (key,)
                )
            counts["removed_stale"] = len(stale)
        conn.commit()
        with conn.cursor() as cur:
            cur.execute(
                "select method_key from method_routes where embedding is not null"
            )
            already = {r[0] for r in cur.fetchall()}
        todo = [m for m in methods if m["id"] not in already]
        counts["embedded"] = len(methods) - len(todo)
        try:
            for bi in range(0, len(todo), ROUTE_EMBED_BATCH):
                if bi:
                    rag._sleep(rag.EMBED_PACING_S)
                batch = todo[bi:bi + ROUTE_EMBED_BATCH]
                vectors = rag.embed_texts(
                    [route_text_for(m) for m in batch],
                    retries=len(rag.EMBED_RETRY_BACKOFF_S),
                )
                with conn.cursor() as cur:
                    for m, vec in zip(batch, vectors):
                        cur.execute(
                            "update method_routes set embedding = %s::vector "
                            "where method_key = %s",
                            (rag._vec_literal(vec), m["id"]),
                        )
                conn.commit()
                counts["embedded"] += len(batch)
                counts["newly_embedded"] += len(batch)
        except rag.EmbeddingFailed as exc:
            counts["embedding_error"] = rag.sanitise_embedding_error(str(exc))
        return counts
    except (rag.RetrievalUnavailable, rag.RetrievalFailed):
        raise
    except Exception as exc:  # noqa: BLE001 — DB errors are plain
        raise rag.RetrievalFailed(
            f"The method route index could not be rebuilt: {exc}"
        ) from exc
    finally:
        conn.close()


def _name_words(name: str) -> set[str]:
    return {
        w for w in re.split(r"[^a-z0-9]+", (name or "").lower())
        if len(w) >= 3 and w not in _GENERIC_ROUTE_WORDS
    }


def _words_match(a: str, b: str) -> bool:
    """Same word, allowing the flexure/flexural and footing/footings
    families: a shared prefix of 5+ letters on words of 5+ letters.
    Short words must match exactly — "rc" must never match "rcc"."""
    if a == b:
        return True
    if len(a) >= 5 and len(b) >= 5:
        n = 0
        for x, y in zip(a, b):
            if x != y:
                break
            n += 1
        return n >= 5
    return False


def _discriminating_words(methods: list[dict]) -> dict[str, set[str]]:
    """Per method, the name words no OTHER live method's name contains.

    A word in two names names neither method — "beam" sits in four
    method names, so it can never boost the steel beam. This mirrors
    followup.py's `_method_phrases` rule, which exists for exactly this
    failure (live 2026-12-04: "beam" matched steel as well as flexure).
    """
    per_method = {m["id"]: _name_words(m.get("name") or "") for m in methods}
    out: dict[str, set[str]] = {}
    for m in methods:
        others: set[str] = set()
        for other_id, words in per_method.items():
            if other_id != m["id"]:
                others |= words
        out[m["id"]] = {
            w for w in per_method[m["id"]]
            if not any(_words_match(w, o) for o in others)
        }
    return out


def _lexical_boost(question: str, methods: list[dict]) -> dict[str, float]:
    """Score floor per method from explicit naming: 0.95 when the
    question contains one of the method's discriminating name words,
    or one of its discriminating word PAIRS.

    This is the safety net that keeps an explicit instruction ahead of
    any embedding neighbour — the vector score decides the order among
    genuinely close methods, but a named method is never out-voted.
    Returns {method_key: floor} for methods that earn one.

    Words alone are not always enough: "shear" sits in seven live
    names (live 2026-12-05: "check the same beam in shear" ranked
    shear-stress 0.7566 above rc-beam-shear, because the word "shear"
    names no method on its own), and "flexural" sits in three. But the
    PAIR "beam in shear" belongs to exactly one method — the RC beam
    shear design — while shear-stress's pairs are "shear stress" and
    "rectangular beam". Pairs come from the method's name + seed
    utterances only, never the summary (summaries mention neighbours
    constantly, which would destroy the discrimination), and a pair
    counts only when exactly one live method holds a matching pair —
    the same per-set rule as the single words, so a pair shared by two
    methods ("check a beam" sits in both the flexure and the shear
    seeds) floors neither.
    """
    qwords = {
        w for w in re.split(r"[^a-z0-9]+", (question or "").lower()) if len(w) >= 3
    }
    disc = _discriminating_words(methods)
    floors: dict[str, float] = {}
    for m in methods:
        for w in disc.get(m["id"], set()):
            if any(_words_match(w, q) for q in qwords):
                floors[m["id"]] = 0.95
                break
    # Word pairs. Only the question's own pairs are checked, so the
    # cost is O(question pairs x methods x pairs) instead of the full
    # cross-product — and it is exactly the discriminating-pair rule
    # restricted to the pairs in the question: a pair floors a method
    # iff that method holds a matching pair and no other method does.
    qpairs = _content_pairs(question)
    if qpairs:
        per_method_pairs = {m["id"]: _method_pairs(m) for m in methods}
        for qp in qpairs:
            holders = [
                mid
                for mid, pairs in per_method_pairs.items()
                if any(_pairs_match(qp, p) for p in pairs)
            ]
            if len(holders) == 1:
                floors.setdefault(holders[0], 0.95)
    return floors


# Words that carry no meaning on their own in a routing phrase (articles,
# prepositions, conjunctions). Family words (beam, slab) and verbs
# (design, check) are KEPT: a pair is two words, so the combination —
# not the single word — is what has to be unique to one method.
_PAIR_STOPWORDS = frozenset(
    "the and for with from under over per via of to a an in on by at".split()
)


def _content_words(text: str) -> list[str]:
    """Ordered content words of a phrase: lowercase tokens of 3+ letters
    minus stopwords. "check the same beam in shear" -> check, same,
    beam, shear."""
    return [
        w
        for w in re.split(r"[^a-z0-9]+", (text or "").lower())
        if len(w) >= 3 and w not in _PAIR_STOPWORDS
    ]


def _content_pairs(text: str) -> list[tuple[str, str]]:
    """Adjacent content-word pairs of a phrase."""
    words = _content_words(text)
    return list(zip(words, words[1:]))


def _method_pairs(method: dict) -> list[tuple[str, str]]:
    """A method's naming pairs: its name plus its seed utterances."""
    pairs = _content_pairs(method.get("name") or "")
    for u in ROUTE_SEED_UTTERANCES.get(str(method.get("id") or ""), []):
        pairs.extend(_content_pairs(u))
    return pairs


def _pairs_match(a: tuple[str, str], b: tuple[str, str]) -> bool:
    """Same pair, in order, allowing the flexure/flexural and
    footing/footings families on each word (the _words_match rule)."""
    return _words_match(a[0], b[0]) and _words_match(a[1], b[1])


def _keyword_route_search(conn, question: str, k: int) -> list[dict]:
    """ILIKE fallback over the route text: works when embeddings are
    unavailable, so routing still answers from the index instead of
    dying. Scores are overlap counts normalised to the best match."""
    terms = rag._keywords(question)
    if not terms:
        return []
    patterns = [f"%{t}%" for t in terms]
    scored = " + ".join(
        "(case when route_text ilike %s then 1 else 0 end)" for _ in terms
    )
    matched = " or ".join("route_text ilike %s" for _ in terms)
    sql = (
        "select method_key, "
        f"({scored}) as hits "
        "from method_routes "
        f"where ({matched}) "
        "order by hits desc limit %s"
    )
    with conn.cursor(row_factory=rag.dict_row) as cur:
        cur.execute(sql, patterns + patterns + [k])
        rows = [dict(r) for r in cur.fetchall()]
    if not rows:
        return []
    best = max(int(r["hits"]) for r in rows) or 1
    return [
        {"method_key": r["method_key"], "similarity": int(r["hits"]) / best}
        for r in rows
    ]


def retrieve_methods(
    question: str, k: int = ROUTE_TOP_K
) -> tuple[list[dict], dict]:
    """Route a plain-words question to the top-k live methods.

    Returns (methods, meta): methods carry key / name / blurb / href /
    moduleKey / score (similarity, or None on the catalog fallback);
    meta carries the retrieval kind ("vector" / "keyword" / "catalog"),
    the top score, the runner-up score and the margin between them, and
    whether the route is confident — confident needs BOTH the absolute
    bar (top >= ROUTE_CONFIDENCE_THRESHOLD) and a margin over the
    runner-up (top - second >= ROUTE_CONFIDENCE_MARGIN), so a tie at a
    high score is not confident. The caller passes only these methods
    to the classifier — never the whole catalog.
    """
    q = (question or "").strip()
    if not q:
        raise rag.RetrievalFailed("Ask a question first.")
    conn = rag._connect()
    try:
        methods = _live_methods(conn)
        by_key = {m["id"]: m for m in methods}
        if not methods:
            return [], {"retrieval": "none", "top_score": 0.0, "second_score": 0.0, "margin": 0.0, "confident": False}
        try:
            vec = rag.embed_texts([q])[0]
            with conn.cursor(row_factory=rag.dict_row) as cur:
                cur.execute(
                    "select * from match_method_routes(%s::vector, %s)",
                    (rag._vec_literal(vec), k),
                )
                ranked = [
                    {"method_key": r["method_key"], "similarity": float(r["similarity"])}
                    for r in cur.fetchall()
                ]
            retrieval = "vector"
        except rag.EmbeddingFailed:
            ranked = _keyword_route_search(conn, q, k)
            retrieval = "keyword"
        if not ranked:
            # No route index built yet (or nothing matched): the whole
            # live catalog, unscored — the classifier still only sees
            # what the caller passes on, and the caller caps it.
            return (
                [
                    {
                        "key": m["id"],
                        "name": m["name"],
                        "blurb": m.get("summary") or "",
                        "href": m.get("href"),
                        "moduleKey": m.get("module_key"),
                        "score": None,
                    }
                    for m in methods
                ],
                {"retrieval": "catalog", "top_score": 0.0, "second_score": 0.0, "margin": 0.0, "confident": False},
            )
        floors = _lexical_boost(q, methods)
        out: list[dict] = []
        for r in ranked:
            m = by_key.get(r["method_key"])
            if m is None:
                continue
            score = float(r["similarity"])
            if r["method_key"] in floors:
                score = max(score, floors[r["method_key"]])
            out.append(
                {
                    "key": m["id"],
                    "name": m["name"],
                    "blurb": m.get("summary") or "",
                    "href": m.get("href"),
                    "moduleKey": m.get("module_key"),
                    "score": round(score, 4),
                }
            )
        out.sort(key=lambda d: (d["score"] if d["score"] is not None else 0.0), reverse=True)
        top = out[0]["score"] if out else 0.0
        # No rival when only one candidate returned: the margin is the
        # top score itself, so a lone candidate above the bar stays
        # confident.
        second = out[1]["score"] if len(out) > 1 else 0.0
        margin = (top - second) if (top is not None and second is not None) else 0.0
        return out, {
            "retrieval": retrieval,
            "top_score": top,
            "second_score": second,
            "margin": round(margin, 4),
            "confident": bool(
                top is not None
                and top >= ROUTE_CONFIDENCE_THRESHOLD
                and margin >= ROUTE_CONFIDENCE_MARGIN
            ),
        }
    except (rag.RetrievalUnavailable, rag.RetrievalFailed):
        raise
    except Exception as exc:  # noqa: BLE001 — DB errors are plain
        raise rag.RetrievalFailed(
            f"The method routes could not be searched: {exc}"
        ) from exc
    finally:
        conn.close()
