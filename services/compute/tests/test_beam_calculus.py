"""Golden tests for math.beam_calculus (beam calculus — from load to
moment to area, Stewart, *Calculus*).

The worked beam — the engineering-mathematics course's hand example —
all by hand:

    L = 6 m, w = 10 kN/m, n = 6 intervals of h = 1 m
    R_A = R_B = wL/2 = 30 kN
    M(x) = 30x - 5x², V(x) = 30 - 10x
    M_max = wL²/8 = 45 kN·m at x = 3 m (where V = 0)
    ∫V dx = 0 kN·m (the beam closes)
    ∫M dx = wL³/12 = 180 kN·m² (exact)
    trapezoidal: 1 × (0 + 25 + 40 + 45 + 40 + 25 + 0) = 175 kN·m²
    Simpson:     ⅓ × (0 + 100 + 80 + 180 + 80 + 100 + 0) = 180 kN·m²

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
    "intervals": 6,
}

CITATION = "Stewart — Calculus"


def _result(inputs, citation=CITATION):
    module = registry.get("math.beam_calculus")
    assert module is not None, "math.beam_calculus should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_beam_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["R_A"] == 30
    assert vals["R_B"] == 30
    assert vals["M_max"] == 45
    assert vals["area_V"] == 0
    assert vals["area_M"] == 180
    assert vals["area_trap"] == 175
    assert vals["area_simpson"] == 180
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("math.beam_calculus").output_keys
    # Every step cites Stewart — Calculus — never a clause number.
    assert all("Stewart — Calculus" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["shear_area_closes"] is True
    assert checks["simpson_matches_exact"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 7, "reaction, shear, location, max, shear area, trapezoidal, Simpson"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "math.beam_calculus"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "30" in out["steps"][0]["substituted"]
    assert "45" in out["steps"][3]["substituted"]
    assert "175" in out["steps"][5]["substituted"]
    assert "180" in out["steps"][6]["substituted"]
    # Every pick-formula checkpoint in the course has three distinct
    # distractors: all seven step expressions differ.
    exprs = [s["expression"] for s in out["steps"]]
    assert len(set(exprs)) == 7
    assert out["steps"][5]["formula_id"] == "trapezoidal"
    assert out["steps"][6]["formula_id"] == "simpson"


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_second_beam():
    """L = 8 m, w = 5 kN/m, n = 8: R = 20 kN, M_max = 40 kN·m,
    ∫M dx = 5·8³/12 = 213.333 kN·m², Simpson exact, trapezoidal 210."""
    out = _result({"span_m": 8.0, "udl_kn_m": 5.0, "intervals": 8})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["R_A"] == 20
    assert vals["M_max"] == 40
    assert vals["area_V"] == 0
    assert vals["area_M"] == 213.333
    assert vals["area_trap"] == 210
    assert vals["area_simpson"] == 213.333


def test_finer_spacing_closes_on_exact():
    """Same golden beam with n = 12 (h = 0.5 m): the trapezoidal estimate
    moves from 175 to 178.75 — closer to the exact 180, as the theory
    says (error shrinks with h²); Simpson stays exact at 180."""
    out = _result({**BASE, "intervals": 12})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["area_trap"] == 178.75
    assert vals["area_simpson"] == 180
    assert vals["area_M"] == 180


def test_unloaded_beam_refused():
    module = registry.get("math.beam_calculus")
    assert module is not None
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "udl_kn_m": 0.0})


def test_invalid_inputs_refused():
    module = registry.get("math.beam_calculus")
    assert module is not None
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "span_m": 0.0})
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "intervals": 5})
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "intervals": 1})


def test_plot_beam_diagram_matches_closed_form():
    out = _result(BASE)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "beam_diagram"
    assert plot["length"] == 6.0
    assert plot["deflection"] is None and plot["max_deflection"] is None
    assert plot["shear"][0] == {"x": 0.0, "v": 30.0}
    assert plot["shear"][-1] == {"x": 6.0, "v": -30.0}
    mid = next(p for p in plot["moment"] if p["x"] == 3.0)
    assert mid == {"x": 3.0, "m": 45.0}
    assert plot["max_moment"] == {"x": 3.0, "m": 45.0}
    assert plot["contraflexure"] == []


def test_plot_agrees_with_general_beam_module():
    beam = registry.get("struct.beam_simply_supported")
    assert beam is not None
    beam_out = beam.run(
        {"span": {"value": 6, "unit": "m"}, "udl": {"value": 10, "unit": "kN/m"}},
        standard_citation="Gere & Goodno — Mechanics of Materials",
    )
    assert beam_out["status"] == "ok"
    beam_vals = {r["key"]: r["value"] for r in beam_out["results"]}
    plot = _result(BASE)["plots"][0]
    assert beam_vals["R_A"] == 30 and beam_vals["M_max"] == 45
    for x in (0.0, 1.5, 3.0, 4.5, 6.0):
        m = next(p["m"] for p in plot["moment"] if p["x"] == x)
        assert math.isclose(m, 30.0 * x - 5.0 * x * x, abs_tol=0.01)
