"""Golden test for ``svy.traverse_bowditch`` (Bowditch / compass-rule adjustment).

A four-leg closed loop on cardinal bearings, so every latitude/departure is exact
by hand and the misclosure is a clean 1.000 unit in latitude:

    leg  bearing  length   ΔN = L·cosθ   ΔE = L·sinθ
     1     90°     200        0            +200
     2    180°     100      −100             0
     3    270°     200        0            −200
     4      0°      99      + 99             0
    ---------------------------------------------------
    ΣΔN = −1.000,  ΣΔE = 0.000
    e   = √((−1)² + 0²) = 1.000
    P   = ΣL = 599,  precision = 1 : 599

Bowditch corrections (δΔN_i = −ΣΔN·L_i/P = +L_i/599, δΔE_i = 0) close the loop.
Starting at (1000, 1000): adjusted stations

     1 (1000.000, 1000.000)
     2 (1200.000, 1000.334)
     3 (1200.000,  900.501)
     4 (1000.000,  900.835)   → back to (1000.000, 1000.000)

Enclosed area (shoelace) = 19 899.83 units².
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "legs": [
        {"bearing": 90.0, "length": 200.0},
        {"bearing": 180.0, "length": 100.0},
        {"bearing": 270.0, "length": 200.0},
        {"bearing": 0.0, "length": 99.0},
    ],
    "start_e": 1000.0,
    "start_n": 1000.0,
    "length_unit": "m",
}

EXPECTED_MISCLOSURE = 1.0
EXPECTED_PRECISION = 599.0
EXPECTED_AREA = 19899.83


def _result():
    module = registry.get("svy.traverse_bowditch")
    assert module is not None, "svy.traverse_bowditch should be registered"
    return module.run(INPUTS, standard_citation="Ghilani — Elementary Surveying")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["misclosure"], EXPECTED_MISCLOSURE, abs_tol=1e-3)
    assert math.isclose(vals["precision"], EXPECTED_PRECISION, abs_tol=1.0)
    assert math.isclose(vals["area"], EXPECTED_AREA, abs_tol=0.1)
    assert math.isclose(vals["sum_lat"], -1.0, abs_tol=1e-3)
    assert math.isclose(vals["sum_dep"], 0.0, abs_tol=1e-6)
    assert math.isclose(vals["perimeter"], 599.0, abs_tol=1e-9)
    assert out["status"] == "ok"


def test_adjusted_traverse_closes():
    """After Bowditch adjustment the latitudes/departures sum to zero, so the
    polygon closes and the plot's adjusted ring matches the hand calc."""
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["adjusted_closes"] is True
    plot = out["plots"][0]
    assert plot["kind"] == "traverse"
    adj = plot["adjusted"]
    assert len(adj) == 4
    assert math.isclose(adj[0]["e"], 1000.0, abs_tol=1e-3)
    assert math.isclose(adj[0]["n"], 1000.0, abs_tol=1e-3)
    assert math.isclose(adj[1]["e"], 1200.0, abs_tol=1e-3)
    assert math.isclose(adj[1]["n"], 1000.334, abs_tol=1e-2)
    assert math.isclose(adj[2]["e"], 1200.0, abs_tol=1e-3)
    assert math.isclose(adj[2]["n"], 900.501, abs_tol=1e-2)
    assert math.isclose(adj[3]["e"], 1000.0, abs_tol=1e-3)
    assert math.isclose(adj[3]["n"], 900.835, abs_tol=1e-2)


def test_raw_ring_does_not_close():
    """The raw (unadjusted) ring ends one unit short in northing — the misclosure."""
    out = _result()
    raw = out["plots"][0]["raw"]
    assert len(raw) == 5  # start + 4 legs; the last point is the non-closing return
    assert math.isclose(raw[-1]["e"], 1000.0, abs_tol=1e-6)
    assert math.isclose(raw[-1]["n"], 999.0, abs_tol=1e-3)  # 1000 − 1.0 misclosure


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {"lat_dep", "misclosure", "bowditch_correction", "adjusted_coordinates", "area_shoelace"} <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("svy.traverse_bowditch")
    bad = module.run({"legs": [{"bearing": 90, "length": 100}]})  # min_length=3
    assert bad["status"] == "validation_error"


# ---------------------------------------------------------------------------
# v0.2.0 — closure acceptance, withholding, per-leg table, geometry checks
# ---------------------------------------------------------------------------

def _cardinal_with(**overrides):
    inputs = dict(INPUTS)
    inputs.update(overrides)
    return inputs


def test_acceptance_boundary_passes_exactly_at_the_limit():
    """The cardinal loop closes at 1:599. A project minimum of 1:599 passes
    (at the limit is good enough); 1:600 fails."""
    module = registry.get("svy.traverse_bowditch")
    ok = module.run(_cardinal_with(min_precision=599))
    assert ok["status"] == "ok"
    assert {c["name"]: c["passed"] for c in ok["checks"]}["closure_acceptance"] is True
    assert "area" in {r["key"] for r in ok["results"]}
    assert ok["plots"][0]["withheld"] is False

    bad = module.run(_cardinal_with(min_precision=600))
    assert bad["status"] == "anomaly"
    assert {c["name"]: c["passed"] for c in bad["checks"]}["closure_acceptance"] is False
    assert "area" not in {r["key"] for r in bad["results"]}
    assert bad["plots"][0]["adjusted"] is None
    assert bad["plots"][0]["withheld"] is True
    assert any("Adjustment withheld" in t for t in bad["limitations"])
    assert any("what to do next" in s["label"].lower() for s in bad["steps"])
    # The raw traverse stays visible even when adjustment is withheld.
    vals = {r["key"]: r["value"] for r in bad["results"]}
    assert math.isclose(vals["misclosure"], 1.0, abs_tol=1e-3)
    assert math.isclose(vals["precision"], 599.0, abs_tol=1.0)


def test_no_limit_means_no_acceptance_assessment():
    out = _result()
    assert "closure_acceptance" not in {c["name"] for c in out["checks"]}
    assert any("has not been assessed against a project limit" in t for t in out["limitations"])
    assert out["status"] == "ok"


def test_exact_closure_passes_any_finite_limit_and_reports_no_precision():
    """An equilateral triangle closes exactly (to float noise): no precision
    result, acceptance passes, area is the triangle's area."""
    import math as _math

    legs = [
        {"bearing": 0.0, "length": 100.0},
        {"bearing": 120.0, "length": 100.0},
        {"bearing": 240.0, "length": 100.0},
    ]
    out = registry.get("svy.traverse_bowditch").run(
        {"legs": legs, "start_e": 0.0, "start_n": 0.0, "min_precision": 5000}
    )
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["misclosure"], 0.0, abs_tol=1e-9)
    assert "precision" not in vals  # exact close has no finite 1:x
    assert math.isclose(vals["area"], _math.sqrt(3) / 4 * 10000, abs_tol=0.1)
    assert out["status"] == "ok"
    assert {c["name"]: c["passed"] for c in out["checks"]}["closure_acceptance"] is True


def test_coordinate_translation_changes_only_the_coordinates():
    """Same legs from three different starts: misclosure, precision and area
    are identical; adjusted stations shift by exactly the start offset."""
    module = registry.get("svy.traverse_bowditch")
    starts = [(0.0, 0.0), (1000.0, 1000.0), (452318.5, 6120450.25)]
    outs = [
        module.run({"legs": INPUTS["legs"], "start_e": e, "start_n": n})
        for e, n in starts
    ]
    keys = [{r["key"]: r["value"] for r in o["results"]} for o in outs]
    for k in keys[1:]:
        assert k == keys[0]
    adj0 = outs[0]["plots"][0]["adjusted"]
    for (e, n), out in zip(starts[1:], outs[1:]):
        adj = out["plots"][0]["adjusted"]
        for a, b in zip(adj0, adj):
            assert math.isclose(b["e"] - a["e"], e, abs_tol=1e-6)
            assert math.isclose(b["n"] - a["n"], n, abs_tol=1e-6)


def test_degenerate_collinear_loop_is_flagged_and_has_no_area():
    """Four legs back and forth along one line close exactly but enclose no
    area: the loop is degenerate, not a boundary survey."""
    legs = [
        {"bearing": 90.0, "length": 100.0},
        {"bearing": 270.0, "length": 100.0},
        {"bearing": 90.0, "length": 50.0},
        {"bearing": 270.0, "length": 50.0},
    ]
    out = registry.get("svy.traverse_bowditch").run({"legs": legs, "start_e": 0.0, "start_n": 0.0})
    assert out["status"] == "anomaly"
    assert {c["name"]: c["passed"] for c in out["checks"]}["polygon_nondegenerate"] is False
    assert "area" not in {r["key"] for r in out["results"]}
    assert any("does not establish a valid boundary survey" in t for t in out["limitations"])


def test_self_intersecting_bow_tie_is_flagged_and_has_no_area():
    """A bow-tie loop closes exactly but crosses itself: the shoelace value is
    not a valid enclosed area."""
    import math as _math

    d = 100.0 * _math.sqrt(2.0)
    legs = [
        {"bearing": 45.0, "length": d},
        {"bearing": 180.0, "length": 100.0},
        {"bearing": 315.0, "length": d},
        {"bearing": 180.0, "length": 100.0},
    ]
    out = registry.get("svy.traverse_bowditch").run({"legs": legs, "start_e": 0.0, "start_n": 0.0})
    assert out["status"] == "anomaly"
    assert {c["name"]: c["passed"] for c in out["checks"]}["polygon_simple"] is False
    assert "area" not in {r["key"] for r in out["results"]}


def test_adjust_false_shows_raw_only():
    out = registry.get("svy.traverse_bowditch").run(_cardinal_with(adjust=False))
    assert out["status"] == "ok"
    assert "area" not in {r["key"] for r in out["results"]}
    assert out["plots"][0]["adjusted"] is None
    assert out["plots"][0]["withheld"] is True
    assert any("not requested" in t for t in out["limitations"])


def test_per_leg_table_steps_carry_raw_correction_adjusted_and_station():
    """The usable table: one step per leg with raw components, Bowditch
    correction, adjusted components and the station it reaches; plus a
    coordinates summary step. The withheld run has raw-only leg steps and an
    explicit next-step step, and no area step."""
    out = _result()
    table = [s for s in out["steps"] if "raw, correction, adjusted, station" in s["label"]]
    assert len(table) == 4
    for s in table:
        assert "ΔN′" in s["substituted"] and "ΔE′" in s["substituted"]
        assert "station" in s["substituted"]
        assert s["formula_id"] == "bowditch_correction"
    summary = [s for s in out["steps"] if s["label"] == "Adjusted station coordinates"]
    assert len(summary) == 1 and summary[0]["formula_id"] == "adjusted_coordinates"

    withheld = registry.get("svy.traverse_bowditch").run(_cardinal_with(min_precision=5000))
    raw_steps = [s for s in withheld["steps"] if "adjustment withheld" in s["label"]]
    assert len(raw_steps) == 4
    assert any("what to do next" in s["label"].lower() for s in withheld["steps"])
    assert not any(s["formula_id"] == "area_shoelace" for s in withheld["steps"])


def test_changing_an_input_changes_the_result():
    shorter = _cardinal_with(legs=[{**leg, "length": 98.0} if i == 3 else leg for i, leg in enumerate(INPUTS["legs"])])
    vals = {r["key"]: r["value"] for r in registry.get("svy.traverse_bowditch").run(shorter)["results"]}
    assert math.isclose(vals["misclosure"], 2.0, abs_tol=1e-3)
    assert math.isclose(vals["precision"], 299.0, abs_tol=1.0)


def test_rejects_non_finite_inputs_and_bad_units_and_bad_limits():
    module = registry.get("svy.traverse_bowditch")
    assert module.run({"legs": [{"bearing": float("nan"), "length": 100}, {"bearing": 180, "length": 100}, {"bearing": 270, "length": 100}]})["status"] == "validation_error"
    assert module.run({"legs": [{"bearing": 90, "length": float("inf")}, {"bearing": 180, "length": 100}, {"bearing": 270, "length": 100}]})["status"] == "validation_error"
    assert module.run({**INPUTS, "length_unit": "kg"})["status"] == "validation_error"
    assert module.run({**INPUTS, "min_precision": 0})["status"] == "validation_error"
    assert module.run({**INPUTS, "min_precision": -5})["status"] == "validation_error"
    # A real length unit other than metres is accepted (values stay as given).
    assert module.run({**INPUTS, "length_unit": "ft"})["status"] == "ok"
