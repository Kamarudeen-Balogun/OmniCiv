"""Golden test for struct.column_buckling (elastic critical / Euler load).

Verifies the module: (a) is registered, (b) reproduces the hand calculation of
the effective length, radius of gyration, slenderness, Euler load and critical
stress, (c) returns a Worked Calculation trace, (d) the two routes to σ_cr agree,
(e) end restraint changes the effective length, (f) a short column that yields
before it buckles is flagged (never a silent over-prediction), (g) is
reproducible, (h) rejects invalid inputs.

Golden column — 100×100 mm solid steel, pinned–pinned, L = 3000 mm:
    A   = 100·100            = 10 000 mm²
    I   = 100·100³/12        = 8 333 333.33 mm⁴
    L_e = K·L = 1.0·3000     = 3000 mm
    r   = √(I/A) = √833.333   = 28.8675 mm
    λ   = L_e/r = 3000/28.8675 = 103.923      (λ² = 10 800 exactly)
    P_cr = π²·E·I/L_e² = π²·200·8 333 333.33 / 3000²  = 1827.70 kN
    σ_cr = P_cr/A = 1827.70×10³/10 000                = 182.77 MPa
    cross-check σ_cr = π²·E/λ² = π²·200 000/10 800     = 182.77 MPa ✓
With f_y = 275 MPa: σ_cr 182.77 ≤ 275 ⇒ slender, elastic (Euler) buckling governs.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "E": 200.0,
    "I": 8_333_333.333,
    "A": 10_000.0,
    "L": 3000.0,
    "end_condition": "pinned_pinned",
    "yield_strength": 275.0,
}

EXPECTED_P_CR = 1827.70   # kN
EXPECTED_SIGMA = 182.77   # MPa
EXPECTED_LAMBDA = 103.923
EXPECTED_R = 28.8675      # mm


def _result(inputs=None):
    module = registry.get("struct.column_buckling")
    assert module is not None, "struct.column_buckling should be registered"
    return module.run(inputs or INPUTS, standard_citation="BS EN 1993-1-1:2005, §6.3")


def test_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["P_cr"], EXPECTED_P_CR, abs_tol=0.1)
    assert math.isclose(vals["sigma_cr"], EXPECTED_SIGMA, abs_tol=0.05)
    assert math.isclose(vals["lambda"], EXPECTED_LAMBDA, abs_tol=0.01)
    assert math.isclose(vals["L_e"], 3000.0, abs_tol=0.01)
    assert math.isclose(vals["r"], EXPECTED_R, abs_tol=0.001)
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_two_routes_to_stress_agree():
    """P_cr/A and π²E/λ² must reconcile — the engine cross-checks itself."""
    out = _result()
    sigma_steps = [s for s in out["steps"] if s["formula_id"] == "critical_stress"]
    assert len(sigma_steps) == 2
    assert math.isclose(sigma_steps[0]["value"], sigma_steps[1]["value"], abs_tol=0.05)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["critical_stress_consistent"] is True
    assert checks["euler_elastic_valid"] is True


def test_end_condition_changes_effective_length():
    """A fixed–free (cantilever) column has K = 2.0 → quarter the Euler load."""
    out = _result({**INPUTS, "end_condition": "fixed_free"})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["L_e"], 6000.0, abs_tol=0.01)
    # L_e doubles ⇒ P_cr falls to a quarter: 1827.70 / 4 = 456.93 kN
    assert math.isclose(vals["P_cr"], 456.93, abs_tol=0.1)


def test_short_column_is_flagged():
    """A stocky column whose σ_cr exceeds f_y yields before it buckles — this must
    be flagged as an anomaly, never reported as an attainable Euler capacity."""
    out = _result({**INPUTS, "L": 800.0})  # λ ≈ 27.7 → σ_cr ≈ 2570 MPa ≫ 275
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["euler_elastic_valid"] is False
    assert out["status"] == "anomaly"
    assert any("yield" in lim.lower() or "squash" in lim.lower() for lim in out["limitations"])


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("struct.column_buckling")
    bad = module.run({"E": -1.0, "I": 8_333_333.333, "A": 10_000.0, "L": 3000.0})
    assert bad["status"] == "validation_error"


# --------------------------------------------------------------------------- #
# v0.2.0 — real sections entered by dimension (I and A are derived + shown).
# --------------------------------------------------------------------------- #
def test_rectangular_section_uses_weak_axis():
    """A 100×60 rectangle buckles about its weak axis: I = min(bh³/12, hb³/12)."""
    out = _result({"E": 200.0, "shape": "rectangular", "width_b": 100.0, "height_h": 60.0, "L": 3000.0})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["P_cr"], 394.78, abs_tol=0.2)   # I = 1.8e6, A = 6000
    assert math.isclose(vals["r"], 17.3205, abs_tol=0.001)   # r = h/√12
    sec = [s for s in out["steps"] if s["formula_id"] == "section_rectangular"]
    assert len(sec) == 1 and math.isclose(sec[0]["value"], 1_800_000.0, abs_tol=1.0)


def test_solid_circular_section():
    out = _result({"E": 200.0, "shape": "solid_circular", "D": 100.0, "L": 3000.0})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["P_cr"], 1076.61, abs_tol=0.3)  # I = πD⁴/64, A = πD²/4
    assert math.isclose(vals["r"], 25.0, abs_tol=0.01)       # r = D/4
    assert any(s["formula_id"] == "section_circular" for s in out["steps"])


def test_hollow_circular_section():
    out = _result({"E": 200.0, "shape": "hollow_circular", "D": 100.0, "t": 10.0, "L": 3000.0})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["P_cr"], 635.63, abs_tol=0.3)
    assert math.isclose(vals["r"], 32.0156, abs_tol=0.001)
    assert any(s["formula_id"] == "section_hollow_circular" for s in out["steps"])


def test_hollow_wall_too_thick_is_rejected():
    module = registry.get("struct.column_buckling")
    bad = module.run({"E": 200.0, "shape": "hollow_circular", "D": 100.0, "t": 60.0, "L": 3000.0})
    assert bad["status"] == "validation_error"  # t ≥ D/2 → no bore


# --------------------------------------------------------------------------- #
# v0.2.0 — real design resistance on top of the elastic critical load.
# --------------------------------------------------------------------------- #
def test_ec3_reduction_curve_gives_design_resistance():
    """BS EN 1993-1-1 §6.3.1 curve c on the golden column: λ̄=1.227, χ=0.421,
    N_b,Rd = χ·A·f_y/γ_M1 = 1158.46 kN — the imperfection/yield-reduced resistance,
    always below the ideal Euler load N_cr = 1827.70 kN."""
    out = _result({**INPUTS, "method": "ec3", "buckling_curve": "c"})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["lambda_bar"], 1.2266, abs_tol=0.001)
    assert math.isclose(vals["chi"], 0.4213, abs_tol=0.001)
    assert math.isclose(vals["N_b_Rd"], 1158.46, abs_tol=0.5)
    assert vals["N_b_Rd"] < vals["P_cr"]           # design resistance below ideal N_cr
    assert out["status"] == "ok"
    ids = {s["formula_id"] for s in out["steps"]}
    assert {"ec3_lambda_bar", "ec3_phi", "ec3_chi", "ec3_nbrd"} <= ids


def test_aisc_inelastic_column():
    """AISC 360 §E3 on the golden column: λ = 103.9 ≤ 4.71√(E/F_y) = 127.0 → the
    inelastic branch F_cr = 0.658^(F_y/F_e)·F_y = 146.5 MPa; φ_c P_n = 1318.5 kN."""
    out = _result({**INPUTS, "method": "aisc"})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["F_cr"], 146.50, abs_tol=0.5)
    assert math.isclose(vals["P_n"], 1464.98, abs_tol=1.0)
    assert math.isclose(vals["phi_Pn"], 1318.48, abs_tol=1.0)
    assert out["status"] == "ok"
    assert any(s["formula_id"] == "aisc_fcr" and "inelastic" in s["substituted"] for s in out["steps"])


def test_aisc_uses_design_k_not_theoretical():
    """S15 (audit): AISC 360 designs on the RECOMMENDED design K
    (Table C-A-7.1), not the theoretical K — 0.65 / 0.80 / 2.10 instead of
    0.5 / 0.7 / 2.0, because no real joint is perfectly fixed. Same
    100×100 column, L = 3000 mm, F_y = 275 MPa (r = 28.868 mm,
    limit 4.71√(E/F_y) = 127.02):
    fixed–fixed (K = 0.65): L_e = 1950, λ = 67.55, F_e = 432.59 MPa,
      F_cr = 0.658^(275/432.59)·275 = 210.76 MPa, φ_c·P_n = 1896.8 kN
      (was 2114.5 kN on the theoretical K = 0.5).
    fixed–pinned (K = 0.80): L_e = 2400, λ = 83.14, F_e = 285.58 MPa,
      F_cr = 183.78 MPa, φ_c·P_n = 1654.0 kN (was 1817.9 kN).
    fixed–free (K = 2.10): L_e = 6300, λ = 218.24, F_e = 41.44 MPa —
      elastic (λ > 127.02), F_cr = 0.877·41.44 = 36.35 MPa,
      φ_c·P_n = 327.1 kN (was 360.7 kN).
    The effective-length step states the design K and names the
    theoretical value it replaced."""
    cases = {
        "fixed_fixed": (1950.0, 67.55, 210.76, 2107.55, 1896.8),
        "fixed_pinned": (2400.0, 83.14, 183.78, 1837.77, 1654.0),
        "fixed_free": (6300.0, 218.24, 36.35, 363.47, 327.12),
    }
    for ec, (le, lam, fcr, pn, phipn) in cases.items():
        out = _result({**INPUTS, "method": "aisc", "end_condition": ec})
        vals = {r["key"]: r["value"] for r in out["results"]}
        assert math.isclose(vals["L_e"], le, abs_tol=0.01)
        assert math.isclose(vals["lambda"], lam, abs_tol=0.01)
        assert math.isclose(vals["F_cr"], fcr, abs_tol=0.05)
        assert math.isclose(vals["P_n"], pn, abs_tol=0.5)
        assert math.isclose(vals["phi_Pn"], phipn, abs_tol=0.5)
        assert out["status"] == "ok"
        step = out["steps"][0]
        assert "DESIGN value" in step["substituted"]
        assert "AISC 360 Table C-A-7.1" in step["substituted"]


def test_euler_and_ec3_keep_theoretical_k():
    """Euler is the ideal theory and the EC3 buckling length is an
    analysis input — both keep the theoretical K. A fixed–fixed column
    stays at L_e = 1500 mm (P_cr = 7310.82 kN) on either path, and the
    step still states the AISC design value alongside it."""
    out = _result({**INPUTS, "end_condition": "fixed_fixed"})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["L_e"], 1500.0, abs_tol=0.01)
    assert math.isclose(vals["P_cr"], 7310.82, abs_tol=0.5)
    assert "theoretical K" in out["steps"][0]["substituted"]
    ec3 = _result({**INPUTS, "method": "ec3", "buckling_curve": "c", "end_condition": "fixed_fixed"})
    ec3_vals = {r["key"]: r["value"] for r in ec3["results"]}
    assert math.isclose(ec3_vals["L_e"], 1500.0, abs_tol=0.01)
    assert "theoretical K" in ec3["steps"][0]["substituted"]


def test_utilisation_check_when_load_supplied():
    """A supplied applied load triggers a pass/fail utilisation step + check."""
    out = _result({**INPUTS, "method": "ec3", "axial_load": 900.0})  # 900 < 1158.46 → OK
    util = [s for s in out["steps"] if s["formula_id"] == "utilization"]
    assert len(util) == 1 and math.isclose(util[0]["value"], 900.0 / 1158.46, abs_tol=0.005)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["member_adequate"] is True
    over = _result({**INPUTS, "method": "ec3", "axial_load": 1500.0})  # 1500 > 1158.46 → fails
    checks_over = {c["name"]: c["passed"] for c in over["checks"]}
    assert checks_over["member_adequate"] is False
    assert over["status"] == "anomaly"


# --------------------------------------------------------------------------- #
# v0.2.0 — design inverse: the longest column carrying a target load.
# --------------------------------------------------------------------------- #
def test_max_length_euler_round_trip():
    """Euler is closed form: the length that makes P_cr = 1827.70 kN is L = 3000 mm."""
    out = _result({"E": 200.0, "I": 8_333_333.333, "A": 10_000.0, "solve_for": "max_length", "target_load": 1827.70})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["L_max"], 3000.0, abs_tol=1.0)
    assert any(s["formula_id"] == "euler_max_length" for s in out["steps"])


def test_max_length_ec3_round_trip():
    """The code curve is monotone in L, so the iterative solver recovers L ≈ 3000 mm
    for the resistance the capacity mode reports there (1158.46 kN)."""
    out = _result(
        {**INPUTS, "method": "ec3", "buckling_curve": "c", "L": None, "solve_for": "max_length", "target_load": 1158.46}
    )
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["L_max"], 3000.0, abs_tol=3.0)
    assert any(s["formula_id"] == "code_max_length" for s in out["steps"])


def test_max_length_unreachable_target_is_honest():
    """A target above the section's short-column squash resistance has NO valid
    length — the engine flags an anomaly and fabricates no number."""
    out = _result(
        {**INPUTS, "method": "ec3", "L": None, "solve_for": "max_length", "target_load": 3000.0}  # > A·f_y = 2750 kN
    )
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("exceed" in lim.lower() or "larger cross-section" in lim.lower() for lim in out["limitations"])


# --------------------------------------------------------------------------- #
# v0.2.0 — the slenderness/strength curve (fills the self-flagged diagram gap).
# --------------------------------------------------------------------------- #
def test_column_curve_plot_present():
    out = _result({**INPUTS, "method": "ec3", "buckling_curve": "c"})
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "column_curve" and plot["normalized"] is True
    assert plot["curve"] == "ec3"
    assert len(plot["eulerCurve"]) > 10 and plot["codeCurve"] is not None
    assert plot["marker"]["label"] == "this column"
