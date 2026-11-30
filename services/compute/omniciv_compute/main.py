"""FastAPI application for the OmniCiv compute engine.

Exposes the module registry: discovery (`GET /modules`), computation
(`POST /compute/{module_key}`), and dry-run validation
(`POST /validate/{module_key}`). Routes are backed by the registry so a new
module becomes available without editing this file (docs/COMPUTE_MODULES.md §4).
Excel export (`POST /export/xlsx/{module_key}`) re-runs the same module and
renders the run as a workbook — the numbers in the file are the engine's own
output, never a re-typed copy.
"""
from __future__ import annotations

import io

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse

from . import __version__
from .core import registry
from .export_xlsx import XLSX_MEDIA_TYPE, build_workbook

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


@app.post("/export/xlsx/{module_key}")
def export_xlsx(module_key: str, payload: dict) -> StreamingResponse:
    """Download the module's run as an Excel workbook (inputs, results, worked
    calculation with formula beside each value, checks, assumptions,
    provenance). The run happens here, from the same validated inputs the
    compute endpoint takes — the web tier passes the analysis's stored inputs,
    so the file always matches the saved analysis. A validation failure is a
    422 with the errors, never a stale or empty file."""
    module = registry.get(module_key)
    if module is None:
        raise HTTPException(status_code=404, detail=f"Unknown module: {module_key}")
    result = module.run(payload.get("inputs", {}), payload.get("standard_citation"))
    if result.get("status") not in ("ok", "anomaly"):
        raise HTTPException(
            status_code=422,
            detail={"errors": result.get("errors") or "Computation failed"},
        )
    data = build_workbook(module.key, module.version, payload.get("inputs", {}), result)
    safe_key = module_key.replace("/", "_")
    return StreamingResponse(
        io.BytesIO(data),
        media_type=XLSX_MEDIA_TYPE,
        headers={"Content-Disposition": f'attachment; filename="{safe_key}.xlsx"'},
    )
