"""Tests for thread memory in the classifier + thread summaries.

The LLM is mocked throughout: these tests prove the orchestrator's own
logic — the decided-facts block reaches the classifier's prompt, and a
summary never carries a number (digit sentences are dropped in code,
with the deterministic brief as the fallback).
"""
from __future__ import annotations

import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src import followup, pick, structured, summary


# ── the decided-facts block ─────────────────────────────────────────────

def test_format_thread_memory_renders_decided_facts():
    block = structured.format_thread_memory({
        "methodKey": "rc-beam-flexure",
        "methodName": "RC beam — flexural analysis & design",
        "code": "BS8110",
        "region": "Nigeria",
        "decisions": [{"kind": "choice", "text": "Chose pad footing over raft."}],
        "summary": "Solved a beam, then asked about shear.",
        "variations": [
            {"changedKey": "span", "label": "Span", "oldValue": 6, "newValue": 8}
        ],
    })
    assert "Decided method: RC beam" in block
    assert "Design code: BS8110" in block
    assert "Chose pad footing over raft." in block
    assert "Thread so far:" in block
    assert "Changes tried in this thread, in order:" in block
    assert "1. Span: 6 → 8" in block


def test_format_thread_memory_renders_the_full_trail_in_order():
    # The live failure (2026-12-04): only the latest variation reached
    # the model, so the first variation was unrecallable. The block now
    # carries the whole trail, in order, with the headline after each
    # change.
    block = structured.format_thread_memory({
        "methodKey": "rc-beam-flexure",
        "code": "BS8110",
        "variations": [
            {"changedKey": "As", "label": "Tension steel As", "oldValue": 1500,
             "newValue": 1600,
             "headline": [{"key": "M_Rd", "value": 245.1, "unit": "kN·m"}]},
            {"changedKey": "d", "label": "Effective depth", "oldValue": 450,
             "newValue": 500,
             "headline": [{"key": "M_Rd", "value": 261.4, "unit": "kN·m"}]},
            {"changedKey": "As", "label": "Tension steel As", "oldValue": 1600,
             "newValue": 1800,
             "headline": [{"key": "M_Rd", "value": 275.9, "unit": "kN·m"}]},
        ],
    })
    assert "1. Tension steel As: 1500 → 1600 — M_Rd 245.1 kN·m" in block
    assert "2. Effective depth: 450 → 500 — M_Rd 261.4 kN·m" in block
    assert "3. Tension steel As: 1600 → 1800 — M_Rd 275.9 kN·m" in block
    assert block.index("1500 → 1600") < block.index("450 → 500") < block.index("1600 → 1800")


def test_format_thread_memory_caps_a_long_trail_but_keeps_the_first():
    variations = [
        {"changedKey": "As", "label": "Tension steel As", "oldValue": 1000 + i,
         "newValue": 1100 + i, "headline": []}
        for i in range(14)
    ]
    block = structured.format_thread_memory({"variations": variations})
    assert "1. Tension steel As: 1000 → 1100" in block
    assert "14. Tension steel As: 1013 → 1113" in block
    assert "and 2 more changes" in block
    # The middle entries are the ones dropped, never the first.
    assert "7. Tension steel As: 1006 → 1106" not in block


def test_variation_numbers_collects_the_trail():
    numbers = structured.variation_numbers({
        "variations": [
            {"changedKey": "As", "oldValue": 1500, "newValue": 1600,
             "headline": [{"key": "M_Rd", "value": 245.1, "unit": "kN·m"}]},
            {"changedKey": "d", "oldValue": 450, "newValue": 500,
             "headline": [{"key": "M_Rd", "value": 261.4, "unit": "kN·m"}]},
        ],
    })
    assert numbers == [1500.0, 1600.0, 245.1, 450.0, 500.0, 261.4]
    assert structured.variation_numbers({}) == []
    assert structured.variation_numbers(None) == []


def test_format_thread_memory_empty_when_nothing_decided():
    assert structured.format_thread_memory({}) == ""
    assert structured.format_thread_memory(None) == ""


def test_followup_classify_receives_the_memory_block(monkeypatch):
    seen: dict = {}

    def _fake(messages):
        seen["user"] = messages[1]["content"]
        return (
            "groq", "m",
            '{"kind": "whatif", "change": {"key": "span", "value": 8}, '
            '"methodKey": null, "reason": "varies the span"}',
        )

    monkeypatch.setattr("src.llm.complete_with_fallback", _fake)
    out, _ = followup.classify(
        "what if the span were 8 m?",
        ["Maximum moment: 45 kN·m"],
        [{"key": "span", "label": "Span", "value": 6}],
        methods=[{"key": "rc-beam-shear", "name": "RC beam — shear analysis & design", "blurb": "Shear."}],
        current_method_key="rc-beam-flexure",
        thread_memory={
            "methodKey": "rc-beam-flexure",
            "methodName": "RC beam — flexural analysis & design",
            "code": "BS8110",
            "decisions": [],
        },
    )
    assert out["kind"] == "whatif"
    assert "Decided method: RC beam" in seen["user"]
    assert "Design code: BS8110" in seen["user"]


def test_pick_classify_receives_the_memory_block(monkeypatch):
    seen: dict = {}

    def _fake(messages):
        seen["user"] = messages[1]["content"]
        return (
            "groq", "m",
            '{"methodKey": "rc-beam-flexure", "known": {}, '
            '"reason": "fits the decided method", "choice": null}',
        )

    monkeypatch.setattr("src.llm.complete_with_fallback", _fake)
    found = pick.classify(
        "size the beam",
        [{
            "key": "rc-beam-flexure",
            "name": "RC beam — flexural analysis & design",
            "blurb": "Beam.",
            "parameters": [{"name": "span", "label": "Span", "unit": "m", "required": True}],
        }],
        thread_memory={
            "methodKey": "rc-beam-flexure",
            "methodName": "RC beam — flexural analysis & design",
            "code": "BS8110",
            "decisions": [{"kind": "switch", "text": "Switched to flexure."}],
        },
    )
    assert found["methodKey"] == "rc-beam-flexure"
    assert "Decided method: RC beam" in seen["user"]
    assert "Switched to flexure." in seen["user"]


# ── recalling the variation trail, in code ─────────────────────────────

def _trail_memory():
    return {
        "methodKey": "rc-beam-flexure",
        "methodName": "RC beam — flexural analysis & design",
        "code": "BS8110",
        "variations": [
            {"changedKey": "As", "label": "Tension steel As", "oldValue": 1500,
             "newValue": 1600,
             "headline": [{"key": "M_Rd", "value": 245.1, "unit": "kN·m"}]},
            {"changedKey": "d", "label": "Effective depth", "oldValue": 450,
             "newValue": 500,
             "headline": [{"key": "M_Rd", "value": 261.4, "unit": "kN·m"}]},
            {"changedKey": "As", "label": "Tension steel As", "oldValue": 1600,
             "newValue": 1800,
             "headline": [{"key": "M_Rd", "value": 275.9, "unit": "kN·m"}]},
        ],
    }


def test_recall_variations_answers_the_live_question():
    # The exact live failure (2026-12-04): after a reload, "What was
    # the first variation I asked about?" got "not present in the stored
    # result". The record answers it, with no model call.
    answer = followup.recall_variations(
        "What was the first variation I asked about?", _trail_memory()
    )
    assert answer is not None
    assert "first variation" in answer
    assert "Tension steel As" in answer
    assert "1500" in answer and "1600" in answer
    assert "245.1" in answer
    assert "not present in the stored result" not in answer


def test_recall_variations_second_last_and_list():
    memory = _trail_memory()
    second = followup.recall_variations("What was the second variation?", memory)
    assert second is not None and "Effective depth" in second and "450" in second
    last = followup.recall_variations("What was the latest variation?", memory)
    assert last is not None and "latest variation" in last and "1800" in last
    listed = followup.recall_variations("What variations did I try?", memory)
    assert listed is not None
    assert "3 variations were tried" in listed
    assert listed.index("1500") < listed.index("450") < listed.index("1800")
    changed = followup.recall_variations("What did I change?", memory)
    assert changed is not None and "3 variations" in changed


def test_recall_variations_out_of_range_is_honest():
    answer = followup.recall_variations(
        "What was the fifth variation?", _trail_memory()
    )
    assert answer is not None
    assert "Only 3 variations" in answer
    assert "no fifth one" in answer


def test_recall_variations_none_recorded_says_so():
    answer = followup.recall_variations(
        "What was the first variation I asked about?",
        {"methodKey": "rc-beam-flexure", "variations": []},
    )
    assert answer is not None
    assert "No variation has been recorded" in answer


def test_recall_variations_ignores_whatif_and_unrelated_questions():
    memory = _trail_memory()
    assert followup.recall_variations("What if the steel were 1600?", memory) is None
    assert followup.recall_variations("Why is M_Rd what it is?", memory) is None
    assert followup.recall_variations("What was the first variation?", None) is None


# ── summaries ───────────────────────────────────────────────────────────

def test_brief_from_memory_is_deterministic_and_number_free():
    brief = summary.brief_from_memory({
        "methodKey": "rc-beam-flexure",
        "methodName": "RC beam — flexural analysis & design",
        "code": "BS8110",
        "decisions": [{"kind": "choice", "text": "Chose pad footing over raft."}],
    })
    assert "RC beam" in brief
    assert "BS8110" in brief
    assert "Chose pad footing over raft." in brief
    # The code name carries digits (BS8110) — that is a name, not a
    # measurement. What the brief must never carry is a value.
    assert "45" not in brief
    assert summary.brief_from_memory({}) == "Nothing decided yet in this thread."


def test_brief_from_memory_names_the_variation_trail():
    brief = summary.brief_from_memory({
        "methodKey": "rc-beam-flexure",
        "methodName": "RC beam — flexural analysis & design",
        "code": "BS8110",
        "decisions": [],
        "variations": [
            {"changedKey": "As", "label": "Tension steel As", "oldValue": 1500, "newValue": 1600},
            {"changedKey": "d", "label": "Effective depth", "oldValue": 450, "newValue": 500},
        ],
    })
    assert "Varied: Tension steel As, then Effective depth" in brief
    # Names only — the values live in the record, never in the brief.
    assert "1500" not in brief and "1600" not in brief


def test_summarise_thread_feeds_variation_labels_to_the_model(monkeypatch):
    seen: dict = {}

    def _fake(messages):
        seen["user"] = messages[1]["content"]
        return "groq", "m", "The thread varied the steel, then the depth."

    monkeypatch.setattr("src.llm.complete_with_fallback", _fake)
    text, _ = summary.summarise_thread(
        {
            "methodKey": "rc-beam-flexure",
            "code": "BS8110",
            "decisions": [],
            "variations": [
                {"changedKey": "As", "label": "Tension steel As", "oldValue": 1500, "newValue": 1600},
                {"changedKey": "d", "label": "Effective depth", "oldValue": 450, "newValue": 500},
            ],
        },
        ["what was the first variation?"],
    )
    assert "steel" in text and "depth" in text
    assert "Variations tried, in order" in seen["user"]
    assert "Tension steel As" in seen["user"]
    assert "Effective depth" in seen["user"]
    # The summary's input carries labels only — no variation value.
    assert "1500" not in seen["user"] and "1600" not in seen["user"]


def test_summarise_thread_returns_the_model_summary(monkeypatch):
    monkeypatch.setattr(
        "src.llm.complete_with_fallback",
        lambda messages: (
            "groq", "m",
            "The thread solved a beam in flexure, then asked about shear.",
        ),
    )
    text, by = summary.summarise_thread(
        {"methodKey": "rc-beam-flexure", "code": "BS8110", "decisions": []},
        ["what if the span were longer?"],
    )
    assert "beam in flexure" in text
    assert by["provider"] == "groq"


def test_summarise_thread_drops_digit_sentences(monkeypatch):
    monkeypatch.setattr(
        "src.llm.complete_with_fallback",
        lambda messages: (
            "groq", "m",
            "The thread solved a beam in flexure. The moment was 45 kN·m. "
            "Then it asked about shear.",
        ),
    )
    text, _ = summary.summarise_thread(
        {"methodKey": "rc-beam-flexure", "code": "BS8110", "decisions": []}, []
    )
    assert "45" not in text
    assert "flexure" in text
    assert "shear" in text


def test_summarise_thread_falls_back_to_the_brief(monkeypatch):
    def _bad(messages):
        return "groq", "m", "The span was 6 m and the load 10 kN/m."

    monkeypatch.setattr("src.llm.complete_with_fallback", _bad)
    text, _ = summary.summarise_thread(
        {
            "methodKey": "rc-beam-flexure",
            "methodName": "RC beam — flexural analysis & design",
            "code": "BS8110",
            "decisions": [],
        },
        [],
    )
    assert "RC beam" in text
    # The model's measurement sentences are gone; the code name (a name,
    # not a value) may stay.
    assert "6 m" not in text
    assert "10 kN/m" not in text


def test_summarise_thread_falls_back_when_no_provider(monkeypatch):
    from src import llm

    def _fail(messages):
        raise llm.AllProvidersFailed("No language provider is configured.")

    monkeypatch.setattr("src.llm.complete_with_fallback", _fail)
    text, by = summary.summarise_thread(
        {"methodKey": "rc-beam-flexure", "code": "BS8110", "decisions": []}, []
    )
    assert text  # a usable summary, never an exception
    assert by["provider"] == "none"


# ── the replay: the live failure, through the real endpoint ─────────────

from fastapi.testclient import TestClient  # noqa: E402

from src import main  # noqa: E402

_client = TestClient(main.app)

# The stored result the live session varied: RC beam flexure, BS 8110,
# As 1500 → M_Rd 231.261 kN·m. The follow-up endpoint needs provenance
# and a headline; the rest of the trace is the stored result itself.
_FLEXURE_RESULT = {
    "title": "RC beam in flexure (BS 8110-1 §3.4.4)",
    "summary": "RC beam in flexure, b 300 mm, d 450 mm.",
    "status": "ok",
    "inputs": [
        {"label": "Width b", "value": "b = 300 mm"},
        {"label": "Effective depth d", "value": "d = 450 mm"},
        {"label": "Tension steel As", "value": "As = 1500 mm²"},
    ],
    "results": [
        {"key": "M_Rd", "symbol": "M_Rd", "label": "Moment resistance",
         "value": 231.261, "unit": "kN·m", "classification": "result"},
        {"key": "x", "symbol": "x", "label": "Neutral axis depth",
         "value": 217.958, "unit": "mm", "classification": "result"},
    ],
    "assumptions": ["BS 8110-1 §3.4.4."],
    "steps": [
        {"label": "Moment resistance", "expression": "M_Rd = 0.87 f_y A_s z",
         "substituted": "M_Rd = 0.87 × 460 × 1500 × 351.919 / 1e6",
         "value": 231.261, "unit": "kN·m", "citation": "BS 8110-1 §3.4.4"},
    ],
    "checks": [],
    "provenance": {
        "moduleKey": "struct.rc_beam_flexure",
        "moduleVersion": "0.3.0",
        "formulaId": "rc_beam_flexure",
        "standard": "BS 8110-1 §3.4.4",
    },
}


def test_replay_first_variation_recallable_after_reload(monkeypatch):
    """The replay of the live failure (2026-12-04, item-7 re-check):
    a 13-turn what-if session, reloaded, then "What was the first
    variation I asked about?" — the model answered "details of a prior
    variation that are not present in the stored result". The endpoint
    now answers from the stored thread memory, in code: the LLM is
    rigged to fail the test if it is ever called."""
    from src import llm

    def _must_not_be_called(messages):
        raise AssertionError("recall must be answered in code, not by the model")

    monkeypatch.setattr("src.llm.complete_with_fallback", _must_not_be_called)
    res = _client.post("/follow-up", json={
        "question": "What was the first variation I asked about?",
        "compute_result": _FLEXURE_RESULT,
        "input_payload": {"b": 300, "d": 450, "As": 1500},
        "varyable": [
            {"key": "As", "label": "Tension steel As", "value": 1500},
            {"key": "d", "label": "Effective depth", "value": 450},
        ],
        "thread_memory": _trail_memory(),
    })
    body = res.json()
    assert body["kind"] == "explain"
    assert body["answered_by"]["provider"] == "code"
    assert "Tension steel As" in body["answer"]
    assert "1500" in body["answer"] and "1600" in body["answer"]
    assert "245.1" in body["answer"]
    assert "not present in the stored result" not in body["answer"]


def test_replay_explain_narration_may_quote_the_trail(monkeypatch):
    """A why/how question that touches the trail ("why did the moment
    go up after I changed the steel?") reaches the narration with the
    trail in front of it — and the guard allows the trail's own numbers,
    so a draft quoting them is not rejected as invented."""
    seen: dict = {}

    def _fake(messages):
        seen["user"] = messages[1]["content"]
        return (
            "groq", "m",
            "After the steel changed from 1500 to 1600, the moment "
            "capacity rose to 245.1 kN·m.",
        )

    monkeypatch.setattr("src.llm.complete_with_fallback", _fake)
    res = _client.post("/follow-up", json={
        "question": "Why did the moment go up after I changed the steel?",
        "compute_result": _FLEXURE_RESULT,
        "input_payload": {"b": 300, "d": 450, "As": 1500},
        "varyable": [
            {"key": "As", "label": "Tension steel As", "value": 1500},
            {"key": "d", "label": "Effective depth", "value": 450},
        ],
        "thread_memory": _trail_memory(),
    })
    body = res.json()
    assert body["kind"] == "explain"
    assert body["guarded"] is False
    assert "245.1" in body["answer"]
    assert "Changes tried in this thread, in order:" in seen["user"]
    assert "1. Tension steel As: 1500 → 1600" in seen["user"]
