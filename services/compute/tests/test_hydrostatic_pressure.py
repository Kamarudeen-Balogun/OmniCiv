"""Golden tests for hyd.hydrostatic_pressure (hydrostatic pressure and
the force on a vertical gate, White, *Fluid Mechanics*).

The worked gate — the same gate as the fluid-mechanics course's hand
example — all by hand:

    p (5 m)  = 1000 × 9.81 × 5 = 49,050 Pa = 49.05 kPa
    h_c      = 2 + 2/2 = 3 m;  p_c = 1000 × 9.81 × 3 = 29.43 kPa
    F        = 29.43 × 2 m² = 58.86 kN
    p_abs    = 49.05 + 101.3 = 150.35 kPa
    head     = 49,050 / (1000 × 9.81) = 5.0 m

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly, EXCEPT the hand example's absolute
pressure: it printed "49.05 + 101.3 = 150.38 kPa", but that sum is
150.35 kPa (150.38 is what the unrounded standard atmosphere 101.325 kPa
gives). The engine reports the sum of the stated inputs, 150.35 kPa,
and the lesson + quiz are corrected to match — the same honest-correction
precedent as the pavement batch's SN_req (nomograph 3.40 → equation 3.47).
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "rho": 1000.0,
    "g": 9.81,
    "depth": 5.0,
    "top_depth": 2.0,
    "gate_height": 2.0,
    "gate_width": 1.0,
    "p_atm": 101.3,
}

CITATION = "White — Fluid Mechanics"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.hydrostatic_pressure")
    assert module is not None, "hyd.hydrostatic_pressure should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_gate_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["p_gauge"] == 49.05
    assert vals["p_centroid"] == 29.43
    assert vals["F"] == 58.86
    assert vals["p_abs"] == 150.35
    assert vals["head"] == 5.0
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.hydrostatic_pressure").output_keys
    # Every step cites White — Fluid Mechanics — never a clause number.
    assert all("White — Fluid Mechanics" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["force_is_centroid_pressure_times_area"] is True
    assert checks["head_returns_the_depth"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "gauge pressure, force, absolute, head"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.hydrostatic_pressure"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "49.05" in out["steps"][0]["substituted"]
    assert "58.86" in out["steps"][1]["substituted"]
    assert "150.35" in out["steps"][2]["substituted"]
    assert "5.0" in out["steps"][3]["substituted"]
    # The force step shows the centroid arithmetic, not just the answer.
    assert "3 m" in out["steps"][1]["substituted"]
    assert "29.43" in out["steps"][1]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_deeper_gate():
    """Depth 10 m, gate top 3 m, 4 m tall × 2 m wide: p = 98.1 kPa,
    centroid at 5 m → p_c 49.05 kPa, area 8 m² → F 392.4 kN,
    p_abs 199.4 kPa, head 10.0 m."""
    out = _result({**BASE, "depth": 10.0, "top_depth": 3.0, "gate_height": 4.0, "gate_width": 2.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["p_gauge"] == 98.1
    assert vals["p_centroid"] == 49.05
    assert vals["F"] == 392.4
    assert vals["p_abs"] == 199.4
    assert vals["head"] == 10.0


def test_shallow_gate_at_the_surface():
    """Depth 2 m, gate top at the surface, 2 m tall × 0.5 m wide:
    p = 19.62 kPa, centroid at 1 m (mid-height) → p_c 9.81 kPa,
    area 1 m² → F 9.81 kN, p_abs 120.92 kPa, head 2.0 m."""
    out = _result({**BASE, "depth": 2.0, "top_depth": 0.0, "gate_height": 2.0, "gate_width": 0.5})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["p_gauge"] == 19.62
    assert vals["p_centroid"] == 9.81
    assert vals["F"] == 9.81
    assert vals["p_abs"] == 120.92
    assert vals["head"] == 2.0


def test_defaults_are_water_at_sea_level():
    """Omitting rho, g and p_atm uses water (1000 kg/m³), g = 9.81 and
    101.3 kPa — the golden numbers come back unchanged."""
    out = _result({"depth": 5.0, "top_depth": 2.0, "gate_height": 2.0, "gate_width": 1.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["p_gauge"] == 49.05
    assert vals["F"] == 58.86


def test_rejects_invalid_inputs():
    module = registry.get("hyd.hydrostatic_pressure")
    assert module is not None
    # Zero depth is no pressure to report.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "depth": 0.0})
    # No density, no pressure.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "rho": 0.0})
    # A gate with no height has no area and no force.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "gate_height": 0.0})
    # The gate cannot start above the free surface.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "top_depth": -1.0})
    # No atmosphere, no absolute pressure.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "p_atm": 0.0})


# ── Plot: pressure triangle on the vertical gate ──────────────────────────────

def test_plot_carries_pressure_triangle():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "hydrostatic_pressure"
    assert p["top_depth"] == 2.0 and p["gate_height"] == 2.0 and p["gate_width"] == 1.0
    # Gauge pressure is linear in depth: 19.62 kPa at the gate's top edge
    # (2 m), 39.24 kPa at its bottom edge (4 m), centroid 29.43 kPa at 3 m.
    assert p["p_top"] == 19.62
    assert p["p_bottom"] == 39.24
    assert p["p_centroid"] == 29.43 and p["centroid_depth"] == 3.0
    assert p["force"] == 58.86 and p["p_gauge"] == 49.05
    assert p["area"] == 2.0
