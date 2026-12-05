"""Golden test for geotech.slope_stability (factor of safety of a soil slope).

Verifies the module: (a) is registered, (b) reproduces hand-calculated factors of
safety for the infinite slope (dry cohesionless, cohesive, parallel seepage and a
pore-pressure ratio), (c) reproduces Culmann's planar-wedge critical height and
the cohesionless limit, (d) reproduces a hand-integrated φ=0 circular slip and
shows Bishop ≥ Fellenius with pore pressure lowering FS, (e) solves for the
critical height, (f) returns a worked trace + plot, (g) is reproducible, (h)
rejects ill-posed inputs and reports an impossible circle honestly, and (i)
reports a slope below FS = 1 as a failed stability check (status anomaly) —
FS = 1.000 at limiting equilibrium passes.

Hand calculations
-----------------
INFINITE SLOPE  FS = [c' + (γz cos²β − u)tanφ'] / (γz sinβ cosβ)

  dry cohesionless — γ=18, φ'=30°, β=20°, z=3:
      FS = tanφ'/tanβ = tan30/tan20 = 0.57735/0.36397 = 1.586  (independent of z, γ)

  cohesive — γ=20, φ'=25°, c'=10, β=30°, z=4, dry:
      σ_n = 20·4·cos²30 = 60 ;  τ = 20·4·sin30·cos30 = 34.641
      τ_f = 10 + 60·tan25 = 37.978 ;  FS = 37.978/34.641 = 1.096

  parallel seepage — γ_sat=20, φ'=30°, c'=0, β=15°, z=5:
      FS = (γ'/γ_sat)(tanφ'/tanβ) = (10.19/20)(tan30/tan15) = 0.5095·2.1547 = 1.098

  pore-pressure ratio — γ=20, φ'=28°, c'=0, β=18°, z=4, r_u=0.3:
      σ_n = 20·4·cos²18 = 72.361 ;  u = 0.3·20·4 = 24 ;  τ = 20·4·sin18·cos18 = 23.511
      τ_f = (72.361−24)·tan28 = 25.716 ;  FS = 25.716/23.511 = 1.094

  critical slip depth — γ=20, φ'=25°, c'=10, β=30°, FS=1:
      z_c = c'/[γ cosβ(sinβ − cosβ tanφ')] = 10/[20·0.86603·0.096156] = 6.00 m

PLANAR (CULMANN)  FS(θ) = [c'(H/sinθ) + N' tanφ']/(V sinθ),  N' = V cosθ − U,
  U = r_u·γ·A/cosθ (pore force on the plane; ∫depth·ds = A/cosθ exactly),
  V = ½γH²(cotθ−cotβ), A = ½H²sin(β−θ)/(sinθ sinβ)

  critical height — β=60°, φ'=20°, c'=15, γ=18, FS=1:
      H_c = (4c'/γ)·sinβ cosφ'/(1−cos(β−φ')) = (60/18)·(0.86603·0.93969)/0.233956 = 11.59 m
      θ_cr = (β+φ')/2 = 40°  ⇒  at H = 11.59, FS_min = 1.000 at θ = 40°

  critical height, wet (r_u = 0.3) — same slope: H_c = 8.24 m;
  at H = 11.5948 with r_u = 0.3: FS = 0.778 at θ = 39.4°
      (U = 299.87 kN/m, N = 596.00, N' = 296.13 — pore pressure halves the
      frictional resistance; the dry code gave FS = 1.000 for this case too,
      which was the S11 bug: the wedge ignored r_u)

  cohesionless — β=35°, φ'=30°, c'=0:  FS = tanφ'/tanβ = tan30/tan35 = 0.8245 (independent of H)
  cohesionless, wet (r_u = 0.3) — β=35°, φ'=30°, c'=0, H=8:
      FS = 0.4567 at θ → β; closed-form limit FS = tanφ'(cos²β − r_u)/(sinβ cosβ)
      = 0.57735·(0.6710−0.3)/0.4698 = 0.4559

SLICES (CIRCULAR)  toe at origin, β=45°, H=10 (crest edge at x=10), centre (5,12), R=13
  (passes through the toe: √(5²+12²)=13). φ=0, c'=30, γ=18, hand-integrated mass:
      A = 110.20 m² ;  x̄ = 9.688 ;  d = x̄−x_c = 4.688 ;  arc angle Δθ = 1.8112 rad
      L_arc = R·Δθ = 23.55 m ;  ΣW sinα = γA·d/R = 715.4
      FS = c'·L_arc/ΣW sinα = 30·23.55/715.4 = 0.987   (Bishop = Fellenius when φ=0)
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "Das — Principles of Geotechnical Engineering, Ch. 15"

INF_DRY = {"method": "infinite", "gamma": 18.0, "phi": 30.0, "slope_angle_deg": 20.0, "z": 3.0}
INF_COH = {"method": "infinite", "gamma": 20.0, "phi": 25.0, "c": 10.0, "slope_angle_deg": 30.0, "z": 4.0}
INF_SEEP = {"method": "infinite", "gamma": 20.0, "gamma_sat": 20.0, "phi": 30.0, "slope_angle_deg": 15.0, "z": 5.0, "seepage_parallel": True}
INF_RU = {"method": "infinite", "gamma": 20.0, "phi": 28.0, "slope_angle_deg": 18.0, "z": 4.0, "r_u": 0.3}

# Culmann critical height H_c = 11.5948 m for β=60, φ=20, c=15, γ=18.
PLANAR_HC = {"method": "planar", "gamma": 18.0, "phi": 20.0, "c": 15.0, "slope_angle_deg": 60.0, "H": 11.5948}
PLANAR_COH0 = {"method": "planar", "gamma": 19.0, "phi": 30.0, "c": 0.0, "slope_angle_deg": 35.0, "H": 8.0}

# Toe circle through (0,0): centre (5,12), R=13, on a β=45° H=10 slope.
CIRCLE = {"circle_x": 5.0, "circle_y": 12.0, "circle_R": 13.0, "slope_angle_deg": 45.0, "H": 10.0, "gamma": 18.0}
SLICES_PHI0 = {"method": "slices", "c": 30.0, "phi": 0.0, **CIRCLE}
SLICES_DRAINED = {"method": "slices", "c": 30.0, "phi": 25.0, **CIRCLE}


def _run(inputs):
    module = registry.get("geotech.slope_stability")
    assert module is not None, "geotech.slope_stability should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & infinite slope ─────────────────────────────────────────────

def test_registered_and_ok():
    assert _run(INF_DRY)["status"] == "ok"


def test_infinite_dry_cohesionless():
    v = _vals(_run(INF_DRY))
    assert math.isclose(v["FS"], 1.586, abs_tol=0.005)   # tanφ'/tanβ


def test_infinite_fs_independent_of_depth_when_cohesionless():
    shallow = _vals(_run(INF_DRY))["FS"]
    deep = _vals(_run({**INF_DRY, "z": 6.0}))["FS"]
    assert math.isclose(shallow, deep, abs_tol=1e-6)     # dry cohesionless: FS(z) constant


def test_infinite_with_cohesion():
    v = _vals(_run(INF_COH))
    assert math.isclose(v["FS"], 1.096, abs_tol=0.01)
    assert math.isclose(v["tau"], 34.641, abs_tol=0.1)
    assert math.isclose(v["tau_f"], 37.978, abs_tol=0.2)


def test_infinite_parallel_seepage():
    v = _vals(_run(INF_SEEP))
    assert math.isclose(v["FS"], 1.098, abs_tol=0.01)    # (γ'/γ_sat)(tanφ'/tanβ)


def test_infinite_pore_pressure_ratio_reduces_fs():
    v = _vals(_run(INF_RU))
    assert math.isclose(v["FS"], 1.094, abs_tol=0.01)
    dry = _vals(_run({**INF_RU, "r_u": 0.0}))["FS"]
    assert v["FS"] < dry                                  # pore pressure lowers FS


def test_infinite_critical_depth():
    out = _run({"method": "infinite", "solve_for": "critical_height",
                "gamma": 20.0, "phi": 25.0, "c": 10.0, "slope_angle_deg": 30.0, "z": 4.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["H_c"], 6.00, abs_tol=0.1)


# ── Planar (Culmann) ──────────────────────────────────────────────────────────

def test_planar_at_critical_height_fs_is_unity():
    v = _vals(_run(PLANAR_HC))
    assert math.isclose(v["FS"], 1.000, abs_tol=0.01)        # H = H_c ⇒ FS = 1
    assert math.isclose(v["theta_crit"], 40.0, abs_tol=1.0)  # θ_cr = (β+φ')/2


def test_planar_fs_decreases_with_height():
    low = _vals(_run({**PLANAR_HC, "H": 8.0}))["FS"]
    high = _vals(_run({**PLANAR_HC, "H": 15.0}))["FS"]
    assert low > 1.0 > high                                  # H below/above the critical height
    assert _run({**PLANAR_HC, "H": 8.0})["status"] == "ok"   # below H_c: stable
    assert _run({**PLANAR_HC, "H": 15.0})["status"] == "anomaly"  # above H_c: fails fs_stable


def test_planar_cohesionless_limit():
    out = _run(PLANAR_COH0)
    v = _vals(out)
    assert math.isclose(v["FS"], 0.8245, abs_tol=0.02)       # tanφ'/tanβ, independent of H
    tall = _vals(_run({**PLANAR_COH0, "H": 20.0}))["FS"]
    assert math.isclose(v["FS"], tall, abs_tol=0.02)
    assert out["status"] == "anomaly"                        # FS < 1: fails the stability check


def test_planar_critical_height():
    out = _run({"method": "planar", "solve_for": "critical_height",
                "gamma": 18.0, "phi": 20.0, "c": 15.0, "slope_angle_deg": 60.0, "H": 10.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["H_c"], 11.59, abs_tol=0.2)


def test_planar_pore_pressure_reduces_fs():
    """Audit S11: the Culmann wedge now carries r_u — U = r_u·γ·A/cosθ on the
    plane, N' = N − U. At the dry critical height (FS = 1.000) with r_u = 0.3
    the slope fails (FS = 0.778); the old code returned 1.000 for both."""
    dry = _vals(_run(PLANAR_HC))["FS"]
    wet = _vals(_run({**PLANAR_HC, "r_u": 0.3}))["FS"]
    assert math.isclose(dry, 1.000, abs_tol=0.01)
    assert math.isclose(wet, 0.778, abs_tol=0.02)
    assert wet < dry
    out = _run({**PLANAR_HC, "r_u": 0.3})
    pore_step = next(s for s in out["steps"] if s["label"].startswith("Pore pressure on the trial plane"))
    assert "U = 0.3·18" in pore_step["substituted"]
    assert math.isclose(pore_step["value"], 299.87, abs_tol=1.0)
    fs_step = next(s for s in out["steps"] if s["label"].startswith("Factor of safety on the critical plane"))
    assert "N' is the effective normal" in fs_step["note"]


def test_planar_wet_critical_height():
    """Audit S11: H_c shrinks from 11.59 m (dry) to 8.24 m at r_u = 0.3."""
    dry = _vals(_run({"method": "planar", "solve_for": "critical_height",
                      "gamma": 18.0, "phi": 20.0, "c": 15.0, "slope_angle_deg": 60.0,
                      "H": 10.0}))["H_c"]
    wet = _vals(_run({"method": "planar", "solve_for": "critical_height",
                      "gamma": 18.0, "phi": 20.0, "c": 15.0, "slope_angle_deg": 60.0,
                      "H": 10.0, "r_u": 0.3}))["H_c"]
    assert math.isclose(dry, 11.59, abs_tol=0.2)
    assert math.isclose(wet, 8.24, abs_tol=0.2)
    assert wet < dry


def test_planar_cohesionless_wet_limit():
    """Audit S11: cohesionless β=35°, φ'=30°, r_u=0.3 → FS = 0.4567 at θ→β,
    against the closed-form limit tanφ'(cos²β − r_u)/(sinβ cosβ) = 0.4559."""
    v = _vals(_run({**PLANAR_COH0, "r_u": 0.3}))
    assert math.isclose(v["FS"], 0.4567, abs_tol=0.02)
    assert math.isclose(v["theta_crit"], 35.0, abs_tol=1.0)


# ── Stability check (FS ≥ 1) ──────────────────────────────────────────────────

def _failures(out):
    return [c["name"] for c in out["checks"] if not c["passed"]]


def _stability_step(out):
    return next(s for s in out["steps"] if s["label"].startswith("Stability check"))


def test_fs_below_one_fails_stability_check():
    """A wet planar slope at FS = 0.778 fails exactly one check — fs_stable —
    and the result reports anomaly, not ok. The number and the verdict agree."""
    out = _run({**PLANAR_HC, "r_u": 0.3})
    assert out["status"] == "anomaly"
    assert _failures(out) == ["fs_stable"]
    step = _stability_step(out)
    assert "FS = 0.778 vs 1.0" in step["substituted"]
    assert "FAILS" in step["substituted"]
    assert "cannot stand as configured" in step["note"]
    assert "flattening the slope" in step["note"]


def test_fs_exactly_one_passes():
    """FS = 1.000 at the critical height is limiting equilibrium, not failure:
    it passes. The check judges the FS as reported (three decimals) — the raw
    search value here is 0.9999981, which the engine reports as 1.000."""
    out = _run(PLANAR_HC)
    assert out["status"] == "ok"
    assert _failures(out) == []
    step = _stability_step(out)
    assert "FS = 1.000 vs 1.0" in step["substituted"]
    assert "limiting equilibrium" in step["substituted"]
    assert "limiting equilibrium" in step["note"]


def test_fs_above_one_passes_with_margin():
    out = _run(INF_DRY)
    assert out["status"] == "ok"
    assert _failures(out) == []
    step = _stability_step(out)
    assert "FS = 1.586 vs 1.0" in step["substituted"]
    assert "stable with margin 0.586" in step["substituted"]


def test_infinite_below_one_fails():
    """An infinite slope whose pore pressure wipes out the friction (FS = 0.289)
    fails exactly fs_stable; fs_positive still passes — the FS is positive,
    just below 1."""
    out = _run({"method": "infinite", "gamma": 20.0, "phi": 25.0, "c": 10.0,
                "slope_angle_deg": 30.0, "z": 4.0, "r_u": 0.9})
    assert out["status"] == "anomaly"
    assert _failures(out) == ["fs_stable"]
    assert "FS = 0.289 vs 1.0" in _stability_step(out)["substituted"]


def test_slices_below_one_fails_on_bishop():
    """The method of slices is judged on Bishop's FS (the design value): the
    φ=0 hand-integrated circle at FS_Bishop = 0.978 fails exactly fs_stable."""
    out = _run(SLICES_PHI0)
    assert out["status"] == "anomaly"
    assert _failures(out) == ["fs_stable"]
    step = _stability_step(out)
    assert "FS_{Bishop} = 0.978 vs 1.0" in step["substituted"]


def test_dry_cases_stay_ok():
    """Every dry case that stood before still stands: planar below the critical
    height, the dry infinite slope, the drained circle, and the critical-height
    solves themselves (their FS at the given size is above 1)."""
    assert _run({**PLANAR_HC, "H": 8.0})["status"] == "ok"
    assert _run(INF_DRY)["status"] == "ok"
    assert _run(SLICES_DRAINED)["status"] == "ok"
    assert _run({"method": "planar", "solve_for": "critical_height",
                 "gamma": 18.0, "phi": 20.0, "c": 15.0, "slope_angle_deg": 60.0,
                 "H": 10.0})["status"] == "ok"
    assert _run({"method": "infinite", "solve_for": "critical_height",
                 "gamma": 20.0, "phi": 25.0, "c": 10.0, "slope_angle_deg": 30.0,
                 "z": 4.0})["status"] == "ok"


# ── Method of slices (circular) ───────────────────────────────────────────────

def test_slices_phi0_matches_hand_integration():
    out = _run(SLICES_PHI0)
    assert out["status"] == "anomaly"       # FS = 0.978 < 1: the hand-integrated circle is unstable
    assert [c["name"] for c in out["checks"] if not c["passed"]] == ["fs_stable"]
    v = _vals(out)
    assert math.isclose(v["FS_fellenius"], 0.987, abs_tol=0.02)
    assert math.isclose(v["FS_bishop"], v["FS_fellenius"], abs_tol=0.01)  # φ=0 ⇒ identical


def test_slices_bishop_at_least_fellenius_and_friction_helps():
    out = _run(SLICES_DRAINED)
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["FS_bishop"] >= v["FS_fellenius"] - 0.02
    assert 0.5 < v["FS_bishop"] < 3.0
    assert v["FS_bishop"] > _vals(_run(SLICES_PHI0))["FS_bishop"]  # adding φ' raises FS


def test_slices_pore_pressure_reduces_fs():
    dry = _vals(_run(SLICES_DRAINED))["FS_bishop"]
    wet = _vals(_run({**SLICES_DRAINED, "r_u": 0.4}))["FS_bishop"]
    assert wet < dry


def test_slices_converge_with_more_slices():
    coarse = _vals(_run({**SLICES_DRAINED, "n_slices": 30}))["FS_bishop"]
    fine = _vals(_run({**SLICES_DRAINED, "n_slices": 120}))["FS_bishop"]
    assert math.isclose(coarse, fine, abs_tol=0.02)


def test_slices_circle_without_mass_is_anomaly():
    out = _run({"method": "slices", "c": 30.0, "phi": 20.0, "gamma": 18.0,
                "slope_angle_deg": 45.0, "H": 10.0,
                "circle_x": 5.0, "circle_y": 50.0, "circle_R": 5.0})
    assert out["status"] == "anomaly"          # a circle floating above the slope
    assert out["results"] == []


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(SLICES_DRAINED)
    assert len(out["steps"]) >= 3
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "slope_stability"
    assert plot["method"] == "slices"
    assert len(plot["slices"]) >= 10
    assert "circle" in plot


def test_infinite_plot_has_fs_curve():
    plot = _run(INF_DRY)["plots"][0]
    assert plot["method"] == "infinite"
    assert len(plot["fs_vs_angle"]) >= 5
    assert plot["operating"]["angle_deg"] == 20.0


def test_planar_plot_has_theta_curve():
    plot = _run(PLANAR_HC)["plots"][0]
    assert plot["method"] == "planar"
    assert len(plot["fs_vs_theta"]) >= 10
    assert math.isclose(plot["theta_crit_deg"], 40.0, abs_tol=1.0)


def test_reproducible():
    assert _run(SLICES_DRAINED)["results"] == _run(SLICES_DRAINED)["results"]


# ── Input validation ──────────────────────────────────────────────────────────

def test_infinite_requires_slip_depth():
    out = _run({"method": "infinite", "gamma": 18.0, "phi": 30.0, "slope_angle_deg": 20.0})
    assert out["status"] == "validation_error"


def test_slices_requires_circle():
    out = _run({"method": "slices", "gamma": 18.0, "phi": 25.0, "c": 10.0, "slope_angle_deg": 45.0, "H": 10.0})
    assert out["status"] == "validation_error"


def test_critical_height_not_allowed_for_slices():
    out = _run({**SLICES_DRAINED, "solve_for": "critical_height"})
    assert out["status"] == "validation_error"


def test_no_strength_rejected():
    out = _run({"method": "infinite", "gamma": 18.0, "phi": 0.0, "c": 0.0, "slope_angle_deg": 20.0, "z": 3.0})
    assert out["status"] == "validation_error"
