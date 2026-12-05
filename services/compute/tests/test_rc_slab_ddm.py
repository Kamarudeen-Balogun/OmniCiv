"""Tests for struct.rc_slab_ddm — two-way flat-plate slab by the ACI 318
Direct Design Method (§8.10, ACI 318-19), v0.1.0.

Goldens A and B reproduce SkyCiv's "ACI Slab Design Example and
Comparison with SkyCiv" (ACI 318-19, flat plate 6.0 × 4.0 m, 500 mm
columns, qu 12.56 kN/m², h 200, d 170, f′c 25, fy 420) — longitudinal
and transverse runs. Golden C reproduces Example 2 of the University of
Baghdad "Reinforced Concrete Design II — Design of two-way slab systems"
(flat plate, no beams; M_o = 138 kN·m, column-strip interior negative
67.275 kN·m).

Two honest divergences from the published examples are documented in the
module and in the batch log, and are tested here on the EXACT values:
(1) exact products of the distribution factors, not SkyCiv's 2-dp
fractions of M_o (its column-strip interior negative is 0.53·M_o =
100.68 kN·m; the exact 0.75·0.70·M_o = 99.73); (2) exact Whitney-block
steel, not SkyCiv's As = Mu/(φ·0.9·d·fy) (its governing steel 1740.8
mm² vs the module's 1629.2); (3) minimum steel on the gross area
(0.0018·b·h), not SkyCiv's 0.0018·b·d.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core import registry


def _run(**kwargs):
    module = registry.get("struct.rc_slab_ddm")
    assert module is not None, "struct.rc_slab_ddm should be registered"
    return module.run(kwargs, standard_citation="ACI 318-19, §8.10")


def _vals(res):
    return {r["key"]: r["value"] for r in res["results"]}


def _check(res, key):
    return next(c for c in res["checks"] if c["name"] == key)


# Golden A — SkyCiv example, longitudinal (l1 = 6000 along the long span).
GOLDEN_A = dict(
    l1=6000.0, l2=4000.0, c1=500.0, c2=500.0, qu=12.56, D=7.8, L=2.0,
    spans_1=3, spans_2=3, h=200.0, d=170.0, fc=25.0, fy=420.0,
)
# Golden B — SkyCiv example, transverse (directions swapped).
GOLDEN_B = dict(
    l1=4000.0, l2=6000.0, c1=500.0, c2=500.0, qu=12.56, D=7.8, L=2.0,
    spans_1=3, spans_2=3, h=200.0, d=170.0, fc=25.0, fy=420.0,
)
# Golden C — Baghdad Example 2: l1 = 4400, l2 = 4600, c = 400, qu = 15,
# D = 10.0, L = 1.875 (1.2·10 + 1.6·1.875 = 15.0), h = 180, d = 150,
# f′c = 25, fy = 420 (f′c/fy are test-input assumptions — the source gives
# qu only; the moments are unaffected by them).
GOLDEN_C = dict(
    l1=4400.0, l2=4600.0, c1=400.0, c2=400.0, qu=15.0, D=10.0, L=1.875,
    spans_1=3, spans_2=3, h=180.0, d=150.0, fc=25.0, fy=420.0,
)


def test_golden_a_sky_civ_longitudinal():
    res = _run(**GOLDEN_A)
    assert res["status"] == "ok"
    v = _vals(res)
    # Total static moment and longitudinal distribution (SkyCiv prints
    # M_o 189.97 and totals 49.39 / 98.78 / 132.98 / 123.48 / 66.49).
    assert v["M0"] == pytest.approx(189.97, abs=0.05)
    assert v["M_ext_neg"] == pytest.approx(49.39, abs=0.05)
    assert v["M_pos_end"] == pytest.approx(98.78, abs=0.05)
    assert v["M_int_neg"] == pytest.approx(132.98, abs=0.05)
    assert v["M_neg_int"] == pytest.approx(123.48, abs=0.05)
    assert v["M_pos_int"] == pytest.approx(66.49, abs=0.05)
    # Governing steel: column strip, interior negative — exact Whitney
    # block (1629.2 mm²), NOT SkyCiv's lever-arm value 1740.8.
    assert v["A_s_req"] == pytest.approx(1629.2, abs=0.5)
    # Beam shear (row (c), S5 fix): Vu 129.62 kN, φVc 254.42 kN — row (c) with
    # ρ_w = 2349.2/(4000·170) = 0.003455, λ_s = 1.0 (d = 170), v_c = 0.66·1·
    # 0.003455^(1/3)·√25 = 0.4989 MPa, φV_c = 0.75·0.4989·4000·170/10³
    # (hand calc; the old row-(a) value was 433.50 kN). Punching: Vu 295.79 kN,
    # φVc 563.81 kN (unchanged — β = 1, λ_s = 1.0, expression (a) governs).
    assert v["V_Ed"] == pytest.approx(129.62, abs=0.05)
    assert v["V_Rd"] == pytest.approx(254.42, abs=0.5)
    assert v["Vp_Ed"] == pytest.approx(295.79, abs=0.05)
    assert v["Vp_Rd"] == pytest.approx(563.81, abs=0.5)
    # Minimum thickness governs the utilisation: h_min 183.3 mm vs h 200.
    assert v["h_min"] == pytest.approx(183.3, abs=0.1)
    assert v["utilisation"] == pytest.approx(0.917, abs=0.002)
    assert _check(res, "ddm_limits")["passed"] is True
    assert _check(res, "tension_controlled")["passed"] is True
    assert _check(res, "beam_shear_adequate")["passed"] is True
    assert _check(res, "punching_shear_adequate")["passed"] is True
    assert _check(res, "min_thickness_adequate")["passed"] is True
    # Lateral distribution: column strip takes 0.75 of the interior
    # negative, so its moment is 0.75·0.70·M_o = 99.73 kN·m — NOT
    # SkyCiv's printed 0.53·M_o = 100.68 (2-dp fractions of M_o).
    params = {p["symbol"]: p["value"] for p in res["parameters"]}
    assert float(params["M_{col,int_neg}"]) == pytest.approx(99.73, abs=0.05)
    assert float(params["M_{mid,int_neg}"]) == pytest.approx(33.24, abs=0.05)
    assert float(params["M_{col,ext_neg}"]) == pytest.approx(49.39, abs=0.05)
    assert float(params["M_{mid,ext_neg}"]) == pytest.approx(0.0, abs=0.01)
    # Minimum steel is taken on the gross area: 0.0018·2000·200 = 720 — the
    # middle-strip exterior negative takes no moment, so it sits on it.
    assert float(params["A_{s,mid,ext_neg}"]) == pytest.approx(720.0, abs=0.5)
    # DDM strip plot: the strip carries the run's own spans, strip widths
    # and moment split (column strip 2000 mm, middle strip 2000 mm).
    assert len(res["plots"]) == 1 and res["plots"][0]["kind"] == "slab_ddm"
    plot = res["plots"][0]
    assert plot["l1"] == 6000.0 and plot["l2"] == 4000.0 and plot["ln"] == 5500.0
    assert plot["b_col"] == 2000.0 and plot["b_mid"] == 2000.0
    assert plot["M0"] == pytest.approx(189.97, abs=0.05)
    assert plot["moments"]["int_neg"] == pytest.approx(132.98, abs=0.05)
    assert plot["col_moments"]["int_neg"] == pytest.approx(99.73, abs=0.05)
    assert plot["mid_moments"]["ext_neg"] == pytest.approx(0.0, abs=0.01)
    assert res["provenance"]["module_key"] == "struct.rc_slab_ddm"
    assert res["provenance"]["module_version"] == "0.1.0"


def test_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa. At f_y = 500 MPa, ρ_min = 0.001512, so the
    column-strip minimum is 0.001512·2000·200 = 604.8 mm² (was 720.0)
    and the middle-strip minimum is 0.001512·4000·200 = 1209.6 mm²
    (was 1440.0) — both 19.0% lower than the old flat 0.0018. Golden A
    with fy = 500 checks the column-strip minimum (the middle-strip
    exterior negative sits on it); Golden B with fy = 500 checks the
    middle-strip minimum, which still governs A_s,req."""
    res_a = _run(**{**GOLDEN_A, "fy": 500.0})
    assert res_a["status"] == "ok"
    params_a = {p["symbol"]: p["value"] for p in res_a["parameters"]}
    assert float(params_a["A_{s,mid,ext_neg}"]) == pytest.approx(604.8, abs=0.5)
    res_b = _run(**{**GOLDEN_B, "fy": 500.0})
    assert res_b["status"] == "ok"
    assert _vals(res_b)["A_s_req"] == pytest.approx(1209.6, abs=0.5)


def test_golden_b_sky_civ_transverse():
    res = _run(**GOLDEN_B)
    assert res["status"] == "ok"
    v = _vals(res)
    # SkyCiv prints M_o 115.40 and totals 30.00 / 60.00 / 80.78 / 75.01 /
    # 40.39 (positive end 60.01 here — 0.01 of rounding).
    assert v["M0"] == pytest.approx(115.40, abs=0.05)
    assert v["M_ext_neg"] == pytest.approx(30.00, abs=0.05)
    assert v["M_pos_end"] == pytest.approx(60.01, abs=0.05)
    assert v["M_int_neg"] == pytest.approx(80.78, abs=0.05)
    assert v["M_neg_int"] == pytest.approx(75.01, abs=0.05)
    assert v["M_pos_int"] == pytest.approx(40.39, abs=0.05)
    # Governing steel is the MIDDLE-strip minimum: 0.0018·4000·200 = 1440.
    assert v["A_s_req"] == pytest.approx(1440.0, abs=0.5)
    # Shear is the same pair of checks as Golden A (same panel, same load).
    # Beam shear (row (c), S5 fix): φVc 256.60 kN, now governing in the l_2
    # direction — ρ_w = 2410.1/(4000·170) = 0.003544, v_c = 0.5031 MPa,
    # φV_c = 0.75·0.5031·4000·170/10³ (hand calc; the old row-(a) value was
    # 433.50 kN). Punching unchanged.
    assert v["V_Ed"] == pytest.approx(129.62, abs=0.05)
    assert v["V_Rd"] == pytest.approx(256.60, abs=0.5)
    assert v["Vp_Ed"] == pytest.approx(295.80, abs=0.05)
    assert v["Vp_Rd"] == pytest.approx(563.81, abs=0.5)
    assert v["h_min"] == pytest.approx(183.3, abs=0.1)
    assert v["utilisation"] == pytest.approx(0.917, abs=0.002)
    params = {p["symbol"]: p["value"] for p in res["parameters"]}
    assert float(params["M_{col,int_neg}"]) == pytest.approx(60.58, abs=0.05)
    assert float(params["b_{mid}"]) == pytest.approx(4000.0, abs=0.5)


def test_golden_c_baghdad_example_2():
    res = _run(**GOLDEN_C)
    assert res["status"] == "ok"
    v = _vals(res)
    # Baghdad: M_o = 138 kN·m; totals 35.88 / 71.76 / 96.60 / 89.70 / 48.30.
    assert v["M0"] == pytest.approx(138.00, abs=0.05)
    assert v["M_ext_neg"] == pytest.approx(35.88, abs=0.05)
    assert v["M_pos_end"] == pytest.approx(71.76, abs=0.05)
    assert v["M_int_neg"] == pytest.approx(96.60, abs=0.05)
    assert v["M_neg_int"] == pytest.approx(89.70, abs=0.05)
    assert v["M_pos_int"] == pytest.approx(48.30, abs=0.05)
    # Baghdad: column-strip interior negative = 0.75·89.70 = 67.275 kN·m.
    params = {p["symbol"]: p["value"] for p in res["parameters"]}
    assert float(params["M_{col,neg_int}"]) == pytest.approx(67.28, abs=0.05)
    assert float(params["M_{col,int_neg}"]) == pytest.approx(72.45, abs=0.05)
    # Governing steel: column strip, interior negative (end span).
    assert v["A_s_req"] == pytest.approx(1330.8, abs=0.5)
    # Beam shear governs in the l_2 direction: Vu 128.70, φVc 240.58 (row (c),
    # S5 fix — ρ_w = 2108.4/(4400·150) = 0.003195, v_c = 0.4860 MPa,
    # φV_c = 0.75·0.4860·4400·150/10³; hand calc; the old row-(a) value was
    # 420.75 kN). Punching: Vu 299.06, φVc 408.38 (unchanged — β = 1,
    # λ_s = 1.0, expression (a) governs).
    assert v["V_Ed"] == pytest.approx(128.70, abs=0.05)
    assert v["V_Rd"] == pytest.approx(240.58, abs=0.5)
    assert v["Vp_Ed"] == pytest.approx(299.06, abs=0.05)
    assert v["Vp_Rd"] == pytest.approx(408.38, abs=0.5)
    assert v["h_min"] == pytest.approx(140.0, abs=0.1)
    assert v["utilisation"] == pytest.approx(0.778, abs=0.002)


def test_clear_span_floor_065_l1():
    # A very wide column (c1 = 3000 on l1 = 6000) drives the clear span
    # below 0.65·l1, so ln is floored at 0.65·l1 = 3900 mm (§8.10.3.2).
    res = _run(**{**GOLDEN_A, "c1": 3000.0})
    assert res["status"] == "ok"
    v = _vals(res)
    ln = 0.65 * 6000.0
    assert v["M0"] == pytest.approx(12.56 * 4.0 * (ln / 1000.0) ** 2 / 8.0, abs=0.05)
    assert any("0.65·l_1" in s.get("substituted", "") for s in res["steps"])


def test_validation_panel_ratio_over_two():
    res = _run(**{**GOLDEN_A, "l1": 9000.0})
    assert res["status"] == "validation_error"
    assert any("exceeds 2.0" in str(e.get("msg", "")) for e in res["errors"])


def test_validation_spans_below_three():
    res = _run(**{**GOLDEN_A, "spans_1": 2})
    assert res["status"] == "validation_error"
    assert any("greater than or equal to 3" in str(e.get("msg", "")) for e in res["errors"])


def test_validation_live_dead_ratio_over_two():
    res = _run(**{**GOLDEN_A, "L": 16.0})
    assert res["status"] == "validation_error"
    assert any("exceeds 2.0" in str(e.get("msg", "")) for e in res["errors"])


def test_validation_dead_zero_with_live():
    res = _run(**{**GOLDEN_A, "D": 0.0, "L": 1.0})
    assert res["status"] == "validation_error"
    assert any("dead load D must be positive" in str(e.get("msg", "")) for e in res["errors"])


def test_validation_thickness_not_over_depth():
    res = _run(**{**GOLDEN_A, "h": 170.0})
    assert res["status"] == "validation_error"
    assert any("h must exceed the effective depth d" in str(e.get("msg", "")) for e in res["errors"])


def test_validation_column_not_smaller_than_span():
    res = _run(**{**GOLDEN_A, "c1": 6000.0})
    assert res["status"] == "validation_error"
    assert any("c_1 must be smaller than the span l_1" in str(e.get("msg", "")) for e in res["errors"])


def test_over_reinforced_section_is_anomaly_without_fabricated_results():
    # A very shallow slab under a heavy load cannot be sized: the
    # Whitney-block limit is reached before any steel is computed.
    res = _run(**{**GOLDEN_A, "h": 120.0, "d": 95.0, "qu": 30.0})
    assert res["status"] == "anomaly"
    assert res["results"] == []
    assert any("Whitney-block limit" in lim for lim in res["limitations"])
    assert any(c["name"] == "section_adequate" and c["passed"] is False for c in res["checks"])


def test_untabulated_fy_thickness_not_evaluated():
    # Table 8.3.1.1 tabulates divisors only for fy = 280/420/520 MPa;
    # fy = 500 is flagged and excluded from the utilisation.
    res = _run(**{**GOLDEN_A, "fy": 500.0})
    assert res["status"] == "ok"
    v = _vals(res)
    assert v["h_min"] == pytest.approx(0.0, abs=0.01)
    assert any("Table 8.3.1.1" in lim for lim in res["limitations"])
    # Utilisation is then the worse of beam and punching shear.
    assert v["utilisation"] == pytest.approx(max(v["V_Ed"] / v["V_Rd"], v["Vp_Ed"] / v["Vp_Rd"]), abs=0.002)


def test_min_thickness_fy_280_row():
    # fy = 280 MPa uses the 33/36 divisors: h_min = 5500/33 = 166.7 mm.
    res = _run(**{**GOLDEN_A, "fy": 280.0})
    assert res["status"] == "ok"
    assert _vals(res)["h_min"] == pytest.approx(166.7, abs=0.1)


def test_min_thickness_fy_520_row():
    # fy = 520 MPa uses the 28/31 divisors: h_min = 5500/28 = 196.4 mm.
    res = _run(**{**GOLDEN_A, "fy": 520.0})
    assert res["status"] == "ok"
    assert _vals(res)["h_min"] == pytest.approx(196.4, abs=0.1)


def test_thin_slab_fails_min_thickness_check_but_reports_honestly():
    res = _run(**{**GOLDEN_A, "h": 150.0, "d": 120.0})
    assert res["status"] == "anomaly"
    assert _check(res, "min_thickness_adequate")["passed"] is False
    assert _vals(res)["h_min"] == pytest.approx(183.3, abs=0.1)
    assert _vals(res)["utilisation"] == pytest.approx(183.3 / 150.0, abs=0.002)
