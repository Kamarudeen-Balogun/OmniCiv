"""Golden tests for struct.rc_slab (BS 8110 / EC2 / ACI 318).

One scenario runs under all three codes so the codes can be compared side by
side — a one-way slab, simply supported, effective span 4000 mm, total
design load 12 kN/m² (including self-weight), d = 185 mm, h = 210 mm:

    M_Ed = wL²/8 = 12·4²/8 = 24.000 kN·m/m;  V_Ed = wL/2 = 24.0 kN/m

Per code (all by hand):
* BS 8110 (f_cu = 30, f_y = 460): σ = 0.67·30/1.5 = 13.4 MPa,
  f_yd = 460/1.15 = 400.0 MPa; K = 0.0234 < K′ = 0.1558, z = 0.95d =
  175.75 mm (cap governs), A_s,flex = 341.4 mm²/m; minimum Table 3.25:
  0.13%·1000·210 = 273.0 mm²/m (flexure governs). Distribution steel
  273.0 mm²/m. One-way shear: 100A_s/(b_v d) = 0.185, (400/d)^(1/4) =
  1.213, (30/25)^(1/3) = 1.063 → v_c = 0.4637 MPa → V_Rd = 85.8 kN/m.
  Deflection (§3.5.7, Tables 3.9/3.10): M/bd² = 0.7012 N/mm²,
  f_s = (5/8)·460 = 287.5 MPa → MF = 1.5362 → allowable L/d = 30.72 vs
  actual 21.62 (utilisation 0.704, governing). d_req = 148.7 mm (the
  bisection root of L/d = 20·MF(d), not the one-shot L/(20·MF) = 130.2).
* EC2 (f_ck = 30, f_yk = 500): f_cd = 17.0 MPa, f_yd = 434.783 MPa;
  K = 0.0234 < K′ = 0.1673, z = 175.75 mm, A_s,flex = 314.1 mm²/m;
  minimum §9.2.1.1: f_ctm = 2.897 MPa → 278.6 mm²/m (flexure governs).
  Transverse steel §9.3.1.1(2): 20% of the main steel = 62.8 mm²/m.
  One-way shear: k = 2.0, ρ_l = 0.00170 → v_Rd,c = 0.5422 MPa (v_min
  governs) → V_Rd = 100.3 kN/m. Deflection (§7.4.2 Eq 7.16a, K = 1.0):
  ρ = 0.001698, ρ₀ = 0.005477 → N = 95.72, capped at 40K = 40 → actual
  21.62 (utilisation 0.541). d_req = 128.6 mm.
* ACI (f'_c = 30, f_y = 420): R_n = 24·10⁶/(0.9·1000·185²) = 0.7792 MPa
  → ρ = 0.001884 → A_s,flex = 348.6 mm²/m; minimum §7.6.1.1:
  0.0018·1000·210 = 378.0 mm²/m governs (also the §24.4.3.2 S&T steel).
  One-way shear Table 22.5.5.1 Eq (c): ρ_w = 0.002043, λ_s = 1.0
  (d = 185 mm < 10 in) → v_c = 0.4587 MPa → φV_c = 63.6 kN/m.
  Deflection Table 7.3.1.1: h_min = 4000/20 = 200 mm vs h = 210 mm
  (utilisation 0.952, governing). d_req = 175.0 mm.

A second scenario checks punching at an internal column (check mode):
L = 5000 mm, w = 12 kN/m², d = 250 mm, h = 275 mm, N_Ed = 500 kN on a
400 × 400 mm column, A_s,prov = 500 mm²/m each way. M_Ed = 37.5 kN·m/m,
V_Ed = 30.0 kN/m. Per code: BS 8110 punching at 1.5d gives v = 0.4210 MPa
vs v_c = 0.4417 MPa (utilisation 0.953, governing); EC2 at 2d gives
v_Ed = 0.4623 MPa vs v_Rd,c = 0.4999 MPa (v_min governs, 0.925); ACI on
the d/2 perimeter gives v_u = 0.7614 MPa vs φv_c = 1.3556 MPa (0.562) —
but the ACI steel minimum (495.0 mm²/m) against 500 provided governs
that run at 0.990.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

BASE = {"support": "simply_supported", "L": 4000.0, "w_Ed": 12.0, "d": 185.0, "h": 210.0}
PUNCH = {"solve_for": "check", "support": "simply_supported", "L": 5000.0,
         "w_Ed": 12.0, "d": 250.0, "h": 275.0, "As_prov": 500.0,
         "As_prov_trans": 500.0, "N_Ed": 500.0, "bc": 400.0}


def _result(inputs, citation="BS 8110-1:1997, §3.5"):
    module = registry.get("struct.rc_slab")
    assert module is not None, "struct.rc_slab should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── BS 8110-1:1997 §3.5 (design mode — the default example) ───────────────────

def test_bs8110_design_matches_hand_calc():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 24.0, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 341.4, abs_tol=0.5)
    assert math.isclose(vals["A_s_dist"], 273.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 24.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 85.8, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 148.7, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["v_Rd_punch"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["utilisation"], 0.704, abs_tol=0.002)
    # Results come back in output_keys order; the EC2-only governing
    # punching-perimeter row is absent on non-EC2 runs.
    expected_keys = [k for k in registry.get("struct.rc_slab").output_keys if k != "governing_punching_perimeter"]
    assert [r["key"] for r in out["results"]] == expected_keys
    # The flexure step shows the bending steel; the minimum does not govern.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required main steel"))
    assert math.isclose(steel_step["value"], 341.4, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum main steel"))
    assert math.isclose(min_step["value"], 273.0, abs_tol=0.5)
    defl_step = next(s for s in out["steps"] if s["label"].startswith("Deflection"))
    assert math.isclose(defl_step["value"], 30.72, abs_tol=0.05)
    # With the BS 8110 citation passed, every step cites BS 8110 — never EC2/ACI.
    assert all("BS 8110" in s["citation"] for s in out["steps"])
    assert all("EC2" not in a and "BS EN" not in a and "ACI" not in a for a in out["assumptions"])
    # No column load was supplied, so punching is honestly not evaluated.
    assert any("punching shear not evaluated" in lim for lim in out.get("limitations", []))
    # Slab-section plot: the section carries the run's own span and moments.
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "slab_oneway"
    plot = out["plots"][0]
    assert plot["L"] == 4000.0 and plot["support"] == "simply_supported"
    assert plot["M_span"] == 24.0 and plot["M_sup"] == 0.0
    assert plot["A_s_req"] == 341.4 and plot["d_req"] == 148.7
    assert plot["column"] is None


def test_bs8110_checks_pass():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_ductile"] is True
    assert checks["minimum_reinforcement"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["deflection_adequate"] is True


def test_worked_calculation_present():
    out = _result({**BASE, "fck": 30.0, "fyk": 460.0})
    assert len(out["steps"]) >= 9, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.rc_slab"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result({**BASE, "fck": 30.0, "fyk": 460.0})["results"] == _result(
        {**BASE, "fck": 30.0, "fyk": 460.0})["results"]


# ── EC2 (BS EN 1992-1-1) ─────────────────────────────────────────────────────

def test_ec2_design_matches_hand_calc():
    out = _result({**BASE, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §9.3")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 24.0, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 314.1, abs_tol=0.5)
    assert math.isclose(vals["A_s_dist"], 62.8, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 24.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 100.3, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 128.6, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.541, abs_tol=0.002)
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required main steel"))
    assert math.isclose(steel_step["value"], 314.1, abs_tol=0.5)
    defl_step = next(s for s in out["steps"] if s["label"].startswith("Deflection"))
    assert math.isclose(defl_step["value"], 40.0, abs_tol=0.05)
    assert all("BS EN 1992" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "ACI" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["oneway_shear_adequate"] is True
    assert checks["deflection_adequate"] is True


# ── ACI 318 Chapter 7 ─────────────────────────────────────────────────────────

def test_aci_design_matches_hand_calc():
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 7")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 24.0, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 378.0, abs_tol=0.5)
    assert math.isclose(vals["A_s_dist"], 378.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 24.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 63.6, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 175.0, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.952, abs_tol=0.002)
    # The minimum governs over the 348.6 mm²/m the moment needs.
    steel_step = next(s for s in out["steps"] if s["label"].startswith("Required main steel"))
    assert math.isclose(steel_step["value"], 348.6, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum main steel"))
    assert math.isclose(min_step["value"], 378.0, abs_tol=0.5)
    defl_step = next(s for s in out["steps"] if s["label"].startswith("Deflection"))
    assert math.isclose(defl_step["value"], 200.0, abs_tol=0.5)
    assert all("ACI 318" in s["citation"] for s in out["steps"])
    assert all("BS 8110" not in a and "BS EN" not in a and "EC2" not in a for a in out["assumptions"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["tension_controlled"] is True
    assert checks["oneway_shear_adequate"] is True
    assert checks["deflection_adequate"] is True


def test_aci_min_steel_fy_500_follows_table_24_4_3_2():
    """Audit W2: ACI 318-19 Table 24.4.3.2 gives ρ_min = max(0.0018·420/f_y,
    0.0014) for f_y ≥ 420 MPa. At f_y = 500 MPa, ρ_min = 0.001512, so
    A_s,min = 0.001512·1000·210 = 317.5 mm²/m (the old flat 0.0018 gave
    378.0, 19.0% high) and the minimum still governs over the 292.8 the
    moment needs. NOTE the status flips to anomaly here — NOT a W2
    effect: ACI Table 7.3.1.1 raises the minimum thickness with f_y,
    h_min = 4000/20·(0.4 + 500/700) = 222.9 mm > h = 210 mm, so the
    deflection check fails honestly at f_y = 500."""
    out = _result({**BASE, "code": "ACI", "fck": 30.0, "fyk": 500.0},
                  citation="ACI 318-19, Ch. 7")
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 317.5, abs_tol=0.5)
    min_step = next(s for s in out["steps"] if s["label"].startswith("Minimum main steel"))
    assert math.isclose(min_step["value"], 317.5, abs_tol=0.5)
    assert "max(0.0018·420/f_y, 0.0014)" in min_step["substituted"]
    defl_step = next(s for s in out["steps"] if s["label"].startswith("Deflection"))
    assert math.isclose(defl_step["value"], 222.9, abs_tol=0.5)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["deflection_adequate"] is False


# ── Support conditions ───────────────────────────────────────────────────────

def test_cantilever_matches_hand_calc():
    """Cantilever, L = 1500 mm, w = 12 kN/m²: M_sup = wL²/2 = 13.5 kN·m/m,
    V = wL = 18.0 kN/m; flexure needs 192.0 mm²/m but the Table 3.25
    minimum (273.0 mm²/m) governs; deflection MF caps at 2.0 (allowable
    L/d = 14 vs actual 8.11, utilisation 0.579)."""
    out = _result({"support": "cantilever", "L": 1500.0, "w_Ed": 12.0,
                   "d": 185.0, "h": 210.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 13.5, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 273.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 18.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 79.6, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 135.8, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.579, abs_tol=0.002)


def test_both_ends_continuous_reports_span_and_support_steel():
    """Fixed–fixed, L = 4000 mm: M_sup = wL²/12 = 16.0 kN·m/m governs over
    M_span = wL²/24 = 8.0 kN·m/m; span steel 113.8, support steel 227.6,
    and the Table 3.25 minimum (273.0 mm²/m) governs both."""
    out = _result({**BASE, "support": "both_ends_continuous", "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 16.0, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 273.0, abs_tol=0.5)
    span_p = next(p for p in out["parameters"] if p["name"] == "Required bottom steel, span")
    assert math.isclose(float(span_p["value"]), 113.8, abs_tol=0.5)
    sup_p = next(p for p in out["parameters"] if p["name"] == "Required top steel, support")
    assert math.isclose(float(sup_p["value"]), 227.6, abs_tol=0.5)


# ── Punching at an internal column (check mode, all three codes) ──────────────

def test_bs8110_punching_matches_hand_calc():
    out = _result({**PUNCH, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_Ed"], 37.5, abs_tol=0.01)
    assert math.isclose(vals["A_s_req"], 394.7, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 30.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 110.4, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.4210, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 0.4417, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 0.953, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True
    assert checks["flexure_adequate"] is True


def test_ec2_punching_matches_hand_calc():
    out = _result({**PUNCH, "code": "EC2", "fck": 30.0, "fyk": 500.0},
                  citation="BS EN 1992-1-1:2004, §9.3")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 376.5, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 125.0, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.4623, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 0.4999, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 0.925, abs_tol=0.002)
    # Governing punching perimeter: the 2d check (0.925) beats the face
    # check (0.320), so the search names the control perimeter at 2d.
    assert math.isclose(vals["governing_punching_perimeter"], 500.0, abs_tol=0.1)
    gov_row = next(r for r in out["results"] if r["key"] == "governing_punching_perimeter")
    assert "control perimeter at 2d (u₁)" in gov_row["label"]
    assert gov_row["symbol"] == r"u_{gov}"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["punching_adequate"] is True
    assert checks["face_shear_adequate"] is True


def test_ec2_design_with_column_load_h_over_d():
    """Live 2026-12-04: a Design run with h = 300 mm, d = 250 mm,
    N_Ed = 500 kN on a 300 × 300 mm column was refused twice with
    "overall depth h must exceed the effective depth d" even though
    300 > 250, while Check mode with the same inputs passed (u_gov
    500 mm, 2d, u₁ = 4342 mm, U 1.017). The engine path itself accepts
    the inputs in both modes — the refusal came from the wizard session
    carrying h ≤ d into the engine, which the wizard's rc-slab form did
    not guard (its two-way/DDM siblings do). This test pins the engine
    side: Design with the exact live inputs must run and name the 2d
    governing perimeter, and the h ≤ d schema check itself must stay
    (it is the guard, not the bug)."""
    out = _result({"support": "simply_supported", "L": 4000.0, "w_Ed": 12.0,
                   "code": "EC2", "solve_for": "design", "d": 250.0, "h": 300.0,
                   "fck": 30.0, "fyk": 500.0, "N_Ed": 500.0, "bc": 300.0, "hc": 300.0},
                  citation="BS EN 1992-1-1:2004, §9.3")
    # "anomaly" only because punching utilisation is 1.017 (> 1) — the
    # honest answer, matching the live Check run; the run itself succeeds.
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 376.5, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.5083, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 0.4999, abs_tol=0.002)
    assert math.isclose(vals["utilisation"], 1.017, abs_tol=0.002)
    assert math.isclose(vals["governing_punching_perimeter"], 500.0, abs_tol=0.1)
    gov_row = next(r for r in out["results"] if r["key"] == "governing_punching_perimeter")
    assert "control perimeter at 2d (u₁)" in gov_row["label"]
    # Punching WAS evaluated: no "not evaluated" limitation or assumption.
    assert not any("not evaluated" in (lim or "") for lim in out.get("limitations", []))
    assert not any("not evaluated" in (a or "") for a in out.get("assumptions", []))


def test_aci_punching_matches_hand_calc():
    out = _result({**PUNCH, "code": "ACI", "fck": 30.0, "fyk": 420.0},
                  citation="ACI 318-19, Ch. 7")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 495.0, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 85.4, abs_tol=0.5)
    assert math.isclose(vals["v_Ed_punch"], 0.7614, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 1.3556, abs_tol=0.002)
    # The steel minimum (495.0 vs 500 provided) governs, not punching.
    assert math.isclose(vals["utilisation"], 0.990, abs_tol=0.002)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["punching_adequate"] is True
    assert checks["flexure_adequate"] is True
    assert checks["minimum_reinforcement"] is True


# ── Honest failures (never fabricate a number) ────────────────────────────────

def test_design_over_balanced_is_flagged():
    """L = 6000 mm, w = 25 kN/m², d = 120 mm: K = 0.2604 > K′ = 0.1558 —
    the section cannot be sized (a slab is not doubly reinforced).
    Anomaly with no results, not a fabricated design."""
    out = _result({"L": 6000.0, "w_Ed": 25.0, "d": 120.0, "h": 145.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("K" in lim and "0.1558" in lim for lim in out.get("limitations", []))
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["section_adequate"] is False


def test_design_deflection_failure_is_reported_with_results():
    """L = 5000 mm on d = 150 mm: the flexure steel (669.6 mm²/m) and shear
    (V_Rd = 98.4 kN/m) are fine, but L/d = 33.33 against an allowable
    23.31 — anomaly WITH results, so the engineer can see the governing
    check and by how much it fails."""
    out = _result({"L": 5000.0, "w_Ed": 12.0, "d": 150.0, "h": 175.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 669.6, abs_tol=0.5)
    assert math.isclose(vals["V_Rd"], 98.4, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.43, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["deflection_adequate"] is False
    assert checks["oneway_shear_adequate"] is True


def test_check_mode_steel_short_is_flagged():
    """Provided 250 mm²/m against 341.4 mm²/m required: moment capacity
    17.58 kN·m/m against a 24.0 demand — utilisation 1.366, anomaly on
    the flexure check (and the minimum, 250 < 273.0)."""
    out = _result({"solve_for": "check", **BASE, "As_prov": 250.0,
                   "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["utilisation"], 1.366, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["flexure_adequate"] is False
    assert checks["minimum_reinforcement"] is False


def test_rejects_invalid_inputs():
    module = registry.get("struct.rc_slab")
    # Design mode must not also be given provided steel.
    bad = module.run({**BASE, "As_prov": 500.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Check mode needs the provided steel.
    bad = module.run({"solve_for": "check", **BASE, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Punching needs both the column load and the column size.
    bad = module.run({**BASE, "N_Ed": 500.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Overall depth must exceed the effective depth.
    bad = module.run({**BASE, "h": 150.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"
    # Negative load.
    bad = module.run({**BASE, "w_Ed": -12.0, "fck": 30.0, "fyk": 460.0})
    assert bad["status"] == "validation_error"


def test_bs8110_min_steel_needs_overall_depth():
    """Without h the Table 3.25 checks cannot run: the design still succeeds
    on the flexure steel (341.4 mm²/m), but limitations say why the minimum
    and the distribution steel were not evaluated — the engine must not
    invent A_s,min."""
    out = _result({"support": "simply_supported", "L": 4000.0, "w_Ed": 12.0,
                   "d": 185.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["A_s_req"], 341.4, abs_tol=0.5)
    assert math.isclose(vals["A_s_dist"], 0.0, abs_tol=1e-9)
    assert any("overall depth h" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


def test_bs8110_min_steel_untabulated_grade():
    """f_y = 500 is not a Table 3.25 grade (250/460 only): the minimum check
    is skipped with a limitation, while the design still succeeds."""
    out = _result({**BASE, "fck": 30.0, "fyk": 500.0})
    assert out["status"] == "ok"
    assert any("Table 3.25" in lim and "250 and 460" in lim for lim in out.get("limitations", []))
    assert "minimum_reinforcement" not in {c["name"] for c in out["checks"]}


# ── Table links: Table 3.8 reference lives in the step note, never in KaTeX ──

def test_bs8110_punching_reference_is_in_note_not_expression():
    """The Table 3.8 reference moved from the punching KaTeX expression
    into the note; punching numbers unchanged (v_Ed 0.4210, v_Rd 0.4417 MPa)."""
    out = _result({**PUNCH, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["v_Ed_punch"], 0.4210, abs_tol=0.002)
    assert math.isclose(vals["v_Rd_punch"], 0.4417, abs_tol=0.002)
    step = next(s for s in out["steps"] if s["formula_id"] == "slab_bs8110_punching")
    assert "Table" not in step["expression"]
    assert step["note"] == "v_c is BS 8110-1 Table 3.8"
