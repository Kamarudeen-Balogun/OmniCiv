"""Golden tests for math.beam_ode (the beam equation — integrating to the
deflection, Kreyszig, *Advanced Engineering Mathematics*, Part A).

The worked beam — the engineering-mathematics course's hand example —
all by hand:

    L = 6 m, w = 10 kN/m, EI = 20,000 kN·m² (assumed)
    M(x) = 30x − 5x²
    EI·y′ = 15x² − (5/3)x³ + C₁
    EI·y = 5x³ − (5/12)x⁴ + C₁x + C₂
    y(0) = 0 → C₂ = 0; y(6) = 0 → 1080 − 540 + 6C₁ = 0 → C₁ = −90 kN·m²
    EI·y(3) = 135 − 33.75 − 270 = −168.75 → δ_mid = 8.44 mm downward
    slope at A: y′(0) = C₁/EI = −0.0045 rad
    check: 5wL⁴/384EI = 5 × 10 × 6⁴ ÷ (384 × 20,000) = 0.00844 m — agrees.

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly.
"""
from __future__ import annotations

import math

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "span_m": 6.0,
    "udl_kn_m": 10.0,
    "ei_knm2": 20000.0,
}

CITATION = "Kreyszig — Advanced Engineering Mathematics"


def _result(inputs, citation=CITATION):
    module = registry.get("math.beam_ode")
    assert module is not None, "math.beam_ode should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_beam_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["C1"] == -90
    assert vals["delta_mid"] == 8.44
    assert vals["slope_A"] == -0.0045
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("math.beam_ode").output_keys
    # Every step cites Kreyszig — Advanced Engineering Mathematics — never a clause number.
    assert all("Kreyszig — Advanced Engineering Mathematics" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["matches_standard_formula"] is True
    assert checks["deflection_zero_at_supports"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "equation, slope, deflection, constants, value"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "math.beam_ode"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The first three steps are equations, not numbers — no value, like the
    # hand example. The constants and the deflection carry the numbers.
    assert "value" not in out["steps"][0]
    assert "value" not in out["steps"][1]
    assert "value" not in out["steps"][2]
    assert out["steps"][3]["value"] == -90
    assert out["steps"][4]["value"] == 8.44
    assert "−90" in out["steps"][3]["substituted"]
    assert "8.44" in out["steps"][4]["substituted"]
    # Every pick-formula checkpoint in the course has three distinct
    # distractors: all five step expressions differ.
    exprs = [s["expression"] for s in out["steps"]]
    assert len(set(exprs)) == 5


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_second_beam():
    """L = 8 m, w = 5 kN/m, EI = 10,000 kN·m²: R_A = 20 kN,
    C₁ = 5·512/24 − 20·64/6 = −106.667 kN·m², δ_mid = 5·5·8⁴/(384·10,000)
    = 26.67 mm, slope_A = −0.010667 rad."""
    out = _result({"span_m": 8.0, "udl_kn_m": 5.0, "ei_knm2": 10000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["C1"] == -106.667
    assert vals["delta_mid"] == 26.67
    assert vals["slope_A"] == -0.010667


def test_stiffer_beam_deflects_less():
    """Same beam, EI doubled to 40,000: the deflection halves to 4.22 mm
    and the slope halves to −0.00225 rad; C₁ is EI-independent at −90."""
    out = _result({**BASE, "ei_knm2": 40000.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["C1"] == -90
    assert vals["delta_mid"] == 4.22
    assert vals["slope_A"] == -0.00225


def test_agrees_with_general_beam_module():
    """The general beam module double-integrates M/EI numerically and
    returns δ_max = 8.437 mm for these inputs; the analytic integration
    here gives 8.44 mm — the same deflection to rounding."""
    beam = registry.get("struct.beam_simply_supported")
    assert beam is not None
    beam_out = beam.run(
        {
            "span": {"value": 6, "unit": "m"},
            "udl": {"value": 10, "unit": "kN/m"},
            "ei": {"value": 20000, "unit": "kN*m^2"},
        },
        standard_citation="Gere & Goodno — Mechanics of Materials",
    )
    beam_vals = {r["key"]: r["value"] for r in beam_out["results"]}
    assert beam_out["status"] == "ok"
    assert beam_vals["R_A"] == 30
    assert beam_vals["M_max"] == 45
    assert abs(_vals(_result(BASE))["delta_mid"] - beam_vals["delta_max"]) <= 0.005


def test_invalid_inputs_refused():
    module = registry.get("math.beam_ode")
    assert module is not None
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "udl_kn_m": 0.0})
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "ei_knm2": 0.0})
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "span_m": 0.0})


def test_plot_deflection_curve_matches_headline():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "beam_diagram"
    assert plot["max_deflection"] == {"x": 3.0, "y": 8.44}
    mid = next(p for p in plot["deflection"] if p["x"] == 3.0)
    assert math.isclose(mid["y"], 8.44, abs_tol=0.01)
    assert all(p["y"] >= 0 for p in plot["deflection"])
    assert plot["deflection"][0]["y"] == 0.0 and plot["deflection"][-1]["y"] == 0.0
    assert plot["max_moment"] == {"x": 3.0, "m": 45.0}
    # The sampled curve agrees with the general beam module's δ_max.
    beam = registry.get("struct.beam_simply_supported")
    beam_out = beam.run(
        {"span": {"value": 6, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"},
         "ei": {"value": 20000, "unit": "kN*m^2"}},
        standard_citation="Gere & Goodno — Mechanics of Materials",
    )
    beam_vals = {r["key"]: r["value"] for r in beam_out["results"]}
    assert abs(plot["max_deflection"]["y"] - beam_vals["delta_max"]) <= 0.01
