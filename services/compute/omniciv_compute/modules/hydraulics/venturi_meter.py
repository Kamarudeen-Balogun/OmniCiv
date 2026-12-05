"""hyd.venturi_meter — the Venturi meter: continuity through the
contraction, Bernoulli for the pressure drop, and the head difference
(White, *Fluid Mechanics*).

Method
------
Water is (for our purposes) incompressible, so continuity holds at
every section, and with no loss Bernoulli holds between the upstream
section and the throat:

    A₁ = (π/4)·D₁² ;  V₁ = Q / A₁        (continuity, upstream)
    A₂ = (π/4)·D₂² ;  V₂ = Q / A₂        (continuity, throat)
    Δp = ½·ρ·(V₂² − V₁²)                 (Bernoulli, horizontal meter)
    Δh = Δp / (ρ·g)                      (head difference)

Halving the diameter quarters the area, so the throat velocity is four
times the upstream velocity — and the pressure drop is what a Venturi
meter measures: measure it and you know the discharge. The upstream
velocity is the same flow the engine's pipe-flow example carries
(hyd.pipe_flow on Q = 0.1 m³/s through a 0.3 m pipe also returns
V = 1.4147 m/s), so the two examples agree on the same water.

Codes
-----
* **White — Fluid Mechanics** — the governing textbook reference for
  continuity and Bernoulli. No clause, edition or page number is
  cited: this is a method-level first principle, not a code-specific
  path, so the module carries no ``code`` field.
* Left out and flagged: discharge from a measured Δp (the meter used
  backwards — Q = A₂·√(2Δp/ρ(1−β⁴)) is not implemented); the
  discharge coefficient / real-meter head loss (ideal Bernoulli only);
  non-horizontal meters (no elevation term); compressible flow.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.validation import Checks
from ...schemas.hydraulics.venturi_meter import VenturiMeterInput

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_MS = "m/s"
_M3S = "m³/s"
_KPA = "kPa"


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


def run(model: VenturiMeterInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    cite = standard_citation

    # H13 — diameters and discharge in the units the exam gave them,
    # converted explicitly to the module's canonical m / m³/s.
    converted: dict[str, bool] = {"D1": False, "D2": False, "Q": False}
    for field, label, symbol, formula in (
        ("D1", "Upstream diameter", "D_1", "unit-diameter1-mm-m"),
        ("D2", "Throat diameter", "D_2", "unit-diameter2-mm-m"),
    ):
        if getattr(model, f"{field}_unit") == "mm":
            given = getattr(model, field)
            v_m = given / 1000.0
            model = model.model_copy(update={field: v_m})
            converted[field] = True
            steps.append(_step(
                f"{label} in metres",
                rf"{symbol} = {symbol}_{{mm}} / 1000",
                f"{label.lower()} = {given:g} mm ÷ 1000 = {v_m:g} m",
                round(v_m, 3), _M, formula, cite,
                note="The exam drawing gives the diameter in mm; the calculation works in metres — the conversion is shown, not assumed.",
            ))
    if model.Q_unit != "m3/s":
        q_si, q_note = flow_to_m3_s(model.Q, model.Q_unit)
        model = model.model_copy(update={"Q": q_si})
        converted["Q"] = True
        steps.append(_step(
            "Discharge in m³/s",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note}",
            round(q_si, 6), _M3S, "unit-flow-to-m3s", cite,
            note="The exam states the discharge in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))

    D1 = model.D1
    D2 = model.D2
    Q = model.Q
    rho = model.rho
    g = model.g

    # ── Step 0: upstream area ────────────────────────────────────────────────
    A1 = math.pi / 4.0 * D1 * D1
    steps.append(_step(
        "Upstream area",
        r"A_1 = \frac{\pi}{4}D_1^2",
        f"(π/4) × {D1:g}² = {A1:.6f} {_M2}",
        round(A1, 6), _M2, "venturi-area", cite,
        note="Area grows with the square of diameter — halving the diameter quarters the area.",
    ))

    # ── Step 1: upstream velocity (continuity) ───────────────────────────────
    V1 = Q / A1
    steps.append(_step(
        "Upstream velocity (continuity)",
        r"V_1 = \frac{Q}{A_1}",
        f"{Q:g} ÷ {A1:.6f} = {V1:.4f} {_MS}",
        round(V1, 4), _MS, "venturi-velocity", cite,
        note="Continuity: what flows in must flow out, so the velocity follows the area.",
    ))

    # ── Step 2: throat area ──────────────────────────────────────────────────
    A2 = math.pi / 4.0 * D2 * D2
    area_ratio = (D2 / D1) ** 2
    halved = abs(D2 * 2.0 - D1) < 1.0e-9
    steps.append(_step(
        "Throat area",
        r"A_2 = \frac{\pi}{4}D_2^2",
        f"(π/4) × {D2:g}² = {A2:.6f} {_M2}",
        round(A2, 6), _M2, "venturi-area", cite,
        note=f"A₂/A₁ = (D₂/D₁)² = {area_ratio:.3g} — the throat is {area_ratio:.3g} of the upstream area"
             + (" — the diameter halved" if halved else ""),
    ))

    # ── Step 3: throat velocity (continuity) ─────────────────────────────────
    V2 = Q / A2
    steps.append(_step(
        "Throat velocity (continuity)",
        r"V_2 = \frac{Q}{A_2}",
        f"{Q:g} ÷ {A2:.6f} = {V2:.4f} {_MS}",
        round(V2, 4), _MS, "venturi-velocity", cite,
        note=f"{V2 / V1:.3g}× the upstream velocity — the same discharge squeezed through {area_ratio:.3g} of the area.",
    ))
    checks.assert_true(
        "continuity_closes",
        abs(V1 * A1 - Q) <= 1e-9 * max(Q, 1.0) and abs(V2 * A2 - Q) <= 1e-9 * max(Q, 1.0),
        f"Q = V₁A₁ = V₂A₂ = {Q:g} m³/s at both sections.",
    )

    # ── Step 4: pressure drop (Bernoulli) ────────────────────────────────────
    dp = round(0.5 * rho * (V2 * V2 - V1 * V1) / 1000.0, 2)  # Pa → kPa
    steps.append(_step(
        "Pressure drop (Bernoulli)",
        r"\Delta p = \tfrac12\rho\left(V_2^2 - V_1^2\right)",
        f"½ × {rho:g} × ({V2:.4f}² − {V1:.4f}²) = {dp * 1000.0:,.0f} Pa = {dp} {_KPA}",
        dp, _KPA, "venturi-pressure", cite,
        note=f"Faster water carries more kinetic energy, so its pressure must fall — that is Bernoulli. The {dp} kPa drop is what a Venturi meter measures.",
    ))
    checks.assert_true(
        "pressure_falls_where_velocity_rises",
        V2 > V1 and dp > 0,
        f"The throat is faster ({V2:.2f} vs {V1:.2f} m/s) and lower in pressure by {dp} kPa — Bernoulli's trade, in the right direction.",
    )

    # ── Step 5: head difference ──────────────────────────────────────────────
    dh = round(dp * 1000.0 / (rho * g), 2)  # kPa → Pa, then ÷ ρg
    steps.append(_step(
        "Head difference",
        r"\Delta h = \frac{\Delta p}{\rho g}",
        f"{dp * 1000.0:,.0f} ÷ ({rho:g} × {g:g}) = {dh} {_M}",
        dh, _M, "venturi-head", cite,
        note=f"As a head: the throat's piezometric level sits {dh} m below the upstream level — readable on two standpipes.",
    ))

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "V1", "symbol": "V_1", "value": round(V1, 4), "unit": _MS, "classification": "intermediate"},
        {"key": "V2", "symbol": "V_2", "value": round(V2, 4), "unit": _MS, "classification": "result"},
        {"key": "dp", "symbol": "\\Delta p", "value": dp, "unit": _KPA, "classification": "result"},
        {"key": "dh", "symbol": "\\Delta h", "value": dh, "unit": _M, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "Q", "name": "Discharge", "value": f"{Q:g}", "unit": _M3S, "role": "derived" if converted["Q"] else "given"},
        {"symbol": "D_1", "name": "Upstream diameter", "value": f"{D1:g}", "unit": _M, "role": "derived" if converted["D1"] else "given"},
        {"symbol": "D_2", "name": "Throat diameter", "value": f"{D2:g}", "unit": _M, "role": "derived" if converted["D2"] else "given"},
        {"symbol": "A_1", "name": "Upstream area", "value": f"{A1:.6f}", "unit": _M2, "role": "derived"},
        {"symbol": "A_2", "name": "Throat area", "value": f"{A2:.6f}", "unit": _M2, "role": "derived"},
        {"symbol": "V_1", "name": "Upstream velocity", "value": f"{V1:.4f}", "unit": _MS, "role": "derived"},
        {"symbol": "V_2", "name": "Throat velocity", "value": f"{V2:.4f}", "unit": _MS, "role": "derived"},
        {"symbol": "\\Delta p", "name": "Pressure drop to the throat", "value": f"{dp}", "unit": _KPA, "role": "derived"},
        {"symbol": "\\Delta h", "name": "Head difference", "value": f"{dh}", "unit": _M, "role": "derived"},
    ]

    assumptions = [
        "horizontal meter (no elevation change); ideal flow with no head loss — a real meter loses a little head and reads slightly less than this",
    ]
    if Q == 0.1 and D1 == 0.3:
        # The course's worked meter shares its flow with the pipe-flow
        # example; the note is only true for that flow, so it is only
        # stated for it.
        assumptions.append(
            "the upstream velocity 1.4147 m/s is the same flow the engine's pipe-flow example carries, so the two examples agree on the same water"
        )

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": [
            "ideal Bernoulli — no head loss and no discharge coefficient; a real meter reads slightly less than the ideal pressure drop",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "venturi_meter",
                "format": "svg",
                "storage_path": None,
                "D1": D1,
                "D2": D2,
                "Q": Q,
                "A1": round(A1, 6),
                "A2": round(A2, 6),
                "V1": round(V1, 4),
                "V2": round(V2, 4),
                "dp": dp,
                "dh": dh,
                "length_unit": _M,
                "velocity_unit": _MS,
                "pressure_unit": _KPA,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.venturi_meter",
            module_version=VERSION,
            formula_id="venturi-pressure",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.venturi_meter",
        version=VERSION,
        domain="hydraulics",
        schema=VenturiMeterInput,
        fn=run,
        output_keys=["V1", "V2", "dp", "dh"],
        formula_ids=[
            "venturi-area",
            "venturi-velocity",
            "venturi-pressure",
            "venturi-head",
        ],
    )
)
