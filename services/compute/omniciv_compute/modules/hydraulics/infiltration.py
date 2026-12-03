"""hyd.infiltration — losses and the Φ-index of a storm (Chow, Maidment
& Mays, *Applied Hydrology*).

Method
------
The storm's water balance closes, and the Φ-index spreads the losses
evenly over the storm:

    L  = P − R                  (total losses — rainfall minus runoff)
    Φ  = L / t                  (Φ-index: the steady loss rate that,
                                spread over the storm, accounts for
                                all the losses)

Any hour raining harder than Φ contributes runoff; any hour at or below
it contributes none. In an hour raining 20 mm with Φ = 12 mm/hr, 8 mm
becomes excess.

Codes
-----
* **Chow — Applied Hydrology** — the governing textbook reference for
  the Φ-index and the storm water balance. No clause, edition or page
  number is cited: this is a method-level first principle, not a
  code-specific path, so the module carries no ``code`` field.
* Left out and flagged: time-varying infiltration — Horton's decay
  curve and Green–Ampt (no engine module); the losses here lump
  infiltration, interception and depression storage together.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.hydraulics.infiltration import InfiltrationInput

VERSION = "0.1.0"
_MM = "mm"
_MM_HR = "mm/hr"


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    s = {
        "label": label,
        "expression": expression,
        "substituted": substituted,
        "value": value,
        "unit": unit,
        "formula_id": formula_id,
        "citation": citation,
    }
    if note is not None:
        s["note"] = note
    return s


def run(model: InfiltrationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    P = model.rainfall_mm
    R = model.runoff_mm
    t = model.duration_hr

    # ── Step 1: storm total (given) ──────────────────────────────────────────
    steps.append(_step(
        "Storm total",
        r"P\ \text{(given)}",
        f"{P:g} {_MM} of rain fell in {t:g} hours",
        P, _MM, "storm-total", cite,
        note="The rain that fell — the starting point for everything downstream.",
    ))

    # ── Step 2: runoff depth (given) ─────────────────────────────────────────
    steps.append(_step(
        "Runoff depth",
        r"R\ \text{(given)}",
        f"{R:g} {_MM} measured as runoff at the outlet",
        R, _MM, "runoff-depth", cite,
        note="The part of the storm that became runoff — the rest never reached the channel.",
    ))

    # ── Step 3: total losses ─────────────────────────────────────────────────
    L = round(P - R, 2)
    steps.append(_step(
        "Total losses",
        r"L = P - R",
        f"{P:g} − {R:g} = {L:g} {_MM}",
        L, _MM, "infiltration-losses", cite,
        note="Rainfall minus runoff is the water the catchment kept — infiltration, interception and storage.",
    ))
    checks.assert_true("losses_non_negative", L >= 0, f"total losses L = {L:g} mm must be ≥ 0")

    # ── Step 4: Φ-index ──────────────────────────────────────────────────────
    phi = round(L / t, 2)
    steps.append(_step(
        "Φ-index",
        r"\Phi = \frac{L}{t}",
        f"{L:g} ÷ {t:g} = {phi} {_MM_HR}",
        phi, _MM_HR, "phi-index", cite,
        note="A steady loss rate: any hour raining harder than Φ contributes runoff; any hour at or below it contributes none.",
    ))

    # ── Checks and limitations ───────────────────────────────────────────────
    checks.assert_true(
        "water_balance_closes",
        abs((L + R) - P) <= 1e-9 * max(P, 1.0),
        f"{L:g} + {R:g} = {P:g} mm — the water balance closes.",
    )
    limitations.append(
        "the Φ-index spreads the losses evenly over the storm — a simplification: real infiltration is fastest at the start, when the soil is dry"
    )
    limitations.append(
        "losses here lump infiltration, interception and depression storage together"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "losses", "symbol": "L", "value": L, "unit": _MM, "classification": "result"},
        {"key": "phi_index", "symbol": "\\Phi", "value": phi, "unit": _MM_HR, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "P", "name": "Storm rainfall", "value": f"{P:g}", "unit": _MM, "role": "given"},
        {"symbol": "R", "name": "Runoff depth", "value": f"{R:g}", "unit": _MM, "role": "given"},
        {"symbol": "t", "name": "Storm duration", "value": f"{t:g}", "unit": "hr", "role": "given"},
        {"symbol": "L", "name": "Losses", "value": f"{L:g}", "unit": _MM, "role": "derived"},
        {"symbol": "\\Phi", "name": "Φ-index", "value": f"{phi}", "unit": _MM_HR, "role": "derived"},
    ]

    assumptions = [
        "the Φ-index spreads the losses evenly over the storm — a simplification: real infiltration is fastest at the start, when the soil is dry",
        "losses here lump infiltration, interception and depression storage together",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "infiltration_balance",
                "format": "svg",
                "storage_path": None,
                # The water balance P = R + L, in mm — the stacked bar is
                # the balance itself, and Φ = L/t is the steady loss rate
                # the bar's loss segment accumulates at.
                "rainfall_mm": P,
                "runoff_mm": R,
                "losses_mm": L,
                "phi_mm_hr": phi,
                "duration_hr": t,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.infiltration",
            module_version=VERSION,
            formula_id="phi-index",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.infiltration",
        version=VERSION,
        domain="hydraulics",
        schema=InfiltrationInput,
        fn=run,
        output_keys=["losses", "phi_index"],
        formula_ids=[
            "storm-total",
            "runoff-depth",
            "infiltration-losses",
            "phi-index",
        ],
    )
)
