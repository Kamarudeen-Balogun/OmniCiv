"""Golden tests for hyd.infiltration (Φ-index of a storm, Chow, Maidment
& Mays, *Applied Hydrology*).

The worked storm — the same storm as the hydrology course's hand
example — all by hand:

    L  = 60 − 24 = 36 mm
    Φ  = 36 / 3 = 12.0 mm/hr

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "rainfall_mm": 60.0,
    "runoff_mm": 24.0,
    "duration_hr": 3.0,
}

CITATION = "Chow — Applied Hydrology"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.infiltration")
    assert module is not None, "hyd.infiltration should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_storm_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["losses"] == 36
    assert vals["phi_index"] == 12.0
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.infiltration").output_keys
    # Every step cites Chow — Applied Hydrology — never a clause number.
    assert all("Chow — Applied Hydrology" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["water_balance_closes"] is True
    assert checks["losses_non_negative"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "storm total, runoff depth, losses, phi-index"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.infiltration"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "60" in out["steps"][0]["substituted"]
    assert "24" in out["steps"][1]["substituted"]
    assert "36" in out["steps"][2]["substituted"]
    assert "12.0" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_wetter_storm_loses_more():
    """P = 100 mm, R = 40 mm over 5 hr: L = 60 mm, Φ = 12.0 mm/hr —
    the same index as the worked storm, from a bigger storm."""
    out = _result({"rainfall_mm": 100.0, "runoff_mm": 40.0, "duration_hr": 5.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["losses"] == 60
    assert vals["phi_index"] == 12.0


def test_heavy_losses_high_index():
    """P = 50 mm, R = 5 mm over 2 hr: L = 45 mm, Φ = 22.5 mm/hr — a
    dry catchment keeping most of the storm."""
    out = _result({"rainfall_mm": 50.0, "runoff_mm": 5.0, "duration_hr": 2.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["losses"] == 45
    assert vals["phi_index"] == 22.5


def test_no_runoff_at_all():
    """P = 30 mm, R = 0 over 3 hr: the catchment keeps the whole storm,
    L = 30 mm, Φ = 10.0 mm/hr — the mean intensity itself. No hour
    raining at or below Φ contributes runoff, and here no hour did."""
    out = _result({"rainfall_mm": 30.0, "runoff_mm": 0.0, "duration_hr": 3.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["losses"] == 30
    assert vals["phi_index"] == 10.0


def test_rejects_invalid_inputs():
    module = registry.get("hyd.infiltration")
    assert module is not None
    # Runoff above the rainfall breaks the water balance.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "runoff_mm": 61.0})
    # Zero duration is a divide by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "duration_hr": 0.0})
    # Zero rainfall is not a storm.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "rainfall_mm": 0.0})


# ── Plot: water-balance bar ───────────────────────────────────────────────────

def test_plot_carries_water_balance():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "infiltration_balance"
    assert p["rainfall_mm"] == 60.0
    assert p["runoff_mm"] == 24.0 and p["losses_mm"] == 36.0
    assert p["phi_mm_hr"] == 12.0 and p["duration_hr"] == 3.0
