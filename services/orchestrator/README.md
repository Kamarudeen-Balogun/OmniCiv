# services/orchestrator — LLM orchestration (wired 2026-11-30)

The **orchestrator** plans workflows, selects methods, retrieves citations,
and writes narrative. It **never computes engineering numbers** — it calls
`services/compute` for all math and echoes those values with their
provenance (docs/ARCHITECTURE.md §3.3, docs/GUARDRAILS.md).

## What it does

`POST /orchestrate` runs plan → compute → verify → draft:

1. **Classify** the request → domain + method (e.g. `geotech.triaxial`).
   The module must exist in the engine's registry or the request is declined.
2. **Compute** by calling the compute engine with a validated, unit-tagged
   input payload — or narrate a stored engine result passed as
   `compute_result` (the web tier's saved analyses). Never computes itself.
3. **Verify** that the engine's physical sanity checks passed; failed checks
   are surfaced in the narrative, never hidden.
4. **Draft** the narrative with a language model, over the engine's numbers
   only. Every number in the draft is checked by the **number guard**
   (`src/guard.py`): a draft containing a number the engine did not produce
   is discarded and replaced by a plain template built purely from engine
   data. If a metric was not computed, the narrative says it is unavailable
   — never estimated.

## Language providers (narrative only)

Transport is **LiteLLM** (BerriAI/litellm, MIT core): one OpenAI-compatible
call shape covers every provider, replacing the four hand-written clients
(refactored 2026-11-30 — same fallback order, same provider/model contract,
same guard and decline paths; the outer loop still tries each provider in
turn, LiteLLM handles the per-provider call). Fallback order:
**Groq → Gemini → OpenRouter → NVIDIA → Z.ai**. Keys come from the environment
only — never in code, never logged, never returned:

| Provider | Key env | Default model |
| --- | --- | --- |
| Groq | `GROQ_API_KEY` | `openai/gpt-oss-120b` |
| Gemini | `GEMINI_API_KEY` | `gemini-3.5-flash-lite` |
| OpenRouter | `OPENROUTER_API_KEY` | `openai/gpt-oss-120b` |
| NVIDIA | `NVIDIA_API_KEY` | `meta/llama-3.3-70b-instruct` |
| Z.ai | `ZAI_API_KEY` | `glm-4.7-flash` |

Model overrides: `GROQ_MODEL`, `GEMINI_MODEL`, `OPENROUTER_MODEL`,
`NVIDIA_MODEL`, `ZAI_MODEL`. Base-URL overrides (`*_BASE_URL`) exist for tests only.
A provider with no key is skipped. With no key at all the service still
answers — with the template narrative — and says so.

Notes: Gemini 2.5-flash / 2.5-flash-lite are retired for new users; wire
the 3.x flash models. Agent Router is not used (terms risk). Groq's edge
403s bare library user-agents, so the client sends a browser User-Agent
(LiteLLM `extra_headers`). Z.ai is the fifth lane because its terms
expressly permit it (Terms of Use, Additional Terms for API Services
§1.a: integrate the API into your applications "to your end users");
its Flash models are free ($0 in/out) and it does not train on API data.
The lane keeps the orchestrator's hard rules — narration only, never
engineering decisions (Z.ai §1.f), prompts carry engine results only,
and the NarrationCard marks every narrative as language-model written
with the provider named (Z.ai §III.5.d). The other free lanes vetted
2026-11-30 (SambaNova, Cohere trial, xKiro, Bazaarlink, Morph,
Cloudflare Workers AI, api.airforce, OVH, AI Horde, Pollinations,
DeepSeek, Cerebras, Hyperbolic) were unsafe, unverified or one-time
credits only — none is wired. To enable the Z.ai lane, create a key in
the z.ai console and set `ZAI_API_KEY` on the orchestrator service in
Render (already declared in render.yaml as a `sync: false` secret).

Proxy note: LiteLLM builds its HTTP client from the host proxy
environment, and httpx's parse of that environment fails on bracketed
IPv6 `no_proxy` entries such as `[::1]`. `src/llm.py` normalises
`no_proxy`/`NO_PROXY` to `localhost,127.0.0.1` at import (a no-op on
Render, which sets no proxy variables); a configured proxy itself is
still honoured. Do not remove that normalisation without re-testing
narration on a host that sets proxy variables.

## Endpoints

- `GET /health` — status + configured providers (names only) + whether
  `COMPUTE_URL` is set.
- `GET /providers` — configured providers and their models (no secrets).
- `POST /orchestrate` — `{goal, module_key?, inputs?, standard_citation?,
  compute_result?}` → `{plan, selected, citations, compute_calls,
  narrative, narrated_by, guarded, goal, unavailable}`. `guarded: true`
  means the LLM draft failed the number guard and was replaced.

## Layout

```
prompts/                # LLM system prompts (the operating contract)
src/
├── main.py             # FastAPI app: /health, /providers, /orchestrate
├── compute_client.py   # engine calls (GET /modules, POST /compute/*)
├── llm.py              # provider clients + fallback chain
├── guard.py            # number guard + template narrative
└── prompts.py          # system prompt loader + user-message builder
tests/
└── test_orchestrator.py  # pytest: guard, fallback, decline paths
```

Run tests: `python -m pytest tests/ -q` (needs `pip install pytest`).

## Web wiring

The web app calls the orchestrator from `lib/orchestrator/narrate.ts`
(server-only) via `POST /api/analyses/narrate`, and shows it on the saved
analysis page as the "Explained in plain language" card
(`components/analyses/NarrationCard.tsx`). `ORCHESTRATOR_URL` is set in
`render.yaml`. Until the orchestrator service exists on Render the card
says narration is not set up yet.

> The original seed specs (`agent_architecture_rules.md`,
> `omniciv-agent-instructions.md` at the repo root) are consolidated and expanded
> into `prompts/orchestrator_system.md`.
