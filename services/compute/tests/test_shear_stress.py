"""Golden tests for struct.shear_stress (shear stress in a rectangular
beam, Gere & Goodno, *Mechanics of Materials*).

The worked beam — the strength-of-materials course's hand example —
all by hand:

    τ_avg = V/A = 30,000 N / (100 × 200 mm²) = 1.5 MPa
    τ_max = 1.5 × τ_avg = 2.25 MPa at the neutral axis
    τ     = 0 MPa at the top and bottom faces
    check: Q = b·d²/8 = 500,000 mm³, I = b·d³/12 = 66,666,666.67 mm⁴,
           τ = VQ/Ib = 30,000 × 500,000 / (66,666,666.67 × 100) = 2.25 MPa

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly. The one addition is the VQ/Ib check
step, which the hand example did not carry: it shows where the 1.5
factor comes from.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "shear_kn": 30.0,
    "width_mm": 100.0,
    "depth_mm": 200.0,
}

CITATION = "Gere & Goodno — Mechanics of Materials"


def _result(inputs, citation=CITATION):
    module = registry.get("struct.shear_stress")
    assert module is not None, "struct.shear_stress should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_beam_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["tau_avg"] == 1.5
    assert vals["tau_max"] == 2.25
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.shear_stress").output_keys
    # Every step cites Gere & Goodno — Mechanics of Materials — never a clause number.
    assert all("Gere & Goodno — Mechanics of Materials" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["max_exceeds_average"] is True
    assert checks["vqib_agrees"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "average, maximum, outer fibres, VQ/Ib check"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.shear_stress"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "1.5" in out["steps"][0]["substituted"]
    assert "2.25" in out["steps"][1]["substituted"]
    assert out["steps"][2]["value"] == 0
    assert "2.25" in out["steps"][3]["substituted"]
    assert "500000" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_double_shear_doubles_the_stress():
    """V = 60 kN on the same section: τ_avg = 3.0 MPa, τ_max = 4.5 MPa —
    the stress is linear in the shear force."""
    out = _result({**BASE, "shear_kn": 60.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["tau_avg"] == 3.0
    assert vals["tau_max"] == 4.5


def test_thin_section():
    """V = 30 kN on a 50 × 100 mm section: A = 5,000 mm², τ_avg = 6.0 MPa,
    τ_max = 9.0 MPa — and the VQ/Ib check still closes (Q = 62,500 mm³,
    I = 4,166,666.67 mm⁴)."""
    out = _result({"shear_kn": 30.0, "width_mm": 50.0, "depth_mm": 100.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["tau_avg"] == 6.0
    assert vals["tau_max"] == 9.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["vqib_agrees"] is True


def test_negative_shear_keeps_magnitudes():
    """V = −30 kN: the stresses carry the sign (τ_max = −2.25 MPa) and
    the magnitude checks still pass — the peak still exceeds the
    average in magnitude."""
    out = _result({**BASE, "shear_kn": -30.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["tau_avg"] == -1.5
    assert vals["tau_max"] == -2.25
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["max_exceeds_average"] is True
    assert checks["vqib_agrees"] is True


def test_rejects_invalid_inputs():
    module = registry.get("struct.shear_stress")
    assert module is not None
    # Zero shear is not a calculation.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "shear_kn": 0.0})
    # Zero width has no section.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "width_mm": 0.0})
    # Zero depth divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "depth_mm": 0.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_parabolic_profile():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "stress_profile"
    assert plot["distribution"] == "parabolic" and plot["shape"] == "rectangular"
    assert plot["b"] == 100.0 and plot["d"] == 200.0 and plot["V"] == 30.0
    assert plot["tau_avg"] == 1.5 and plot["tau_max"] == 2.25
    prof = plot["profile"]
    assert len(prof) == 13
    # Zero at both faces, maximum at the neutral axis.
    assert prof[0]["tau"] == 0.0 and prof[-1]["tau"] == 0.0
    assert prof[6] == {"y": 0.0, "tau": 2.25}
    # Parabola: tau(y) = V*((d/2)^2 - y^2)/(2I) at every sample.
    for pt in prof:
        assert math.isclose(
            pt["tau"],
            30.0e3 * (100.0 ** 2 - pt["y"] ** 2) / (2.0 * 100.0 * 200.0 ** 3 / 12.0),
            abs_tol=0.01,
        )
