"""H13 unit mixing — struct RC + footings (11 modules).

Every test runs the module twice: once in the canonical units the engine
works in (mm / kN / MPa / kN·m / kPa / kN/m² / kN·m/m) and once with the
alternate units an exam question gives (m / N / kPa / N·m / MPa / N/m² /
N·m/m). The two runs must give IDENTICAL ``results`` and the alternate run
must show the conversion explicitly as a ``unit-*`` step — never silently.

Hand goldens are stated in the comments; each one was checked by hand
against the direct run before the alternate run was compared to it.
Area fields (A_s, A_sl, A_sw, A_s,prov — mm²) are deliberately NOT
converted: the engine base is mm² and exams already give steel areas in
mm². Nested inputs (d_from, span_load, load_buildup, tributary, columns)
are likewise not converted — see the module report for the reasons.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.modules.structural.rc_beam_flexure import run as run_flexure
from omniciv_compute.modules.structural.rc_beam_shear import run as run_shear
from omniciv_compute.modules.structural.rc_column import run as run_column
from omniciv_compute.modules.structural.rc_section import run as run_section
from omniciv_compute.modules.structural.rc_slab import run as run_slab
from omniciv_compute.modules.structural.rc_slab_two_way import run as run_two_way
from omniciv_compute.modules.structural.rc_slab_ddm import run as run_ddm
from omniciv_compute.modules.structural.pad_footing import run as run_pad
from omniciv_compute.modules.structural.strip_footing import run as run_strip
from omniciv_compute.modules.structural.raft_foundation import run as run_raft
from omniciv_compute.modules.structural.combined_footing import run as run_comb
from omniciv_compute.schemas.structural.rc_beam_flexure import RcBeamFlexureInput
from omniciv_compute.schemas.structural.rc_beam_shear import RcBeamShearInput
from omniciv_compute.schemas.structural.rc_column import RcColumnInput
from omniciv_compute.schemas.structural.rc_section import RcSectionInput
from omniciv_compute.schemas.structural.rc_slab import RcSlabInput
from omniciv_compute.schemas.structural.rc_slab_two_way import RcSlabTwoWayInput
from omniciv_compute.schemas.structural.rc_slab_ddm import RcSlabDdmInput
from omniciv_compute.schemas.structural.pad_footing import PadFootingInput
from omniciv_compute.schemas.structural.strip_footing import StripFootingInput
from omniciv_compute.schemas.structural.raft_foundation import RaftFoundationInput
from omniciv_compute.schemas.structural.combined_footing import CombinedFootingInput


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _unit_steps(out):
    return [s for s in out["steps"] if str(s.get("formula_id", "")).startswith("unit-")]


def _param(out, symbol):
    return next(p for p in out["parameters"] if p["symbol"] == symbol)

def _alt(inp, **over):
    """The same input with alternate-unit values swapped in."""
    return type(inp)(**{**inp.model_dump(), **over})


def _assert_alt_matches(direct, alt):
    assert alt["results"] == direct["results"]
    assert alt["status"] == direct["status"] == "ok"
    assert _unit_steps(alt), "the alternate-unit run must show the conversion step(s)"
    assert not _unit_steps(direct), "the default-unit run must add no conversion step"


# ── struct.rc_beam_flexure ───────────────────────────────────────────────────
def test_flexure_moment_alt_units():
    # Hand golden (EC2, b=300, d=450, A_s=1470, f_ck=30, f_yk=500):
    # f_cd = 0.85·30/1.5 = 17.0 MPa; f_yd = 500/1.15 = 434.783 MPa;
    # x = 1470·434.783/(1·17·300·0.8) = 156.65 mm; z = 450 − 0.4·156.65 = 387.34 mm;
    # M_Rd = 1470·434.783·387.34/10⁶ = 247.56 kN·m.
    base = dict(code="EC2", solve_for="moment", b=300, d=450, As=1470, fck=30, fyk=500)
    inp = RcBeamFlexureInput(**base)
    direct = run_flexure(inp)
    assert _vals(direct)["M_Rd"] == pytest.approx(247.561, abs=0.05)
    alt = run_flexure(_alt(inp, b=0.3, b_unit="m", d=0.45, d_unit="m",
        fck=30000, fck_unit="kPa", fyk=500000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "b")["role"] == "derived"
    assert _param(direct, "b")["role"] == "given"
    assert _param(alt, "f_{ck}")["role"] == "derived"
    assert any("0.3 m × 1000 = 300 mm" in s["substituted"] for s in _unit_steps(alt))
    assert any("30000 kPa ÷ 1000 = 30 MPa" in s["substituted"] for s in _unit_steps(alt))


def test_flexure_steel_design_moment_in_newton_metres():
    # Hand golden (BS8110, b=250, d=450, f_cu=25, f_y=460, M_Ed=56.25 kN·m):
    # K = 56.25·10⁶/(250·450²·25) = 0.0444; z = 450·(0.5+√(0.25−0.0444/0.9)) = 426.6 mm;
    # A_s = 56.25·10⁶/(0.87·460·426.6) = 329.6 mm² ≈ 329.8 mm² (module rounding).
    base = dict(code="BS8110", solve_for="steel", b=250, d=450, fck=25, fyk=460)
    inp = RcBeamFlexureInput(**base, M_Ed=56.25)
    direct = run_flexure(inp)
    assert _vals(direct)["A_s_req"] == pytest.approx(329.8, abs=0.5)
    alt = run_flexure(_alt(inp, b=0.25, b_unit="m", d=0.45, d_unit="m", M_Ed=56250, M_Ed_unit="N·m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "M_{Ed}")["role"] == "derived"


# ── struct.rc_beam_shear ─────────────────────────────────────────────────────
def test_shear_links_alt_units():
    # Hand golden (BS8110, b=250, d=450, f_cu=25, f_y=460, A_sl=1000):
    # V_Ed = 60 kN → A_sw/s = 0.2499 mm²/mm (module golden; the demand itself
    # is the hand check: wL/2 = 20·6/2 = 60 kN for the span-load twin run).
    base = dict(code="BS8110", solve_for="links", b=250, d=450, fck=25, fyk=460, Asl=1000)
    inp = RcBeamShearInput(**base, V_Ed=60)
    direct = run_shear(inp)
    assert _vals(direct)["asw_s"] == pytest.approx(0.2499, abs=0.0001)
    alt = run_shear(_alt(inp, b=0.25, b_unit="m", d=0.45, d_unit="m", V_Ed=60000, V_Ed_unit="N",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "V_{Ed}")["role"] == "derived"
    assert any("60000 N ÷ 1000 = 60 kN" in s["substituted"] for s in _unit_steps(alt))


# ── struct.rc_column ─────────────────────────────────────────────────────────
def test_column_moment_alt_units():
    # Hand golden (BS8110, 300×300, f_cu=25, f_y=460, A_s1=1500, N_Ed=1760 kN):
    # the axial load itself is the hand check — tributary G_k=800, Q_k=400
    # combine as 1.4·800 + 1.6·400 = 1760 kN; M_Rd = 46.11 kN·m (module golden).
    base = dict(code="BS8110", solve_for="moment", shape="rectangular", b=300, h=300,
                fck=25, fyk=460, As1=1500)
    inp = RcColumnInput(**base, N_Ed=1760)
    direct = run_column(inp)
    assert _vals(direct)["M_Rd"] == pytest.approx(46.11, abs=0.01)
    alt = run_column(_alt(inp, b=0.3, b_unit="m", h=0.3, h_unit="m", cover=0.04, cover_unit="m",
        N_Ed=1760000, N_Ed_unit="N", fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "N_{Ed}")["role"] == "derived"


# ── struct.rc_section ────────────────────────────────────────────────────────
def test_section_alt_units():
    # Hand goldens (EC2, b=300, h=500, d=450, cover=50, A_s=1470, A_s'=1000,
    # links 163.56 mm² @ 200, f_ck=30, f_yk=500, N_Ed=500):
    # flexure M_Rd = 261.167 kN·m (doubly-reinforced with A_s'=1000 — the
    # singly-reinforced hand calc is in test_flexure_moment_alt_units);
    # column M_Rd = 340.71 kN·m, N_bal = 911.2 kN (column-module goldens).
    base = dict(b=300, h=500, d=450, cover=50, As=1470, As2=1000, Asw=163.56, s=200,
                fck=30, fyk=500, N_Ed=500, M_Ed=0, V_Ed=0)
    inp = RcSectionInput(**base)
    direct = run_section(inp)
    vals = _vals(direct)
    assert vals["flex_M_Rd"] == pytest.approx(261.167, abs=0.05)
    assert vals["col_M_Rd"] == pytest.approx(340.71, abs=0.05)
    alt = run_section(_alt(inp, b=0.3, b_unit="m", h=0.5, h_unit="m", d=0.45, d_unit="m",
        cover=0.05, cover_unit="m", s=0.2, s_unit="m",
        N_Ed=500000, N_Ed_unit="N", fck=30000, fck_unit="kPa", fyk=500000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "b")["role"] == "derived"
    # The conversion step is prefixed with the part label in this module.
    assert any(s.get("formula_id", "").startswith("unit-") for s in alt["steps"])


# ── struct.rc_slab ───────────────────────────────────────────────────────────
def test_slab_moments_direct_alt_units():
    # Hand golden (BS8110, L=4000, d=219, f_cu=25, f_y=460, M_span=25.7, M_sup=0):
    # A_s_req = 308.8 mm²/m (module golden; the moments themselves are the
    # hand check — they are wL²/8 = 12.85·4²/8 = 25.7 kN·m/m from the w_Ed twin).
    base = dict(code="BS8110", solve_for="design", L=4000, d=219, fck=25, fyk=460)
    inp = RcSlabInput(**base, M_span=25.7, M_sup=0)
    direct = run_slab(inp)
    assert _vals(direct)["A_s_req"] == pytest.approx(308.8, abs=0.1)
    alt = run_slab(_alt(inp, L=4, L_unit="m", d=0.219, d_unit="m",
        M_span=25700, M_span_unit="N·m/m", M_sup=0, M_sup_unit="N·m/m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "M_{span}")["role"] == "derived"


def test_slab_w_alt_units_with_punching():
    # Hand golden (BS8110, L=4000, d=219, f_cu=25, f_y=460, w_Ed=12.85 kN/m²):
    # M_Ed = wL²/8 = 12.85·4²/8 = 25.7 kN·m/m → A_s_req = 308.8 mm²/m.
    # N_Ed = 200 kN keeps the punching check passing (v_Ed ≈ 0.23 < v_Rd 0.38 MPa).
    base = dict(code="BS8110", solve_for="design", L=4000, d=219, fck=25, fyk=460,
                N_Ed=200, bc=300)
    inp = RcSlabInput(**base, w_Ed=12.85)
    direct = run_slab(inp)
    assert _vals(direct)["M_Ed"] == pytest.approx(25.7, abs=0.01)
    assert _vals(direct)["A_s_req"] == pytest.approx(308.8, abs=0.1)
    alt = run_slab(_alt(inp, L=4, L_unit="m", d=0.219, d_unit="m", w_Ed=12850, w_Ed_unit="N/m²",
        N_Ed=200000, N_Ed_unit="N", bc=0.3, bc_unit="m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "w_{Ed}")["role"] == "derived"
    assert any("12850 N/m² ÷ 1000 = 12.85 kN/m²" in s["substituted"] for s in _unit_steps(alt))


# ── struct.rc_slab_two_way ───────────────────────────────────────────────────
def test_two_way_alt_units():
    # Hand golden (BS8110 interior panel 4×5 m, d=150, f_cu=25, f_y=460,
    # w_Ed=12.85 kN/m²): A_sx_req = 158.7, A_sy_req = 115.4 mm²/m
    # (Table 3.13/3.14 coefficient moments — the w_Ed twin run gives the same
    # steel as the four-moments-direct run, proven in test_hidden_homework_h6_h13).
    base = dict(edge_condition="interior", lx=4000, ly=5000, d=150, fcu=25, fy=460)
    inp = RcSlabTwoWayInput(**base, w_Ed=12.85)
    direct = run_two_way(inp)
    assert _vals(direct)["A_sx_req"] == pytest.approx(158.7, abs=0.1)
    assert _vals(direct)["A_sy_req"] == pytest.approx(115.4, abs=0.1)
    alt = run_two_way(_alt(inp, lx=4, lx_unit="m", ly=5, ly_unit="m", d=0.15, d_unit="m",
        w_Ed=12850, w_Ed_unit="N/m²", fcu=25000, fcu_unit="kPa", fy=460000, fy_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "l_x")["role"] == "derived"


def test_two_way_mixed_units_still_two_way():
    # Mixed units must not trip the validator: lx=4 m and ly=5000 mm are the
    # same 4×5 m panel (ly/lx = 1.25 ≤ 2.0 canonically; raw 5000/4 would refuse).
    base = dict(edge_condition="interior", d=150, fcu=25, fy=460)
    inp = RcSlabTwoWayInput(**base, lx=4000, ly=5000, w_Ed=12.85)
    direct = run_two_way(inp)
    alt = run_two_way(RcSlabTwoWayInput(**base, lx=4, lx_unit="m", ly=5000, w_Ed=12.85))
    _assert_alt_matches(direct, alt)


def test_two_way_moments_direct_alt_units():
    # Same panel, moments given directly (M_sx_sup=9.046, M_sx_span=6.888,
    # M_sy_sup=6.579, M_sy_span=4.934 kN·m/m) → same steel as the w_Ed run.
    base = dict(edge_condition="interior", lx=4000, ly=5000, d=150, fcu=25, fy=460)
    inp = RcSlabTwoWayInput(
        **base, M_sx_sup=9.046, M_sx_span=6.888, M_sy_sup=6.579, M_sy_span=4.934)
    direct = run_two_way(inp)
    assert _vals(direct)["A_sx_req"] == pytest.approx(158.7, abs=0.1)
    alt = run_two_way(_alt(inp, lx=4, lx_unit="m", ly=5, ly_unit="m", d=0.15, d_unit="m",
        M_sx_sup=9046, M_sx_sup_unit="N·m/m", M_sx_span=6888, M_sx_span_unit="N·m/m",
        M_sy_sup=6579, M_sy_sup_unit="N·m/m", M_sy_span=4934, M_sy_span_unit="N·m/m",
        fcu=25000, fcu_unit="kPa", fy=460000, fy_unit="kPa"))
    _assert_alt_matches(direct, alt)


# ── struct.rc_slab_ddm ───────────────────────────────────────────────────────
def test_ddm_alt_units():
    # Hand golden (ACI DDM, l1=l2=6000, c1=c2=400, q_u=12 kN/m², h=200, d=170,
    # f'_c=25, f_y=420): clear span l_n = max(6000−400, 0.65·6000) = 5600 mm;
    # M_o = q_u·l2·l_n²/8 = 12·6·5.6²/8 = 282.24 kN·m; A_s_req = 2419.3 mm².
    base = dict(l1=6000, l2=6000, c1=400, c2=400, h=200, d=170, fc=25, fy=420)
    inp = RcSlabDdmInput(**base, qu=12)
    direct = run_ddm(inp)
    assert _vals(direct)["M0"] == pytest.approx(282.24, abs=0.01)
    assert _vals(direct)["A_s_req"] == pytest.approx(2419.3, abs=0.1)
    alt = run_ddm(_alt(inp, l1=6, l1_unit="m", l2=6, l2_unit="m", c1=0.4, c1_unit="m",
        c2=0.4, c2_unit="m", h=0.2, h_unit="m", d=0.17, d_unit="m",
        qu=12000, qu_unit="N/m²", fc=25000, fc_unit="kPa", fy=420000, fy_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "q_u")["role"] == "derived"


# ── struct.pad_footing ───────────────────────────────────────────────────────
def test_pad_alt_units():
    # Hand golden (BS8110, N_Ed=1200 kN, q_allow=150 kPa, b_c=300, d=500, h=550,
    # f_cu=25, f_y=460): plan area A = 1200/150 = 8 m² → B = √8 = 2.828 m,
    # provided 2850 mm (rounded up to 50 mm); A_s_req = 715.0 mm².
    base = dict(code="BS8110", solve_for="design", N_Ed=1200, bc=300, d=500, h=550,
                fck=25, fyk=460)
    inp = PadFootingInput(**base, q_allow=150)
    direct = run_pad(inp)
    assert _vals(direct)["A_s_req"] == pytest.approx(715.0, abs=0.1)
    alt = run_pad(_alt(inp, N_Ed=1200000, N_Ed_unit="N", q_allow=0.15, q_allow_unit="MPa",
        bc=0.3, bc_unit="m", d=0.5, d_unit="m", h=0.55, h_unit="m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "N_{Ed}")["role"] == "derived"
    assert _param(alt, "q_{allow}")["role"] == "derived"
    assert any("0.15 MPa × 1000 = 150 kPa" in s["substituted"] for s in _unit_steps(alt))
    # h_c defaults to b_c in the validator and inherits its unit (0.3 m → 300 mm).
    assert _param(alt, "b_c \\times h_c")["value"] == "300 × 300"


# ── struct.strip_footing ─────────────────────────────────────────────────────
def test_strip_alt_units():
    # Hand golden (BS8110, N_Ed=180 kN/m, q_allow=150 kPa, t=200, d=450, h=500,
    # f_cu=25, f_y=460): B = 180/150 = 1.2 m; cantilever a = (1.2−0.2)/2 = 0.5 m;
    # M_face = 150·0.5²/2 = 18.75 kN·m/m; A_s_req = 650.0 mm²/m.
    base = dict(code="BS8110", solve_for="design", N_Ed=180, t=200, d=450, h=500,
                fck=25, fyk=460)
    inp = StripFootingInput(**base, q_allow=150)
    direct = run_strip(inp)
    assert _vals(direct)["B_prov"] == pytest.approx(1200.0, abs=0.01)
    assert _vals(direct)["M_face"] == pytest.approx(18.75, abs=0.01)
    assert _vals(direct)["A_s_req"] == pytest.approx(650.0, abs=0.1)
    alt = run_strip(_alt(inp, N_Ed=180000, N_Ed_unit="N/m", q_allow=0.15, q_allow_unit="MPa",
        t=0.2, t_unit="m", d=0.45, d_unit="m", h=0.5, h_unit="m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "N_{Ed}")["role"] == "derived"
    assert any("180000 N/m ÷ 1000 = 180 kN/m" in s["substituted"] for s in _unit_steps(alt))


# ── struct.raft_foundation ───────────────────────────────────────────────────
def test_raft_alt_units():
    # Hand golden (BS8110, N_total=1800 kN, M_x=2100, M_y=2400 kN·m,
    # q_allow=150 kPa, N_col=700, b_c=400, d=500, h=550, edges 500/500):
    # plan 15×15 m; q_avg = 1800/225 = 8.0 kPa; e_x = 2400/1800 = 1.333 m,
    # e_y = 2100/1800 = 1.167 m; q_max = 8·(1 + 6·1.333/15 + 6·1.167/15) = 16.0 kPa.
    base = dict(code="BS8110", solve_for="design", N_total=1800, M_x=2100, M_y=2400,
                q_allow=150, N_col=700, bc=400, d=500, h=550, fck=25, fyk=460,
                edge_B=500, edge_L=500)
    inp = RaftFoundationInput(**base)
    direct = run_raft(inp)
    assert _vals(direct)["q_avg"] == pytest.approx(8.0, abs=0.01)
    assert _vals(direct)["q_max"] == pytest.approx(16.0, abs=0.01)
    assert _vals(direct)["A_s_req"] == pytest.approx(715.0, abs=0.1)
    alt = run_raft(_alt(inp, N_total=1800000, N_total_unit="N", M_x=2100000, M_x_unit="N·m",
        M_y=2400000, M_y_unit="N·m", q_allow=0.15, q_allow_unit="MPa",
        N_col=700000, N_col_unit="N", bc=0.4, bc_unit="m", d=0.5, d_unit="m",
        h=0.55, h_unit="m", edge_B=0.5, edge_B_unit="m", edge_L=0.5, edge_L_unit="m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "N_{total}")["role"] == "derived"
    assert _param(alt, "M_x")["role"] == "derived"


# ── struct.combined_footing ──────────────────────────────────────────────────
def test_combined_alt_units():
    # Hand golden (BS8110, N1=800, N2=600 kN, s=3000, q_allow=150 kPa,
    # b_c=300, d=500, h=550, f_cu=25, f_y=460): R = 1400 kN;
    # x̄ = 600·3000/1400 = 1285.7 mm from column 1; B_prov = 2350 mm,
    # L_prov = 4050 mm; A_s_long_req = 1759.4 mm².
    base = dict(code="BS8110", solve_for="design", N1=800, N2=600, s=3000,
                bc1=300, bc2=300, d=500, h=550, fck=25, fyk=460)
    inp = CombinedFootingInput(**base, q_allow=150)
    direct = run_comb(inp)
    assert _vals(direct)["B_prov"] == pytest.approx(2350.0, abs=0.01)
    assert _vals(direct)["L_prov"] == pytest.approx(4050.0, abs=0.01)
    assert _vals(direct)["A_s_long_req"] == pytest.approx(1759.4, abs=0.1)
    alt = run_comb(_alt(inp, N1=800000, N1_unit="N", N2=600000, N2_unit="N", s=3, s_unit="m",
        q_allow=0.15, q_allow_unit="MPa", bc1=0.3, bc1_unit="m", bc2=0.3, bc2_unit="m",
        d=0.5, d_unit="m", h=0.55, h_unit="m",
        fck=25000, fck_unit="kPa", fyk=460000, fyk_unit="kPa"))
    _assert_alt_matches(direct, alt)
    assert _param(alt, "N_1")["role"] == "derived"
    assert _param(alt, "s")["role"] == "derived"


# ── caps: alternate-unit values must still fit the canonical bound ──────────
def test_over_cap_alt_units_refused():
    with pytest.raises(ValueError):
        RcBeamFlexureInput(code="EC2", solve_for="moment", b=200, b_unit="m", d=450,
                           As=1470, fck=30, fyk=500)  # 200 m = 200 000 mm > 100 000 mm
    with pytest.raises(ValueError):
        PadFootingInput(code="BS8110", solve_for="design", N_Ed=200000000, N_Ed_unit="N",
                        bc=300, d=500, h=550, fck=25, fyk=460,
                        q_allow=150)  # 200 000 000 N = 200 000 kN > 100 000 kN
    with pytest.raises(ValueError):
        RcSlabInput(code="BS8110", solve_for="design", L=4000, d=219, fck=100000,
                    fck_unit="kPa", fyk=460,
                    M_span=25.7, M_sup=0)  # 100 000 kPa = 100 MPa > 90 MPa
