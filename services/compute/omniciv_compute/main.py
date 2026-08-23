"""FastAPI application for the OmniCiv compute engine.

Exposes the module registry: discovery (`GET /modules`), computation
(`POST /compute/{module_key}`), and dry-run validation
(`POST /validate/{module_key}`). Routes are backed by the registry so a new
module becomes available without editing this file (docs/COMPUTE_MODULES.md §4).
"""
from __future__ import annotations

from fastapi import FastAPI, HTTPException

from . import __version__
from .core import registry

app = FastAPI(title="OmniCiv Compute Engine", version=__version__)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "engine_version": __version__}


@app.get("/modules")
def list_modules() -> list[dict]:
    """List registered deterministic methods and their input schemas."""
    return registry.describe_all()


@app.post("/validate/{module_key}")
def validate(module_key: str, payload: dict) -> dict:
    module = registry.get(module_key)
    if module is None:
        raise HTTPException(status_code=404, detail=f"Unknown module: {module_key}")
    return module.validate(payload.get("inputs", {}))


@app.post("/compute/{module_key}")
def compute(module_key: str, payload: dict) -> dict:
    module = registry.get(module_key)
    if module is None:
        raise HTTPException(status_code=404, detail=f"Unknown module: {module_key}")
    # Validation, sanity checks, unit-safety, provenance, and the Worked
    # Calculation `steps[]` are produced inside module.run().
    return module.run(payload.get("inputs", {}), payload.get("standard_citation"))
