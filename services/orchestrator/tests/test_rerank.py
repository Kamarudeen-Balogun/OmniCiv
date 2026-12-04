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
    assert method == "flashrank"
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
    assert meta["rerank"] == "flashrank"
    assert len(chunks) == 5
    assert chunks[0]["id"] == "cover-0"
