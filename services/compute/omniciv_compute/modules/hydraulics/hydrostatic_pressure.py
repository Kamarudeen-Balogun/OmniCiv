"""hyd.hydrostatic_pressure — gauge pressure at a depth, the total force
on a vertical submerged gate, absolute pressure, and the pressure head
(White, *Fluid Mechanics*).

Method
------
Still water presses harder with depth, linearly:

    p  = ρ g h             (gauge pressure at depth h)
    F  = p_c · A           (total force: centroid pressure × area)
    p_abs = p_gauge + p_atm
    h  = p / (ρ g)         (pressure head — a pressure is a depth)

The pressure distribution on a vertical surface is a triangle — zero at
the free surface, maximum at the bottom — so its average is the pressure
at the middle: the centroid. The gate's centroid sits at
``top_depth + gate_height / 2``. The force is driven by GAUGE pressure:
the atmosphere presses on the dry side of the gate too, so the two
atmospheric pushes cancel and only the water's pressure counts.

Codes
-----
* **White — Fluid Mechanics** — the governing textbook reference for
  hydrostatics. No clause, edition or page number is cited: this is a
  method-level first principle, not a code-specific path, so the module
  carries no ``code`` field.
* Left out and flagged: inclined surfaces — the centre of pressure and
  the moment about a hinge (an inclined gate needs y_p); the gate here
  is vertical, so the centroid depth is the mid-depth.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import stress_to_mpa
from ...core.validation import Checks
from ...schemas.hydraulics.hydrostatic_pressure import HydrostaticPressureInput

VERSION = "0.1.0"
_KPA = "kPa"
_KN = "kN"
_M = "m"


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


def run(model: HydrostaticPressureInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    cite = standard_citation

    # H13 — depths and the atmospheric pressure in the units the exam gave
    # them, converted explicitly to the module's canonical m / kPa.
    converted: dict[str, bool] = {"depth": False, "top_depth": False, "gate_height": False, "gate_width": False, "p_atm": False}
    for field, label, symbol, formula in (
        ("depth", "Depth", "h", "unit-depth-mm-m"),
        ("top_depth", "Gate top depth", "h_{top}", "unit-top-depth-mm-m"),
        ("gate_height", "Gate height", "h_{gate}", "unit-gate-height-mm-m"),
        ("gate_width", "Gate width", "b_{gate}", "unit-gate-width-mm-m"),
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
                note="The exam drawing gives the dimension in mm; the calculation works in metres — the conversion is shown, not assumed.",
            ))
    if model.p_atm_unit == "MPa":
        p_mpa, p_note = stress_to_mpa(model.p_atm, "MPa")
        p_kpa = p_mpa * 1000.0
        model = model.model_copy(update={"p_atm": p_kpa})
        converted["p_atm"] = True
        steps.append(_step(
            "Atmospheric pressure in kPa",
            r"p_{atm} = p_{atm,MPa} \times 1000",
            f"p_atm = {p_note} × 1000 = {p_kpa:g} kPa",
            round(p_kpa, 3), _KPA, "unit-pressure-mpa-kpa", cite,
            note="The exam states the atmospheric pressure in MPa; the calculation works in kPa — the conversion is shown, not assumed.",
        ))

    rho = model.rho
    g = model.g
    h = model.depth
    top = model.top_depth
    gh = model.gate_height
    gw = model.gate_width
    p_atm = model.p_atm

    # ── Step 0: gauge pressure at the reported depth ─────────────────────────
    p_gauge = round(rho * g * h / 1000.0, 2)  # Pa → kPa
    steps.append(_step(
        f"Gauge pressure at {h:g} m depth",
        r"p = \rho g h",
        f"{rho:g} × {g:g} × {h:g} = {rho * g * h:,.0f} Pa = {p_gauge} {_KPA}",
        p_gauge, _KPA, "hydrostatic-pressure", cite,
        note="Pressure grows linearly with depth — 9.81 kPa per metre of water.",
    ))

    # ── Step 1: total force on the gate ──────────────────────────────────────
    # The centroid depth and its pressure are folded into this step, as in
    # the hand example: the trace stays at the same four steps the lesson
    # teaches, and the substituted line shows the centroid arithmetic.
    h_c = top + gh / 2.0
    p_c = round(rho * g * h_c / 1000.0, 2)  # Pa → kPa
    area = gh * gw
    F = round(p_c * area, 2)
    steps.append(_step(
        "Total force on the gate",
        r"F = p_c A",
        f"centroid at {top:g} + {gh:g}/2 = {h_c:g} m; "
        f"p at the centroid = {rho:g} × {g:g} × {h_c:g} = {p_c} {_KPA}; "
        f"F = {p_c} × {area:g} m² = {F} {_KN}",
        F, _KN, "pressure-force", cite,
        note="The force is the centroid pressure times the area — the pressure distribution is a triangle, and its average is the pressure at the middle.",
    ))
    checks.assert_true(
        "force_is_centroid_pressure_times_area",
        abs(F - p_c * area) <= 0.01,
        f"F = {F} kN equals the centroid pressure {p_c} kPa times the area {area:g} m².",
    )

    # ── Step 2: absolute pressure at the reported depth ──────────────────────
    p_abs = round(p_gauge + p_atm, 2)
    steps.append(_step(
        f"Absolute pressure at {h:g} m",
        r"p_{abs} = p_{gauge} + p_{atm}",
        f"{p_gauge} + {p_atm} = {p_abs} {_KPA}",
        p_abs, _KPA, "absolute-pressure", cite,
        note="Gauge pressure is measured from atmospheric; absolute pressure counts from vacuum. The gate feels only the gauge part, because air presses on its dry side too.",
    ))

    # ── Step 3: pressure head ────────────────────────────────────────────────
    head = round(p_gauge * 1000.0 / (rho * g), 2)  # kPa → Pa, then ÷ ρg
    steps.append(_step(
        f"Pressure head at {h:g} m",
        r"h = \frac{p}{\rho g}",
        f"{p_gauge * 1000.0:,.0f} ÷ ({rho:g} × {g:g}) = {head} {_M} of water",
        head, _M, "pressure-head", cite,
        note=f"A pressure and a depth are the same thing in different units — {p_gauge} kPa IS a {head} m head of water.",
    ))
    checks.assert_true(
        "head_returns_the_depth",
        abs(head - h) <= 0.01,
        f"p/ρg = {head} m — the pressure head is exactly the depth the pressure came from.",
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "p_gauge", "symbol": "p", "value": p_gauge, "unit": _KPA, "classification": "result"},
        {"key": "p_centroid", "symbol": "p_c", "value": p_c, "unit": _KPA, "classification": "result"},
        {"key": "F", "symbol": "F", "value": F, "unit": _KN, "classification": "result"},
        {"key": "p_abs", "symbol": "p_{abs}", "value": p_abs, "unit": _KPA, "classification": "result"},
        {"key": "head", "symbol": "h", "value": head, "unit": _M, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "\\rho", "name": "Fluid density", "value": f"{rho:g}", "unit": "kg/m³", "role": "given"},
        {"symbol": "g", "name": "Gravity", "value": f"{g:g}", "unit": "m/s²", "role": "given"},
        {"symbol": "h", "name": "Depth below the surface", "value": f"{h:g}", "unit": _M, "role": "derived" if converted["depth"] else "given"},
        {"symbol": "h_c", "name": "Centroid depth of the gate", "value": f"{h_c:g}", "unit": _M, "role": "derived"},
        {"symbol": "A", "name": "Gate area", "value": f"{area:g}", "unit": "m²", "role": "derived"},
        {"symbol": "p", "name": "Gauge pressure at the reported depth", "value": f"{p_gauge}", "unit": _KPA, "role": "derived"},
        {"symbol": "p_c", "name": "Pressure at the gate centroid", "value": f"{p_c}", "unit": _KPA, "role": "derived"},
        {"symbol": "F", "name": "Total hydrostatic force on the gate", "value": f"{F}", "unit": _KN, "role": "derived"},
        {"symbol": "p_{atm}", "name": "Atmospheric pressure", "value": f"{p_atm}", "unit": _KPA, "role": "derived" if converted["p_atm"] else "given"},
    ]

    assumptions = [
        "still water; atmospheric pressure acts on the dry side of the gate, so gauge pressure drives the force",
        "the gate is vertical, so the centroid depth is the mid-depth",
    ]

    # ── Plot: pressure triangle on the vertical gate ─────────────────────────
    # The gauge pressure is linear in depth, so the loading on the gate is
    # the triangle from p_top at the gate's top edge to p_bottom at its
    # bottom edge; the centroid pressure is the triangle's average.
    p_top = round(rho * g * top / 1000.0, 2)  # Pa → kPa
    p_bottom = round(rho * g * (top + gh) / 1000.0, 2)  # Pa → kPa
    plots = [
        {
            "kind": "hydrostatic_pressure",
            "format": "svg",
            "storage_path": None,
            "rho": rho,
            "g": g,
            "depth": h,
            "top_depth": top,
            "gate_height": gh,
            "gate_width": gw,
            "area": area,
            "p_top": p_top,
            "p_bottom": p_bottom,
            "p_centroid": p_c,
            "centroid_depth": h_c,
            "force": F,
            "p_gauge": p_gauge,
            "p_abs": p_abs,
            "head": head,
            "length_unit": _M,
            "pressure_unit": _KPA,
            "force_unit": _KN,
        }
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": [],
        "steps": steps,
        "plots": plots,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.hydrostatic_pressure",
            module_version=VERSION,
            formula_id="hydrostatic-pressure",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.hydrostatic_pressure",
        version=VERSION,
        domain="hydraulics",
        schema=HydrostaticPressureInput,
        fn=run,
        output_keys=["p_gauge", "p_centroid", "F", "p_abs", "head"],
        formula_ids=[
            "hydrostatic-pressure",
            "pressure-force",
            "absolute-pressure",
            "pressure-head",
        ],
    )
)
