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

from src import extract, guard, llm, main, rag, router, transcribe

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


def test_guard_allows_module_version_numbers():
    # A draft quoting the template header's module version ("run with …
    # v0.3.0") must NOT be rejected as inventing 0.3 / 0.1.
    text = (
        "Beam analysis — run with struct.beam_simply_supported v0.3.0. "
        "Reactions are 30 kN at each support, maximum moment 45 kN·m."
    )
    assert guard.check_narrative(text, BEAM_RESULT) == []
    assert 0.3 not in guard.check_narrative(text, BEAM_RESULT)
    text_v01 = "Frame check with struct.frame_2d v0.1.0. Reactions are 30 kN."
    assert guard.check_narrative(text_v01, BEAM_RESULT) == []
    assert 0.1 not in guard.check_narrative(text_v01, BEAM_RESULT)


def test_guard_version_carveout_still_flags_invented_numbers():
    text = "Run with struct.beam_simply_supported v0.3.0. It needs 99.9 kN of steel."
    bad = guard.check_narrative(text, BEAM_RESULT)
    assert 99.9 in bad
    assert 0.3 not in bad


def test_guard_rag_texts_allows_module_version_numbers():
    text = "From struct.beam_simply_supported v0.3.0: the moment is 45 kN·m."
    assert guard.check_narrative_texts(text, ["maximum moment 45 kN·m"]) == []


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
    assert llm._litellm_model(by_name["zai"], "glm-4.7-flash") == "openai/glm-4.7-flash"
    # An override that already carries the prefix is used as-is.
    assert llm._litellm_model(by_name["groq"], "groq/llama-3.3-70b-versatile") == "groq/llama-3.3-70b-versatile"


def test_zai_provider_configured(monkeypatch):
    for env in ("GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY"):
        monkeypatch.delenv(env, raising=False)
    monkeypatch.setenv("ZAI_API_KEY", "test-zai")
    providers = llm.configured_providers()
    assert providers == [{"name": "zai", "model": "glm-4.7-flash"}]
    assert llm.PROVIDERS[-1]["name"] == "zai"  # fifth fallback, after NVIDIA


class _FakeCompletion:
    """Stand-in for a litellm.completion reply."""

    def __init__(self, text: str):
        self.choices = [type("C", (), {"message": type("M", (), {"content": text})()})()]


def _record_completion(monkeypatch):
    """Replace litellm.completion with a recorder; returns (calls, fake)."""
    calls: list[dict] = []

    def fake(**kwargs):
        calls.append(kwargs)
        return _FakeCompletion("ok")

    monkeypatch.setattr(llm.litellm, "completion", fake)
    return calls


def test_gemini_call_omits_temperature(monkeypatch):
    # Gemini via LiteLLM rejects `temperature` for gemini-3.5-flash-lite
    # (live failure 2026-12-01: UnsupportedParamsError) — it must never
    # be sent to that provider, text or vision.
    calls = _record_completion(monkeypatch)
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini")
    assert llm._complete_one(by_name["gemini"], [{"role": "user", "content": "hi"}]) == "ok"
    assert "temperature" not in calls[0]
    assert calls[0]["model"] == "gemini/gemini-3.5-flash-lite"


def test_other_providers_keep_temperature(monkeypatch):
    calls = _record_completion(monkeypatch)
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    assert llm._complete_one(by_name["groq"], [{"role": "user", "content": "hi"}]) == "ok"
    assert calls[0]["temperature"] == 0.2


def test_zai_routes_via_openai_compatible(monkeypatch):
    # LiteLLM 1.111.1 has no "zhipu" provider, so the Z.ai lane must go
    # through the generic OpenAI provider with api_base — the model id
    # Z.ai sees is the bare id.
    calls = _record_completion(monkeypatch)
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    monkeypatch.setenv("ZAI_API_KEY", "test-zai")
    assert llm._complete_one(by_name["zai"], [{"role": "user", "content": "hi"}]) == "ok"
    assert calls[0]["model"] == "openai/glm-4.7-flash"
    assert calls[0]["api_base"] == "https://api.z.ai/api/paas/v4"


def test_rate_limit_retries_same_provider_once(monkeypatch):
    # A 429 is transient — the provider gets one more chance after a
    # short wait before the fallback chain moves on (live 2026-12-04:
    # a 429 on the lanes failed the whole call at once, and a follow-up
    # whose classifier failed that way came back unread).
    monkeypatch.setattr(llm, "_RATE_LIMIT_RETRY_DELAY_S", 0)
    calls = {"n": 0}

    class RateLimitError(Exception):
        pass

    def flaky(**kwargs):
        calls["n"] += 1
        if calls["n"] == 1:
            raise RateLimitError("429 Too Many Requests")
        return _FakeCompletion("ok")

    monkeypatch.setattr(llm.litellm, "completion", flaky)
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    provider, model, text = llm.complete_with_fallback(
        [{"role": "user", "content": "hi"}]
    )
    assert (provider, model, text) == ("groq", "openai/gpt-oss-120b", "ok")
    assert calls["n"] == 2


def test_non_rate_limit_failure_does_not_retry(monkeypatch):
    # A bad request will not heal by waiting — no retry, straight to
    # the next provider (and the failure when no provider is left).
    monkeypatch.setattr(llm, "_RATE_LIMIT_RETRY_DELAY_S", 0)
    calls = {"n": 0}

    def bad(**kwargs):
        calls["n"] += 1
        raise ValueError("bad request: unsupported parameter")

    monkeypatch.setattr(llm.litellm, "completion", bad)
    by_name = {p["name"]: p for p in llm.PROVIDERS}
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    with pytest.raises(llm.AllProvidersFailed):
        llm._complete_with_rate_limit_retry(by_name["groq"], [{"role": "user", "content": "hi"}])
    assert calls["n"] == 1


def test_zai_vision_model_routes(monkeypatch):
    # Vision via Z.ai: glm-4.6v-flash (a real Z.ai vision model id) over
    # the same OpenAI-compatible route, with no temperature problem.
    for env in ("GROQ_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY", "NVIDIA_API_KEY"):
        monkeypatch.delenv(env, raising=False)
    monkeypatch.setenv("ZAI_API_KEY", "test-zai")
    calls = _record_completion(monkeypatch)
    provider, model, text = llm.complete_vision([{"role": "user", "content": "photo"}])
    assert (provider, model, text) == ("zai", "glm-4.6v-flash", "ok")
    assert calls[0]["model"] == "openai/glm-4.6v-flash"
    assert calls[0]["api_base"] == "https://api.z.ai/api/paas/v4"


def test_extract_failure_hides_provider_internals(monkeypatch):
    # A vision failure must never show raw provider errors (model names,
    # LiteLLM exception classes) to the user — plain message only.
    monkeypatch.setattr(
        llm, "complete_vision",
        lambda messages: (_ for _ in ()).throw(
            llm.AllProvidersFailed(
                "All vision providers failed: gemini: litellm.UnsupportedParamsError: "
                "gemini does not support parameters: ['temperature']; zai: "
                "litellm.BadRequestError: LLM Provider NOT provided"
            )
        ),
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    assert res.status_code == 200
    body = res.json()
    assert body["extraction"] is None
    assert "couldn't be read" in body["unavailable"]
    for leaked in ("litellm", "UnsupportedParamsError", "BadRequestError", "zhipu", "temperature"):
        assert leaked not in body["unavailable"]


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
        "moduleKey": "struct.beam_simply_supported",
        "parameters": [
            {"name": "span", "unit": "m"},
            {"name": "udl", "unit": "kN/m"},
            {"name": "pointLoad", "unit": "kN"},
        ],
    }
]

# The live-catalog route for the beam question: the catalog slug and
# the photo key name the same method differently, joined by moduleKey.
BEAM_ROUTED = [
    {
        "key": "beam-simply-supported",
        "name": "Simply-supported beam",
        "blurb": "Simply-supported beam analysis.",
        "href": "/analyses/new?method=beam-simply-supported",
        "moduleKey": "struct.beam_simply_supported",
        "score": 0.9,
    },
]

WALL_ROUTED = [
    {
        "key": "retaining-wall-stability",
        "name": "Retaining wall stability",
        "blurb": "Retaining wall stability check.",
        "href": "/analyses/new?method=retaining-wall-stability",
        "moduleKey": "struct.retaining_wall",
        "score": 0.85,
    },
]

BEAM_TRANSCRIPTION = (
    "Simply supported beam. Span 8 m. UDL 10 kN/m. Point load 40 kN."
)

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


def _scripted_vision(monkeypatch, replies):
    """complete_vision answers each call with the next reply in order.

    The photo flow makes two vision calls (transcribe, then extract),
    so a fixed single reply would answer the transcription with
    extraction JSON. Returns the list of message payloads received.
    """
    calls = []
    it = iter(replies)

    def fake(messages):
        calls.append(messages)
        return next(it)

    monkeypatch.setattr(llm, "complete_vision", fake)
    return calls


def _mock_route(monkeypatch, routed, retrieval="vector"):
    """Route the transcribed text to a fixed live-catalog shortlist —
    no DB, no embeddings. The route index itself is covered by
    test_router.py and the live evals."""
    monkeypatch.setattr(
        router,
        "retrieve_methods",
        lambda question, k=5: (
            routed,
            {
                "retrieval": retrieval,
                "top_score": 0.9,
                "second_score": 0.5,
                "margin": 0.4,
                "confident": True,
            },
        ),
    )


def _clean_vision(monkeypatch):
    _mock_route(monkeypatch, BEAM_ROUTED)
    return _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", BEAM_TRANSCRIPTION),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "struct.beam_simply_supported", "parameters": '
                '[{"name": "span", "value": 8, "unit": "m"}, '
                '{"name": "udl", "value": 10, "unit": "kN/m"}, '
                '{"name": "pointLoad", "value": 40, "unit": "kN"}], '
                '"assumptions": ["Simply-supported beam, pin + roller."], '
                '"unclear": [], "missing": []}',
            ),
        ],
    )


def test_extract_clean(monkeypatch):
    _clean_vision(monkeypatch)
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    assert res.status_code == 200
    body = res.json()
    assert body["unavailable"] is None
    assert body["extracted_by"]["provider"] == "gemini"
    assert body["extraction"] == CLEAN_EXTRACTION
    assert body["route_only"] is False
    assert body["routed_method"] is None


def test_extract_unknown_method_becomes_unknown(monkeypatch):
    _mock_route(monkeypatch, BEAM_ROUTED)
    _scripted_vision(
        monkeypatch,
        [
            ("zai", "glm-4.6v-flash", "Some beam with a span."),
            (
                "zai",
                "glm-4.6v-flash",
                '{"methodKey": "struct.nope", "parameters": [], '
                '"assumptions": [], "unclear": ["Cannot tell what this is."], '
                '"missing": ["span"]}',
            ),
        ],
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
    _mock_route(monkeypatch, BEAM_ROUTED)
    _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", BEAM_TRANSCRIPTION),
            ("gemini", "gemini-3.5-flash-lite", "not json at all"),
        ],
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


def _extract_user_text(call_messages):
    """The text part of a vision call's user message."""
    for m in call_messages:
        if m.get("role") == "user":
            for part in m.get("content") or []:
                if isinstance(part, dict) and part.get("type") == "text":
                    return part.get("text", "")
    return ""


THREE_SPECS = BEAM_METHODS + [
    {
        "key": "rc-beam-flexure",
        "name": "RC beam flexure",
        "moduleKey": "struct.rc_beam_flexure",
        "parameters": [{"name": "b", "unit": "mm"}],
    },
    {
        "key": "manning",
        "name": "Manning",
        "moduleKey": "hyd.manning",
        "parameters": [{"name": "n", "unit": ""}],
    },
]


def test_extract_vocabulary_is_the_routed_top_k(monkeypatch):
    # The caller sends 3 specs; the live route shortlists 2 (a spec'd
    # beam + a spec-less wall). Only those 2 reach the vision model —
    # the old shape sent all 16 specs, which the 12-cap rejected.
    _mock_route(monkeypatch, BEAM_ROUTED + WALL_ROUTED)
    calls = _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", BEAM_TRANSCRIPTION),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "struct.beam_simply_supported", "parameters": '
                '[{"name": "span", "value": 8, "unit": "m"}], '
                '"assumptions": [], "unclear": [], "missing": []}',
            ),
        ],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": THREE_SPECS})
    assert res.json()["extraction"]["methodKey"] == "struct.beam_simply_supported"
    assert len(calls) == 2
    vocab_text = _extract_user_text(calls[1])
    assert "struct.beam_simply_supported" in vocab_text
    assert "retaining-wall-stability" in vocab_text
    assert "rc-beam-flexure" not in vocab_text
    assert "manning" not in vocab_text


def test_extract_route_only_for_catalog_method_without_spec(monkeypatch):
    # The photo routes to a live method the chat has no bulk-form spec
    # for: the extraction names it with no parameters, and the response
    # carries the wizard link instead of a form.
    _mock_route(monkeypatch, WALL_ROUTED)
    _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", "Retaining wall, height 3 m."),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "retaining-wall-stability", "parameters": [], '
                '"assumptions": [], "unclear": [], "missing": ["height"]}',
            ),
        ],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["unavailable"] is None
    assert body["extraction"]["methodKey"] == "retaining-wall-stability"
    assert body["extraction"]["parameters"] == []
    assert body["route_only"] is True
    assert body["routed_method"] == {
        "key": "retaining-wall-stability",
        "name": "Retaining wall stability",
        "href": "/analyses/new?method=retaining-wall-stability",
        "moduleKey": "struct.retaining_wall",
    }


def test_extract_too_many_methods_is_honest():
    # The old cap rejected 16 specs with "No supported methods were
    # given" — the message blamed an empty list for a too-long one.
    # The cap now guards the extraction vocabulary (40); the two
    # failures say different things.
    many = [
        {"key": f"m{i}", "name": f"Method {i}", "parameters": []}
        for i in range(41)
    ]
    res = client.post("/extract", json={"image": TINY_PNG, "methods": many})
    body = res.json()
    assert body["extraction"] is None
    assert "Too many" in body["unavailable"]
    assert "No supported methods" not in body["unavailable"]


def test_extract_falls_back_to_caller_specs_when_routing_unavailable(monkeypatch):
    # The route index is unreachable (DB down): the photo still extracts
    # against the caller specs instead of dying — the old path's
    # behaviour, kept as the fallback.
    monkeypatch.setattr(
        router,
        "retrieve_methods",
        lambda question, k=5: (_ for _ in ()).throw(
            rag.RetrievalFailed("The method routes could not be searched: db down")
        ),
    )
    calls = _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", BEAM_TRANSCRIPTION),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "struct.beam_simply_supported", "parameters": '
                '[{"name": "span", "value": 8, "unit": "m"}], '
                '"assumptions": [], "unclear": [], "missing": []}',
            ),
        ],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["unavailable"] is None
    assert body["extraction"]["methodKey"] == "struct.beam_simply_supported"
    assert body["route_only"] is False
    vocab_text = _extract_user_text(calls[1])
    assert "struct.beam_simply_supported" in vocab_text


def test_extract_no_readable_text_returns_unknown_without_second_call(monkeypatch):
    # A photo with no readable text: one vision call (the transcription),
    # an "unknown" extraction, and no wasted extraction call.
    _mock_route(monkeypatch, BEAM_ROUTED)
    calls = _scripted_vision(
        monkeypatch,
        [("gemini", "gemini-3.5-flash-lite", "NONE")],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert len(calls) == 1
    assert body["unavailable"] is None
    assert body["extraction"]["methodKey"] == "unknown"
    assert body["extraction"]["unclear"] == ["The photo shows no readable text."]


def test_extract_catalog_fallback_uses_caller_specs(monkeypatch):
    # No route index built yet: retrieve_methods returns the whole
    # catalog unscored. That is not a shortlist, so the photo falls
    # back to the caller specs instead of routing on sort order.
    _mock_route(monkeypatch, BEAM_ROUTED + WALL_ROUTED, retrieval="catalog")
    calls = _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", BEAM_TRANSCRIPTION),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "struct.beam_simply_supported", "parameters": '
                '[{"name": "span", "value": 8, "unit": "m"}], '
                '"assumptions": [], "unclear": [], "missing": []}',
            ),
        ],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": BEAM_METHODS})
    body = res.json()
    assert body["extraction"]["methodKey"] == "struct.beam_simply_supported"
    assert body["route_only"] is False
    vocab_text = _extract_user_text(calls[1])
    assert "struct.beam_simply_supported" in vocab_text
    assert "retaining-wall-stability" not in vocab_text


def test_build_extract_vocabulary_joins_by_module_key():
    # Catalog slug and photo key differ ("beam" vs
    # "beam-simply-supported") — the join is the moduleKey, and the
    # vocabulary keeps the photo key so the confirm form still works.
    routed = [
        {
            "key": "beam-simply-supported",
            "name": "Simply-supported beam",
            "href": "/analyses/new?method=beam-simply-supported",
            "moduleKey": "struct.beam_simply_supported",
            "score": 0.9,
        },
    ]
    specs = [
        {
            "key": "beam",
            "name": "Simply-supported beam",
            "moduleKey": "struct.beam_simply_supported",
            "parameters": [{"name": "span", "unit": "m"}],
        }
    ]
    vocab = extract.build_extract_vocabulary(routed, specs)
    assert len(vocab) == 1
    assert vocab[0]["key"] == "beam"
    assert vocab[0]["parameters"] == [{"name": "span", "unit": "m"}]
    assert vocab[0]["has_spec"] is True
    assert vocab[0]["catalogKey"] == "beam-simply-supported"


def test_build_extract_vocabulary_no_spec_gets_empty_parameters():
    routed = [
        {
            "key": "retaining-wall-stability",
            "name": "Retaining wall stability",
            "href": "/analyses/new?method=retaining-wall-stability",
            "moduleKey": "struct.retaining_wall",
            "score": 0.85,
        },
    ]
    vocab = extract.build_extract_vocabulary(routed, BEAM_METHODS)
    assert len(vocab) == 1
    assert vocab[0]["key"] == "retaining-wall-stability"
    assert vocab[0]["parameters"] == []
    assert vocab[0]["has_spec"] is False


def test_build_extract_vocabulary_key_fallback_when_no_module_key():
    # Older callers send specs without moduleKey: a photo key equal to
    # the catalog slug is the same method.
    routed = [
        {
            "key": "rc-beam-flexure",
            "name": "RC beam flexure",
            "href": "/analyses/new?method=rc-beam-flexure",
            "moduleKey": "struct.rc_beam_flexure",
            "score": 0.9,
        },
    ]
    specs = [
        {
            "key": "rc-beam-flexure",
            "name": "RC beam flexure",
            "parameters": [{"name": "b", "unit": "mm"}],
        }
    ]
    vocab = extract.build_extract_vocabulary(routed, specs)
    assert vocab[0]["key"] == "rc-beam-flexure"
    assert vocab[0]["has_spec"] is True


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


# --- Method picker ("describe the problem in plain words") ------------------

PICK_METHODS = [
    {
        "key": "beam",
        "name": "Simply-supported beam",
        "blurb": "Reactions, shear & moment diagrams, deflection.",
        "parameters": [
            {"name": "span", "label": "Span L", "unit": "m", "required": True},
            {"name": "udl", "label": "Uniform load w", "unit": "kN/m", "required": False},
            {"name": "pointLoad", "label": "Point load P", "unit": "kN", "required": False},
        ],
        # A beam needs a load — a uniform load or a point load — before it can
        # be solved, even though neither one alone is required.
        "needsOneOf": [["udl", "pointLoad"]],
    }
]


def test_pick_classifies_and_extracts(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "beam", "known": {"span": 6}, '
            '"reason": "A span with a load is a beam problem."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={"problem": "size a beam for a 6 m span carrying a wall", "methods": PICK_METHODS},
    )
    body = res.json()
    assert body["unavailable"] is None
    assert body["methodKey"] == "beam"
    assert body["known"] == {"span": 6}
    # Span is known, but the beam still needs a load (needsOneOf) — the
    # bulk form lists both load options as missing instead of asking one
    # question; no next question comes back.
    assert body["complete"] is False
    assert body["nextQuestion"] is None
    assert [m["param"] for m in body["missing"]] == ["udl", "pointLoad"]
    assert body["groups"] == [["udl", "pointLoad"]]


def test_pick_unknown_when_no_method_fits(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "unknown", "known": {}, '
            '"reason": "This is about soil settlement, which is not listed."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={"problem": "how much will this clay settle", "methods": PICK_METHODS},
    )
    body = res.json()
    assert body["methodKey"] == "unknown"
    assert body["complete"] is False
    assert "settle" in body["reason"]


def test_pick_never_guesses_a_missing_value(monkeypatch):
    # The description states no span: the classifier must not invent one.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "beam", "known": {}, "reason": "A beam problem."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={"problem": "size a beam carrying a wall", "methods": PICK_METHODS},
    )
    body = res.json()
    assert body["methodKey"] == "beam"
    assert body["known"] == {}
    assert body["complete"] is False
    # Nothing is guessed — every missing parameter is listed for the bulk
    # form, and no single question comes back.
    assert body["nextQuestion"] is None
    assert [m["param"] for m in body["missing"]] == ["span", "udl", "pointLoad"]


def test_pick_answer_parses_words_and_asks_next(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"value": 8, "unclear": "", '
            '"nextQuestion": {"param": "udl", "question": "What is the uniform load in kN/m?"}, '
            '"complete": false}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "size a beam carrying a wall",
            "methods": PICK_METHODS,
            "methodKey": "beam",
            "known": {},
            "questionParam": "span",
            "answer": "eight metres",
        },
    )
    body = res.json()
    assert body["known"] == {"span": 8}
    assert body["complete"] is False
    # A clear answer updates the missing list — the bulk form, not a next
    # question. The model's own nextQuestion in the reply is ignored.
    assert body["nextQuestion"] is None
    assert [m["param"] for m in body["missing"]] == ["udl", "pointLoad"]


def test_pick_unclear_answer_reasks(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"value": null, "unclear": "The answer gives no number.", '
            '"nextQuestion": {"param": "span", "question": "What is the span in metres?"}, '
            '"complete": false}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "size a beam carrying a wall",
            "methods": PICK_METHODS,
            "methodKey": "beam",
            "known": {},
            "questionParam": "span",
            "answer": "not sure, fairly long",
        },
    )
    body = res.json()
    assert body["known"] == {}
    assert body["complete"] is False
    assert body["nextQuestion"]["param"] == "span"
    assert body["unclear"] != ""


def test_pick_none_moves_to_next_load_option(monkeypatch):
    # "No uniform load" must move the picker to the point load — not loop on
    # the UDL, and not record a 0 as if the beam had a load.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"value": 0, "unclear": "", '
            '"nextQuestion": {"param": "pointLoad", "question": "What is the point load in kN?"}, '
            '"complete": false}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "size a beam for a 6 m span",
            "methods": PICK_METHODS,
            "methodKey": "beam",
            "known": {"span": 6},
            "questionParam": "udl",
            "answer": "none",
            "asked": ["udl"],
        },
    )
    body = res.json()
    assert body["known"] == {"span": 6}
    assert body["complete"] is False
    # "none" for the UDL leaves only the point load missing.
    assert body["nextQuestion"] is None
    assert [m["param"] for m in body["missing"]] == ["pointLoad"]


def test_pick_blocked_when_no_load_at_all(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"value": 0, "unclear": "", "nextQuestion": null, "complete": false}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "size a beam for a 6 m span",
            "methods": PICK_METHODS,
            "methodKey": "beam",
            "known": {"span": 6},
            "questionParam": "pointLoad",
            "answer": "none",
            "asked": ["udl", "pointLoad"],
        },
    )
    body = res.json()
    assert body["complete"] is False
    assert body["blocked"] is True
    assert "at least one" in body["unclear"]


def test_pick_empty_problem_declines():
    res = client.post("/pick-method", json={"problem": "   ", "methods": PICK_METHODS})
    assert res.json()["unavailable"] is not None


def test_pick_no_provider_declines(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (_ for _ in ()).throw(llm.AllProvidersFailed("none configured")),
    )
    res = client.post(
        "/pick-method",
        json={"problem": "size a beam for a 6 m span", "methods": PICK_METHODS},
    )
    body = res.json()
    assert body["unavailable"] is not None
    assert body["methodKey"] is None


# --- Bulk form + choice flow (2026-12-03) ------------------------------------

PICK_FOOTING_METHODS = [
    {
        "key": "pad-footing",
        "name": "Pad footing design",
        "blurb": "Square pad footing sized from the column load and bearing pressure (BS 8110).",
        "family": "foundation",
        "code": "BS8110",
        "parameters": [
            {"name": "N_Ed", "label": "Column load N_Ed", "unit": "kN", "required": True},
            {"name": "q_allow", "label": "Allowable bearing pressure q_allow", "unit": "kPa", "required": True},
            {"name": "bc", "label": "Column width b_c", "unit": "mm", "required": True},
            {"name": "d", "label": "Effective depth d", "unit": "mm", "required": True},
            {"name": "fck", "label": "Concrete f_cu", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 25},
            {"name": "fyk", "label": "Steel f_y", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 460},
        ],
    },
    {
        "key": "strip-footing",
        "name": "Strip footing design",
        "blurb": "Continuous wall footing per 1 m run (BS 8110).",
        "family": "foundation",
        "code": "BS8110",
        "parameters": [
            {"name": "N_Ed", "label": "Wall line load N_Ed", "unit": "kN/m", "required": True},
            {"name": "q_allow", "label": "Allowable bearing pressure q_allow", "unit": "kPa", "required": True},
            {"name": "t", "label": "Wall thickness t", "unit": "mm", "required": True},
            {"name": "d", "label": "Effective depth d", "unit": "mm", "required": True},
            {"name": "fck", "label": "Concrete f_cu", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 25},
            {"name": "fyk", "label": "Steel f_y", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 460},
        ],
    },
    {
        "key": "raft-foundation",
        "name": "Raft foundation design",
        "blurb": "Rigid raft under the whole building (BS 8110).",
        "family": "foundation",
        "code": "BS8110",
        "parameters": [
            {"name": "N_total", "label": "Total load N_total", "unit": "kN", "required": True},
            {"name": "q_allow", "label": "Allowable bearing pressure q_allow", "unit": "kPa", "required": True},
            {"name": "fck", "label": "Concrete f_cu", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 25},
            {"name": "fyk", "label": "Steel f_y", "unit": "MPa", "required": True, "codeDefault": True, "defaultValue": 460},
        ],
    },
    {
        "key": "pile-capacity",
        "name": "Axial pile capacity (single pile)",
        "blurb": "Single pile in clay or sand (BS 8004).",
        "family": "foundation",
        "code": "BS8004",
        "parameters": [
            {"name": "D", "label": "Pile diameter D", "unit": "m", "required": True},
            {"name": "L", "label": "Pile length L", "unit": "m", "required": True},
        ],
    },
]

PICK_FOUNDATION_FAMILY = [
    {
        "id": "foundation",
        "question": "What type of footing are you working on?",
        "factors": [
            {"name": "q_allow", "label": "Soil bearing capacity", "unit": "kPa", "param": "q_allow"},
            {"name": "soil_type", "label": "Soil type", "unit": ""},
            {"name": "water_table", "label": "Water table", "unit": ""},
        ],
        "options": [
            {"methodKey": "pad-footing", "fits": "A single column on firm soil with light to moderate loads.", "keywords": ["pad", "isolated", "single column", "pad footing"]},
            {"methodKey": "strip-footing", "fits": "A wall, or a row of close columns, carrying a line load.", "keywords": ["strip", "wall footing", "continuous footing", "wall"]},
            {"methodKey": "raft-foundation", "fits": "Weak soil, heavy loads, or columns so close their pads would overlap.", "keywords": ["raft", "mat foundation", "raft foundation"]},
            {"methodKey": "pile-capacity", "fits": "A deep foundation — only when the soil cannot carry a footing at all.", "keywords": ["pile", "piled", "deep foundation", "bored pile"]},
        ],
    }
]


def test_pick_foundation_without_type_returns_choice(monkeypatch):
    # "Design a foundation for a normal 1 storey building" names no footing
    # type — the orchestrator asks which type, with a recommendation
    # grounded in what was stated, instead of silently picking pad.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": null, "known": {}, "choice": {"family": "foundation", '
            '"recommended": "pad-footing", "reasons": {"pad-footing": "A 1-storey building has light loads, so a pad footing fits."}}}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "Design a foundation for a normal 1 storey building",
            "methods": PICK_FOOTING_METHODS,
            "families": PICK_FOUNDATION_FAMILY,
            "code": "BS8110",
            "region": "Nigeria",
        },
    )
    body = res.json()
    assert body["methodKey"] is None
    assert body["complete"] is False
    choice = body["choice"]
    assert choice["family"] == "foundation"
    assert choice["question"] == "What type of footing are you working on?"
    assert [o["methodKey"] for o in choice["options"]] == [
        "pad-footing",
        "strip-footing",
        "raft-foundation",
        "pile-capacity",
    ]
    recommended = [o for o in choice["options"] if o["recommended"]]
    assert [o["methodKey"] for o in recommended] == ["pad-footing"]
    assert "1-storey" in recommended[0]["reason"]
    assert [f["name"] for f in choice["factors"]] == ["q_allow", "soil_type", "water_table"]
    # The assumed values come from the user's code (BS 8110 for Nigeria),
    # not a generic default — and the code/region ride the response. No
    # assumed values yet: they are per-method, computed once a type is
    # picked (f_cu 25 / f_y 460 for whichever footing is chosen).
    assert body["code"] == "BS8110"
    assert body["region"] == "Nigeria"
    assert body["assumed"] == {}


def test_pick_foundation_naming_pad_goes_direct(monkeypatch):
    # The type IS stated — no choice, straight to the bulk form.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "pad-footing", "known": {"N_Ed": 70, "q_allow": 120}, '
            '"reason": "A pad footing for a single column."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "Design a pad footing for a 70 kN column on 120 kPa soil",
            "methods": PICK_FOOTING_METHODS,
            "families": PICK_FOUNDATION_FAMILY,
            "code": "BS8110",
            "region": "Nigeria",
        },
    )
    body = res.json()
    assert body["methodKey"] == "pad-footing"
    assert body["choice"] is None
    assert body["known"] == {"N_Ed": 70, "q_allow": 120}
    assert [m["param"] for m in body["missing"]] == ["bc", "d"]
    assert body["assumed"] == {"fck": 25, "fyk": 460}


def test_pick_silent_footing_default_becomes_choice(monkeypatch):
    # The model picked pad footing but the problem never names a type —
    # the keyword check overrides the silent default with a choice.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "pad-footing", "known": {}, "reason": "A footing problem."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "Design a foundation for a normal 1 storey building",
            "methods": PICK_FOOTING_METHODS,
            "families": PICK_FOUNDATION_FAMILY,
            "code": "BS8110",
            "region": "Nigeria",
        },
    )
    body = res.json()
    assert body["methodKey"] is None
    assert body["choice"] is not None
    assert body["choice"]["family"] == "foundation"
    # No recommendation was grounded in the problem, so none is claimed.
    assert not any(o["recommended"] for o in body["choice"]["options"])


def test_pick_never_invents_user_assumptions(monkeypatch):
    # The guard, not a fix: a chat that never mentions soil must show no
    # soil assumption anywhere — the response carries no assumptions field
    # at all, and no soil-related key in known.
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            '{"methodKey": "pad-footing", "known": {"N_Ed": 70}, "reason": "A footing problem."}',
        ),
    )
    res = client.post(
        "/pick-method",
        json={
            "problem": "Design a pad footing for a 70 kN column",
            "methods": PICK_FOOTING_METHODS,
            "families": PICK_FOUNDATION_FAMILY,
            "code": "BS8110",
            "region": "Nigeria",
        },
    )
    body = res.json()
    assert "assumptions" not in body
    assert not any("soil" in k.lower() for k in body["known"])
    assert not any("soil" in m["param"].lower() for m in body["missing"])
    from src import pick

    assert "Never state an assumption the user did not state" in pick.CLASSIFY_PROMPT


def test_pick_methods_text_uses_code_labels():
    # fck under BS 8110 is f_cu — the question text must say so, not fck.
    from src import pick

    text = pick._methods_text(PICK_FOOTING_METHODS)
    assert "Concrete f_cu, MPa" in text
    assert "fck (MPa" not in text


def test_pick_method_cap_raised_for_footing_vocabulary():
    # 15 methods (the full chat vocabulary with the footing family) are
    # accepted — the old 12-method cap must not refuse them. More than 40
    # are refused. 40 is the interim fallback ceiling (the caller passes
    # the live catalog when no route index exists yet); the retrieval
    # path passes only the top-k (5), so the cap rarely binds at all.
    # (No LLM is configured in tests, so the 15-method call may fail on
    # the provider — the assertion is only that it is not refused for
    # the method count.)
    fifteen = [
        {"key": f"m{i}", "name": f"Method {i}", "parameters": []} for i in range(15)
    ]
    res = client.post(
        "/pick-method",
        json={"problem": "size a beam", "methods": fifteen},
    )
    unavailable = res.json()["unavailable"]
    assert unavailable is None or "No supported methods" not in unavailable
    too_many = [
        {"key": f"m{i}", "name": f"Method {i}", "parameters": []} for i in range(41)
    ]
    res = client.post("/pick-method", json={"problem": "size a beam", "methods": too_many})
    assert res.json()["unavailable"] == "No supported methods were given for the pick."


def test_followup_classify_simplify_no_llm_call():
    # A simplify request is recognised in code — no model call at all.
    out, by = followup.classify(
        "Can you explain in simpler terms?", ["Maximum moment: 80 kN·m"], VARYABLE
    )
    assert out["kind"] == "simplify"
    assert by["provider"] == "code"


def test_followup_simplify_endpoint_short_summary():
    # One short summary, a fraction of the full answer's length, with the
    # headline result and no worked steps — never a re-sent full trace.
    res = client.post(
        "/follow-up", json={**FOLLOWUP_BODY, "question": "Can you explain in simpler terms?"}
    )
    body = res.json()
    assert body["kind"] == "simplify"
    assert body["guarded"] is False
    full = guard.template_narrative(BEAM_RESULT)
    assert len(body["answer"]) < len(full) / 2
    assert len(body["answer"]) < 350
    assert "45 kN·m" in body["answer"]
    assert "Step" not in body["answer"]
    assert "wL²/8" not in body["answer"]


# ── Conversational follow-ups ──────────────────────────────────────────────

from src import followup  # noqa: E402

VARYABLE = [
    {"key": "span", "label": "Span", "value": 6},
    {"key": "udl", "label": "UDL", "value": 10},
]

# Q4 live case (2026-12-03): 6 m beam at 20 kN/m → V_max 60 kN, and the
# follow-up "Now check the same beam in shear" was answered with a plain
# explanation of the old result instead of running the shear check.
Q4_VARYABLE = [
    {"key": "span", "label": "Span", "value": 6},
    {"key": "udl", "label": "UDL", "value": 20},
]

# Slim methods list the caller supplies for a new-calculation follow-up:
# {key, name, blurb} only — no parameters, keep the prompt lean.
METHODS = [
    {"key": "beam", "name": "Simply-supported beam",
     "blurb": "Reactions, moment, shear and deflection of a beam.", "family": "structural"},
    {"key": "rc-beam-shear", "name": "RC beam in shear",
     "blurb": "Shear links of a reinforced section."},
]

# Same vocabulary with the keywords the web tier sends (family keywords
# where a method has them, else name words) — the code-first switch
# matches these, never a key the caller did not supply.
METHODS_WITH_KEYWORDS = [
    {"key": "beam", "name": "Simply-supported beam",
     "blurb": "Reactions, moment, shear and deflection of a beam.",
     "keywords": ["simply supported", "reactions", "deflection"]},
    {"key": "pad-footing", "name": "Pad footing",
     "blurb": "A single column on firm soil.",
     "keywords": ["pad", "isolated", "single column", "square footing", "pad footing"]},
    {"key": "rc-beam-flexure", "name": "RC beam in flexure",
     "blurb": "Moment capacity of the reinforced section.",
     "keywords": ["moment capacity", "reinforcement", "flexure", "sagging"]},
    {"key": "rc-beam-shear", "name": "RC beam in shear",
     "blurb": "Shear links of a reinforced section.",
     "keywords": ["shear", "shear links", "stirrups", "links", "shear capacity",
                  "check in shear", "check the beam in shear"]},
]

Q4_HEADLINE = ["Maximum shear: 60 kN"]

VARIANT_RESULT = {
    "title": "Beam analysis: reactions, SFD, BMD & deflection",
    "summary": "Simply-supported beam, UDL 10 kN/m over 8 m.",
    "status": "ok",
    "inputs": [
        {"label": "Span", "value": "L = 8 m"},
        {"label": "UDL", "value": "w = 10 kN/m"},
    ],
    "results": [
        {"key": "R_A", "label": "Reaction at A", "value": 40, "unit": "kN", "classification": "result"},
        {"key": "R_B", "label": "Reaction at B", "value": 40, "unit": "kN", "classification": "result"},
        {"key": "M_max", "label": "Maximum moment", "value": 80, "unit": "kN·m", "classification": "result"},
        {"key": "V_max", "label": "Maximum shear", "value": 40, "unit": "kN", "classification": "result"},
        {"key": "delta_max", "label": "Maximum deflection", "value": 2.5, "unit": "mm", "classification": "result"},
    ],
    "assumptions": ["Linear elastic behaviour.", "Self-weight included in the UDL."],
    "steps": [
        {"label": "Reaction at A", "expression": "R_A = wL/2", "substituted": "R_A = 10 × 8 / 2",
         "value": 40, "unit": "kN", "citation": "Ghilani, ch. 5"},
        {"label": "Maximum moment", "expression": "M_max = wL²/8", "substituted": "M_max = 10 × 8² / 8",
         "value": 80, "unit": "kN·m", "citation": "Ghilani, ch. 5"},
    ],
    "checks": [{"name": "Equilibrium ΣFy = 0", "passed": True, "detail": "40 + 40 = 80 kN."}],
    "provenance": {
        "module_key": "struct.beam_simply_supported",
        "module_version": "0.3.0",
        "formula_id": "beam_reactions",
        "standard_citation": "Ghilani, Elementary Structural Analysis",
    },
}

FOLLOWUP_BODY = {
    "question": "What if the span were 8 m?",
    "compute_result": BEAM_RESULT,
    "input_payload": {"span": 6, "udl": 10},
    "varyable": VARYABLE,
}

# Why-real live case (2026-12-04 00:59–01:06 WAT): the shear result just
# run in the Q2/Q3 chat — "Why is V_Rd what it is?" must explain the
# computed V_Rd (118.78 kN), never start a new shear calculation.
SHEAR_RESULT = {
    "title": "RC beam in shear (BS 8110-1 §3.4.5)",
    "summary": "RC beam in shear, b 250 mm, d 450 mm, V_Ed 80 kN.",
    "status": "ok",
    "inputs": [
        {"label": "Section width b", "value": "b = 250 mm"},
        {"label": "Effective depth d", "value": "d = 450 mm"},
        {"label": "Design shear V_Ed", "value": "V_Ed = 80 kN"},
        {"label": "Concrete fck", "value": "fck = 25 MPa"},
        {"label": "Steel fyk", "value": "fyk = 460 MPa"},
        {"label": "Longitudinal steel Asl", "value": "Asl = 1257 mm²"},
    ],
    "results": [
        {"key": "A_sw_s", "symbol": "A_sw/s", "label": "Required links", "value": 0.2288, "unit": "mm²/mm", "classification": "result"},
        {"key": "V_Rd", "symbol": "V_Rd", "label": "Design shear resistance", "value": 118.78, "unit": "kN", "classification": "result"},
        {"key": "V_Rd_max", "symbol": "V_Rd,max", "label": "Maximum shear resistance", "value": 562.5, "unit": "kN", "classification": "result"},
        {"key": "V_c", "symbol": "V_c", "label": "Concrete shear resistance", "value": 73.78, "unit": "kN", "classification": "result"},
        {"key": "V_s", "symbol": "V_s", "label": "Steel shear resistance", "value": 45, "unit": "kN", "classification": "result"},
    ],
    "assumptions": ["BS 8110-1 §3.4.5.", "Rectangular section."],
    "steps": [
        {"label": "Design shear resistance", "expression": "V_Rd = V_c + V_s", "substituted": "V_Rd = 73.78 + 45",
         "value": 118.78, "unit": "kN", "citation": "BS 8110-1 §3.4.5"},
        {"label": "Concrete shear resistance", "expression": "V_c = v_c b d", "substituted": "V_c = 0.6558 × 250 × 450 / 1000",
         "value": 73.78, "unit": "kN", "citation": "BS 8110-1 §3.4.5"},
    ],
    "checks": [{"name": "V_Ed ≤ V_Rd", "passed": True, "detail": "80 ≤ 118.78 kN."}],
    "provenance": {
        "moduleKey": "struct.rc_beam_shear",
        "moduleVersion": "0.2.0",
        "formulaId": "rc_beam_shear",
        "standard": "BS 8110-1 §3.4.5",
    },
}

SHEAR_HEADLINE = ["Design shear resistance: 118.78 kN"]

SHEAR_VARYABLE = [
    {"key": "d", "label": "Effective depth", "value": 450},
    {"key": "Asl", "label": "Longitudinal steel", "value": 1257},
]

SHEAR_FOLLOWUP_BODY = {
    "question": "Why is V_Rd what it is?",
    "compute_result": SHEAR_RESULT,
    "input_payload": {"b": 250, "d": 450, "V_Ed": 80, "fck": 25, "fyk": 460, "Asl": 1257},
    "varyable": SHEAR_VARYABLE,
}


def _followup_llm(*replies):
    """Stub complete_with_fallback to return the given replies in order."""
    calls = {"n": 0}

    def fake(messages):
        reply = replies[min(calls["n"], len(replies) - 1)]
        calls["n"] += 1
        return ("groq", "openai/gpt-oss-120b", reply)

    return fake


def test_followup_classify_explain(monkeypatch):
    # A why-question about a headline quantity is decided in code
    # (explain, no model call) — the model must never be able to route
    # it to a new calculation. Proved by a stub that fails the test if
    # the LLM is called.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is the moment so high?", ["Maximum moment: 45 kN·m"], VARYABLE
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_whatif(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
    ))
    out, _by = followup.classify(
        "What if the span were 8 m?", ["Maximum moment: 45 kN·m"], VARYABLE
    )
    assert out["kind"] == "whatif"
    assert out["change"] == {"key": "span", "value": 8}


def test_followup_classify_declined_cost(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "declined", "change": null, "reason": "The result has no cost data."}',
    ))
    out, _by = followup.classify(
        "How much would this beam cost?", ["Maximum moment: 45 kN·m"], VARYABLE
    )
    assert out["kind"] == "declined"
    assert "cost" in out["reason"]


def test_followup_classify_whatif_without_change_declines(monkeypatch):
    # The classifier said what-if but gave no usable change — never guess.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": null, "reason": "Proposes a change."}',
    ))
    out, _by = followup.classify(
        "What if the span were longer?", ["Maximum moment: 45 kN·m"], VARYABLE
    )
    assert out["kind"] == "declined"


def test_followup_classify_new_calculation(monkeypatch):
    # The model path, when the code-first pre-check passes over the
    # question ("do" is not an action verb the pre-check trusts): the
    # model's new_calculation with a valid key is accepted.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, '
        '"reason": "Asks for a shear check on the same beam."}',
    ))
    out, _by = followup.classify(
        "Could you do the shear design for this beam?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-shear"


def test_followup_classify_whatif_with_methods(monkeypatch):
    # Supplying the methods list must not disturb same-method variations:
    # Q3 "What if the span was 8 m instead?" is still a what-if.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
    ))
    out, _by = followup.classify(
        "What if the span was 8 m instead?", ["Maximum moment: 45 kN·m"], VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "whatif"
    assert out["change"] == {"key": "span", "value": 8}


def test_followup_classify_explain_with_methods(monkeypatch):
    # A why-question stays an explain even with the methods list present —
    # decided in code, no model call (see test_followup_classify_explain).
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is the maximum shear 60 kN?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_new_calculation_without_key_declines(monkeypatch):
    # Ambiguous: a different calculation, but no usable key — decline and
    # ask which check, never guess.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": null, "change": null, '
        '"reason": "Asks for another check on this beam."}',
    ))
    out, _by = followup.classify(
        "now check something else on this beam", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "declined"
    assert "which check" in out["reason"]


def test_followup_classify_new_calculation_same_method_declines(monkeypatch):
    # The model named the stored result's own method — not a new
    # calculation; decline in code. (Question worded so the code-first
    # pre-check passes over it: "beam" is the current method, so no
    # other method matches.)
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "beam", "change": null, '
        '"reason": "Asks for the beam again."}',
    ))
    out, _by = followup.classify(
        "Run the beam calculation again", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "declined"


def test_followup_classify_new_calculation_unknown_key_declines(monkeypatch):
    # The model named a key that is not in the supplied list — decline
    # in code, never trust the model alone. (Question worded so the
    # code-first pre-check passes over it: no supplied method matches
    # "column".)
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-column", "change": null, '
        '"reason": "Asks for a column check."}',
    ))
    out, _by = followup.classify(
        "Run a column check on this beam", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "declined"


def test_followup_classify_no_methods_new_calculation_declines(monkeypatch):
    # Backward compat: with no methods list the new-calculation option
    # does not exist — even if the model claims one, code declines it,
    # and the old three-arg call shape still works.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, '
        '"reason": "Asks for a shear check."}',
    ))
    out, _by = followup.classify(
        "Now check the same beam in shear", Q4_HEADLINE, Q4_VARYABLE
    )
    assert out["kind"] == "declined"


# The web tier's real follow-up vocabulary for the beam family
# (photoMethodsForFollowUp): rc-beam-flexure's family keywords, and
# steel-beam's NAME-WORDS fallback — it has no family entry, so
# methodKeywords splits its name into ["steel", "beam"].
METHODS_LIVE_BEAM = [
    {"key": "beam", "name": "Simply-supported beam",
     "blurb": "Reactions, moment, shear and deflection of a beam.",
     "keywords": ["simply supported", "simply-supported", "reactions", "shear force",
                  "bending moment diagram", "deflection", "analyse", "analyze"]},
    {"key": "rc-beam-flexure", "name": "RC beam in flexure",
     "blurb": "Moment capacity of the reinforced section.",
     "keywords": ["moment capacity", "reinforcement", "flexure", "sagging",
                  "design the beam", "size the reinforcement"]},
    {"key": "rc-beam-shear", "name": "RC beam in shear",
     "blurb": "Shear links of a reinforced section.",
     "keywords": ["shear", "shear links", "stirrups", "links", "shear capacity",
                  "check in shear", "check the beam in shear"]},
    {"key": "steel-beam", "name": "Steel beam — bending, buckling & deflection",
     "blurb": "Hot-rolled I-section beam under a UDL.",
     "keywords": ["steel", "beam"]},
]


def test_followup_classify_explicit_flexure_instruction_never_steel(monkeypatch):
    # Live failure 2026-12-04 (12:59 and 01:01 WAT): in a thread with
    # history, "Use the RC beam in flexure calculation (BS 8110)" was
    # routed twice to steel beam. Two causes, both fixed in code:
    # "use" was not an action verb, so the code-first switch never ran;
    # and steel's fallback keyword "beam" matched any beam question.
    # The explicit instruction is now decided in code — the model is
    # never consulted, so no history or wording can override it.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Use the RC beam in flexure calculation (BS 8110)",
        Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_LIVE_BEAM, current_method_key="rc-beam-shear",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-flexure"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_check_beam_in_flexure_never_steel(monkeypatch):
    # Same live failure, the plain phrasing: "check this beam in
    # flexure" matched steel through the bare word "beam" as well as
    # flexure through "flexure" — two matches, so the switch declined
    # and the model picked steel. "beam" names four methods, so it
    # discriminates none of them.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Check this beam in flexure",
        Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_LIVE_BEAM, current_method_key="beam",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-flexure"
    assert by == {"provider": "code", "model": None}


def test_followup_detect_steel_still_routes_when_asked():
    # The fix must not break the steel route itself: a question that
    # names steel still routes there — "steel" discriminates, "beam"
    # does not.
    assert (
        followup._detect_new_calculation(
            "Check this steel beam", METHODS_LIVE_BEAM, "beam"
        )
        == "steel-beam"
    )


def test_followup_detect_bare_beam_matches_no_method():
    # A bare "beam" names the whole family, not one method: the
    # code-first switch must not guess steel (or any other) from it —
    # it falls through to the model, which asks which check.
    assert (
        followup._detect_new_calculation(
            "Check this beam", METHODS_LIVE_BEAM, "pad-footing"
        )
        is None
    )


def _llm_must_not_run(*a, **k):
    raise AssertionError("code-first routing must not call the LLM")


def test_followup_classify_new_calculation_code_first(monkeypatch):
    # Q4 live failure, re-tested 2026-12-04: the deployed service
    # classified the exact question "explain" three times running, even
    # with the new code live — the model reads "check the beam in
    # shear" as asking about the shear force the result already
    # reports. An explicit switch now routes in code, before the model
    # is consulted at all — proved here by a stub that fails the test
    # if the LLM is called. METHODS has no keywords, so the fallback
    # (distinctive name words) decides.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Now check the same beam in shear", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS, current_method_key="beam",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-shear"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_new_calculation_code_first_keywords(monkeypatch):
    # Same Q4 question with the keywords the web tier sends.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, _by = followup.classify(
        "Now check the same beam in shear", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-shear"


def test_followup_classify_why_computed_symbol_explains_without_llm(monkeypatch):
    # Why-real live failure 2026-12-04: "Why is V_Rd what it is?" after
    # the shear result was solved (V_Rd 118.78) started a NEW shear
    # calculation instead of explaining — because the web tier fed it to
    # the method-picker as an answer for a pending input, so classify()
    # was never called. The web fix routes it here; this proves the
    # classifier itself answers explain, in code, with no LLM call —
    # the model must never be able to route a why-question to
    # new_calculation by reading "V_Rd" as the shear method.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is V_Rd what it is?", SHEAR_HEADLINE, SHEAR_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="rc-beam-shear",
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_why_uncomputed_symbol_explains_in_code(monkeypatch):
    # Same question, V_Rd never computed (beam result): classify still
    # says explain in code — the decline with no invented number happens
    # in main.py's explain branch (uncomputed_symbols), not here. The
    # mirror case must keep declining; see
    # test_followup_explain_uncomputed_symbol_declines.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is V_Rd what it is?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_how_to_run_still_falls_through(monkeypatch):
    # "How do I design a beam in shear?" is a why/how phrasing that ALSO
    # asks to run a different check — the code-first explain must not
    # claim it; the model decides (here stubbed to the new calculation).
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, "reason": "Asks to run the shear design."}',
    ))
    out, _by = followup.classify(
        "How do I design a beam in shear?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-shear"


def test_followup_classify_how_many_falls_through(monkeypatch):
    # "How many links do I need?" names nothing in the stored result —
    # no symbol, no headline word — so it is not demonstrably about
    # it; the model still decides (here stubbed to explain, as before).
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "explain", "change": null, "reason": "Asks about links."}',
    ))
    out, _by = followup.classify(
        "How many links do I need?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "explain"


def test_followup_classify_why_shear_stays_explain(monkeypatch):
    # A why-question naming a shear quantity is ABOUT the stored
    # result — it is decided in code (explain, no model call), so the
    # model can never route it to the shear calculation by reading the
    # quantity as the method. Proved by a stub that fails the test if
    # the LLM is called.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is the shear force 60 kN?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_two_methods_match_falls_through(monkeypatch):
    # Two methods match — never guess which one; fall through to the
    # model instead of routing.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "explain", "change": null, "reason": "Ambiguous which check."}',
    ))
    out, _by = followup.classify(
        "Check the shear links and the moment capacity", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "explain"


def test_followup_classify_no_action_verb_falls_through(monkeypatch):
    # A bare "Shear?" names a method word but asks for nothing to be
    # run — the pre-check passes over it and the model decides.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "explain", "change": null, "reason": "Unclear what is asked."}',
    ))
    out, _by = followup.classify(
        "Shear?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
    )
    assert out["kind"] == "explain"


# Routing test set — the evidence for the routing design (rework
# 2026-12-04). The field's answer to a drifting LLM classifier is
# hybrid routing: deterministic rules over a closed vocabulary, a
# semantic/embedding router for the rest, LLM only as fallback. The
# question is whether the deterministic layer already covers the live
# cases — an embedding router (semantic-router/FastEmbed) is a new
# dependency on a 512 MB free-tier service, so it is only justified if
# the test set shows a case the deterministic layer cannot cover. Each
# row is a real live phrasing or a close variant of one, with the
# outcome the router must give. The deterministic layer routes the
# explicit switches; the genuinely ambiguous or vague phrasings fall
# through to the model (the fallback), which is the correct outcome
# for them — "size the footing" names no footing type, so it must be
# asked, not guessed.
_ROUTING_CASES = [
    # (utterance, expected key or None for "fall through to the model")
    ("Now check the same beam in shear", "rc-beam-shear"),  # Q4, live 2026-12-04
    ("check it in shear", "rc-beam-shear"),  # Q4, pronoun form
    ("size the links", "rc-beam-shear"),  # keyword-only form
    ("design the pad footing", "pad-footing"),  # different family
    ("now do the shear design", "rc-beam-shear"),  # "design" is the verb here
    ("now size the footing", None),  # no footing type named — ambiguous
    ("what about deflection", None),  # about the stored result
    ("why is V_max 60?", None),  # why-question — explain path
    ("what if the span was 8 m?", None),  # same-method what-if
    ("Check the shear links and the moment capacity", None),  # two match
    ("Shear?", None),  # no action verb
]


def test_routing_test_set_deterministic_layer():
    # The code-first detector alone, no LLM: every explicit switch
    # routes, every ambiguous/vague/why/what-if phrasing falls through.
    for utterance, expected in _ROUTING_CASES:
        got = followup._detect_new_calculation(
            utterance, METHODS_WITH_KEYWORDS, "beam"
        )
        assert got == expected, f"{utterance!r}: got {got!r}, want {expected!r}"


def test_routing_test_set_explicit_switches_route_without_llm(monkeypatch):
    # The full classify() path for the explicit switches: the model is
    # never consulted — proved by a stub that fails if called — even
    # when the model would have said "explain" (the live failure).
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    for utterance, expected in _ROUTING_CASES:
        if expected is None:
            continue
        out, by = followup.classify(
            utterance, Q4_HEADLINE, Q4_VARYABLE,
            methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
        )
        assert out["kind"] == "new_calculation", utterance
        assert out["methodKey"] == expected, utterance
        assert by == {"provider": "code", "model": None}


def test_followup_uncomputed_symbols():
    # V_Rd was never computed for a beam analysis — only V_max was.
    assert followup.uncomputed_symbols("Why is V_Rd what it is?", BEAM_RESULT) == ["V_Rd"]
    assert followup.uncomputed_symbols("Why is f_cu 25 MPa?", BEAM_RESULT) == ["f_cu"]
    # Quantities the result DID produce are not flagged.
    assert followup.uncomputed_symbols("Why is V_max 30 kN?", BEAM_RESULT) == []
    assert followup.uncomputed_symbols("Why is M_max 45 kN·m?", BEAM_RESULT) == []
    assert followup.uncomputed_symbols("Why is R_A 30 kN?", BEAM_RESULT) == []
    # No subscripted quantity named at all — nothing to check.
    assert followup.uncomputed_symbols("Why is the moment so high?", BEAM_RESULT) == []


def test_followup_validate_change():
    ok, err = followup.validate_change({"key": "span", "value": 8}, VARYABLE, {"span": 6, "udl": 10})
    assert err == "" and ok == {"key": "span", "value": 8}
    # The real engine payload carries quantity objects — the key is still
    # present and varyable, so validation must pass the same way.
    ok, err = followup.validate_change(
        {"key": "span", "value": 8}, VARYABLE, {"span": {"value": 6, "unit": "m"}}
    )
    assert err == "" and ok == {"key": "span", "value": 8}
    _ok, err = followup.validate_change({"key": "span", "value": 6}, VARYABLE, {"span": 6})
    assert "already has" in err
    _ok, err = followup.validate_change({"key": "depth", "value": 8}, VARYABLE, {"span": 6})
    assert "can't be changed" in err
    _ok, err = followup.validate_change({"key": "span", "value": float("nan")}, VARYABLE, {"span": 6})
    assert "not a number" in err


def test_guard_multi_allows_variant_numbers():
    text = "With the span at 8 m, reactions rise to 40 kN and the moment to 80 kN·m, from 30 kN and 45 kN·m."
    assert guard.check_narrative_multi(text, [BEAM_RESULT, VARIANT_RESULT], extra=[8]) == []
    assert 999.5 in guard.check_narrative_multi(
        "The moment would be 999.5 kN·m.", [BEAM_RESULT, VARIANT_RESULT], extra=[8]
    )


def test_template_comparison_states_both_runs():
    text = guard.template_comparison(
        BEAM_RESULT, VARIANT_RESULT,
        {"key": "span", "label": "Span", "oldValue": 6, "newValue": 8},
    )
    assert "Span changed from 6 to 8" in text
    assert "45 kN·m" in text and "80 kN·m" in text
    assert "no language model" in text


def test_followup_explain_endpoint(monkeypatch):
    # Classify no longer spends an LLM call on a why-question (decided
    # in code), so the stub's only reply is the narration itself.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        "The moment is 45 kN·m because the 10 kN/m load over 6 m gives wL²/8 = 45 kN·m.",
    ))
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "question": "Why is the moment so high?"})
    body = res.json()
    assert body["kind"] == "explain"
    assert body["guarded"] is False
    assert "45 kN·m" in body["answer"]
    assert body["variant"] is None


def test_followup_explain_prompt_teaches_scaling(monkeypatch):
    # 2f (live failure 2026-12-01): "why is the moment so high?" only
    # restated the result. The explain prompt must instruct the model to
    # TEACH the relationship — formula + how the result scales — instead.
    # Classify no longer spends an LLM call on a why-question (decided
    # in code), so the fake's first call IS the narration — and it must
    # be the only one.
    seen: dict = {}
    calls = {"n": 0}

    def fake(messages):
        calls["n"] += 1
        seen["messages"] = messages
        return ("groq", "openai/gpt-oss-120b",
                "The moment is 45 kN·m because M = wL²/8 — it grows with the square of the span.")

    monkeypatch.setattr(llm, "complete_with_fallback", fake)
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "question": "Why is the moment so high?"})
    body = res.json()
    assert body["kind"] == "explain"
    assert calls["n"] == 1
    user_msg = seen["messages"][1]["content"]
    assert "Why is the moment so high?" in user_msg
    assert "TEACHING" in user_msg
    assert "scales" in user_msg
    # The worked step carries the formula in substituted form.
    assert "6² / 8" in user_msg


def test_explain_prompt_vs_plain_narration():
    from src import prompts

    msg = prompts.build_user_message(BEAM_RESULT, "Why is the moment so high?", explain=True)
    assert "TEACHING" in msg and "scales" in msg
    plain = prompts.build_user_message(BEAM_RESULT, "Explain this result")
    assert "TEACHING" not in plain and "short narrative" in plain


# The method example's summary, as the web used to stamp it on every real
# run (live failure 2026-12-04): a worked-example sentence about a
# DIFFERENT beam — V_Ed 400 kN, 300 × 500, d 500 — on a run whose beam
# is V_Ed 80 kN, b 250, d 450.
WRONG_BEAM_SUMMARY = (
    "Sizes the shear links of a rectangular section to BS 8110-1 §3.4.5. "
    "The concrete shear stress v_c comes from Table 3.8 (it needs the "
    "longitudinal steel A_sl), the Table 3.7 band decides between minimum "
    "links and designed links, and the shear stress is capped at "
    "min(0.8f_cu, 5) N/mm². Solving for the demand V_Ed = 400 kN on a "
    "300 × 500 C30 section (d = 500 mm, f_yv = 460 MPa)."
)


def test_guard_allows_clause_and_standard_citations():
    # Live failure 2026-12-04: the why-answer for V_Rd fell back to the
    # template on BOTH live attempts because the draft cited §3.4.5 and
    # Table 3.8 — the guard read the clause numbers as invented
    # measurements. Citations are not measurements.
    draft = (
        "V_Rd is 118.78 kN per BS 8110-1 §3.4.5, with v_c from Table 3.8 "
        "and the Table 3.7 band deciding minimum links."
    )
    assert guard.check_narrative(draft, SHEAR_RESULT) == []


def test_guard_still_rejects_bare_measurements_and_recomputed_totals():
    # The carve-out is surgical: a bare "3.4 m" with a unit is still a
    # measurement, and a recomputed total the engine never produced
    # (121.14 — the live model's V_c + recomputed V_s) is still rejected.
    draft = "The depth is 3.4 m and V_Rd is 121.14 kN."
    rejected = guard.check_narrative(draft, SHEAR_RESULT)
    assert 3.4 in rejected
    assert 121.14 in rejected


def test_template_narrative_drops_foreign_example_sentence():
    # A fallback summary must never present a generic worked example as
    # if it were this beam: the 400 kN / 300 × 500 / d 500 sentence is
    # dropped, the generic method description and this run's numbers stay.
    result = {**SHEAR_RESULT, "summary": WRONG_BEAM_SUMMARY}
    text = guard.template_narrative(result)
    assert "400" not in text
    assert "300 × 500" not in text
    assert "118.78" in text
    assert "Sizes the shear links" in text


def test_template_simple_summary_uses_this_run():
    result = {**SHEAR_RESULT, "summary": WRONG_BEAM_SUMMARY}
    text = guard.template_simple_summary(result)
    assert "400" not in text
    assert "118.78" in text


def test_explain_from_trace_shear_composition():
    # The unit: "Why is V_Rd what it is?" on the stored shear result is
    # answered from the trace — V_c + V_s, with the worked step and the
    # check — never from a model draft.
    text = followup.explain_from_trace("Why is V_Rd what it is?", SHEAR_RESULT)
    assert text is not None
    assert "73.78 + 45 = 118.78" in text
    assert "V_c" in text and "V_s" in text
    assert "V_c = 0.6558" in text
    assert "80" in text and "118.78" in text


def test_followup_classify_quoted_why_explains_without_llm(monkeypatch):
    # Item 7 live failure 2026-12-04: quoting the old shear result
    # (V_Rd 118.78) and asking "why is this what it is" pinned the
    # context but answered via groq — no V_c+V_s composition, and a
    # false claim that A_sl does not affect shear resistance. The
    # question names no symbol, so _about_stored_result said False and
    # classify fell through to the model. With a result quote pinning
    # the base, the question IS about the stored result — the code-first
    # explain claims it, no LLM call.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "why is this what it is", SHEAR_HEADLINE, SHEAR_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="rc-beam-shear",
        quoted_result=True,
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_classify_unquoted_symbol_less_why_still_falls_through(monkeypatch):
    # The pin is what claims it: the same question WITHOUT a quote
    # still falls through to the model — "this" could be anything in
    # the thread. Stubbed to decline, to prove the model decides.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "declined", "change": null, "reason": "Nothing in the question names a value."}',
    ))
    out, _by = followup.classify(
        "why is this what it is", SHEAR_HEADLINE, SHEAR_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="rc-beam-shear",
    )
    assert out["kind"] == "declined"


def test_followup_classify_quoted_how_to_run_still_falls_through(monkeypatch):
    # The other-method guard still applies with a quote: "How do I
    # design a beam in shear?" asks to run a different check, so the
    # code-first explain must not claim it even when pinned.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, "reason": "Asks to run the shear design."}',
    ))
    out, _by = followup.classify(
        "How do I design a beam in shear?", Q4_HEADLINE, Q4_VARYABLE,
        methods=METHODS_WITH_KEYWORDS, current_method_key="beam",
        quoted_result=True,
    )
    assert out["kind"] == "new_calculation"
    assert out["methodKey"] == "rc-beam-shear"


def test_explain_from_trace_quoted_why_finds_vrd_composition():
    # Item 7, same live failure: the quoted "why is this what it is"
    # names no symbol, so the trace needs the pinned fallback — the
    # first headline row with a verified composition, in result order.
    # That is V_Rd (V_c 73.78 + V_s 45), not the first row A_sw/s,
    # which no two values compose.
    text = followup.explain_from_trace("why is this what it is", SHEAR_RESULT, quoted_result=True)
    assert text is not None
    assert "73.78 + 45 = 118.78" in text
    assert "V_c" in text and "V_s" in text
    assert "V_c = 0.6558" in text
    # Without the pin, the same symbol-less question explains nothing.
    assert followup.explain_from_trace("why is this what it is", SHEAR_RESULT) is None


def test_followup_quoted_why_end_to_end_no_llm(monkeypatch):
    # Item 7 end to end: the exact quoted payload — old shear result,
    # "why is this what it is", quoted_result True — is answered by the
    # code-built trace with the V_c+V_s composition, and the model is
    # never called, so it cannot re-derive V_s as 47.36 or claim A_sl
    # does not affect shear resistance.
    calls = {"n": 0}

    def fake(messages):
        calls["n"] += 1
        return (
            "groq",
            "openai/gpt-oss-120b",
            "V_Rd is 121.14 kN because V_s is 47.36 kN from the links and A_sl does not affect the link intensity.",
        )

    monkeypatch.setattr(llm, "complete_with_fallback", fake)
    res = client.post("/follow-up", json={
        **SHEAR_FOLLOWUP_BODY,
        "question": "why is this what it is",
        "quoted_result": True,
    })
    body = res.json()
    assert body["kind"] == "explain"
    assert body["answered_by"]["provider"] == "code"
    assert body["guarded"] is False
    assert calls["n"] == 0
    assert "73.78 + 45 = 118.78" in body["answer"]
    assert "47.36" not in body["answer"]
    assert "121.14" not in body["answer"]


def test_explain_from_trace_returns_none_without_composition():
    # No subscripted symbol, or no two headline values composing the
    # asked one — the caller falls through to the LLM narration.
    assert followup.explain_from_trace("Why is the moment so high?", BEAM_RESULT) is None
    assert followup.explain_from_trace("Why is M_max what it is?", BEAM_RESULT) is None


def test_followup_explain_trace_beats_recomputed_draft(monkeypatch):
    # Live failure 2026-12-04, both attempts: the model recomputed V_s
    # as 47.36 and V_Rd as 121.14, the guard rejected the draft, and the
    # user got the generic template with no breakdown. Now the code-built
    # explanation answers first — the model is never even called.
    calls = {"n": 0}

    def fake(messages):
        calls["n"] += 1
        return (
            "groq",
            "openai/gpt-oss-120b",
            "V_Rd is 121.14 kN because V_s is 47.36 kN from the links and V_c is 73.78 kN.",
        )

    monkeypatch.setattr(llm, "complete_with_fallback", fake)
    res = client.post("/follow-up", json=SHEAR_FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "explain"
    assert body["answered_by"]["provider"] == "code"
    assert body["guarded"] is False
    assert calls["n"] == 0
    assert "73.78 + 45 = 118.78" in body["answer"]
    assert "47.36" not in body["answer"]
    assert "121.14" not in body["answer"]


def test_followup_explain_llm_path_still_works_without_composition(monkeypatch):
    # A why-question with no composition in the trace still reaches the
    # LLM, and a clean draft that cites its clauses now passes the guard
    # instead of falling back.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        "The moment is 45 kN·m because the 10 kN/m load over 6 m gives wL²/8 = 45 kN·m, per Ghilani ch. 5.",
    ))
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "question": "Why is the moment so high?"})
    body = res.json()
    assert body["kind"] == "explain"
    assert body["answered_by"]["provider"] == "groq"
    assert body["guarded"] is False
    assert "45 kN·m" in body["answer"]


def test_explain_prompt_tells_model_to_quote_verbatim():
    from src import prompts

    msg = prompts.build_user_message(SHEAR_RESULT, "Why is V_Rd what it is?", explain=True)
    assert "verbatim" in msg
    assert "Never re-derive" in msg
    # A stale wrong-beam summary never reaches the model either.
    wrong = {**SHEAR_RESULT, "summary": WRONG_BEAM_SUMMARY}
    msg = prompts.build_user_message(wrong, "Why is V_Rd what it is?", explain=True)
    assert "400" not in msg


def test_comparison_prompt_asks_for_scaling():
    msg = followup.build_comparison_message(
        BEAM_RESULT, VARIANT_RESULT,
        {"key": "span", "label": "Span", "oldValue": 6, "newValue": 8},
        "What if the span were 8 m?",
    )
    assert "scales" in msg
    assert "squared" in msg


def test_followup_whatif_endpoint(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
        "With the span at 8 m instead of 6 m, reactions rise to 40 kN and the maximum moment to 80 kN·m, from 30 kN and 45 kN·m.",
    ))
    seen = {}

    def _fake_compute(module_key, inputs, standard=None):
        seen["inputs"] = inputs
        return VARIANT_RESULT

    monkeypatch.setattr(main.compute_client, "compute", _fake_compute)
    res = client.post("/follow-up", json=FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "whatif"
    assert body["guarded"] is False
    assert body["change"] == {"key": "span", "label": "Span", "oldValue": 6, "newValue": 8}
    assert seen["inputs"] == {"span": 8, "udl": 10}
    assert body["variant"]["results"][2]["value"] == 80
    assert "80 kN·m" in body["answer"]


def test_followup_whatif_preserves_quantity_shape(monkeypatch):
    # The real engine payload carries numbers as quantity objects
    # ({value, unit}) — the chat's "what if the span were 8 m?" used to
    # be refused because varyable extraction saw no bare numbers, and
    # the re-run then wrote a bare 8 over the object. The variant must
    # keep the object's shape, and the guard must still see both runs.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
        "With the span at 8 m instead of 6 m, reactions rise to 40 kN and the maximum moment to 80 kN·m, from 30 kN and 45 kN·m.",
    ))
    seen = {}

    def _fake_compute(module_key, inputs, standard=None):
        seen["inputs"] = inputs
        return VARIANT_RESULT

    monkeypatch.setattr(main.compute_client, "compute", _fake_compute)
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY,
        "input_payload": {"span": {"value": 6, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"}},
        "varyable": [
            {"key": "span", "label": "Span", "value": 6, "quantity": True},
            {"key": "udl", "label": "UDL", "value": 10, "quantity": True},
        ],
    })
    body = res.json()
    assert body["kind"] == "whatif"
    assert seen["inputs"] == {"span": {"value": 8, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"}}
    assert body["change"] == {"key": "span", "label": "Span", "oldValue": 6, "newValue": 8}
    assert body["variant"]["results"][2]["value"] == 80


def test_followup_whatif_same_value_declines_without_engine_call(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 6}, "reason": "Same span."}',
    ))
    called = {"n": 0}

    def _boom(*a, **k):
        called["n"] += 1
        raise AssertionError("engine must not be called for a same-value change")

    monkeypatch.setattr(main.compute_client, "compute", _boom)
    res = client.post("/follow-up", json=FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "declined"
    assert "already has" in body["answer"]
    assert called["n"] == 0


def test_followup_declined_endpoint(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "declined", "change": null, "reason": "The result has no cost data."}',
    ))
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "question": "How much would this cost?"})
    body = res.json()
    assert body["kind"] == "declined"
    assert "cost" in body["answer"]
    assert body["variant"] is None


def test_followup_new_calculation_endpoint(monkeypatch):
    # Q4 live failure, endpoint level: routing only — one plain sentence,
    # the validated key, and no engine call at all.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, '
        '"reason": "Asks for a shear check on the same beam."}',
    ))

    def _boom(*a, **k):
        raise AssertionError("engine must not be called for a new calculation")

    monkeypatch.setattr(main.compute_client, "compute", _boom)
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY,
        "question": "Now check the same beam in shear",
        "methods": METHODS,
        "current_method_key": "beam",
    })
    body = res.json()
    assert body["kind"] == "new_calculation"
    assert body["methodKey"] == "rc-beam-shear"
    assert isinstance(body["answer"], str) and body["answer"]
    assert body["answer"].count(".") == 1
    assert "RC beam in shear" in body["answer"]
    assert body["variant"] is None
    assert body["change"] is None


def test_followup_new_calculation_without_methods_declines(monkeypatch):
    # Same question, no methods list on the request: the new-calculation
    # option does not exist, so it declines instead of routing.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "new_calculation", "methodKey": "rc-beam-shear", "change": null, '
        '"reason": "Asks for a shear check."}',
    ))
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY, "question": "Now check the same beam in shear",
    })
    body = res.json()
    assert body["kind"] == "declined"
    assert body["methodKey"] is None


def test_followup_explain_uncomputed_symbol_declines(monkeypatch):
    # Live failure 2026-12-04: "Why is V_Rd what it is?" was answered
    # with an invented "V_Rd = 60 kN" — the number guard passed it
    # because 60 is the beam's V_max. A quantity no calculation
    # produced must be declined plainly, with no number borrowed from
    # another quantity, and the narration must never run.
    calls = {"n": 0}

    def fake(messages):
        calls["n"] += 1
        if calls["n"] == 1:
            return ("groq", "openai/gpt-oss-120b",
                    '{"kind": "explain", "change": null, "reason": "Asks why V_Rd is what it is."}')
        raise AssertionError("narrate must not run for an uncomputed quantity")

    monkeypatch.setattr(llm, "complete_with_fallback", fake)
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY, "question": "Why is V_Rd what it is?",
    })
    body = res.json()
    assert body["kind"] == "declined"
    assert "V_Rd" in body["answer"]
    assert "no shear design" in body["answer"]
    assert "60 kN" not in body["answer"]
    assert "30 kN" not in body["answer"]


def test_followup_explain_computed_shear_symbol_explains(monkeypatch):
    # Live why-real case end to end: the shear result just run, V_Rd
    # 118.78 computed — "Why is V_Rd what it is?" explains it, with no
    # new calculation, no form, no missing-input turn. Classify spends
    # no LLM call on it (decided in code), so the stub's only reply is
    # the narration itself.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        "The design shear resistance is 118.78 kN because the concrete alone resists 73.78 kN and the links add 45 kN.",
    ))
    res = client.post("/follow-up", json={**SHEAR_FOLLOWUP_BODY, "question": "Why is V_Rd what it is?"})
    body = res.json()
    assert body["kind"] == "explain"
    assert "118.78" in body["answer"]
    assert body["methodKey"] is None


def test_followup_explain_computed_symbol_explains(monkeypatch):
    # The same shape of question about a quantity the result DID
    # produce (V_max) still explains normally. Classify no longer
    # spends an LLM call on a why-question (decided in code), so the
    # stub's only reply is the narration itself.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        "The shear is 30 kN because wL/2 gives 30 kN.",
    ))
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY, "question": "Why is V_max 30 kN?",
    })
    body = res.json()
    assert body["kind"] == "explain"
    assert "30 kN" in body["answer"]


def _capturing_llm(*replies):
    """Like _followup_llm, but records every message list it was sent."""
    calls = {"n": 0, "messages": []}

    def fake(messages):
        calls["messages"].append(messages)
        reply = replies[min(calls["n"], len(replies) - 1)]
        calls["n"] += 1
        return ("groq", "openai/gpt-oss-120b", reply)

    fake.calls = calls
    return fake


def test_followup_classify_quoted_text_cannot_trip_method_switch(monkeypatch):
    # Chat quote (user, 2026-12-04): a quoted "check the same beam in
    # shear" must never trip the code-first method switch by itself —
    # the switch reads the question only. The question here is a plain
    # what-if on the beam's span; the model still sees the quoted text,
    # so it knows what the user is referring to.
    stub = _capturing_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
    )
    monkeypatch.setattr(llm, "complete_with_fallback", stub)
    out, by = followup.classify(
        "What if the span was 8 m instead?",
        Q4_HEADLINE,
        VARYABLE,
        methods=METHODS_WITH_KEYWORDS,
        current_method_key="beam",
        quoted_context="Now check the same beam in shear",
    )
    assert out["kind"] == "whatif"
    assert out["change"] == {"key": "span", "value": 8}
    sent = " ".join(m.get("content", "") for m in stub.calls["messages"][0])
    assert "Now check the same beam in shear" in sent
    assert "The user quoted this earlier message" in sent


def test_followup_classify_quoted_why_stays_explain(monkeypatch):
    # The quoted text carries an action verb + a method phrase; the
    # why-question still decides explain in code — no model call at
    # all, so the quoted text cannot reroute it.
    monkeypatch.setattr(llm, "complete_with_fallback", _llm_must_not_run)
    out, by = followup.classify(
        "Why is V_Rd what it is?",
        SHEAR_HEADLINE,
        SHEAR_VARYABLE,
        methods=METHODS_WITH_KEYWORDS,
        current_method_key="rc-beam-shear",
        quoted_context="Now check the same beam in shear",
    )
    assert out["kind"] == "explain"
    assert by == {"provider": "code", "model": None}


def test_followup_endpoint_quoted_context_reaches_model(monkeypatch):
    # The quoted plain message reaches the model's narration prompt
    # as a labelled section — the model knows what "this" refers to —
    # while the answer still comes only from the stored result.
    stub = _capturing_llm(
        '{"kind": "explain", "change": null, "reason": "The result is verified."}',
        "The design shear resistance is 118.78 kN because the concrete alone resists 73.78 kN and the links add 45 kN.",
    )
    monkeypatch.setattr(llm, "complete_with_fallback", stub)
    res = client.post("/follow-up", json={
        **SHEAR_FOLLOWUP_BODY,
        "question": "Is this result safe to build from?",
        "quoted_context": "the links looked light to me",
    })
    body = res.json()
    assert body["kind"] == "explain"
    assert "118.78" in body["answer"]
    sent = " ".join(
        m.get("content", "") for call in stub.calls["messages"] for m in call
    )
    assert "the links looked light to me" in sent
    assert "Quoted message the user is asking about" in sent


def test_followup_whatif_quoted_context_reaches_comparison(monkeypatch):
    # The same quoted context reaches the what-if comparison prompt:
    # a quoted what-if about the depth still varies the depth, and
    # the comparison narration is written against the quoted concern.
    stub = _capturing_llm(
        '{"kind": "whatif", "change": {"key": "d", "value": 500}, "reason": "Proposes a deeper section."}',
        "With d at 500 mm instead of 450 mm, the design shear resistance rises to 129.15 kN from 118.78 kN.",
    )
    monkeypatch.setattr(llm, "complete_with_fallback", stub)
    variant = {
        **SHEAR_RESULT,
        "summary": "RC beam in shear, b 250 mm, d 500 mm, V_Ed 80 kN.",
        "inputs": [
            {**i, "value": "d = 500 mm"} if i.get("label") == "Effective depth d" else i
            for i in SHEAR_RESULT["inputs"]
        ],
        "results": [
            {**r, "value": 129.15} if r.get("key") == "V_Rd" else r
            for r in SHEAR_RESULT["results"]
        ],
    }
    monkeypatch.setattr(main.compute_client, "compute", lambda *a, **k: variant)
    res = client.post("/follow-up", json={
        **SHEAR_FOLLOWUP_BODY,
        "question": "What if d was 500 mm instead?",
        "methods": METHODS_WITH_KEYWORDS,
        "current_method_key": "rc-beam-shear",
        "quoted_context": "the depth seemed shallow",
    })
    body = res.json()
    assert body["kind"] == "whatif"
    assert body["change"] == {"key": "d", "label": "Effective depth", "oldValue": 450, "newValue": 500}
    assert "129.15" in body["answer"]
    sent = " ".join(
        m.get("content", "") for call in stub.calls["messages"] for m in call
    )
    assert "the depth seemed shallow" in sent


def test_followup_engine_down_is_unavailable(monkeypatch):
    # The engine being down used to come back 200 with an empty answer —
    # a silent empty bubble. The answer carries the plain message now
    # (kind declined), so every caller shows the reason, not silence.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
    ))
    monkeypatch.setattr(
        main.compute_client, "compute",
        lambda *a, **k: (_ for _ in ()).throw(main.compute_client.EngineUnreachable("down")),
    )
    res = client.post("/follow-up", json=FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "declined"
    assert "couldn't be reached" in body["answer"]
    assert body["unavailable"] is not None
    assert body["variant"] is None


def test_followup_no_provenance_refuses():
    bad = dict(BEAM_RESULT, provenance={})
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "compute_result": bad})
    body = res.json()
    assert body["kind"] == "declined"
    assert "provenance" in body["answer"]
    assert body["unavailable"] is not None


def test_followup_classify_failure_carries_words(monkeypatch):
    # Every language lane failing (e.g. 429s across the lanes) used to
    # come back 200 with an empty answer — a silent empty bubble. The
    # answer carries the reason now, and the kind is declined.
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        lambda messages: (_ for _ in ()).throw(llm.AllProvidersFailed("all lanes down")),
    )
    res = client.post("/follow-up", json={**FOLLOWUP_BODY, "question": "What if the span were 8 m?"})
    body = res.json()
    assert body["kind"] == "declined"
    assert "couldn't be read" in body["answer"]
    assert body["unavailable"] is not None


def test_followup_whatif_variant_with_no_comparable_results_declines(monkeypatch):
    # Live failure 2026-12-04: a what-if whose variant shared no headline
    # result with the baseline rendered a comparison table of all "—"
    # with no explanation. The variant ran, but there is nothing to
    # compare — decline in words instead of a table of dashes.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
    ))
    other = {**VARIANT_RESULT, "results": [
        {"key": "something_else", "label": "Something else", "value": 1, "unit": "", "classification": "result"},
    ]}
    monkeypatch.setattr(main.compute_client, "compute", lambda *a, **k: other)
    res = client.post("/follow-up", json=FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "declined"
    assert "no numbers to compare" in body["answer"]
    assert body["variant"] is None
    assert body["unavailable"] is not None


def test_followup_whatif_guarded_falls_back_to_template(monkeypatch):
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
        "With the span at 8 m, the moment would be 999.5 kN·m.",
    ))
    monkeypatch.setattr(main.compute_client, "compute", lambda *a, **k: VARIANT_RESULT)
    res = client.post("/follow-up", json=FOLLOWUP_BODY)
    body = res.json()
    assert body["kind"] == "whatif"
    assert body["guarded"] is True
    assert "999.5" not in body["answer"]
    assert "80 kN·m" in body["answer"]
    assert body["variant"] is not None


# --- Report narration ("explain this report for a client") ------------------

MANNING_RESULT = {
    "title": "Open channel: Manning",
    "summary": "Rectangular channel, b = 2 m, y = 1 m.",
    "status": "ok",
    "inputs": [
        {"label": "Width", "value": "b = 2 m"},
        {"label": "Depth", "value": "y = 1 m"},
    ],
    "results": [
        {"key": "Q", "label": "Discharge", "value": 1.328, "unit": "m³/s", "classification": "result"},
        {"key": "V", "label": "Velocity", "value": 0.664, "unit": "m/s", "classification": "result"},
        {"key": "R", "label": "Hydraulic radius", "value": 0.5, "unit": "m", "classification": "result"},
        {"key": "Fr", "label": "Froude number", "value": 0.212, "unit": "", "classification": "result"},
    ],
    "assumptions": ["Steady uniform flow."],
    "steps": [
        {"label": "Discharge", "expression": "Q = (1/n) A R^(2/3) S^(1/2)",
         "substituted": "Q = (1/0.03) × 2 × 0.5^(2/3) × 0.001^(1/2)",
         "value": 1.328, "unit": "m³/s", "citation": "Chow, Open-Channel Hydraulics"},
    ],
    "checks": [
        {"name": "Froude check", "passed": True, "detail": "Fr = 0.212, subcritical."},
        {"name": "Freeboard check", "passed": False, "detail": "Freeboard 0.15 m is below the 0.3 m minimum."},
    ],
    "provenance": {
        "moduleKey": "hyd.manning",
        "moduleVersion": "0.2.0",
        "formulaId": "manning",
        "standard": "Chow, Open-Channel Hydraulics",
    },
}

REPORT_BODY = {
    "title": "Beam + channel checks",
    "project_name": "Culvert crossing",
    "status": "Draft",
    "sections": [
        {"label": "Beam check", "compute_result": BEAM_RESULT},
        {"label": "Channel check", "compute_result": MANNING_RESULT},
    ],
}


def test_report_message_names_sections_status_and_failed_checks():
    from src import report

    sections = [
        {**BEAM_RESULT, "label": "Beam check"},
        {**MANNING_RESULT, "label": "Channel check"},
    ]
    text = report.build_report_message(
        "Beam + channel checks", "Culvert crossing", "Draft", sections
    )
    assert "Beam check" in text
    assert "Channel check" in text
    assert "has not been reviewed or approved yet" in text
    assert "Freeboard check" in text
    assert "Do not draw a conclusion" in text


def test_report_template_states_status_and_headlines():
    sections = [
        {**BEAM_RESULT, "label": "Beam check"},
        {**MANNING_RESULT, "label": "Channel check"},
    ]
    text = guard.template_report_narrative(
        "Beam + channel checks", "Culvert crossing", "Draft", sections
    )
    assert "has not been reviewed or approved yet" in text
    assert "30 kN" in text
    assert "1.328 m³/s" in text
    assert "Freeboard check" in text
    assert "with no language model involved" in text
    final = guard.template_report_narrative(
        "Beam + channel checks", "Culvert crossing", "Final", sections
    )
    assert "has been reviewed and approved" in final


def test_guard_allows_failed_check_detail_numbers():
    # A draft that quotes a failed check's own numbers (freeboard 0.15 m
    # against a 0.3 m minimum) must not be rejected — the engine reported
    # those numbers in the check detail.
    text = "Freeboard is 0.15 m, below the 0.3 m minimum."
    assert guard.check_narrative(text, MANNING_RESULT) == []


def test_guard_multi_allows_numbers_from_any_section():
    text = "The beam moment is 45 kN·m and the channel carries 1.328 m³/s."
    assert guard.check_narrative_multi(text, [BEAM_RESULT, MANNING_RESULT]) == []
    assert 99.9 in guard.check_narrative_multi(
        "The report needs 99.9 kN of steel.", [BEAM_RESULT, MANNING_RESULT]
    )


def test_narrate_report_clean(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            "The beam carries 30 kN at each support with a maximum moment of "
            "45 kN·m. The channel carries 1.328 m³/s. This report is a draft.",
        ),
    )
    res = client.post("/narrate-report", json=REPORT_BODY)
    body = res.json()
    assert body["unavailable"] is None
    assert body["guarded"] is False
    assert "1.328" in body["narrative"]
    assert body["narrated_by"]["provider"] == "groq"
    assert body["skipped"] == []
    assert any("Ghilani" in c for c in body["citations"])


def test_narrate_report_rejects_invented_number(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            "The beam would need 999.5 kN of steel.",
        ),
    )
    res = client.post("/narrate-report", json=REPORT_BODY)
    body = res.json()
    assert body["guarded"] is True
    assert "999.5" not in body["narrative"]
    assert "30 kN" in body["narrative"]
    assert "has not been reviewed or approved yet" in body["narrative"]


def test_narrate_report_skips_section_without_provenance(monkeypatch):
    monkeypatch.setattr(
        llm,
        "complete_with_fallback",
        lambda messages: (
            "groq",
            "openai/gpt-oss-120b",
            "The beam carries 30 kN at each support.",
        ),
    )
    bad = dict(MANNING_RESULT, provenance={})
    res = client.post(
        "/narrate-report",
        json={**REPORT_BODY, "sections": [
            {"label": "Beam check", "compute_result": BEAM_RESULT},
            {"label": "Channel check", "compute_result": bad},
        ]},
    )
    body = res.json()
    assert body["unavailable"] is None
    assert len(body["skipped"]) == 1
    assert body["skipped"][0]["label"] == "Channel check"
    assert "30 kN" in body["narrative"]


def test_narrate_report_refuses_empty_report():
    res = client.post(
        "/narrate-report",
        json={"title": "Empty", "project_name": "P", "status": "Draft", "sections": []},
    )
    body = res.json()
    assert body["narrative"] == ""
    assert body["unavailable"] is not None


# ── RAG "Ask the standards" ─────────────────────────────────────────────

RAG_CHUNK = {
    "id": "chunk-1",
    "content": (
        "BS 8110-1 — Structural use of concrete. Minimum cover to "
        "reinforcement is 30 mm for moderate exposure."
    ),
    "metadata": {
        "standard_code": "BS 8110-1",
        "title": "Structural use of concrete",
        "href": "/knowledge/bs-8110-1",
    },
    "standard_id": "std-1",
    "domain": "structures",
    "source_type": "standard",
    "similarity": 0.9,
    "retrieval": "vector",
}

RAG_QUESTION = "What does BS 8110 say about minimum cover?"


def _mock_retrieve(chunks, meta=None):
    return lambda q, standard_code=None, domain=None, k=5: (
        chunks,
        meta if meta is not None else {"retrieval": "vector"},
    )


def _mock_draft(text):
    return lambda messages: ("groq", "openai/gpt-oss-120b", text)


def test_rag_check_narrative_texts():
    passages = [RAG_CHUNK["content"]]
    assert guard.check_narrative_texts("Cover is 30 mm.", passages) == []
    bad = guard.check_narrative_texts("Cover is 999.5 mm.", passages)
    assert bad == [999.5]


def test_rag_template_answer_quotes_passages():
    answer = guard.template_rag_answer(RAG_QUESTION, [RAG_CHUNK])
    assert "30 mm" in answer
    assert "BS 8110-1" in answer
    assert "no language model" in answer


def test_rag_build_message_carries_passages_and_rules():
    message = rag.build_rag_message(RAG_QUESTION, [RAG_CHUNK])
    assert RAG_QUESTION in message
    assert "30 mm" in message
    assert "ONLY sources" in message
    assert "Never invent" in message


def test_rag_keywords_drop_stopwords():
    words = rag._keywords("What does BS 8110 say about minimum cover?")
    assert "8110" in words
    assert "minimum" in words
    assert "cover" in words
    assert "what" not in words
    assert "does" not in words


def test_ask_standards_answers_from_retrieved_passages(monkeypatch):
    monkeypatch.setattr(rag, "retrieve", _mock_retrieve([RAG_CHUNK]))
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        _mock_draft("The minimum cover is 30 mm for moderate exposure [BS 8110-1]."),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["kind"] == "answered"
    assert "30 mm" in body["answer"]
    assert body["guarded"] is False
    assert body["retrieved"] == 1
    assert body["retrieval"] == "vector"
    assert body["citations"] == [
        {"code": "BS 8110-1", "title": "Structural use of concrete",
         "href": "/knowledge/bs-8110-1"},
    ]
    assert body["answered_by"] == {"provider": "groq", "model": "openai/gpt-oss-120b"}


def test_ask_standards_guards_invented_number(monkeypatch):
    monkeypatch.setattr(rag, "retrieve", _mock_retrieve([RAG_CHUNK]))
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        _mock_draft("The minimum cover is 999.5 mm [BS 8110-1]."),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["kind"] == "answered"
    assert body["guarded"] is True
    assert "999.5" not in body["answer"]
    assert "30 mm" in body["answer"]  # template quotes the passage instead


def test_ask_standards_guards_invented_citation(monkeypatch):
    monkeypatch.setattr(rag, "retrieve", _mock_retrieve([RAG_CHUNK]))
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        _mock_draft("The minimum cover is 30 mm [BS 9999-9]."),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["guarded"] is True
    assert "BS 9999-9" not in body["answer"]


def test_ask_standards_template_when_no_provider(monkeypatch):
    monkeypatch.setattr(rag, "retrieve", _mock_retrieve([RAG_CHUNK]))
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        lambda messages: (_ for _ in ()).throw(llm.AllProvidersFailed("none")),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["kind"] == "answered"
    assert body["guarded"] is False
    assert "30 mm" in body["answer"]
    assert body["answered_by"]["provider"] == "template"


def test_ask_standards_declines_when_nothing_retrieved(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        _mock_retrieve([], {"retrieval": "keyword"}),
    )
    res = client.post("/ask-standards", json={"question": "What is the airspeed velocity?"})
    body = res.json()
    assert body["kind"] == "declined"
    assert "does not cover" in body["answer"]
    assert body["retrieved"] == 0
    assert body["citations"] == []


def test_ask_standards_declines_unknown_standard(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        _mock_retrieve([], {"retrieval": "none", "standard_not_found": "BS 9999"}),
    )
    res = client.post("/ask-standards", json={"question": "What does BS 9999 say?"})
    body = res.json()
    assert body["kind"] == "declined"
    assert "BS 9999" in body["answer"]
    assert "no standard matching" in body["answer"]


def test_ask_standards_declines_empty_index(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        _mock_retrieve([], {"retrieval": "vector", "index_empty": True}),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["kind"] == "declined"
    assert "has not been built yet" in body["answer"]


class _KeywordFakeCursor:
    """Records the SQL + params a query ran with; returns canned rows."""

    def __init__(self, rows):
        self.rows = rows
        self.sql = None
        self.params = None

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.sql = sql
        self.params = list(params or [])

    def fetchall(self):
        return list(self.rows)


class _KeywordFakeConn:
    def __init__(self, rows):
        self.cur = _KeywordFakeCursor(rows)

    def cursor(self, row_factory=None):
        return self.cur


def _keyword_row():
    return {
        "id": "chunk-1",
        "content": "BS 8110-1 — Structural use of concrete. Minimum cover to reinforcement is 30 mm for moderate exposure.",
        "metadata": {"standard_code": "BS 8110-1", "title": "Structural use of concrete", "href": "/knowledge/bs-8110-1"},
        "standard_id": "00000000-0000-0000-0000-000000000001",
        "domain": "structures",
        "source_type": "standard",
        "similarity": 3,
    }


def test_keyword_search_unfiltered_casts_nulls():
    # Live breakage 2026-12-01: with no standard/domain filter the query
    # sent untyped NULLs ("(%s is null or standard_id = %s)") and Postgres
    # refused with "could not determine data type of parameter $7". The
    # null-check parameters must be cast to the column types.
    conn = _KeywordFakeConn([_keyword_row()])
    out = rag._keyword_search(conn, RAG_QUESTION, 5, None, None)
    assert len(out) == 1 and out[0]["retrieval"] == "keyword"
    assert "%s::uuid is null or standard_id = %s" in conn.cur.sql
    assert "%s::text is null or domain = %s" in conn.cur.sql
    # patterns, patterns, standard_id x2, domain x2, limit.
    assert conn.cur.params[-5:] == [None, None, None, None, 5]


def test_keyword_search_filtered_casts_too():
    conn = _KeywordFakeConn([_keyword_row()])
    out = rag._keyword_search(
        conn, RAG_QUESTION, 5, "00000000-0000-0000-0000-000000000001", "structures")
    assert len(out) == 1
    assert "%s::uuid is null or standard_id = %s" in conn.cur.sql
    assert "%s::text is null or domain = %s" in conn.cur.sql
    assert conn.cur.params[-5:] == [
        "00000000-0000-0000-0000-000000000001",
        "00000000-0000-0000-0000-000000000001",
        "structures", "structures", 5,
    ]


def test_ask_standards_empty_question():
    res = client.post("/ask-standards", json={"question": "   "})
    body = res.json()
    assert body["kind"] == "declined"
    assert body["unavailable"] is not None


def test_ask_standards_unavailable_when_not_configured(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        lambda *a, **k: (_ for _ in ()).throw(
            rag.RetrievalUnavailable("Standards search is not set up yet.")
        ),
    )
    res = client.post("/ask-standards", json={"question": RAG_QUESTION})
    body = res.json()
    assert body["unavailable"] is not None
    assert "not set up" in body["unavailable"]


# ── RAG relevance gate (live failure 2026-12-01) ─────────────────────────
# "What does BS 8110 say about concrete cover to reinforcement?" came back
# "answered" with five passages — BS EN 1994-1-1, BS 8500-1, an EC2 lesson,
# BS EN 1996-1-1, Mosley — none from BS 8110 and none about cover. The
# library holds no BS 8110 record at all (96 standards, none matching 8110;
# zero chunks mention cover + reinforcement), so the question was
# unanswerable from the library — and the answer still presented the five
# unrelated passages as "From the standards library" sources.

def _rag_chunk(code, title, content):
    return {
        "id": f"chunk-{code or 'no-code'}",
        "content": content,
        "metadata": {
            "standard_code": code,
            "title": title,
            "href": f"/knowledge/{(code or 'ref').lower().replace(' ', '-')}",
        },
        "standard_id": "std-1",
        "domain": "structures",
        "source_type": "standard",
        "similarity": 0.8,
        "retrieval": "vector",
    }


# The five passages the live retrieval returned for the BS 8110 question.
IRRELEVANT_CHUNKS = [
    _rag_chunk(
        "BS EN 1994-1-1", "Eurocode 4: Design of composite steel and concrete structures",
        "BS EN 1994-1-1 — Eurocode 4: Design of composite steel and concrete structures. "
        "Family: Eurocode. Domain: structural. Publisher: CEN / BSI.",
    ),
    _rag_chunk(
        "BS 8500-1", "Concrete — Complementary British Standard to BS EN 206 (specifying)",
        "BS 8500-1 — Concrete — Complementary British Standard to BS EN 206 (specifying). "
        "Family: British Standards. Domain: materials. Publisher: BSI.",
    ),
    _rag_chunk(
        "", "EC2, ACI 318 and any section",
        "Lesson: EC2, ACI 318 and any section. Design a reinforced concrete "
        "section to any of the three codes.",
    ),
    _rag_chunk(
        "BS EN 1996-1-1", "Eurocode 6: Design of masonry structures",
        "BS EN 1996-1-1 — Eurocode 6: Design of masonry structures. "
        "Family: Eurocode. Domain: structural. Publisher: CEN / BSI.",
    ),
    _rag_chunk(
        "Mosley — RC Design", "Mosley — RC Design",
        "Mosley — RC Design — Reinforced Concrete Design to Eurocode 2. "
        "Family: Textbook. Domain: structural.",
    ),
]

BS8110_QUESTION = "What does BS 8110 say about concrete cover to reinforcement?"


def test_asked_codes_eurocode_alias():
    assert rag._asked_codes("What does Eurocode 2 say about cover?") == ["BS EN 1992"]
    assert rag._asked_codes("What does BS 8110 say about minimum cover?") == ["BS 8110"]
    assert rag._asked_codes("What is the airspeed velocity?") == []


def test_codes_match_prefix_tolerant():
    assert rag._codes_match("BS 8110", "BS 8110-1")
    assert rag._codes_match("BS 8110-1", "BS 8110")
    assert rag._codes_match("BS EN 1992", "BS EN 1992-1-1")
    assert not rag._codes_match("BS 8110", "BS 8500-1")
    assert not rag._codes_match("BS 8110", "BS EN 1994-1-1")
    assert not rag._codes_match("BS 8110", "")


def test_filter_relevant_named_code_drops_strangers():
    assert rag._filter_relevant(BS8110_QUESTION, IRRELEVANT_CHUNKS) == []
    kept = rag._filter_relevant(
        BS8110_QUESTION, IRRELEVANT_CHUNKS + [RAG_CHUNK])
    assert kept == [RAG_CHUNK]
    # No code named: every retrieved passage stays — the draft judges
    # coverage there (see _draft_declines).
    assert rag._filter_relevant(
        "What is the airspeed velocity?", IRRELEVANT_CHUNKS) == IRRELEVANT_CHUNKS


MINSTEEL_QUESTION = "What does BS 8110 say about minimum steel?"

# Lesson chunks carry no standard_code (no lesson has a standard_id, so
# all 157 ingest with ""): their code is "" and their text names the
# standard they teach.
MINSTEEL_LESSON = _rag_chunk(
    "",
    "One-way RC slabs — the 1 m strip and punching",
    "Lesson: One-way RC slabs — the 1 m strip and punching. Flexure, "
    "minimum and distribution steel to BS 8110-1 §3.5. The Table 3.25 "
    "minimum is 0.13% of the gross section for f_y = 460.",
)
EC2_LESSON = _rag_chunk(
    "",
    "One-way slabs to EC2",
    "Lesson: One-way slabs to EC2. Flexure and minimum steel to "
    "EN 1992-1-1 §9.2.1.1. The minimum is 0.26 f_ctm / f_yk, at least "
    "0.0013 b d.",
)


def test_filter_relevant_keeps_codeless_chunk_naming_the_code():
    # Live failure 2026-12-04: "What does BS 8110 say about minimum
    # steel?" declined with retrieved 0 — every lesson chunk carries
    # standard_code "" and the gate dropped them all, although the
    # one-way-slabs lesson states the Table 3.25 rule (0.13% for
    # f_y = 460). A code-less chunk passes when its own text names the
    # asked code; one naming only another code still drops, so
    # standard separation holds.
    kept = rag._filter_relevant(MINSTEEL_QUESTION, [MINSTEEL_LESSON, EC2_LESSON])
    assert kept == [MINSTEEL_LESSON]


def test_retrieve_merges_keyword_pool_when_vector_index_misses(monkeypatch):
    # Live failure 2026-12-04: the IVFFlat index (lists=100 over 627
    # rows) returned a top-20 with no minimum-steel passage at all, so
    # the run declined with retrieved 0 although the one-way-slabs
    # lesson states the Table 3.25 rule (0.13% for f_y = 460). The
    # keyword search is exact, so merging it into the pool surfaces the
    # lesson for the gate and the reranker. The vector pool here is the
    # four coded strangers — the code-less EC2/ACI fixture is left out
    # because the fixtures share the id "chunk-no-code" and the merge
    # dedups by id (real rows carry unique UUIDs).
    rows = {
        "vector": [
            dict(c, similarity=0.6)
            for c in IRRELEVANT_CHUNKS[:2] + IRRELEVANT_CHUNKS[3:]
        ],
        "keyword": [dict(MINSTEEL_LESSON, similarity=3)],
        "codes": [("BS 8110-1",), ("BS EN 1992-1-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(MINSTEEL_QUESTION)
    assert [c["id"] for c in chunks] == [MINSTEEL_LESSON["id"]]
    assert chunks[0]["content"] == MINSTEEL_LESSON["content"]
    assert meta["retrieval"] == "vector"
    assert meta["keyword_merged"] == 1
    assert "no_relevant" not in meta


def test_retrieve_keyword_merge_dedups_vector_hits(monkeypatch):
    # The lesson is already in the vector pool: the keyword hit for the
    # same chunk must not duplicate it in the pool.
    rows = {
        "vector": [dict(MINSTEEL_LESSON, similarity=0.68)],
        "keyword": [dict(MINSTEEL_LESSON, similarity=3)],
        "codes": [("BS 8110-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(MINSTEEL_QUESTION)
    assert [c["id"] for c in chunks] == [MINSTEEL_LESSON["id"]]
    assert meta["keyword_merged"] == 0


def test_retrieve_keyword_fallback_does_not_merge_twice(monkeypatch):
    # Embedding failure falls back to keyword search alone — the merge
    # must not run a second keyword search on top of it.
    def _no_embedding(texts, retries=0):
        raise rag.EmbeddingFailed("No embedding provider is configured.")

    rows = {
        "vector": [],
        "keyword": [dict(MINSTEEL_LESSON, similarity=3)],
        "codes": [("BS 8110-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(rag, "embed_texts", _no_embedding)
    chunks, meta = rag.retrieve(MINSTEEL_QUESTION)
    assert [c["id"] for c in chunks] == [MINSTEEL_LESSON["id"]]
    assert meta["retrieval"] == "keyword"
    assert meta["keyword_merged"] == 0


def _method_chunk(method, n):
    return {
        "id": f"method-{n}",
        "content": f"BS 8110-1 — Method: {method}. Summary. Standards: BS 8110-1.",
        "metadata": {
            "standard_code": "BS 8110-1",
            "title": method,
            "href": f"/analyses/new?method={method}",
        },
        "standard_id": None,
        "domain": None,
        "source_type": "method",
        "similarity": 0.9,
        "retrieval": "vector",
    }


def test_retrieve_drops_method_summaries_when_reference_passages_cover(monkeypatch):
    # Live failure 2026-12-04: 11 of 18 gate survivors were method
    # summaries — short texts the cross-encoder scores ~0.999 while the
    # long lessons stating Table 3.25 / 0.13% score ~0.001 — so the top
    # 5 held no rule-stating passage and the answer led with a worked
    # example's numbers. A method summary states no rule, value or
    # clause; it is fallback content, dropped when reference passages
    # (standards, formulas, lessons) cover the question.
    lesson = dict(MINSTEEL_LESSON, source_type="lesson")
    methods = [_method_chunk("rc-slab", 1), _method_chunk("strip-footing", 2)]
    rows = {
        "vector": methods + [lesson],
        "keyword": [],
        "codes": [("BS 8110-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(MINSTEEL_QUESTION)
    assert [c["id"] for c in chunks] == [lesson["id"]]
    assert meta["methods_dropped"] == 2


def test_retrieve_keeps_method_summaries_when_nothing_else_covers(monkeypatch):
    # The fallback: when only method summaries pass the gate, they still
    # answer — dropping them would decline a question nothing else
    # covers.
    methods = [_method_chunk("rc-slab", 1)]
    rows = {
        "vector": methods,
        "keyword": [],
        "codes": [("BS 8110-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(MINSTEEL_QUESTION)
    assert [c["id"] for c in chunks] == ["method-1"]
    assert "methods_dropped" not in meta


def test_citations_for_prefers_standard_knowledge_page(monkeypatch):
    # A chunk that names its standard cites the standard's Knowledge
    # page, never a run-analysis or lesson page. Chunks ingested
    # before the slug landed keep their stored href (the web tier
    # rewrites those); _citations_for itself never invents a slug.
    lesson = {
        "id": "lesson-1",
        "content": "Lesson: Combined footings. BS 8110 Table 3.25.",
        "metadata": {
            "standard_code": "",
            "title": "Combined footings — two columns, one slab",
            "href": "/learn/deep-foundations/lessons/combined-footing",
            "standard_slug": "bs-8110-1",
        },
    }
    stale_method = {
        "id": "method-1",
        "content": "Method: RC slab.",
        "metadata": {
            "standard_code": "BS 8110-1",
            "title": "RC slab — one-way design & punching check",
            "href": "/analyses/new?method=rc-slab",
        },
    }
    citations = rag._citations_for([lesson, stale_method])
    assert citations[0] == {
        "code": "",
        "title": "Combined footings — two columns, one slab",
        "href": "/knowledge/bs-8110-1",
    }
    assert citations[1]["href"] == "/analyses/new?method=rc-slab"


def test_build_rag_message_states_rule_first():
    # The precision failure, 2026-12-04: the draft led with a worked
    # example's numbers and wrote that Table 3.25 "gives" 2,873 mm² —
    # an example's computed minimum, not the table's 0.13% rule. The
    # prompt must order the answer rule-first and forbid presenting an
    # example's numbers as the rule's.
    msg = rag.build_rag_message(MINSTEEL_QUESTION, [MINSTEEL_LESSON])
    assert "open with the general rule itself" in msg
    assert "never write that a table 'gives' a number" in msg


def test_slugify_code_mirrors_web_slug():
    assert rag._slugify_code("BS 8110-1") == "bs-8110-1"
    assert rag._slugify_code("BS EN 1992-1-1") == "bs-en-1992-1-1"
    assert rag._slugify_code("ACI 318") == "aci-318"
    assert rag._slug_for_code("BS 8110", {"BS 8110-1": "bs-8110-1"}) == "bs-8110-1"
    assert rag._slug_for_code("BS 9999", {"BS 8110-1": "bs-8110-1"}) is None


class _BuildChunksFakeCursor:
    """Dispatches canned dict rows by what the SQL asks for."""

    def __init__(self, rows):
        self.rows = rows
        self.sql = ""

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.sql = sql

    def fetchall(self):
        if "lesson_references" in self.sql:
            return list(self.rows["refs"])
        if "from standards" in self.sql:
            return list(self.rows["standards"])
        if "from formulas" in self.sql:
            return list(self.rows.get("formulas", []))
        if "from lessons" in self.sql:
            return list(self.rows["lessons"])
        if "lesson_blocks" in self.sql:
            return list(self.rows.get("blocks", []))
        if "from method_catalog" in self.sql:
            return list(self.rows["methods"])
        return []


class _BuildChunksFakeConn:
    def __init__(self, rows):
        self.cur = _BuildChunksFakeCursor(rows)

    def cursor(self, row_factory=None):
        return self.cur

    def close(self):
        pass


def test_build_chunks_cites_standard_knowledge_page():
    # Live failure 2026-12-04: a standards answer's Sources linked to
    # /analyses/new run pages and a lesson — never to the table. The
    # ingest must carry the standard's Knowledge slug on every chunk:
    # the method's stored href IS its standard's page, the lesson's
    # slug comes from its primary lesson_references row (its content
    # and standard_code are untouched, so no embedding is reset), and
    # even the standard chunk itself resolves when its slug is NULL.
    rows = {
        "standards": [{
            "id": "std-1", "code": "BS 8110-1",
            "title": "Structural use of concrete — Part 1",
            "family": "British Standards", "domain": "structures",
            "publisher": "BSI", "edition_year": 1997,
            "source_url": None, "slug": None,
        }],
        "formulas": [],
        "lessons": [{
            "id": "lesson-1",
            "title": "Combined footings — two columns, one slab",
            "objective": None, "summary": None,
            "slug": "deep-foundations:combined-footing",
            "standard_id": None, "domain": "structures",
            "course_slug": "deep-foundations",
        }],
        "blocks": [],
        "methods": [{
            "id": "m-1", "name": "RC beam — flexural analysis & design",
            "summary": "Flexure.", "standards": ["BS 8110-1"],
            "status": "live", "href": "/analyses/new?method=rc-beam-flexure",
        }],
        "refs": [{"lesson_id": "lesson-1", "code": "BS 8110-1", "slug": None}],
    }
    chunks = rag._build_chunks(_BuildChunksFakeConn(rows))
    by_key = {c["chunk_key"]: c for c in chunks}
    lesson = by_key["lesson:lesson-1"]
    assert lesson["metadata"]["standard_slug"] == "bs-8110-1"
    assert lesson["metadata"]["standard_code"] == ""
    assert "Standard:" not in lesson["content"]
    method = by_key["method:m-1"]
    assert method["metadata"]["href"] == "/knowledge/bs-8110-1"
    assert method["metadata"]["standard_slug"] == "bs-8110-1"
    standard = by_key["standard:std-1"]
    assert standard["metadata"]["href"] == "/knowledge/bs-8110-1"


def test_ask_standards_declines_named_code_not_held(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        _mock_retrieve([], {
            "retrieval": "vector", "no_relevant": True,
            "named_codes": [{"asked": "BS 8110", "held": None}],
        }),
    )
    res = client.post("/ask-standards", json={"question": BS8110_QUESTION})
    body = res.json()
    assert body["kind"] == "declined"
    assert "BS 8110" in body["answer"]
    assert "does not cover" in body["answer"]
    assert body["retrieved"] == 0
    assert body["citations"] == []


def test_ask_standards_declines_named_code_held_but_uncovered(monkeypatch):
    monkeypatch.setattr(
        rag, "retrieve",
        _mock_retrieve([], {
            "retrieval": "vector", "no_relevant": True,
            "named_codes": [{"asked": "BS EN 1992-1-1", "held": "BS EN 1992-1-1"}],
        }),
    )
    res = client.post(
        "/ask-standards",
        json={"question": "What does BS EN 1992-1-1 say about Martian concrete?"},
    )
    body = res.json()
    assert body["kind"] == "declined"
    assert "BS EN 1992-1-1" in body["answer"]
    assert "does not cover" in body["answer"]
    assert body["citations"] == []


def test_draft_declines_anchored_to_opening():
    assert rag._draft_declines(
        "The supplied passages contain no information about a Martian "
        "building code or any requirements for regolith foundations."
    )
    assert rag._draft_declines(
        "The passages do not cover this question, so I cannot answer it."
    )
    # A real answer that merely notes a gap later is not a refusal.
    assert not rag._draft_declines(
        "The minimum cover is 30 mm for moderate exposure [BS 8110-1]."
    )
    # A real answer that merely notes a gap in a LATER paragraph is not
    # a refusal — the anchoring is what separates the two.
    assert not rag._draft_declines(
        "The minimum cover is 30 mm.\n\nThe passages do not cover fire "
        "resistance, so that part is not answered here."
    )


def test_ask_standards_declines_when_draft_declines(monkeypatch):
    monkeypatch.setattr(rag, "retrieve", _mock_retrieve(IRRELEVANT_CHUNKS))
    monkeypatch.setattr(
        llm, "complete_with_fallback",
        _mock_draft(
            "The supplied passages contain no information about a Martian "
            "building code or any requirements for regolith foundations. "
            "Consequently, I cannot provide an answer based on the given "
            "sources.\n\nSources used: none."
        ),
    )
    res = client.post(
        "/ask-standards",
        json={"question": "What does the Martian building code say about regolith foundations?"},
    )
    body = res.json()
    assert body["kind"] == "declined"
    assert "does not cover" in body["answer"]
    assert body["citations"] == []


def test_resolve_named_codes_held_and_missing():
    conn = _KeywordFakeConn(
        [("BS EN 1992-1-1",), ("BS 8500-1",), ("ACI 318",)])
    out = rag._resolve_named_codes(conn, ["BS 8110", "BS EN 1992-1-1"])
    assert out == [
        {"asked": "BS 8110", "held": None},
        {"asked": "BS EN 1992-1-1", "held": "BS EN 1992-1-1"},
    ]


class _RetrieveFakeCursor:
    """Dispatches canned rows by what the SQL asks for."""

    def __init__(self, rows):
        self.rows = rows
        self.sql = ""

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.sql = sql

    def fetchall(self):
        if "match_knowledge_chunks" in self.sql:
            return list(self.rows["vector"])
        if "content ilike" in self.sql:
            return list(self.rows.get("keyword", []))
        if "from standards" in self.sql:
            return list(self.rows["codes"])
        return []

    def fetchone(self):
        if "count(*)" in self.sql:
            return (496,)
        return None


class _RetrieveFakeConn:
    def __init__(self, rows):
        self.cur = _RetrieveFakeCursor(rows)

    def cursor(self, row_factory=None):
        return self.cur

    def close(self):
        pass


def test_retrieve_filters_named_code_and_names_missing_standard(monkeypatch):
    rows = {
        "vector": [dict(c, similarity=0.8) for c in IRRELEVANT_CHUNKS],
        "codes": [("BS EN 1992-1-1",), ("BS 8500-1",), ("ACI 318",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(BS8110_QUESTION)
    assert chunks == []
    assert meta["retrieval"] == "vector"
    assert meta["no_relevant"] is True
    assert meta["named_codes"] == [{"asked": "BS 8110", "held": None}]


def test_retrieve_keeps_relevant_named_code_chunks(monkeypatch):
    rows = {
        "vector": list(IRRELEVANT_CHUNKS + [RAG_CHUNK]),
        "codes": [("BS 8110-1",), ("BS EN 1992-1-1",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    chunks, meta = rag.retrieve(RAG_QUESTION)
    assert chunks == [RAG_CHUNK]
    assert "no_relevant" not in meta


def test_ask_standards_end_to_end_declines_bs8110(monkeypatch):
    # The live failure, replayed through the real chain with a fake DB:
    # vector search returns the five unrelated passages, the catalogue
    # holds no BS 8110, and the endpoint must decline with no sources.
    rows = {
        "vector": list(IRRELEVANT_CHUNKS),
        "codes": [("BS EN 1992-1-1",), ("BS 8500-1",), ("ACI 318",)],
    }
    monkeypatch.setattr(rag, "_connect", lambda: _RetrieveFakeConn(rows))
    monkeypatch.setattr(
        rag, "embed_texts", lambda texts, retries=0: [[0.0] * 768])
    res = client.post("/ask-standards", json={"question": BS8110_QUESTION})
    body = res.json()
    assert body["kind"] == "declined"
    assert "BS 8110" in body["answer"]
    assert "does not cover" in body["answer"]
    assert body["citations"] == []


class _FakeCursor:
    def __init__(self, conn):
        self.conn = conn

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.conn.executed.append((sql, params))

    def fetchall(self):
        return []


class _FakeConn:
    def __init__(self):
        self.executed = []
        self.committed = 0
        self.closed = False

    def cursor(self, *args, **kwargs):
        return _FakeCursor(self)

    def commit(self):
        self.committed += 1

    def close(self):
        self.closed = True


def _fake_chunks():
    return [
        {
            "chunk_key": "standard:s1", "source_type": "standard",
            "source_id": "s1", "standard_id": "s1", "domain": "structures",
            "content": "BS 8110-1 — Structural use of concrete.",
            "metadata": {"standard_code": "BS 8110-1", "title": "Concrete", "href": None},
        },
        {
            "chunk_key": "method:m1", "source_type": "method",
            "source_id": "m1", "standard_id": None, "domain": None,
            "content": "Method: Beam analysis.",
            "metadata": {"standard_code": "", "title": "Beam", "href": "/methods"},
        },
    ]


def test_ingest_stores_content_without_embedding(monkeypatch):
    conn = _FakeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_build_chunks", lambda c: _fake_chunks())
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: (_ for _ in ()).throw(
            rag.EmbeddingFailed("No embedding provider is configured.")
        ),
    )
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    counts = body["counts"]
    assert counts["total"] == 2
    assert counts["standards"] == 1
    assert counts["methods"] == 1
    assert counts["embedded"] == 0
    assert counts["embedding_error"] is not None
    upserts = [s for s, _ in conn.executed if "knowledge_chunks" in s and "insert" in s.lower()]
    assert len(upserts) == 2
    assert conn.closed is True


def test_ingest_upserts_with_embeddings(monkeypatch):
    conn = _FakeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_build_chunks", lambda c: _fake_chunks())
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: [[0.01] * rag.EMBEDDING_DIMS for _ in texts],
    )
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    assert body["counts"]["embedded"] == 2
    assert body["counts"]["embedding_error"] is None
    updates = [s for s, _ in conn.executed if s.strip().lower().startswith("update")]
    assert len(updates) == 2


# ── RAG embeddings: gemini-embedding-001 at 768 dims ──────────────────
# Live failure 2026-12-01: the Rebuild indexed 496 passages but embedded
# 0 — Google retired text-embedding-004 (the model list no longer offers
# it; the API answers 404 "not found for API version v1main"), so every
# batch failed and only keyword search ran. The replacement is
# gemini-embedding-001, truncated to 768 dims — the knowledge_chunks
# column is vector(768) and there is no migration for a wider column,
# so the dimension ask is part of the call, not a hope.

def test_embed_texts_uses_gemini_embedding_001_at_768_dims(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    seen = {}

    class _Resp:
        data = [{"embedding": [0.01] * 768}]

    def fake_embedding(**kwargs):
        seen.update(kwargs)
        return _Resp()

    monkeypatch.setattr(rag.litellm, "embedding", fake_embedding)
    vectors = rag.embed_texts(["concrete cover to reinforcement"])
    assert seen["model"] == "gemini/gemini-embedding-001"
    assert seen["dimensions"] == 768
    assert seen["input"] == ["concrete cover to reinforcement"]
    assert len(vectors) == 1 and len(vectors[0]) == 768


def test_embed_texts_rejects_wrong_dimensions(monkeypatch):
    # A model change that silently drops the dimension ask must fail
    # loudly here, not write 3072-dim vectors at a vector(768) column.
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")

    class _Resp:
        data = [{"embedding": [0.01] * 3072}]

    monkeypatch.setattr(rag.litellm, "embedding", lambda **kwargs: _Resp())
    with pytest.raises(rag.EmbeddingFailed, match="wrong shape"):
        rag.embed_texts(["concrete cover to reinforcement"])


def test_sanitise_embedding_error_keeps_diagnosis_redacts_key():
    leaked = (
        "Embedding failed: GeminiException - 404 models/text-embedding-004 "
        "is not found .../embedContent?key=AIzaFakeKey1234567890 "
        "x-goog-api-key: sk-fake-key-abcdef123456"
    )
    cleaned = rag.sanitise_embedding_error(leaked)
    assert "AIzaFakeKey1234567890" not in cleaned
    assert "sk-fake-key-abcdef123456" not in cleaned
    assert "<redacted>" in cleaned
    assert "text-embedding-004 is not found" in cleaned
    assert rag.sanitise_embedding_error(
        "API key not valid. Please pass a valid API key."
    ) == "API key not valid. Please pass a valid API key."
    assert len(rag.sanitise_embedding_error("x" * 500)) == 300


def test_ingest_embedding_error_is_sanitised(monkeypatch):
    conn = _FakeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_build_chunks", lambda c: _fake_chunks())
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: (_ for _ in ()).throw(
            rag.EmbeddingFailed(
                "Embedding failed: GeminiException - 404 "
                "models/text-embedding-004 is not found "
                "?key=AIzaFakeKey1234567890"
            )
        ),
    )
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    counts = body["counts"]
    assert counts["embedded"] == 0
    assert counts["total"] == 2
    assert "AIzaFakeKey1234567890" not in counts["embedding_error"]
    assert "text-embedding-004 is not found" in counts["embedding_error"]


# ── RAG ingest: resume + retry + pacing after the 429 quota failure ───
# Live failure 2026-12-01: the Rebuild indexed 496 passages, embedded
# 100, then stopped on a Gemini 429 quota error ("You exceeded your
# current quota") — and a re-run restarted from batch 0, re-embedding
# the 100 already done (the old upsert had NULLed them) and hitting
# the same wall. The owner must not re-run until this lands: the run
# now resumes, retries a rate-limited batch with backoff, and paces
# batches apart.

def test_embed_texts_retries_rate_limit_then_succeeds(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    sleeps = []
    monkeypatch.setattr(rag, "_sleep", lambda s: sleeps.append(s))
    calls = {"n": 0}

    class _Resp:
        data = [{"embedding": [0.01] * 768}]

    def flaky_embedding(**kwargs):
        calls["n"] += 1
        if calls["n"] <= 2:
            raise Exception(
                "429 You exceeded your current quota for this model"
            )
        return _Resp()

    monkeypatch.setattr(rag.litellm, "embedding", flaky_embedding)
    vectors = rag.embed_texts(["concrete cover to reinforcement"], retries=3)
    assert calls["n"] == 3
    assert sleeps == [10.0, 20.0]
    assert len(vectors) == 1 and len(vectors[0]) == 768


def test_embed_texts_does_not_retry_other_errors(monkeypatch):
    # A 404 (retired model) or a bad key fails the same way every time —
    # retrying it would only burn 70 s of backoff before failing anyway.
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    sleeps = []
    monkeypatch.setattr(rag, "_sleep", lambda s: sleeps.append(s))
    calls = {"n": 0}

    def failing_embedding(**kwargs):
        calls["n"] += 1
        raise Exception("404 models/text-embedding-004 is not found")

    monkeypatch.setattr(rag.litellm, "embedding", failing_embedding)
    with pytest.raises(rag.EmbeddingFailed, match="404"):
        rag.embed_texts(["concrete cover to reinforcement"], retries=3)
    assert calls["n"] == 1
    assert sleeps == []


def test_embed_texts_rate_limit_exhausted_raises(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    sleeps = []
    monkeypatch.setattr(rag, "_sleep", lambda s: sleeps.append(s))
    calls = {"n": 0}

    def always_limited(**kwargs):
        calls["n"] += 1
        raise Exception("429 You exceeded your current quota")

    monkeypatch.setattr(rag.litellm, "embedding", always_limited)
    with pytest.raises(rag.EmbeddingFailed, match="429"):
        rag.embed_texts(["concrete cover to reinforcement"], retries=3)
    assert calls["n"] == 4
    assert sleeps == [10.0, 20.0, 40.0]


def test_upsert_preserves_embedding_when_content_unchanged():
    # The fake DB cannot run SQL, so guard the clause text: a plain
    # `embedding = excluded.embedding` wipes every vector on re-run
    # (the upsert always passes NULL), which is what destroyed the 100
    # already embedded on 2026-12-01.
    assert "is not distinct from" in rag._UPSERT
    assert "knowledge_chunks.embedding" in rag._UPSERT


class _ResumeCursor(_FakeCursor):
    def fetchall(self):
        sql = self.conn.executed[-1][0] if self.conn.executed else ""
        if "embedding is not null" in sql:
            return [("standard:s1",)]
        return []


class _ResumeConn(_FakeConn):
    def cursor(self, *args, **kwargs):
        return _ResumeCursor(self)


def test_ingest_resumes_from_already_embedded(monkeypatch):
    # One chunk already has a vector: it must not be re-embedded, and
    # `embedded` counts it — the UI shows the total embedded in the
    # index, so a resumed run reports 2/2 here (496/496 live).
    conn = _ResumeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_build_chunks", lambda c: _fake_chunks())
    seen = {}

    def fake_embed(texts, retries=0):
        seen["texts"] = texts
        return [[0.01] * rag.EMBEDDING_DIMS for _ in texts]

    monkeypatch.setattr(rag, "embed_texts", fake_embed)
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    assert body["counts"]["total"] == 2
    assert body["counts"]["embedded"] == 2
    assert body["counts"]["embedding_error"] is None
    assert seen["texts"] == ["Method: Beam analysis."]
    updates = [s for s, _ in conn.executed if s.strip().lower().startswith("update")]
    assert len(updates) == 1


def test_ingest_paces_batches(monkeypatch):
    # 51 chunks = 2 batches: exactly one pacing pause between them.
    chunks = [
        {
            "chunk_key": f"standard:s{i}", "source_type": "standard",
            "source_id": f"s{i}", "standard_id": f"s{i}",
            "domain": "structures",
            "content": f"Passage {i} about concrete.",
            "metadata": {"standard_code": "BS 8110-1", "title": "Concrete", "href": None},
        }
        for i in range(51)
    ]
    conn = _FakeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(rag, "_build_chunks", lambda c: chunks)
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: [[0.01] * rag.EMBEDDING_DIMS for _ in texts],
    )
    sleeps = []
    monkeypatch.setattr(rag, "_sleep", lambda s: sleeps.append(s))
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    assert body["counts"]["total"] == 51
    assert body["counts"]["embedded"] == 51
    assert sleeps == [rag.EMBED_PACING_S]


def test_ingest_unavailable_when_not_configured(monkeypatch):
    monkeypatch.setattr(
        rag, "_connect",
        lambda: (_ for _ in ()).throw(
            rag.RetrievalUnavailable("Standards search is not set up yet.")
        ),
    )
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is False
    assert body["unavailable"] is not None


def test_health_reports_rag_config():
    res = client.get("/health")
    body = res.json()
    assert "rag" in body
    assert isinstance(body["rag"]["db_configured"], bool)
    assert isinstance(body["rag"]["embedding_configured"], bool)


# ── What-if geometry: a varied input re-derives the solve ────────────────
# Live failure 2026-12-01: after a 6 m / 12 kN/m photo solve, "what if the
# span were 8 m?" returned 42.667 kN·m / 40 kN — the engine had solved a
# 6 m span with a 2 m overhang, because the vary rewrote `span` but left
# the roller support (stored explicitly by the photo path) at 6 m. The
# rule, in both tiers: a varied input re-derives every payload field
# defined from it. The expected numbers for 8 m at 12 kN/m are 96 kN·m
# / 48 kN (proven by the compute golden test below the line).

BEAM_PAYLOAD = {
    "span": {"value": 6, "unit": "m"},
    "udl": {"value": 12, "unit": "kN/m"},
    "supports": [
        {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
        {"position": {"value": 6, "unit": "m"}, "kind": "roller"},
    ],
    "point_loads": [],
    "distributed_loads": [],
    "applied_moments": [],
}


def test_apply_change_moves_far_support_with_span():
    out = followup.apply_change(BEAM_PAYLOAD, "span", 8)
    assert out["span"] == {"value": 8, "unit": "m"}
    assert out["supports"][0]["position"] == {"value": 0, "unit": "m"}
    assert out["supports"][1]["position"] == {"value": 8, "unit": "m"}
    assert out["udl"] == {"value": 12, "unit": "kN/m"}


def test_apply_change_span_shrink_moves_support_back():
    out = followup.apply_change(BEAM_PAYLOAD, "span", 4)
    assert out["span"] == {"value": 4, "unit": "m"}
    assert out["supports"][1]["position"] == {"value": 4, "unit": "m"}


def test_apply_change_keeps_overhang_support_put():
    # Supports at 0 and 5 with span 6: a 1 m overhang by design. Varying
    # the span to 8 grows the overhang to 3 m — the support stays at 5.
    payload = {
        **BEAM_PAYLOAD,
        "supports": [
            {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
            {"position": {"value": 5, "unit": "m"}, "kind": "roller"},
        ],
    }
    out = followup.apply_change(payload, "span", 8)
    assert out["supports"][1]["position"] == {"value": 5, "unit": "m"}


def test_apply_change_load_change_leaves_geometry_alone():
    # A changed load re-derives the reactions (the engine re-runs), not
    # the geometry: span and supports are untouched.
    out = followup.apply_change(BEAM_PAYLOAD, "udl", 15)
    assert out["udl"] == {"value": 15, "unit": "kN/m"}
    assert out["span"] == {"value": 6, "unit": "m"}
    assert out["supports"][1]["position"] == {"value": 6, "unit": "m"}


def test_apply_change_point_load_stays_at_absolute_position():
    # A what-if changes ONE input. A point load at x = 3 m is its own
    # input — varying the span does not move it.
    payload = {
        **BEAM_PAYLOAD,
        "point_loads": [
            {"magnitude": {"value": 20, "unit": "kN"},
             "position": {"value": 3, "unit": "m"}},
        ],
    }
    out = followup.apply_change(payload, "span", 8)
    assert out["point_loads"][0]["position"] == {"value": 3, "unit": "m"}
    assert out["supports"][1]["position"] == {"value": 8, "unit": "m"}


def test_apply_change_bare_numbers():
    payload = {"span": 6, "udl": 12,
               "supports": [{"position": 0, "kind": "pin"},
                            {"position": 6, "kind": "roller"}]}
    out = followup.apply_change(payload, "span", 8)
    assert out["span"] == 8
    assert out["supports"][1]["position"] == 8


def test_apply_change_no_supports_is_a_plain_write():
    out = followup.apply_change({"span": 6, "udl": 10}, "span", 8)
    assert out == {"span": 8, "udl": 10}


def test_followup_whatif_moves_support_with_span(monkeypatch):
    # The live-failing case end to end (engine mocked): the photo solve's
    # payload carries explicit supports, and the re-run must send the
    # roller at 8 m — not leave it at 6 m as an overhang.
    monkeypatch.setattr(llm, "complete_with_fallback", _followup_llm(
        '{"kind": "whatif", "change": {"key": "span", "value": 8}, "reason": "Proposes a longer span."}',
        "With the span at 8 m instead of 6 m, reactions rise to 48 kN and the maximum moment to 96 kN·m, from 36 kN and 54 kN·m.",
    ))
    seen = {}

    def _fake_compute(module_key, inputs, standard=None):
        seen["inputs"] = inputs
        return VARIANT_RESULT

    monkeypatch.setattr(main.compute_client, "compute", _fake_compute)
    res = client.post("/follow-up", json={
        **FOLLOWUP_BODY,
        "input_payload": BEAM_PAYLOAD,
        "varyable": [
            {"key": "span", "label": "Span", "value": 6, "quantity": True},
            {"key": "udl", "label": "UDL", "value": 12, "quantity": True},
        ],
    })
    body = res.json()
    assert body["kind"] == "whatif"
    assert body["change"] == {"key": "span", "label": "Span", "oldValue": 6, "newValue": 8}
    assert seen["inputs"]["span"] == {"value": 8, "unit": "m"}
    assert seen["inputs"]["supports"][1]["position"] == {"value": 8, "unit": "m"}
    assert seen["inputs"]["supports"][0]["position"] == {"value": 0, "unit": "m"}


# ---- voice questions: Whisper transcription ----

class _FakeGroqResponse:
    def __init__(self, status_code, payload):
        self.status_code = status_code
        self._payload = payload

    def json(self):
        return self._payload


def _fake_groq_post(calls, text="A simply supported beam, span 6 metres, UDL 12 kilonewtons per metre.", status=200):
    def _post(url, headers=None, files=None, data=None, timeout=None):
        calls.append({"url": url, "headers": headers, "files": files, "data": data})
        return _FakeGroqResponse(status, {"text": text})

    return _post


def test_transcribe_returns_text(monkeypatch):
    calls = []
    monkeypatch.setattr(transcribe.httpx, "post", _fake_groq_post(calls))
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    text = transcribe.transcribe_audio(b"fake-audio-bytes", "audio/webm")
    assert text.startswith("A simply supported beam")
    assert calls[0]["url"] == transcribe.GROQ_TRANSCRIBE_URL
    assert calls[0]["data"]["model"] == "whisper-large-v3-turbo"
    assert calls[0]["data"]["language"] == "en"
    assert calls[0]["files"]["file"][0] == "question.webm"
    assert "Bearer test-groq" in calls[0]["headers"]["Authorization"]


def test_transcribe_no_key_is_unavailable(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(ValueError, match="not set up yet"):
        transcribe.transcribe_audio(b"fake-audio-bytes", "audio/webm")


def test_transcribe_rejects_bad_format():
    with pytest.raises(ValueError, match="isn't supported"):
        transcribe.transcribe_audio(b"fake-audio-bytes", "text/plain")


def test_transcribe_rejects_oversize():
    with pytest.raises(ValueError, match="too large"):
        transcribe.transcribe_audio(b"x" * (transcribe.MAX_AUDIO_BYTES + 1), "audio/webm")


def test_transcribe_provider_failure_is_plain(monkeypatch):
    monkeypatch.setattr(transcribe.httpx, "post", _fake_groq_post([], status=400))
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    with pytest.raises(transcribe.TranscriptionFailed) as excinfo:
        transcribe.transcribe_audio(b"fake-audio-bytes", "audio/webm")
    assert "groq" not in str(excinfo.value).lower()
    assert "400" not in str(excinfo.value)


def test_transcribe_empty_text_fails(monkeypatch):
    monkeypatch.setattr(transcribe.httpx, "post", _fake_groq_post([], text="   "))
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    with pytest.raises(transcribe.TranscriptionFailed, match="couldn't hear"):
        transcribe.transcribe_audio(b"fake-audio-bytes", "audio/webm")


def test_transcribe_endpoint(monkeypatch):
    monkeypatch.setattr(transcribe.httpx, "post", _fake_groq_post([]))
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")
    res = client.post(
        "/transcribe",
        files={"file": ("question.webm", b"fake-audio-bytes", "audio/webm")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["text"].startswith("A simply supported beam")
    assert body["transcribed_by"] == {"provider": "groq", "model": "whisper-large-v3-turbo"}
    assert body["unavailable"] is None


def test_transcribe_endpoint_no_key(monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    res = client.post(
        "/transcribe",
        files={"file": ("question.webm", b"fake-audio-bytes", "audio/webm")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["text"] == ""
    assert body["unavailable"] is not None


# ---- RAG ingest: text ids must not break source_id (uuid column) ----

_STD_UUID = "11111111-1111-1111-1111-111111111111"
_LESSON_UUID = "22222222-2222-2222-2222-222222222222"


class _BuildFakeCursor:
    """Returns per-table rows for _build_chunks' five selects."""

    def __init__(self, conn):
        self.conn = conn
        self._sql = ""

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self._sql = sql
        self.conn.executed.append((sql, params))

    def fetchall(self):
        sql = self._sql
        if "from standards" in sql:
            return [{
                "id": _STD_UUID, "code": "BS 8110-1",
                "title": "Structural use of concrete", "family": "bs",
                "domain": "structures", "publisher": "BSI",
                "edition_year": 1997, "source_url": None, "slug": "bs-8110-1",
            }]
        if "from formulas" in sql:
            return [{
                "id": "specified_check",
                "name": "Flexural strength acceptance check",
                "latex": None, "notes": "Specified check.",
                "standard_id": _STD_UUID, "module_key": "struct.flexural_check",
            }]
        if "from lesson_blocks" in sql:
            return []
        if "from lessons" in sql:
            return [{
                "id": _LESSON_UUID, "title": "Cover to reinforcement",
                "objective": None, "summary": "Why cover matters.",
                "slug": "structures:cover", "standard_id": _STD_UUID,
                "domain": "structures", "course_slug": "structures-100",
            }]
        if "from method_catalog" in sql:
            return [{
                "id": "beam_simply_supported", "name": "Beam analysis",
                "summary": "Simply supported beam.",
                "standards": ["BS 8110-1"], "status": "live",
                "href": "/methods",
            }]
        return []


class _BuildFakeConn(_FakeConn):
    def cursor(self, *args, **kwargs):
        return _BuildFakeCursor(self)


def test_build_chunks_nulls_text_source_ids():
    # Regression: formulas.id and method_catalog.id are TEXT
    # ('specified_check', 'beam_simply_supported'), but
    # knowledge_chunks.source_id is UUID — passing the text id aborted
    # the whole ingest with 'invalid input syntax for type uuid'.
    conn = _BuildFakeConn()
    chunks = rag._build_chunks(conn)
    by_key = {c["chunk_key"]: c for c in chunks}
    assert by_key["formula:specified_check"]["source_id"] is None
    assert by_key["method:beam_simply_supported"]["source_id"] is None
    assert by_key[f"standard:{_STD_UUID}"]["source_id"] == _STD_UUID
    assert by_key[f"lesson:{_LESSON_UUID}"]["source_id"] == _LESSON_UUID


def test_ingest_stores_null_source_id_for_text_ids(monkeypatch):
    # End to end through /ingest-knowledge: the upserts carry NULL for
    # the text-id rows, so Postgres accepts them and the rebuild completes.
    conn = _BuildFakeConn()
    monkeypatch.setattr(rag, "_connect", lambda: conn)
    monkeypatch.setattr(
        rag, "embed_texts",
        lambda texts, retries=0: (_ for _ in ()).throw(
            rag.EmbeddingFailed("No embedding provider is configured.")
        ),
    )
    res = client.post("/ingest-knowledge", json={})
    body = res.json()
    assert body["ok"] is True
    assert body["counts"]["total"] == 4
    upserts = [
        params for sql, params in conn.executed
        if "knowledge_chunks" in sql and "insert" in sql.lower()
    ]
    assert len(upserts) == 4
    by_key = {params[0]: params for params in upserts}
    assert by_key["formula:specified_check"][2] is None
    assert by_key["method:beam_simply_supported"][2] is None
    assert by_key[f"standard:{_STD_UUID}"][2] == _STD_UUID
    assert by_key[f"lesson:{_LESSON_UUID}"][2] == _LESSON_UUID


def test_connect_disables_prepared_statements_for_pooler(monkeypatch):
    # Regression: psycopg3 auto-prepares any query run 5+ times on a
    # connection as _pg3_0, _pg3_1, ... — but SUPABASE_DB_URL is Supabase's
    # transaction-mode PgBouncer (port 6543), which shares server sessions
    # across clients, so the second client re-PREPAREs _pg3_0 and the
    # rebuild fails with "prepared statement _pg3_0 already exists".
    # _connect must therefore pass prepare_threshold=None.
    calls: list[dict] = []

    def fake_connect(url, **kwargs):
        calls.append(kwargs)
        return object()

    monkeypatch.setattr(rag.psycopg, "connect", fake_connect)
    monkeypatch.setenv("SUPABASE_DB_URL", "postgresql://user:pass@host:6543/postgres")
    assert rag._connect() is not None
    assert len(calls) == 1
    assert calls[0].get("prepare_threshold") is None


# --- Photo design mode (solve_for="steel"): moment given, steel asked ------
#
# The owner's exam photo asks for DESIGN ("determine the area of tension
# steel required", M = 180 kN·m given) while the old rc-beam-flexure spec
# only solved ANALYSIS (given As -> M_Rd): the extraction honestly listed
# As in `missing` and the confirm form asked the user for the very value
# the question asks for. The spec now carries M_Ed as the design
# parameter, and the extraction never lists the answer as missing.

FLEXURE_METHODS = [
    {
        "key": "rc-beam-flexure",
        "name": "RC beam flexure",
        "moduleKey": "struct.rc_beam_flexure",
        "parameters": [
            {"name": "b", "unit": "mm"},
            {"name": "d", "unit": "mm"},
            {"name": "fck", "unit": "MPa"},
            {"name": "fyk", "unit": "MPa"},
            {"name": "As", "unit": "mm²"},
            {"name": "M_Ed", "unit": "kN·m"},
        ],
    }
]

FLEXURE_ROUTED = [
    {
        "key": "rc-beam-flexure",
        "name": "RC beam — flexural analysis & design",
        "blurb": "RC beam flexure.",
        "href": "/analyses/new?method=rc-beam-flexure",
        "moduleKey": "struct.rc_beam_flexure",
        "score": 0.9,
    },
]

FLEXURE_TRANSCRIPTION = (
    "Q1. Flexural design of a reinforced concrete beam. A simply "
    "supported reinforced concrete beam is 250 mm wide with an effective "
    "depth of 450 mm. The design moment at midspan is 180 kN·m. Using "
    "BS 8110, determine the area of tension steel required. Take "
    "f_cu = 25 N/mm² and f_y = 460 N/mm²."
)

FLEXURE_DESIGN_JSON = (
    '{"methodKey": "rc-beam-flexure", "parameters": '
    '[{"name": "b", "value": 250, "unit": "mm"}, '
    '{"name": "d", "value": 450, "unit": "mm"}, '
    '{"name": "fck", "value": 25, "unit": "MPa"}, '
    '{"name": "fyk", "value": 460, "unit": "MPa"}, '
    '{"name": "M_Ed", "value": 180, "unit": "kN·m"}], '
    '"assumptions": ["Simply supported beam, BS 8110."], "unclear": [], '
    '"missing": ["As"]}'
)


def _flexure_vision(monkeypatch, extraction_json):
    _mock_route(monkeypatch, FLEXURE_ROUTED)
    return _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", FLEXURE_TRANSCRIPTION),
            ("gemini", "gemini-3.5-flash-lite", extraction_json),
        ],
    )


def test_extract_design_photo_carries_moment_and_never_demands_steel(monkeypatch):
    # The exam question, end to end through the live-catalog path: the
    # extraction carries M_Ed 180 — and As, the value the question ASKS
    # for, is NOT in `missing`, so the confirm form offers the design
    # solve instead of demanding the answer as an input.
    calls = _flexure_vision(monkeypatch, FLEXURE_DESIGN_JSON)
    res = client.post("/extract", json={"image": TINY_PNG, "methods": FLEXURE_METHODS})
    body = res.json()
    assert body["unavailable"] is None
    ext = body["extraction"]
    assert ext["methodKey"] == "rc-beam-flexure"
    params = {p["name"]: p["value"] for p in ext["parameters"]}
    assert params == {"b": 250, "d": 450, "fck": 25, "fyk": 460, "M_Ed": 180}
    assert ext["missing"] == []
    assert body["route_only"] is False
    # The vocabulary the vision model saw lists the design moment.
    vocab_text = _extract_user_text(calls[1])
    assert "M_Ed (kN·m)" in vocab_text
    assert "As (mm²)" in vocab_text


def test_extract_analysis_photo_drops_moment_from_missing(monkeypatch):
    # The mirror direction: steel given, moment capacity asked — M_Ed
    # is not an input the photo must give, so it is not missing either.
    analysis_json = (
        '{"methodKey": "rc-beam-flexure", "parameters": '
        '[{"name": "b", "value": 300, "unit": "mm"}, '
        '{"name": "d", "value": 450, "unit": "mm"}, '
        '{"name": "fck", "value": 25, "unit": "MPa"}, '
        '{"name": "fyk", "value": 460, "unit": "MPa"}, '
        '{"name": "As", "value": 1500, "unit": "mm²"}], '
        '"assumptions": [], "unclear": [], "missing": ["M_Ed"]}'
    )
    _flexure_vision(monkeypatch, analysis_json)
    res = client.post("/extract", json={"image": TINY_PNG, "methods": FLEXURE_METHODS})
    body = res.json()
    assert body["extraction"]["methodKey"] == "rc-beam-flexure"
    assert body["extraction"]["missing"] == []


def test_extract_design_photo_keeps_unrelated_missing(monkeypatch):
    # Only the answer is dropped from `missing` — a genuinely absent
    # input (the effective depth) is still reported, never hidden.
    partial_json = (
        '{"methodKey": "rc-beam-flexure", "parameters": '
        '[{"name": "b", "value": 250, "unit": "mm"}, '
        '{"name": "fck", "value": 25, "unit": "MPa"}, '
        '{"name": "fyk", "value": 460, "unit": "MPa"}, '
        '{"name": "M_Ed", "value": 180, "unit": "kN·m"}], '
        '"assumptions": [], "unclear": [], "missing": ["As", "d"]}'
    )
    _flexure_vision(monkeypatch, partial_json)
    res = client.post("/extract", json={"image": TINY_PNG, "methods": FLEXURE_METHODS})
    assert res.json()["extraction"]["missing"] == ["d"]


def test_extract_prompt_says_the_answer_is_not_missing():
    # The vision prompt tells the model in words what the filter
    # guarantees in code: a parameter the question asks for is the
    # answer, not a missing input.
    messages = extract.build_extract_messages(TINY_PNG, FLEXURE_METHODS)
    text = _extract_user_text(messages)
    assert "ASKS FOR" in text
    assert "do not list it in `missing`" in text
    assert "M_Ed (kN·m)" in text


def test_extract_prompt_without_context_has_no_notes_section():
    # No typed notes: the prompt is exactly the old shape — the notes
    # section only appears when the user actually typed something.
    messages = extract.build_extract_messages(TINY_PNG, FLEXURE_METHODS)
    text = _extract_user_text(messages)
    assert "typed these notes" not in text
    assert "Your note:" not in text


def test_extract_prompt_with_context_carries_the_notes_as_the_users_own():
    # The typed notes reach the vision model as the user's own words:
    # usable as parameters/assumptions, marked with their source, and
    # never allowed to override what the photo clearly shows.
    messages = extract.build_extract_messages(
        TINY_PNG, FLEXURE_METHODS, "simply supported, assume f_y 460"
    )
    text = _extract_user_text(messages)
    assert "simply supported, assume f_y 460" in text
    assert "typed these notes about the photo" in text
    assert "Your note: " in text
    assert "prefer the photo" in text


def test_extract_context_reaches_the_extraction_call(monkeypatch):
    # End to end: the typed notes travel with the photo to the
    # extraction call (second vision call), not as a separate message.
    calls = _clean_vision(monkeypatch)
    res = client.post(
        "/extract",
        json={
            "image": TINY_PNG,
            "methods": BEAM_METHODS,
            "context": "the diagram only — the span is 8 m",
        },
    )
    body = res.json()
    assert body["unavailable"] is None
    assert body["extraction"]["methodKey"] == "struct.beam_simply_supported"
    assert len(calls) == 2
    assert "the diagram only — the span is 8 m" in _extract_user_text(calls[1])
    # The transcription call stays a pure copy of the photo — the notes
    # are not visible text, so they never enter the transcription.
    assert "the diagram only" not in _extract_user_text(calls[0])


def test_extract_context_routes_when_photo_has_no_readable_text(monkeypatch):
    # A diagram-only photo (transcription NONE) still routes — on what
    # the user typed — instead of declining with "no readable text".
    # The route lookup must see the typed words: capture the question.
    seen = {}

    def fake_route(question, k=5):
        seen["question"] = question
        return BEAM_ROUTED, {
            "retrieval": "vector",
            "top_score": 0.9,
            "second_score": 0.5,
            "margin": 0.4,
            "confident": True,
        }

    monkeypatch.setattr(router, "retrieve_methods", fake_route)
    calls = _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", "NONE"),
            (
                "gemini",
                "gemini-3.5-flash-lite",
                '{"methodKey": "struct.beam_simply_supported", "parameters": '
                '[{"name": "span", "value": 8, "unit": "m"}], '
                '"assumptions": ["Your note: diagram only, span 8 m."], '
                '"unclear": [], "missing": []}',
            ),
        ],
    )
    res = client.post(
        "/extract",
        json={
            "image": TINY_PNG,
            "methods": BEAM_METHODS,
            "context": "diagram only, span 8 m",
        },
    )
    body = res.json()
    assert body["unavailable"] is None
    assert "diagram only, span 8 m" in seen["question"]
    assert len(calls) == 2
    assert body["extraction"]["methodKey"] == "struct.beam_simply_supported"
    assert body["route_only"] is False


def test_validate_extraction_leaves_other_methods_missing_alone():
    # The solve-for filter is keyed to the dual-mode method: a beam
    # extraction that honestly misses its span keeps the missing entry.
    out = extract.validate_extraction(
        {
            "methodKey": "struct.beam_simply_supported",
            "parameters": [{"name": "udl", "value": 10, "unit": "kN/m"}],
            "assumptions": [],
            "unclear": [],
            "missing": ["span"],
        },
        BEAM_METHODS,
    )
    assert out["missing"] == ["span"]


def test_extract_design_photo_fallback_still_drops_steel_from_missing(monkeypatch):
    # Routing unavailable (DB down): the photo falls back to the caller
    # specs — which now include M_Ed — and the solve-for filter still
    # applies, so As is not demanded as an input on the fallback path.
    monkeypatch.setattr(
        router,
        "retrieve_methods",
        lambda question, k=5: (_ for _ in ()).throw(
            rag.RetrievalFailed("The method routes could not be searched: db down")
        ),
    )
    _scripted_vision(
        monkeypatch,
        [
            ("gemini", "gemini-3.5-flash-lite", FLEXURE_TRANSCRIPTION),
            ("gemini", "gemini-3.5-flash-lite", FLEXURE_DESIGN_JSON),
        ],
    )
    res = client.post("/extract", json={"image": TINY_PNG, "methods": FLEXURE_METHODS})
    body = res.json()
    assert body["unavailable"] is None
    ext = body["extraction"]
    assert ext["methodKey"] == "rc-beam-flexure"
    assert {p["name"]: p["value"] for p in ext["parameters"]}.get("M_Ed") == 180
    assert ext["missing"] == []
    assert body["route_only"] is False
