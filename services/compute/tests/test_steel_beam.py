"""Golden tests for struct.steel_beam (BS 5950-1 / EC3 / AISC 360).

One scenario runs under all three codes so the codes can be compared side
by side — a UB 457×191×67 (published properties, BS 4-1 / Blue Book),
simply supported, span 6000 mm, unrestrained length 6000 mm, total design
load 30 kN/m (including self-weight), service load 20 kN/m:

    M_Ed = wL²/8 = 30·6²/8 = 135.000 kN·m;  V_Ed = wL/2 = 90.0 kN

Section: D = 453.4, b_f = 189.9, t_f = 12.7, t_w = 8.5, r = 10.2,
d = 407.6 mm, A = 85.5 cm², I_x = 29380 cm⁴, I_y = 1452 cm⁴,
Z_x = 1296 cm³, S_x = 1471 cm³, r_y = 4.12 cm, J = 37.1 cm⁴,
C_w = 0.705 dm⁶.

Per code (all by hand):
* BS 5950-1 (S275, p_y = 275): class 1 (flange b/T = 7.14 < 9;
  web d/t = 47.95 < 80). P_v = 0.6·275·(8.5·453.4)/10³ = 635.9 kN;
  low shear (90 < 381.5). M_c = 275·1471·10³/10⁶ = 404.5 kN·m
  (cap 1.2·p_y·Z = 427.7). LTB: λ = 6000/41.2 = 145.63, x = D/T =
  35.70, v = [1 + 0.05·(145.63/35.70)²]^(−1/4) = 0.8595, λ_LT =
  0.9·0.8595·145.63 = 112.7; p_E = π²·205000/112.7² = 159.4 MPa,
  η_LT = 7.0·(112.7 − 34.3)/1000 = 0.5484, φ_LT = 260.9 → p_b =
  105.2 MPa (Annex B.2.1 Perry–Robertson, validated against Table 16:
  p_y = 275 → λ_LT = 40 gives p_b = 262, λ_LT = 100 gives p_b = 125).
  M_b = 105.2·1471·10³/10⁶ = 154.8 kN·m; m_LT = 0.925 (Table 18
  general case) → M_b/m_LT = 167.3 kN·m (LTB utilisation 0.807,
  governing). δ = 5/384·20·6000⁴/(205000·29380·10⁴) = 5.604 mm
  (utilisation 0.336). S_req = 135·10⁶/275 = 490909 mm³;
  I_req = 5/384·20·6000³·360/205000 = 98.78·10⁶ mm⁴.
* EC3 (S275, f_y = 275): class 1 (flange c/t_f = 6.34 < 9ε = 8.32;
  web c/t_w = 47.95 < 72ε = 66.56). M_c,Rd = 1471·10³·275/10⁶ =
  404.5 kN·m. A_v = 8550 − 2·189.9·12.7 + (8.5 + 2·10.2)·12.7 =
  4094 mm² → V_pl,Rd = 4094·(275/√3)/10³ = 649.9 kN (no M
  reduction; h_w/t_w = 50.35 < 66.56, no shear buckling). M_cr by
  NCCI SN003a (C₁ = 1.13, C₂ = 0.45, z_g = +D/2, G = E/2.6):
  M_cr = 194.5 kN·m; λ_LT = √(1471·10³·275/194.5·10⁶) = 1.4422;
  h/b = 2.388 → curve c (UK NA Table NA.1, α_LT = 0.49);
  Φ_LT = 1.53530, χ_LT = 0.48500; f = 0.99474 (k_c = 0.94);
  χ_LT,mod = 0.48079 (capped at 1/λ_LT²) → M_b,Rd = 194.5 kN·m
  (LTB utilisation 0.694, governing). δ = 5.470 mm (0.328).
  S_req = 490909 mm³; I_req = 96.43·10⁶ mm⁴.
  NOTE: an earlier hand calc gave M_cr = 205.2 kN·m by subtracting
  C₂·z_g WITHOUT the leading C₁ factor; the SN003a formula has the
  subtraction inside the braces, so it carries C₁ — the engine value
  194.5 kN·m is the correct one (verified against the SN003a text).
* AISC 360 (A992, F_y = 345): compact flange (λ_f = 7.476 <
  λ_pf = 9.149) and web (λ_w = 47.95 < λ_pw = 90.53). M_p =
  345·1471·10³/10⁶ = 507.5 kN·m; M_y = 447.1 kN·m. L_p =
  1.76·41.2·√(200000/345) = 1745.9 mm; r_ts = 49.69 mm;
  L_r = 4982.3 mm; L_b = 6000 > L_r → elastic LTB (F2-3):
  C_b = 1.136, F_cr = 202.8 MPa, M_n = 262.9 kN·m,
  φ_b·M_n = 236.6 kN·m (utilisation 0.571, governing).
  V_n = 0.6·345·(453.4·8.5)·1.0/10³ = 797.8 kN, φ_v·V_n = 718.0 kN.
  δ = 5.744 mm (0.345). Z_req = 135·10⁶/(0.90·345) = 434783 mm³;
  I_req = 101.25·10⁶ mm⁴.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core import registry
from omniciv_compute.schemas.structural.steel_beam import SteelBeamInput

# UB 457×191×67, published properties (BS 4-1 / Blue Book).
SECTION = {
    "D": 453.4, "bf": 189.9, "tf": 12.7, "tw": 8.5, "r": 10.2,
    "A": 8550.0, "Ix": 29380e4, "Iy": 1452e4, "Zx": 1296e3,
    "Sx": 1471e3, "ry": 41.2, "J": 37.1e4, "Cw": 0.705e12,
}
BASE = {"solve_for": "check", "support": "simply_supported",
        "L": 6000.0, "w_Ed": 30.0, "w_SLS": 20.0, **SECTION}


def _result(inputs, citation="BS 5950-1:2000, §4.2/§4.3.6"):
    module = registry.get("struct.steel_beam")
    assert module is not None, "struct.steel_beam should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── BS 5950-1:2000 §4.2/§4.3.6 ───────────────────────────────────────────────

def test_bs5950_check_matches_hand_calc():
    out = _result({**BASE, "code": "BS5950", "fy": 275.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 135.0, abs_tol=0.01)
    assert math.isclose(vals["V_Ed"], 90.0, abs_tol=0.01)
    assert math.isclose(vals["M_Rd"], 404.5, abs_tol=0.5)
    assert math.isclose(vals["M_b_Rd"], 167.3, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 635.9, abs_tol=0.5)
    assert math.isclose(vals["S_req"], 490909.0, abs_tol=500)
    assert math.isclose(vals["I_req"], 98.78e6, abs_tol=0.05e6)
    assert math.isclose(vals["delta"], 5.604, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.807, abs_tol=0.002)
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.steel_beam").output_keys
    # The LTB step shows the Perry–Robertson p_b and the m_LT division.
    ltb = next(s for s in out["steps"] if s["formula_id"] == "sb_bs5950_ltb")
    assert math.isclose(ltb["value"], 167.3, abs_tol=0.5)
    assert "112.7" in ltb["substituted"] and "0.925" in ltb["substituted"]
    mc = next(s for s in out["steps"] if s["formula_id"] == "sb_bs5950_mc")
    assert math.isclose(mc["value"], 404.5, abs_tol=0.5)
    # With the BS 5950 citation passed, every step cites BS 5950.
    assert all("BS 5950" in s["citation"] for s in out["steps"])


def test_bs5950_checks_pass():
    out = _result({**BASE, "code": "BS5950", "fy": 275.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_class_ok"] is True
    assert checks["shear_buckling_ok"] is True
    assert checks["flexure_adequate"] is True
    assert checks["ltb_adequate"] is True
    assert checks["shear_adequate"] is True
    assert checks["deflection_adequate"] is True


def test_bs5950_shear_buckling_threshold_is_eps_adjusted():
    """S14 (audit): BS 5950-1 §4.2.3/§4.4.5 gates the web on d/t ≤ 70ε
    (rolled) / 62ε (welded), ε = √(275/p_y) — not a plain 70.0.
    S355 (ε = √(275/355) = 0.88014): rolled limit 61.61, welded 54.57.
    The UB web with t_w = 6.8 mm has d = 407.6 mm, d/t = 59.94 — between
    the two limits, so the SAME section passes rolled and fails welded,
    honestly (status anomaly, no results, the check names the threshold).
    At S275 (ε = 1) the limits are 70 / 62: d/t = 65.0 (t_w = 6.27 mm)
    passes rolled and fails welded too. section_type defaults to rolled."""
    s355 = {**BASE, "code": "BS5950", "fy": 355.0, "tw": 6.8}
    rolled = _result({**s355, "section_type": "rolled"})
    assert rolled["status"] == "ok"
    assert _vals(rolled)["M_Rd"] == 522.2
    sb_check = next(c for c in rolled["checks"] if c["name"] == "shear_buckling_ok")
    assert sb_check["passed"] is True
    assert "61.6" in sb_check["detail"] and "70ε" in sb_check["detail"]

    welded = _result({**s355, "section_type": "welded"})
    assert welded["status"] == "anomaly"
    assert welded["results"] == []
    sb_check = next(c for c in welded["checks"] if c["name"] == "shear_buckling_ok")
    assert sb_check["passed"] is False
    assert "54.6" in sb_check["detail"] and "62ε" in sb_check["detail"]
    assert any("54.6" in lim and "welded" in lim for lim in welded["limitations"])

    s275 = {**BASE, "code": "BS5950", "fy": 275.0, "tw": 6.27}
    assert _result({**s275, "section_type": "rolled"})["status"] == "ok"
    assert _result({**s275, "section_type": "welded"})["status"] == "anomaly"
    # section_type defaults to rolled: the S355 web passes with no input.
    assert _result(s355)["status"] == "ok"


# ── EC3 (BS EN 1993-1-1) §§6.2/6.3.2 ─────────────────────────────────────────

def test_ec3_check_matches_hand_calc():
    out = _result({**BASE, "code": "EC3", "fy": 275.0},
                  citation="BS EN 1993-1-1:2005, §§6.2/6.3.2")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 135.0, abs_tol=0.01)
    assert math.isclose(vals["V_Ed"], 90.0, abs_tol=0.01)
    assert math.isclose(vals["M_Rd"], 404.5, abs_tol=0.5)
    assert math.isclose(vals["M_b_Rd"], 194.5, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 649.9, abs_tol=0.5)
    assert math.isclose(vals["S_req"], 490909.0, abs_tol=500)
    assert math.isclose(vals["I_req"], 96.43e6, abs_tol=0.05e6)
    assert math.isclose(vals["delta"], 5.470, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.694, abs_tol=0.002)
    ltb = next(s for s in out["steps"] if s["formula_id"] == "sb_ec3_ltb")
    assert math.isclose(ltb["value"], 194.5, abs_tol=0.5)
    assert "1.4422" in ltb["substituted"] and "curve c" in ltb["substituted"]
    assert "0.48500" in ltb["substituted"]  # χ_LT from the curve, uncapped
    assert all("1993" in s["citation"] for s in out["steps"])


# ── AISC 360 Ch. F/G ─────────────────────────────────────────────────────────

def test_aisc_check_matches_hand_calc():
    out = _result({**BASE, "code": "AISC", "fy": 345.0},
                  citation="AISC 360, Ch. F/G")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 135.0, abs_tol=0.01)
    assert math.isclose(vals["V_Ed"], 90.0, abs_tol=0.01)
    assert math.isclose(vals["M_Rd"], 236.6, abs_tol=0.5)
    assert math.isclose(vals["M_b_Rd"], 236.6, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 718.0, abs_tol=0.5)
    assert math.isclose(vals["S_req"], 434783.0, abs_tol=500)
    assert math.isclose(vals["I_req"], 101.25e6, abs_tol=0.05e6)
    assert math.isclose(vals["delta"], 5.744, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.571, abs_tol=0.002)
    ltb = next(s for s in out["steps"] if s["formula_id"] == "sb_aisc_ltb")
    assert "4982.3" in ltb["substituted"] and "202.8" in ltb["substituted"]
    assert all("AISC" in s["citation"] for s in out["steps"])


def test_aisc_noncompact_flange_f3_governs():
    # Wider flange (b_f = 360) makes λ_f = 14.17 noncompact (λ_pf = 9.149,
    # λ_rf = 24.077) while the web stays compact. Restrained, so LTB does
    # not govern and F3-1 decides: M_n,FLB = 1.136·[507.5 − (507.5 −
    # 313.0)·(14.17 − 9.149)/(24.077 − 9.149)] = 502.3 kN·m →
    # φ_b·M_n = 452.1 kN·m; the LTB value alone is φ_b·M_p = 456.7 kN·m.
    out = _result({**BASE, "code": "AISC", "fy": 345.0, "bf": 360.0,
                   "restrained": True}, citation="AISC 360, Ch. F/G")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Rd"], 452.1, abs_tol=0.5)
    assert math.isclose(vals["M_b_Rd"], 456.7, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.345, abs_tol=0.002)


# ── Honest failures ──────────────────────────────────────────────────────────

def test_over_demand_reports_anomaly_not_a_number():
    # Double the load: M_Ed = 270 kN·m beats M_b,Rd = 167.3 kN·m — the
    # beam cannot carry it, so the run is an anomaly with the failed
    # check named, not a fabricated capacity.
    out = _result({**BASE, "code": "BS5950", "fy": 275.0, "w_Ed": 60.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 270.0, abs_tol=0.01)
    assert math.isclose(vals["M_b_Rd"], 167.3, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.614, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["ltb_adequate"] is False
    assert checks["flexure_adequate"] is True


def test_class4_section_fails_honestly():
    # Thin 6 mm flanges on a 300 mm wide section: b/T = 24.3 > 15ε —
    # class 4, whose effective properties (BS 5950 §3.6) are out of scope.
    out = _result({**BASE, "code": "BS5950", "fy": 275.0,
                   "bf": 300.0, "tf": 6.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("class 4" in lim for lim in out["limitations"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_class_ok"] is False


# ── Modes, restraint and shear interaction ───────────────────────────────────

def test_design_mode_returns_required_section_only():
    out = _result({"code": "BS5950", "solve_for": "design",
                   "support": "simply_supported", "L": 6000.0,
                   "w_Ed": 30.0, "w_SLS": 20.0, "fy": 275.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 135.0, abs_tol=0.01)
    assert vals["M_Rd"] == 0.0 and vals["M_b_Rd"] == 0.0 and vals["V_Rd"] == 0.0
    assert math.isclose(vals["S_req"], 490909.0, abs_tol=500)
    assert math.isclose(vals["I_req"], 98.78e6, abs_tol=0.05e6)
    assert vals["utilisation"] == 0.0
    assert any("design mode" in lim for lim in out["limitations"])


def test_restrained_beam_skips_ltb():
    out = _result({**BASE, "code": "BS5950", "fy": 275.0, "restrained": True})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_b_Rd"], 404.5, abs_tol=0.5)
    assert math.isclose(vals["M_Rd"], 404.5, abs_tol=0.5)
    # Deflection governs once LTB is out of the way.
    assert math.isclose(vals["utilisation"], 0.336, abs_tol=0.002)


def test_bs5950_high_shear_reduces_moment_capacity():
    # w = 150 kN/m → V_Ed = 450 kN > 0.6·P_v = 381.5 kN: ρ =
    # (2·450/635.9 − 1)² = 0.1725, S_v = 8.5·453.4²/4 = 436839 mm³ →
    # M_c = 275·(1471000 − 0.1725·436839)/10⁶ = 383.8 kN·m (§4.2.5.3).
    out = _result({**BASE, "code": "BS5950", "fy": 275.0, "w_Ed": 150.0})
    assert out["status"] == "anomaly"  # the moment demand still beats it
    assert math.isclose(_vals(out)["M_Rd"], 383.8, abs_tol=0.5)


def test_ec3_high_shear_reduces_bending_and_ltb():
    # w = 166.7 kN/m → V_Ed = 500.1 kN > 0.5·V_pl,Rd = 325.0 kN: ρ =
    # (2·500.1/649.9 − 1)² = 0.2900 → M_y,V,Rd = [1471000 −
    # 0.29·(428·8.5)²/(4·8.5)]·275/10⁶ = 373.4 kN·m (§6.2.8), and the
    # same ratio (373.4/404.5) applies to M_b,Rd → 179.5 kN·m.
    out = _result({**BASE, "code": "EC3", "fy": 275.0, "w_Ed": 166.7},
                  citation="BS EN 1993-1-1:2005, §§6.2/6.3.2")
    assert out["status"] == "anomaly"  # the moment demand still beats it
    vals = _vals(out)
    assert math.isclose(vals["M_Rd"], 373.4, abs_tol=0.5)
    assert math.isclose(vals["M_b_Rd"], 179.5, abs_tol=0.5)


def test_no_service_load_skips_deflection():
    out = _result({k: v for k, v in {**BASE, "code": "BS5950", "fy": 275.0}.items()
                   if k != "w_SLS"})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["delta"] == 0.0 and vals["I_req"] == 0.0
    assert not any(c["name"] == "deflection_adequate" for c in out["checks"])
    assert any("deflection not evaluated" in lim for lim in out["limitations"])


# ── Worked calculation, provenance and reproducibility ───────────────────────

def test_worked_calculation_present():
    out = _result({**BASE, "code": "BS5950", "fy": 275.0})
    assert len(out["steps"]) >= 7, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.steel_beam"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    a = _result({**BASE, "code": "EC3", "fy": 275.0},
                citation="BS EN 1993-1-1:2005, §§6.2/6.3.2")
    b = _result({**BASE, "code": "EC3", "fy": 275.0},
                citation="BS EN 1993-1-1:2005, §§6.2/6.3.2")
    assert a["results"] == b["results"]


def test_schema_rejects_section_in_design_mode():
    with pytest.raises(ValueError, match="design.*sizes the section"):
        SteelBeamInput(code="BS5950", solve_for="design", L=6000.0,
                       w_Ed=30.0, fy=275.0, **SECTION)


def test_schema_rejects_inconsistent_section():
    with pytest.raises(ValueError, match="inconsistent with I_y and A"):
        SteelBeamInput(code="BS5950", solve_for="check", L=6000.0,
                       w_Ed=30.0, fy=275.0, **{**SECTION, "ry": 99.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def _beam_plot(inputs):
    """The beam_diagram plot of a steel_beam run."""
    out = _result(inputs)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "beam_diagram"
    return plot


def _beam_module_plot(supports, udl=None, point=None, ei=60229.0):
    """The same beam through struct.beam_simply_supported (FEM ground
    truth) — supports/loads in the beam module's input shape."""
    from omniciv_compute.modules.structural import beam  # noqa: F401  self-registers

    payload = {
        "span": {"value": 6, "unit": "m"},
        "supports": [
            {"position": {"value": pos, "unit": "m"}, "kind": kind}
            for pos, kind in supports
        ],
        "ei": {"value": ei, "unit": "kN*m**2"},
    }
    if udl is not None:
        payload["udl"] = {"value": udl, "unit": "kN/m"}
    if point is not None:
        payload["point_loads"] = [
            {"magnitude": {"value": point[1], "unit": "kN"},
             "position": {"value": point[0], "unit": "m"}}
        ]
    module = registry.get("struct.beam_simply_supported")
    out = module.run(payload)
    assert out["status"] == "ok"
    return out["plots"][0]


def _at(samples, x, key):
    vals = [q[key] for q in samples if abs(q["x"] - x) < 1e-6]
    assert vals, f"no sample at x={x}"
    return vals[0]


# EI of the golden section: 205000 MPa x 29380 cm4 = 60229 kN m2.
_EI_GOLDEN = 205000.0 * 29380e4 / 1e9


def test_plot_ss_golden():
    plot = _beam_plot({**BASE, "code": "BS5950", "fy": 275.0})
    assert plot["length"] == 6.0
    assert plot["supports"] == [
        {"position": 0.0, "kind": "pin"}, {"position": 6.0, "kind": "roller"},
    ]
    assert plot["reactions"] == [
        {"position": 0.0, "value": 90.0, "label": "R_A"},
        {"position": 6.0, "value": 90.0, "label": "R_B"},
    ]
    assert _at(plot["shear"], 0.0, "v") == 90.0
    assert _at(plot["shear"], 3.0, "v") == 0.0
    assert _at(plot["shear"], 6.0, "v") == -90.0
    assert plot["max_moment"] == {"x": 3.0, "m": 135.0}
    assert _at(plot["moment"], 3.0, "m") == 135.0
    assert plot["max_hogging"] is None and plot["contraflexure"] == []
    # The deflection curve is drawn under w_SLS (20), not w_Ed (30):
    # its peak is the headline delta, 5.604 mm at midspan.
    assert plot["max_deflection"] == {"x": 3.0, "y": 5.604}
    assert _at(plot["deflection"], 3.0, "y") == 5.604
    assert _at(plot["deflection"], 0.0, "y") == 0.0


def test_plot_design_mode_has_no_deflection_curve():
    # Design mode takes no section properties at all (the schema refuses
    # them) — so no deflection curve, but the V/M diagram is still drawn.
    plot = _beam_plot({
        "solve_for": "design", "support": "simply_supported", "L": 6000.0,
        "w_Ed": 30.0, "w_SLS": 20.0, "code": "BS5950", "fy": 275.0,
    })
    # No section in design mode, so no deflection curve — but the V/M
    # diagram of the same span and load is still drawn.
    assert plot["deflection"] is None and plot["max_deflection"] is None
    assert plot["max_moment"] == {"x": 3.0, "m": 135.0}
    assert _at(plot["shear"], 0.0, "v") == 90.0


def test_plot_supports_match_beam_module():
    """Every support condition: reactions, fixing moments, governing
    moment, contraflexure and the deflection curve agree with the beam
    module's FEM at the shared checkpoints {0, 1.5, 3, 4.5, 6} m."""
    cases = [
        ("simply_supported", [("pin", 0.0), ("roller", 6.0)], 45.0, [], 3.0),
        ("one_end_continuous", [("pin", 0.0), ("fixed", 6.0)], -45.0, [4.5], 2.529),
        ("both_ends_continuous", [("fixed", 0.0), ("fixed", 6.0)], -30.0, [1.268, 4.732], 3.0),
        ("cantilever", [("fixed", 0.0)], -180.0, [], 6.0),
    ]
    for support, supports, m_gov, contra, x_defl in cases:
        plot = _beam_plot({
            **BASE, "code": "BS5950", "fy": 275.0, "support": support,
            "w_Ed": 10.0, "w_SLS": 10.0,
        })
        ref = _beam_module_plot(
            [(pos, kind) for kind, pos in supports], udl=10.0, ei=_EI_GOLDEN,
        )
        assert plot["max_moment"]["m"] == pytest.approx(m_gov, abs=0.01)
        assert ref["max_moment"]["m"] == pytest.approx(m_gov, abs=0.05)
        assert [round(c, 3) for c in plot["contraflexure"]] == pytest.approx(
            contra, abs=0.01
        )
        for x in (0.0, 1.5, 3.0, 4.5, 6.0):
            assert _at(plot["shear"], x, "v") == pytest.approx(
                _at(ref["shear"], x, "v"), abs=0.05
            )
            assert _at(plot["moment"], x, "m") == pytest.approx(
                _at(ref["moment"], x, "m"), abs=0.05
            )
            assert _at(plot["deflection"], x, "y") == pytest.approx(
                _at(ref["deflection"], x, "y"), abs=0.1
            )
        # The deflection peak is the headline delta, at the right place.
        vals = _vals(_result({
            **BASE, "code": "BS5950", "fy": 275.0, "support": support,
            "w_Ed": 10.0, "w_SLS": 10.0,
        }))
        assert plot["max_deflection"]["y"] == pytest.approx(vals["delta"], abs=0.01)
        assert plot["max_deflection"]["x"] == pytest.approx(x_defl, abs=0.01)
        # Fixing moments follow the left-wall +|M| / right-wall -|M| rule.
        # (The beam module names the reaction force "value", not "force",
        # and carries "moment": null at a pin.)
        for r, r_ref in zip(plot["reactions"], ref["reactions"]):
            assert r["value"] == pytest.approx(r_ref["value"], abs=0.05)
            if r_ref["moment"] is not None:
                assert r["moment"] == pytest.approx(r_ref["moment"], abs=0.05)
