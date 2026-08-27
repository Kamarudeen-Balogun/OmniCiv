"""Golden test for ``env.do_sag`` (Streeter–Phelps dissolved-oxygen sag).

A reach below an outfall with L0 = 20 mg/L, D0 = 2 mg/L, kd = 0.30/day,
kr = 0.60/day, DO_sat = 9.0 mg/L and a stream velocity u = 0.4 m/s — chosen so
the sag is exact by hand:

    kr − kd = 0.30,  kr/kd = 2.0
    bracket = 1 − D0·(kr−kd)/(kd·L0) = 1 − 2·0.30/(0.30·20) = 0.9
    t_c = ln(2.0·0.9)/0.30 = ln(1.8)/0.30 = 1.959289 day
    since kd/(kr−kd) = 1, e^(−kd·t_c) = 1/1.8, so
    D_c = (kd/kr)·L0·e^(−kd·t_c) = 0.5·20/1.8 = 5.555556 mg/L
    DO_min = 9 − 5.555556 = 3.444444 mg/L
    DO_0   = 9 − 2 = 7.0 mg/L
    u = 0.4 m/s = 34.56 km/day → x_c = 34.56·1.959289 = 67.7130 km
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "l0": 20.0,
    "d0": 2.0,
    "kd": 0.30,
    "kr": 0.60,
    "do_sat": 9.0,
    "velocity": 0.4,
}

EXPECTED_TC = math.log(1.8) / 0.30       # 1.9592888830…
EXPECTED_DC = 0.5 * 20.0 / 1.8           # 5.5555555556
EXPECTED_DO_MIN = 9.0 - EXPECTED_DC      # 3.4444444444
EXPECTED_DO0 = 7.0
EXPECTED_XC = 0.4 * 86.4 * EXPECTED_TC   # 67.7130237967


def _result():
    module = registry.get("env.do_sag")
    assert module is not None, "env.do_sag should be registered"
    return module.run(INPUTS, standard_citation="Davis — Environmental Engineering")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["critical_time"], EXPECTED_TC, abs_tol=1e-3)
    assert math.isclose(vals["critical_deficit"], EXPECTED_DC, abs_tol=1e-3)
    assert math.isclose(vals["do_min"], EXPECTED_DO_MIN, abs_tol=1e-3)
    assert math.isclose(vals["initial_do"], EXPECTED_DO0, abs_tol=1e-6)
    assert math.isclose(vals["critical_distance"], EXPECTED_XC, abs_tol=1e-2)
    assert out["status"] == "ok"


def test_deficit_cross_check_and_plot_shape():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "do_sag"
    assert math.isclose(plot["do_sat"], 9.0, abs_tol=1e-9)
    assert math.isclose(plot["critical"]["t"], EXPECTED_TC, abs_tol=1e-3)
    assert math.isclose(plot["critical"]["do"], EXPECTED_DO_MIN, abs_tol=1e-3)
    assert math.isclose(plot["critical"]["deficit"], EXPECTED_DC, abs_tol=1e-3)
    assert math.isclose(plot["initial"]["do"], EXPECTED_DO0, abs_tol=1e-6)
    # Profile starts at the mix point (t=0, DO=DO_0); no sample dips below the sag.
    prof = plot["profile"]
    assert len(prof) == 41
    assert math.isclose(prof[0]["t"], 0.0, abs_tol=1e-9)
    assert math.isclose(prof[0]["do"], EXPECTED_DO0, abs_tol=1e-3)
    assert min(p["do"] for p in prof) >= plot["critical"]["do"] - 1e-2
    # velocity → distance mapping present
    assert plot["critical_distance"] is not None
    assert math.isclose(plot["critical_distance"], EXPECTED_XC, abs_tol=1e-2)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s["formula_id"] for s in out["steps"]}
    assert {"do_deficit", "critical_time", "critical_deficit", "do_minimum", "critical_distance"} <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_self_consistency_checks_pass():
    out = _result()
    by_name = {c["name"]: c for c in out["checks"]}
    assert by_name["deficit_self_consistent"]["passed"] is True
    assert by_name["rates_differ"]["passed"] is True


def test_optional_velocity_omitted():
    # Without velocity there is no distance result, but the sag itself is unchanged.
    module = registry.get("env.do_sag")
    out = module.run({"l0": 20.0, "d0": 2.0, "kd": 0.30, "kr": 0.60, "do_sat": 9.0})
    keys = {r["key"] for r in out["results"]}
    assert "critical_distance" not in keys
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["do_min"], EXPECTED_DO_MIN, abs_tol=1e-3)
    assert out["plots"][0]["critical_distance"] is None
    assert out["status"] == "ok"


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_equal_rates():
    module = registry.get("env.do_sag")
    bad = module.run({"l0": 20.0, "d0": 2.0, "kd": 0.5, "kr": 0.5, "do_sat": 9.0})
    assert bad["status"] == "validation_error"


def test_rejects_deficit_above_saturation():
    module = registry.get("env.do_sag")
    bad = module.run({"l0": 20.0, "d0": 12.0, "kd": 0.30, "kr": 0.60, "do_sat": 9.0})
    assert bad["status"] == "validation_error"
