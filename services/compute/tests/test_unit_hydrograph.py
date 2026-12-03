"""Golden tests for hyd.unit_hydrograph (triangular hydrograph from
rainfall excess, Chow, Maidment & Mays, *Applied Hydrology*).

The worked storm — the same 2.5 km² catchment as the hydrology course's
hand example — all by hand:

    Pe   = 80 − 30 = 50 mm
    V    = 0.05 m × 2.5 × 10⁶ m² = 125,000 m³
    Qp   = 2 × 125,000 / (6 × 3,600) = 11.57 m³/s
    Qavg = 125,000 / 21,600 = 5.79 m³/s (exactly half the peak)

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "rainfall_mm": 80.0,
    "losses_mm": 30.0,
    "area_km2": 2.5,
    "base_time_hr": 6.0,
}

CITATION = "Chow — Applied Hydrology"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.unit_hydrograph")
    assert module is not None, "hyd.unit_hydrograph should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_storm_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["Pe"] == 50
    assert vals["runoff_volume"] == 125000
    assert vals["Qp"] == 11.57
    assert vals["Qavg"] == 5.79
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.unit_hydrograph").output_keys
    # Every step cites Chow — Applied Hydrology — never a clause number.
    assert all("Chow — Applied Hydrology" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["volume_conserved"] is True
    assert checks["excess_positive"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "excess, volume, peak, average"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.unit_hydrograph"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "50" in out["steps"][0]["substituted"]
    assert "125,000" in out["steps"][1]["substituted"]
    assert "11.57" in out["steps"][2]["substituted"]
    assert "5.79" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_average_is_half_the_peak():
    """A triangle checks itself: Qavg is exactly half of Qp, whatever
    the storm — here a 40 mm storm with 10 mm of losses over 1 km² on a
    4-hour base: Pe 30 mm, V 30,000 m³, Qp 4.17, Qavg 2.08 m³/s."""
    out = _result({
        "rainfall_mm": 40.0,
        "losses_mm": 10.0,
        "area_km2": 1.0,
        "base_time_hr": 4.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["Pe"] == 30
    assert vals["runoff_volume"] == 30000
    assert vals["Qp"] == 4.17
    assert vals["Qavg"] == 2.08
    assert math.isclose(vals["Qavg"], vals["Qp"] / 2, abs_tol=0.01)


def test_short_sharp_storm_peaks_higher():
    """Same 125,000 m³ on a 3-hour base instead of 6: the peak doubles
    to 23.15 m³/s — peak is not volume."""
    out = _result({**BASE, "base_time_hr": 3.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["runoff_volume"] == 125000
    assert vals["Qp"] == 23.15
    assert vals["Qavg"] == 11.57


def test_rejects_invalid_inputs():
    module = registry.get("hyd.unit_hydrograph")
    assert module is not None
    # Losses equal to the rainfall leave no excess.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "losses_mm": 80.0})
    # Losses above the rainfall are a negative excess.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "losses_mm": 90.0})
    # Zero base time is a divide by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "base_time_hr": 0.0})
    # Zero area has no volume.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "area_km2": 0.0})


# ── Plot: triangular hydrograph ───────────────────────────────────────────────

def test_plot_carries_triangular_hydrograph():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "unit_hydrograph"
    assert p["base_time_hr"] == 6.0 and p["peak_time_hr"] == 3.0
    assert p["runoff_volume_m3"] == 125000.0
    assert p["Qp"] == 11.57 and p["Qavg"] == 5.79
