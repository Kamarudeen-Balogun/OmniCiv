"""Golden tests for env.sedimentation (discrete / Type I particle settling).

Verifies the module: (a) is registered, (b) reproduces hand-calculated settling
velocities by Stokes' law (laminar closed form) and by the iterated general drag
law (transitional / Newton), (c) classifies the regime from the particle Reynolds
number, (d) computes the surface overflow rate, removal efficiency and detention
time for a basin, (e) inverts to the required basin area and to the critical
(smallest fully-removed) particle and round-trips itself, (f) honours fluid-property
overrides and temperature, (g) returns a worked trace + settling-curve plot and is
reproducible, and (h) rejects ill-posed inputs and reports a floating particle
honestly.

Hand calculations (water at 20 °C: ρ = 998.23 kg/m³, μ = 1.0019e-3 Pa·s,
ν = 1.0037e-6 m²/s; sand ρp = 2650 kg/m³)
-----------------------------------------------------------------------------
STOKES (flagship)  d = 0.02 mm, Q = 8000 m³/d, A = 200 m², H = 3 m
    vs = g(ρp−ρ)d²/(18μ) = 9.81·1651.77·(2e-5)²/(18·1.0019e-3) = 3.594e-4 m/s
       = 0.3594 mm/s = 31.06 m/d
    Re_p = vs·d/ν = 3.594e-4·2e-5/1.0037e-6 = 7.16e-3 (≤ 1 ⇒ Stokes)
    vo = Q/A = 8000/200 = 40 m/d ;  E = vs/vo = 31.06/40 = 77.6 %
    t_d = A·H/Q = 200·3/8000 = 0.075 d = 1.8 h

TRANSITIONAL  d = 1 mm  (Stokes seed vs0 = 0.899 m/s ⇒ Re0 = 895 > 1, iterate)
    converges to vs ≈ 0.175 m/s = 175 mm/s, Re_p ≈ 175  (1 < Re < 1000)

NEWTON  d = 5 mm  ⇒  vs ≈ 0.51 m/s = 515 mm/s, Re_p ≈ 2560  (Re ≥ 1000)

AREA  design particle d = 0.05 mm, Q = 5000 m³/d
    vs = 2.246e-3 m/s = 194.1 m/d ;  A = Q/vs = 5000/194.1 = 25.8 m²

DIAMETER  Q = 8000 m³/d, A = 200 m² ⇒ vo = 40 m/d
    d* = √(18μ·vo/(g(ρp−ρ))) = 0.0227 mm  (Re_p = 0.010 ≤ 1 ⇒ Stokes)
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "Discrete (Type I) settling — Stokes / Newton drag (Davis & Cornwell, Introduction to Environmental Engineering)"

# Flagship: fine silt, partial removal in a primary-clarifier-sized basin.
FLAGSHIP = {"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0,
            "temperature": 20.0, "flow": 8000.0, "surface_area": 200.0, "depth": 3.0}


def _run(inputs):
    module = registry.get("env.sedimentation")
    assert module is not None, "env.sedimentation should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & flagship (Stokes, partial removal) ─────────────────────────

def test_registered_and_ok():
    assert _run(FLAGSHIP)["status"] == "ok"


def test_flagship_matches_hand_calc():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["vs"], 0.3594, abs_tol=0.01)      # mm/s
    assert math.isclose(v["vo"], 40.0, abs_tol=1e-6)        # m/d (= Q/A)
    assert math.isclose(v["removal"], 77.6, abs_tol=1.5)    # %
    assert math.isclose(v["t_detention"], 1.8, abs_tol=0.05)  # h
    assert v["Re_p"] < 1.0                                   # laminar


def test_flagship_regime_is_stokes():
    plot = _run(FLAGSHIP)["plots"][0]
    assert plot["operating"]["regime"] == "stokes"


def test_length_width_equals_surface_area():
    by_area = _vals(_run(FLAGSHIP))["removal"]
    by_lw = _vals(_run({**FLAGSHIP, "surface_area": None, "length": 20.0, "width": 10.0}))["removal"]
    assert math.isclose(by_area, by_lw, abs_tol=1e-9)


# ── Full removal (fast particle, vs ≥ vo) ─────────────────────────────────────

def test_large_particle_fully_removed():
    v = _vals(_run({**FLAGSHIP, "diameter": 0.05}))
    assert math.isclose(v["removal"], 100.0, abs_tol=1e-6)


# ── Velocity mode (Stokes closed form) ────────────────────────────────────────

def test_velocity_mode_stokes():
    v = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0, "temperature": 20.0}))
    assert math.isclose(v["vs"], 2.2463, abs_tol=0.03)       # mm/s
    assert math.isclose(v["Re_p"], 0.112, abs_tol=0.01)
    assert _run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0})["plots"][0]["operating"]["regime"] == "stokes"


# ── Transitional regime (iterated general drag law) ───────────────────────────

def test_transitional_regime_iterates():
    out = _run({"solve_for": "velocity", "diameter": 1.0, "particle_density": 2650.0, "temperature": 20.0})
    v = _vals(out)
    assert out["plots"][0]["operating"]["regime"] == "transitional"
    assert math.isclose(v["vs"], 175.3, abs_tol=4.0)         # mm/s
    assert math.isclose(v["Re_p"], 175.0, abs_tol=6.0)
    # the drag iteration must be shown, and it must fall well below the Stokes seed
    assert any("Drag iteration" in s["label"] for s in out["steps"])
    assert any("converged" in s["label"].lower() for s in out["steps"])


def test_transitional_below_stokes_overestimate():
    # A 1 mm grain: Stokes would give ~0.9 m/s; the true transitional value is ~0.175 m/s.
    v_true = _vals(_run({"solve_for": "velocity", "diameter": 1.0, "particle_density": 2650.0}))["vs"]
    v_forced = _vals(_run({"solve_for": "velocity", "drag_law": "stokes",
                           "diameter": 1.0, "particle_density": 2650.0}))["vs"]
    assert v_forced > 3.0 * v_true                            # Stokes grossly overestimates here


def test_forced_stokes_out_of_range_flagged():
    out = _run({"solve_for": "velocity", "drag_law": "stokes", "diameter": 1.0, "particle_density": 2650.0})
    assert any("stokes" in lim.lower() for lim in out["limitations"])


# ── Newton regime ─────────────────────────────────────────────────────────────

def test_newton_regime():
    out = _run({"solve_for": "velocity", "diameter": 5.0, "particle_density": 2650.0, "temperature": 20.0})
    v = _vals(out)
    assert out["plots"][0]["operating"]["regime"] == "newton"
    assert v["Re_p"] >= 1000.0
    assert 400.0 < v["vs"] < 650.0                            # mm/s, ballpark 515


# ── Area solve (size the basin for a design particle) ─────────────────────────

def test_area_solve():
    v = _vals(_run({"solve_for": "area", "diameter": 0.05, "particle_density": 2650.0,
                    "temperature": 20.0, "flow": 5000.0}))
    assert math.isclose(v["surface_area"], 25.76, abs_tol=0.4)  # m²
    assert math.isclose(v["vo"], 194.1, abs_tol=1.0)            # m/d (= vs of design particle)


# ── Diameter solve (smallest fully-removed particle) ──────────────────────────

def test_diameter_solve_stokes_closed_form():
    v = _vals(_run({"solve_for": "diameter", "particle_density": 2650.0, "temperature": 20.0,
                    "flow": 8000.0, "surface_area": 200.0}))
    assert math.isclose(v["d_crit"], 0.0227, abs_tol=0.001)     # mm
    assert math.isclose(v["vo"], 40.0, abs_tol=1e-6)            # m/d


def test_diameter_solve_round_trips_to_full_removal():
    # The critical particle for this basin should be ~100 % removed in the same basin.
    d_crit = _vals(_run({"solve_for": "diameter", "particle_density": 2650.0,
                         "flow": 8000.0, "surface_area": 200.0}))["d_crit"]
    v = _vals(_run({"solve_for": "efficiency", "diameter": d_crit, "particle_density": 2650.0,
                    "flow": 8000.0, "surface_area": 200.0}))
    assert math.isclose(v["removal"], 100.0, abs_tol=0.5)


def test_flagship_particle_smaller_than_critical():
    # Flagship d = 0.02 mm is only 77.6 % removed, so it must be below the 0.0227 mm cutoff.
    d_crit = _vals(_run({"solve_for": "diameter", "particle_density": 2650.0,
                         "flow": 8000.0, "surface_area": 200.0}))["d_crit"]
    assert 0.02 < d_crit


# ── Physical trends ───────────────────────────────────────────────────────────

def test_bigger_particle_settles_faster():
    small = _vals(_run({"solve_for": "velocity", "diameter": 0.02, "particle_density": 2650.0}))["vs"]
    big = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0}))["vs"]
    assert big > small


def test_denser_particle_settles_faster():
    light = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 1200.0}))["vs"]
    heavy = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0}))["vs"]
    assert heavy > light


def test_warmer_water_settles_faster():
    cold = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0, "temperature": 10.0}))["vs"]
    warm = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0, "temperature": 30.0}))["vs"]
    assert warm > cold                                         # lower μ, larger (ρp−ρ)


def test_fluid_override_changes_velocity():
    default = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0, "temperature": 20.0}))["vs"]
    thick = _vals(_run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 2650.0,
                        "fluid_density": 998.2, "fluid_viscosity": 2.0e-3}))["vs"]
    assert thick < default                                     # ~double viscosity ⇒ ~half vs (Stokes)


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(FLAGSHIP)
    assert len(out["steps"]) >= 5
    assert all("expression" in s and "substituted" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "env.sedimentation"
    plot = out["plots"][0]
    assert plot["kind"] == "sedimentation"
    assert len(plot["curve"]) >= 20
    assert plot["vo"] is not None and plot["d_crit"] is not None
    assert math.isclose(plot["operating"]["vs"], _vals(out)["vs"], abs_tol=1e-4)


def test_reproducible():
    assert _run(FLAGSHIP)["results"] == _run(FLAGSHIP)["results"]


# ── Honest failure: a particle that floats ────────────────────────────────────

def test_floating_particle_is_anomaly():
    out = _run({"solve_for": "velocity", "diameter": 0.1, "particle_density": 900.0, "temperature": 20.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("flotation" in lim.lower() or "rises" in lim.lower() for lim in out["limitations"])


# ── Input validation ──────────────────────────────────────────────────────────

def test_efficiency_requires_diameter():
    assert _run({"solve_for": "efficiency", "particle_density": 2650.0, "flow": 8000.0, "surface_area": 200.0})["status"] == "validation_error"


def test_efficiency_requires_flow():
    assert _run({"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0, "surface_area": 200.0})["status"] == "validation_error"


def test_efficiency_requires_area():
    assert _run({"solve_for": "efficiency", "diameter": 0.02, "particle_density": 2650.0, "flow": 8000.0})["status"] == "validation_error"


def test_diameter_requires_flow_and_area():
    assert _run({"solve_for": "diameter", "particle_density": 2650.0, "surface_area": 200.0})["status"] == "validation_error"
    assert _run({"solve_for": "diameter", "particle_density": 2650.0, "flow": 8000.0})["status"] == "validation_error"


def test_velocity_requires_diameter():
    assert _run({"solve_for": "velocity", "particle_density": 2650.0})["status"] == "validation_error"


def test_given_fluid_lighter_than_particle_required():
    # fluid_density given and ≥ particle_density ⇒ clean validation error
    assert _run({"solve_for": "velocity", "diameter": 0.05, "particle_density": 900.0,
                 "fluid_density": 998.2, "fluid_viscosity": 1.0e-3})["status"] == "validation_error"
