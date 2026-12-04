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
    assert "Latest change: Span is now 8 (was 6)" in block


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
