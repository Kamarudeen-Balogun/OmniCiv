"""hyd.manning — uniform (normal) flow in a prismatic open channel by the Manning
equation (Chow, *Open-Channel Hydraulics*, 1959; Manning, 1891).

Given a trapezoidal channel (bottom width b, side slope z as z H : 1 V), a flow
depth y, Manning roughness n and bed slope S, the module solves the steady
uniform-flow discharge and its regime:

    flow area:          A = (b + z·y)·y
    wetted perimeter:   P = b + 2·y·√(1 + z²)
    hydraulic radius:   R = A / P
    mean velocity:      V = (1/n)·R^(2/3)·S^(1/2)      (Manning)
    discharge:          Q = V·A                         (continuity)
    top width:          T = b + 2·z·y
    Froude number:      Fr = V / √(g·A/T)               → sub- / super-critical
    specific energy:    E = y + V² / (2g)

A rectangular channel is the special case z = 0; a triangular channel is b = 0.
SI units throughout (m, m/s, m³/s). Deterministic, self-checking and fully
transparent — the returned `steps[]` are a Worked Calculation sufficient to
reproduce every number by hand (docs/GUARDRAILS.md §4). The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.hydraulics.manning import ManningChannelInput

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_M3S = "m³/s"
_MS = "m/s"
_G = 9.81  # gravitational acceleration, m/s²


def run(model: ManningChannelInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    b, y, z = model.b, model.y, model.side_slope
    n, S = model.n, model.bed_slope

    # 1. Flow (cross-sectional) area of the trapezoid.
    area = (b + z * y) * y
    steps.append(
        {
            "label": "Flow area",
            "expression": r"A = (b + z\,y)\,y",
            "substituted": f"A = ({b:g} + {z:g}·{y:g})·{y:g} = {area:.3f} {_M2}",
            "value": round(area, 3),
            "unit": _M2,
            "formula_id": "manning_area",
            "citation": standard_citation,
        }
    )
    checks.assert_true("section_has_area", area > 0.0, "flow area A must be positive")

    # 2. Wetted perimeter (bed width + the two wetted side slopes).
    perim = b + 2.0 * y * math.sqrt(1.0 + z * z)
    steps.append(
        {
            "label": "Wetted perimeter",
            "expression": r"P = b + 2\,y\sqrt{1 + z^{2}}",
            "substituted": f"P = {b:g} + 2·{y:g}·√(1+{z:g}²) = {perim:.3f} {_M}",
            "value": round(perim, 3),
            "unit": _M,
            "formula_id": "manning_wetted_perimeter",
            "citation": standard_citation,
        }
    )
    checks.assert_true("positive_wetted_perimeter", perim > 0.0, "wetted perimeter P must be positive")

    # 3. Hydraulic radius.
    R = area / perim
    steps.append(
        {
            "label": "Hydraulic radius",
            "expression": r"R = \dfrac{A}{P}",
            "substituted": f"R = {area:.3f}/{perim:.3f} = {R:.3f} {_M}",
            "value": round(R, 3),
            "unit": _M,
            "formula_id": "manning_hydraulic_radius",
            "citation": standard_citation,
        }
    )

    # 4. Mean velocity — Manning's equation (SI form, k = 1.0).
    V = (1.0 / n) * R ** (2.0 / 3.0) * math.sqrt(S)
    steps.append(
        {
            "label": "Mean velocity (Manning)",
            "expression": r"V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}",
            "substituted": f"V = (1/{n:g})·{R:.3f}^(2/3)·√{S:g} = {V:.3f} {_MS}",
            "value": round(V, 3),
            "unit": _MS,
            "formula_id": "manning_velocity",
            "citation": standard_citation,
        }
    )
    checks.non_negative("velocity_positive", V, "V")

    # 5. Discharge — continuity.
    Q = V * area
    steps.append(
        {
            "label": "Discharge (continuity)",
            "expression": r"Q = V\,A",
            "substituted": f"Q = {V:.3f}·{area:.3f} = {Q:.3f} {_M3S}",
            "value": round(Q, 3),
            "unit": _M3S,
            "formula_id": "manning_discharge",
            "citation": standard_citation,
        }
    )
    checks.non_negative("positive_discharge", Q, "Q")

    # 6. Top (free-surface) width.
    T = b + 2.0 * z * y
    steps.append(
        {
            "label": "Top (free-surface) width",
            "expression": r"T = b + 2\,z\,y",
            "substituted": f"T = {b:g} + 2·{z:g}·{y:g} = {T:.3f} {_M}",
            "value": round(T, 3),
            "unit": _M,
            "formula_id": "manning_froude",
            "citation": standard_citation,
        }
    )

    # 7. Froude number → flow regime (hydraulic depth D_h = A / T).
    Dh = area / T
    Fr = V / math.sqrt(_G * Dh)
    regime = (
        "critical"
        if abs(Fr - 1.0) < 1.0e-6
        else ("subcritical" if Fr < 1.0 else "supercritical")
    )
    steps.append(
        {
            "label": "Froude number and flow regime",
            "expression": r"Fr = \dfrac{V}{\sqrt{g\,A/T}}",
            "substituted": f"Fr = {V:.3f}/√({_G:g}·{area:.3f}/{T:.3f}) = {Fr:.3f} → {regime}",
            "value": round(Fr, 3),
            "unit": None,
            "formula_id": "manning_froude",
            "citation": standard_citation,
        }
    )

    # 8. Specific energy (depth + velocity head).
    E = y + V * V / (2.0 * _G)
    steps.append(
        {
            "label": "Specific energy",
            "expression": r"E = y + \dfrac{V^{2}}{2g}",
            "substituted": f"E = {y:g} + {V:.3f}²/(2·{_G:g}) = {E:.3f} {_M}",
            "value": round(E, 3),
            "unit": _M,
            "formula_id": "manning_specific_energy",
            "citation": standard_citation,
        }
    )

    results = [
        {"key": "Q", "symbol": "Q", "value": round(Q, 3), "unit": _M3S, "classification": "result"},
        {"key": "V", "symbol": "V", "value": round(V, 3), "unit": _MS, "classification": "result"},
        {"key": "R", "symbol": "R", "value": round(R, 3), "unit": _M, "classification": "result"},
        {"key": "Fr", "symbol": "Fr", "value": round(Fr, 3), "unit": "", "classification": "result"},
    ]

    parameters = [
        {"symbol": "b", "name": "Bottom width", "value": f"{b:g}", "unit": _M, "role": "given"},
        {"symbol": "y", "name": "Flow (normal) depth", "value": f"{y:g}", "unit": _M, "role": "given"},
        {"symbol": "z", "name": "Side slope (z H : 1 V)", "value": f"{z:g}", "unit": "", "role": "given"},
        {"symbol": "n", "name": "Manning roughness", "value": f"{n:g}", "unit": "s·m^{-1/3}", "role": "given"},
        {"symbol": "S", "name": "Bed slope", "value": f"{S:g}", "unit": "m/m", "role": "given"},
        {"symbol": "A", "name": "Flow area", "value": f"{area:.3f}", "unit": _M2, "role": "derived"},
        {"symbol": "P", "name": "Wetted perimeter", "value": f"{perim:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "R", "name": "Hydraulic radius", "value": f"{R:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "V", "name": "Mean velocity", "value": f"{V:.3f}", "unit": _MS, "role": "derived"},
        {"symbol": "Q", "name": "Discharge", "value": f"{Q:.3f}", "unit": _M3S, "role": "derived"},
        {"symbol": "T", "name": "Top width", "value": f"{T:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "Fr", "name": "Froude number", "value": f"{Fr:.3f}", "unit": "", "role": "derived"},
        {"symbol": "E", "name": "Specific energy", "value": f"{E:.3f}", "unit": _M, "role": "derived"},
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "steady uniform (normal) flow — the water surface is parallel to the bed",
            "prismatic trapezoidal channel with constant cross-section, roughness and slope",
            "Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
            "hydrostatic pressure distribution; SI form of Manning (k = 1.0)",
        ],
        "limitations": [],
        "steps": steps,
        "plots": [
            {
                "kind": "channel_section",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "b": round(b, 3),
                "y": round(y, 3),
                "side_slope": round(z, 3),
                "top_width": round(T, 3),
                "area": round(area, 3),
                "wetted_perimeter": round(perim, 3),
                "hydraulic_radius": round(R, 3),
                "froude": round(Fr, 3),
                "regime": regime,
                "length_unit": _M,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.manning",
            module_version=VERSION,
            formula_id="manning_discharge",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.manning",
        version=VERSION,
        domain="hydraulics",
        schema=ManningChannelInput,
        fn=run,
        output_keys=["Q", "V", "R", "Fr"],
        formula_ids=[
            "manning_area",
            "manning_wetted_perimeter",
            "manning_hydraulic_radius",
            "manning_velocity",
            "manning_discharge",
            "manning_froude",
            "manning_specific_energy",
        ],
    )
)
