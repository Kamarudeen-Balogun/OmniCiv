"""Golden tests for hyd.rational_runoff (rational method + Kirpich Tc,
Chow, Maidment & Mays, *Applied Hydrology*).

The worked catchment — the same 2.5 km² catchment as the hydrology
course's hand example — all by hand:

    Tc = 0.01947 · 800^0.77 · 0.02^−0.385 = 15.1 min
    i  = 80 mm/hr (GIVEN — read from the local IDF curves at duration Tc)
    Qp = 0.45 · 80 · 2.5 / 3.6 = 25.0 m³/s
    q  = 25.0 / 2.5 = 10.0 m³/s/km²

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "area_km2": 2.5,
    "runoff_coefficient": 0.45,
    "flow_path_m": 800.0,
    "slope": 0.02,
    "intensity_mm_hr": 80.0,
}

CITATION = "Chow — Applied Hydrology"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.rational_runoff")
    assert module is not None, "hyd.rational_runoff should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_catchment_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["Tc"] == 15.1
    assert vals["Qp"] == 25.0
    assert vals["q"] == 10.0
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.rational_runoff").output_keys
    # Every step cites Chow — Applied Hydrology — never a clause number.
    assert all("Chow — Applied Hydrology" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["duration_equals_tc"] is True
    assert checks["tc_positive"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "Tc, intensity, Qp, specific discharge"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.rational_runoff"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "15.1" in out["steps"][0]["substituted"]
    assert "80" in out["steps"][1]["substituted"]
    assert "25.0" in out["steps"][2]["substituted"]
    assert "10.0" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_large_catchment_is_a_limitation_not_a_failure():
    """A 10 km² catchment: the arithmetic still runs (Tc 15.1 min is
    unchanged — same path and slope; Qp scales with area to 100 m³/s),
    but the result carries the small-catchment limitation."""
    out = _result({**BASE, "area_km2": 10.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["Qp"] == 100.0
    assert vals["q"] == 10.0
    assert any("under ~5 km²" in lim for lim in out["limitations"])


def test_steep_short_catchment():
    """L = 200 m at 10% slope under 120 mm/hr with C = 0.9: Tc =
    0.01947 · 200^0.77 · 0.1^−0.385 ≈ 2.8 min, Qp = 0.9 · 120 · 0.5 /
    3.6 = 15.0 m³/s on 0.5 km²."""
    out = _result({
        "area_km2": 0.5,
        "runoff_coefficient": 0.9,
        "flow_path_m": 200.0,
        "slope": 0.1,
        "intensity_mm_hr": 120.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["Tc"], 2.8, abs_tol=0.05)
    assert vals["Qp"] == 15.0
    assert vals["q"] == 30.0


def test_rejects_invalid_inputs():
    module = registry.get("hyd.rational_runoff")
    assert module is not None
    # Runoff coefficient above 1 is not a fraction.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "runoff_coefficient": 1.2})
    # Zero slope makes Kirpich divide by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "slope": 0.0})
    # Zero intensity is not a design storm.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "intensity_mm_hr": 0.0})
    # Zero area has no runoff.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "area_km2": 0.0})


def test_intensity_is_given_not_computed():
    """The intensity step restates the given IDF input — its value is the
    input itself, and the module carries no IDF equation."""
    out = _result({**BASE, "intensity_mm_hr": 95.0})
    assert out["steps"][1]["value"] == 95.0
    assert out["steps"][1]["formula_id"] == "idf-intensity"
    assert _vals(out)["Qp"] == 29.69  # 0.45 · 95 · 2.5 / 3.6


# ── Plot: catchment flow-path profile ─────────────────────────────────────────

def test_plot_carries_flow_path_profile():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "rational_profile"
    assert p["flow_path_m"] == 800.0 and p["slope"] == 0.02
    # Uniform slope, so the profile falls L·S = 16 m from the farthest
    # point to the outlet.
    assert p["drop_m"] == 16.0
    assert p["Tc_min"] == 15.1 and p["Qp"] == 25.0 and p["q"] == 10.0
