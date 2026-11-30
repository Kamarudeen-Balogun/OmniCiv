"""Language-model clients for narration only.

The LLM writes words, never numbers. Every provider here speaks the
OpenAI-compatible ``/chat/completions`` shape, so one small client covers
the whole fallback chain: Groq -> Gemini -> OpenRouter -> NVIDIA.

Keys come from the environment only (GROQ_API_KEY, GEMINI_API_KEY,
OPENROUTER_API_KEY, NVIDIA_API_KEY). A provider with no key is skipped,
never faked. No key is ever logged or returned.
"""
from __future__ import annotations

import os

import httpx

# Browser User-Agent: Groq's edge 403s bare library user-agents (verified
# 2026-11-30). Gemini's OpenAI-compatible endpoint accepts it too.
BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)

# Gemini 2.5-flash / 2.5-flash-lite are RETIRED for new users (verified
# 2026-11-30 from Google's own 404s). Wire the 3.x flash models, not 2.5.
PROVIDERS = (
    {
        "name": "groq",
        "key_env": "GROQ_API_KEY",
        "base_url": "https://api.groq.com/openai/v1",
        "base_url_env": "GROQ_BASE_URL",
        "model_env": "GROQ_MODEL",
        "default_model": "openai/gpt-oss-120b",
    },
    {
        "name": "gemini",
        "key_env": "GEMINI_API_KEY",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "base_url_env": "GEMINI_BASE_URL",
        "model_env": "GEMINI_MODEL",
        "default_model": "gemini-3.5-flash-lite",
    },
    {
        "name": "openrouter",
        "key_env": "OPENROUTER_API_KEY",
        "base_url": "https://openrouter.ai/api/v1",
        "base_url_env": "OPENROUTER_BASE_URL",
        "model_env": "OPENROUTER_MODEL",
        "default_model": "openai/gpt-oss-120b",
    },
    {
        "name": "nvidia",
        "key_env": "NVIDIA_API_KEY",
        "base_url": "https://integrate.api.nvidia.com/v1",
        "base_url_env": "NVIDIA_BASE_URL",
        "model_env": "NVIDIA_MODEL",
        "default_model": "meta/llama-3.3-70b-instruct",
    },
)

LLM_TIMEOUT_S = 60.0


class AllProvidersFailed(Exception):
    """Every configured provider failed (or none is configured)."""


def configured_providers() -> list[dict]:
    """Providers with a key set, in fallback order. Names + models only."""
    out = []
    for p in PROVIDERS:
        key = os.environ.get(p["key_env"], "").strip()
        if not key:
            continue
        out.append(
            {
                "name": p["name"],
                "model": os.environ.get(p["model_env"], "").strip()
                or p["default_model"],
            }
        )
    return out


def _complete_one(provider: dict, messages: list[dict]) -> str:
    key = os.environ.get(provider["key_env"], "").strip()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {key}",
        "User-Agent": BROWSER_UA,
    }
    if provider["name"] == "openrouter":
        headers["HTTP-Referer"] = os.environ.get(
            "NEXT_PUBLIC_APP_URL", "https://omniciv-web.onrender.com"
        )
        headers["X-Title"] = "OmniCiv"
    model = os.environ.get(provider["model_env"], "").strip() or provider["default_model"]
    # base_url_env lets tests point a provider at a local mock; in
    # production the default public endpoint is always used.
    base_url = os.environ.get(provider["base_url_env"], "").strip() or provider["base_url"]
    # trust_env=False: the service calls the provider APIs directly; a stray
    # host proxy must never break narration (see compute_client).
    with httpx.Client(timeout=LLM_TIMEOUT_S, trust_env=False) as client:
        res = client.post(
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "model": model,
                "messages": messages,
                "temperature": 0.2,
                "max_tokens": 1200,
            },
        )
        res.raise_for_status()
        data = res.json()
    try:
        text = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise AllProvidersFailed(f"{provider['name']}: unreadable reply") from exc
    if not isinstance(text, str) or not text.strip():
        raise AllProvidersFailed(f"{provider['name']}: empty reply")
    return text.strip()


def complete_with_fallback(messages: list[dict]) -> tuple[str, str, str]:
    """Try each configured provider in order; return (provider, model, text).

    Raises AllProvidersFailed when no provider is configured or all fail.
    The caller decides what to do then — the orchestrator falls back to a
    template narrative built purely from engine data, never to a guess.
    """
    errors: list[str] = []
    for provider in PROVIDERS:
        if not os.environ.get(provider["key_env"], "").strip():
            continue
        model = os.environ.get(provider["model_env"], "").strip() or provider["default_model"]
        try:
            return provider["name"], model, _complete_one(provider, messages)
        except Exception as exc:  # noqa: BLE001 - try the next provider
            errors.append(f"{provider['name']}: {exc}")
    if not errors:
        raise AllProvidersFailed("No language provider is configured.")
    raise AllProvidersFailed("All language providers failed: " + "; ".join(errors))
