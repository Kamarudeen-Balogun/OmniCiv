"""Hidden-homework H1–H5: rc_slab derived inputs.

The BS fixture below is the classroom slab: 250 mm slab, 25 mm cover,
T12 main steel, 4.5 m simply supported span, finishes 1.0 + partitions
1.0 + imposed 3.0 kN/m². Hand-computed in the evidence file:
self-weight = 25 × 0.250 = 6.25 kN/m²; G_k = 6.25 + 1.0 + 1.0 = 8.25;
w_Ed = 1.4×8.25 + 1.6×3.0 = 16.35 kN/m²; M_Ed = 16.35×4.5²/8 = 41.386;
d = 250 − 25 − 6 = 219 mm; exact equilibrium: a = 17.63 mm, z = 210.2 mm
capped at 0.95d = 208.05 mm; A_s = 41.386×10⁶/(400.0×208.05) = 497.3
mm²/m (f_yd = 460/1.15 = 400.0 MPa; min steel 0.0013×1000×250 = 325).
(The K-method shortcut gives 491.8 — the solver's exact-equilibrium
value 497.3 stands, as in the flexure exam case.) Deflection: span/d =
20.5 vs allowable 27.1 (MF 1.36) — passes with room, so the fixture is
stable.
"""
import pytest
from pydantic import ValidationError

from omniciv_compute.modules.structural.rc_slab import run
from omniciv_compute.schemas.structural.rc_slab import RcSlabInput


def _bs_design(**over):
    base = {
        "code": "BS8110",
        "solve_for": "design",
        "L": 4500,
        "w_Ed": 16.35,
        "d": 219,
        "h": 250,
        "fck": 25,
        "fyk": 460,
    }
    base.update(over)
    return run(RcSlabInput(**base))


def _bs_buildup_design(**over):
    base = {
        "code": "BS8110",
        "solve_for": "design",
        "L": 4500,
        "load_buildup": {
            "components": [
                {"label": "finishes", "kind": "dead", "value": 1.0},
                {"label": "partitions", "kind": "dead", "value": 1.0},
                {"label": "imposed", "kind": "imposed", "value": 3.0},
            ]
        },
        "d_from": {"h": 250, "cover": 25, "bar_dia": 12},
        "fck": 25,
        "fyk": 460,
    }
    base.update(over)
    return run(RcSlabInput(**base))


def _result(out, key):
    return next(r["value"] for r in out["results"] if r["key"] == key)


def test_slab_buildup_reproduces_direct_goldens():
    out = _bs_buildup_design()
    assert out["status"] == "ok"
    assert _result(out, "M_Ed") == pytest.approx(41.386, abs=0.01)
    assert _result(out, "A_s_req") == pytest.approx(497.3, abs=0.5)
    # The same design from the direct w_Ed/d gives the same numbers.
    direct = _bs_design()
    assert _result(direct, "A_s_req") == pytest.approx(_result(out, "A_s_req"), abs=0.01)
    assert _result(direct, "M_Ed") == pytest.approx(_result(out, "M_Ed"), abs=0.01)


def test_slab_buildup_steps_show_the_classroom_order():
    out = _bs_buildup_design()
    labels = [s["label"] for s in out["steps"]]
    # Givens first (the section), then the load combination, then design.
    assert labels[0] == "Effective depth d"
    assert labels[1] == "Characteristic permanent load G_k"
    assert labels.index("Design moments and shear (1 m strip, elastic analysis)") > labels.index(
        "Characteristic permanent load G_k"
    )
    # The self-weight line is inside the G_k step (25 kN/m³ × 250 mm).
    gk = next(s for s in out["steps"] if s["label"] == "Characteristic permanent load G_k")
    assert "self-weight (25 kN/m³ × 250 mm)" in gk["substituted"]
    assert gk["value"] == pytest.approx(8.25)
    # d derived from h/cover/Ø.
    d_step = next(s for s in out["steps"] if s["label"] == "Effective depth d")
    assert d_step["value"] == pytest.approx(219.0)


def test_slab_buildup_explicit_self_weight_wins():
    out = _bs_buildup_design(
        load_buildup={
            "components": [
                {"label": "finishes", "kind": "dead", "value": 1.0},
                {"label": "imposed", "kind": "imposed", "value": 3.0},
            ],
            "self_weight": 4.0,
            "self_weight_label": "self-weight (given)",
        }
    )
    gk = next(s for s in out["steps"] if s["label"] == "Characteristic permanent load G_k")
    assert "self-weight (given) 4" in gk["substituted"]
    assert gk["value"] == pytest.approx(5.0)


def test_slab_buildup_ec2_and_aci_match_direct():
    # EC2: w_Ed = 1.35×8.25 + 1.5×3.0 = 15.6375; ACI: LRFD 2 = 14.70.
    for code, w_ed in (("EC2", 15.6375), ("ACI", 14.7)):
        bu = _bs_buildup_design(code=code)
        direct = _bs_design(code=code, w_Ed=w_ed)
        assert bu["status"] == "ok", code
        assert _result(bu, "M_Ed") == pytest.approx(_result(direct, "M_Ed"), abs=0.01), code
        assert _result(bu, "A_s_req") == pytest.approx(_result(direct, "A_s_req"), abs=0.5), code


def test_slab_check_with_bars_matches_direct_as_prov():
    bars = run(RcSlabInput(
        code="BS8110", solve_for="check", L=4500, w_Ed=16.35, d=219, h=250,
        bars={"text": "T12 @ 150"}, fck=25, fyk=460,
    ))
    direct = run(RcSlabInput(
        code="BS8110", solve_for="check", L=4500, w_Ed=16.35, d=219, h=250,
        As_prov=753.3, fck=25, fyk=460,
    ))
    assert bars["status"] == "ok"
    assert _result(bars, "M_Ed") == pytest.approx(_result(direct, "M_Ed"), abs=0.01)
    # The bar step is in the trace.
    assert any(s["label"] == "Provided steel from the bar spacing" for s in bars["steps"])


def test_slab_design_propose_bars():
    out = _bs_buildup_design(propose_bars=True)
    assert out["status"] == "ok"
    prop = next(p for p in out["parameters"] if p["name"] == "Proposed bars (suggestion)")
    assert "mm²/m" in prop["value"]
    # The proposed steel must cover the requirement.
    step = next(s for s in out["steps"] if s["label"].startswith("Bar proposal"))
    assert step["value"] >= _result(out, "A_s_req")


def test_slab_validators_reject_ambiguous_inputs():
    with pytest.raises(ValidationError):
        RcSlabInput(code="BS8110", solve_for="design", L=4500, w_Ed=16.35,
                    load_buildup={"components": [{"label": "imposed", "kind": "imposed", "value": 3.0}]},
                    d=219, h=250, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcSlabInput(code="BS8110", solve_for="design", L=4500, d=219, h=250, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcSlabInput(code="BS8110", solve_for="design", L=4500, w_Ed=16.35,
                    d=219, d_from={"h": 250, "cover": 25, "bar_dia": 12}, h=250, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcSlabInput(code="BS8110", solve_for="check", L=4500, w_Ed=16.35, d=219, h=250,
                    bars={"text": "4T20"}, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcSlabInput(code="BS8110", solve_for="design", L=4500, w_Ed=16.35, d=219, h=250,
                    propose_bars=True, bars={"text": "T12 @ 150"}, fck=25, fyk=460)
