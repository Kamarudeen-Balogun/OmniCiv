"""Hidden-homework H1–H5: steel_beam designation lookup + load build-up.

The UB 457×191×67 golden (BS 5950-1, w_Ed 30 kN/m, f_y 275, span 6 m,
simply supported): M_Rd 404.5, M_b,Rd 167.3, V_Rd 635.9 kN, utilisation
0.807 — the module's published-properties golden. The designation run
must reproduce it. The build-up fixture: dead 5.0 + imposed 10.0 kN/m,
self-weight 67.1 kg/m × 9.81/1000 = 0.658 kN/m → G_k = 5.658,
w_Ed = 1.4×5.658 + 1.6×10.0 = 23.921 kN/m, M_Ed = 23.921×6²/8 = 107.64.
"""
import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry
from omniciv_compute.modules.structural.steel_beam import run
from omniciv_compute.schemas.structural.steel_beam import SteelBeamInput

SECTION = {
    "D": 453.4, "bf": 189.9, "tf": 12.7, "tw": 8.5, "r": 10.2,
    "A": 8550.0, "Ix": 29380e4, "Iy": 1452e4, "Zx": 1296e3,
    "Sx": 1471e3, "ry": 41.2, "J": 37.1e4, "Cw": 0.705e12,
}


def _result(out, key):
    return next(r["value"] for r in out["results"] if r["key"] == key)


def _bs_check(**over):
    base = {
        "code": "BS5950", "solve_for": "check", "support": "simply_supported",
        "L": 6000.0, "w_Ed": 30.0, "w_SLS": 20.0, "fy": 275.0, **SECTION,
    }
    base.update(over)
    return run(SteelBeamInput(**base))


def test_steel_beam_designation_reproduces_golden():
    out = run(SteelBeamInput(
        code="BS5950", solve_for="check", support="simply_supported",
        L=6000.0, w_Ed=30.0, w_SLS=20.0, fy=275.0,
        section="UB 457×191×67",
    ))
    assert out["status"] == "ok"
    assert _result(out, "M_Rd") == pytest.approx(404.5, abs=0.5)
    assert _result(out, "M_b_Rd") == pytest.approx(167.3, abs=0.5)
    assert _result(out, "V_Rd") == pytest.approx(635.9, abs=0.5)
    assert _result(out, "utilisation") == pytest.approx(0.807, abs=0.005)
    # And it matches the hand-typed properties run exactly.
    direct = _bs_check()
    for key in ("M_Rd", "M_b_Rd", "V_Rd", "utilisation"):
        assert _result(out, key) == pytest.approx(_result(direct, key), abs=0.2), key
    assert any(s["label"] == "Section properties from the designation" for s in out["steps"])


def test_steel_beam_designation_ec3_close_to_explicit():
    # EC3 uses J and C_w: the table gives J 37.54 cm⁴ (vs 37.1 typed) and
    # C_w 703.8×10³ cm⁶ (vs 705), so a small difference is expected.
    out = run(SteelBeamInput(
        code="EC3", solve_for="check", support="simply_supported",
        L=6000.0, w_Ed=30.0, w_SLS=20.0, fy=275.0,
        section="UB 457×191×67",
    ))
    direct = run(SteelBeamInput(
        code="EC3", solve_for="check", support="simply_supported",
        L=6000.0, w_Ed=30.0, w_SLS=20.0, fy=275.0, **SECTION,
    ))
    assert out["status"] == "ok"
    assert _result(out, "M_b_Rd") == pytest.approx(_result(direct, "M_b_Rd"), rel=0.01)


def test_steel_beam_blueprint_ipe300():
    out = run(SteelBeamInput(
        code="EC3", solve_for="check", support="simply_supported",
        L=6000.0, w_Ed=30.0, w_SLS=20.0, fy=275.0,
        section="IPE 300",
    ))
    assert out["status"] in ("ok", "anomaly")  # the section may honestly fail the demand
    assert any(s["label"] == "Section properties from the designation" for s in out["steps"])
    # The looked-up depth is the published 300 mm.
    sec = next(p for p in out["parameters"] if p["name"] == "Section")
    assert sec["value"].startswith("300 × 150")


def test_steel_beam_buildup_design_matches_direct():
    bu = run(SteelBeamInput(
        code="BS5950", solve_for="check", support="simply_supported",
        L=6000.0, fy=275.0, section="UB 457×191×67",
        load_buildup={
            "components": [
                {"label": "dead", "kind": "dead", "value": 5.0},
                {"label": "imposed", "kind": "imposed", "value": 10.0},
            ]
        },
    ))
    assert bu["status"] == "ok"
    gk = next(s for s in bu["steps"] if s["label"] == "Characteristic permanent load G_k")
    assert gk["value"] == pytest.approx(5.658, abs=0.01)
    assert "self-weight (67.1 kg/m" in gk["substituted"]
    direct = run(SteelBeamInput(
        code="BS5950", solve_for="check", support="simply_supported",
        L=6000.0, w_Ed=23.921, w_SLS=15.658, fy=275.0, section="UB 457×191×67",
    ))
    assert _result(bu, "M_Rd") == pytest.approx(_result(direct, "M_Rd"), abs=0.01)
    assert _result(bu, "utilisation") == pytest.approx(_result(direct, "utilisation"), abs=0.01)


def test_steel_beam_design_mode_buildup_states_self_weight_excluded():
    out = run(SteelBeamInput(
        code="BS5950", solve_for="design", support="simply_supported",
        L=6000.0, fy=275.0,
        load_buildup={
            "components": [
                {"label": "dead", "kind": "dead", "value": 5.0},
                {"label": "imposed", "kind": "imposed", "value": 10.0},
            ]
        },
    ))
    assert out["status"] == "ok"
    assert any("self-weight is NOT included" in l for l in out["limitations"])
    # S_req from w_Ed = 1.4×5.0 + 1.6×10.0 = 23.0 kN/m → M = 23×36/8 = 103.5.
    assert _result(out, "S_req") == pytest.approx(103.5e6 / 275.0, rel=0.01)


def test_steel_beam_unknown_section_raises():
    with pytest.raises(ValueError):
        run(SteelBeamInput(
            code="BS5950", solve_for="check", support="simply_supported",
            L=6000.0, w_Ed=30.0, fy=275.0, section="UB 999×999×999",
        ))


def test_steel_beam_validators_reject_ambiguous_inputs():
    with pytest.raises(ValidationError):
        SteelBeamInput(code="BS5950", solve_for="check", L=6000.0, w_Ed=30.0,
                       load_buildup={"components": [{"label": "imposed", "kind": "imposed", "value": 10.0}]},
                       fy=275.0, section="UB 457×191×67")
    with pytest.raises(ValidationError):
        SteelBeamInput(code="BS5950", solve_for="check", L=6000.0, w_Ed=30.0,
                       fy=275.0, section="UB 457×191×67", D=453.4)
    with pytest.raises(ValidationError):
        SteelBeamInput(code="BS5950", solve_for="design", L=6000.0, w_Ed=30.0,
                       fy=275.0, section="UB 457×191×67")
    with pytest.raises(ValidationError):
        SteelBeamInput(code="BS5950", solve_for="check", L=6000.0, fy=275.0,
                       section="UB 457×191×67")
