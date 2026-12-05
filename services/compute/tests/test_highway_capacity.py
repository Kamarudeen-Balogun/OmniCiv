"""Golden tests for trn.highway_capacity (HCM 6th edition, Ch. 12/14).

Golden freeway (by hand): V = 4,500 veh/h, PHF = 0.92, N = 3 lanes,
10% trucks on level terrain, f_p = 1.0, FFS = 70 mph:

    f_HV = 1/(1 + 0.10·(1.5 − 1)) = 1/1.05 = 0.9524
    v_p  = 4500/(0.92·3·0.9524·1.0) = 4500/2.6286 = 1,711.96 pc/h/ln
    c_lane = 2,400 pc/h/ln (FFS 70 mph, HCM capacity table)
    c    = 2,400·3 = 7,200 pc/h
    v/c  = 1711.96/2400 = 0.713
    D    = v_p/FFS = 1711.96/70 = 24.46 pc/mi/ln → LOS C (18 < D ≤ 26)

Second golden (FFS from the base speed less adjustments): V = 3,000 veh/h,
PHF = 0.95, N = 2, no heavy vehicles, BFFS = 75 mph, lane-width 1.9,
lateral-clearance 0.4, no other adjustments:

    FFS  = 75 − 1.9 − 0.4 = 72.70 mph → c_lane = 2,400 pc/h/ln
    v_p  = 3000/(0.95·2·1.0·1.0) = 1,578.95 pc/h/ln
    v/c  = 1578.95/2400 = 0.658;  D = 1578.95/72.70 = 21.72 pc/mi/ln → LOS C
"""
from __future__ import annotations

import math

import importlib

from omniciv_compute.core import registry

CITATION = "Highway Capacity Manual, 6th edition"


def _result(inputs):
    # The domain __init__.py import lines land with the wiring spec (after
    # the footing push); until then import this module file directly so it
    # self-registers — the same pattern the strip-footing test uses for
    # unlanded siblings.
    importlib.import_module("omniciv_compute.modules.transportation.highway_capacity")
    module = registry.get("trn.highway_capacity")
    assert module is not None, "trn.highway_capacity should be registered"
    return module.run(inputs, standard_citation=CITATION)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _param(out, symbol):
    return next(p for p in out["parameters"] if p["symbol"] == symbol)


def test_freeway_matches_hand_calc():
    out = _result({
        "volume": 4500.0, "phf": 0.92, "num_lanes": 3,
        "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["f_HV"], 0.9524, abs_tol=0.0005)
    assert math.isclose(vals["v_p"], 1711.96, abs_tol=0.5)
    assert math.isclose(vals["FFS"], 70.0, abs_tol=0.05)
    assert math.isclose(vals["capacity_per_lane"], 2400.0, abs_tol=0.5)
    assert math.isclose(vals["capacity_total"], 7200.0, abs_tol=0.5)
    assert math.isclose(vals["vc_ratio"], 0.713, abs_tol=0.002)
    assert math.isclose(vals["density"], 24.46, abs_tol=0.05)
    assert _param(out, "LOS")["value"] == "C"
    assert [r["key"] for r in out["results"]] == registry.get("trn.highway_capacity").output_keys
    assert [p["kind"] for p in out["plots"]] == ["highway_segment"]
    assert all(CITATION in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["within_capacity"] is True
    # The FFS-speed assumption and its limitation are stated, not hidden.
    assert any("free-flow speed" in a for a in out["assumptions"])
    assert any("near capacity" in lim for lim in out["limitations"])


def test_ffs_from_base_less_adjustments():
    out = _result({
        "volume": 3000.0, "phf": 0.95, "num_lanes": 2,
        "base_free_flow_speed": 75.0, "lane_width_adj": 1.9,
        "lateral_clearance_adj": 0.4,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["FFS"], 72.70, abs_tol=0.05)
    assert math.isclose(vals["v_p"], 1578.95, abs_tol=0.5)
    assert math.isclose(vals["vc_ratio"], 0.658, abs_tol=0.002)
    assert math.isclose(vals["density"], 21.72, abs_tol=0.05)
    assert _param(out, "LOS")["value"] == "C"


def test_direct_heavy_vehicle_factor_wins():
    """f_HV = 0.90 supplied directly: v_p = 4500/(0.92·3·0.90) = 1,811.59;
    v/c = 0.755, D = 25.88 → still LOS C (just inside the 26 boundary)."""
    out = _result({
        "volume": 4500.0, "phf": 0.92, "num_lanes": 3,
        "heavy_vehicle_factor": 0.90, "pct_trucks": 50.0,
        "free_flow_speed": 70.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["f_HV"], 0.90, abs_tol=0.0005)
    assert math.isclose(vals["v_p"], 1811.59, abs_tol=0.5)
    assert _param(out, "LOS")["value"] == "C"


def test_multilane_capacity_table():
    """Multilane, FFS 55 mph → 2,100 pc/h/ln: V = 2,000, PHF 0.90, N = 2,
    f_HV 1.0 → v_p = 1111.11, v/c = 0.529, D = 20.20 → LOS C."""
    out = _result({
        "facility_type": "multilane", "volume": 2000.0, "phf": 0.90,
        "num_lanes": 2, "free_flow_speed": 55.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["capacity_per_lane"], 2100.0, abs_tol=0.5)
    assert math.isclose(vals["v_p"], 1111.11, abs_tol=0.5)
    assert math.isclose(vals["vc_ratio"], 0.529, abs_tol=0.002)
    assert math.isclose(vals["density"], 20.20, abs_tol=0.05)
    assert _param(out, "LOS")["value"] == "C"


def test_multilane_capacity_65_and_70():
    """Audit W4: the multilane table was missing the 65/70 mph band. HCM
    6th Exhibit 12-4 (and its worked example: FFS_adj = 67.5 mph →
    c = 2300 pc/h/ln): c = 1900 + 20·(FFS − 45), capped at 2300, so
    FFS 65 and FFS 70 both give 2300 pc/h/ln. Same traffic as the
    55 mph golden (V = 2000, PHF 0.90, N = 2, f_HV 1.0): v_p = 1111.11,
    v/c = 0.483 in both. Density is v_p/FFS: 17.09 at 65 mph, 15.87 at
    70 mph — both LOS B (the 55 mph golden's D = 20.20 is LOS C — the
    faster free-flow speed drops the density a band)."""
    for ffs, density in ((65.0, 17.09), (70.0, 15.87)):
        out = _result({
            "facility_type": "multilane", "volume": 2000.0, "phf": 0.90,
            "num_lanes": 2, "free_flow_speed": ffs,
        })
        assert out["status"] == "ok"
        vals = _vals(out)
        assert math.isclose(vals["capacity_per_lane"], 2300.0, abs_tol=0.5)
        assert math.isclose(vals["v_p"], 1111.11, abs_tol=0.5)
        assert math.isclose(vals["vc_ratio"], 0.483, abs_tol=0.002)
        assert math.isclose(vals["density"], density, abs_tol=0.05)
        assert _param(out, "LOS")["value"] == "B"


def test_oversaturated_is_flagged_los_f():
    """V = 8,000 veh/h on the golden freeway: v_p = 3043.48 pc/h/ln,
    v/c = 1.268 > 1 → LOS F, anomaly, never a silent pass."""
    out = _result({
        "volume": 8000.0, "phf": 0.92, "num_lanes": 3,
        "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["vc_ratio"], 1.268, abs_tol=0.002)
    assert _param(out, "LOS")["value"] == "F"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["within_capacity"] is False


def test_ffs_below_table_floor_is_refused():
    """FFS 50 mph on a freeway is below the 55 mph floor of the capacity
    table — no capacity is guessed; anomaly with no results."""
    out = _result({
        "volume": 1000.0, "phf": 0.92, "num_lanes": 2, "free_flow_speed": 50.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("below the HCM capacity table" in lim for lim in out["limitations"])


def test_rejects_invalid_inputs():
    module = registry.get("trn.highway_capacity")
    # Both FFS paths supplied at once.
    bad = module.run({"volume": 1000.0, "num_lanes": 2,
                      "free_flow_speed": 70.0, "base_free_flow_speed": 75.0})
    assert bad["status"] == "validation_error"
    # Neither FFS path supplied.
    bad = module.run({"volume": 1000.0, "num_lanes": 2})
    assert bad["status"] == "validation_error"
    # Truck + RV shares over 100%.
    bad = module.run({"volume": 1000.0, "num_lanes": 2, "free_flow_speed": 70.0,
                      "pct_trucks": 80.0, "pct_rvs": 30.0})
    assert bad["status"] == "validation_error"


def test_worked_calculation_present_and_reproducible():
    out = _result({"volume": 4500.0, "phf": 0.92, "num_lanes": 3,
                   "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0})
    assert len(out["steps"]) >= 6
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "trn.highway_capacity"
    assert out["provenance"]["module_version"] == "0.1.0"
    again = _result({"volume": 4500.0, "phf": 0.92, "num_lanes": 3,
                     "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0})
    assert again["results"] == out["results"]


def test_plot_segment_and_spacing():
    out = _result({
        "volume": 4500.0, "phf": 0.92, "num_lanes": 3,
        "pct_trucks": 10.0, "terrain": "level", "free_flow_speed": 70.0,
    })
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "highway_segment"
    assert plot["los"] == "C"
    assert plot["num_lanes"] == 3
    assert math.isclose(plot["v_p"], 1711.96, abs_tol=0.5)
    assert plot["cap_lane"] == 2400
    assert math.isclose(plot["vc_ratio"], 0.713, abs_tol=0.001)
    assert math.isclose(plot["density"], 24.46, abs_tol=0.05)
    assert math.isclose(plot["spacing_m"], 1609.34 / 24.46, abs_tol=0.05)
    assert math.isclose(plot["length_m"], 3.0 * plot["spacing_m"], abs_tol=0.05)
