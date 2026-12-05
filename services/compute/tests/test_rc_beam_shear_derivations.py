"""Hidden-homework H1–H5: rc_beam_shear derived inputs.

The build-up fixture: a 6 m simply supported beam (b 250, h 500, cover 40,
T20 → d 450 mm) carrying dead 5.0 + imposed 10.0 kN/m, self-weight
25×250×500 = 3.125 kN/m → G_k = 8.125, w_Ed = 1.4×8.125 + 1.6×10.0 =
27.375 kN/m, V_Ed = 0.5×27.375×6 = 82.125 kN. BS 8110: v = 82,125/
(250×450) = 0.73 N/mm²; v_c (Table 3.8, A_sl 1,256) = 0.636 N/mm²;
v_s = 0.094 → A_sw/s = 0.059 mm²/mm, below the Table 3.7 minimum
0.4×250/(0.87×460) = 0.250 mm²/mm — the minimum governs.
"""
import pytest
from pydantic import ValidationError

from omniciv_compute.modules.structural.rc_beam_shear import run
from omniciv_compute.schemas.structural.rc_beam_shear import RcBeamShearInput


def _result(out, key):
    return next(r["value"] for r in out["results"] if r["key"] == key)


def _bs_design(**over):
    base = {
        "code": "BS8110",
        "solve_for": "links",
        "b": 250,
        "d": 450,
        "V_Ed": 82.125,
        "Asl": 1256,
        "fck": 25,
        "fyk": 460,
    }
    base.update(over)
    return run(RcBeamShearInput(**base))


def test_shear_buildup_design_matches_direct():
    bu = run(RcBeamShearInput(
        code="BS8110", solve_for="links", b=250,
        d_from={"h": 500, "cover": 40, "bar_dia": 20},
        bars={"text": "4T20"},
        load_buildup={
            "components": [
                {"label": "dead", "kind": "dead", "value": 5.0},
                {"label": "imposed", "kind": "imposed", "value": 10.0},
            ],
            "span_mm": 6000,
            "support": "simply_supported",
            "effect": "shear",
        },
        fck=25, fyk=460,
    ))
    assert bu["status"] == "ok"
    shear = next(s for s in bu["steps"] if s["label"].startswith("Design shear V_Ed"))
    assert shear["value"] == pytest.approx(82.125, abs=0.01)
    # Minimum links govern (0.250 mm²/mm).
    assert _result(bu, "asw_s") == pytest.approx(0.2498, abs=0.001)
    direct = _bs_design()
    assert _result(bu, "asw_s") == pytest.approx(_result(direct, "asw_s"), abs=0.001)


def test_shear_analysis_via_links_bars():
    out = run(RcBeamShearInput(
        code="BS8110", solve_for="capacity", b=250, d=450,
        links_bars={"text": "T10 @ 150"}, legs=2, Asl=1256, fck=25, fyk=460,
    ))
    direct = run(RcBeamShearInput(
        code="BS8110", solve_for="capacity", b=250, d=450,
        Asw=157, s=150, Asl=1256, fck=25, fyk=460,
    ))
    assert out["status"] == "ok"
    assert _result(out, "V_Rd") == pytest.approx(_result(direct, "V_Rd"), abs=0.01)
    assert any(s["label"] == "Links from the bar notation" for s in out["steps"])


def test_shear_analysis_via_longitudinal_bars():
    out = run(RcBeamShearInput(
        code="BS8110", solve_for="capacity", b=250, d=450,
        Asw=157, s=150, bars={"text": "4T20"}, fck=25, fyk=460,
    ))
    direct = run(RcBeamShearInput(
        code="BS8110", solve_for="capacity", b=250, d=450,
        Asw=157, s=150, Asl=1256, fck=25, fyk=460,
    ))
    assert out["status"] == "ok"
    assert _result(out, "V_Rd") == pytest.approx(_result(direct, "V_Rd"), abs=0.01)


def test_shear_design_propose_links_bars():
    out = _bs_design(propose_links_bars=True)
    assert out["status"] == "ok"
    prop = next(p for p in out["parameters"] if p["name"] == "Proposed links (suggestion)")
    assert "2 legs" in prop["value"]
    step = next(s for s in out["steps"] if s["label"].startswith("Link proposal"))
    assert step["value"] >= _result(out, "asw_s")


def test_shear_validators_reject_ambiguous_inputs():
    with pytest.raises(ValidationError):
        RcBeamShearInput(code="BS8110", solve_for="links", b=250, d=450, V_Ed=82.125,
                         load_buildup={"components": [{"label": "imposed", "kind": "imposed", "value": 10.0}], "span_mm": 6000, "effect": "shear"},
                         Asl=1256, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamShearInput(code="BS8110", solve_for="links", b=250, d=450,
                         d_from={"h": 500, "cover": 40, "bar_dia": 20}, V_Ed=82.125,
                         Asl=1256, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamShearInput(code="BS8110", solve_for="capacity", b=250, d=450,
                         Asw=157, s=150, links_bars={"text": "T10 @ 150"},
                         Asl=1256, fck=25, fyk=460)
    with pytest.raises(ValidationError):
        RcBeamShearInput(code="BS8110", solve_for="capacity", b=250, d=450,
                         links_bars={"text": "4T10"}, Asl=1256, fck=25, fyk=460)
