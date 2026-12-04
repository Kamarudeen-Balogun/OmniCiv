"""Conciseness (owner 2026-12-04): chat replies are short and point at the
full material, never dump it inline.

The worked result panels stay complete — every number traceable is the
platform's rule. What is trimmed is the chat's TALKING around the work:
follow-up explain / what-if answers, standards answers, narrations.
Each trimmed reply is brief AND carries a pointer to the full material
(the worked result, the full clause, the full report) — the pointers
live in the web render and are pinned by chat-conciseness-smoke.mts.

These tests pin the prompt half: every narration prompt carries an
explicit brevity bound, and the deterministic short path
(template_simple_summary) really is short. The LLM's compliance with
the bound is proven live post-deploy (re-run the four representative
questions in the HANDOVER); the bound itself is pinned here so a later
prompt edit cannot silently drop it.

No LLM, no engine, no network in this file.
"""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src import followup, guard, prompts, rag, report  # noqa: E402

BEAM_RESULT = {
    "title": "RC beam flexure",
    "summary": "Simply-supported beam, M_Rd 238.216 kN·m.",
    "status": "ok",
    "inputs": [{"label": "Span", "value": "L = 6 m"}],
    "results": [
        {
            "key": "M_Rd",
            "symbol": "M_{Rd}",
            "value": 238.216,
            "unit": "kN·m",
            "classification": "result",
        },
    ],
    "steps": [
        {
            "label": "Design moment of resistance",
            "substituted": "M = 644.0 kN x 0.3699 m",
            "value": 238.216,
            "unit": "kN·m",
            "citation": "BS 8110-1 §3.4.4.1",
        },
    ],
    "checks": [],
    "assumptions": [],
    "provenance": {
        "moduleKey": "struct.rc_beam_flexure",
        "moduleVersion": "1",
        "standard": "BS 8110-1:1997",
    },
}

VARIANT = {
    **BEAM_RESULT,
    "results": [
        {
            "key": "M_Rd",
            "symbol": "M_{Rd}",
            "value": 310.5,
            "unit": "kN·m",
            "classification": "result",
        },
    ],
}

CHANGE = {"key": "As", "label": "Tension steel area", "oldValue": 1470, "newValue": 2000}

CHUNKS = [
    {
        "content": "BS 8110-1 Table 3.25: minimum steel 0.13% of the gross area.",
        "metadata": {
            "standard_code": "BS 8110-1",
            "title": "Minimum steel",
            "href": "/knowledge/bs-8110-1",
        },
    },
]


def test_system_prompt_has_brevity_rule():
    text = " ".join(prompts.load_system_prompt().split())
    assert "as few words as the answer needs" in text
    assert "Never restate the whole result" in text


def test_explain_prompt_bound():
    msg = prompts.build_user_message(BEAM_RESULT, "Why is the moment so high?", explain=True)
    assert "one short paragraph" in msg
    assert "Do not restate the headline numbers the user already sees" in msg


def test_whatif_prompt_bound():
    msg = followup.build_comparison_message(BEAM_RESULT, VARIANT, CHANGE, "What if As were 2000?")
    assert "a few short sentences" in msg
    assert "no restating of results that did not change" in msg


def test_standards_prompt_bound():
    msg = rag.build_rag_message("What does BS 8110 say about minimum steel?", CHUNKS)
    assert "no more than 3-6 sentences" in msg
    assert "only what the question asks" in msg


def test_report_prompt_bound():
    msg = report.build_report_message(
        "Test report", "Test project", "Draft",
        [{**BEAM_RESULT, "label": "RC beam flexure"}],
    )
    assert "one short paragraph per section" in msg
    assert "No more than that" in msg


def test_simple_summary_is_short():
    text = guard.template_simple_summary(BEAM_RESULT)
    assert len(text.split()) < 60, text
