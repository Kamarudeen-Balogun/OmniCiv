"""Golden tests for hyd.water_demand (average/peak demand + storage).

Verifies the module: (a) is registered, (b) reproduces hand-calculated
average, peak-day, peak-hour demands and service storage, (c) converts
m³/day to L/s correctly, (d) grosses the demand up for losses, (e) states
the per-capita figure as an assumption rather than a constant, and (f)
rejects ill-posed inputs and returns a worked trace and reproducible
results.

Hand calculations
-----------------
GOLDEN  population 10,000, per-capita 150 L/person/day,
    peak-day factor 1.5, peak-hour factor 2.5, losses 0%,
    storage 0.5 days of peak-day demand, fire reserve 100 m³
    ADD = 10,000 × 150 = 1,500,000 L/day = 1500.0 m³/day
    ADD in L/s = 1500 × 1000/86400 = 17.361 L/s
    peak-day = 1500 × 1.5 = 2250.0 m³/day = 26.042 L/s
    peak-hour = 1500 × 2.5 = 3750.0 m³/day = 43.403 L/s
    storage = 2250 × 0.5 + 100 = 1125 + 100 = 1225.0 m³

LOSSES  same town with 20% losses: ADD_gross = 1500 × 1.20 = 1800.0 m³/day;
    peak-day = 2700.0, peak-hour = 4500.0, storage = 2700 × 0.5 + 100 = 1450.0 m³

SMALL SCHEME  population 500, per-capita 50 L/person/day (WHO intermediate
    access), factors 1.5 / 2.5, storage 1.0 day, no fire reserve
    ADD = 500 × 50 = 25,000 L/day = 25.0 m³/day
    peak-hour = 25 × 2.5 = 62.5 m³/day = 0.723 L/s
    storage = 37.5 × 1.0 = 37.5 m³
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.hydraulics import water_demand  # noqa: F401  self-registers hyd.water_demand

CITE = "WHO domestic water quantity guidance (per-capita ranges); design peak factors as stated assumptions"

GOLDEN = {"population": 10000, "per_capita": 150.0, "peak_day_factor": 1.5,
          "peak_hour_factor": 2.5, "losses_pct": 0.0, "storage_days": 0.5,
          "fire_storage": 100.0}
LOSSES = dict(GOLDEN, losses_pct=20.0)
SMALL = {"population": 500, "per_capita": 50.0, "peak_day_factor": 1.5,
         "peak_hour_factor": 2.5, "storage_days": 1.0}


def _run(inputs):
    module = registry.get("hyd.water_demand")
    assert module is not None, "hyd.water_demand should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & golden ─────────────────────────────────────────────────────

def test_registered_and_ok():
    assert _run(GOLDEN)["status"] == "ok"


def test_golden_average_demand_matches_hand_calc():
    v = _vals(_run(GOLDEN))
    assert math.isclose(v["ADD_m3d"], 1500.0, abs_tol=0.01)
    assert math.isclose(v["ADD_Ls"], 17.361, abs_tol=0.001)
    assert math.isclose(v["ADD_gross_m3d"], 1500.0, abs_tol=0.01)


def test_golden_peak_demands_match_hand_calc():
    v = _vals(_run(GOLDEN))
    assert math.isclose(v["peak_day_m3d"], 2250.0, abs_tol=0.01)
    assert math.isclose(v["peak_day_Ls"], 26.042, abs_tol=0.001)
    assert math.isclose(v["peak_hour_m3d"], 3750.0, abs_tol=0.01)
    assert math.isclose(v["peak_hour_Ls"], 43.403, abs_tol=0.001)


def test_golden_storage_matches_hand_calc():
    v = _vals(_run(GOLDEN))
    assert math.isclose(v["storage_m3"], 1225.0, abs_tol=0.01)


# ── Losses gross-up & small scheme ────────────────────────────────────────────

def test_losses_gross_up_peak_and_storage():
    v = _vals(_run(LOSSES))
    assert math.isclose(v["ADD_gross_m3d"], 1800.0, abs_tol=0.01)
    assert math.isclose(v["peak_day_m3d"], 2700.0, abs_tol=0.01)
    assert math.isclose(v["peak_hour_m3d"], 4500.0, abs_tol=0.01)
    assert math.isclose(v["storage_m3"], 1450.0, abs_tol=0.01)


def test_small_scheme_who_intermediate_figure():
    v = _vals(_run(SMALL))
    assert math.isclose(v["ADD_m3d"], 25.0, abs_tol=0.01)
    assert math.isclose(v["peak_hour_m3d"], 62.5, abs_tol=0.01)
    assert math.isclose(v["peak_hour_Ls"], 0.723, abs_tol=0.001)
    assert math.isclose(v["storage_m3"], 37.5, abs_tol=0.01)


# ── Assumptions are stated, not hidden ────────────────────────────────────────

def test_per_capita_is_stated_as_assumption():
    out = _run(GOLDEN)
    assert any("DESIGN ASSUMPTION" in a for a in out["assumptions"])
    assert any("WHO" in a for a in out["assumptions"])
    assert any("peak-day factor" in a for a in out["assumptions"])


def test_out_of_range_per_capita_is_flagged_not_hidden():
    out = _run(dict(GOLDEN, per_capita=800.0))
    assert out["status"] == "ok"
    assert any("outside the usual design range" in lim for lim in out["limitations"])


# ── Trace, reproducibility, validation ────────────────────────────────────────

def test_worked_trace_covers_demand_and_storage():
    out = _run(GOLDEN)
    labels = [s["label"] for s in out["steps"]]
    assert "Average daily demand" in labels
    assert "Peak-day demand" in labels
    assert "Peak-hour demand" in labels
    assert "Service-reservoir storage" in labels
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "water_demand"
    assert out["provenance"]["module_key"] == "hyd.water_demand"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _run(GOLDEN) == _run(GOLDEN)


def test_rejects_ill_posed_inputs():
    module = registry.get("hyd.water_demand")
    assert module.run({"population": 0, "per_capita": 150.0})["status"] == "validation_error"
    assert module.run({"population": 10000, "per_capita": -5.0})["status"] == "validation_error"
    assert module.run(dict(GOLDEN, peak_day_factor=0.8))["status"] == "validation_error"
    assert module.run(dict(GOLDEN, peak_hour_factor=0.9))["status"] == "validation_error"
    assert module.run(dict(GOLDEN, losses_pct=150.0))["status"] == "validation_error"


# ── Plot: demand ladder + storage stack ──────────────────────────────────────

def test_plot_carries_demand_ladder_and_storage():
    out = _run(GOLDEN)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "water_demand"
    assert p["ADD_m3d"] == 1500.0 and p["ADD_gross_m3d"] == 1500.0
    assert p["peak_day_m3d"] == 2250.0 and p["peak_hour_m3d"] == 3750.0
    assert p["storage_balance_m3"] == 1125.0 and p["fire_m3"] == 100.0
    assert p["storage_m3"] == 1225.0 and p["storage_days"] == 0.5


def test_plot_with_losses_grosses_up():
    p = _run(LOSSES)["plots"][0]
    assert p["ADD_gross_m3d"] == 1800.0 and p["peak_day_m3d"] == 2700.0
    assert p["storage_m3"] == 1450.0
