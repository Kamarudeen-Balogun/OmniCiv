"""OmniCiv orchestrator — FastAPI stub.

Plans workflows, retrieves citations (RAG), calls the compute engine, and
synthesizes narrative. It NEVER computes engineering numbers itself
(docs/GUARDRAILS.md). This is a scaffold placeholder for the Phase 1 build.
"""
from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="OmniCiv Orchestrator", version="0.1.0")


class OrchestrateRequest(BaseModel):
    goal: str
    context: dict = {}


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/orchestrate")
def orchestrate(req: OrchestrateRequest) -> dict:
    # TODO (Phase 1): classify → retrieve formula+citation → call compute engine
    # → verify checks → synthesize narrative (no invented numbers).
    return {
        "plan": ["classify", "retrieve_formula", "validate_inputs", "compute", "verify", "draft"],
        "selected": None,
        "citations": [],
        "compute_calls": [],
        "narrative": "Not implemented in scaffold.",
        "goal": req.goal,
    }
