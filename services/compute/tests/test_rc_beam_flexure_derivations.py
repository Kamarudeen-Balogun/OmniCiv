"""Hidden-homework H1–H5: rc_beam_flexure derived inputs.

The exam case: b 250, h 500, cover 40, T20 → d = 500 − 40 − 10 = 450 mm,
f_cu 25, f_y 460, M_Ed 180 kN·m → A_s,req 1,247.9 mm² (the module's
exact-equilibrium golden, z 360.596 mm, x/d 0.4415). The build-up
fixture: a 6 m simply supported beam carrying dead 5.0 + imposed 10.0
kN/m, self-weight 25×250×500 = 3.125 kN/m → G_k = 8.125, w_Ed =
1.4×8.125 + 1.6×10.0 = 27.375 kN/m, M_Ed = 27.375×6²/8 = 123.19 kN·m.
"""
import pytest
from pydantic import ValidationError

from omniciv_compute.modules.structural.rc_beam_flexure import run
from omniciv_compute.schemas.structural.rc_beam_flexure import RcBeamFlexureInput


def _exam_design(**over):
    base = {
        "code": "BS8110",
        "solve_for": "steel",
        "b": 250,
        "d": 450,
        "h": 500,
        "M_Ed": 180,
        "fck": 25,
        "fyk": 460,
    }
    base.update(over)
    return run(RcBeamFlexureInput(**base))


def _result(out, key):
    return next(r["value"] for r in out["results"] if r["key"] == key)


def test_flexure_exam_case_via_d_from():
    out = _exam_design(d=None, d_from={"h": 500, "cover": 40, "bar_dia": 20})
    assert out["status"] == "ok"
    assert _result(out, "A_s_req") == pytest.approx(1247.9, abs=0.5)
    assert _result(out, "z") == pytest.approx(360.596, abs=0.01)
    d_step = next(s for s in out["steps"] if s["label"] == "Effective depth d")
    assert d_step["value"] == pytest.approx(450.0)
    # d_from.h also feeds the BS min/max steel check (h = 500).
    assert any("Table 3.25" in (s.get("note") or "") for s in out["steps"])


def test_flexure_analysis_via_bars():
    out = run(RcBeamFlexureInput(
        code="BS8110", solve_for="moment", b=250, d=450, h=500,
        bars={"text": "4T20"}, fck=25, fyk=460,
    ))
    direct = run(RcBeamFlexureInput(
        code="BS8110", solve_for="moment", b=250, d=450, h=500,
        As=1256, fck=25, fyk=460,
    ))
    assert out["status"] == "ok"
    # 4T20 = 1,256 mm² → M_Rd 180.873 kN·m (x 199.96, z 360.018).
    assert _result(out, "M_Rd") == pytest.approx(180.873, abs=0.05)
    assert _result(out, "M_Rd") == pytest.approx(_result(direct, "M_Rd"), abs=0.01)
    assert any(s["label"] == "Tension steel from the bar notation" for s in out["steps"])


def test_flexure_buildup_design_matches_direct():
    bu = run(RcBeamFlexureInput(
        code="BS8110", solve_for="steel", b=250,
        d_from={"h": 500, "cover": 40, "bar_dia": 20},
        load_buildup={
            "components": [
                {"label": "dead", "kind": "dead", "value": 5.0},
                {"label": "imposed", "kind": "imposed", "value": 10.0},
            ],
            "span_mm": 6000,
            "support": "simply_supported",
            "effect": "moment",
        },
        fck=25, fyk=460,
    ))
    assert bu["status"] == "ok"
    # M_Ed = 27.375 × 6²/8 = 123.19 kN·m; the build-up's self-weight line
    # is 25 kN/m³ × 250 × 500 mm = 3.125 kN/m.
    gk = next(s for s in bu["steps"] if s["label"] == "Characteristic permanent load G_k")
    assert gk["value"] == pytest.approx(8.125)
    assert "self-weight (25 kN/m³ × 250 × 500 mm)" in gk["substituted"]
    moment = next(s for s in bu["steps"] if s["label"].startswith("Design moment M_Ed"))
    assert moment["value"] == pytest.approx(123.19, abs=0.01)
    direct = _exam_design(M_Ed=123.19)
    assert _result(bu, "A_s_req") == pytest.approx(_result(direct, "A_s_req"), abs=0.5)


def test_flexure_buildup_without_h_states_self_weight_excluded():
    out = run(RcBeamFlexureInput(
        code="BS8110", solve_for="steel", b=250,
        d_from={"h": 500, "cover": 40, "bar_dia": 20},
        load_buildup={
            "components": [
                {"label": "dead", "kind": "dead", "value": 5.0},
                {"label": "imposed", "kind": "imposed", "value": 10.0},
            ],
            "span_mm": 6000,
            "effect": "moment",
            # no self_weight given and h is known via d_from → derived
        },
        fck=25, fyk=460,
    ))
    # h IS known here (d_from.h = 500), so the self-weight is derived —
    # this run must not carry the exclusion limitation.
    assert not any("self-weight is NOT included" in l for l in out["limitations"])


def test_flexure_design_propose_bars_exam_case():
    out = _exam_design(propose_bars=True)
    assert out["status"] == "ok"
    prop = next(p for p in out["parameters"] if p["name"] == "Proposed bars (suggestion)")
    assert prop["value"].startswith("4T20")
    step = next(s for s in out["steps"] if s["label"].startswith("Bar proposal"))
    assert step["value"] == pytest.approx(1256.0)


def test_flexure_validators_reject_ambiguous_inputs():
    with pytest.raises(ValidationError):
        RcBeamFlexureInput(code="BS8110", solve_for="steel", b=250, d=450, h=500,
                           M_Ed=180, load_buildup={"components": [{"label": "imposed", "kind": "imposed", "value": 10.0}], "span_mm": 6000, "effect": "moment"},
                           fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamFlexureInput(code="BS8110", solve_for="steel", b=250, d=450,
                           d_from={"h": 500, "cover": 40, "bar_dia": 20}, h=500,
                           M_Ed=180, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamFlexureInput(code="BS8110", solve_for="steel", b=250, d=450, h=500,
                           M_Ed=180, bars={"text": "4T20"}, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamFlexureInput(code="BS8110", solve_for="moment", b=250, d=450, h=500,
                           bars={"text": "T12 @ 150"}, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamFlexureInput(code="BS8110", solve_for="moment", b=250, d=450, h=500,
                           As=1256, bars={"text": "4T20"}, fck=25, fyk=460)
