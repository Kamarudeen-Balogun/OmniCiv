"""Golden test for geotech.lateral_earth_pressure (retaining-wall earth pressure).

Verifies the module: (a) is registered, (b) reproduces hand-calculated thrusts
for Rankine active/passive and at-rest, (c) folds a surcharge, cohesion (tension
crack) and a water table into the profile correctly, (d) shows Coulomb reducing
to Rankine and wall friction lowering the active pressure, (e) checks a gravity
wall's overturning/sliding/bearing, (f) returns a worked trace + pressure plot,
(g) is reproducible, and (h) rejects ill-posed inputs.

Hand calculations (per metre run):

Rankine active — H=5, γ=18, φ=30°, c=0, level, dry:
    K_a = tan²(45−15) = (1−sin30)/(1+sin30) = 0.5/1.5 = 0.3333
    σ_base = K_a·γ·H = 0.3333·18·5 = 30.0 kPa
    P = ½·K_a·γ·H² = ½·0.3333·18·25 = 75.0 kN/m ;  ȳ = H/3 = 1.6667 m ;  M = 125.0 kN·m/m

Rankine passive — same soil:  K_p = 1/K_a = 3.0 ;  P = ½·3·18·25 = 675.0 kN/m

At-rest (Jaky) — φ=30°:  K_0 = 1−sin30 = 0.5 ;  P = ½·0.5·18·25 = 112.5 kN/m

Active + surcharge q=20 — adds K_a·q = 6.667 kPa over H:
    P = 75.0 + 6.667·5 = 108.33 kN/m ;  ȳ = (75·1.6667 + 33.33·2.5)/108.33 = 1.923 m

Active + cohesion — H=6, γ=17, φ=20°, c=10:
    K_a = 0.4903 ;  z_c = 2c/(γ√K_a) = 20/(17·0.7002) = 1.680 m
    σ_base = 0.4903·17·6 − 2·10·0.7002 = 50.01 − 14.00 = 36.01 kPa
    P = ½·36.01·(6−1.680) = 77.8 kN/m ;  ȳ = (6−1.680)/3 = 1.440 m

Coulomb active, δ=20°, φ=30°, θ=β=0:
    K_a = cos²30 / [cos20·(1+√(sin50·sin30/cos20))²] = 0.75/2.5227 = 0.2973

Water table at top — H=5, γ_sat=20, φ=30°, K_a=0.3333:
    γ′ = 20−9.81 = 10.19 ;  P_soil = ½·0.3333·10.19·25 = 42.46 ;  P_water = ½·9.81·25 = 122.63
    P = 165.08 kN/m  (> 75 dry: hydrostatic pressure dominates)

Gravity-wall stability — H=5, γ=18, φ=30°, active; B=2.5, γ_wall=24:
    W = 24·2.5·5 = 300 ;  M_ot = 75·1.6667 = 125 ;  M_res = 300·1.25 = 375 ;  FS_ot = 3.0
    FS_sl = 300·tan30 / 75 = 173.2/75 = 2.31
    x̄ = (375−125)/300 = 0.8333 ;  e = 1.25−0.8333 = 0.4167 = B/6
    q_toe = 120·(1+1) = 240 ;  q_heel = 120·(1−1) = 0

Bearing (Das Ch. 19, Meyerhof general equation) — foundation φ_f=30°,
c_f=0, γ_f=18 kN/m³, D_f=1.0 m, on the golden wall above:
    B′ = 2.5 − 2·0.4167 = 1.6667 m ;  α = atan(75/300) = 14.04°
    N_c = 30.14, N_q = 18.40, N_γ = 15.67 (Meyerhof, φ=30°)
    depth: D_f/B′ = 0.6 → d_c = 1.2078, d_q = d_γ = 1.1039
    inclination: i_c = i_q = (1−14.04/90)² = 0.7124, i_γ = (1−14.04/30)² = 0.2832
    q_ult = 18·18.40·1.1039·0.7124 + 0.5·18·1.6667·15.67·1.1039·0.2832
          = 260.49 + 73.46 = 333.95 kPa
    FS_bearing = 333.95/240 = 1.39 < 3.0 — the golden wall PASSES
    overturning (3.0) and sliding (2.31) but FAILS bearing: the honest
    flip the audit asked for.
Wider base B=4 (same foundation): W=480, e=0.2604, q_toe=166.88 kPa,
    B′=3.4792, α=8.88°, d_c=1.0996, d_q=d_γ=1.0498, i_c=i_q=0.8124,
    i_γ=0.4956 → q_ult = 282.48 + 255.24 = 537.72 kPa,
    FS_bearing = 537.72/166.88 = 3.22 ≥ 3.0 — passes.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "Das — Principles of Geotechnical Engineering, Ch. 13"

RANK_ACTIVE = {"method": "rankine", "condition": "active", "H": 5.0, "gamma": 18.0, "phi": 30.0}
RANK_PASSIVE = {"method": "rankine", "condition": "passive", "H": 5.0, "gamma": 18.0, "phi": 30.0}
AT_REST = {"method": "rankine", "condition": "at_rest", "H": 5.0, "gamma": 18.0, "phi": 30.0}


def _run(inputs):
    module = registry.get("geotech.lateral_earth_pressure")
    assert module is not None, "geotech.lateral_earth_pressure should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & Rankine active ─────────────────────────────────────────────

def test_registered_and_ok():
    out = _run(RANK_ACTIVE)
    assert out["status"] == "ok"


def test_rankine_active_matches_hand_calc():
    v = _vals(_run(RANK_ACTIVE))
    assert math.isclose(v["K"], 0.3333, abs_tol=0.001)
    assert math.isclose(v["P"], 75.0, abs_tol=0.5)
    assert math.isclose(v["P_h"], 75.0, abs_tol=0.5)
    assert math.isclose(v["y_bar"], 1.6667, abs_tol=0.01)
    assert math.isclose(v["M_overturn"], 125.0, abs_tol=1.0)
    assert math.isclose(v["sigma_base"], 30.0, abs_tol=0.5)


def test_rankine_passive_is_reciprocal():
    v = _vals(_run(RANK_PASSIVE))
    assert math.isclose(v["K"], 3.0, abs_tol=0.01)
    assert math.isclose(v["P"], 675.0, abs_tol=3.0)


def test_at_rest_jaky():
    v = _vals(_run(AT_REST))
    assert math.isclose(v["K"], 0.5, abs_tol=0.005)
    assert math.isclose(v["P"], 112.5, abs_tol=1.0)


def test_at_rest_ocr_raises_k0():
    nc = _vals(_run(AT_REST))["K"]
    oc = _vals(_run({**AT_REST, "OCR": 4.0}))["K"]
    assert oc > nc  # over-consolidation increases the at-rest coefficient


def test_at_rest_cohesive_has_no_cohesion_term():
    """At rest there is no limiting state and no cohesion intercept:
    σ_h = K₀·σ′_v (+ u). c=20 kPa, φ=30°, H=5 m, γ=18 → σ_h(base) = 45 kPa,
    P = ½·K₀·γ·H² = 112.5 kN/m (the +2c√K₀ term would give 73.28 kPa / 253.92 kN/m)."""
    out = _run({**AT_REST, "c": 20.0})
    v = _vals(out)
    assert math.isclose(v["K"], 0.5, abs_tol=0.005)
    assert math.isclose(v["sigma_base"], 45.0, abs_tol=0.5)
    assert math.isclose(v["P"], 112.5, abs_tol=1.0)
    base_step = next(s for s in out["steps"] if s["label"].startswith("Vertical effective stress"))
    assert "no cohesion term at rest" in (base_step.get("note") or "")


# ── Surcharge ─────────────────────────────────────────────────────────────────

def test_surcharge_increases_thrust_and_raises_line_of_action():
    base = _vals(_run(RANK_ACTIVE))
    sur = _vals(_run({**RANK_ACTIVE, "surcharge": 20.0}))
    assert math.isclose(sur["P"], 108.33, abs_tol=0.5)
    assert math.isclose(sur["y_bar"], 1.923, abs_tol=0.02)
    assert sur["y_bar"] > base["y_bar"]  # uniform surcharge acts higher, lifts the resultant


# ── Cohesion & tension crack ──────────────────────────────────────────────────

def test_cohesion_tension_crack():
    out = _run({"method": "rankine", "condition": "active", "H": 6.0, "gamma": 17.0, "phi": 20.0, "c": 10.0})
    v = _vals(out)
    assert math.isclose(v["K"], 0.4903, abs_tol=0.002)
    assert math.isclose(v["z_crack"], 1.680, abs_tol=0.02)
    assert math.isclose(v["sigma_base"], 36.01, abs_tol=0.5)
    assert math.isclose(v["P"], 77.8, abs_tol=1.0)
    assert math.isclose(v["y_bar"], 1.440, abs_tol=0.03)


# ── Coulomb ───────────────────────────────────────────────────────────────────

def test_coulomb_reduces_to_rankine():
    # δ=θ=β=0 ⇒ Coulomb K_a = Rankine K_a
    v = _vals(_run({"method": "coulomb", "condition": "active", "H": 5.0, "gamma": 18.0, "phi": 30.0}))
    assert math.isclose(v["K"], 0.3333, abs_tol=0.001)


def test_coulomb_wall_friction_lowers_active_and_adds_vertical():
    v = _vals(_run({"method": "coulomb", "condition": "active", "H": 5.0, "gamma": 18.0, "phi": 30.0, "delta_deg": 20.0}))
    assert math.isclose(v["K"], 0.2973, abs_tol=0.002)  # wall friction reduces K_a from 0.333
    assert v["P_h"] < v["P"]                              # inclined resultant: horizontal < total
    assert v.get("P_v", 0.0) > 0.0                        # downward vertical component appears


# ── Water table ───────────────────────────────────────────────────────────────

def test_water_table_adds_hydrostatic_thrust():
    dry = _vals(_run(RANK_ACTIVE))["P"]
    wet = _vals(_run({**RANK_ACTIVE, "water_table_depth": 0.0, "gamma_sat": 20.0}))
    assert "P_water" in wet
    assert math.isclose(wet["P_water"], 122.63, abs_tol=1.0)
    assert math.isclose(wet["P"], 165.08, abs_tol=2.0)
    assert wet["P"] > dry  # hydrostatic pressure more than offsets the reduced effective weight


# ── Gravity-wall stability ────────────────────────────────────────────────────

def test_wall_stability_matches_hand_calc():
    out = _run({**RANK_ACTIVE, "solve_for": "wall_stability", "base_width": 2.5, "wall_unit_weight": 24.0})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["W"], 300.0, abs_tol=0.5)
    assert math.isclose(v["FS_overturning"], 3.0, abs_tol=0.05)
    assert math.isclose(v["FS_sliding"], 2.31, abs_tol=0.05)
    assert math.isclose(v["e"], 0.4167, abs_tol=0.01)
    assert math.isclose(v["q_toe"], 240.0, abs_tol=2.0)
    assert math.isclose(v["q_heel"], 0.0, abs_tol=2.0)


def test_wall_stability_thin_base_flags_overturning():
    out = _run({**RANK_ACTIVE, "solve_for": "wall_stability", "base_width": 1.0, "wall_unit_weight": 24.0})
    v = _vals(out)
    assert v["FS_overturning"] < 2.0        # a thin base is unsafe against overturning
    assert out["status"] == "anomaly"       # flagged, not silently passed
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["overturning_ok"] is False


# ── Bearing capacity of the foundation soil (Das Ch. 19) ─────────────────────

FOUND = {"foundation_phi": 30.0, "foundation_c": 0.0,
         "foundation_gamma": 18.0, "foundation_depth": 1.0}
WALL = {**RANK_ACTIVE, "solve_for": "wall_stability", "base_width": 2.5,
        "wall_unit_weight": 24.0}


def test_wall_bearing_golden_wall_fails_honest_flip():
    # The golden wall passes overturning (3.0) and sliding (2.31) but the
    # foundation soil cannot carry the 240 kPa toe pressure: FS = 1.39.
    out = _run({**WALL, **FOUND})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert math.isclose(v["q_ult"], 333.95, abs_tol=0.5)
    assert math.isclose(v["FS_bearing"], 1.39, abs_tol=0.02)
    assert math.isclose(v["FS_overturning"], 3.0, abs_tol=0.05)
    assert math.isclose(v["FS_sliding"], 2.31, abs_tol=0.05)
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_ok"] is False
    assert checks["overturning_ok"] is True and checks["sliding_ok"] is True
    assert any(s["label"].startswith("Bearing capacity") for s in out["steps"])


def test_wall_bearing_wider_base_passes():
    out = _run({**WALL, "base_width": 4.0, **FOUND})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["q_ult"], 537.72, abs_tol=0.5)
    assert math.isclose(v["FS_bearing"], 3.22, abs_tol=0.02)
    assert {c["name"]: c["passed"] for c in out["checks"]}["bearing_ok"] is True


def test_wall_bearing_not_checked_without_foundation_inputs():
    # No foundation soil given: no bearing check, no silent defaulting —
    # the run stays ok on overturning/sliding and says the check was skipped.
    out = _run(WALL)
    assert out["status"] == "ok"
    assert "q_ult" not in _vals(out) and "FS_bearing" not in _vals(out)
    assert not any(c["name"] == "bearing_ok" for c in out["checks"])
    assert any("NOT checked" in lim and "foundation_phi" in lim
               for lim in out["limitations"])


def test_wall_bearing_partial_foundation_inputs_rejected():
    out = _run({**WALL, "foundation_phi": 30.0})
    assert out["status"] == "validation_error"


def test_wall_bearing_fails_when_resultant_leaves_the_base():
    # B = 1.0 m: the resultant is outside the base (e = 1.042 m), so there
    # is no contact width left — the bearing check fails without a number.
    out = _run({**WALL, "base_width": 1.0, **FOUND})
    assert out["status"] == "anomaly"
    assert "q_ult" not in _vals(out)
    assert {c["name"]: c["passed"] for c in out["checks"]}["bearing_ok"] is False


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(RANK_ACTIVE)
    assert len(out["steps"]) >= 4
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "earth_pressure"
    assert len(plot["profile"]) >= 10
    assert math.isclose(plot["resultant"]["P"], 75.0, abs_tol=0.5)
    # pressure grows to K·γ·H at the base
    assert math.isclose(plot["profile"][-1]["total"], 30.0, abs_tol=0.5)


def test_reproducible():
    assert _run(RANK_ACTIVE)["results"] == _run(RANK_ACTIVE)["results"]


# ── Input validation ──────────────────────────────────────────────────────────

def test_at_rest_requires_phi_or_override():
    out = _run({"method": "rankine", "condition": "at_rest", "H": 5.0, "gamma": 18.0, "phi": 0.0})
    assert out["status"] == "validation_error"


def test_wall_stability_requires_base_width():
    out = _run({**RANK_ACTIVE, "solve_for": "wall_stability"})
    assert out["status"] == "validation_error"


def test_steep_cohesionless_backfill_rejected():
    out = _run({"method": "rankine", "condition": "active", "H": 5.0, "gamma": 18.0, "phi": 20.0, "beta_deg": 25.0})
    assert out["status"] == "validation_error"  # β ≥ φ for c=0


def test_passive_runs_with_cohesion():
    out = _run({"method": "rankine", "condition": "passive", "H": 4.0, "gamma": 18.0, "phi": 0.0, "c": 30.0})
    assert out["status"] == "ok"
    assert _vals(out)["P"] > 0
