"""FastAPI application for the OmniCiv compute engine.

Exposes the module registry: discovery (`GET /modules`), computation
(`POST /compute/{module_key}`), and dry-run validation
(`POST /validate/{module_key}`). Routes are backed by the registry so a new
module becomes available without editing this file (docs/COMPUTE_MODULES.md §4).
Excel export (`POST /export/xlsx/{module_key}`) re-runs the same module and
renders the run as a workbook — the numbers in the file are the engine's own
output, never a re-typed copy.
Uncertainty propagation (`POST /uncertainty/{module_key}`) runs the module
at its nominal inputs plus a batch of sampled input payloads — drawn by the
caller, which owns payload semantics (e.g. the beam span → support rule) —
and summarises the spread of each result with seeded, reproducible
statistics (see `core/uncertainty.py`).
"""
from __future__ import annotations

import io

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse

from . import __version__
from .core import provenance, registry
from .core.assumption_impact import compute_impacts
from .core.uncertainty import spearman, summarize
from .export_xlsx import XLSX_MEDIA_TYPE, build_workbook

app = FastAPI(title="OmniCiv Compute Engine", version=__version__)

MIN_UNCERTAINTY_SAMPLES = 50
MAX_UNCERTAINTY_SAMPLES = 5000
# A run whose samples mostly fail is refused, not answered from the few
# that happened to survive — the uncertainty is pushing inputs outside
# the module's valid range, and a spread over survivors would mislead.
MAX_UNCERTAINTY_FAILURE_FRACTION = 0.10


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


@app.post("/assumption-impact/{module_key}")
def assumption_impact(module_key: str, payload: dict) -> dict:
    """Assumption-impact checking: re-run the module at its baseline inputs,
    then relax each declared assumption (one governing input, bisected until
    the verifying check flips) and report the boundary, the percentage
    headroom, and the headline result at the last passing run.

    A module with no declarations returns an empty impacts list. An
    assumption with no computable relaxation is reported
    "not_quantifiable — stated, not checked", never with a fabricated
    number. When the baseline run itself is an anomaly, the check verdicts
    from the anomaly payload are still reported — never invented results.
    Unknown module (404); invalid baseline inputs (422)."""
    module = registry.get(module_key)
    if module is None:
        raise HTTPException(status_code=404, detail=f"Unknown module: {module_key}")
    try:
        return compute_impacts(module_key, payload.get("inputs", {}), payload.get("standard_citation"))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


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


def _numeric_top_level(inputs: dict) -> dict[str, float]:
    """Top-level numeric inputs of a payload — bare numbers, or engine
    quantity objects ({value, unit}) read by their value. The same scope
    the web tier's what-if uses: specimen rows and load lists are not
    single numbers and are never sampled."""
    out: dict[str, float] = {}
    for key, value in inputs.items():
        if isinstance(value, bool):
            continue
        if isinstance(value, (int, float)):
            out[key] = float(value)
        elif isinstance(value, dict):
            v = value.get("value")
            if isinstance(v, (int, float)) and not isinstance(v, bool):
                out[key] = float(v)
    return out


@app.post("/uncertainty/{module_key}")
def uncertainty(module_key: str, payload: dict) -> dict:
    """Propagate input uncertainty through a module.

    The caller sends the nominal inputs plus a batch of sampled input
    payloads it drew (seeded, so the same request reproduces exactly) —
    the caller owns payload semantics, the engine only runs modules.
    Each sample is one full run of the module; the response summarises
    the spread of every result (mean, sd, p5/p95, min/max) and ranks
    which sampled inputs drive each result (Spearman rank correlation).

    Refused, never answered from too little: an unknown module (404), a
    nominal run that fails validation (422), too few / too many samples
    (422), or more than 10% failed samples (422). A few failed samples
    are reported honestly in `samples_failed` and excluded from the
    statistics.
    """
    module = registry.get(module_key)
    if module is None:
        raise HTTPException(status_code=404, detail=f"Unknown module: {module_key}")

    nominal = payload.get("nominal")
    samples = payload.get("samples")
    if not isinstance(nominal, dict):
        raise HTTPException(status_code=422, detail="nominal inputs are required")
    if not isinstance(samples, list):
        raise HTTPException(status_code=422, detail="samples are required")
    if not (MIN_UNCERTAINTY_SAMPLES <= len(samples) <= MAX_UNCERTAINTY_SAMPLES):
        raise HTTPException(
            status_code=422,
            detail=f"samples must be between {MIN_UNCERTAINTY_SAMPLES} and {MAX_UNCERTAINTY_SAMPLES}",
        )
    sample_dicts = [s for s in samples if isinstance(s, dict)]
    if len(sample_dicts) != len(samples):
        raise HTTPException(status_code=422, detail="every sample must be an input payload")

    nominal_out = module.run(nominal, payload.get("standard_citation"))
    if nominal_out.get("status") not in ("ok", "anomaly"):
        raise HTTPException(
            status_code=422,
            detail={"errors": nominal_out.get("errors") or "Nominal computation failed"},
        )
    nominal_results = {
        r["key"]: r
        for r in nominal_out.get("results", [])
        if isinstance(r.get("value"), (int, float)) and not isinstance(r.get("value"), bool)
    }

    # One full run per sample; a failed sample is counted, never silently
    # dropped from the denominator.
    sample_results: list[dict[str, float]] = []
    sample_inputs: list[dict[str, float]] = []
    failed = 0
    for sample in sample_dicts:
        out = module.run(sample, payload.get("standard_citation"))
        if out.get("status") not in ("ok", "anomaly"):
            failed += 1
            continue
        values = {
            r["key"]: float(r["value"])
            for r in out.get("results", [])
            if isinstance(r.get("value"), (int, float)) and not isinstance(r.get("value"), bool)
        }
        sample_results.append(values)
        sample_inputs.append(_numeric_top_level(sample))
    if failed / len(sample_dicts) > MAX_UNCERTAINTY_FAILURE_FRACTION:
        raise HTTPException(
            status_code=422,
            detail=(
                f"{failed} of {len(sample_dicts)} samples failed — the uncertainty "
                "pushes inputs outside this method's valid range too often to "
                "summarise honestly. Narrow the uncertainties and try again."
            ),
        )
    if not sample_results:
        raise HTTPException(status_code=422, detail="every sample failed")

    results = []
    for key, nominal_row in nominal_results.items():
        values = [s[key] for s in sample_results if key in s]
        if not values:
            continue
        stats = summarize(values)
        results.append(
            {
                "key": key,
                "symbol": nominal_row.get("symbol") or key,
                "label": nominal_row.get("label") or key,
                "unit": nominal_row.get("unit") or "",
                "nominal": float(nominal_row["value"]),
                **stats,
            }
        )

    # Sensitivity: which sampled inputs move each result. An input only
    # counts if it actually varied across the samples.
    varied_keys = sorted(
        {
            key
            for row in sample_inputs
            for key, value in row.items()
            if any(other.get(key) != value for other in sample_inputs)
        }
    )
    drivers: list[dict] = []
    best_abs_rho: dict[str, float] = {}
    for row in results:
        key = row["key"]
        pairs = [
            (input_key, spearman(
                [s.get(input_key) for s in sample_inputs],
                [s.get(key) for s in sample_results],
            ))
            for input_key in varied_keys
            if all(input_key in s for s in sample_inputs) and all(key in s for s in sample_results)
        ]
        # Drop the pairs the correlation itself refused (constant series).
        ranked = sorted(
            ({"input": k, "rho": round(rho, 3)} for k, rho in pairs if rho != 0),
            key=lambda d: -abs(d["rho"]),
        )
        for t in ranked:
            best_abs_rho[t["input"]] = max(best_abs_rho.get(t["input"], 0.0), abs(t["rho"]))
        drivers.append({"result": key, "top": ranked[:3]})
    overall = sorted(
        (
            {"input": input_key, "max_abs_rho": round(rho, 3)}
            for input_key, rho in best_abs_rho.items()
            if rho > 0
        ),
        key=lambda d: -d["max_abs_rho"],
    )

    return {
        "status": "ok",
        "module_key": module.key,
        "results": results,
        "drivers": drivers,
        "overall_drivers": overall,
        "samples_requested": len(sample_dicts),
        "samples_succeeded": len(sample_results),
        "samples_failed": failed,
        "seed": payload.get("seed"),
        "provenance": {
            "input_hash": provenance.input_hash(
                {
                    "module_key": module.key,
                    "nominal": nominal,
                    "samples": sample_dicts,
                    "seed": payload.get("seed"),
                }
            ),
            "module_key": module.key,
            "module_version": module.version,
            "engine_version": __version__,
        },
    }
