"""Golden tests for struct.strip_footing (BS 8110 / EC2 / ACI 318).

One scenario runs under all three codes so the codes can be compared side by
side — a 180 kN/m wall line load on a 300 mm wall, allowable pressure
150 kPa, effective depth 350 mm, overall depth 450 mm:

    B_req = 180/150 = 1.200 m = 1200 mm (minimum t + 100 = 400 mm, not governing)
    q = 180/1.200 = 150.00 kPa (utilisation 1.000 — bearing governs)
    l_c = (1200 − 300)/2 = 450 mm
    M = q·l_c²/2 = 150·0.450²/2 = 15.188 kN·m/m
    one-way shear: l_v = 450 − 350 = 100 mm → V = 150·0.100 = 15.0 kN

Per code (all by hand):
* BS 8110 (f_cu = 30, f_y = 460): σ = 0.67·30/1.5 = 13.4 MPa,
  f_yd = 460/1.15 = 400.0 MPa; K = 0.0041 < K′ = 0.1558, z = 0.95d =
  332.5 mm (cap governs), A_s,flex = M/(f_yd·z) = 114.2 mm²/m; minimum
  Table 3.25: 0.13%·1000·450 = 585.0 mm²/m governs → A_s,req = 585.0.
  v_c (Table 3.8): 100A_s/(b_v d) = 0.167, (400/d)^(1/4) = 1.034,
  (30/25)^(1/3) = 1.063 → v_c = 0.3825 MPa → V_Rd = 133.9 kN.
* EC2 (f_ck = 30, f_yk = 500): f_cd = 17.0 MPa, f_yd = 434.783 MPa;
  K = 0.0041 < K′ = 0.1673, z = 332.5 mm (cap governs),
  A_s,flex = 105.1 mm²/m; minimum §9.2.1.1: f_ctm = 2.896 MPa →
  max(0.26·2.896/500, 0.0013)·1000·350 = 527.2 mm²/m governs.
  One-way: k = 1.756, ρ_l = 0.0015 → v_Rd,c = 0.3481, v_min = 0.4461
  governs → V_Rd = 156.1 kN.
* ACI (f'_c = 30, f_y = 420): R_n = 15.188·10⁶/(0.9·1000·350²) =
  0.1378 MPa → ρ = 0.000329 → A_s,flex = 115.1 mm²/m; minimum
  §13.3.3.2: 0.0018·1000·450 = 810.0 mm²/m governs.
  One-way (Table 22.5.5.1 row (c)): ρ_w = 810/(1000·350) = 0.00231 →
  v_c = 0.66·1.0·1.0·0.00231^(1/3)·√30 = 0.4782 MPa → φV_c = 125.5 kN.

In every code the minimum steel governs the flexure steel, and bearing
(1.000) governs the utilisation. There is no punching check: a continuous
strip under a uniform line load has no two-way action.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {"N_Ed": 180.0, "q_allow": 150.0, "t": 300.0, "d": 350.0, "h": 450.0}


def _result(inputs, citation="BS 8110-1:1997, §3.11"):
    # The registry's first load raises ImportError while the sibling
    # raft/combined footing modules have not landed yet (their import lines
    # are already in modules/structural/__init__.py); the registry marks
    # itself loaded first, so a retry reads the modules registered before
    # the missing import — including struct.strip_footing. Once the
    # siblings land the first call succeeds and the retry never runs.
    try:
        module = registry.get("struct.strip_footing")
    except ImportError:
        module = registry.get("struct.strip_footing")
    assert module is not None, "struct.strip_footing should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── BS 8110-1:1997 §3.11 (design mode — the default example) ──────────────────

def test_bs8110_design_matches_hand_calc():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 1200.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 150.0, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 15.188, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 585.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 15.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 133.9, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.0, abs_tol=0.002)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.strip_footing").output_keys
    # The flexure step shows the minimum governing over the bending steel.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 114.2, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 585.0, abs_tol=0.5)
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])
    # Suitability signals: q_allow is a visible given parameter, so the
    # pressure-vs-allowable comparison is in the result payload.
    q_allow_param = next(p for p in out["parameters"] if p["symbol"] == "q_{allow}")
    assert q_allow_param["value"] == "150" and q_allow_param["role"] == "given"
    # Strip-section plot: the cross-section carries the run's own geometry.
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "strip_footing"
    plot = out["plots"][0]
    assert plot["B"] == 1200.0 and plot["t"] == 300.0 and plot["d"] == 350.0
    assert plot["cantilever"] == 450.0 and plot["oneway_inside"] is True
    assert plot["M_face"] == 15.188 and plot["A_s_req"] == 585.0
    # No punching anywhere: no check, no step, and the scope note says so.
    assert not any("punch" in c["name"] for c in out["checks"])
    assert not any("punch" in s["label"].lower() for s in out["steps"])
    assert any("no punching" in a for a in out["assumptions"])


def test_bs8110_checks_pass():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is True
    assert checks["section_ductile"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["oneway_shear_adequate"] is True


def test_worked_calculation_present():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert len(out["steps"]) >= 8, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.strip_footing"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result({**BASE, "fck": 30.0, "fyk": 460.0})["results"] == _result(
        {**BASE, "fck": 30.0, "fyk": 460.0})["results"]


def test_design_minimum_width_governs():
    """A light line load (50 kN/m): B_req = 333 mm, but the strip must
    project 50 mm past the wall each side, so B = t + 100 = 400 mm."""
    out = _result({"N_Ed": 50.0, "q_allow": 150.0, "t": 300.0, "d": 350.0,
                   "h": 450.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 400.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 125.0, abs_tol=0.05)
    assert math.isclose(vals["A_s_req"], 585.0, abs_tol=0.5)


# ── EC2 (BS EN 1992-1-1 / BS EN 1997-1) ───────────────────────────────────────

def test_ec2_design_matches_hand_calc():
    out = _result({**BASE, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 1200.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 150.0, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 15.188, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 527.2, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 15.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 156.1, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.0, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 105.1, abs_tol=0.5)
    assert all("BS EN 1992" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "ACI" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is True
    assert checks["section_ductile"] is True


# ── ACI 318 Chapter 13 ────────────────────────────────────────────────────────

def test_aci_design_matches_hand_calc():
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["B_prov"], 1200.0, abs_tol=0.5)
    assert math.isclose(vals["q_applied"], 150.0, abs_tol=0.05)
    assert math.isclose(vals["M_face"], 15.188, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 810.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 15.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 125.5, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.0, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required bottom steel"))
    assert math.isclose(steel_step["value"], 115.1, abs_tol=0.5)
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "BS EN" not in a and "EC2" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["tension_controlled"] is True
    assert checks["oneway_shear_adequate"] is True


def test_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa. At f_y = 500 MPa, ρ_min = 0.001512, so
    A_s,min = 0.001512·1000·450 = 680.4 mm²/m (the old flat 0.0018 gave
    810.0, 19.0% high). The flexure steel (96.7 at f_y = 500) is lower,
    so the minimum still governs A_s,req."""
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 500.0},
                  citation="ACI 318-19, Ch. 13")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 680.4, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum bottom steel"))
    assert math.isclose(min_step["value"], 680.4, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in min_step["substituted"]


# ── Longitudinal (distribution) steel along the strip (audit G2) ───────────
# Golden strip (B = 1200, d = 350, h = 450), per metre run:
#   BS 8110 Table 3.25: 0.13%·1000·450 = 585.0 mm²/m (same rate as the
#     transverse minimum — the same gross area)
#   EC2 §9.3.1.1(2): 20% of the principal steel = 0.20·527.2 = 105.4 mm²/m
#   ACI Table 24.4.3.2: 0.0018·1000·450 = 810.0 mm²/m at f_y = 420;
#     0.001512·1000·450 = 680.4 mm²/m at f_y = 500 (same rate as W2)

def test_longitudinal_steel_matches_hand_calc_all_codes():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert math.isclose(_vals(out)["As_long"], 585.0, abs_tol=0.5)
    out = _result({**BASE, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §6.4")
    assert math.isclose(_vals(out)["As_long"], 105.4, abs_tol=0.5)
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 13")
    assert math.isclose(_vals(out)["As_long"], 810.0, abs_tol=0.5)
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 500.0},
                  citation="ACI 318-19, Ch. 13")
    assert math.isclose(_vals(out)["As_long"], 680.4, abs_tol=0.5)
    long_step = next(s for s in out["steps"] if s["label"].startswith("Longitudinal"))
    assert math.isclose(long_step["value"], 680.4, abs_tol=0.5)


def test_longitudinal_steel_check_mode():
    check = {**BASE, "solve_for": "check", "B": 1200.0, "fck": 30.0,
             "fyk": 460.0, "As_prov": 585.0}
    # Provided longitudinal steel given and adequate: checked and passed.
    out = _result({**check, "As_prov_long": 585.0})
    assert out["status"] == "ok"
    assert {c["name"]: c["passed"] for c in out["checks"]}["longitudinal_steel_adequate"] is True
    # Provided longitudinal steel short: flagged, not silently passed.
    out = _result({**check, "As_prov_long": 400.0})
    assert out["status"] == "anomaly"
    assert {c["name"]: c["passed"] for c in out["checks"]}["longitudinal_steel_adequate"] is False
    # Not given: the required value is stated, the run stays ok.
    out = _result(check)
    assert out["status"] == "ok"
    assert not any(c["name"] == "longitudinal_steel_adequate" for c in out["checks"])
    assert any("longitudinal steel provided" in lim for lim in out["limitations"])


def test_longitudinal_steel_not_evaluated_without_h():
    out = _result({"N_Ed": 180.0, "q_allow": 150.0, "t": 300.0, "d": 350.0,
                   "fck": 30.0, "fyk": 460.0})
    assert _vals(out)["As_long"] == 0.0
    assert any("longitudinal" in lim for lim in out["limitations"])


# ── Check mode (given width + provided steel per metre) ───────────────────────

def test_check_mode_adequate_strip_passes():
    """The designed BS 8110 strip, checked with 700 mm²/m provided:
    steel utilisation 585/700 = 0.836; one-way V_Rd = 142.1 kN (v_c on
    the provided steel) — bearing still governs."""
    out = _result({
        "solve_for": "check", **BASE, "B": 1200.0,
        "As_prov": 700.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 585.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 142.1, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.0, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is True
    assert checks["bearing_adequate"] is True


def test_check_mode_steel_short_is_flagged():
    """Only 500 mm²/m provided against 585 mm²/m required — steel
    utilisation 585/500 = 1.17, anomaly on the steel check alone."""
    out = _result({
        "solve_for": "check", **BASE, "B": 1200.0,
        "As_prov": 500.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["utilisation"], 1.17, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["steel_adequate"] is False
    assert checks["bearing_adequate"] is True


def test_check_mode_bearing_failure_is_flagged():
    """A 1000 mm strip under the same line load: q = 180 kPa against
    150 kPa allowable — utilisation 1.2, anomaly, never a silent pass.
    (Here l_c = d exactly, so the one-way shear section sits on the
    footing edge and V_Ed is 0 — the bearing failure is the story.)"""
    out = _result({
        "solve_for": "check", **BASE, "B": 1000.0,
        "As_prov": 700.0, "fck": 30.0, "fyk": 460.0,
    })
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["q_applied"], 180.0, abs_tol=0.05)
    assert math.isclose(vals["utilisation"], 1.2, abs_tol=0.01)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_adequate"] is False


def test_oneway_section_outside_footing_is_zero():
    """An 800 mm strip with d = 350 mm: the cantilever past the face is
    only (800 − 300)/2 = 250 mm, so the section at d from the face falls
    outside the footing (l_v = −100 mm) — zero one-way shear, never a
    negative or fabricated value."""
    out = _result({
        "solve_for": "check", "N_Ed": 180.0, "q_allow": 250.0, "B": 800.0,
        "t": 300.0, "d": 350.0, "h": 450.0, "fck": 30.0, "fyk": 460.0,
        "As_prov": 700.0,
    })
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["V_Ed"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["V_Rd"], 0.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.9, abs_tol=0.002)
    # No one-way check is asserted when the section is outside the footing.
    assert "oneway_shear_adequate" not in {c["name"] for c in out["checks"]}
    shear_step = next(s for s in out["steps"] if s["label"].startswith("One-way"))
    assert math.isclose(shear_step["value"], 0.0, abs_tol=0.01)
    assert "outside the footing" in shear_step["substituted"]


# ── Honest failures (never fabricate a number) ────────────────────────────────

def test_design_over_balanced_is_flagged():
    """N = 600 kN/m on d = 150 mm: K = 0.3803 > K′ = 0.1558 — the section
    cannot be sized (a strip footing is not doubly reinforced). Anomaly with
    no results, not a fabricated design."""
    out = _result({"N_Ed": 600.0, "q_allow": 150.0, "t": 300.0, "d": 150.0,
                   "h": 200.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("K" in lim and "0.1558" in lim for lim in out.get("limitations", []))
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_adequate"] is False


def test_rejects_invalid_inputs():
    module = registry.get("struct.strip_footing")
    # Design mode must not also be given a strip width.
    bad = module.run({"N_Ed": 180.0, "q_allow": 150.0, "B": 1200.0,
                      "t": 300.0, "d": 350.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs the provided steel.
    bad = module.run({"solve_for": "check", "N_Ed": 180.0, "q_allow": 150.0,
                      "B": 1200.0, "t": 300.0, "d": 350.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # The strip must project beyond the wall (B > t).
    bad = module.run({"solve_for": "check", "N_Ed": 180.0, "q_allow": 150.0,
                      "B": 300.0, "t": 300.0, "d": 350.0, "As_prov": 700.0,
                      "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Negative line load.
    bad = module.run({"N_Ed": -180.0, "q_allow": 150.0, "t": 300.0,
                      "d": 350.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 check cannot run: the design still succeeds
    on the flexure steel (114.2 mm²/m), but a limitation says why the
    minimum was not evaluated — the engine must not invent A_s,min."""
    out = _result({"N_Ed": 180.0, "q_allow": 150.0, "t": 300.0, "d": 350.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 114.2, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 77.7, abs_tol=0.5)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


def test_bs8110_min_steel_untabulated_grade():
    """f_y = 500 is not a Table 3.25 grade (250/460 only): the minimum check
    is skipped with a limitation, while the design still succeeds."""
    out = _result({**BASE, "fck": 30.0, "fyk": 500.0})
    assert out["status"] == "ok"
    assert any("Table 3.25" in lim and "250 and 460" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}
