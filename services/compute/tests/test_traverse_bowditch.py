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
