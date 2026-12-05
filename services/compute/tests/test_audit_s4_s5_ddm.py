"""Tests for the S4 + S5 audit fixes and the Phase 1 stated-conditions pass
on struct.rc_slab_ddm (ACI 318-19 Direct Design Method).

S4 (audit): punching used only 0.33√f'c, omitting the other two Table
22.6.5.2 expressions and λ_s. Correct: v_c = min(0.33·λ_s·λ√f'c,
0.17(1+2/β)·λ_s·λ√f'c, 0.083(2+α_s·d/b_o)·λ_s·λ√f'c), smallest governs,
λ_s = √(2/(1+d/254)) ≤ 1.0 (d in mm), α_s = 40 (interior column).

S5 (audit): beam shear labelled Table 22.5.5.1(c) but implemented row (a)
0.17√f'c. Correct (no shear reinforcement): row (c),
v_c = min(0.66·λ_s·λ·ρ_w^(1/3), 0.42)·√f'c, ρ_w capped at 0.02, with ρ_w
from this run's flexural steel — the total required steel across the full
strip width at the most heavily reinforced strip location, over b_w·d.

Every golden below is an independent hand calc (see the comments), never
the engine's own output. The Phase 1 part asserts both sides of each new
stated-conditions branch in step text.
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


def _step(res, formula_id):
    return next(s for s in res["steps"] if s["formula_id"] == formula_id)


# Golden A — SkyCiv example, longitudinal (see test_rc_slab_ddm.py).
GOLDEN_A = dict(
    l1=6000.0, l2=4000.0, c1=500.0, c2=500.0, qu=12.56, D=7.8, L=2.0,
    spans_1=3, spans_2=3, h=200.0, d=170.0, fc=25.0, fy=420.0,
)


# ── S4: punching, three expressions × λ_s ───────────────────────────────────

def test_punching_lambda_s_below_one_d400():
    # d = 400 mm → λ_s = √(2/(1+400/254)) = 0.8813 (audit check case).
    # b_0 = 2((500+400)+(500+400)) = 3600 mm; β = 1; α_s = 40.
    # v_c terms (√f'c = 5): 1.6500 / 2.5500 / 2.6744 → (a) governs;
    # v_c = 0.8813·1.65 = 1.4542 MPa;
    # φV_c = 0.75·1.4542·3600·400/10³ = 1570.55 kN (old single-expression
    # value would have been 0.75·1.65·3600·400/10³ = 1782.00 kN).
    res = _run(**{**GOLDEN_A, "h": 450.0, "d": 400.0})
    assert res["status"] == "ok"
    assert _vals(res)["Vp_Rd"] == pytest.approx(1570.55, abs=0.5)
    assert _vals(res)["Vp_Ed"] == pytest.approx(291.27, abs=0.05)
    punch = _step(res, "slab_ddm_punching")
    assert "λ_s = 0.881 — below 1.0, so the size effect reduces v_c" in punch["substituted"]
    assert "min(1.6500, 2.5500, 2.6744)·0.881 = 1.4542 MPa" in punch["substituted"]
    assert "the 0.33√f'_c expression governs" in punch["substituted"]


def test_punching_lambda_s_at_cap():
    # d = 170 mm → raw λ_s = √(2/(1+170/254)) = 1.0946, capped at 1.0.
    res = _run(**GOLDEN_A)
    assert res["status"] == "ok"
    punch = _step(res, "slab_ddm_punching")
    assert "λ_s = 1.000 — at its 1.0 cap, so the size effect does not reduce v_c" in punch["substituted"]


def test_punching_expression_b_governs_beta_3():
    # β = 1500/500 = 3 → expression (b) = 0.17(1+2/3)·√25 = 1.4167 MPa
    # (audit check case: 0.283 vs 0.33). b_0 = 2((1500+170)+(500+170))
    # = 4680 mm; (c) = 0.083(2+40·170/4680)·5 = 1.4330; (a) = 1.65.
    # v_c = 1.000·1.4167 = 1.4167 MPa;
    # φV_c = 0.75·1.4167·4680·170/10³ = 845.33 kN.
    res = _run(**{**GOLDEN_A, "c1": 1500.0})
    assert res["status"] == "ok"
    assert _vals(res)["Vp_Rd"] == pytest.approx(845.33, abs=0.5)
    punch = _step(res, "slab_ddm_punching")
    assert "β = 1500/500 = 3.000" in punch["substituted"]
    assert "min(1.6500, 1.4167, 1.4330)·1.000 = 1.4167 MPa" in punch["substituted"]
    assert "the 0.17(1+2/β) expression governs" in punch["substituted"]


def test_punching_expression_c_governs():
    # Large square columns, small d: b_0 = 2((800+150)+(800+150)) = 3800 mm.
    # (c) = 0.083(2+40·150/3800)·√25 = 1.4853 MPa < (a) 1.65 < (b) 2.55.
    # v_c = 1.000·1.4853 = 1.4853 MPa;
    # φV_c = 0.75·1.4853·3800·150/10³ = 634.95 kN.
    res = _run(**{**GOLDEN_A, "c1": 800.0, "c2": 800.0, "d": 150.0})
    assert res["status"] == "ok"
    assert _vals(res)["Vp_Rd"] == pytest.approx(634.95, abs=0.5)
    punch = _step(res, "slab_ddm_punching")
    assert "α_s = 40 (interior column)" in punch["substituted"]
    assert "min(1.6500, 2.5500, 1.4853)·1.000 = 1.4853 MPa" in punch["substituted"]
    assert "the 0.083(2+α_s d/b_o) expression governs" in punch["substituted"]


def test_punching_expression_a_governs_square_column():
    # Golden A: β = 1, d = 170 → (a) 1.65 < (c) 1.8830 < (b) 2.55, λ_s = 1.0.
    # φV_c = 0.75·1.65·2680·170/10³ = 563.80 kN — unchanged from the old
    # golden, because the old single expression happened to be the
    # governing one here.
    res = _run(**GOLDEN_A)
    assert res["status"] == "ok"
    assert _vals(res)["Vp_Rd"] == pytest.approx(563.81, abs=0.5)
    punch = _step(res, "slab_ddm_punching")
    assert "min(1.6500, 2.5500, 1.8830)·1.000 = 1.6500 MPa" in punch["substituted"]
    assert "the 0.33√f'_c expression governs" in punch["substituted"]


# ── S5: beam shear, Table 22.5.5.1 row (c) ──────────────────────────────────

def test_beam_shear_row_c_not_row_a():
    # Golden A, l_1 direction governs. ρ_w from this run's steel: the
    # interior-negative location carries the greatest total, 2349.2 mm²
    # (1629.2 column + 720.0 middle); ρ_w = 2349.2/(4000·170) = 0.003455.
    # λ_s = 1.0 (d = 170). v_c = 0.66·1·0.003455^(1/3)·√25 = 0.4989 MPa,
    # below the 0.42√f'c = 2.10 MPa cap; φV_c = 0.75·0.4989·4000·170/10³
    # = 254.42 kN. The old row-(a) value was 433.50 kN (+70% overstatement).
    res = _run(**GOLDEN_A)
    assert res["status"] == "ok"
    assert _vals(res)["V_Rd"] == pytest.approx(254.42, abs=0.5)
    assert abs(_vals(res)["V_Rd"] - 433.50) > 50.0  # not the old row-(a) value
    beam = _step(res, "slab_ddm_beam_shear")
    assert "row (c) applies (row (a) applies only with A_v ≥ A_v,min)" in beam["substituted"]
    assert "ρ_w = 0.0035 — below the cap of 0.02, so the cap does not bite" in beam["substituted"]
    assert "v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.4989 MPa — below the 0.42√f'_c cap of 2.1000 MPa, so the cap does not bite" in beam["substituted"]
    assert "λ_s = 1.000 — at its 1.0 cap, so the size effect does not reduce v_c" in beam["substituted"]
    assert "governing: l_1 direction" in beam["substituted"]
    assert "interior negative (end span) location carries the greatest total required steel, 2349.2 mm²" in beam["substituted"]


def test_beam_shear_row_c_transverse_golden():
    # Golden B (directions swapped): l_2 direction governs.
    # ρ_w = 2410.1/(4000·170) = 0.003544; v_c = 0.66·0.003544^(1/3)·5
    # = 0.5031 MPa; φV_c = 0.75·0.5031·4000·170/10³ = 256.60 kN
    # (old row-(a) value 433.50 kN).
    res = _run(**{**GOLDEN_A, "l1": 4000.0, "l2": 6000.0})
    assert res["status"] == "ok"
    assert _vals(res)["V_Rd"] == pytest.approx(256.60, abs=0.5)
    assert "governing: l_2 direction" in _step(res, "slab_ddm_beam_shear")["substituted"]


def test_beam_shear_rho_w_cap_bites():
    # f'c = 70, f_y = 280, q_u = 55: total steel at the interior-negative
    # location is 14519.8 mm²; raw ρ_w = 14519.8/(4000·170) = 0.021353,
    # above the 0.02 cap, so 0.0200 is used. v_c = 0.66·1·0.02^(1/3)·√70
    # = 1.4989 MPa; φV_c = 0.75·1.4989·4000·170/10³ = 764.43 kN.
    # (Punching fails in this run, U = 1.373 — the run is an anomaly, but
    # the beam-shear step is still computed and stated.)
    res = _run(**{**GOLDEN_A, "fc": 70.0, "fy": 280.0, "qu": 55.0})
    assert res["status"] == "anomaly"
    assert _vals(res)["V_Rd"] == pytest.approx(764.43, abs=0.5)
    beam = _step(res, "slab_ddm_beam_shear")
    assert "ρ_w = 0.0214 — above the cap of 0.02, so 0.0200 is used" in beam["substituted"]


# ── Phase 1 stated-conditions: both sides of each branch ─────────────────────

def test_beta1_branches():
    low = _run(**GOLDEN_A)  # f'c = 25 ≤ 28
    assert "f'_c ≤ 28 MPa, so β₁ stays at 0.85 (the low-strength branch)" in _step(low, "aci_beta1")["substituted"]
    assert _step(low, "aci_beta1")["value"] == pytest.approx(0.85, abs=0.0001)
    high = _run(**{**GOLDEN_A, "fc": 35.0})  # above 28: 0.85 − 0.05·(7/7) = 0.80
    assert "f'_c is above 28 MPa, so β₁ reduces by 0.05 per 7 MPa above 28, floored at 0.65" in _step(high, "aci_beta1")["substituted"]
    assert _step(high, "aci_beta1")["value"] == pytest.approx(0.80, abs=0.0001)


def test_ln_floor_branches():
    bound = _run(**{**GOLDEN_A, "c1": 3000.0})
    assert "floored at 0.65·l_1 = 3900 mm" in _step(bound, "slab_ddm_m0")["substituted"]
    free = _run(**GOLDEN_A)
    assert "5500 mm ≥ 0.65·l_1 = 3900 mm, so the 0.65·l_1 floor does not bind" in _step(free, "slab_ddm_m0")["substituted"]


def test_thickness_125_branches():
    # Short spans: l_n,long = 2700 → 2700/30 = 90.0 < 125, so the 125 mm
    # absolute minimum governs and h_min = 125.0 mm.
    short = _run(**{**GOLDEN_A, "l1": 3000.0, "l2": 2500.0, "c1": 300.0, "c2": 300.0})
    assert short["status"] == "ok"
    assert _vals(short)["h_min"] == pytest.approx(125.0, abs=0.1)
    assert "the 125 mm absolute minimum (§8.3.1.1(a)) governs" in _step(short, "slab_ddm_thickness")["substituted"]
    assert "h ≥ h_min, so the thickness is adequate" in _step(short, "slab_ddm_thickness")["substituted"]
    # Golden A: 5500/30 = 183.3 > 125, so the span/divisor term governs.
    long = _run(**GOLDEN_A)
    assert _vals(long)["h_min"] == pytest.approx(183.3, abs=0.1)
    assert "the span/divisor term governs; the 125 mm absolute minimum (§8.3.1.1(a)) does not bind" in _step(long, "slab_ddm_thickness")["substituted"]


def test_thickness_fails_branch():
    thin = _run(**{**GOLDEN_A, "h": 150.0, "d": 120.0})
    assert thin["status"] == "anomaly"
    assert "h < h_min, so the thickness fails" in _step(thin, "slab_ddm_thickness")["substituted"]


def test_steel_governing_source_branches():
    # Golden A: governing steel is flexure (1629.2 > minimum 720.0).
    a = _run(**GOLDEN_A)
    steel_a = _step(a, "slab_ddm_steel")["substituted"]
    assert "flexure governs" in steel_a
    assert "Lowest ε_t" in steel_a and "≥ 0.005, so the section is tension-controlled" in steel_a
    # Golden B: governing steel is the middle-strip §8.6.1.1 minimum
    # (0.0018·4000·200 = 1440.0 mm²).
    b = _run(**{**GOLDEN_A, "l1": 4000.0, "l2": 6000.0})
    assert "the §8.6.1.1 minimum governs" in _step(b, "slab_ddm_steel")["substituted"]


def test_limits_step_states_all_met():
    res = _run(**GOLDEN_A)
    assert "Each limit is met — spans 3 × 3 ≥ 3" in _step(res, "slab_ddm_limits")["substituted"]


def test_utilisation_outcome_branches():
    ok = _run(**GOLDEN_A)
    assert "utilisation ≤ 1.0, so the slab is adequate on every check" in _step(ok, "slab_ddm_utilisation")["substituted"]
    # f'c = 70, f_y = 280, q_u = 55: punching utilisation 1.373 governs.
    bad = _run(**{**GOLDEN_A, "fc": 70.0, "fy": 280.0, "qu": 55.0})
    assert "governing: punching shear (1.373)" in _step(bad, "slab_ddm_utilisation")["substituted"]
    assert "utilisation exceeds 1.0, so the governing check fails" in _step(bad, "slab_ddm_utilisation")["substituted"]


def test_lambda_s_formula_matches_mm_definition():
    # λ_s = √(2/(1+d/254)) ≤ 1.0 with d in mm, per the task statement —
    # spot-check the audit's own case d = 400 → 0.881, independently of
    # the module's inch-based conversion (identical: d/25.4/10 = d/254).
    assert math.sqrt(2.0 / (1.0 + 400.0 / 254.0)) == pytest.approx(0.8813, abs=0.0005)
    assert math.sqrt(2.0 / (1.0 + 170.0 / 254.0)) > 1.0  # so the cap binds at d = 170
