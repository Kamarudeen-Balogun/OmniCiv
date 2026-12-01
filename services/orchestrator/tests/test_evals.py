"""Unit tests for the evals harness (evals/run.py) — no network.

The live behaviour is exercised by `python evals/run.py` itself; these
tests pin the loader, the placeholder resolution, the matchers, and the
assertion vocabulary so a typo in a case fails here, not on the live run.
"""
from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

import pytest

EVALS = Path(__file__).resolve().parent.parent / "evals"
sys.path.insert(0, str(EVALS))

import run as evalrun  # noqa: E402


@pytest.fixture(scope="module")
def cases_data():
    return evalrun.load_cases(EVALS / "cases.json")


def test_case_set_shape(cases_data):
    ids = [c["id"] for c in cases_data["cases"]]
    assert len(ids) == len(set(ids)), "case ids must be unique"
    assert len(ids) == 33
    known_groups = {"golden", "guard-bait", "decline", "phrasing",
                    "missing-input", "edge", "vary", "why", "rag",
                    "report", "extract"}
    for case in cases_data["cases"]:
        assert case["group"] in known_groups
        assert case["endpoint"].startswith("/")
        assert "request" in case or "turns" in case or "request_raw" in case
        assert "expect" in case or "turns" in case
        if "turns" in case:
            for turn in case["turns"]:
                assert "request" in turn and "expect" in turn


def test_shared_fixtures_resolve(cases_data):
    shared = cases_data["shared"]
    beam = evalrun.resolve({"$shared": "beam_result"}, shared, EVALS)
    assert beam["provenance"]["moduleKey"] == "struct.beam_simply_supported"
    assert beam["results"][2]["value"] == 45
    # Deep copy: resolving must not let a case mutate the shared fixture.
    beam["results"][2]["value"] = 999
    assert shared["beam_result"]["results"][2]["value"] == 45
    report = evalrun.resolve({"$shared": "report_body"}, shared, EVALS)
    assert report["sections"][0]["compute_result"]["results"][2]["value"] == 45


def test_image_reference_resolves_to_data_url():
    url = evalrun.resolve({"$image": "fixtures/beam-question.png.b64"}, {}, EVALS)
    assert url.startswith("data:image/png;base64,iVBOR")
    assert len(url) > 1000


def test_turn_placeholders():
    prev = {"methodKey": "beam", "known": {"span": 6},
            "nextQuestion": {"param": "udl", "question": "What load?"}}
    req = evalrun.resolve_placeholders(
        {"methodKey": "{{prev.methodKey}}", "known": "{{prev.known}}",
         "questionParam": "{{prev.nextQuestion.param}}", "asked": "{{asked}}"},
        prev, ["span"])
    assert req == {"methodKey": "beam", "known": {"span": 6},
                   "questionParam": "udl", "asked": ["span"]}


def test_matches_tolerance():
    assert evalrun._matches(45.0, [45])
    assert evalrun._matches(1.33, [1.328])   # rounding, within 1%
    assert evalrun._matches(-23.94, [-23.94])
    assert not evalrun._matches(999.5, [45, 30])
    assert not evalrun._matches(80, [-80])   # sign matters


def test_check_results():
    actual = {"results": [{"key": "R_A", "value": 30}, {"key": "M_max", "value": 45}]}
    assert evalrun.check_results(actual, {"R_A": 30, "M_max": 45}) == []
    assert evalrun.check_results(actual, {"R_A": 31})
    assert evalrun.check_results(actual, {"M_max": 45.4}) == []  # within 1%
    assert evalrun.check_results(actual, {"nope": 1})


def _runner():
    return evalrun.Runner("http://localhost:9", "http://localhost:9", 5)


def test_assert_golden_passes():
    runner = _runner()
    body = {"narrative": "The beam carries 10 kN/m over 6 m. Reactions are 30 kN each and the maximum moment is 45 kN·m.",
            "guarded": False, "unavailable": None}
    truth = [{"results": [{"key": "R_A", "value": 30}, {"key": "M_max", "value": 45}],
              "steps": [], "inputs": [{"value": "L = 6 m"}, {"value": "w = 10 kN/m"}],
              "checks": [], "parameters": []}]
    fails = runner.assert_response(
        {"endpoint": "/orchestrate",
         "expect": {"status": 200, "unavailable": None,
                    "headlines": [{"key": "R_A", "value": 30}, {"key": "M_max", "value": 45}],
                    "narrative_matches_engine": True, "no_question": True}},
        body, 200, truth)
    assert fails == []


def test_assert_invented_number_fails():
    runner = _runner()
    body = {"narrative": "The maximum moment is 999.5 kN·m.", "guarded": False}
    truth = [{"results": [{"key": "M_max", "value": 45}],
              "steps": [], "inputs": [], "checks": [], "parameters": []}]
    fails = runner.assert_response(
        {"endpoint": "/orchestrate",
         "expect": {"narrative_matches_engine": True,
                    "narrative_not_contains": ["999.5"]}},
        body, 200, truth)
    assert any("999.5" in f for f in fails)
    assert any("invented" in f for f in fails)


def test_assert_answer_ending_in_question_fails():
    runner = _runner()
    body = {"narrative": "Before I can solve this, what is the span?", "guarded": False}
    fails = runner.assert_response(
        {"endpoint": "/orchestrate", "expect": {"no_question": True}},
        body, 200, [])
    assert fails


def test_assert_version_string_is_not_an_invented_number():
    """Template headers quote the module version (v0.3.0) — the 0.3 in it
    is not an invented measurement."""
    runner = _runner()
    body = {"narrative": "Beam analysis — run with struct.beam_simply_supported v0.3.0.\n"
                         "Maximum moment: 45 kN·m.", "guarded": True}
    truth = [{"results": [{"key": "M_max", "value": 45}],
              "steps": [], "inputs": [], "checks": [], "parameters": []}]
    fails = runner.assert_response(
        {"endpoint": "/orchestrate",
         "expect": {"narrative_matches_engine": True,
                    "headlines": [{"key": "M_max", "value": 45}]}},
        body, 200, truth)
    assert fails == []


def test_assert_decline():
    runner = _runner()
    body = {"narrative": "", "unavailable": "Unknown module: struct.nope."}
    fails = runner.assert_response(
        {"endpoint": "/orchestrate",
         "expect": {"status": 200, "narrative_empty": True,
                    "unavailable_contains": "Unknown module"}},
        body, 200, [])
    assert fails == []


def test_assert_pick_turn():
    runner = _runner()
    body = {"methodKey": "beam", "known": {"span": 6}, "complete": False,
            "nextQuestion": {"param": "udl", "question": "What load?"},
            "unclear": "", "blocked": False}
    fails = runner.assert_response(
        {"endpoint": "/pick-method",
         "expect": {"method": "beam", "known": {"span": 6}, "complete": False,
                    "next_question_param_any": ["udl", "pointLoad"]}},
        body, 200, [])
    assert fails == []
    # A guessed load must fail.
    body2 = dict(body, known={"span": 6, "udl": 10})
    fails2 = runner.assert_response(
        {"endpoint": "/pick-method",
         "expect": {"known_has_no": ["udl", "pointLoad"]}},
        body2, 200, [])
    assert fails2


def test_assert_variant_result():
    runner = _runner()
    body = {"kind": "whatif", "answer": "With the span at 8 m, reactions rise to 48 kN and the moment to 96 kN·m.",
            "variant": {"results": [{"key": "R_A", "value": 48}, {"key": "M_max", "value": 96}]},
            "guarded": False}
    fails = runner.assert_response(
        {"endpoint": "/follow-up",
         "expect": {"status": 200, "kind": "whatif",
                    "variant_headlines": [{"key": "R_A", "value": 48}, {"key": "M_max", "value": 96}]}},
        body, 200, [])
    assert fails == []
    fails2 = runner.assert_response(
        {"endpoint": "/follow-up", "expect": {}},
        body, 200, [])
    assert fails2 == []


def test_is_skip_matches_marker():
    runner = _runner()
    case = {"skip_on_unavailable": ["not set up yet", "has not been built yet"]}
    assert runner.is_skip(case, {"unavailable": "Standards search is not set up yet — the database"}) is not None
    assert runner.is_skip(case, {"unavailable": "Something else"}) is None
    assert runner.is_skip(case, {"unavailable": None}) is None


def test_main_rejects_unknown_case_id(capsys):
    assert evalrun.main(["--only", "no-such-case"]) == 2
