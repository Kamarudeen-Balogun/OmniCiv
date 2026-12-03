"""Golden tests for trn.sight_distance (AASHTO Green Book).

Golden road (metric, downhill): V = 100 km/h, t = 2.5 s, f = 0.35,
grade −4% (downhill), sight available 210 m — all by hand:

    d_pr = 0.278·V·t = 0.278·100·2.5 = 69.50 m
    d_br = V²/(254·(f + G)) = 100²/(254·(0.35 − 0.04))
         = 10 000/(254·0.31) = 10 000/78.74 = 127.00 m
    SSD  = 69.50 + 127.00 = 196.50 m  (210 m available → adequate)

Decision sight distance with a supplied decision time t_dec = 5.0 s:

    DSD = 0.278·100·5.0 + 127.00 = 139.00 + 127.00 = 266.00 m

Passing sight distance with all six passing inputs (V = 80 km/h,
t1 = 4.0 s, m = 15 km/h, a = 2.5 km/h/s, t2 = 10 s, V_opp = 80 km/h,
clearance d3 = 30 m) — by hand:

    d1 = 0.278·t1·(V − m + a·t1/2) = 0.278·4·(80 − 15 + 2.5·4/2)
       = 1.112·(65 + 5) = 77.84 m
    d2 = 0.278·V·t2 = 0.278·80·10 = 222.40 m
    d3 = 30 m (given)
    d4 = 0.278·V_opp·t2 = 0.278·80·10 = 222.40 m
    PSD = 77.84 + 222.40 + 30 + 222.40 = 552.64 m
"""
from __future__ import annotations

import math

import importlib

from omniciv_compute.core import registry

CITATION = "AASHTO Green Book"


def _result(inputs):
    # The domain __init__.py import lines land with the wiring spec (after
    # the footing push); until then import this module file directly so it
    # self-registers — the same pattern the strip-footing test uses for
    # unlanded siblings.
    importlib.import_module("omniciv_compute.modules.transportation.sight_distance")
    module = registry.get("trn.sight_distance")
    assert module is not None, "trn.sight_distance should be registered"
    return module.run(inputs, standard_citation=CITATION)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


BASE = {"design_speed": 100.0, "grade_percent": -4.0}


def test_ssd_matches_hand_calc():
    out = _result({**BASE, "provided_sight_distance": 210.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["d_reaction"], 69.50, abs_tol=0.05)
    assert math.isclose(vals["d_braking"], 127.00, abs_tol=0.05)
    assert math.isclose(vals["SSD"], 196.50, abs_tol=0.05)
    assert [r["key"] for r in out["results"]] == ["d_reaction", "d_braking", "SSD"]
    assert [p["kind"] for p in out["plots"]] == ["sight_distance"]
    assert all(CITATION in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["provided_adequate"] is True
    # DSD/PSD are not reported when their inputs are not supplied — and the
    # limitations say why, rather than inventing them.
    assert "DSD" not in vals and "PSD" not in vals
    assert any("decision sight distance is not reported" in lim for lim in out["limitations"])
    assert any("passing sight distance is not reported" in lim for lim in out["limitations"])
    # The assumed t and f are stated as assumptions.
    assert any("2.5 s" in a for a in out["assumptions"])
    assert any("f = 0.35" in a for a in out["assumptions"])


def test_uphill_grade_shortens_braking():
    """Same speed on a +4% upgrade: d_br = 10 000/(254·0.39) = 100.94 m,
    SSD = 69.50 + 100.94 = 170.44 m — the grade helps braking uphill."""
    out = _result({"design_speed": 100.0, "grade_percent": 4.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["d_braking"], 100.94, abs_tol=0.05)
    assert math.isclose(vals["SSD"], 170.44, abs_tol=0.05)


def test_us_customary_matches_hand_calc():
    """V = 60 mph, t = 2.5 s, f = 0.35, level: d_pr = 1.47·60·2.5 = 220.50 ft;
    d_br = 60²/(30·0.35) = 3600/10.5 = 342.86 ft; SSD = 563.36 ft."""
    out = _result({"unit_system": "us_customary", "design_speed": 60.0, "grade_percent": 0.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["d_reaction"], 220.50, abs_tol=0.05)
    assert math.isclose(vals["d_braking"], 342.86, abs_tol=0.05)
    assert math.isclose(vals["SSD"], 563.36, abs_tol=0.05)


def test_dsd_matches_hand_calc():
    out = _result({**BASE, "decision_time": 5.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["DSD"], 266.00, abs_tol=0.05)
    assert math.isclose(vals["SSD"], 196.50, abs_tol=0.05)


def test_psd_matches_hand_calc():
    out = _result({
        "design_speed": 80.0, "grade_percent": 0.0,
        "passing_t1": 4.0, "passing_speed_diff": 15.0, "passing_accel": 2.5,
        "passing_t2": 10.0, "opposing_speed": 80.0, "passing_clearance": 30.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    # d1 = 77.84, d2 = 222.40, d4 = 222.40; SSD here is 0.278·80·2.5 +
    # 80²/(254·0.35) = 55.60 + 71.99 = 127.59 m.
    assert math.isclose(vals["SSD"], 127.59, abs_tol=0.05)
    assert math.isclose(vals["PSD"], 552.64, abs_tol=0.05)
    d1 = next(s for s in out["steps"] if s["label"].startswith("Passing sight distance — initial"))
    assert math.isclose(d1["value"], 77.84, abs_tol=0.05)
    d2 = next(s for s in out["steps"] if s["label"].startswith("Passing sight distance — in the opposing"))
    assert math.isclose(d2["value"], 222.40, abs_tol=0.05)


def test_provided_short_is_flagged():
    """Only 150 m available against 196.50 m required — anomaly, never a
    silent pass."""
    out = _result({**BASE, "provided_sight_distance": 150.0})
    assert out["status"] == "anomaly"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["provided_adequate"] is False
    assert math.isclose(_vals(out)["SSD"], 196.50, abs_tol=0.05)


def test_changed_assumptions_are_honoured():
    """t = 2.0 s, f = 0.40 (dry pavement): d_pr = 55.60 m,
    d_br = 10 000/(254·0.36) = 109.36 m, SSD = 164.96 m — the assumed
    values are inputs, not hard-coded."""
    out = _result({**BASE, "reaction_time": 2.0, "friction": 0.40})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["d_reaction"], 55.60, abs_tol=0.05)
    assert math.isclose(vals["d_braking"], 109.36, abs_tol=0.05)
    assert math.isclose(vals["SSD"], 164.96, abs_tol=0.05)


def test_rejects_invalid_inputs():
    module = registry.get("trn.sight_distance")
    # A partial PSD group: no phase time or clearance is assumed.
    bad = module.run({"design_speed": 80.0, "passing_t1": 4.0, "passing_t2": 10.0})
    assert bad["status"] == "validation_error"
    # Steep downgrade where f + G ≤ 0: no stopping distance exists.
    bad = module.run({"design_speed": 100.0, "grade_percent": -30.0, "friction": 0.30})
    assert bad["status"] == "validation_error"
    # Negative speed.
    bad = module.run({"design_speed": -50.0})
    assert bad["status"] == "validation_error"


def test_worked_calculation_present_and_reproducible():
    out = _result({**BASE, "decision_time": 5.0})
    assert len(out["steps"]) >= 4
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "trn.sight_distance"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert _result({**BASE})["results"] == _result({**BASE})["results"]


def test_plot_carries_profile_segments():
    out = _result({**BASE, "provided_sight_distance": 210.0, "decision_time": 5.0,
                   "passing_t1": 4.0, "passing_speed_diff": 15.0, "passing_accel": 2.5,
                   "passing_t2": 10.0, "opposing_speed": 80.0, "passing_clearance": 30.0})
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "sight_distance"
    assert math.isclose(plot["d_reaction"], 69.50, abs_tol=0.05)
    assert math.isclose(plot["d_braking"], 127.00, abs_tol=0.05)
    assert math.isclose(plot["ssd"], 196.50, abs_tol=0.05)
    assert math.isclose(plot["dsd"], 266.00, abs_tol=0.05)
    assert math.isclose(plot["psd"], 630.48, abs_tol=0.05)
    assert math.isclose(plot["psd_parts"]["d1"], 100.08, abs_tol=0.05)
    assert math.isclose(plot["psd_parts"]["d2"], 278.00, abs_tol=0.05)
    assert math.isclose(plot["psd_parts"]["d3"], 30.0, abs_tol=0.05)
    assert math.isclose(plot["psd_parts"]["d4"], 222.40, abs_tol=0.05)
    assert plot["provided"] == 210.0
    assert math.isclose(plot["d_reaction"] + plot["d_braking"], plot["ssd"], abs_tol=0.01)


def test_plot_without_optional_distances():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["dsd"] is None and plot["psd"] is None and plot["psd_parts"] is None
    assert plot["provided"] is None
