"""hyd.sewer_design — gravity sewer design for circular pipes by the Manning
equation.

    fill angle:    θ = 2·arccos(1 − 2y/D)
    flow area:     A = (D²/8)(θ − sin θ)
    wetted perim:  P = D·θ/2
    hyd. radius:   R = A / P
    velocity:      V = (1/n)·R^(2/3)·S^(1/2)        (Manning)
    discharge:     Q = V·A                          (continuity)
    slope invert:  S = (Q·n / (A·R^(2/3)))²         (closed form)

The circular-geometry kernel is REUSED from ``hyd.manning`` (``_geometry``
and ``_solve_normal_depth``) — not copied — so a sewer flow
computed here agrees with a Manning flow computed there for the same pipe,
depth, roughness and slope.

Solve-for
---------
* ``check`` — a built pipe: discharge and velocity at a stated depth
  (default full bore) and at full bore. The self-cleansing check follows
  the sewer type: foul sewers are checked at one-third of the design
  flow when Q_design is given (at the stated depth otherwise, stated as
  a limitation); surface-water sewers are checked at full bore.
* ``diameter`` — the smallest standard diameter (150, 225, 300, 375, 450,
  525, 600, 750, 900, 1050, 1200 mm) whose full-bore capacity carries the
  design flow, with the actual flow depth at the design flow (Manning
  normal-depth bisection) and the velocity at that depth, plus the
  self-cleansing velocity at one-third of the design flow (foul) or at
  full bore (surface water).
* ``slope`` — the bed slope carrying the design flow at a stated design
  fill (default 0.80 D), from the closed-form Manning inversion, plus
  the same self-cleansing velocity as the diameter mode.

A velocity below the self-cleansing minimum means solids settle in the
pipe, and a pipe that cannot carry the design flow without surcharging
(y > D) is refused: both are returned as anomalies, never silently passed.
The self-cleansing minimum depends on the sewer type, per Water UK's
Sewerage Sector Guidance, Appendix C (Design and Construction Guidance):
a foul sewer must reach 0.75 m/s at one-third of the design flow
(§C7.2.3(3)); a surface-water sewer must reach 1.0 m/s at pipe-full
flow (§B6(9)). An explicit ``v_min`` overrides the type default. The
maximum velocity (default 3.0 m/s) is a user-settable design criterion,
stated as an assumption — not a value this module derives.

A run that reaches a design carries the circular-pipe section as a
``channel_section`` plot — the same plot kind hyd.manning emits, from the
same circular-geometry kernel, so the section agrees with a Manning run
on the same pipe. A run refused before any design exists (no diameter can
carry the flow, or the normal depth cannot be found) carries no plot; a
run whose velocity fails the limits keeps its plot, like the settlement
exceedance — the section is the geometry, not a pass.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s, upstream_step
from ...core.validation import Checks
from ...schemas.hydraulics.sewer_design import SewerDesignInput
from .manning import _geometry, _solve_normal_depth

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_M3S = "m³/s"
_MS = "m/s"
_G = 9.81  # gravitational acceleration, m/s²

# Nominal standard diameters (m) the design picks from.
STANDARD_DIAMETERS = (0.15, 0.225, 0.30, 0.375, 0.45, 0.525, 0.60, 0.75, 0.90, 1.05, 1.20)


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


def _manning_at(D: float, y: float, n: float, S: float):
    """Manning flow in a circular pipe of diameter D at depth y — the
    hyd.manning kernel. Returns (A, P, R, V, Q, theta)."""
    area, perim, _top, theta = _geometry("circular", 0.0, 0.0, D, y)
    R = area / perim
    V = (1.0 / n) * R ** (2.0 / 3.0) * math.sqrt(S)
    Q = V * area
    return area, perim, R, V, Q, theta


# Self-cleansing minima by sewer type (Water UK Sewerage Sector Guidance,
# Appendix C): foul 0.75 m/s at one-third design flow (§C7.2.3(3));
# surface water 1.0 m/s at pipe-full flow (§B6(9)).
_TYPE_V_MIN = {"foul": 0.75, "surface_water": 1.0}


def _sc_note(V_sc: float, v_min: float, where: str) -> str:
    """State the self-cleansing comparison for the velocity happening."""
    if V_sc >= v_min:
        return (
            f"V = {V_sc:.3f} m/s ≥ {v_min:g} m/s at {where}, so the flow is "
            "self-cleansing — solids stay moving"
        )
    return (
        f"V = {V_sc:.3f} m/s < {v_min:g} m/s at {where}, so the flow is too "
        "slow to self-cleanse — solids will settle and the design is refused"
    )


def _max_note(V: float, v_max: float) -> str:
    """State the maximum-velocity comparison for the velocity happening."""
    if V <= v_max:
        return f"V = {V:.3f} m/s ≤ {v_max:g} m/s, so no scour risk"
    return (
        f"V = {V:.3f} m/s > {v_max:g} m/s, so the flow would scour the pipe "
        "wall and joints and the design is refused"
    )


def _self_cleansing(D, n, S, Q_design, sewer_type, standard_citation):
    """Self-cleansing velocity for the sewer type.

    Foul: the velocity at one-third of the design flow (Manning normal
    depth from the hyd.manning kernel). Surface water: the full-bore
    velocity. Returns ``(V_sc, where, steps, ok, detail)`` — ``steps`` is
    the normal-depth trace for the foul case (empty for surface water),
    ``ok`` is False when the foul normal depth cannot be solved. A foul
    sewer WITHOUT a design flow has no one-third-flow velocity: returns
    ``(None, ...)`` and the caller falls back to the stated-depth
    velocity with a limitation saying so.
    """
    if sewer_type == "surface_water":
        _a, _p, _R, V_f, _Q, _th = _manning_at(D, D, n, S)
        return V_f, "full bore", [], True, ""
    if Q_design is None:
        return None, "", [], True, ""
    y3, nd_steps, ok, nd_detail = _solve_normal_depth(
        "circular", 0.0, 0.0, D, n, S, Q_design / 3.0, standard_citation
    )
    if not ok:
        return None, "", nd_steps, False, nd_detail
    _a, _p, _R, V3, _Q, _th = _manning_at(D, y3, n, S)
    return V3, f"one-third design flow (y/D = {y3 / D:.3f})", nd_steps, True, ""


def run(model: SewerDesignInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    solve_for = model.solve_for
    n = model.n
    sewer_type = model.sewer_type
    v_min = model.v_min if model.v_min is not None else _TYPE_V_MIN[sewer_type]
    v_min_source = (
        "explicit v_min"
        if model.v_min is not None
        else f"{sewer_type} default {v_min:g} m/s (Sewerage Sector Guidance, App. C "
             + ("§C7.2.3(3)" if sewer_type == "foul" else "§B6(9)")
    )
    v_max = model.v_max
    if model.upstream is not None:
        # H6 — the design flow carried forward from the runoff run.
        up = model.upstream
        model = model.model_copy(update={"Q_design": float(up.value)})
        steps.append(upstream_step(up.module_key, up.output_key, float(up.value), "m³/s", up.label))
    elif model.Q_design is not None and model.Q_unit != "m3/s":
        # H13 — the design flow in the unit the exam gave it, converted
        # explicitly to m³/s.
        q_si, q_note = flow_to_m3_s(model.Q_design, model.Q_unit)
        model = model.model_copy(update={"Q_design": q_si})
        steps.append(_step(
            "Design flow in m³/s",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note}",
            round(q_si, 6), "m³/s", "unit-flow-to-m3s", standard_citation,
            note="The exam states the flow in L/s or m³/day; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))
    Q_design = model.Q_design
    D = model.D
    S = model.bed_slope

    # ── Shared: full-bore capacity of a diameter ─────────────────────────────
    def _full_capacity(d: float, slope: float):
        area_f, _p, R_f, V_f, Q_f, _th = _manning_at(d, d, n, slope)
        return area_f, R_f, V_f, Q_f

    if solve_for == "check":
        depth_ratio = model.depth_ratio if model.depth_ratio is not None else 1.0
        y = depth_ratio * D
        area, perim, R, V, Q, theta = _manning_at(D, y, n, S)
        area_f, _R_f, V_f, Q_f = _full_capacity(D, S)

        steps.append(_step(
            "Fill angle",
            r"\theta = 2\arccos\!\left(1 - \dfrac{2y}{D}\right)",
            f"y/D = {depth_ratio:g} → θ = 2·arccos(1 − 2·{y:.3f}/{D:g}) = {theta:.4f} rad",
            round(theta, 4), "rad", "sewer_circular_angle", standard_citation,
        ))
        steps.append(_step(
            "Flow area",
            r"A = \dfrac{D^{2}}{8}\,(\theta - \sin\theta)",
            f"A = ({D:g}²/8)·({theta:.4f} − sin {theta:.4f}) = {area:.4f} {_M2}",
            round(area, 4), _M2, "sewer_circular_area", standard_citation,
        ))
        steps.append(_step(
            "Wetted perimeter",
            r"P = \dfrac{D\,\theta}{2}",
            f"P = {D:g}·{theta:.4f}/2 = {perim:.4f} {_M}",
            round(perim, 4), _M, "sewer_circular_perimeter", standard_citation,
        ))
        steps.append(_step(
            "Hydraulic radius",
            r"R = \dfrac{A}{P}",
            f"R = {area:.4f}/{perim:.4f} = {R:.4f} {_M}",
            round(R, 4), _M, "sewer_hydraulic_radius", standard_citation,
        ))
        steps.append(_step(
            "Mean velocity (Manning)",
            r"V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}",
            f"V = (1/{n:g})·{R:.4f}^(2/3)·√{S:g} = {V:.3f} {_MS}",
            round(V, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_max_note(V, v_max),
        ))
        steps.append(_step(
            "Discharge (continuity)",
            r"Q = V\,A",
            f"Q = {V:.3f}·{area:.4f} = {Q:.4f} {_M3S}",
            round(Q, 4), _M3S, "sewer_discharge", standard_citation,
        ))
        steps.append(_step(
            "Full-bore capacity",
            r"Q_{full} = V_{full}\,A_{full},\quad A_{full} = \dfrac{\pi D^{2}}{4}",
            f"Q_full = {V_f:.3f}·{area_f:.4f} = {Q_f:.4f} {_M3S} (V_full = {V_f:.3f} {_MS})",
            round(Q_f, 4), _M3S, "sewer_full_capacity", standard_citation,
        ))
        # Self-cleansing velocity for the sewer type: foul at one-third
        # design flow (when Q_design is given), surface water at full
        # bore; a foul check without Q_design falls back to the stated
        # depth and says so.
        V_sc, sc_where, sc_steps, sc_ok, sc_detail = _self_cleansing(
            D, n, S, Q_design, sewer_type, standard_citation
        )
        if not sc_ok:
            steps.extend(sc_steps)
            steps.append(_step(
                "Self-cleansing velocity",
                r"V = \dfrac{Q/3}{A}",
                "the normal depth at one-third of the design flow could not be solved",
                None, None, "sewer_manning_velocity", standard_citation,
            ))
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": ["steady uniform (normal) flow — the water surface is parallel to the bed"],
                "limitations": [sc_detail],
                "steps": steps,
                "plots": [],
                "checks": [{"name": "target_reachable", "passed": False, "detail": sc_detail}],
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.sewer_design",
                    module_version=VERSION,
                    formula_id="manning_normal_depth",
                    standard_citation=standard_citation,
                ),
            }
        steps.extend(sc_steps)
        if V_sc is None:
            V_sc, sc_where = V, f"the stated depth (y/D = {depth_ratio:g})"
            limitations.append(
                "the Sewerage Sector Guidance foul self-cleansing check is at "
                "one-third design flow (§C7.2.3(3)) — no Q_design was supplied, "
                "so the check was done at the stated depth instead; supply "
                "Q_design for the §C7.2.3(3) check"
            )
        steps.append(_step(
            "Self-cleansing velocity",
            r"V = \dfrac{Q}{A}\ \text{at the check flow}",
            f"V = {V_sc:.3f} {_MS} at {sc_where}",
            round(V_sc, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_sc_note(V_sc, v_min, sc_where)
            + f" — the {'foul' if sewer_type == 'foul' else 'surface-water'} criterion is {v_min:g} m/s "
            + ("at one-third design flow (Sewerage Sector Guidance, App. C §C7.2.3(3))"
               if sewer_type == "foul" else "at pipe-full flow (Sewerage Sector Guidance, App. C §B6(9))"),
        ))
        checks.assert_true(
            "velocity_self_cleansing", V_sc >= v_min,
            f"velocity V = {V_sc:.3f} m/s at {sc_where} must reach the self-cleansing minimum {v_min:g} m/s — otherwise solids settle in the pipe",
        )
        checks.assert_true(
            "velocity_maximum", V <= v_max,
            f"velocity V = {V:.3f} m/s at y/D = {depth_ratio:g} must not exceed the maximum {v_max:g} m/s — above this, scour of the pipe wall and joints becomes a risk",
        )
        checks.assert_true(
            "no_surcharge", y <= D,
            f"flow depth y = {y:.3f} m must not exceed the diameter D = {D:g} m — the pipe surcharges",
        )
        if V_sc < v_min:
            limitations.append(
                f"REFUSED: velocity V = {V_sc:.3f} m/s at {sc_where} is below the self-cleansing minimum {v_min:g} m/s — "
                "solids will settle in this pipe; steepen the slope, use a smaller diameter, or lower the minimum only with a stated reason"
            )
        if V > v_max:
            limitations.append(
                f"REFUSED: velocity V = {V:.3f} m/s exceeds the maximum {v_max:g} m/s — "
                "flatten the slope or use a larger diameter"
            )

        results: list[dict] = [
            {"key": "Q", "symbol": "Q", "value": round(Q, 4), "unit": _M3S, "classification": "result"},
            {"key": "V", "symbol": "V", "value": round(V, 3), "unit": _MS, "classification": "result"},
            {"key": "Q_full", "symbol": "Q_{full}", "value": round(Q_f, 4), "unit": _M3S, "classification": "result"},
            {"key": "V_full", "symbol": "V_{full}", "value": round(V_f, 3), "unit": _MS, "classification": "result"},
            {"key": "V_self_cleansing", "symbol": "V_{sc}", "value": round(V_sc, 3), "unit": _MS, "classification": "result"},
            {"key": "y", "symbol": "y", "value": round(y, 3), "unit": _M, "classification": "result"},
            {"key": "y_over_D", "symbol": "y/D", "value": round(depth_ratio, 3), "unit": "", "classification": "result"},
        ]
        parameters: list[dict] = [
            {"symbol": "type", "name": "Sewer type", "value": "foul" if sewer_type == "foul" else "surface water", "unit": "", "role": "given"},
            {"symbol": "v_{min}", "name": "Self-cleansing minimum velocity", "value": f"{v_min:g} ({v_min_source})", "unit": _MS, "role": "given"},
            {"symbol": "D", "name": "Pipe diameter", "value": f"{D:g}", "unit": _M, "role": "given"},
            {"symbol": "n", "name": "Manning roughness", "value": f"{n:g}", "unit": "s·m^{-1/3}", "role": "given"},
            {"symbol": "S", "name": "Bed slope", "value": f"{S:g}", "unit": "m/m", "role": "given"},
            {"symbol": "y", "name": "Flow depth", "value": f"{y:.3f}", "unit": _M, "role": "given"},
            {"symbol": "y/D", "name": "Depth ratio", "value": f"{depth_ratio:g}", "unit": "", "role": "given"},
            {"symbol": "θ", "name": "Fill (subtended) angle", "value": f"{theta:.4f}", "unit": "rad", "role": "derived"},
            {"symbol": "A", "name": "Flow area", "value": f"{area:.4f}", "unit": _M2, "role": "derived"},
            {"symbol": "P", "name": "Wetted perimeter", "value": f"{perim:.4f}", "unit": _M, "role": "derived"},
            {"symbol": "R", "name": "Hydraulic radius", "value": f"{R:.4f}", "unit": _M, "role": "derived"},
            {"symbol": "V", "name": "Mean velocity", "value": f"{V:.3f}", "unit": _MS, "role": "derived"},
            {"symbol": "Q", "name": "Discharge", "value": f"{Q:.4f}", "unit": _M3S, "role": "derived"},
            {"symbol": "Q_{full}", "name": "Full-bore capacity", "value": f"{Q_f:.4f}", "unit": _M3S, "role": "derived"},
            {"symbol": "V_{sc}", "name": "Self-cleansing velocity", "value": f"{V_sc:.3f} at {sc_where}", "unit": _MS, "role": "derived"},
        ]

    elif solve_for == "diameter":
        # Smallest standard diameter whose full-bore capacity carries Q_design.
        chosen = None
        chosen_Qf = None
        scan_rows = []
        for d in STANDARD_DIAMETERS:
            _a, _r, _v, qf = _full_capacity(d, S)
            scan_rows.append((d, qf))
            if chosen is None and qf >= Q_design:
                chosen, chosen_Qf = d, qf
        if chosen is None:
            _a, _r, _v, qf_max = _full_capacity(STANDARD_DIAMETERS[-1], S)
            detail = (
                f"design flow {Q_design:g} m³/s exceeds the full-bore capacity of the largest "
                f"standard diameter ({STANDARD_DIAMETERS[-1]:g} m carries {qf_max:.4f} m³/s at S = {S:g}, n = {n:g}) — "
                "steepen the slope, use a non-standard diameter, or split the flow"
            )
            steps.append(_step(
                "Full-bore capacity scan",
                r"Q_{full}(D) = V_{full}\,A_{full}",
                "; ".join(f"D = {d:g} m → Q_full = {qf:.4f} m³/s" for d, qf in scan_rows),
                None, None, "sewer_design_diameter", standard_citation,
                note=(
                    f"no standard diameter carries Q_design = {Q_design:g} m³/s — even the "
                    f"largest (1.20 m) carries only {qf_max:.4f} m³/s, so no diameter is chosen"
                ),
            ))
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": ["steady uniform (normal) flow — the water surface is parallel to the bed"],
                "limitations": [detail],
                "steps": steps,
                "plots": [],
                "checks": [{"name": "diameter_available", "passed": False, "detail": detail}],
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.sewer_design",
                    module_version=VERSION,
                    formula_id="sewer_design_diameter",
                    standard_citation=standard_citation,
                ),
            }
        D = chosen
        _smaller = [(d, qf) for d, qf in scan_rows if d < D]
        _d_note = (
            f"D = {D:g} m is the first standard size whose Q_full "
            f"({chosen_Qf:.4f} m³/s) reaches Q_design = {Q_design:g} m³/s — the next "
            f"smaller size ({_smaller[-1][0]:g} m) carries only {_smaller[-1][1]:.4f} m³/s"
            if _smaller
            else f"D = {D:g} m is the smallest standard size and already carries "
                 f"Q_design = {Q_design:g} m³/s"
        )
        steps.append(_step(
            "Smallest standard diameter carrying the design flow",
            r"Q_{full}(D) \ge Q_{design}",
            "; ".join(f"D = {d:g} m → Q_full = {qf:.4f} m³/s" for d, qf in scan_rows if d <= D)
            + f"  → D = {D:g} m (Q_full = {chosen_Qf:.4f} m³/s ≥ {Q_design:g} m³/s)",
            round(D, 3), _M, "sewer_design_diameter", standard_citation,
            note=_d_note,
        ))

        # Actual depth at the design flow — the hyd.manning normal-depth solve.
        y, nd_steps, ok, nd_detail = _solve_normal_depth("circular", 0.0, 0.0, D, n, S, Q_design, standard_citation)
        steps.extend(nd_steps)
        if not ok:
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": ["steady uniform (normal) flow — the water surface is parallel to the bed"],
                "limitations": [nd_detail],
                "steps": steps,
                "plots": [],
                "checks": [{"name": "target_reachable", "passed": False, "detail": nd_detail}],
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.sewer_design",
                    module_version=VERSION,
                    formula_id="manning_normal_depth",
                    standard_citation=standard_citation,
                ),
            }
        area, perim, R, V, Q, theta = _manning_at(D, y, n, S)
        y_over_D = y / D
        steps.append(_step(
            "Velocity at the design flow",
            r"V = \dfrac{Q}{A}",
            f"V = {Q_design:g}/{area:.4f} = {V:.3f} {_MS} at y/D = {y_over_D:.3f}",
            round(V, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_max_note(V, v_max),
        ))
        # Self-cleansing velocity for the sewer type: foul at one-third
        # design flow, surface water at full bore.
        V_sc, sc_where, sc_steps, sc_ok, sc_detail = _self_cleansing(
            D, n, S, Q_design, sewer_type, standard_citation
        )
        if not sc_ok:
            steps.extend(sc_steps)
            steps.append(_step(
                "Self-cleansing velocity",
                r"V = \dfrac{Q/3}{A}",
                "the normal depth at one-third of the design flow could not be solved",
                None, None, "sewer_manning_velocity", standard_citation,
            ))
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": ["steady uniform (normal) flow — the water surface is parallel to the bed"],
                "limitations": [sc_detail],
                "steps": steps,
                "plots": [],
                "checks": [{"name": "target_reachable", "passed": False, "detail": sc_detail}],
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.sewer_design",
                    module_version=VERSION,
                    formula_id="manning_normal_depth",
                    standard_citation=standard_citation,
                ),
            }
        steps.extend(sc_steps)
        steps.append(_step(
            "Self-cleansing velocity",
            r"V = \dfrac{Q}{A}\ \text{at the check flow}",
            f"V = {V_sc:.3f} {_MS} at {sc_where}",
            round(V_sc, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_sc_note(V_sc, v_min, sc_where)
            + f" — the {'foul' if sewer_type == 'foul' else 'surface-water'} criterion is {v_min:g} m/s "
            + ("at one-third design flow (Sewerage Sector Guidance, App. C §C7.2.3(3))"
               if sewer_type == "foul" else "at pipe-full flow (Sewerage Sector Guidance, App. C §B6(9))"),
        ))
        checks.assert_true(
            "velocity_self_cleansing", V_sc >= v_min,
            f"velocity V = {V_sc:.3f} m/s at {sc_where} must reach the self-cleansing minimum {v_min:g} m/s — otherwise solids settle in the pipe",
        )
        checks.assert_true(
            "velocity_maximum", V <= v_max,
            f"velocity V = {V:.3f} m/s at the design flow must not exceed the maximum {v_max:g} m/s — above this, scour of the pipe wall and joints becomes a risk",
        )
        if V_sc < v_min:
            limitations.append(
                f"REFUSED: velocity V = {V_sc:.3f} m/s at {sc_where} is below the self-cleansing minimum {v_min:g} m/s — "
                "solids will settle in this pipe at low flows; steepen the slope or use a smaller diameter (a smaller pipe runs faster at the same flow)"
            )
        if V > v_max:
            limitations.append(
                f"REFUSED: velocity V = {V:.3f} m/s at the design flow exceeds the maximum {v_max:g} m/s — "
                "flatten the slope or use a larger diameter"
            )

        results = [
            {"key": "D", "symbol": "D", "value": round(D, 3), "unit": _M, "classification": "result"},
            {"key": "y", "symbol": "y", "value": round(y, 3), "unit": _M, "classification": "result"},
            {"key": "y_over_D", "symbol": "y/D", "value": round(y_over_D, 3), "unit": "", "classification": "result"},
            {"key": "V", "symbol": "V", "value": round(V, 3), "unit": _MS, "classification": "result"},
            {"key": "Q_full", "symbol": "Q_{full}", "value": round(chosen_Qf, 4), "unit": _M3S, "classification": "result"},
            {"key": "V_self_cleansing", "symbol": "V_{sc}", "value": round(V_sc, 3), "unit": _MS, "classification": "result"},
            {"key": "utilisation", "symbol": "Q/Q_{full}", "value": round(Q_design / chosen_Qf, 3), "unit": "", "classification": "result"},
        ]
        parameters = [
            {"symbol": "type", "name": "Sewer type", "value": "foul" if sewer_type == "foul" else "surface water", "unit": "", "role": "given"},
            {"symbol": "v_{min}", "name": "Self-cleansing minimum velocity", "value": f"{v_min:g} ({v_min_source})", "unit": _MS, "role": "given"},
            {"symbol": "Q*", "name": "Design flow", "value": f"{Q_design:g}", "unit": _M3S, "role": "given"},
            {"symbol": "n", "name": "Manning roughness", "value": f"{n:g}", "unit": "s·m^{-1/3}", "role": "given"},
            {"symbol": "S", "name": "Bed slope", "value": f"{S:g}", "unit": "m/m", "role": "given"},
            {"symbol": "D", "name": "Pipe diameter (smallest standard size)", "value": f"{D:g}", "unit": _M, "role": "derived"},
            {"symbol": "y", "name": "Flow depth at the design flow", "value": f"{y:.3f}", "unit": _M, "role": "derived"},
            {"symbol": "y/D", "name": "Depth ratio at the design flow", "value": f"{y_over_D:.3f}", "unit": "", "role": "derived"},
            {"symbol": "A", "name": "Flow area at the design flow", "value": f"{area:.4f}", "unit": _M2, "role": "derived"},
            {"symbol": "R", "name": "Hydraulic radius", "value": f"{R:.4f}", "unit": _M, "role": "derived"},
            {"symbol": "V", "name": "Mean velocity at the design flow", "value": f"{V:.3f}", "unit": _MS, "role": "derived"},
            {"symbol": "Q_{full}", "name": "Full-bore capacity", "value": f"{chosen_Qf:.4f}", "unit": _M3S, "role": "derived"},
            {"symbol": "V_{sc}", "name": "Self-cleansing velocity", "value": f"{V_sc:.3f} at {sc_where}", "unit": _MS, "role": "derived"},
        ]

    else:  # solve_for == "slope"
        depth_ratio = model.depth_ratio if model.depth_ratio is not None else 0.80
        y = depth_ratio * D
        # Geometry only at this point (the slope is the unknown): use the
        # hyd.manning circular geometry directly, not the S = 1.0 dummy.
        area, perim, _top, theta = _geometry("circular", 0.0, 0.0, D, y)
        R = area / perim
        # Closed-form Manning inversion at the design fill.
        S = (Q_design * n / (area * R ** (2.0 / 3.0))) ** 2
        _a, _p, _r, V, Q, _th = _manning_at(D, y, n, S)
        steps.append(_step(
            "Flow area at the design fill",
            r"A = \dfrac{D^{2}}{8}\,(\theta - \sin\theta),\quad \theta = 2\arccos\!\left(1 - \dfrac{2y}{D}\right)",
            f"y/D = {depth_ratio:g} → θ = {theta:.4f} rad → A = {area:.4f} {_M2}, P = {perim:.4f} m, R = {R:.4f} m",
            round(area, 4), _M2, "sewer_circular_area", standard_citation,
        ))
        steps.append(_step(
            "Required bed slope (Manning inversion)",
            r"S = \left(\dfrac{Q\,n}{A\,R^{2/3}}\right)^{2}",
            f"S = ({Q_design:g}·{n:g}/({area:.4f}·{R:.4f}^(2/3)))² = {S:.6g} m/m  (1 in {1.0 / S:.0f})",
            round(S, 6), "m/m", "sewer_required_slope", standard_citation,
        ))
        steps.append(_step(
            "Velocity at the design flow",
            r"V = \dfrac{Q}{A}",
            f"V = {Q_design:g}/{area:.4f} = {V:.3f} {_MS}  (recovers Q = {Q:.4f} ≈ {Q_design:g} {_M3S})",
            round(V, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_max_note(V, v_max),
        ))
        checks.assert_true(
            "recovers_target_Q",
            abs(Q - Q_design) <= max(1.0e-3 * Q_design, 1.0e-3),
            f"solved slope reproduces the design flow ({Q:.4f} vs {Q_design:g} m³/s)",
        )
        # Self-cleansing velocity for the sewer type: foul at one-third
        # design flow (same pipe, same solved slope), surface water at
        # full bore.
        V_sc, sc_where, sc_steps, sc_ok, sc_detail = _self_cleansing(
            D, n, S, Q_design, sewer_type, standard_citation
        )
        if not sc_ok:
            steps.extend(sc_steps)
            steps.append(_step(
                "Self-cleansing velocity",
                r"V = \dfrac{Q/3}{A}",
                "the normal depth at one-third of the design flow could not be solved",
                None, None, "sewer_manning_velocity", standard_citation,
            ))
            return {
                "status": "anomaly",
                "results": [],
                "parameters": [],
                "assumptions": ["steady uniform (normal) flow — the water surface is parallel to the bed"],
                "limitations": [sc_detail],
                "steps": steps,
                "plots": [],
                "checks": [{"name": "target_reachable", "passed": False, "detail": sc_detail}],
                "provenance": provenance.build(
                    inputs=model.model_dump(),
                    module_key="hyd.sewer_design",
                    module_version=VERSION,
                    formula_id="manning_normal_depth",
                    standard_citation=standard_citation,
                ),
            }
        steps.extend(sc_steps)
        steps.append(_step(
            "Self-cleansing velocity",
            r"V = \dfrac{Q}{A}\ \text{at the check flow}",
            f"V = {V_sc:.3f} {_MS} at {sc_where}",
            round(V_sc, 3), _MS, "sewer_manning_velocity", standard_citation,
            note=_sc_note(V_sc, v_min, sc_where)
            + f" — the {'foul' if sewer_type == 'foul' else 'surface-water'} criterion is {v_min:g} m/s "
            + ("at one-third design flow (Sewerage Sector Guidance, App. C §C7.2.3(3))"
               if sewer_type == "foul" else "at pipe-full flow (Sewerage Sector Guidance, App. C §B6(9))"),
        ))
        checks.assert_true(
            "velocity_self_cleansing", V_sc >= v_min,
            f"velocity V = {V_sc:.3f} m/s at {sc_where} must reach the self-cleansing minimum {v_min:g} m/s — otherwise solids settle in the pipe",
        )
        checks.assert_true(
            "velocity_maximum", V <= v_max,
            f"velocity V = {V:.3f} m/s at the design fill must not exceed the maximum {v_max:g} m/s — above this, scour of the pipe wall and joints becomes a risk",
        )
        if V_sc < v_min:
            limitations.append(
                f"REFUSED: velocity V = {V_sc:.3f} m/s at {sc_where} is below the self-cleansing minimum {v_min:g} m/s — "
                "a pipe this wide runs too slowly at this flow; use a smaller diameter (it runs faster at the same flow)"
            )
        if V > v_max:
            limitations.append(
                f"REFUSED: velocity V = {V:.3f} m/s at the design fill exceeds the maximum {v_max:g} m/s — "
                "use a larger diameter"
            )

        results = [
            {"key": "S", "symbol": "S", "value": round(S, 6), "unit": "m/m", "classification": "result"},
            {"key": "V", "symbol": "V", "value": round(V, 3), "unit": _MS, "classification": "result"},
            {"key": "V_self_cleansing", "symbol": "V_{sc}", "value": round(V_sc, 3), "unit": _MS, "classification": "result"},
            {"key": "y", "symbol": "y", "value": round(y, 3), "unit": _M, "classification": "result"},
            {"key": "y_over_D", "symbol": "y/D", "value": round(depth_ratio, 3), "unit": "", "classification": "result"},
        ]
        parameters = [
            {"symbol": "type", "name": "Sewer type", "value": "foul" if sewer_type == "foul" else "surface water", "unit": "", "role": "given"},
            {"symbol": "v_{min}", "name": "Self-cleansing minimum velocity", "value": f"{v_min:g} ({v_min_source})", "unit": _MS, "role": "given"},
            {"symbol": "Q*", "name": "Design flow", "value": f"{Q_design:g}", "unit": _M3S, "role": "given"},
            {"symbol": "D", "name": "Pipe diameter", "value": f"{D:g}", "unit": _M, "role": "given"},
            {"symbol": "n", "name": "Manning roughness", "value": f"{n:g}", "unit": "s·m^{-1/3}", "role": "given"},
            {"symbol": "y/D", "name": "Design fill", "value": f"{depth_ratio:g}", "unit": "", "role": "given"},
            {"symbol": "y", "name": "Flow depth at the design flow", "value": f"{y:.3f}", "unit": _M, "role": "derived"},
            {"symbol": "A", "name": "Flow area at the design fill", "value": f"{area:.4f}", "unit": _M2, "role": "derived"},
            {"symbol": "R", "name": "Hydraulic radius", "value": f"{R:.4f}", "unit": _M, "role": "derived"},
            {"symbol": "S", "name": "Required bed slope", "value": f"{S:.6g}", "unit": "m/m", "role": "derived"},
            {"symbol": "V", "name": "Mean velocity at the design flow", "value": f"{V:.3f}", "unit": _MS, "role": "derived"},
            {"symbol": "V_{sc}", "name": "Self-cleansing velocity", "value": f"{V_sc:.3f} at {sc_where}", "unit": _MS, "role": "derived"},
        ]

    assumptions = [
        "steady uniform (normal) flow — the water surface is parallel to the bed",
        "circular pipe running part-full or full; Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
        f"self-cleansing minimum velocity {v_min:g} m/s ({v_min_source}) and maximum velocity {v_max:g} m/s (a user-settable design criterion) — "
        "the minimum is the Sewerage Sector Guidance value for a "
        f"{'foul' if sewer_type == 'foul' else 'surface-water'} sewer, not a value derived here",
    ]
    if solve_for == "diameter":
        assumptions.append(
            "diameter is the smallest NOMINAL standard size (150, 225, 300, 375, 450, 525, 600, 750, 900, 1050, 1200 mm) "
            "whose full-bore capacity carries the design flow; the flow depth at the design flow is the Manning normal depth"
        )
    if solve_for == "slope":
        assumptions.append(
            f"the slope is solved for the design fill y/D = {model.depth_ratio if model.depth_ratio is not None else 0.80:g} "
            "at the design flow — change the fill to design fuller or emptier"
        )
    limitations.extend([
        "inflow hydrograph, surcharge storage and backwater are outside this module — the design flow is a single steady value",
    ])

    # ── Plot: the circular-pipe section at the design depth ───────────────────
    # Every solve_for branch above leaves D, y, area, perim, R, V and theta
    # set; the free-surface width comes from the same hyd.manning kernel,
    # and the Froude number uses its near-full guard (T → 0 closes the
    # surface, so the hydraulic depth is capped the same way).
    _area2, _perim2, T, _theta2 = _geometry("circular", 0.0, 0.0, D, y)
    _Th = T if T > 1.0e-9 else 1.0e-9
    _Dh = area / _Th
    _Fr = V / math.sqrt(_G * _Dh)
    _regime = "critical" if abs(_Fr - 1.0) < 1.0e-6 else ("subcritical" if _Fr < 1.0 else "supercritical")
    plots = [
        {
            "kind": "channel_section",
            "format": "svg",
            "storage_path": None,
            "shape": "circular",
            "b": 0.0,
            "y": round(y, 3),
            "side_slope": 0.0,
            "diameter": round(D, 3),
            "top_width": round(T, 3),
            "area": round(area, 3),
            "wetted_perimeter": round(perim, 3),
            "hydraulic_radius": round(R, 3),
            "froude": round(_Fr, 3),
            "regime": _regime,
            "length_unit": _M,
        }
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": plots,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.sewer_design",
            module_version=VERSION,
            formula_id="sewer_design_diameter" if solve_for == "diameter" else "sewer_required_slope" if solve_for == "slope" else "sewer_discharge",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.sewer_design",
        version=VERSION,
        domain="hydraulics",
        schema=SewerDesignInput,
        fn=run,
        output_keys=["D", "S", "Q", "V", "Q_full", "V_full", "V_self_cleansing", "y", "y_over_D", "utilisation"],
        formula_ids=[
            "sewer_circular_angle",
            "sewer_circular_area",
            "sewer_circular_perimeter",
            "sewer_hydraulic_radius",
            "sewer_manning_velocity",
            "sewer_discharge",
            "sewer_full_capacity",
            "manning_normal_depth",
            "sewer_design_diameter",
            "sewer_required_slope",
        ],
    )
)
