"""Golden test for geotech.bearing_capacity (shallow-foundation bearing capacity).

Verifies the module: (a) is registered, (b) reproduces hand-calculated ultimate
capacities for Terzaghi, Meyerhof and EC7 across drained/undrained and several
footing shapes, (c) returns a Worked Calculation trace + q_ult–B plot, (d) sizes
a footing that round-trips its own capacity, (e) handles a water table, (f) is
reproducible, (g) rejects ill-posed inputs and reports an impossible load
honestly instead of fabricating a size.

Hand calculations (all with the general equation q_ult = cNc·s·d + qNq·s·d + ½γB·Nγ·s·d):

Meyerhof, strip, drained — B=2, Df=1, γ=18, c′=0, φ′=30°:
    Nq = e^{π tan30}tan²60 = 18.401 ;  Nc = (Nq−1)cot30 = 30.140 ;  Nγ = (Nq−1)tan42 = 15.669
    depth (Meyerhof, √Kp=√3): dq=dγ=1+0.1·1.732·(1/2)=1.08660 ; dc=1.17321
    q = 18·1 = 18 kPa
    q_ult = 0 + 18·18.401·1.08660 + ½·18·2·15.669·1.08660 = 359.9 + 306.5 = 666.4 kPa

Meyerhof, square, undrained — B=2, Df=1.5, γ=19, c_u=75, φ=0:
    Nc=5.14, Nq=1, Nγ=0 ;  sc=1+0.2(1)=1.2 ;  dc=1+0.2(1.5/2)=1.15 ;  q=28.5
    q_ult = 75·5.14·1.2·1.15 + 28.5 = 531.99 + 28.5 = 560.49 kPa ; q_net = 531.99

Terzaghi, strip, drained — B=2, Df=1, γ=18, c′=10, φ′=30°:
    Nq = a²/(2cos²60), a=e^{(3π/4−φ/2)tanφ}=3.3510 → Nq=22.456 ; Nc=37.162
    Nγ = 19.7 — Terzaghi's published table (Bowles 1988), φ=30° a tabulated
    point; the old (Nq−1)tan42 = 19.321 was Meyerhof's formula, not his
    q_ult = 10·37.162 + 18·22.456 + ½·18·2·19.7 = 371.62 + 404.21 + 354.60 = 1130.43 kPa

EC7, strip, drained — B=2, Df=1, γ=18, c′=0, φ′=30°, γφ=1.25:
    φ_d = arctan(tan30/1.25) = 24.79° ; Nq=10.418 ; Nγ=2(Nq−1)tanφ_d=8.700
    q_Rd = 0 + 18·10.418 + ½·18·2·8.700 = 187.5 + 156.6 = 344.1 kPa
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "BS EN 1997-1:2004, Annex D"

MEY_STRIP = {"method": "meyerhof", "shape": "strip", "drainage": "drained",
             "B": 2.0, "Df": 1.0, "gamma": 18.0, "c": 0.0, "phi": 30.0}
MEY_SQ_UNDR = {"method": "meyerhof", "shape": "square", "drainage": "undrained",
               "B": 2.0, "Df": 1.5, "gamma": 19.0, "c": 75.0}
TERZ_STRIP = {"method": "terzaghi", "shape": "strip", "drainage": "drained",
              "B": 2.0, "Df": 1.0, "gamma": 18.0, "c": 10.0, "phi": 30.0}
EC7_STRIP = {"method": "ec7", "shape": "strip", "drainage": "drained",
             "B": 2.0, "Df": 1.0, "gamma": 18.0, "c": 0.0, "phi": 30.0}


def _run(inputs):
    module = registry.get("geotech.bearing_capacity")
    assert module is not None, "geotech.bearing_capacity should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & Meyerhof strip (drained) ───────────────────────────────────

def test_registered_and_ok():
    out = _run(MEY_STRIP)
    assert out["status"] == "ok"


def test_meyerhof_strip_qult_matches_hand_calc():
    v = _vals(_run(MEY_STRIP))
    assert math.isclose(v["q_ult"], 666.4, abs_tol=2.0)
    assert math.isclose(v["Nc"], 30.14, abs_tol=0.2)
    assert math.isclose(v["Nq"], 18.40, abs_tol=0.2)
    assert math.isclose(v["Ngamma"], 15.67, abs_tol=0.2)


def test_meyerhof_depth_factors_use_arctan_above_df_over_b_one():
    """Meyerhof depth factors: D_f/B ≤ 1 linear, D_f/B > 1 arctan.
    D_f/B = 2, φ = 30° (√K_p = 1.732): d_c = 1 + 0.2·1.732·arctan(2) = 1.384
    (the linear form would give 1.693) — and the step states which form applied."""
    out = _run({**MEY_STRIP, "Df": 4.0})  # B=2, D_f/B=2
    assert out["status"] == "ok"
    fac_step = next(s for s in out["steps"] if s["label"].startswith("Correction factors"))
    assert "d_c=1.384" in fac_step["substituted"]
    assert "arctan form, D_f/B = 2.00 > 1" in fac_step["substituted"]
    assert "linear form would give d_c = 1.693" in fac_step["substituted"]
    # The D_f/B ≤ 1 case still uses the linear form (docstring golden: d_c=1.17321).
    shallow = _run(MEY_STRIP)
    shallow_step = next(s for s in shallow["steps"] if s["label"].startswith("Correction factors"))
    assert "d_c=1.173" in shallow_step["substituted"]
    assert "linear form, D_f/B = 0.50 ≤ 1" in shallow_step["substituted"]


def test_allowable_is_ultimate_over_fs():
    out = _run({**MEY_STRIP, "FS": 3.0})
    v = _vals(out)
    # q_allow, q_ult and Q_allow are each reported rounded to 2 dp, so the exact
    # ratio only holds to display precision — compare with an absolute tolerance
    # of one unit in the last place, not a 1e-6 relative tolerance.
    assert math.isclose(v["q_allow"], v["q_ult"] / 3.0, abs_tol=0.01)
    # strip: allowable load per metre = q_all · B
    assert math.isclose(v["Q_allow"], v["q_allow"] * 2.0, abs_tol=0.02)


# ── Undrained (φ = 0) ─────────────────────────────────────────────────────────

def test_meyerhof_square_undrained():
    out = _run(MEY_SQ_UNDR)
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["q_ult"], 560.49, abs_tol=2.0)
    assert math.isclose(v["q_net_ult"], 531.99, abs_tol=2.0)
    assert math.isclose(v["Nc"], 5.14, abs_tol=0.02)
    assert v["Ngamma"] == 0.0  # φ = 0 ⇒ no self-weight term


# ── Terzaghi ──────────────────────────────────────────────────────────────────

def test_terzaghi_strip_qult_matches_hand_calc():
    v = _vals(_run(TERZ_STRIP))
    assert math.isclose(v["q_ult"], 1130.43, abs_tol=3.0)
    assert math.isclose(v["Ngamma"], 19.7, abs_tol=0.05)
    assert math.isclose(v["Nq"], 22.46, abs_tol=0.2)
    assert math.isclose(v["Nc"], 37.17, abs_tol=0.3)


def test_terzaghi_ngamma_is_the_published_table_not_meyerhofs_fit():
    """Audit S9: Terzaghi's N_γ is his published table (Bowles 1988),
    interpolated linearly — never Meyerhof's (N_q−1)·tan(1.4φ), which reads
    119.01 at φ=40° against the published 100.4 (+19%)."""
    from omniciv_compute.modules.geotechnical.bearing_capacity import _terzaghi_ngamma

    for phi, expected in ((0, 0.0), (5, 0.5), (10, 1.2), (20, 5.0), (30, 19.7),
                          (34, 36.0), (40, 100.4), (50, 1153.2)):
        value, _note = _terzaghi_ngamma(phi)
        assert math.isclose(value, expected, abs_tol=0.01), f"φ={phi}"
    # Between tabulated points: linear interpolation (32° is a tabulated point;
    # 37° lies between 36° and 38°; 47° between 46° and 48°).
    assert math.isclose(_terzaghi_ngamma(32)[0], 27.9, abs_tol=0.01)
    assert math.isclose(_terzaghi_ngamma(37)[0], 66.0, abs_tol=0.01)
    assert math.isclose(_terzaghi_ngamma(47)[0], 600.05, abs_tol=0.01)


def test_terzaghi_qult_audit_cases():
    """Audit S9 hand calcs (cohesionless strip, B=2, Df=1, γ=18):
    φ=20° → 223.9 kPa, φ=40° → 3270.1 kPa."""
    for phi, expected in ((20, 223.90), (40, 3270.07)):
        v = _vals(_run({**TERZ_STRIP, "c": 0.0, "phi": phi}))
        assert math.isclose(v["q_ult"], expected, abs_tol=5.0), f"φ={phi}"


def test_terzaghi_factors_step_states_the_table():
    out = _run(TERZ_STRIP)
    step = next(s for s in out["steps"] if s["label"].startswith("Bearing-capacity factors"))
    assert "Terzaghi table" in step["expression"]
    assert "tabulated point" in step["substituted"]
    assert "published table (Bowles 1988)" in step["note"]
    assert "Meyerhof" not in step["substituted"]


def test_terzaghi_undrained_nc_is_5_7():
    v = _vals(_run({"method": "terzaghi", "shape": "strip", "drainage": "undrained",
                    "B": 2.0, "Df": 1.0, "gamma": 18.0, "c": 50.0}))
    assert math.isclose(v["Nc"], 5.7, abs_tol=0.01)


# ── EC7 (partial factors → design resistance) ─────────────────────────────────

def test_ec7_strip_design_resistance():
    out = _run(EC7_STRIP)
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["q_Rd"], 344.1, abs_tol=2.0)
    # design resistance is lower than the unfactored Meyerhof-style capacity
    assert v["q_Rd"] < 666.4


def test_ec7_verifies_design_action():
    out = _run({**EC7_STRIP, "Q": 500.0})  # V_d = 500 kN/m against R_d = q_Rd·B
    v = _vals(out)
    assert "utilization" in v
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert "design_resistance_ok" in checks


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(MEY_STRIP)
    assert len(out["steps"]) >= 6
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "bearing_capacity"
    assert len(plot["curve"]) >= 10
    assert math.isclose(plot["marker"]["B"], 2.0, abs_tol=1e-6)
    # the plot carries the founding depth and footing length for the footing
    # section / 3D block (MEY_STRIP: Df = 1.0 m; strip → L defaults to B)
    assert math.isclose(plot["Df"], 1.0, abs_tol=1e-6)
    assert math.isclose(plot["L"], 2.0, abs_tol=1e-6)
    # the three terms sum to q_ult
    t = plot["terms"]
    assert math.isclose(t["cohesion"] + t["surcharge"] + t["self_weight"], _vals(out)["q_ult"], abs_tol=0.5)


def test_reproducible():
    assert _run(MEY_STRIP)["results"] == _run(MEY_STRIP)["results"]


# ── Water table lowers capacity ────────────────────────────────────────────────

def test_water_table_reduces_capacity():
    dry = _vals(_run(MEY_STRIP))["q_ult"]
    wet = _vals(_run({**MEY_STRIP, "water_table_depth": 0.0, "gamma_sat": 20.0}))["q_ult"]
    assert wet < dry
    assert math.isclose(wet, 377.3, abs_tol=4.0)


# ── Circular & rectangular shapes run ──────────────────────────────────────────

def test_circular_and_rectangular_run():
    circ = _run({"method": "meyerhof", "shape": "circular", "drainage": "drained",
                 "B": 1.5, "Df": 1.0, "gamma": 18.0, "c": 5.0, "phi": 32.0})
    rect = _run({"method": "meyerhof", "shape": "rectangular", "drainage": "drained",
                 "B": 2.0, "L": 3.0, "Df": 1.0, "gamma": 18.0, "c": 5.0, "phi": 32.0})
    assert circ["status"] == "ok" and rect["status"] == "ok"
    assert _vals(circ)["q_ult"] > 0 and _vals(rect)["q_ult"] > 0


# ── footing_size round-trips a known capacity ──────────────────────────────────

def test_footing_size_round_trip():
    base = {"method": "meyerhof", "shape": "square", "drainage": "drained",
            "Df": 1.0, "gamma": 18.0, "c": 5.0, "phi": 28.0, "FS": 3.0}
    cap = _vals(_run({**base, "solve_for": "capacity", "B": 2.5}))
    q_needed = cap["Q_allow"]                      # the allowable load a 2.5 m footing carries
    sized = _run({**base, "solve_for": "footing_size", "Q": q_needed})
    assert sized["status"] == "ok"
    assert math.isclose(_vals(sized)["B"], 2.5, abs_tol=0.05)


def test_footing_size_impossible_load_is_flagged():
    out = _run({"method": "meyerhof", "shape": "square", "drainage": "undrained",
                "Df": 1.0, "gamma": 18.0, "c": 20.0, "solve_for": "footing_size", "Q": 5.0e8})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("cannot be carried" in lim.lower() for lim in out["limitations"])


# ── Input validation ───────────────────────────────────────────────────────────

def test_capacity_requires_width():
    out = _run({"method": "meyerhof", "shape": "strip", "drainage": "drained",
                "gamma": 18.0, "c": 0.0, "phi": 30.0})
    assert out["status"] == "validation_error"


def test_footing_size_requires_load():
    out = _run({"method": "meyerhof", "shape": "square", "drainage": "drained",
                "gamma": 18.0, "c": 5.0, "phi": 30.0, "solve_for": "footing_size"})
    assert out["status"] == "validation_error"


def test_undrained_requires_cohesion():
    out = _run({"method": "meyerhof", "shape": "strip", "drainage": "undrained",
                "B": 2.0, "gamma": 18.0, "c": 0.0})
    assert out["status"] == "validation_error"


def test_rectangular_capacity_requires_length():
    out = _run({"method": "meyerhof", "shape": "rectangular", "drainage": "drained",
                "B": 2.0, "gamma": 18.0, "c": 5.0, "phi": 30.0})
    assert out["status"] == "validation_error"
