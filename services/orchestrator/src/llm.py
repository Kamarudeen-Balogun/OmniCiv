"""Language-model clients for narration only.

The LLM writes words, never numbers. The transport is LiteLLM
(BerriAI/litellm, MIT core): one OpenAI-compatible call shape covers
every provider, instead of a hand-written client per provider. What
LiteLLM replaced is the plumbing only — the fallback ORDER, the
provider/model contract and the decline paths are unchanged:

    Groq -> Gemini -> OpenRouter -> NVIDIA -> Z.ai

Each provider is tried in turn; the first one that answers narrates.
A provider with no key is skipped, never faked. No key is ever logged
or returned.

Keys come from the environment only (GROQ_API_KEY, GEMINI_API_KEY,
OPENROUTER_API_KEY, NVIDIA_API_KEY, ZAI_API_KEY). Model overrides:
GROQ_MODEL, GEMINI_MODEL, OPENROUTER_MODEL, NVIDIA_MODEL, ZAI_MODEL.
Base-URL overrides (*_BASE_URL) exist for tests only — in production
LiteLLM's own per-provider endpoint is used, except Z.ai, whose
international endpoint (api.z.ai) is the default here.

Z.ai is the fifth lane because its terms expressly permit it: the Z.ai
Terms of Use, Additional Terms for API Services §1.a, grant "the right
to use Z.ai's API to integrate the Services into your applications or
to develop downstream systems, applications or functions to your end
users". Its free models (GLM-4.7-Flash, GLM-4.5-Flash) cost $0 in/out
on Z.ai's pricing page. The lane keeps the orchestrator's hard rules:
narration of engine-computed results only, never engineering decisions
or advice (Z.ai §1.f bars decision-making uses), prompts carry engine
results only, never personal data, and the NarrationCard marks every
narrative as language-model written with the provider named (Z.ai
§III.5.d). The other free lanes vetted 2026-11-30 (SambaNova, Cohere
trial, xKiro, Bazaarlink, Morph, Cloudflare Workers AI, api.airforce,
OVH, AI Horde, Pollinations, DeepSeek, Cerebras, Hyperbolic) were
unsafe, unverified or one-time credits only — none is wired.
"""
from __future__ import annotations

import os
import time

import litellm

# The service calls the provider APIs directly, and a stray host proxy
# must never break narration. LiteLLM builds its HTTP client from the
# host proxy environment (httpx get_environment_proxies), and that parse
# fails on bracketed IPv6 no_proxy entries such as [::1] ("Invalid
# port: ':1]'") — the same failure the old hand-written clients avoided
# with trust_env=False. So no_proxy is normalised to plain hostnames:
# Render sets no proxy variables at all, so this is a no-op in
# production; on a host that egresses through a proxy, the proxy itself
# is still honoured and localhost still bypasses it.
for _no_proxy_var in ("no_proxy", "NO_PROXY"):
    os.environ[_no_proxy_var] = "localhost,127.0.0.1"
del _no_proxy_var

# Browser User-Agent: Groq's edge 403s bare library user-agents (verified
# 2026-11-30). Gemini's OpenAI-compatible endpoint accepts it too.
# LiteLLM forwards extra_headers to the provider request.
BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)

# Gemini 2.5-flash / 2.5-flash-lite are RETIRED for new users (verified
# 2026-11-30 from Google's own 404s). Wire the 3.x flash models, not 2.5.
# "litellm_prefix" is the LiteLLM provider prefix; the model sent to
# LiteLLM is "<prefix>/<model>" unless the override already carries it.
PROVIDERS = (
    {
        "name": "groq",
        "key_env": "GROQ_API_KEY",
        "litellm_prefix": "groq",
        "base_url_env": "GROQ_BASE_URL",
        "model_env": "GROQ_MODEL",
        "default_model": "openai/gpt-oss-120b",
    },
    {
        "name": "gemini",
        "key_env": "GEMINI_API_KEY",
        "litellm_prefix": "gemini",
        "base_url_env": "GEMINI_BASE_URL",
        "model_env": "GEMINI_MODEL",
        "default_model": "gemini-3.5-flash-lite",
    },
    {
        "name": "openrouter",
        "key_env": "OPENROUTER_API_KEY",
        "litellm_prefix": "openrouter",
        "base_url_env": "OPENROUTER_BASE_URL",
        "model_env": "OPENROUTER_MODEL",
        "default_model": "openai/gpt-oss-120b",
    },
    {
        "name": "nvidia",
        "key_env": "NVIDIA_API_KEY",
        "litellm_prefix": "nvidia_nim",
        "base_url_env": "NVIDIA_BASE_URL",
        "model_env": "NVIDIA_MODEL",
        "default_model": "meta/llama-3.3-70b-instruct",
    },
    {
        "name": "zai",
        "key_env": "ZAI_API_KEY",
        # LiteLLM 1.111.1 has NO "zhipu" provider (verified 2026-12-01:
        # get_llm_provider("zhipu/...") raises "LLM Provider NOT
        # provided", so the whole Z.ai lane was dead — text and vision).
        # Z.ai's API is OpenAI-compatible, so route it through LiteLLM's
        # generic OpenAI provider with api_base: the model id sent to
        # Z.ai is the bare id (glm-4.7-flash / glm-4.6v-flash).
        "litellm_prefix": "openai",
        "base_url": "https://api.z.ai/api/paas/v4",
        "base_url_env": "ZAI_BASE_URL",
        "model_env": "ZAI_MODEL",
        "default_model": "glm-4.7-flash",
    },
)

LLM_TIMEOUT_S = 60.0

# A rate-limited lane (429) is transient — the free tiers reset within
# the minute, and the next lane may be fine anyway. One retry of the
# SAME provider after a short wait, before the fallback chain moves
# on: a 429 on every lane used to fail the whole call at once, and a
# follow-up whose classifier failed that way came back unread. The
# delay is module-level so tests can set it to 0.
_RATE_LIMIT_RETRY_DELAY_S = 5.0


def _is_rate_limit(exc: BaseException) -> bool:
    """True when the failure looks like rate limiting: a RateLimit
    error class, a 429 status, or the words 'rate limit'."""
    name = type(exc).__name__
    text = str(exc)
    return "RateLimit" in name or "429" in text or "rate limit" in text.lower()


def _complete_with_rate_limit_retry(
    provider: dict, messages: list[dict], model_override: str | None = None
) -> str:
    """One completion, retried once on a rate limit: the provider gets
    a second chance after a short wait before the fallback chain moves
    on. Any other failure raises at once — a bad request will not heal
    by waiting."""
    try:
        return _call_one(provider, messages, model_override)
    except Exception as exc:  # noqa: BLE001 - retried once, then raised
        if not _is_rate_limit(exc):
            raise
        time.sleep(_RATE_LIMIT_RETRY_DELAY_S)
        return _call_one(provider, messages, model_override)


def _call_one(provider: dict, messages: list[dict], model_override: str | None = None) -> str:
    """`_complete_one` with the call shape each caller already used:
    two args when no override, three with one — the same shapes the
    fallback chain always called it with."""
    if model_override is None:
        return _complete_one(provider, messages)
    return _complete_one(provider, messages, model_override)

# Output cap for every LLM completion (narration + vision extraction).
# 1200 cut long follow-up answers off mid-derivation (the saved-path F2
# failures, 2026-12-02): the service's own step 4 was still writing when
# the cap hit. The model never computes — it narrates the engine's
# results and answers follow-up / conditional questions about them
# (what-if a longer span, a different load, a design check), so the cap
# has to leave room for a full step-by-step derivation plus citations
# and a conditional answer. 4000 does that, and every lane's model
# supports far more. Override in Render with LLM_MAX_TOKENS; a bad
# value falls back to the default, never to an uncapped call.
try:
    MAX_TOKENS = max(256, int(os.environ.get("LLM_MAX_TOKENS", "4000").strip() or "4000"))
except ValueError:
    MAX_TOKENS = 4000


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


def _litellm_model(provider: dict, model: str) -> str:
    """LiteLLM model string for a provider: "<prefix>/<model>".

    An override that already carries the prefix (e.g. "groq/llama-...")
    is used as-is.
    """
    prefix = provider["litellm_prefix"]
    if model.startswith(prefix + "/"):
        return model
    return f"{prefix}/{model}"


def _complete_one(
    provider: dict, messages: list[dict], model_override: str | None = None
) -> str:
    key = os.environ.get(provider["key_env"], "").strip()
    model = (
        model_override
        or os.environ.get(provider["model_env"], "").strip()
        or provider["default_model"]
    )
    headers = {"User-Agent": BROWSER_UA}
    if provider["name"] == "openrouter":
        headers["HTTP-Referer"] = os.environ.get(
            "NEXT_PUBLIC_APP_URL", "https://omniciv-web.onrender.com"
        )
        headers["X-Title"] = "OmniCiv"
    kwargs: dict = {
        "model": _litellm_model(provider, model),
        "messages": messages,
        "max_tokens": MAX_TOKENS,
        "timeout": LLM_TIMEOUT_S,
        "api_key": key,
        "extra_headers": headers,
    }
    # Gemini via LiteLLM rejects `temperature` for gemini-3.5-flash-lite
    # (verified 2026-12-01: litellm.UnsupportedParamsError, and the param
    # is absent from its supported-params list) — omit it there; the
    # other lanes accept it.
    if provider["name"] != "gemini":
        kwargs["temperature"] = 0.2
    # base_url_env lets tests point a provider at a local mock; Z.ai also
    # carries its own default (the international endpoint, not LiteLLM's
    # open.bigmodel.cn default). In production the default public
    # endpoint is always used for the first four providers.
    base_url = os.environ.get(provider["base_url_env"], "").strip() or provider.get(
        "base_url", ""
    )
    if base_url:
        kwargs["api_base"] = base_url
    try:
        resp = litellm.completion(**kwargs)
    except Exception as exc:  # noqa: BLE001 - the loop tries the next provider
        raise AllProvidersFailed(f"{provider['name']}: {exc}") from exc
    try:
        text = resp.choices[0].message.content
    except (KeyError, IndexError, TypeError, AttributeError) as exc:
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
            return provider["name"], model, _complete_with_rate_limit_retry(provider, messages)
        except Exception as exc:  # noqa: BLE001 - try the next provider
            errors.append(f"{provider['name']}: {exc}")
    if not errors:
        raise AllProvidersFailed("No language provider is configured.")
    raise AllProvidersFailed("All language providers failed: " + "; ".join(errors))


# Vision (image) extraction — "Solve from a photo". Only two providers can
# read an image, so only these two are tried, in this order:
#
#   Gemini gemini-3.5-flash-lite (multimodal) -> Z.ai glm-4.6v-flash (free vision)
#
# The vision model EXTRACTS ONLY — which calculation the photo asks for, the
# parameters with values + units, the conditions/assumptions stated, and
# what is unclear or missing. It never computes, never solves, never
# invents a value. The extracted parameters go to the user for review and
# editing before anything is solved, and the solve itself runs through the
# compute engine on the normal path.
VISION_PROVIDERS = (
    {
        "provider": "gemini",
        "model_env": "GEMINI_VISION_MODEL",
        "default_model": "gemini-3.5-flash-lite",
    },
    {
        "provider": "zai",
        "model_env": "ZAI_VISION_MODEL",
        "default_model": "glm-4.6v-flash",
    },
)


def complete_vision(messages: list[dict]) -> tuple[str, str, str]:
    """Try each vision-capable provider in order; return (provider, model, text).

    Raises AllProvidersFailed when neither vision provider is configured or
    both fail. The caller decides what to do then — the photo flow declines
    plainly instead of guessing an extraction.
    """
    by_name = {p["name"]: p for p in PROVIDERS}
    errors: list[str] = []
    for vision in VISION_PROVIDERS:
        provider = by_name[vision["provider"]]
        if not os.environ.get(provider["key_env"], "").strip():
            continue
        model = (
            os.environ.get(vision["model_env"], "").strip() or vision["default_model"]
        )
        try:
            return provider["name"], model, _complete_with_rate_limit_retry(
                provider, messages, model_override=model
            )
        except Exception as exc:  # noqa: BLE001 - try the next provider
            errors.append(f"{provider['name']}: {exc}")
    if not errors:
        raise AllProvidersFailed("No vision provider is configured.")
    raise AllProvidersFailed("All vision providers failed: " + "; ".join(errors))
