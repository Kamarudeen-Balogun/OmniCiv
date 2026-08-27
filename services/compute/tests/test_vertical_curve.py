"""Golden test for ``trn.vertical_curve`` (equal-tangent parabolic vertical curve).

A crest curve joining g1 = +2.0 % to g2 = −4.0 % over L = 300 m, with the PVI at
station 1000 m / elevation 100.00 m — chosen so every number is exact by hand:

    A   = |−4 − 2| = 6.0 %                 K = L/A = 300/6 = 50 m/%
    BVC: sta 850,  y = 100 − 0.02·150 = 97.00 m
    EVC: sta 1150, y = 100 − 0.04·150 = 94.00 m
    r   = (−0.04 − 0.02)/300 = −0.0002 /m
    x_t = −0.02 / −0.0002 = 100 m  → interior high point
    y_t = 97 + 0.02·100 − 0.0001·100² = 98.00 m   (crest ⇒ high point)
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "g1": 2.0,
    "g2": -4.0,
    "length": 300.0,
    "pvi_station": 1000.0,
    "pvi_elevation": 100.0,
    "length_unit": "m",
}


def _result():
    module = registry.get("trn.vertical_curve")
    assert module is not None, "trn.vertical_curve should be registered"
    return module.run(INPUTS, standard_citation="AASHTO Green Book")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["grade_diff"], 6.0, abs_tol=1e-6)
    assert math.isclose(vals["K"], 50.0, abs_tol=1e-6)
    assert math.isclose(vals["turning_station"], 950.0, abs_tol=1e-3)
    assert math.isclose(vals["turning_elevation"], 98.0, abs_tol=1e-3)
    assert math.isclose(vals["bvc_elevation"], 97.0, abs_tol=1e-3)
    assert math.isclose(vals["evc_elevation"], 94.0, abs_tol=1e-3)
    assert out["status"] == "ok"


def test_crest_curve_and_interior_turning_point():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "vertical_curve"
    assert plot["curve_type"] == "crest"
    assert plot["turning"]["interior"] is True
    assert math.isclose(plot["turning"]["station"], 950.0, abs_tol=1e-3)
    assert math.isclose(plot["turning"]["elevation"], 98.0, abs_tol=1e-3)
    # Profile runs BVC→EVC; the interior high point is at least as high as every sample.
    prof = plot["profile"]
    assert len(prof) == 21
    assert math.isclose(prof[0]["station"], 850.0, abs_tol=1e-6)
    assert math.isclose(prof[0]["elevation"], 97.0, abs_tol=1e-3)
    assert math.isclose(prof[-1]["station"], 1150.0, abs_tol=1e-6)
    assert math.isclose(prof[-1]["elevation"], 94.0, abs_tol=1e-3)
    assert plot["turning"]["elevation"] >= max(p["elevation"] for p in prof) - 1e-6


def test_bvc_evc_and_pvi_geometry():
    out = _result()
    plot = out["plots"][0]
    assert math.isclose(plot["bvc"]["station"], 850.0, abs_tol=1e-6)
    assert math.isclose(plot["evc"]["station"], 1150.0, abs_tol=1e-6)
    assert math.isclose(plot["pvi"]["elevation"], 100.0, abs_tol=1e-6)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {"grade_difference", "k_value", "bvc_evc", "vertical_curve_elevation", "turning_point"} <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_sag_curve_turning_is_minimum():
    # Mirror-image sag: g1 = −4 %, g2 = +2 % over the same length.
    module = registry.get("trn.vertical_curve")
    out = module.run({"g1": -4.0, "g2": 2.0, "length": 300.0, "pvi_station": 1000.0, "pvi_elevation": 100.0})
    plot = out["plots"][0]
    assert plot["curve_type"] == "sag"
    assert plot["turning"]["interior"] is True
    assert plot["turning"]["elevation"] <= min(p["elevation"] for p in plot["profile"]) + 1e-6
    assert out["status"] == "ok"


def test_monotonic_profile_clamps_turning_to_endpoint():
    # Grades do not reverse (both uphill) → no interior vertex; low point is the BVC.
    module = registry.get("trn.vertical_curve")
    out = module.run({"g1": 2.0, "g2": 5.0, "length": 200.0, "pvi_station": 0.0, "pvi_elevation": 50.0})
    plot = out["plots"][0]
    assert plot["curve_type"] == "sag"  # g1 < g2
    assert plot["turning"]["interior"] is False
    assert out["status"] == "ok"


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_equal_grades():
    module = registry.get("trn.vertical_curve")
    bad = module.run({"g1": 2.0, "g2": 2.0, "length": 300.0})
    assert bad["status"] == "validation_error"
