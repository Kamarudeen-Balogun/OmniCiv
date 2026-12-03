"""Golden tests for geotech.phase_relationships (porosity, degree of
saturation and unit weights from the phase diagram, Das, *Principles of
Geotechnical Engineering*).

The worked soil — the same soil as the soil-index-properties course's
hand example — all by hand:

    n      = 0.85 / 1.85 = 0.4595 = 45.9%
    S_r    = 0.30 × 2.70 / 0.85 = 0.9529 = 95.3%
    γ_d    = 2.70 × 9.81 / 1.85 = 14.32 kN/m³
    γ      = 14.3173 × 1.30 = 18.61 kN/m³

Against the hand example: identical numbers. One honest note on the
bulk-weight step: the hand example printed "14.32 × 1.30 = 18.61",
but 14.32 × 1.30 is 18.62 — the hand value 18.61 comes from the
unrounded dry unit weight (14.3173 × 1.30 = 18.61). The engine carries
the exact intermediate and shows it in the substituted line, so the
arithmetic reproduces by hand.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "void_ratio": 0.85,
    "water_content_pct": 30.0,
    "specific_gravity": 2.70,
    "gamma_w": 9.81,
}

CITATION = "Das — Geotechnical Engineering"


def _result(inputs, citation=CITATION):
    module = registry.get("geotech.phase_relationships")
    assert module is not None, "geotech.phase_relationships should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_soil_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["porosity"] == 45.9
    assert vals["Sr"] == 95.3
    assert vals["gamma_d"] == 14.32
    assert vals["gamma"] == 18.61
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("geotech.phase_relationships").output_keys
    # Every step cites Das — Geotechnical Engineering — never a clause number.
    assert all("Das — Geotechnical Engineering" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["saturation_below_100"] is True
    assert checks["bulk_exceeds_dry"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "porosity, saturation, dry weight, bulk weight"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "geotech.phase_relationships"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "45.9" in out["steps"][0]["substituted"]
    assert "95.3" in out["steps"][1]["substituted"]
    assert "14.32" in out["steps"][2]["substituted"]
    # The bulk step shows the exact (unrounded) dry unit weight, so the
    # arithmetic reproduces: 14.3157 × 1.30 = 18.61, not 14.32 × 1.30.
    assert "14.3173" in out["steps"][3]["substituted"]
    assert "18.61" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_dense_sand():
    """e = 0.55, w = 12%, G_s = 2.65, γ_w = 9.81: n = 35.5%, S_r = 57.8%,
    γ_d = 16.77 kN/m³, γ = 18.78 kN/m³."""
    out = _result({"void_ratio": 0.55, "water_content_pct": 12.0, "specific_gravity": 2.65, "gamma_w": 9.81})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["porosity"] == 35.5
    assert vals["Sr"] == 57.8
    assert vals["gamma_d"] == 16.77
    assert vals["gamma"] == 18.78


def test_fully_saturated():
    """e = 0.70, G_s = 2.70: full saturation needs w = e/G_s = 25.93%.
    n = 41.2%, S_r = 100.0%, γ_d = 15.58, γ = 19.62 kN/m³."""
    out = _result({"void_ratio": 0.70, "water_content_pct": 25.93, "specific_gravity": 2.70, "gamma_w": 9.81})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["porosity"] == 41.2
    assert vals["Sr"] == 100.0
    assert vals["gamma_d"] == 15.58
    assert vals["gamma"] == 19.62


def test_dry_soil():
    """w = 0%: S_r = 0 and the bulk weight equals the dry weight
    (e = 0.85, G_s = 2.70 → γ_d = γ = 14.32 kN/m³, n = 45.9%)."""
    out = _result({**BASE, "water_content_pct": 0.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["porosity"] == 45.9
    assert vals["Sr"] == 0.0
    assert vals["gamma_d"] == 14.32
    assert vals["gamma"] == 14.32


def test_oversaturated_is_an_anomaly():
    """e = 0.50, w = 30%, G_s = 2.70 → S_r = 162.0%: the voids cannot
    hold that much water, so the run is an anomaly, not a result."""
    out = _result({"void_ratio": 0.50, "water_content_pct": 30.0, "specific_gravity": 2.70, "gamma_w": 9.81})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert vals["Sr"] == 162.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["saturation_below_100"] is False
    assert any("exceeds 100%" in lim for lim in out["limitations"])


def test_defaults_are_water():
    """Omitting gamma_w uses 9.81 kN/m³ — the golden numbers come back unchanged."""
    out = _result({"void_ratio": 0.85, "water_content_pct": 30.0, "specific_gravity": 2.70})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["gamma_d"] == 14.32
    assert vals["gamma"] == 18.61


def test_rejects_invalid_inputs():
    module = registry.get("geotech.phase_relationships")
    assert module is not None
    # No voids, no porosity to report.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "void_ratio": 0.0})
    # A negative water content is impossible.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "water_content_pct": -1.0})
    # No solids, no specific gravity.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "specific_gravity": 0.0})
    # No water weight, no unit weights.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "gamma_w": 0.0})


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_is_the_three_phase_diagram():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "phase_diagram"
    # Per unit volume of solids: V_s = 1, V_w = w·G_s = 0.30·2.70 = 0.81,
    # V_v = e = 0.85, V_a = 0.85 − 0.81 = 0.04, V_t = 1.85.
    assert p["Vs"] == 1.0 and p["Vw"] == 0.81 and p["Va"] == 0.04
    assert p["Vv"] == 0.85 and p["Vt"] == 1.85
    assert p["Ms"] == 1.0 and p["Mw"] == 0.3
    assert p["n_pct"] == 45.9 and p["Sr_pct"] == 95.3
    assert p["gamma_d"] == 14.32 and p["gamma"] == 18.61
