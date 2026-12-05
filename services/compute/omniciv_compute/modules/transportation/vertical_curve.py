"""``trn.vertical_curve`` — equal-tangent parabolic vertical curve (AASHTO Green Book).

A vertical curve smooths the change from an incoming grade ``g1`` to an outgoing
grade ``g2`` over a horizontal length ``L``, centred on the point of vertical
intersection (PVI). Grades are entered in percent; internally they become rates
``m = g/100`` (rise per unit run):

    algebraic grade difference   A = |g2 − g1|                 (percent)
    rate of vertical curvature   K = L / A                     (length per percent)
    begin curve (BVC)            sta = PVI − L/2 , y = y_PVI − m1·(L/2)
    end curve   (EVC)            sta = PVI + L/2 , y = y_PVI + m2·(L/2)
    grade-change rate            r = (m2 − m1) / L              (per unit length)
    elevation on the curve       y(x) = y_BVC + m1·x + (r/2)·x²   (x measured from BVC)
    turning (high/low) point     x_t = −m1 / r = −m1·L / (m2 − m1)

The curve is a **crest** (convex, a high point) when g1 > g2, and a **sag**
(concave, a low point) when g1 < g2. The turning point is an *interior* high/low
point only when the grades reverse sign (0 ≤ x_t ≤ L); otherwise the profile is
monotonic and the extreme is the nearer BVC/EVC endpoint (x_t clamped to [0, L]).

Deterministic and fully transparent — the returned ``steps[]`` reproduce every
number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.transportation.vertical_curve import VerticalCurveInput

VERSION = "0.1.0"


def run(model: VerticalCurveInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    u = model.length_unit

    g1, g2, L = model.g1, model.g2, model.length
    m1, m2 = g1 / 100.0, g2 / 100.0
    sta_pvi, elev_pvi = model.pvi_station, model.pvi_elevation

    # H13 — curve length, stations and elevations in the units the exam
    # gave them, converted explicitly to the module's canonical m.
    lengths_alt = model.lengths_unit == "mm"
    if lengths_alt:
        model = model.model_copy(update={
            "length": L / 1000.0,
            "pvi_station": sta_pvi / 1000.0,
            "pvi_elevation": elev_pvi / 1000.0,
            "length_unit": "m",
        })
        u = "m"
        steps.append(
            {
                "label": "Curve lengths in metres",
                "expression": r"L = L_{mm} / 1000",
                "substituted": (
                    f"L = {L:g} mm ÷ 1000 = {L / 1000.0:g} m; "
                    f"PVI station = {sta_pvi:g} mm ÷ 1000 = {sta_pvi / 1000.0:g} m; "
                    f"PVI elevation = {elev_pvi:g} mm ÷ 1000 = {elev_pvi / 1000.0:g} m"
                ),
                "value": round(L / 1000.0, 3),
                "unit": "m",
                "formula_id": "unit-length-mm-m",
                "citation": standard_citation,
                "note": "The exam states the curve in mm; the design works in m — the conversion is shown, not assumed.",
            }
        )
        L, sta_pvi, elev_pvi = model.length, model.pvi_station, model.pvi_elevation

    # 1. Algebraic difference in grades.
    A = abs(g2 - g1)
    checks.assert_true("grades_differ", A > 0.0, "grades must differ (A > 0) for a vertical curve")
    steps.append(
        {
            "label": "Algebraic difference in grades",
            "expression": r"A = \left| g_2 - g_1 \right|",
            "substituted": f"A = |{g2:g} − {g1:g}| = {A:.3f} %",
            "value": round(A, 3),
            "unit": "%",
            "formula_id": "grade_difference",
            "citation": standard_citation,
        }
    )

    # 2. Rate of vertical curvature K = L / A (length per percent of grade change).
    K = L / A
    steps.append(
        {
            "label": "Rate of vertical curvature",
            "expression": r"K = \dfrac{L}{A}",
            "substituted": f"K = {L:g} / {A:.3f} = {K:.3f} {u}/%",
            "value": round(K, 3),
            "unit": f"{u}/%",
            "formula_id": "k_value",
            "citation": standard_citation,
        }
    )

    # 3. Begin- and end-of-curve stations & elevations (tangent points).
    half = L / 2.0
    sta_bvc, elev_bvc = sta_pvi - half, elev_pvi - m1 * half
    sta_evc, elev_evc = sta_pvi + half, elev_pvi + m2 * half
    steps.append(
        {
            "label": "Begin of vertical curve (BVC)",
            "expression": r"\text{sta}_{BVC} = \text{sta}_{PVI} - \tfrac{L}{2},\quad y_{BVC} = y_{PVI} - g_1\tfrac{L}{2}",
            "substituted": (
                f"sta = {sta_pvi:g} − {half:g} = {sta_bvc:g} {u};  "
                f"y = {elev_pvi:g} − {m1:g}·{half:g} = {elev_bvc:.3f} {u}"
            ),
            "value": round(elev_bvc, 3),
            "unit": u,
            "formula_id": "bvc_evc",
            "citation": standard_citation,
        }
    )
    steps.append(
        {
            "label": "End of vertical curve (EVC)",
            "expression": r"\text{sta}_{EVC} = \text{sta}_{PVI} + \tfrac{L}{2},\quad y_{EVC} = y_{PVI} + g_2\tfrac{L}{2}",
            "substituted": (
                f"sta = {sta_pvi:g} + {half:g} = {sta_evc:g} {u};  "
                f"y = {elev_pvi:g} + {m2:g}·{half:g} = {elev_evc:.3f} {u}"
            ),
            "value": round(elev_evc, 3),
            "unit": u,
            "formula_id": "bvc_evc",
            "citation": standard_citation,
        }
    )

    # 4. Elevation equation of the parabola (measured from BVC).
    r = (m2 - m1) / L  # constant rate of grade change, per unit length

    def elev_at(x: float) -> float:
        return elev_bvc + m1 * x + 0.5 * r * x * x

    steps.append(
        {
            "label": "Elevation on the curve (parabola from BVC)",
            "expression": r"y(x) = y_{BVC} + g_1\,x + \dfrac{g_2 - g_1}{2L}\,x^{2}",
            "substituted": (
                f"y(x) = {elev_bvc:.3f} + {m1:g}·x + ({m2:g} − {m1:g})/(2·{L:g})·x²   "
                f"(x from BVC, 0 → {L:g} {u})"
            ),
            "value": None,
            "unit": u,
            "formula_id": "vertical_curve_elevation",
            "citation": standard_citation,
        }
    )

    # 5. Turning (high/low) point: vertex of the parabola.
    x_t = -m1 / r if r != 0.0 else float("inf")  # distance from BVC to the vertex
    interior = 0.0 <= x_t <= L
    x_clamped = min(max(x_t, 0.0), L)
    turning_elev = elev_at(x_clamped)
    turning_sta = sta_bvc + x_clamped
    curve_type = "crest" if g1 > g2 else "sag"
    hilo = "high" if curve_type == "crest" else "low"
    steps.append(
        {
            "label": f"Turning point ({hilo} point of the {curve_type} curve)",
            "expression": r"x_t = \dfrac{-g_1}{(g_2 - g_1)/L} = \dfrac{-g_1\,L}{g_2 - g_1}",
            "substituted": (
                f"x_t = −{m1:g}·{L:g} / ({m2:g} − {m1:g}) = {x_t:.3f} {u} from BVC "
                f"→ station {turning_sta:.3f} {u}, elevation {turning_elev:.3f} {u}"
                if interior
                else (
                    f"x_t = {x_t:.3f} {u} lies outside [0, {L:g}] — the grades do not "
                    f"reverse, so the profile is monotonic; the {hilo} point is the "
                    f"{'BVC' if x_clamped == 0.0 else 'EVC'} at station {turning_sta:.3f} {u}, "
                    f"elevation {turning_elev:.3f} {u}"
                )
            ),
            "value": round(turning_elev, 3),
            "unit": u,
            "formula_id": "turning_point",
            "citation": standard_citation,
            "note": (
                f"g1 = {g1:g}% > g2 = {g2:g}%, so the grade falls away — a crest (convex) curve, "
                f"and the turning point is the high point"
                if curve_type == "crest" else
                f"g1 = {g1:g}% < g2 = {g2:g}%, so the grade rises away — a sag (concave) curve, "
                f"and the turning point is the low point"
            ) + (
                f"; x_t = {x_t:.3f} {u} lies inside [0, {L:g}], so the high/low point is on the curve itself"
                if interior else
                f"; x_t = {x_t:.3f} {u} lies outside [0, {L:g}], so no interior turning point exists — the extreme is the nearer end"
            ),
        }
    )

    # Elevation profile along the curve, sampled BVC → EVC (for the plot).
    N = 20
    profile = [
        {"station": round(sta_bvc + L * i / N, 4), "elevation": round(elev_at(L * i / N), 4)}
        for i in range(N + 1)
    ]
    # The parabola must meet each tangent exactly at its end.
    checks.assert_true(
        "profile_endpoints",
        abs(profile[0]["elevation"] - elev_bvc) < 1e-6 and abs(profile[-1]["elevation"] - elev_evc) < 1e-6,
        "the parabola must start at the BVC elevation and end at the EVC elevation",
    )
    # A crest turns down (max), a sag turns up (min); the vertex is the extreme.
    if curve_type == "crest":
        checks.assert_true(
            "turning_is_max",
            turning_elev >= max(p["elevation"] for p in profile) - 1e-6,
            "on a crest curve the turning point is the highest elevation on the curve",
        )
    else:
        checks.assert_true(
            "turning_is_min",
            turning_elev <= min(p["elevation"] for p in profile) + 1e-6,
            "on a sag curve the turning point is the lowest elevation on the curve",
        )

    results = [
        {"key": "grade_diff", "symbol": "A", "value": round(A, 3), "unit": "%", "classification": "result"},
        {"key": "K", "symbol": "K", "value": round(K, 3), "unit": f"{u}/%", "classification": "result"},
        {"key": "turning_station", "symbol": "sta_t", "value": round(turning_sta, 3), "unit": u, "classification": "result"},
        {"key": "turning_elevation", "symbol": "y_t", "value": round(turning_elev, 3), "unit": u, "classification": "result"},
        {"key": "bvc_elevation", "symbol": "y_BVC", "value": round(elev_bvc, 3), "unit": u, "classification": "intermediate"},
        {"key": "evc_elevation", "symbol": "y_EVC", "value": round(elev_evc, 3), "unit": u, "classification": "intermediate"},
    ]

    parameters = [
        {"symbol": "g_1", "name": "Incoming grade", "value": f"{g1:g}", "unit": "%", "role": "given"},
        {"symbol": "g_2", "name": "Outgoing grade", "value": f"{g2:g}", "unit": "%", "role": "given"},
        {"symbol": "L", "name": "Curve length", "value": f"{L:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "\\text{sta}_{PVI}", "name": "PVI station", "value": f"{sta_pvi:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "y_{PVI}", "name": "PVI elevation", "value": f"{elev_pvi:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "A", "name": "Algebraic grade difference", "value": f"{A:.3f}", "unit": "%", "role": "derived"},
        {"symbol": "K", "name": "Rate of vertical curvature", "value": f"{K:.3f}", "unit": f"{u}/%", "role": "derived"},
        {"symbol": "r", "name": "Grade-change rate", "value": f"{r * 100:.5f}", "unit": f"%/{u}", "role": "derived"},
        {"symbol": "\\text{sta}_{BVC}", "name": "BVC station", "value": f"{sta_bvc:g}", "unit": u, "role": "derived"},
        {"symbol": "\\text{sta}_{EVC}", "name": "EVC station", "value": f"{sta_evc:g}", "unit": u, "role": "derived"},
    ]

    plot = {
        "kind": "vertical_curve",
        "format": "svg",
        "storage_path": None,
        "curve_type": curve_type,
        "station_unit": u,
        "elevation_unit": u,
        "g1": round(g1, 4),
        "g2": round(g2, 4),
        "bvc": {"station": round(sta_bvc, 4), "elevation": round(elev_bvc, 4)},
        "pvi": {"station": round(sta_pvi, 4), "elevation": round(elev_pvi, 4)},
        "evc": {"station": round(sta_evc, 4), "elevation": round(elev_evc, 4)},
        "turning": {"station": round(turning_sta, 4), "elevation": round(turning_elev, 4), "interior": interior},
        "profile": profile,
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Equal-tangent parabolic vertical curve: the length is split equally about the PVI (L/2 each side).",
            "Grades g1, g2 are in percent (rise per 100 units of horizontal run); a constant rate of grade change gives a parabola.",
            "Stations are horizontal distances; on a vertical curve the horizontal distance and the along-curve length are taken equal (grades are small).",
            "Stations and elevations share one length unit.",
        ],
        "limitations": [
            "Geometry only — this does not check stopping/passing sight distance or the AASHTO minimum K for a design speed; compare K against the design tables separately.",
            "Equal-tangent (symmetric) curve only; unequal-tangent (asymmetric) curves are not covered.",
        ],
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="trn.vertical_curve",
            module_version=VERSION,
            formula_id="vertical_curve_elevation",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="trn.vertical_curve",
        version=VERSION,
        domain="transportation",
        schema=VerticalCurveInput,
        fn=run,
        output_keys=["grade_diff", "K", "turning_station", "turning_elevation", "bvc_elevation", "evc_elevation"],
        formula_ids=[
            "grade_difference",
            "k_value",
            "bvc_evc",
            "vertical_curve_elevation",
            "turning_point",
        ],
    )
)
