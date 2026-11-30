"""OmniCiv orchestrator — FastAPI service.

Plans workflows, retrieves citations, calls the compute engine, and
synthesizes narrative. It NEVER computes engineering numbers itself
(docs/GUARDRAILS.md): every number in a narrative comes from the engine,
checked by the number guard in guard.py. The language model only writes
the words around those numbers, through the fallback chain
Groq -> Gemini -> OpenRouter -> NVIDIA. With no provider configured (or
when every provider fails, or the draft fails the guard) the response
falls back to a plain template built purely from engine data.

Endpoints:
  GET  /health      — status + which providers are configured (names only)
  GET  /providers  — configured providers and their models (no secrets)
  POST /orchestrate — run the plan -> compute -> verify -> draft pipeline
"""
from __future__ import annotations

import os

from fastapi import FastAPI
from pydantic import BaseModel, Field

from . import compute_client, guard, llm
from .prompts import build_user_message, load_system_prompt

app = FastAPI(title="OmniCiv Orchestrator", version="0.1.0")

SYSTEM_PROMPT = load_system_prompt()
PLAN = ["classify", "retrieve_formula", "validate_inputs", "compute", "verify", "draft"]


class EngineResult(BaseModel):
    """The engine's own output, as the web tier stores it (WorkedExample).

    The orchestrator accepts this for narration of an already-saved
    analysis. It must carry provenance (moduleKey + moduleVersion) —
    a result without provenance is refused, never narrated.
    """

    title: str = ""
    summary: str = ""
    status: str = "ok"
    inputs: list[dict] = Field(default_factory=list)
    results: list[dict] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    steps: list[dict] = Field(default_factory=list)
    checks: list[dict] = Field(default_factory=list)
    provenance: dict = Field(default_factory=dict)


class OrchestrateRequest(BaseModel):
    goal: str
    module_key: str | None = None
    inputs: dict | None = None
    standard_citation: str | None = None
    compute_result: EngineResult | None = None
    context: dict = Field(default_factory=dict)


def _citations(result: dict) -> list[str]:
    out: list[str] = []
    standard = (result.get("provenance") or {}).get("standard")
    if standard:
        out.append(standard)
    for step in result.get("steps", []) or []:
        citation = step.get("citation")
        if citation and citation not in out:
            out.append(citation)
    return out


def _narrate(result: dict, goal: str) -> tuple[str, dict, bool]:
    """Draft the narrative. Returns (narrative, narrated_by, guarded).

    guarded=True means the LLM draft failed the number guard and was
    replaced by the template — the caller should say so.
    """
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": build_user_message(result, goal)},
    ]
    try:
        provider, model, text = llm.complete_with_fallback(messages)
    except llm.AllProvidersFailed:
        return guard.template_narrative(result), {"provider": "template", "model": None}, False
    bad = guard.check_narrative(text, result)
    if bad:
        return (
            guard.template_narrative(result),
            {"provider": "template", "model": None, "rejected_provider": provider},
            True,
        )
    return text, {"provider": provider, "model": model}, False


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "orchestrator",
        "providers": llm.configured_providers(),
        "engine_url_configured": bool(os.environ.get("COMPUTE_URL")),
    }


@app.get("/providers")
def providers() -> dict:
    return {"providers": llm.configured_providers()}


@app.post("/orchestrate")
def orchestrate(req: OrchestrateRequest) -> dict:
    goal = req.goal.strip()
    if not goal:
        return {
            "plan": PLAN,
            "selected": None,
            "citations": [],
            "compute_calls": [],
            "narrative": "",
            "narrated_by": {"provider": "none", "model": None},
            "guarded": False,
            "goal": req.goal,
            "unavailable": "No goal was given.",
        }

    # 1-2. Classify + retrieve: the module is named by the caller; the
    # citation set comes from the engine's own steps and provenance.
    if req.compute_result is not None:
        result = req.compute_result.model_dump()
        provenance = result.get("provenance") or {}
        if not provenance.get("moduleKey") or not provenance.get("moduleVersion"):
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The stored result has no provenance, so it cannot be narrated.",
            }
        if result.get("status") == "validation_error":
            return {
                "plan": PLAN,
                "selected": provenance.get("moduleKey"),
                "citations": _citations(result),
                "compute_calls": [
                    {"module_key": provenance.get("moduleKey"), "status": "reused"}
                ],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The stored run failed validation, so there is nothing to narrate.",
            }
        compute_calls = [{"module_key": provenance.get("moduleKey"), "status": "reused"}]
        selected = provenance.get("moduleKey")
    else:
        if not req.module_key or req.inputs is None:
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "Give a module and inputs, or a stored engine result, to narrate.",
            }
        # Validate the module exists before spending a compute call.
        try:
            modules = compute_client.list_modules()
        except compute_client.EngineUnreachable as exc:
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": str(exc),
            }
        known = {m.get("key") for m in modules}
        if req.module_key not in known:
            return {
                "plan": PLAN,
                "selected": None,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": f"Unknown module: {req.module_key}.",
            }
        # 3. Compute — the engine, never the LLM.
        try:
            result = compute_client.compute(
                req.module_key, req.inputs, req.standard_citation
            )
        except compute_client.EngineError as exc:
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": str(exc),
            }
        if result.get("status") not in ("ok", "anomaly"):
            return {
                "plan": PLAN,
                "selected": req.module_key,
                "citations": [],
                "compute_calls": [{"module_key": req.module_key, "status": "failed"}],
                "narrative": "",
                "narrated_by": {"provider": "none", "model": None},
                "guarded": False,
                "goal": goal,
                "unavailable": "The engine could not run these inputs.",
            }
        compute_calls = [{"module_key": req.module_key, "status": "ok"}]
        selected = req.module_key

    # 4. Verify: failed engine checks are surfaced to the narrative, never hidden.
    # 5. Draft: LLM words only, over engine numbers only, with the guard.
    narrative, narrated_by, guarded = _narrate(result, goal)
    return {
        "plan": PLAN,
        "selected": selected,
        "citations": _citations(result),
        "compute_calls": compute_calls,
        "narrative": narrative,
        "narrated_by": narrated_by,
        "guarded": guarded,
        "goal": goal,
        "unavailable": None,
    }
