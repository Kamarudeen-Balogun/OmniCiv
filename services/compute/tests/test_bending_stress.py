"""Golden tests for struct.bending_stress (flexure formula, Gere &
Goodno, *Mechanics of Materials*).

The worked section — the strength-of-materials course's hand example —
all by hand:

    I       = bd³/12 = 100 × 200³ / 12 = 66,666,666.67 mm⁴
    Z       = I/y_max = 66,666,666.67 / 100 = 666,667 mm³
    σ_max   = M/Z = 20 × 10⁶ / 666,667 = 30 MPa
    σ = My/I = 20 × 10⁶ × 100 / 66,666,666.67 = 30 MPa — agrees

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "moment_knm": 20.0,
    "width_mm": 100.0,
    "depth_mm": 200.0,
}

CITATION = "Gere & Goodno — Mechanics of Materials"


def _result(inputs, citation=CITATION):
    module = registry.get("struct.bending_stress")
    assert module is not None, "struct.bending_stress should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_section_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["I"] == 66666666.67
    assert vals["Z"] == 666667
    assert vals["sigma_max_bend"] == 30.0
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.bending_stress").output_keys
    # Every step cites Gere & Goodno — Mechanics of Materials — never a clause number.
    assert all("Gere & Goodno — Mechanics of Materials" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["two_routes_agree"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "I, Z, sigma_max, My/I check"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.bending_stress"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "66666666.67" in out["steps"][0]["substituted"]
    assert "666667" in out["steps"][1]["substituted"]
    assert "30.0" in out["steps"][2]["substituted"]
    assert "30.0" in out["steps"][3]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_deeper_section_quarters_the_stress():
    """Same moment on a 100 × 400 mm section: I = 533,333,333.33 mm⁴,
    Z = 2,666,667 mm³, σ_max = 7.5 MPa — doubling the depth quarters
    the stress, because Z grows with d²."""
    out = _result({**BASE, "depth_mm": 400.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["I"] == 533333333.33
    assert vals["Z"] == 2666667
    assert vals["sigma_max_bend"] == 7.5


def test_hogging_moment_reverses_the_sign():
    """M = −20 kN·m (hogging): the magnitude is the same 30 MPa, the
    sign follows the moment — tension now at the top fibre."""
    out = _result({**BASE, "moment_knm": -20.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["sigma_max_bend"] == -30.0
    assert vals["I"] == 66666666.67
    assert vals["Z"] == 666667


def test_half_moment_halves_the_stress():
    """M = 10 kN·m on the same section: σ_max = 15 MPa — the stress
    is linear in the moment, I and Z unchanged."""
    out = _result({**BASE, "moment_knm": 10.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["I"] == 66666666.67
    assert vals["Z"] == 666667
    assert vals["sigma_max_bend"] == 15.0


def test_rejects_invalid_inputs():
    module = registry.get("struct.bending_stress")
    assert module is not None
    # Zero moment is not a calculation.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "moment_knm": 0.0})
    # Zero width has no section.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "width_mm": 0.0})
    # Zero depth divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "depth_mm": 0.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_linear_profile():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "stress_profile"
    assert plot["distribution"] == "linear" and plot["shape"] == "rectangular"
    assert plot["b"] == 100.0 and plot["d"] == 200.0 and plot["moment"] == 20.0
    assert plot["sigma_max"] == 30.0
    prof = plot["profile"]
    assert len(prof) == 13
    # y is measured from the neutral axis, positive toward the bottom fibre
    # (tension side for a sagging moment): compression at the top face,
    # zero at the neutral axis, tension at the bottom face.
    assert prof[0] == {"y": -100.0, "sigma": -30.0}
    assert prof[6] == {"y": 0.0, "sigma": 0.0}
    assert prof[-1] == {"y": 100.0, "sigma": 30.0}
    # Linear: sigma = M*y/I at every sample.
    for pt in prof:
        assert math.isclose(pt["sigma"], 20.0e6 * pt["y"] / (100.0 * 200.0 ** 3 / 12.0), abs_tol=0.01)


def test_plot_hogging_profile_flips():
    out = _result({**BASE, "moment_knm": -20.0})
    prof = out["plots"][0]["profile"]
    assert prof[0]["sigma"] == 30.0 and prof[-1]["sigma"] == -30.0
