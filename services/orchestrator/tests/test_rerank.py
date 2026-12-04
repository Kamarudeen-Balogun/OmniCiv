"""Tests for the rerank stage (step 4): retrieve top-20, rerank to top-5.

FlashRank runs for real here (the TinyBERT model is cached after the
first load) — the test proves the cross-encoder promotes the passage
that answers the question over passages that merely share its words.
The lexical fallback is proved by breaking the ranker on purpose.
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src import rag


def _chunks():
    """20 chunks: 19 about steel deflection (high vector similarity),
    one about concrete cover ranked LAST by similarity — the reranker
    must still promote it for a cover question."""
    out = []
    for i in range(19):
        out.append({
            "id": f"steel-{i}",
            "content": "Steel beam deflection limits are given in BS 5950 "
            "with span over 360 for imposed loads.",
            "similarity": 0.95 - i * 0.01,
        })
    out.append({
        "id": "cover-0",
        "content": "Concrete cover for beams in BS 8110 is specified in "
        "clause 3.3.1.2 with nominal cover 25 mm for mild exposure.",
        "similarity": 0.50,
    })
    return out


def test_rerank_promotes_the_passage_that_answers_the_question():
    chunks, method, fallback = rag._rerank(
        "What is the concrete cover for a beam under BS 8110?",
        _chunks(), 5,
    )
    assert method == "hybrid"
    assert fallback is None
    assert len(chunks) == 5
    assert chunks[0]["id"] == "cover-0"


def test_rerank_is_a_noop_when_the_pool_fits():
    chunks, method, fallback = rag._rerank("anything", _chunks()[:3], 5)
    assert method == "none"
    assert fallback is None
    assert len(chunks) == 3


def test_rerank_falls_back_to_lexical_when_the_model_cannot_load(monkeypatch):
    def _broken():
        raise RuntimeError("no network for the model download")

    monkeypatch.setattr(rag, "_flashranker", _broken)
    chunks, method, fallback = rag._rerank(
        "What is the concrete cover for a beam under BS 8110?",
        _chunks(), 5,
    )
    assert method == "lexical"
    assert fallback  # the reason is recorded, not swallowed
    assert len(chunks) == 5
    assert chunks[0]["id"] == "cover-0"


def test_lexical_rerank_orders_by_keyword_overlap_then_similarity():
    chunks = [
        {"id": "a", "content": "beams and cover", "similarity": 0.9},
        {"id": "b", "content": "concrete cover for beams", "similarity": 0.5},
        {"id": "c", "content": "unrelated steel text", "similarity": 0.99},
    ]
    out = rag._rerank_lexical("concrete cover for beams", chunks, 2)
    assert [c["id"] for c in out] == ["b", "a"]


def test_best_window_shows_the_tail_when_the_answer_lives_there():
    # Live failure 2026-12-04: the one-way-slabs lesson states the
    # Table 3.25 minimum at char 2788 of a 3000-char chunk — a head-only
    # slice hid the rule from the reranker. The window must hold it.
    content = "A" * 2100 + (
        " Table 3.25 minimum is 0.13% for f_y = 460, minimum steel to BS 8110."
    )
    window = rag._best_window(
        "What does BS 8110 say about minimum steel?", content)
    assert "Table 3.25" in window
    assert len(window) <= 2000


def test_best_window_keeps_short_content_whole():
    assert rag._best_window("anything", "short text") == "short text"


def test_best_window_head_when_no_keywords_match():
    content = "x" * 3000
    assert rag._best_window("zzz qqq", content) == content[:2000]


def test_rerank_promotes_a_long_chunk_whose_rule_sits_at_its_tail():
    # Live failure 2026-12-04: the lesson chunk is 3000 chars with the
    # Table 3.25 rule at its tail; short method summaries that merely
    # mention minimum steel outranked it and the draft never saw the
    # 0.13% figure. The reranker must see the window holding the rule,
    # so the lesson reaches the top 5.
    head = (
        "One-way RC slabs — the 1 m strip and punching. Design a "
        "one-way spanning solid slab as a 1 m wide strip — flexure, "
        "minimum and distribution steel, one-way shear and deflection. "
    )
    filler = (
        "The strip carries its load to the supports; check shear at a "
        "distance d from the face and deflection by span over effective "
        "depth. "
    )
    tail = (
        "Worked example: a 4 m span, d = 185 mm, h = 210 mm, "
        "f_cu = 30 MPa, f_y = 460 MPa, to BS 8110-1 section 3.5. "
        "The span moment is 24.0 kN m per m and the shear is 24.0 kN per m. "
        "The Table 3.25 minimum is 0.13% of the gross section for "
        "f_y = 460. The distribution steel across the strip is the same "
        "Table 3.25 minimum: steel that spreads concentrated loads."
    )
    body = (head + filler * 16 + tail)[:3000]
    assert body.index("Table 3.25") > 2000  # the rule really is past the head
    lesson = {"id": "lesson-0", "content": body, "similarity": 0.68}
    methods = [
        {
            "id": f"method-{i}",
            "content": text,
            "similarity": 0.67 - i * 0.01,
        }
        for i, text in enumerate([
            "Method: RC beam — flexural analysis and design. Ultimate "
            "flexure to BS 8110 with ductility and minimum-steel checks.",
            "Method: Strip footing design. Bottom steel for the bending "
            "moment at the wall face to BS 8110, with minimum steel.",
            "Method: RC slab — one-way design and punching check. Design "
            "the depth and steel to BS 8110, minimum steel included.",
            "Method: Combined footing design. Two columns, one slab, "
            "steel to BS 8110 with minimum steel at the bottom.",
            "Method: Pad footing design. Size the plan from bearing "
            "pressure, steel at the bottom to BS 8110.",
        ])
    ]
    chunks, method, fallback = rag._rerank(
        "What does BS 8110 say about minimum steel?",
        methods + [lesson], 5,
    )
    assert method == "hybrid"
    assert fallback is None
    assert "lesson-0" in [c["id"] for c in chunks]


def test_retrieve_fetches_a_pool_and_reranks_to_top_k(monkeypatch):
    pool = _chunks()

    class _FakeConn:
        def close(self):
            pass

    monkeypatch.setattr(rag, "_connect", lambda: _FakeConn())
    monkeypatch.setattr(rag, "embed_texts", lambda texts: [[0.1] * 768])
    seen: dict = {}

    def _fake_vector_search(conn, embedding, k, standard_id, domain):
        seen["k"] = k
        return list(pool)

    monkeypatch.setattr(rag, "_vector_search", _fake_vector_search)
    chunks, meta = rag.retrieve(
        "What is the concrete cover for a beam?"
    )
    assert seen["k"] == rag.RETRIEVE_K  # the pool, not the final k
    assert meta["retrieval"] == "vector"
    assert meta["rerank"] == "hybrid"
    assert len(chunks) == 5
    assert chunks[0]["id"] == "cover-0"
