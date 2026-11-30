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
