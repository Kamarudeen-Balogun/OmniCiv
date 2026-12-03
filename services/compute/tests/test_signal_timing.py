"""Golden tests for trn.signal_timing (Webster, 1958).

Golden intersection (by hand): two phases, total lost time L = 8 s,
North–South q = 600 veh/h on s = 1,800 veh/h, East–West q = 450 veh/h
on s = 1,800 veh/h; pedestrian crossing 14 m at 1.2 m/s on the
North–South phase:

    y_NS = 600/1800 = 0.3333;  y_EW = 450/1800 = 0.2500;  Y = 0.5833
    C_o  = (1.5·8 + 5)/(1 − 0.5833) = 17/0.4167 = 40.80 s
    C    = 45 s (40.80 rounded up to the next 5 s)
    g_NS = (0.3333/0.5833)·(45 − 8) = 0.5714·37 = 21.14 s
    g_EW = (0.2500/0.5833)·37 = 0.4286·37 = 15.86 s   (Σg = 37 = C − L)
    t_ped = 14/1.2 = 11.67 s ≤ g_NS = 21.14 s → adequate

Webster average delay on the practical cycle (λ = g/C, x = q/(λ·s),
q in veh/s; d = C(1−λ)²/(2(1−λx)) + x²/(2q(1−x))
− 0.65·(C/q²)^(1/3)·x^(2+5λ)):

    NS: λ = 21.14/45 = 0.4698, x = 600/(0.4698·1800) = 0.7095,
        d = 12.97 s/veh
    EW: λ = 15.86/45 = 0.3524, x = 450/(0.3524·1800) = 0.7095,
        d = 16.97 s/veh
"""
from __future__ import annotations

import math

import importlib

from omniciv_compute.core import registry

CITATION = "Webster (1958)"

GOLDEN = {
    "phases": [
        {"name": "North-South", "demand_flow": 600.0, "saturation_flow": 1800.0},
        {"name": "East-West", "demand_flow": 450.0, "saturation_flow": 1800.0},
    ],
    "lost_time_total": 8.0,
    "pedestrian_phase": "North-South",
    "pedestrian_crossing_distance": 14.0,
}


def _result(inputs):
    # The domain __init__.py import lines land with the wiring spec (after
    # the footing push); until then import this module file directly so it
    # self-registers — the same pattern the strip-footing test uses for
    # unlanded siblings.
    importlib.import_module("omniciv_compute.modules.transportation.signal_timing")
    module = registry.get("trn.signal_timing")
    assert module is not None, "trn.signal_timing should be registered"
    return module.run(inputs, standard_citation=CITATION)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_webster_matches_hand_calc():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Y"], 0.5833, abs_tol=0.0005)
    assert math.isclose(vals["Co"], 40.80, abs_tol=0.05)
    assert math.isclose(vals["cycle"], 45.0, abs_tol=0.05)
    assert math.isclose(vals["green_1"], 21.14, abs_tol=0.05)
    assert math.isclose(vals["green_2"], 15.86, abs_tol=0.05)
    assert math.isclose(vals["green_1"] + vals["green_2"], 37.0, abs_tol=0.05)
    assert math.isclose(vals["ped_min_green"], 11.67, abs_tol=0.05)
    assert math.isclose(vals["delay_1"], 12.97, abs_tol=0.05)
    assert math.isclose(vals["delay_2"], 16.97, abs_tol=0.05)
    assert [p["kind"] for p in out["plots"]] == ["signal_timing"]
    assert all(CITATION in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["undersaturated"] is True
    assert checks["greens_sum"] is True
    assert checks["ped_green_adequate"] is True
    # The 5 s rounding is stated, not hidden.
    assert any("next 5 s" in s["substituted"] for s in out["steps"])


def test_pedestrian_minimum_green_short_is_flagged():
    """A 30 m crossing needs 25.00 s but the North–South green is only
    21.14 s — anomaly on the pedestrian check alone."""
    out = _result({**GOLDEN, "pedestrian_crossing_distance": 30.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["ped_min_green"], 25.00, abs_tol=0.05)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ped_green_adequate"] is False
    assert checks["undersaturated"] is True


def test_oversaturated_is_refused():
    """q = 1,200 and 900 veh/h on s = 1,800: y = 0.6667 + 0.5000,
    Y = 1.1667 ≥ 1 — no Webster cycle exists; anomaly with no results,
    never a meaningless number."""
    out = _result({
        "phases": [
            {"name": "North-South", "demand_flow": 1200.0, "saturation_flow": 1800.0},
            {"name": "East-West", "demand_flow": 900.0, "saturation_flow": 1800.0},
        ],
        "lost_time_total": 8.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("oversaturated" in lim for lim in out["limitations"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["undersaturated"] is False


def test_three_phases_and_no_pedestrian():
    """Three equal phases (q = 300 on s = 1,800 each, L = 12 s):
    y = 0.1667 each, Y = 0.5000, C_o = (18 + 5)/0.5 = 46.00 s,
    C = 50 s, each green = (1/3)·38 = 12.67 s."""
    out = _result({
        "phases": [
            {"name": "A", "demand_flow": 300.0, "saturation_flow": 1800.0},
            {"name": "B", "demand_flow": 300.0, "saturation_flow": 1800.0},
            {"name": "C", "demand_flow": 300.0, "saturation_flow": 1800.0},
        ],
        "lost_time_total": 12.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Y"], 0.5000, abs_tol=0.0005)
    assert math.isclose(vals["Co"], 46.00, abs_tol=0.05)
    assert math.isclose(vals["cycle"], 50.0, abs_tol=0.05)
    assert math.isclose(vals["green_1"], 12.67, abs_tol=0.05)
    assert math.isclose(vals["green_2"], 12.67, abs_tol=0.05)
    assert math.isclose(vals["green_3"], 12.67, abs_tol=0.05)
    assert "ped_min_green" not in vals


def test_rejects_invalid_inputs():
    module = registry.get("trn.signal_timing")
    # One phase only.
    bad = module.run({"phases": [{"name": "A", "demand_flow": 300.0, "saturation_flow": 1800.0}],
                      "lost_time_total": 4.0})
    assert bad["status"] == "validation_error"
    # Demand at/above saturation on a phase.
    bad = module.run({"phases": [
        {"name": "A", "demand_flow": 1800.0, "saturation_flow": 1800.0},
        {"name": "B", "demand_flow": 300.0, "saturation_flow": 1800.0}],
        "lost_time_total": 8.0})
    assert bad["status"] == "validation_error"
    # Pedestrian phase that matches no phase.
    bad = module.run({**GOLDEN, "pedestrian_phase": "Diagonal"})
    assert bad["status"] == "validation_error"
    # Crossing distance with no pedestrian phase.
    bad = module.run({"phases": GOLDEN["phases"], "lost_time_total": 8.0,
                      "pedestrian_crossing_distance": 14.0})
    assert bad["status"] == "validation_error"


def test_worked_calculation_present_and_reproducible():
    out = _result(GOLDEN)
    assert len(out["steps"]) >= 8
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "trn.signal_timing"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert _result(GOLDEN)["results"] == out["results"]


def test_plot_cycle_timeline():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "signal_timing"
    assert plot["cycle"] == 45.0
    assert plot["optimum_cycle"] == 40.8
    assert plot["lost_time"] == 8.0
    assert [p["green"] for p in plot["phases"]] == [21.14, 15.86]
    assert [p["delay"] for p in plot["phases"]] == [12.97, 16.97]
    assert math.isclose(sum(p["green"] for p in plot["phases"]), plot["cycle"] - plot["lost_time"], abs_tol=0.01)
    assert plot["ped"] == {"phase": "North-South", "min_green": 11.67}


def test_plot_absent_when_oversaturated():
    out = _result({
        "phases": [
            {"name": "North-South", "demand_flow": 1200.0, "saturation_flow": 1800.0},
            {"name": "East-West", "demand_flow": 900.0, "saturation_flow": 1800.0},
        ],
        "lost_time_total": 8.0,
    })
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert out["plots"] == []
