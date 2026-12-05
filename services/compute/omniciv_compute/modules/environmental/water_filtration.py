"""env.water_filtration — rapid sand filtration sizing: design flow Q and
filtration rate v → total filter area A = Q/v, area per bed (rounded up to
whole m²), the actual rate on the rounded-up beds, the rate with one bed
out of service, and the backwash water per day with its share of
production. Design mode sizes the beds; check mode verifies beds already
sized.

Method
------
The sizing is one division, done in hourly units (filtration rates are
per hour, so the daily flow comes down to an hourly rate first):

    Q_h = Q / 24
    A = Q_h / v
    A_f = ceil(A / n)          design mode — whole m², rounded UP
    A_prov = n · A_f
    v_actual = Q_h / A_prov
    v_one_out = Q_h / ((n − 1) · A_f)      when n > 1
    V_bw = v_bw · t_bw · A_f · n · (backwashes per bed per day)
    backwash % = V_bw / Q · 100

Rounding UP matters: rounding down would leave the actual rate above the
design rate. The actual rate is therefore always at or under the design
rate in design mode; in check mode it is the verdict — beds that give
v_actual > v fail honestly, with the numbers shown.

Codes
-----
* **Ten States Standards — Recommended Standards for Water Works** — the
  governing practice reference for the design rate (rapid sand filtration
  at about 5 m/h). No clause number is cited: the rate is a GIVEN design
  input, and the module computes everything else from first principles.
  The WHO Guidelines for Drinking-water Quality set the treated-water
  targets (turbidity below 1 NTU, free chlorine residual 0.2–0.5 mg/L at
  the tap) that the filter exists to meet — they do not size the filter.
* The CT tables, the jar test and coagulant dosing are NOT in this module
  (disinfection is env.water_disinfection; coagulation has no engine
  module). Filter-media depth, head loss and run length are outside this
  module — flagged in the schema docstring and left out.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.environmental.water_filtration import WaterFiltrationInput

VERSION = "0.1.0"
_M3_DAY = "m³/day"
_M3_H = "m³/h"
_M2 = "m²"
_M_H = "m/h"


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


def run(model: WaterFiltrationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the design flow in the unit the exam gave it, converted
    # explicitly to the module's canonical m³/day.
    flow_converted = False
    if model.flow_unit != "m3/day":
        q_m3s, q_note = flow_to_m3_s(model.flow_m3_day, model.flow_unit)
        q_m3d = q_m3s * 86400.0
        model = model.model_copy(update={"flow_m3_day": q_m3d})
        flow_converted = True
        steps.append(_step(
            "Design flow in m³/day",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note} = {q_m3d:g} m³/day",
            round(q_m3d, 3), _M3_DAY, "unit-flow-to-m3day", cite,
            note="The exam states the flow in L/s or m³/s; the calculation works in m³/day — the conversion is shown, not assumed.",
        ))

    Q = model.flow_m3_day
    v = model.filtration_rate
    n = model.n_beds
    # Pint owns the only unit conversion in the module: daily flow to the
    # hourly rate the filtration rate is stated in.
    Q_h = magnitude(quantity({"value": Q, "unit": "m**3/day"}), "m**3/hour")

    # ── Step 1: hourly flow ─────────────────────────────────────────────────
    steps.append(_step(
        "Design flow in m³ per hour",
        r"Q_h = Q \div 24",
        f"{Q:,.0f} ÷ 24 = {Q_h:.2f} {_M3_H}",
        round(Q_h, 2), _M3_H, "filter-flow", cite,
        note="Filtration rates are per hour, so the daily flow has to come down to an hourly rate first.",
    ))

    # ── Step 2: total filter area ───────────────────────────────────────────
    A = Q_h / v
    steps.append(_step(
        "Total filter area",
        r"A = \frac{Q_h}{v}",
        f"{Q_h:.2f} ÷ {v:g} = {A:.2f} {_M2}",
        round(A, 2), _M2, "filter-area", cite,
        note="The whole sizing: area is flow divided by rate. Slower filtration means a bigger plant.",
    ))
    checks.assert_true("area_positive", A > 0, f"total filter area A = {A:.2f} m² must be positive")

    # ── Step 3: area per bed ────────────────────────────────────────────────
    if model.solve_for == "design":
        A_f_raw = A / n
        A_f = math.ceil(A_f_raw)
        steps.append(_step(
            "Area per bed",
            r"A_f = \frac{A}{n}",
            f"{A:.2f} ÷ {n} = {A_f_raw:.2f} {_M2} — rounded UP to {A_f} {_M2} each",
            A_f, _M2, "filter-per-bed", cite,
            note=f"{n} beds of {A_f} m² give {n * A_f} m² in total. Rounded UP — rounding down would leave the actual rate above the design rate.",
        ))
    else:
        A_f = float(model.bed_area)  # type: ignore[arg-type]  # required by the schema in check mode
        steps.append(_step(
            "Area provided by the given beds",
            r"A_{prov} = n \times A_f",
            f"{n} × {A_f:g} = {n * A_f:.2f} {_M2} (required {A:.2f} {_M2})",
            round(n * A_f, 2), _M2, "filter-provided-area", cite,
            note=(
                f"check mode: the beds are given, and they provide {n * A_f:.2f} m² against "
                f"{A:.2f} m² required — the provided area is enough"
                if n * A_f >= A
                else f"check mode: the beds are given, but they provide only {n * A_f:.2f} m² "
                f"against {A:.2f} m² required — the provided area falls short"
            ),
        ))
    A_prov = n * A_f

    # ── Step 4: actual filtration rate ──────────────────────────────────────
    v_actual = Q_h / A_prov
    _one_out_note = ""
    if n > 1:
        _v_one_out = Q_h / ((n - 1) * A_f)
        _one_out_note = (
            f" With one bed out of service the rate rises to {_v_one_out:.2f} m/h, "
            + (
                f"above the {v:g} m/h design rate — the plant runs faster during backwash, or carries a standby bed."
                if _v_one_out > v
                else f"still at or under the {v:g} m/h design rate, so the plant meets the rate even with one bed out."
            )
        )
    else:
        _one_out_note = " With only one bed there is no one-bed-out case to check."
    steps.append(_step(
        "Actual filtration rate",
        r"v_{actual} = \frac{Q_h}{A_{prov}}",
        f"{Q_h:.2f} ÷ {A_prov:.2f} = {v_actual:.2f} {_M_H} (design rate {v:g} {_M_H})",
        round(v_actual, 2), _M_H, "filter-actual-rate", cite,
        note=(
            f"v_actual = {v_actual:.2f} m/h ≤ the design rate {v:g} m/h, so the rate stands — "
            "the beds as built filter at or under the design rate." + _one_out_note
            if v_actual <= v
            else f"v_actual = {v_actual:.2f} m/h > the design rate {v:g} m/h, so the beds FAIL "
            "the rate check — the water filters faster than designed." + _one_out_note
        ),
    ))
    checks.assert_true(
        "actual_rate_under_design",
        v_actual <= v,
        f"actual filtration rate {v_actual:.2f} m/h must not exceed the design rate {v:g} m/h",
    )

    # ── One bed out of service ──────────────────────────────────────────────
    v_one_out: float | None = None
    if n > 1:
        v_one_out = Q_h / ((n - 1) * A_f)
        if v_one_out > v:
            limitations.append(
                f"with one bed out of service the rate rises to {v_one_out:.2f} m/h, above the "
                f"{v:g} m/h design rate — the plant runs faster during backwash, or carries a "
                "standby bed"
            )

    # ── Step 5: backwash water per day ──────────────────────────────────────
    t_bw_h = model.backwash_duration_min / 60.0
    V_bw = model.backwash_rate * t_bw_h * A_f * n * model.backwashes_per_day
    bw_pct = V_bw / Q * 100.0
    steps.append(_step(
        "Backwash water per day",
        r"V_{bw} = v_{bw}\,t_{bw}\,A_f \times n \times N_{bw}",
        f"{model.backwash_rate:g} × ({model.backwash_duration_min:g}/60) × {A_f:g} × {n} × {model.backwashes_per_day:g} "
        f"= {V_bw:.2f} {_M3_DAY} — {bw_pct:.2f}% of production",
        round(V_bw, 2), _M3_DAY, "filter-backwash", cite,
        note="Backwash is not free water: it goes back through the filters. It is why the plant is sized on net, not gross, production.",
    ))
    checks.assert_true("backwash_non_negative", V_bw >= 0, f"backwash water {V_bw:.2f} m³/day must be ≥ 0")

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "Q_m3_h", "symbol": "Q_h", "value": round(Q_h, 2), "unit": _M3_H, "classification": "intermediate"},
        {"key": "filter_area", "symbol": "A", "value": round(A, 2), "unit": _M2, "classification": "result"},
        {"key": "bed_area", "symbol": "A_f", "value": A_f, "unit": _M2, "classification": "result"},
        {"key": "area_provided", "symbol": "A_{prov}", "value": round(A_prov, 2), "unit": _M2, "classification": "result"},
        {"key": "v_actual", "symbol": "v_{actual}", "value": round(v_actual, 2), "unit": _M_H, "classification": "result"},
        {"key": "backwash_m3_day", "symbol": "V_{bw}", "value": round(V_bw, 2), "unit": _M3_DAY, "classification": "result"},
        {"key": "backwash_pct", "symbol": "%_{bw}", "value": round(bw_pct, 2), "unit": "%", "classification": "result"},
    ]
    if v_one_out is not None:
        results.append(
            {"key": "v_one_out", "symbol": "v_{one\\ out}", "value": round(v_one_out, 2), "unit": _M_H, "classification": "result"}
        )

    parameters: list[dict] = [
        {"symbol": "solve\\_for", "name": "Mode", "value": model.solve_for, "unit": "", "role": "given"},
        {"symbol": "Q", "name": "Design flow", "value": f"{Q:,.0f}", "unit": _M3_DAY, "role": "derived" if flow_converted else "given"},
        {"symbol": "v", "name": "Filtration rate", "value": f"{v:g}", "unit": _M_H, "role": "given"},
        {"symbol": "n", "name": "Number of filter beds", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "v_{bw}", "name": "Backwash rate", "value": f"{model.backwash_rate:g}", "unit": _M_H, "role": "given"},
        {"symbol": "t_{bw}", "name": "Backwash duration", "value": f"{model.backwash_duration_min:g}", "unit": "min", "role": "given"},
        {"symbol": "N_{bw}", "name": "Backwashes per bed per day", "value": f"{model.backwashes_per_day:g}", "unit": "", "role": "given"},
        {"symbol": "Q_h", "name": "Design flow (hourly)", "value": f"{Q_h:.2f}", "unit": _M3_H, "role": "derived"},
        {"symbol": "A", "name": "Total filter area", "value": f"{A:.2f}", "unit": _M2, "role": "derived"},
        {"symbol": "A_f", "name": "Area per filter", "value": f"{A_f:g}", "unit": _M2, "role": "derived"},
        {"symbol": "A_{prov}", "name": "Area provided", "value": f"{A_prov:.2f}", "unit": _M2, "role": "derived"},
        {"symbol": "v_{actual}", "name": "Actual filtration rate", "value": f"{v_actual:.2f}", "unit": _M_H, "role": "derived"},
        {"symbol": "V_{bw}", "name": "Backwash water per day", "value": f"{V_bw:.2f}", "unit": _M3_DAY, "role": "derived"},
        {"symbol": "%_{bw}", "name": "Backwash share of production", "value": f"{bw_pct:.2f}", "unit": "%", "role": "derived"},
    ]
    if v_one_out is not None:
        parameters.append(
            {"symbol": "v_{one\\ out}", "name": "Rate with one bed out of service", "value": f"{v_one_out:.2f}", "unit": _M_H, "role": "derived"}
        )

    assumptions = [
        "rapid sand filtration at the given design rate — the rate is a design input, not looked up from a table",
        "bed area rounded UP to whole m² in design mode, so the actual rate stays at or under the design rate",
        "one backwash per bed per day by default — the backwash volume scales with the backwashes-per-day input",
        "the backwash share is reported, not judged — the plant is sized on net, not gross, production",
    ]
    limitations.extend([
        "filter-media depth, head loss and run length are outside this module — they set when a run ends, not the area",
        "slow sand filtration (0.1–0.2 m/h) is the same arithmetic with a slower rate — no separate path is needed",
    ])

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
                "kind": "filter_beds",
                "format": "svg",
                "storage_path": None,
                # The module sizes area only, not bed shape: each bed is
                # drawn square, side √A_f — a disclosed schematic, the same
                # convention as the axial bar's square section. Bed depth
                # (media depth) is outside the module, so the 3D blocks use
                # a nominal 1 m height, also disclosed.
                "n_beds": n,
                "bed_area": A_f,
                "bed_side_m": round(math.sqrt(A_f), 2),
                "total_area": round(A, 2),
                "area_provided": round(A_prov, 2),
                "filtration_rate": v,
                "v_actual": round(v_actual, 2),
                "v_one_out": round(v_one_out, 2) if v_one_out is not None else None,
                "Q_m3_h": round(Q_h, 2),
                "backwash_m3_day": round(V_bw, 2),
                "backwash_pct": round(bw_pct, 2),
                "length_unit": "m",
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="env.water_filtration",
            module_version=VERSION,
            formula_id="filter-area",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="env.water_filtration",
        version=VERSION,
        domain="environmental",
        schema=WaterFiltrationInput,
        fn=run,
        output_keys=["Q_m3_h", "filter_area", "bed_area", "area_provided", "v_actual", "backwash_m3_day", "backwash_pct", "v_one_out"],
        formula_ids=[
            "filter-flow",
            "filter-area",
            "filter-per-bed",
            "filter-provided-area",
            "filter-actual-rate",
            "filter-backwash",
        ],
    )
)
