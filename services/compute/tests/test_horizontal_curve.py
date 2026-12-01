"""Golden tests for trn.horizontal_curve (highway horizontal-curve design).

Verifies the module: (a) is registered, (b) reproduces the classic textbook
minimum-radius, super-elevation, safe-speed and side-friction closures in BOTH
unit systems, (c) reads the AASHTO Green Book Table 3-7 (2018) side-friction
table (with interpolation) when f_max is omitted, (d) inverts consistently (safe_speed at R_min recovers the
design speed), (e) reports the optional sight-line clearance and runoff length,
(f) flags an over-sharp curve / an over-loaded existing curve honestly, (g)
returns a worked trace + design chart and is reproducible, and (h) rejects
ill-posed inputs.

Governing point-mass relation  e + f = V²/(K·R)   K = 127 (metric) / 15 (US)

Hand calculations
-----------------
MIN RADIUS   R_min = V²/(K(e_max+f_max)) ,  R_nc = V²/(K·f_max)
  flagship — metric V=80, e_max=0.07, f_max=0.15:
      R_min = 6400/(127·0.22) = 6400/27.94   = 229.062 m
      R_nc  = 6400/(127·0.15) = 6400/19.05   = 335.958 m
  US — V=60 mph, e_max=0.08, f_max=0.12:
      R_min = 3600/(15·0.20)  = 3600/3.0      = 1200.0 ft ;  R_nc = 3600/1.8 = 2000.0 ft
  default table — metric V=60, no f_max ⇒ f_max=0.17 (node, Green Book Table 3-7 (2018)):
      R_min = 3600/(127·(0.07+0.17)) = 3600/30.48 = 118.110 m
  Green Book hand-check — metric V=50, e_max=0.06, f_max=0.19 (node):
      R_min = 2500/(127·0.25) = 2500/31.75 = 78.740 m

SUPERELEVATION  e = V²/(K·R) − f
  metric R=300, V=80, f_max=0.15:
      e+f = 6400/(127·300) = 6400/38100 = 0.167979
      e   = 0.167979 − 0.15 = 0.017979   ;  f(at e_max) = 0.167979 − 0.07 = 0.097979

SAFE SPEED  V = √(K·R·(e+f_max))
  metric R=250, e=0.07, f_max=0.15:  V = √(127·250·0.22) = √6985 = 83.576 km/h
  round-trip: safe_speed at R_min(80) with e=0.07,f_max=0.15 ⇒ √(127·229.062·0.22) = 80.0

SIDE FRICTION  f = V²/(K·R) − e
  metric R=200, V=80 (table f_max=0.14), e=0.07:
      e+f = 6400/25400 = 0.251969 ; f = 0.181969 ; f/f_max = 0.181969/0.14 = 1.300 (UNSAFE)

SIGHT CLEARANCE  M = R[1 − cos(S/2R)]   (S/2R in radians)
  R=300, S=120:  θ = 0.2 rad ; M = 300(1 − cos0.2) = 300·0.0199334 = 5.980 m

RUNOFF   L_r = w·n·e/Δ
  w=3.6, n=1, e=0.07, Δ=0.005:  L_r = 0.252/0.005 = 50.4 m
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "AASHTO — A Policy on Geometric Design of Highways and Streets, Ch. 3"

FLAGSHIP = {"unit_system": "metric", "solve_for": "min_radius",
            "design_speed": 80.0, "e_max": 0.07, "side_friction_max": 0.15}


def _run(inputs):
    module = registry.get("trn.horizontal_curve")
    assert module is not None, "trn.horizontal_curve should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & minimum radius ─────────────────────────────────────────────

def test_registered_and_ok():
    assert _run(FLAGSHIP)["status"] == "ok"


def test_min_radius_flagship_metric():
    v = _vals(_run(FLAGSHIP))
    assert math.isclose(v["R_min"], 229.062, abs_tol=0.01)
    assert math.isclose(v["R_nc"], 335.958, abs_tol=0.01)
    assert math.isclose(v["e_design"], 0.07, abs_tol=1e-9)   # fully super-elevated at R_min


def test_min_radius_us_customary_clean():
    v = _vals(_run({"unit_system": "us_customary", "solve_for": "min_radius",
                    "design_speed": 60.0, "e_max": 0.08, "side_friction_max": 0.12}))
    assert math.isclose(v["R_min"], 1200.0, abs_tol=0.5)     # 3600/3.0
    assert math.isclose(v["R_nc"], 2000.0, abs_tol=0.5)      # 3600/1.8


def test_min_radius_uses_table_fmax_when_omitted():
    out = _run({"unit_system": "metric", "solve_for": "min_radius",
                "design_speed": 60.0, "e_max": 0.07})   # no side_friction_max
    assert math.isclose(out["plots"][0]["f_max"], 0.17, abs_tol=1e-9)   # Green Book Table 3-7 (2018) node at 60 km/h
    assert math.isclose(_vals(out)["R_min"], 118.110, abs_tol=0.02)


def test_green_book_table_values():
    """AASHTO Green Book Table 3-7 (2018): V=50 km/h, e_max=0.06 → f_max=0.19,
    R_min = 2500/(127·0.25) = 78.740 m; and the step names the edition."""
    out = _run({"unit_system": "metric", "solve_for": "min_radius",
                "design_speed": 50.0, "e_max": 0.06})   # no side_friction_max
    assert math.isclose(out["plots"][0]["f_max"], 0.19, abs_tol=1e-9)
    assert math.isclose(_vals(out)["R_min"], 78.740, abs_tol=0.02)
    fmax_step = next(s for s in out["steps"] if s["label"] == "Allowable side friction from the design table")
    assert "AASHTO Green Book Table 3-7 (2018)" in fmax_step["substituted"]
    # US table: V=30 mph → f_max=0.20 (2018), not the superseded 2001 value 0.16.
    us = _run({"unit_system": "us_customary", "solve_for": "min_radius",
               "design_speed": 30.0, "e_max": 0.06})
    assert math.isclose(us["plots"][0]["f_max"], 0.20, abs_tol=1e-9)


def test_table_fmax_is_interpolated():
    # 95 km/h sits between (90, 0.13) and (100, 0.12) → 0.125
    out = _run({"unit_system": "metric", "solve_for": "min_radius", "design_speed": 95.0})
    assert math.isclose(out["plots"][0]["f_max"], 0.125, abs_tol=1e-6)


def test_lower_speed_allows_sharper_radius():
    fast = _vals(_run({**FLAGSHIP, "design_speed": 100.0}))["R_min"]
    slow = _vals(_run({**FLAGSHIP, "design_speed": 60.0}))["R_min"]
    assert slow < fast                                       # R_min ∝ V²


# ── Super-elevation ───────────────────────────────────────────────────────────

def test_superelevation_metric():
    v = _vals(_run({"unit_system": "metric", "solve_for": "superelevation",
                    "design_speed": 80.0, "radius": 300.0, "side_friction_max": 0.15}))
    assert math.isclose(v["ef_demand"], 0.167979, abs_tol=1e-4)
    assert math.isclose(v["e_required"], 0.017979, abs_tol=1e-4)
    assert math.isclose(v["f_required"], 0.097979, abs_tol=1e-4)   # e_max-first closure
    assert math.isclose(v["e_design"], 0.017979, abs_tol=1e-4)     # 0 < e_req ≤ e_max → adopt


def test_superelevation_not_needed_on_a_gentle_curve():
    out = _run({"unit_system": "metric", "solve_for": "superelevation",
                "design_speed": 50.0, "radius": 1000.0, "side_friction_max": 0.16})
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["e_required"] <= 0.0        # side friction alone suffices
    assert v["e_design"] == 0.0          # normal crown adequate


def test_superelevation_radius_too_sharp_is_flagged():
    out = _run({"unit_system": "metric", "solve_for": "superelevation",
                "design_speed": 100.0, "radius": 100.0, "e_max": 0.07, "side_friction_max": 0.12})
    assert out["status"] == "anomaly"    # e_required > e_max: impossible at this speed/radius
    assert any(not c["passed"] for c in out["checks"])
    assert out["limitations"]


# ── Safe speed ────────────────────────────────────────────────────────────────

def test_safe_speed_metric():
    v = _vals(_run({"unit_system": "metric", "solve_for": "safe_speed",
                    "radius": 250.0, "superelevation": 0.07, "side_friction_max": 0.15}))
    assert math.isclose(v["V_safe"], 83.576, abs_tol=0.02)   # √6985


def test_safe_speed_inverts_min_radius():
    r_min = _vals(_run(FLAGSHIP))["R_min"]                    # 229.062 for V=80
    v = _vals(_run({"unit_system": "metric", "solve_for": "safe_speed",
                    "radius": r_min, "superelevation": 0.07, "side_friction_max": 0.15}))
    assert math.isclose(v["V_safe"], 80.0, abs_tol=0.05)     # round-trip to the design speed


def test_safe_speed_reports_margin_against_design_speed():
    out = _run({"unit_system": "metric", "solve_for": "safe_speed", "design_speed": 90.0,
                "radius": 250.0, "superelevation": 0.07, "side_friction_max": 0.15})
    assert out["status"] == "anomaly"                        # 83.6 < 90 intended
    assert any(c["name"] == "speed_adequate" and not c["passed"] for c in out["checks"])


# ── Side-friction check of an existing curve ──────────────────────────────────

def test_side_friction_overloaded_curve_is_unsafe():
    out = _run({"unit_system": "metric", "solve_for": "side_friction",
                "design_speed": 80.0, "radius": 200.0, "superelevation": 0.07})  # table f_max=0.14
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert math.isclose(v["f_demand"], 0.181969, abs_tol=1e-4)
    assert math.isclose(v["utilization"], 1.300, abs_tol=0.005)
    assert any(not c["passed"] for c in out["checks"])


def test_side_friction_overbanked_curve_is_safe():
    out = _run({"unit_system": "metric", "solve_for": "side_friction",
                "design_speed": 50.0, "radius": 1000.0, "superelevation": 0.07,
                "side_friction_max": 0.16})
    assert out["status"] == "ok"
    assert _vals(out)["f_demand"] < 0.0    # over-banked for the speed (tyres pushed inward)


# ── Optional sight clearance & runoff length ──────────────────────────────────

def test_sight_distance_middle_ordinate():
    out = _run({"unit_system": "metric", "solve_for": "superelevation",
                "design_speed": 80.0, "radius": 300.0, "side_friction_max": 0.15,
                "sight_distance": 120.0})
    assert math.isclose(_vals(out)["M_clearance"], 5.980, abs_tol=0.01)


def test_runoff_length():
    out = _run({**FLAGSHIP, "lane_width": 3.6, "relative_gradient": 0.005})
    assert math.isclose(_vals(out)["L_runoff"], 50.4, abs_tol=0.05)   # 3.6·1·0.07/0.005


# ── Worked trace, plot, reproducibility ───────────────────────────────────────

def test_worked_calculation_and_plot_present():
    out = _run(FLAGSHIP)
    assert len(out["steps"]) >= 3
    assert all("expression" in s and "substituted" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "trn.horizontal_curve"
    plot = out["plots"][0]
    assert plot["kind"] == "horizontal_curve"
    assert plot["mode"] == "min_radius"
    assert len(plot["curve"]) >= 10
    assert math.isclose(plot["operating"]["R"], 229.062, abs_tol=0.01)


def test_reproducible():
    assert _run(FLAGSHIP)["results"] == _run(FLAGSHIP)["results"]


# ── Input validation ──────────────────────────────────────────────────────────

def test_min_radius_requires_speed():
    assert _run({"solve_for": "min_radius"})["status"] == "validation_error"


def test_safe_speed_requires_radius_and_e():
    assert _run({"solve_for": "safe_speed", "superelevation": 0.07})["status"] == "validation_error"
    assert _run({"solve_for": "safe_speed", "radius": 250.0})["status"] == "validation_error"


def test_superelevation_requires_radius():
    assert _run({"solve_for": "superelevation", "design_speed": 80.0})["status"] == "validation_error"


def test_runoff_needs_relative_gradient():
    out = _run({**FLAGSHIP, "lane_width": 3.6})   # no relative_gradient
    assert out["status"] == "validation_error"
