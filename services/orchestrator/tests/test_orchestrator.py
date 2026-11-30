"""Tests for the orchestrator: guard, fallback chain, decline paths.

The LLM and the engine are both mocked — these tests prove the
orchestrator's own logic: it narrates only engine numbers, falls back to
the template when no provider is configured or the draft invents a
number, and declines rather than guesses when the engine can't run.
"""
from __future__ import annotations

import os
import sys

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from src import guard, llm, main

client = TestClient(main.app)

BEAM_RESULT = {
    "title": "Beam analysis: reactions, SFD, BMD & deflection",
    "summary": "Simply-supported beam, UDL 10 kN/m over 6 m.",
    "status": "ok",
    "inputs": [
        {"label": "Span", "value": "L = 6 m"},
        {"label": "UDL", "value": "w = 10 kN/m"},
    ],
    "results": [
        {"key": "R_A", "label": "Reaction at A", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "R_B", "label": "Reaction at B", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "M_max", "label": "Maximum moment", "value": 45, "unit": "kN·m", "classification": "result"},
        {"key": "V_max", "label": "Maximum shear", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "delta_max", "label": "Maximum deflection", "value": 0.791, "unit": "mm", "classification": "result"},
    ],
    "assumptions": ["Linear elastic behaviour.", "Self-weight included in the UDL."],
    "steps": [
        {"label": "Reaction at A", "expression": "R_A = wL/2", "substituted": "R_A = 10 × 6 / 2",
         "value": 30, "unit": "kN", "citation": "Ghilani, ch. 5"},
        {"label": "Maximum moment", "expression": "M_max = wL²/8", "substituted": "M_max = 10 × 6² / 8",
         "value": 45, "unit": "kN·m", "citation": "Ghilani, ch. 5"},
    ],
    "checks": [{"name": "Equilibrium ΣFy = 0", "passed": True, "detail": "30 + 30 = 60 kN."}],
    "provenance": {
        "moduleKey": "struct.beam_simply_supported",
        "moduleVersion": "0.3.0",
        "formulaId": "beam_reactions",
        "standard": "Ghilani, Elementary Structural Analysis",
    },
}


def _clean_llm(monkeypatch):
    """LLM returns a narrative that only uses engine numbers."""
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            "The beam carries a 10 kN/m load over 6 m. Reactions are 30 kN at "
            "each support, the maximum moment is 45 kN·m, and deflection is "
            "0.791 mm. The equilibrium check passes.",
        ),
    )


def test_guard_allows_engine_numbers():
    text = "Reactions are 30 kN at each support, maximum moment 45 kN·m."
    assert guard.check_narrative(text, BEAM_RESULT) == []


def test_guard_flags_invented_number():
    text = "Reactions are 30 kN and the beam would need 99.9 kN of steel."
    assert 99.9 in guard.check_narrative(text, BEAM_RESULT)


def test_guard_allows_small_counts_and_years():
    text = "In 2026, step 2 of 3 checks the section."
    assert guard.check_narrative(text, BEAM_RESULT) == []


def test_template_narrative_contains_engine_values():
    text = guard.template_narrative(BEAM_RESULT)
    assert "30 kN" in text and "45 kN·m" in text and "0.791 mm" in text
    assert "Ghilani" in text
    assert "no language model" in text


def test_orchestrate_narrate_clean(monkeypatch):
    _clean_llm(monkeypatch)
    res = client.post(
        "/orchestrate",
        json={"goal": "Explain this beam result.", "compute_result": BEAM_RESULT},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["selected"] == "struct.beam_simply_supported"
    assert body["compute_calls"] == [{"module_key": "struct.beam_simply_supported", "status": "reused"}]
    assert body["narrated_by"]["provider"] == "groq"
    assert body["guarded"] is False
    assert "30 kN" in body["narrative"]
    assert any("Ghilani" in c for c in body["citations"])


def test_orchestrate_rejects_invented_number(monkeypatch):
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        lambda messages: ("gemini", "gemini-3.5-flash-lite", "The beam needs 99.9 kN of steel."),
    )
    res = client.post(
        "/orchestrate",
        json={"goal": "Explain this beam result.", "compute_result": BEAM_RESULT},
    )
    body = res.json()
    assert body["guarded"] is True
    assert body["narrated_by"]["provider"] == "template"
    assert "99.9" not in body["narrative"]
    assert "45 kN·m" in body["narrative"]


def test_orchestrate_template_when_no_provider(monkeypatch):
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        lambda messages: (_ for _ in ()).throw(llm.AllProvidersFailed("none configured")),
    )
    res = client.post(
        "/orchestrate",
        json={"goal": "Explain this beam result.", "compute_result": BEAM_RESULT},
    )
    body = res.json()
    assert body["narrated_by"]["provider"] == "template"
    assert "45 kN·m" in body["narrative"]


def test_orchestrate_refuses_result_without_provenance():
    bad = dict(BEAM_RESULT, provenance={})
    res = client.post("/orchestrate", json={"goal": "Explain.", "compute_result": bad})
    body = res.json()
    assert body["narrative"] == ""
    assert body["unavailable"] is not None


def test_orchestrate_unknown_module_declines(monkeypatch):
    monkeypatch.setattr(main.compute_client, "list_modules", lambda: [{"key": "struct.beam_simply_supported"}])
    res = client.post(
        "/orchestrate",
        json={"goal": "Run it.", "module_key": "struct.nope", "inputs": {}},
    )
    body = res.json()
    assert body["narrative"] == ""
    assert "Unknown module" in body["unavailable"]


def test_orchestrate_engine_down_declines(monkeypatch):
    monkeypatch.setattr(main.compute_client, "list_modules", lambda: [{"key": "struct.beam_simply_supported"}])
    monkeypatch.setattr(
        main.compute_client, "compute",
        lambda *a, **k: (_ for _ in ()).throw(main.compute_client.EngineUnreachable("down")),
    )
    res = client.post(
        "/orchestrate",
        json={"goal": "Run it.", "module_key": "struct.beam_simply_supported", "inputs": {"span": 6}},
    )
    body = res.json()
    assert body["narrative"] == ""
    assert body["unavailable"] is not None


def test_fallback_chain_tries_next_provider(monkeypatch):
    calls = []

    def fake_complete(provider, messages):
        calls.append(provider["name"])
        if provider["name"] == "groq":
            raise RuntimeError("groq down")
        return "ok"

    monkeypatch.setattr(llm, "_complete_one", fake_complete)
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini")
    provider, model, text = llm.complete_with_fallback([{"role": "user", "content": "hi"}])
    assert provider == "gemini"
    assert calls == ["groq", "gemini"]


def test_no_keys_means_no_providers(monkeypatch):
    for env in ("GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY", "ZAI_API_KEY"):
        monkeypatch.delenv(env, raising=False)
    assert llm.configured_providers() == []
    with pytest.raises(llm.AllProvidersFailed):
        llm.complete_with_fallback([{"role": "user", "content": "hi"}])


def test_litellm_model_names():
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    assert llm._litellm_model(by_name["groq"], "openai/gpt-oss-120b") == "groq/openai/gpt-oss-120b"
    assert llm._litellm_model(by_name["gemini"], "gemini-3.5-flash-lite") == "gemini/gemini-3.5-flash-lite"
    assert llm._litellm_model(by_name["openrouter"], "openai/gpt-oss-120b") == "openrouter/openai/gpt-oss-120b"
    assert llm._litellm_model(by_name["nvidia"], "meta/llama-3.3-70b-instruct") == "nvidia_nim/meta/llama-3.3-70b-instruct"
    assert llm._litellm_model(by_name["zai"], "glm-4.7-flash") == "zhipu/glm-4.7-flash"
    # An override that already carries the prefix is used as-is.
    assert llm._litellm_model(by_name["groq"], "groq/llama-3.3-70b-versatile") == "groq/llama-3.3-70b-versatile"


def test_zai_provider_configured(monkeypatch):
    for env in ("GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY"):
        monkeypatch.delenv(env, raising=False)
    monkeypatch.setenv("ZAI_API_KEY", "test-zai")
    providers = llm.configured_providers()
    assert providers == [{"name": "zai", "model": "glm-4.7-flash"}]
    assert llm.PROVIDERS[-1]["name"] == "zai"  # fifth fallback, after NVIDIA


def test_health_lists_providers_without_secrets(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "secret-should-not-appear")
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "secret-should-not-appear" not in res.text
    assert any(p["name"] == "groq" for p in body["providers"])


# --- Vision extraction ("Solve from a photo") -------------------------------

BEAM_METHODS = [
    {
        "key": "struct.beam_simply_supported",
        "name": "Simply-supported beam",
        "parameters": [
            {"name": "span", "unit": "m"},
            {"name": "udl", "unit": "kN/m"},
            {"name": "pointLoad", "unit": "kN"},
        ],
    }
]

TINY_PNG = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)

CLEAN_EXTRACTION = {
    "methodKey": "struct.beam_simply_supported",
    "parameters": [
        {"name": "span", "value": 8, "unit": "m"},
        {"name": "udl", "value": 10, "unit": "kN/m"},
        {"name": "pointLoad", "value": 40, "unit": "kN"},
    ],
    "assumptions": ["Simply-supported beam, pin + roller."],
    "unclear": [],
    "missing": [],
}


def _clean_vision(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_vision",
        lambda messages: (
            "gemini",
            "gemini-3.5-flash-lite",
            '{"methodKey": "struct.beam_simply_supported", "parameters": '
            '[{"name": "span", "value": 8, "unit": "m"}, '
            '{"name": "udl", "value": 10, "unit": "kN/m"}, '
            '{"name": "pointLoad", "value": 40, "unit": "kN"}], '
            '"assumptions": ["Simply-supported beam, pin + roller."], '
            '"unclear": [], "missing": []}',
        ),
    )


def test_extract_clean(monkeypatch):
    _clean_vision(monkeypatch)
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    assert res.status_code == 200
    body = res.json()
    assert body["unavailable"] is None
    assert body["extracted_by"]["provider"] == "gemini"
    assert body["extraction"] == CLEAN_EXTRACTION


def test_extract_unknown_method_becomes_unknown(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_vision",
        lambda messages: (
            "zai",
            "glm-4.6v-flash",
            '{"methodKey": "struct.nope", "parameters": [], '
            '"assumptions": [], "unclear": ["Cannot tell what this is."], '
            '"missing": ["span"]}',
        ),
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["extraction"]["methodKey"] == "unknown"
    assert body["extraction"]["missing"] == ["span"]
    # The missing parameter is reported, never filled with a guessed number.
    assert body["extraction"]["parameters"] == []


def test_extract_rejects_bad_image():
    res = client.post(
        "/extract", json={"image": "data:text/plain;base64,aGk=", "methods": BEAM_METHODS}
    )
    body = res.json()
    assert body["extraction"] is None
    assert body["unavailable"] is not None


def test_extract_rejects_no_methods():
    res = client.post("/extract", json={"image": TINY_PNG, "methods": []})
    assert res.json()["extraction"] is None


def test_extract_bad_json_declines(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_vision",
        lambda messages: ("gemini", "gemini-3.5-flash-lite", "not json at all"),
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["extraction"] is None
    assert "couldn't be read" in body["unavailable"]


def test_extract_no_vision_provider_declines(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_vision",
        lambda messages: (_ for _ in ()).throw(llm.AllProvidersFailed("none configured")),
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["extraction"] is None
    assert body["unavailable"] is not None


def test_vision_fallback_gemini_then_zai(monkeypatch):
    calls = []

    def fake_complete(provider, messages, model_override=None):
        calls.append(provider["name"])
        if provider["name"] == "gemini":
            raise RuntimeError("gemini down")
        return "ok"

    monkeypatch.setattr(llm, "_complete_one", fake_complete)
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini")
    monkeypatch.setenv("ZAI_API_KEY", "test-zai")
    provider, model, text = llm.complete_vision([{"role": "user", "content": "hi"}])
    assert provider == "zai"
    assert model == "glm-4.6v-flash"
    assert calls == ["gemini", "zai"]


def test_vision_no_keys_means_no_vision(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("ZAI_API_KEY", raising=False)
    with pytest.raises(llm.AllProvidersFailed):
        llm.complete_vision([{"role": "user", "content": "hi"}])


# --- Stress-test fixes (2026-11-30 live run, 15/15 pass, 4 weaknesses) ------

FRAME_RESULT = {
    # Engine-raw shape: snake_case provenance, no title, `parameters` givens.
    "status": "ok",
    "results": [
        {"key": "R_Ay", "label": "Reaction at A (vertical)", "value": 30, "unit": "kN", "classification": "result"},
        {"key": "M_max", "label": "Maximum moment", "value": -23.94, "unit": "kN·m", "classification": "result"},
    ],
    "parameters": [
        {"symbol": "E", "name": "Elastic modulus", "value": "200", "unit": "GPa", "role": "given"},
        {"symbol": "A", "name": "Cross-section area", "value": "0.08", "unit": "m²", "role": "given"},
        {"symbol": "I", "name": "Second moment of area", "value": "0.001", "unit": "m⁴", "role": "given"},
        {"symbol": "G", "name": "Shear modulus", "value": "76.9", "unit": "GPa", "role": "given"},
        {"symbol": "R_A", "name": "Reaction at A", "value": "(0, 30)", "unit": "kN", "role": "derived"},
    ],
    "steps": [
        {
            "label": "Section A–B",
            "expression": "E, A, I",
            "substituted": "E = 200 GPa, A = 0.08 m², I = 0.001 m⁴ (L = 3 m)",
            "value": 0.001,
            "unit": "m⁴",
            "citation": "Blueprints steel profile database — EN 1993",
        },
    ],
    "checks": [],
    "assumptions": ["Planar rigid-jointed frame."],
    "provenance": {
        "module_key": "struct.frame_2d",
        "module_version": "0.1.0",
        "formula_id": "frame_direct_stiffness",
        "standard_citation": None,
    },
}


def test_guard_allows_engine_parameter_values():
    # The frame case: a draft that mentions the given section properties
    # (A = 0.08, I = 0.001) must not be rejected as invented — the engine
    # reported them. The shear modulus G = 76.9 appears ONLY in `parameters`
    # (nowhere in steps or results), so this test fails without the fix.
    text = "The 3 m columns use a section with A = 0.08 m², I = 0.001 m⁴ and G = 76.9 GPa."
    assert guard.check_narrative(text, FRAME_RESULT) == []
    assert 0.08 in guard.allowed_numbers(FRAME_RESULT)
    assert 0.001 in guard.allowed_numbers(FRAME_RESULT)
    assert 76.9 in guard.allowed_numbers(FRAME_RESULT)


def test_guard_still_flags_truly_invented_number():
    text = "The frame needs 99.9 kN of steel."
    assert 99.9 in guard.check_narrative(text, FRAME_RESULT)


def test_normalise_snake_case_provenance():
    result = main._normalise_result(dict(FRAME_RESULT), "struct.frame_2d")
    prov = result["provenance"]
    assert prov["moduleKey"] == "struct.frame_2d"
    assert prov["moduleVersion"] == "0.1.0"
    assert prov["formulaId"] == "frame_direct_stiffness"
    assert prov["standard"] == ""
    # A real title from the module key — no more "Analysis — run with  v."
    assert result["title"] == "Frame 2D"


def test_template_header_in_compute_mode():
    result = main._normalise_result(dict(FRAME_RESULT), "struct.frame_2d")
    text = guard.template_narrative(result)
    assert text.startswith("Frame 2D — run with struct.frame_2d v0.1.0.")
    assert "— run with  v." not in text


def test_rejected_numbers_returned_for_diagnosis(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: ("groq", "openai/gpt-oss-120b", "The beam needs 99.9 kN of steel."),
    )
    res = client.post(
        "/orchestrate",
        json={"goal": "Explain this beam result.", "compute_result": BEAM_RESULT},
    )
    body = res.json()
    assert body["guarded"] is True
    assert 99.9 in body["rejected_numbers"]


def test_system_prompt_forbids_questions():
    from src import prompts

    system = prompts.load_system_prompt()
    assert "Never ask a question back" in system
    assert "A question instead of a narrative is a failure" in system
    user = prompts.build_user_message(BEAM_RESULT, "Explain this result.")
    assert "Do not answer with a question" in user
