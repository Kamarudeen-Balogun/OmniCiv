"""Golden tests for struct.axial_stress (axial stress, strain and
extension, Gere & Goodno, *Mechanics of Materials*).

The worked bar — the strength-of-materials course's hand example — all
by hand:

    σ = P/A = 120,000 N / 600 mm² = 200 MPa
    ε = σ/E = 200 / 200,000 = 0.001
    δ = εL = 0.001 × 2,000 mm = 2.0 mm
    δ = PL/AE = 120,000 × 2,000 / (600 × 200,000) = 2.0 mm — agrees
    σ = 200 MPa < f_y = 275 MPa (S275) — Hooke's law applies

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly. The one difference is the yield
strength: the hand example stated "below yield" with no number to check
against, so the engine example takes f_y = 275 MPa (S275 structural
steel) as a given input and the check is real.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "load_kn": 120.0,
    "area_mm2": 600.0,
    "modulus_gpa": 200.0,
    "length_m": 2.0,
    "yield_mpa": 275.0,
}

CITATION = "Gere & Goodno — Mechanics of Materials"


def _result(inputs, citation=CITATION):
    module = registry.get("struct.axial_stress")
    assert module is not None, "struct.axial_stress should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_bar_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["sigma"] == 200
    assert vals["epsilon"] == 0.001
    assert vals["extension"] == 2.0
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.axial_stress").output_keys
    # Every step cites Gere & Goodno — Mechanics of Materials — never a clause number.
    assert all("Gere & Goodno — Mechanics of Materials" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["two_routes_agree"] is True
    assert checks["below_yield"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "stress, strain, extension, PL/AE check"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.axial_stress"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "200" in out["steps"][0]["substituted"]
    assert "0.001" in out["steps"][1]["substituted"]
    assert "2.0" in out["steps"][2]["substituted"]
    assert "2.0" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_compression_shortens_and_flags_buckling():
    """P = −60 kN on the same bar: σ = −100 MPa, ε = −0.0005,
    δ = −1.0 mm (a shortening) — the same formulas, and the result
    carries the buckling limitation."""
    out = _result({**BASE, "load_kn": -60.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["sigma"] == -100
    assert vals["epsilon"] == -0.0005
    assert vals["extension"] == -1.0
    assert any("buckling" in lim for lim in out["limitations"])


def test_overload_fails_the_yield_check():
    """P = 200 kN: σ = 333.33 MPa passes f_y = 275 MPa, so the
    below-yield check fails honestly and the status is an anomaly —
    Hooke's law no longer applies, even though the arithmetic ran."""
    out = _result({**BASE, "load_kn": 200.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert vals["sigma"] == 333.33
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["below_yield"] is False
    assert checks["two_routes_agree"] is True


def test_aluminium_bar():
    """P = 50 kN, A = 250 mm², E = 70 GPa (aluminium), L = 1 m,
    f_y = 240 MPa: σ = 200 MPa, ε = 200/70,000 = 0.002857,
    δ = 2.86 mm."""
    out = _result({
        "load_kn": 50.0,
        "area_mm2": 250.0,
        "modulus_gpa": 70.0,
        "length_m": 1.0,
        "yield_mpa": 240.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["sigma"] == 200
    assert vals["epsilon"] == 0.002857
    assert vals["extension"] == 2.86


def test_rejects_invalid_inputs():
    module = registry.get("struct.axial_stress")
    assert module is not None
    # Zero load is not a calculation.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "load_kn": 0.0})
    # Zero area divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "area_mm2": 0.0})
    # Zero stiffness divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "modulus_gpa": 0.0})
    # Zero length has no extension.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "length_m": 0.0})
    # Zero yield makes the elastic check meaningless.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "yield_mpa": 0.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_bar_carries_engine_values():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "axial_bar"
    assert plot["P"] == 120.0 and plot["A"] == 600.0 and plot["L"] == 2.0
    assert plot["sigma"] == 200.0 and plot["epsilon"] == 0.001 and plot["delta"] == 2.0
    assert plot["tension"] is True
    # The 3D square side is sqrt(A) — the section shape is not an input.
    assert math.isclose(plot["side_mm"], math.sqrt(600.0), abs_tol=0.01)


def test_plot_compression_bar():
    out = _result({**BASE, "load_kn": -120.0})
    plot = out["plots"][0]
    assert plot["tension"] is False
    assert plot["P"] == -120.0 and plot["sigma"] == -200.0 and plot["delta"] == -2.0
