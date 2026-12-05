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

Acceptance (v0.2.0): when the caller supplies a project-specified minimum
relative precision, the engine judges the RAW closure against it before any
adjustment. A failed acceptance check sets status ``anomaly`` and withholds the
adjustment — no adjusted coordinates and no area are presented as accepted
survey output; the raw traverse, the misclosure and the failed check stay
visible, with what to do next. Omitting the limit reports the precision without
an acceptance assessment; that is stated, never implied. No universal tolerance
is built in — the project supplies its own limit.

The shoelace area is computed on coordinates relative to the start station
(the same area, with stable arithmetic at large coordinate origins), and the
loop's geometry is checked: a loop that encloses essentially no area, or one
that self-intersects, is flagged — a mathematically closed loop does not
establish a valid boundary survey.

Deterministic and fully transparent — the returned ``steps[]`` reproduce every
number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.surveying.traverse_bowditch import TraverseBowditchInput, TraverseLeg

VERSION = "0.2.0"

_EXACT_TOL = 1e-9
# A polygon encloses essentially no area when its area is below this fraction
# of the square of its perimeter (a genuine loop is orders of magnitude above).
_DEGENERATE_RATIO = 1e-9


def _segments_intersect(p1, p2, p3, p4, eps: float) -> bool:
    """Proper intersection (including touching/collinear overlap) of segments
    p1–p2 and p3–p4, with a scale-aware tolerance. Endpoints shared by
    adjacent edges are the caller's business — this is only ever called for
    non-adjacent edge pairs."""
    def orient(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    def on_segment(a, b, c):
        # b lies on segment a–c (collinear within eps, inside the bounding box).
        return (
            abs(orient(a, b, c)) <= eps
            and min(a[0], c[0]) - eps <= b[0] <= max(a[0], c[0]) + eps
            and min(a[1], c[1]) - eps <= b[1] <= max(a[1], c[1]) + eps
        )

    o1, o2, o3, o4 = orient(p1, p2, p3), orient(p1, p2, p4), orient(p3, p4, p1), orient(p3, p4, p2)
    if ((o1 > eps and o2 < -eps) or (o1 < -eps and o2 > eps)) and (
        (o3 > eps and o4 < -eps) or (o3 < -eps and o4 > eps)
    ):
        return True
    return (
        on_segment(p1, p3, p2)
        or on_segment(p1, p4, p2)
        or on_segment(p3, p1, p4)
        or on_segment(p3, p2, p4)
    )


def _polygon_self_intersects(vertices: list[tuple[float, float]], eps: float) -> bool:
    """True when any two non-adjacent edges of the closed polygon meet. The
    closing edge (last vertex → first) is included; adjacent edges share a
    vertex by construction and are skipped."""
    n = len(vertices)
    if n < 4:
        return False
    edges = [(vertices[i], vertices[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            if j == (i + 1) % n or i == (j + 1) % n:
                continue  # adjacent edges share a vertex
            if _segments_intersect(edges[i][0], edges[i][1], edges[j][0], edges[j][1], eps):
                return True
    return False


def _shoelace_area(vertices: list[tuple[float, float]]) -> float:
    """Enclosed area by the coordinate method, computed on coordinates relative
    to the first vertex — the same area as the absolute-coordinate sum, with
    stable arithmetic when the origin is large (e.g. UTM eastings/northings)."""
    e0, n0 = vertices[0]
    cross = 0.0
    n = len(vertices)
    for i in range(n):
        ei, ni = vertices[i][0] - e0, vertices[i][1] - n0
        ej, nj = vertices[(i + 1) % n][0] - e0, vertices[(i + 1) % n][1] - n0
        cross += ei * nj - ej * ni
    return abs(cross) / 2.0


def run(model: TraverseBowditchInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    u = model.length_unit
    n = len(model.legs)

    # H13 — leg lengths and start coordinates in the units the exam gave
    # them, converted explicitly to the module's canonical m.
    lengths_alt = model.lengths_unit == "mm"
    if lengths_alt:
        _orig_legs = [(leg.bearing, leg.length) for leg in model.legs]
        _orig_e, _orig_n = model.start_e, model.start_n
        converted = [
            TraverseLeg(bearing=leg.bearing, length=leg.length / 1000.0) for leg in model.legs
        ]
        model = model.model_copy(update={
            "legs": converted,
            "start_e": model.start_e / 1000.0,
            "start_n": model.start_n / 1000.0,
            "length_unit": "m",
        })
        u = "m"
        steps.append(
            {
                "label": "Traverse lengths in metres",
                "expression": r"L = L_{mm} / 1000",
                "substituted": "; ".join(
                    f"leg {i}: {length:g} mm ÷ 1000 = {length / 1000.0:g} m"
                    for i, (_bearing, length) in enumerate(_orig_legs, start=1)
                ) + f"; start E {_orig_e:g} mm ÷ 1000 = {_orig_e / 1000.0:g} m, start N {_orig_n:g} mm ÷ 1000 = {_orig_n / 1000.0:g} m",
                "value": round(sum(leg.length for leg in model.legs), 3),
                "unit": "m",
                "formula_id": "unit-length-mm-m",
                "citation": standard_citation,
                "note": "The exam states the traverse in mm; the calculation works in m — the conversion is shown, not assumed.",
            }
        )
    limitations = [
        "Not a least-squares network adjustment — the compass rule is an approximate distribution of the misclosure.",
        "A gross error (a blunder in one leg) is distributed across all legs, not detected; judge the relative precision and investigate a poor close before trusting the coordinates.",
    ]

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
            "note": (
                "the loop closes exactly (e ≈ 0) — the latitudes and departures already sum to zero, so there is nothing to distribute"
                if misclosure <= _EXACT_TOL else
                f"the loop does not close: it misses the start by {misclosure:.3f} {u} "
                f"({'mostly in latitude' if abs(sum_lat) >= abs(sum_dep) else 'mostly in departure'}"
                f" — the Bowditch corrections below distribute exactly this error, in proportion to leg length"
            ),
        }
    )

    # 3. Relative precision 1 : (P / e).
    exact = misclosure <= _EXACT_TOL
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

    # 4. Closure acceptance — the RAW closure judged against the project limit.
    # No limit is built in; the project supplies its own.
    accepted: bool | None = None
    if model.min_precision is not None:
        # Boundary comparison on computed floats: within a relative 1e-9 of the
        # limit counts as meeting it (the cardinal golden loop closes at a true
        # 1:599 but computes 598.9999999999999 in float64).
        accepted = True if exact else precision >= model.min_precision * (1 - 1e-9)
        verdict = "PASSED" if accepted else "FAILED"
        detail = (
            f"raw precision 1:{precision:.0f} vs project minimum 1:{model.min_precision:g} — {verdict}"
            if not exact
            else f"traverse closes exactly (e ≈ 0), so the raw precision exceeds any finite limit — PASSED against 1:{model.min_precision:g}"
        )
        checks.assert_true(
            "closure_acceptance",
            accepted,
            detail,
        )
        steps.append(
            {
                "label": "Closure acceptance — raw precision against the project limit",
                "expression": r"1 : \dfrac{P}{e} \;\ge\; 1 : X_{\min}",
                "substituted": detail,
                "value": round(precision, 0) if not exact else None,
                "unit": "",
                "formula_id": "relative_precision",
                "citation": standard_citation,
            }
        )
        if not accepted:
            limitations.append(
                f"Adjustment withheld: raw closure 1:{precision:.0f} is worse than the "
                f"project minimum 1:{model.min_precision:g}. Inspect the bookings and "
                "re-observe; distributing the error would not establish an acceptable survey."
            )
    else:
        limitations.append(
            "No project-specified minimum relative precision supplied: closure acceptance "
            "has not been assessed against a project limit. The adjusted coordinates are "
            "a numerical closure, not an acceptance."
        )

    # 5. Raw station coordinates (running sum of the raw components) — the shape
    # the observations describe, used for the geometry checks either way.
    raw_coords: list[tuple[float, float]] = [(model.start_e, model.start_n)]
    for i in range(n):
        e_prev, n_prev = raw_coords[-1]
        raw_coords.append((e_prev + deps[i], n_prev + lats[i]))

    # 6. Geometry checks on the station polygon. A mathematically closed loop
    # does not establish a valid boundary survey when it encloses no area or
    # crosses itself — the area is then not a valid enclosed area.
    span = max(
        max(e for e, _ in raw_coords[:n]) - min(e for e, _ in raw_coords[:n]),
        max(nn for _, nn in raw_coords[:n]) - min(nn for _, nn in raw_coords[:n]),
        1.0,
    )
    eps = 1e-9 * span
    poly_vertices = raw_coords[:n]
    raw_area = _shoelace_area(poly_vertices)
    nondegenerate = raw_area > _DEGENERATE_RATIO * perimeter * perimeter
    checks.assert_true(
        "polygon_nondegenerate",
        nondegenerate,
        (
            f"enclosed area {raw_area:.3f} {u}² is essentially zero for a perimeter of "
            f"{perimeter:.3f} {u} — the loop is degenerate (near-collinear legs)"
            if not nondegenerate
            else "the loop encloses a non-zero area"
        ),
    )
    simple = not _polygon_self_intersects(poly_vertices, eps)
    checks.assert_true(
        "polygon_simple",
        simple,
        (
            "the loop self-intersects — its shoelace area is not a valid enclosed area"
            if not simple
            else "the loop does not self-intersect"
        ),
    )
    geometry_ok = nondegenerate and simple
    if not geometry_ok:
        limitations.append(
            "The loop's geometry is unsuitable as a boundary survey: "
            + (
                "it encloses essentially no area, so the shoelace value is not a valid enclosed area."
                if not nondegenerate
                else "it self-intersects, so the shoelace value is not a valid enclosed area."
            )
            + " A mathematically closed loop does not establish a valid boundary survey."
        )

    # 7. Decide whether the Bowditch adjustment is performed at all.
    adjusted = bool(model.adjust) and (accepted is not False)
    if not model.adjust:
        limitations.append("Adjustment not requested: only the raw traverse is shown.")

    adj_lats: list[float] = []
    adj_deps: list[float] = []
    coords: list[tuple[float, float]] = []
    area: float | None = None
    if adjusted:
        # Bowditch (compass-rule) corrections, proportional to leg length.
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

        # Per-leg adjustment table: raw, correction, adjusted components and the
        # station each leg reaches — the usable table for the worked calculation.
        coords = [(model.start_e, model.start_n)]
        for i in range(n):
            e_prev, n_prev = coords[-1]
            e_i, n_i = e_prev + adj_deps[i], n_prev + adj_lats[i]
            coords.append((e_i, n_i))
            to_station = i + 2 if i + 2 <= n else 1
            steps.append(
                {
                    "label": f"Leg {i + 1} — raw, correction, adjusted, station {to_station}",
                    "expression": r"\Delta N_i' = \Delta N_i + \delta\Delta N_i,\quad \Delta E_i' = \Delta E_i + \delta\Delta E_i",
                    "substituted": (
                        f"ΔN = {lats[i]:+.3f} {u}, ΔE = {deps[i]:+.3f} {u};  "
                        f"δΔN = {-sum_lat * model.legs[i].length / perimeter:+.3f} {u}, "
                        f"δΔE = {-sum_dep * model.legs[i].length / perimeter:+.3f} {u};  "
                        f"ΔN′ = {adj_lats[i]:+.3f} {u}, ΔE′ = {adj_deps[i]:+.3f} {u};  "
                        f"station {to_station} → E {e_i:.3f} {u}, N {n_i:.3f} {u}"
                    ),
                    "value": None,
                    "unit": u,
                    "formula_id": "bowditch_correction",
                    "citation": standard_citation,
                }
            )
        # Adjusted station coordinates, as one summary step.
        steps.append(
            {
                "label": "Adjusted station coordinates",
                "expression": r"E_i = E_{i-1} + \Delta E_i',\quad N_i = N_{i-1} + \Delta N_i'",
                "substituted": ";  ".join(
                    f"station {i + 1}: E {e:.3f} {u}, N {nn:.3f} {u}"
                    for i, (e, nn) in enumerate(coords[:n])
                ),
                "value": None,
                "unit": u,
                "formula_id": "adjusted_coordinates",
                "citation": standard_citation,
            }
        )

        # Enclosed area by the coordinate (shoelace) method, on coordinates
        # relative to the start station. Withheld when the loop geometry is
        # unsuitable — the value would not be a valid enclosed area.
        if geometry_ok:
            area = _shoelace_area(coords[:n])
            steps.append(
                {
                    "label": "Enclosed area (coordinate / shoelace method)",
                    "expression": r"A = \tfrac{1}{2}\left|\sum \left(E_i N_{i+1} - E_{i+1} N_i\right)\right|",
                    "substituted": (
                        f"shoelace on coordinates relative to the start station "
                        f"(same area, stable arithmetic at large origins): "
                        f"A = {area:.3f} {u}²"
                    ),
                    "value": round(area, 3),
                    "unit": f"{u}²",
                    "formula_id": "area_shoelace",
                    "citation": standard_citation,
                }
            )
    else:
        # No adjustment: the raw traverse stays visible, with a plain statement
        # of what was not done and what to do instead.
        for i in range(n):
            to_station = i + 2 if i + 2 <= n else 1
            steps.append(
                {
                    "label": f"Leg {i + 1} — raw latitude and departure (adjustment withheld)",
                    "expression": r"\Delta N = L\cos\theta,\quad \Delta E = L\sin\theta",
                    "substituted": (
                        f"ΔN = {lats[i]:+.3f} {u}, ΔE = {deps[i]:+.3f} {u};  "
                        f"no correction applied — station {to_station} from the raw "
                        f"running sum is E {raw_coords[i + 1][0]:.3f} {u}, "
                        f"N {raw_coords[i + 1][1]:.3f} {u}"
                    ),
                    "value": None,
                    "unit": u,
                    "formula_id": "lat_dep",
                    "citation": standard_citation,
                }
            )
        reason = (
            "the raw closure failed the project minimum"
            if accepted is False
            else "adjustment was not requested"
        )
        steps.append(
            {
                "label": "Adjustment withheld — what to do next",
                "expression": r"1 : \dfrac{P}{e} \;\ge\; 1 : X_{\min}",
                "substituted": (
                    f"Adjustment is withheld because {reason}. The raw traverse, "
                    f"closing error and relative precision above are the survey as "
                    f"measured. Check the bookings and the instrument observations, "
                    f"then re-observe — distributing the error would not make the "
                    f"observations acceptable."
                ),
                "value": None,
                "unit": "",
                "formula_id": "relative_precision",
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
    if area is not None:
        results.append(
            {"key": "area", "symbol": "A", "value": round(area, 2), "unit": f"{u}²", "classification": "result"}
        )
    results.extend(
        [
            {"key": "perimeter", "symbol": "P", "value": round(perimeter, 3), "unit": u, "classification": "intermediate"},
            {"key": "sum_lat", "symbol": "e_N", "value": round(sum_lat, 4), "unit": u, "classification": "intermediate"},
            {"key": "sum_dep", "symbol": "e_E", "value": round(sum_dep, 4), "unit": u, "classification": "intermediate"},
        ]
    )

    if accepted is True:
        acceptance_text = (
            f"Passed — 1:{precision:.0f} ≥ 1:{model.min_precision:g}"
            if not exact
            else f"Passed — closes exactly, better than 1:{model.min_precision:g}"
        )
    elif accepted is False:
        acceptance_text = f"FAILED — 1:{precision:.0f} < 1:{model.min_precision:g}"
    else:
        acceptance_text = "Not assessed — no project limit supplied"
    parameters = [
        {"symbol": "n", "name": "Number of legs", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "\\theta", "name": "Leg bearings", "value": ", ".join(f"{leg.bearing:g}" for leg in model.legs), "unit": "deg", "role": "given"},
        {"symbol": "L", "name": "Leg lengths", "value": ", ".join(f"{leg.length:g}" for leg in model.legs), "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "E_0,N_0", "name": "Start coordinates", "value": f"{model.start_e:g}, {model.start_n:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "1:X_min", "name": "Minimum relative precision (project)", "value": f"1:{model.min_precision:g}" if model.min_precision is not None else "— (not supplied)", "unit": "", "role": "given"},
        {"symbol": "acceptance", "name": "Closure acceptance (raw)", "value": acceptance_text, "unit": "", "role": "derived"},
        {"symbol": "P", "name": "Perimeter (ΣL)", "value": f"{perimeter:g}", "unit": u, "role": "derived"},
        {"symbol": "e_N", "name": "Closing error in latitude", "value": f"{sum_lat:.3f}", "unit": u, "role": "derived"},
        {"symbol": "e_E", "name": "Closing error in departure", "value": f"{sum_dep:.3f}", "unit": u, "role": "derived"},
        {"symbol": "e", "name": "Linear misclosure", "value": f"{misclosure:.3f}", "unit": u, "role": "derived"},
    ]

    # Plot: the raw (open, misclosing) ring versus the adjusted (closed) polygon.
    # When adjustment is withheld there is no adjusted polygon to draw.
    plot = {
        "kind": "traverse",
        "format": "svg",
        "storage_path": None,
        "unit": u,
        "adjusted": (
            [{"e": round(e, 4), "n": round(nn, 4), "label": str(i + 1)} for i, (e, nn) in enumerate(coords[:n])]
            if adjusted
            else None
        ),
        "raw": [{"e": round(e, 4), "n": round(nn, 4)} for (e, nn) in raw_coords],
        "start": {"e": round(model.start_e, 4), "n": round(model.start_n, 4)},
        "misclosure": round(misclosure, 4),
        "withheld": not adjusted,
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
        "limitations": limitations,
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
