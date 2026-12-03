"""Golden tests for struct.torsion (torsion of a solid circular shaft,
Gere & Goodno, *Mechanics of Materials*).

The worked shaft — the strength-of-materials course's hand example —
all by hand:

    J       = πd⁴/32 = π × 50⁴ / 32 = 613,592 mm⁴
    τ_max   = Tr/J = 1 × 10⁶ × 25 / 613,592 = 40.7 MPa
    τ_mid   = Tr/J = 1 × 10⁶ × 12.5 / 613,592 = 20.4 MPa (half the radius)
    φ       = TL/GJ = 1 × 10⁶ × 1,500 / (79,000 × 613,592)
            = 0.0309 rad = 1.77°

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "torque_knm": 1.0,
    "diameter_mm": 50.0,
    "shear_modulus_gpa": 79.0,
    "length_m": 1.5,
}

CITATION = "Gere & Goodno — Mechanics of Materials"


def _result(inputs, citation=CITATION):
    module = registry.get("struct.torsion")
    assert module is not None, "struct.torsion should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_shaft_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["J"] == 613592
    assert vals["tau_max"] == 40.7
    assert vals["twist_angle"] == 1.77
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.torsion").output_keys
    # Every step cites Gere & Goodno — Mechanics of Materials — never a clause number.
    assert all("Gere & Goodno — Mechanics of Materials" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["elastic_range"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 4, "J, tau_max, tau_mid, angle of twist"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.torsion"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "613592" in out["steps"][0]["substituted"]
    assert "40.7" in out["steps"][1]["substituted"]
    assert "20.4" in out["steps"][2]["substituted"]
    assert "1.77" in out["steps"][3]["substituted"]
    # The mid-radius step carries its own formula_id and latex, so the
    # angle-of-twist pick-formula checkpoint has three distinct distractors.
    assert out["steps"][2]["formula_id"] == "torsion-stress-mid"
    assert out["steps"][1]["expression"] != out["steps"][2]["expression"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_double_torque_doubles_stress_and_twist():
    """T = 2 kN·m on the same shaft: τ_max = 81.5 MPa, φ = 3.55° —
    stress and twist are both linear in the torque."""
    out = _result({**BASE, "torque_knm": 2.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["J"] == 613592
    assert vals["tau_max"] == 81.5
    assert vals["twist_angle"] == 3.55


def test_fatter_shaft():
    """T = 1 kN·m on a 100 mm shaft: J = 9,817,477 mm⁴ (sixteen times
    the 50 mm shaft's), τ_max = 5.1 MPa, φ = 0.11° — diameter is the
    cheapest way to beat torsion."""
    out = _result({**BASE, "diameter_mm": 100.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["J"] == 9817477
    assert vals["tau_max"] == 5.1
    assert vals["twist_angle"] == 0.11


def test_longer_shaft_twists_more():
    """L = 3 m on the same shaft: τ_max is unchanged at 40.7 MPa, but
    φ doubles to 3.55° — twist grows with length, stress does not."""
    out = _result({**BASE, "length_m": 3.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["tau_max"] == 40.7
    assert vals["twist_angle"] == 3.55


def test_rejects_invalid_inputs():
    module = registry.get("struct.torsion")
    assert module is not None
    # Zero torque is not a calculation.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "torque_knm": 0.0})
    # Zero diameter divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "diameter_mm": 0.0})
    # Zero shear modulus divides by zero.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "shear_modulus_gpa": 0.0})
    # Zero length has no twist.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "length_m": 0.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_radial_profile():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "stress_profile"
    assert plot["distribution"] == "radial" and plot["shape"] == "circular"
    assert plot["d"] == 50.0 and plot["L"] == 1.5 and plot["T"] == 1.0
    assert plot["tau_max"] == 40.7
    prof = plot["profile"]
    assert len(prof) == 7
    # Zero at the centre, maximum at the outer surface.
    assert prof[0] == {"r": 0.0, "tau": 0.0}
    assert prof[-1]["r"] == 25.0
    assert math.isclose(prof[-1]["tau"], plot["tau_max"], abs_tol=0.05)
    # Linear in r: tau(r) = T*r/J at every sample.
    J = math.pi * 50.0 ** 4 / 32.0
    for pt in prof:
        assert math.isclose(pt["tau"], 1.0e6 * pt["r"] / J, abs_tol=0.01)
