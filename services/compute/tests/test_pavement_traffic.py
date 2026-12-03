"""Golden tests for transport.pavement_traffic (AASHTO 1993 traffic method).

The worked road (AADT 5,000, 8% heavy, DD 0.5, LDF 0.8, truck factor 1.5,
3% growth, 20-year life), all by hand:

    ESAL_day = 5000 × 0.08 × 0.5 × 0.8 × 1.5 = 240 ESALs/day
    G = (1.03²⁰ − 1)/0.03 = (1.806111 − 1)/0.03 = 26.8704 → 26.87
    W18 = 240 × 365 × 26.8704 = 2,353,844.8 → 2,353,845 ESALs ≈ 2.35 × 10⁶

G = 26.87 exceeds the design life (20) — compound growth means the road
carries more than 20 years of today's traffic.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {
    "AADT": 5000.0,
    "pct_heavy": 8.0,
    "directional_distribution": 0.5,
    "lane_distribution": 0.8,
    "truck_factor": 1.5,
    "growth_rate": 3.0,
    "design_life": 20.0,
}

CITATION = "AASHTO 1993 Guide for Design of Pavement Structures"


def _result(inputs, citation=CITATION):
    module = registry.get("transport.pavement_traffic")
    assert module is not None, "transport.pavement_traffic should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_road_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["ESAL_day"], 240.0, abs_tol=0.01)
    assert math.isclose(vals["G"], 26.87, abs_tol=0.01)
    assert math.isclose(vals["W18"], 2353845.0, abs_tol=1.0)
    assert math.isclose(vals["W18_millions"], 2.35, abs_tol=0.01)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("transport.pavement_traffic").output_keys
    # Every step cites AASHTO 1993 — never DMRB or a Eurocode.
    assert all("AASHTO 1993" in s["citation"] for s in out["steps"])
    assert all("DMRB" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["growth_exceeds_life"] is True
    assert checks["design_traffic_positive"] is True


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "daily ESALs, growth factor, design ESALs, millions"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "transport.pavement_traffic"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The growth step shows the compounding, not a bare multiplication.
    growth_step = out["steps"][1]
    assert math.isclose(growth_step["value"], 26.87, abs_tol=0.01)
    assert "1.8061" in growth_step["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_zero_growth_factor_equals_design_life():
    """r = 0: G = n exactly, W18 = 240 × 365 × 20 = 1,752,000 ESALs."""
    out = _result({**BASE, "growth_rate": 0.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["G"], 20.0, abs_tol=0.01)
    assert math.isclose(vals["W18"], 1752000.0, abs_tol=1.0)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["growth_exceeds_life"] is True  # G == n passes (>=)


def test_heavier_traffic_scales_linearly():
    """Doubling the AADT doubles the daily ESALs and the design ESALs;
    the growth factor does not move (it depends only on r and n)."""
    out = _result({**BASE, "AADT": 10000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["ESAL_day"], 480.0, abs_tol=0.01)
    assert math.isclose(vals["G"], 26.87, abs_tol=0.01)
    assert math.isclose(vals["W18"], 4707690.0, abs_tol=1.0)


def test_no_heavy_vehicles_is_flagged():
    """A road with no heavy vehicles has no design traffic — anomaly with
    results, so the engineer can see the zero and why it is there."""
    out = _result({**BASE, "pct_heavy": 0.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["ESAL_day"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["W18"], 0.0, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["design_traffic_positive"] is False


def test_rejects_invalid_inputs():
    module = registry.get("transport.pavement_traffic")
    # Negative AADT.
    bad = module.run({**BASE, "AADT": -5000.0})
    assert bad["status"] == "validation_error"
    # Heavy-vehicle share above 100%.
    bad = module.run({**BASE, "pct_heavy": 120.0})
    assert bad["status"] == "validation_error"
    # Directional distribution above 1.
    bad = module.run({**BASE, "directional_distribution": 1.2})
    assert bad["status"] == "validation_error"
    # A DMRB code is not implemented — the schema refuses it.
    bad = module.run({**BASE, "code": "DMRB"})
    assert bad["status"] == "validation_error"


def test_plot_waterfall_and_growth():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "traffic_waterfall"
    assert [f["value"] for f in plot["funnel"]] == [5000.0, 400.0, 200.0, 160.0, 240.0]
    assert plot["funnel"][-1]["value"] == plot["esal_day"]
    assert len(plot["growth_curve"]) == 21
    assert plot["growth_curve"][0] == {"year": 0, "cum_millions": 0.0}
    assert math.isclose(plot["growth_curve"][20]["cum_millions"], 2.3538, abs_tol=0.001)
    assert math.isclose(plot["growth_curve"][20]["cum_millions"], plot["w18_millions"], abs_tol=0.01)
    assert plot["w18"] == 2353845.0
