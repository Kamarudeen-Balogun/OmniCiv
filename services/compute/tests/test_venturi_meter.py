"""Golden tests for hyd.venturi_meter (the Venturi meter — continuity
meets Bernoulli, White, *Fluid Mechanics*).

The worked meter — the same meter as the fluid-mechanics course's hand
example — all by hand:

    A₁ = (π/4)·0.3² = 0.070686 m²;  V₁ = 0.1/0.070686 = 1.4147 m/s
    A₂ = (π/4)·0.15² = 0.017671 m²; V₂ = 0.1/0.017671 = 5.6588 m/s
    Δp = ½·1000·(5.6588² − 1.4147²) = 15,010 Pa = 15.01 kPa
    Δh = 15,010/(1000 × 9.81) = 1.53 m

Against the hand example: identical numbers — the engine reproduces the
hand-verified calculation exactly. The upstream velocity 1.4147 m/s is
the same flow the engine's pipe-flow example carries (hyd.pipe_flow on
Q = 0.1 m³/s through a 0.3 m pipe also returns V = 1.4147 m/s), so the
two examples agree on the same water.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "D1": 0.3,
    "D2": 0.15,
    "Q": 0.1,
    "rho": 1000.0,
    "g": 9.81,
}

CITATION = "White — Fluid Mechanics"


def _result(inputs, citation=CITATION):
    module = registry.get("hyd.venturi_meter")
    assert module is not None, "hyd.venturi_meter should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_meter_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["V1"] == 1.4147
    assert vals["V2"] == 5.6588
    assert vals["dp"] == 15.01
    assert vals["dh"] == 1.53
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("hyd.venturi_meter").output_keys
    # Every step cites White — Fluid Mechanics — never a clause number.
    assert all("White — Fluid Mechanics" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["continuity_closes"] is True
    assert checks["pressure_falls_where_velocity_rises"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 6, "area, velocity, area, velocity, pressure drop, head"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "hyd.venturi_meter"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "0.070686" in out["steps"][0]["substituted"]
    assert "1.4147" in out["steps"][1]["substituted"]
    assert "0.017671" in out["steps"][2]["substituted"]
    assert "5.6588" in out["steps"][3]["substituted"]
    assert "15.01" in out["steps"][4]["substituted"]
    assert "1.53" in out["steps"][5]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_upstream_velocity_matches_pipe_flow():
    """The reuse check, asserted in-test: hyd.pipe_flow on the same
    flow (Q 0.1 m³/s, D 0.3 m) returns V = 1.4147 m/s — the Venturi's
    upstream velocity. The two examples agree on the same water."""
    pipe = registry.get("hyd.pipe_flow")
    assert pipe is not None
    out = pipe.run(
        {"method": "darcy", "solve_for": "head_loss", "L": 1000.0, "D": 0.3,
         "Q": 0.1, "roughness": 0.045, "nu": 1.004e-6},
        standard_citation="Darcy–Weisbach / Colebrook–White",
    )
    pipe_v = {r["key"]: r["value"] for r in out["results"]}["V"]
    assert pipe_v == _vals(_result(BASE))["V1"] == 1.4147


def test_bigger_meter_bigger_flow():
    """D1 0.4 m, D2 0.2 m, Q 0.2 m³/s: V₁ 1.5915, V₂ 6.3662 m/s,
    Δp 19.0 kPa, Δh 1.94 m — halving the diameter still quadruples
    the velocity, at twice the discharge."""
    out = _result({"D1": 0.4, "D2": 0.2, "Q": 0.2})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["V1"] == 1.5915
    assert vals["V2"] == 6.3662
    assert vals["dp"] == 19.0
    assert vals["dh"] == 1.94


def test_gentler_contraction_smaller_drop():
    """D1 0.3 m, D2 0.2 m, Q 0.05 m³/s: V₁ 0.7074, V₂ 1.5915 m/s,
    Δp 1.02 kPa, Δh 0.1 m — a milder squeeze makes a much smaller
    drop (the drop grows with the square of the velocities)."""
    out = _result({"D1": 0.3, "D2": 0.2, "Q": 0.05})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["V1"] == 0.7074
    assert vals["V2"] == 1.5915
    assert vals["dp"] == 1.02
    assert vals["dh"] == 0.1


def test_defaults_are_water():
    """Omitting rho and g uses water (1000 kg/m³) and g = 9.81 — the
    golden numbers come back unchanged."""
    out = _result({"D1": 0.3, "D2": 0.15, "Q": 0.1})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["V2"] == 5.6588
    assert vals["dp"] == 15.01


def test_rejects_invalid_inputs():
    module = registry.get("hyd.venturi_meter")
    assert module is not None
    # A throat as wide as the pipe is no contraction at all.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "D2": 0.3})
    # A throat wider than the pipe is a diffuser, not a Venturi.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "D2": 0.4})
    # No flow, no meter reading.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "Q": 0.0})
    # No pipe, no meter.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "D1": 0.0})


# ── Plot: Venturi elevation ───────────────────────────────────────────────────

def test_plot_carries_venturi_geometry():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "venturi_meter"
    assert p["D1"] == 0.3 and p["D2"] == 0.15 and p["Q"] == 0.1
    assert p["V1"] == 1.4147 and p["V2"] == 5.6588
    assert p["dp"] == 15.01 and p["dh"] == 1.53
