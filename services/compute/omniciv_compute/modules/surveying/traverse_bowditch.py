"""`svy.traverse_bowditch` — closed-loop traverse adjustment (Bowditch / compass rule).

Ghilani, *Elementary Surveying*. A traverse that returns to its start encloses a
polygon, so the latitudes (ΔN) and departures (ΔE) around a perfectly measured
loop each sum to zero. Real measurements don't close; the residuals are the
closing error and their resultant is the linear misclosure:

    latitude / departure   ΔN_i = L_i·cos θ_i ,  ΔE_i = L_i·sin θ_i
    closing error          e_N = ΣΔN ,  e_E = ΣΔE
    linear misclosure      e   = √(e_N² + e_E²)
    relative precision     1 : (P / e)          (P = ΣL, the perimeter)

The Bowditch (compass) rule distributes the misclosure to each leg in proportion
to its length — it assumes angular and linear precision are comparable:

    δΔN_i = −e_N·(L_i/P) ,  δΔE_i = −e_E·(L_i/P)

Adjusted latitudes/departures then sum to zero, giving closed station coordinates
by a running sum from the start, and the enclosed area by the coordinate
(shoelace) method:

    E_i = E_{i−1} + (ΔE_i + δΔE_i) ,  N_i = N_{i−1} + (ΔN_i + δΔN_i)
    A   = ½ |Σ (E_i·N_{i+1} − E_{i+1}·N_i)|

Deterministic and fully transparent — the returned ``steps[]`` reproduce every
number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.surveying.traverse_bowditch import TraverseBowditchInput

VERSION = "0.1.0"


def run(model: TraverseBowditchInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    u = model.length_unit
    n = len(model.legs)

    # 1. Reduce each leg to its latitude (ΔN) and departure (ΔE).
    lats: list[float] = []
    deps: list[float] = []
    for i, leg in enumerate(model.legs, start=1):
        theta = math.radians(leg.bearing)
        lat = leg.length * math.cos(theta)
        dep = leg.length * math.sin(theta)
        lats.append(lat)
        deps.append(dep)
        to_station = i + 1 if i < n else 1
        steps.append(
            {
                "label": f"Leg {i} (station {i}→{to_station}): latitude & departure",
                "expression": r"\Delta N = L\cos\theta,\quad \Delta E = L\sin\theta",
                "substituted": (
                    f"ΔN = {leg.length:g}·cos({leg.bearing:g}°) = {lat:.3f} {u};  "
                    f"ΔE = {leg.length:g}·sin({leg.bearing:g}°) = {dep:.3f} {u}"
                ),
                "value": None,
                "unit": u,
                "formula_id": "lat_dep",
                "citation": standard_citation,
            }
        )

    perimeter = sum(leg.length for leg in model.legs)
    sum_lat = sum(lats)
    sum_dep = sum(deps)
    checks.assert_true(
        "perimeter_positive", perimeter > 0.0, "traverse perimeter must be positive"
    )

    # 2. Closing error and linear misclosure.
    misclosure = math.hypot(sum_lat, sum_dep)
    steps.append(
        {
            "label": "Closing error and linear misclosure",
            "expression": r"e = \sqrt{\left(\textstyle\sum \Delta N\right)^2 + \left(\textstyle\sum \Delta E\right)^2}",
            "substituted": (
                f"ΣΔN = {sum_lat:.3f} {u}, ΣΔE = {sum_dep:.3f} {u} "
                f"→ e = √({sum_lat:.3f}² + {sum_dep:.3f}²) = {misclosure:.3f} {u}"
            ),
            "value": round(misclosure, 3),
            "unit": u,
            "formula_id": "misclosure",
            "citation": standard_citation,
        }
    )

    # 3. Relative precision 1 : (P / e).
    exact = misclosure <= 1e-9
    precision = perimeter / misclosure if not exact else float("inf")
    steps.append(
        {
            "label": "Relative precision",
            "expression": r"\text{precision} = 1 : \dfrac{P}{e}",
            "substituted": (
                f"P = ΣL = {perimeter:g} {u} → 1 : ({perimeter:g}/{misclosure:.3f}) = 1:{precision:.0f}"
                if not exact
                else f"P = {perimeter:g} {u}, e ≈ 0 → traverse closes exactly"
            ),
            "value": round(precision, 0) if not exact else None,
            "unit": "",
            "formula_id": "relative_precision",
            "citation": standard_citation,
        }
    )

    # 4. Bowditch (compass-rule) corrections, proportional to leg length.
    adj_lats: list[float] = []
    adj_deps: list[float] = []
    for i in range(n):
        frac = model.legs[i].length / perimeter
        adj_lats.append(lats[i] + (-sum_lat * frac))
        adj_deps.append(deps[i] + (-sum_dep * frac))
    steps.append(
        {
            "label": "Bowditch (compass-rule) corrections",
            "expression": r"\delta\Delta N_i = -e_N\dfrac{L_i}{P},\quad \delta\Delta E_i = -e_E\dfrac{L_i}{P}",
            "substituted": (
                "each leg is corrected in proportion to its length; "
                f"Σδ = ({-sum_lat:.3f}, {-sum_dep:.3f}) {u} exactly cancels the closing error"
            ),
            "value": None,
            "unit": u,
            "formula_id": "bowditch_correction",
            "citation": standard_citation,
        }
    )
    checks.assert_true(
        "adjusted_closes",
        abs(sum(adj_lats)) < 1e-6 and abs(sum(adj_deps)) < 1e-6,
        "adjusted latitudes and departures must each sum to zero",
    )

    # 5. Adjusted station coordinates by a running sum from the start.
    coords: list[tuple[float, float]] = [(model.start_e, model.start_n)]
    for i in range(n):
        e_prev, n_prev = coords[-1]
        coords.append((e_prev + adj_deps[i], n_prev + adj_lats[i]))
    # coords holds n+1 points: stations 1..n then the closing return to station 1.
    for i in range(1, n):  # report stations 2..n (station 1 is the given start)
        e_i, n_i = coords[i]
        steps.append(
            {
                "label": f"Adjusted coordinates — station {i + 1}",
                "expression": r"E_i = E_{i-1} + \Delta E_i',\quad N_i = N_{i-1} + \Delta N_i'",
                "substituted": f"E = {e_i:.3f} {u}, N = {n_i:.3f} {u}",
                "value": None,
                "unit": u,
                "formula_id": "adjusted_coordinates",
                "citation": standard_citation,
            }
        )

    # 6. Enclosed area by the coordinate (shoelace) method on the closed polygon.
    poly = coords[:n]  # the n distinct adjusted vertices
    cross = 0.0
    for i in range(n):
        e_i, n_i = poly[i]
        e_j, n_j = poly[(i + 1) % n]
        cross += e_i * n_j - e_j * n_i
    area = abs(cross) / 2.0
    steps.append(
        {
            "label": "Enclosed area (coordinate / shoelace method)",
            "expression": r"A = \tfrac{1}{2}\left|\sum \left(E_i N_{i+1} - E_{i+1} N_i\right)\right|",
            "substituted": f"A = ½·|{cross:.3f}| = {area:.3f} {u}²",
            "value": round(area, 3),
            "unit": f"{u}²",
            "formula_id": "area_shoelace",
            "citation": standard_citation,
        }
    )

    results = [
        {"key": "misclosure", "symbol": "e", "value": round(misclosure, 4), "unit": u, "classification": "result"},
    ]
    if not exact:
        results.append(
            {"key": "precision", "symbol": "1:x", "value": round(precision, 0), "unit": "", "classification": "result"}
        )
    results.extend(
        [
            {"key": "area", "symbol": "A", "value": round(area, 2), "unit": f"{u}²", "classification": "result"},
            {"key": "perimeter", "symbol": "P", "value": round(perimeter, 3), "unit": u, "classification": "intermediate"},
            {"key": "sum_lat", "symbol": "e_N", "value": round(sum_lat, 4), "unit": u, "classification": "intermediate"},
            {"key": "sum_dep", "symbol": "e_E", "value": round(sum_dep, 4), "unit": u, "classification": "intermediate"},
        ]
    )

    parameters = [
        {"symbol": "n", "name": "Number of legs", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "\\theta", "name": "Leg bearings", "value": ", ".join(f"{leg.bearing:g}" for leg in model.legs), "unit": "deg", "role": "given"},
        {"symbol": "L", "name": "Leg lengths", "value": ", ".join(f"{leg.length:g}" for leg in model.legs), "unit": u, "role": "given"},
        {"symbol": "E_0,N_0", "name": "Start coordinates", "value": f"{model.start_e:g}, {model.start_n:g}", "unit": u, "role": "given"},
        {"symbol": "P", "name": "Perimeter (ΣL)", "value": f"{perimeter:g}", "unit": u, "role": "derived"},
        {"symbol": "e_N", "name": "Closing error in latitude", "value": f"{sum_lat:.3f}", "unit": u, "role": "derived"},
        {"symbol": "e_E", "name": "Closing error in departure", "value": f"{sum_dep:.3f}", "unit": u, "role": "derived"},
        {"symbol": "e", "name": "Linear misclosure", "value": f"{misclosure:.3f}", "unit": u, "role": "derived"},
    ]

    # Plot: the raw (open, misclosing) ring versus the adjusted (closed) polygon.
    raw_coords: list[tuple[float, float]] = [(model.start_e, model.start_n)]
    for i in range(n):
        e_prev, n_prev = raw_coords[-1]
        raw_coords.append((e_prev + deps[i], n_prev + lats[i]))
    plot = {
        "kind": "traverse",
        "format": "svg",
        "storage_path": None,
        "unit": u,
        "adjusted": [{"e": round(e, 4), "n": round(nn, 4), "label": str(i + 1)} for i, (e, nn) in enumerate(coords[:n])],
        "raw": [{"e": round(e, 4), "n": round(nn, 4)} for (e, nn) in raw_coords],
        "start": {"e": round(model.start_e, 4), "n": round(model.start_n, 4)},
        "misclosure": round(misclosure, 4),
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Whole-circle bearings (azimuths) measured clockwise from north; ΔN = L·cosθ, ΔE = L·sinθ.",
            "A closed-loop (polygon) traverse that returns to its start station.",
            "The Bowditch (compass) rule assumes angular and linear precision are comparable, so each correction is proportional to leg length.",
            "Lengths, coordinates and the misclosure all share one length unit.",
        ],
        "limitations": [
            "Not a least-squares network adjustment — the compass rule is an approximate distribution of the misclosure.",
            "A gross error (a blunder in one leg) is distributed across all legs, not detected; judge the relative precision and investigate a poor close before trusting the coordinates.",
        ],
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="svy.traverse_bowditch",
            module_version=VERSION,
            formula_id="bowditch_correction",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="svy.traverse_bowditch",
        version=VERSION,
        domain="surveying",
        schema=TraverseBowditchInput,
        fn=run,
        output_keys=["misclosure", "precision", "area", "perimeter", "sum_lat", "sum_dep"],
        formula_ids=[
            "lat_dep",
            "misclosure",
            "relative_precision",
            "bowditch_correction",
            "adjusted_coordinates",
            "area_shoelace",
        ],
    )
)
