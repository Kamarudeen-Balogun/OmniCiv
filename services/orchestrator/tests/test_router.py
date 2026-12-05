"""Tests for retrieval-based routing (router.py) and structured outputs.

The DB and the embedding provider are both faked: these tests prove the
router's own logic — route text + hash, discriminating words, the lexical
boost that keeps an explicit instruction ahead of any embedding neighbour,
top-k ordering, the confidence threshold, and the index upsert/delete
rules — without a network call. The live behaviour (real embeddings over
the real catalog) is scored by evals/run_routing.py against a running
orchestrator.
"""
from __future__ import annotations

import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src import rag, router, structured
from src.structured import StructuredOutputFailed


# ── route text / hash ───────────────────────────────────────────────────

def test_route_text_includes_name_summary_standards_and_utterances():
    method = {
        "id": "rc-beam-flexure",
        "name": "RC beam — flexural analysis & design",
        "summary": "Flexural analysis and design of a reinforced concrete beam.",
        "standards": ["BS 8110-1"],
        "category": "Beams",
    }
    text = router.route_text_for(method)
    assert "RC beam" in text
    assert "Flexural analysis" in text
    assert "BS 8110-1" in text
    assert "design a reinforced concrete beam in flexure" in text


def test_route_text_without_utterances_still_routes_on_name_and_summary():
    method = {
        "id": "phase-relationships",
        "name": "Phase relationships",
        "summary": "Relates void ratio, porosity and degree of saturation.",
        "standards": [],
        "category": "Soil properties",
    }
    text = router.route_text_for(method)
    assert "Phase relationships" in text
    assert "void ratio" in text
    assert router.route_hash(text) == router.route_hash(text)


def test_route_hash_changes_when_the_text_changes():
    a = router.route_text_for({"id": "x", "name": "A", "summary": "one"})
    b = router.route_text_for({"id": "x", "name": "A", "summary": "two"})
    assert router.route_hash(a) != router.route_hash(b)


# ── word matching / discriminating words ────────────────────────────────

def test_words_match_allows_flexure_flexural_and_footing_footings():
    assert router._words_match("flexure", "flexural")
    assert router._words_match("footing", "footings")
    assert router._words_match("column", "columns")
    assert router._words_match("shear", "shear")


def test_words_match_rejects_short_and_unrelated_words():
    assert not router._words_match("rc", "rcc")
    assert not router._words_match("beam", "bearing")
    assert not router._words_match("slab", "slope")


def test_discriminating_words_beam_names_no_method():
    methods = [
        {"id": "beam-simply-supported", "name": "Beam analysis — reactions, SFD, BMD & deflection"},
        {"id": "rc-beam-flexure", "name": "RC beam — flexural analysis & design"},
        {"id": "rc-beam-shear", "name": "RC beam — shear analysis & design"},
        {"id": "steel-beam", "name": "Steel beam (bending, buckling & deflection)"},
    ]
    disc = router._discriminating_words(methods)
    assert "beam" not in disc["steel-beam"]
    assert "beam" not in disc["rc-beam-flexure"]
    assert "flexural" in disc["rc-beam-flexure"]
    assert "steel" in disc["steel-beam"]
    assert "shear" in disc["rc-beam-shear"]


def test_lexical_boost_explicit_flexure_beats_steel():
    methods = [
        {"id": "beam-simply-supported", "name": "Beam analysis — reactions, SFD, BMD & deflection"},
        {"id": "rc-beam-flexure", "name": "RC beam — flexural analysis & design"},
        {"id": "rc-beam-shear", "name": "RC beam — shear analysis & design"},
        {"id": "steel-beam", "name": "Steel beam (bending, buckling & deflection)"},
    ]
    floors = router._lexical_boost(
        "Use the RC beam in flexure calculation (BS 8110)", methods
    )
    assert floors.get("rc-beam-flexure") == 0.95
    assert "steel-beam" not in floors
    assert "beam-simply-supported" not in floors


def test_lexical_boost_bare_beam_boosts_nothing():
    methods = [
        {"id": "rc-beam-flexure", "name": "RC beam — flexural analysis & design"},
        {"id": "steel-beam", "name": "Steel beam (bending, buckling & deflection)"},
    ]
    assert router._lexical_boost("check this beam", methods) == {}


# ── discriminating word pairs ───────────────────────────────────────────
# Live 2026-12-05: "check the same beam in shear" ranked shear-stress
# 0.7566 above rc-beam-shear. The single word "shear" sits in seven
# live names, so no word boost can fire for either method — but the
# pair "beam in shear" belongs to exactly one method. These tests use
# the real catalog names of the methods that share the word.

_SHEAR_NEIGHBOURS = [
    {"id": "beam-simply-supported", "name": "Beam analysis — reactions, SFD, BMD & deflection"},
    {"id": "rc-beam-flexure", "name": "RC beam — flexural analysis & design"},
    {"id": "rc-beam-shear", "name": "RC beam — shear analysis & design"},
    {"id": "shear-stress", "name": "Shear stress in a rectangular beam"},
    {"id": "bending-stress", "name": "Bending stress — the flexure formula"},
    {"id": "flexural-strength", "name": "Flexural strength (modulus of rupture)"},
    {"id": "triaxial-cu", "name": "Triaxial shear strength (CU)"},
    {"id": "direct-shear", "name": "Direct shear box"},
    {"id": "steel-beam", "name": "Steel beam (bending, buckling & deflection)"},
]


def test_lexical_boost_pair_beam_shear_beats_shear_stress():
    floors = router._lexical_boost("check the same beam in shear", _SHEAR_NEIGHBOURS)
    assert floors == {"rc-beam-shear": 0.95}


def test_lexical_boost_pair_beam_flexure_when_word_is_shared():
    # "flexural" sits in three live names (bending-stress, rc-beam-flexure,
    # flexural-strength), so the word boost cannot fire here — the pair must.
    floors = router._lexical_boost("design a beam in flexure", _SHEAR_NEIGHBOURS)
    assert floors == {"rc-beam-flexure": 0.95}


def test_lexical_boost_pair_does_not_fire_on_shear_strength():
    # "shear strength" is the triaxial method's pair, not the beam's.
    floors = router._lexical_boost(
        "determine the shear strength from a triaxial test", _SHEAR_NEIGHBOURS
    )
    assert floors == {"triaxial-cu": 0.95}


def test_lexical_boost_shared_pair_floors_neither():
    # "check a beam" sits in both the flexure and the shear seeds.
    floors = router._lexical_boost("check a beam", _SHEAR_NEIGHBOURS)
    assert floors == {}


# ── fake DB ─────────────────────────────────────────────────────────────

class _FakeCursor:
    """Records executes; answers the SELECTs the router issues."""

    def __init__(self, live, routes):
        self.live = live  # list of method dicts
        self.routes = routes  # {key: (route_hash, has_embedding)}
        self.executed: list[tuple[str, tuple | None]] = []
        self._rows: list = []

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.executed.append((sql, params))
        s = " ".join(sql.split())
        if "from method_catalog" in s:
            self._rows = [dict(m) for m in self.live]
        elif "embedding is not null" in s:
            self._rows = [(k,) for k, (_h, emb) in self.routes.items() if emb]
        elif "select method_key from method_routes" in s:
            self._rows = [(k,) for k in self.routes]
        elif "select * from match_method_routes" in s:
            self._rows = []
        else:
            self._rows = []

    def fetchall(self):
        return list(self._rows)

    def fetchone(self):
        return self._rows[0] if self._rows else None


class _FakeConn:
    def __init__(self, live, routes):
        self.live = live
        self.routes = routes
        self.cursors: list[_FakeCursor] = []
        self.commits = 0

    def cursor(self, row_factory=None):
        cur = _FakeCursor(self.live, self.routes)
        self.cursors.append(cur)
        return cur

    def commit(self):
        self.commits += 1

    def close(self):
        pass


def _live_methods():
    return [
        {
            "id": "rc-beam-flexure", "name": "RC beam — flexural analysis & design",
            "summary": "Flexure.", "standards": ["BS 8110-1"], "category": "Beams",
            "domain": "structural", "module_key": "struct.rc_beam_flexure", "href": "/methods/rc-beam-flexure",
        },
        {
            "id": "steel-beam", "name": "Steel beam (bending, buckling & deflection)",
            "summary": "Steel.", "standards": ["BS 5950"], "category": "Beams",
            "domain": "structural", "module_key": "struct.steel_beam", "href": "/methods/steel-beam",
        },
    ]


def test_index_upserts_keep_embedding_when_hash_unchanged_and_deletes_stale(monkeypatch):
    live = _live_methods()
    # steel-beam's stored hash matches its current route text (embedding kept);
    # rc-beam-flexure is new (embedding NULL → to embed); one stale row exists.
    flex_text = router.route_text_for(live[0])
    routes = {
        "rc-beam-flexure": (router.route_hash(flex_text) + "x", False),
        "steel-beam": (router.route_hash(router.route_text_for(live[1])), True),
        "gone-method": ("abc", True),
    }
    conn = _FakeConn(live, routes)
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_sleep", lambda s: None)
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: [[0.1] * 768 for _ in texts],
    )
    counts = router.index_method_routes()
    assert counts["total"] == 2
    assert counts["removed_stale"] == 1
    assert counts["newly_embedded"] == 1  # only the changed flexure row
    assert counts["embedded"] == 2
    assert counts["embedding_error"] is None
    upserts = [
        s
        for cur in conn.cursors
        for s, _ in cur.executed
        if "insert into method_routes" in s
    ]
    assert upserts, "index must upsert route rows"
    assert "method_routes.route_hash = excluded.route_hash" in upserts[0]


def test_index_embedding_failure_leaves_rows_for_keyword_search(monkeypatch):
    live = _live_methods()
    conn = _FakeConn(live, {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_sleep", lambda s: None)

    def _boom(texts, retries=0):
        raise rag.EmbeddingFailed("Embedding failed: quota")

    monkeypatch.setattr(rag, "embed_texts", _boom)
    counts = router.index_method_routes()
    assert counts["embedded"] == 0
    assert counts["embedding_error"] is not None
    assert "quota" in counts["embedding_error"]


# ── retrieve (fake vector search) ───────────────────────────────────────

class _RouteCursor(_FakeCursor):
    def execute(self, sql, params=None):
        self.executed.append((sql, params))
        s = " ".join(sql.split())
        if "from method_catalog" in s:
            self._rows = [dict(m) for m in self.live]
        elif "from match_method_routes" in s:
            # Steel scores higher on vectors alone — the boost must flip it.
            self._rows = [
                {"method_key": "steel-beam", "similarity": 0.72},
                {"method_key": "rc-beam-flexure", "similarity": 0.68},
            ]
        elif "from method_routes" in s and "ilike" in s:
            self._rows = [
                {"method_key": "rc-beam-flexure", "hits": 2},
                {"method_key": "steel-beam", "hits": 1},
            ]
        else:
            self._rows = []


class _RouteConn(_FakeConn):
    def cursor(self, row_factory=None):
        cur = _RouteCursor(self.live, self.routes)
        self.cursors.append(cur)
        return cur


def test_retrieve_boosts_explicit_method_above_vector_winner(monkeypatch):
    conn = _RouteConn(_live_methods(), {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "embed_texts", lambda texts, retries=0: [[0.1] * 768])
    methods, meta = router.retrieve_methods("Use the RC beam in flexure calculation (BS 8110)")
    assert meta["retrieval"] == "vector"
    assert methods[0]["key"] == "rc-beam-flexure"
    assert methods[0]["score"] == 0.95
    assert meta["confident"] is True


def test_retrieve_tied_top_scores_are_not_confident(monkeypatch):
    """Live failure 2026-12-04: bare "beam" scored 0.61 on three beam
    methods at once and still counted as confident (absolute 0.30 bar
    only), so the chat routed it straight to one beam with no choice
    UI. Confidence needs a margin over the runner-up, not just a high
    top score."""
    live = [
        *_live_methods(),
        {
            "id": "beam-simply-supported", "name": "Simply-supported beam",
            "summary": "Beam.", "standards": [], "category": "Beams",
            "domain": "structural", "module_key": "struct.beam_simply_supported", "href": "/methods/beam-simply-supported",
        },
    ]

    class _TieCursor(_FakeCursor):
        def execute(self, sql, params=None):
            self.executed.append((sql, params))
            s = " ".join(sql.split())
            if "from method_catalog" in s:
                self._rows = [dict(m) for m in self.live]
            elif "from match_method_routes" in s:
                self._rows = [
                    {"method_key": "beam-simply-supported", "similarity": 0.61},
                    {"method_key": "steel-beam", "similarity": 0.61},
                    {"method_key": "rc-beam-flexure", "similarity": 0.61},
                ]
            else:
                self._rows = []

    class _TieConn(_FakeConn):
        def cursor(self, row_factory=None):
            cur = _TieCursor(self.live, self.routes)
            self.cursors.append(cur)
            return cur

    conn = _TieConn(live, {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "embed_texts", lambda texts, retries=0: [[0.1] * 768])
    methods, meta = router.retrieve_methods("beam")
    assert meta["retrieval"] == "vector"
    assert meta["top_score"] == 0.61
    assert meta["second_score"] == 0.61
    assert meta["margin"] == 0.0
    assert meta["confident"] is False


def test_retrieve_clear_winner_is_confident(monkeypatch):
    """The other side of the margin: a genuine lead (0.84 vs 0.61)
    clears both the absolute bar and the 0.05 margin, so explicit
    requests keep routing silently — the margin only stops ties."""
    class _ClearCursor(_FakeCursor):
        def execute(self, sql, params=None):
            self.executed.append((sql, params))
            s = " ".join(sql.split())
            if "from method_catalog" in s:
                self._rows = [dict(m) for m in self.live]
            elif "from match_method_routes" in s:
                self._rows = [
                    {"method_key": "rc-beam-flexure", "similarity": 0.84},
                    {"method_key": "steel-beam", "similarity": 0.61},
                ]
            else:
                self._rows = []

    class _ClearConn(_FakeConn):
        def cursor(self, row_factory=None):
            cur = _ClearCursor(self.live, self.routes)
            self.cursors.append(cur)
            return cur

    conn = _ClearConn(_live_methods(), {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "embed_texts", lambda texts, retries=0: [[0.1] * 768])
    methods, meta = router.retrieve_methods("design a beam")
    assert methods[0]["key"] == "rc-beam-flexure"
    assert meta["top_score"] == 0.84
    assert meta["second_score"] == 0.61
    assert meta["margin"] == 0.23
    assert meta["confident"] is True


def test_retrieve_keyword_fallback_when_embeddings_fail(monkeypatch):
    conn = _RouteConn(_live_methods(), {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)

    def _boom(texts, retries=0):
        raise rag.EmbeddingFailed("no key")

    monkeypatch.setattr(rag, "embed_texts", _boom)
    methods, meta = router.retrieve_methods("check the beam in shear")
    assert meta["retrieval"] == "keyword"
    assert methods, "keyword fallback must return candidates"


def test_retrieve_catalog_fallback_when_no_index_exists(monkeypatch):
    class _EmptyCursor(_FakeCursor):
        def execute(self, sql, params=None):
            self.executed.append((sql, params))
            s = " ".join(sql.split())
            if "from method_catalog" in s:
                self._rows = [dict(m) for m in self.live]
            else:
                self._rows = []

    class _EmptyConn(_FakeConn):
        def cursor(self, row_factory=None):
            cur = _EmptyCursor(self.live, self.routes)
            self.cursors.append(cur)
            return cur

    conn = _EmptyConn(_live_methods(), {})
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "embed_texts", lambda texts, retries=0: [[0.1] * 768])
    methods, meta = router.retrieve_methods("design a beam")
    assert meta["retrieval"] == "catalog"
    assert meta["confident"] is False
    assert len(methods) == 2
    assert methods[0]["score"] is None


# ── structured outputs ──────────────────────────────────────────────────

def test_complete_validated_accepts_good_json(monkeypatch):
    from pydantic import BaseModel

    class Out(BaseModel):
        methodKey: str | None = None
        reason: str = ""

    monkeypatch.setattr(
        "src.llm.complete_with_fallback",
        lambda messages: ("groq", "m", '{"methodKey": "rc-beam-flexure", "reason": "fits"}'),
    )
    out, by = structured.complete_validated([{"role": "system", "content": "s"}, {"role": "user", "content": "u"}], Out)
    assert out.methodKey == "rc-beam-flexure"
    assert by["provider"] == "groq"


def test_complete_validated_retries_once_with_the_error(monkeypatch):
    from pydantic import BaseModel

    class Out(BaseModel):
        methodKey: str | None = None
        reason: str = ""

    calls = {"n": 0}

    def _fake(messages):
        calls["n"] += 1
        if calls["n"] == 1:
            return "groq", "m", '{"methodKey": ["rc-beam-flexure"]}'
        return "groq", "m", '{"methodKey": "rc-beam-flexure", "reason": "ok"}'

    monkeypatch.setattr("src.llm.complete_with_fallback", _fake)
    out, _ = structured.complete_validated(
        [{"role": "system", "content": "s"}, {"role": "user", "content": "u"}], Out
    )
    assert out.methodKey == "rc-beam-flexure"
    assert calls["n"] == 2


def test_complete_validated_fails_after_two_bad_replies(monkeypatch):
    from pydantic import BaseModel

    class Out(BaseModel):
        methodKey: str | None = None

    monkeypatch.setattr(
        "src.llm.complete_with_fallback",
        lambda messages: ("groq", "m", "not json at all"),
    )
    with pytest.raises(StructuredOutputFailed):
        structured.complete_validated(
            [{"role": "system", "content": "s"}, {"role": "user", "content": "u"}], Out
        )


# ── pick route-only ─────────────────────────────────────────────────────

def test_pick_route_only_when_the_method_has_no_parameters(monkeypatch):
    from src import pick

    methods = [
        {
            "key": "rc-column",
            "name": "RC column (N–M interaction)",
            "blurb": "Column.",
            "parameters": [],
        },
        {
            "key": "rc-beam-flexure",
            "name": "RC beam — flexural analysis & design",
            "blurb": "Beam.",
            "parameters": [{"name": "span", "label": "Span", "unit": "m", "required": True}],
        },
    ]
    monkeypatch.setattr(
        "src.llm.complete_with_fallback",
        lambda messages: (
            "groq", "m",
            '{"methodKey": "rc-column", "known": {}, "reason": "column", "choice": null}',
        ),
    )
    found = pick.classify("design a column for axial load and moment", methods)
    assert found["methodKey"] == "rc-column"
    assert found["routeOnly"] is True
    out, _ = pick.pick("design a column for axial load and moment", methods)
    assert out["methodKey"] == "rc-column"
    assert out["routeOnly"] is True
    assert out["complete"] is False
    assert out["missing"] == []
