"""Golden tests for hyd.sewer_design (gravity sewer, circular pipe, Manning).

Verifies the module: (a) is registered, (b) reproduces hand-calculated
Manning flows at full and part-full depth, (c) reuses the hyd.manning
circular kernel (its flows agree with hyd.manning for the same pipe, depth,
roughness and slope), (d) designs the smallest standard diameter carrying a
design flow and the slope carrying it at a stated fill, (e) refuses —
status anomaly — a velocity below the self-cleansing minimum and a flow no
standard diameter can carry without surcharging, and (f) rejects ill-posed
inputs and returns a worked trace and reproducible results.

Hand calculations (n = 0.013, S = 0.005 unless stated)
------------------------------------------------------
CHECK HALF-FULL  D = 0.3 m, y/D = 0.5
    θ = 2·arccos(1 − 2·0.5) = π ; A = (0.3²/8)(π − 0) = 0.035343 m²
    P = 0.3·π/2 = 0.47124 m ; R = A/P = 0.075 m
    V = (1/0.013)·0.075^(2/3)·√0.005 = 76.923·0.17784·0.070711 = 0.967 m/s
    Q = 0.967·0.035343 = 0.0342 m³/s
    full bore: A = π·0.3²/4 = 0.070686 m², R = 0.075 m (same as half-full),
    V_full = 0.967 m/s, Q_full = 0.0684 m³/s

DESIGN DIAMETER  Q_design = 0.05 m³/s, S = 0.005
    D = 0.225 m: A = 0.039761 m², R = 0.05625 m,
      V = 76.923·0.05625^(2/3)·0.070711 = 76.923·0.14681·0.070711 = 0.798 m/s
      Q_full = 0.798·0.039761 = 0.0318 m³/s < 0.05 — too small
    D = 0.300 m: Q_full = 0.0684 m³/s ≥ 0.05 — smallest adequate size
    normal depth at Q = 0.05 in the 300 mm pipe (bracket, by hand):
      y/D = 0.60 → Q = 0.0459 m³/s ; y/D = 0.63 → Q = 0.0494 m³/s
      y/D = 0.64 → Q = 0.0506 m³/s ; y/D = 0.65 → Q = 0.0517 m³/s
      so y/D ≈ 0.635, V ≈ Q/A ≈ 1.06 m/s (A ≈ 0.0473 m²)

DESIGN SLOPE  Q_design = 0.05 m³/s, D = 0.3 m, design fill y/D = 0.80
    θ = 2·arccos(1 − 1.6) = 4.4286 rad ; sin θ = −0.9600
    A = (0.09/8)(4.4286 + 0.9600) = 0.060622 m²
    P = 0.3·4.4286/2 = 0.66429 m ; R = 0.091261 m
    S = (0.05·0.013/(0.060622·0.091261^(2/3)))²
      = (0.00065/0.012294)² = 0.052872² = 0.00280 m/m  (1 in 357)
    V = 0.05/0.060622 = 0.825 m/s

SELF-CLEANSING (Water UK Sewerage Sector Guidance, App. C)
    Foul: 0.75 m/s at one-third design flow (§C7.2.3(3)).
    DESIGN_D pipe (D = 0.3, S = 0.005): Q/3 = 0.016667 m³/s →
      normal depth y/D ≈ 0.336 (y ≈ 0.101 m), A ≈ 0.0209 m²,
      V = 0.016667/0.0209 ≈ 0.798 m/s ≥ 0.75 — PASSES.
    DESIGN_S pipe (D = 0.3, S = 0.002798): Q/3 = 0.016667 m³/s →
      normal depth y/D ≈ 0.393 (y ≈ 0.118 m), A ≈ 0.0258 m²,
      V = 0.016667/0.0258 ≈ 0.647 m/s < 0.75 — FAILS. The slope design
      that passed under the old 0.6 m/s-at-design-flow rule honestly
      flips to anomaly: the pipe runs too slowly at low flows.
    Surface water: 1.0 m/s at pipe-full flow (§B6(9)). DESIGN_D pipe:
      V_full = 0.967 m/s < 1.0 — FAILS as a surface-water sewer.

TOO SLOW  D = 0.3 m, S = 0.0005, y/D = 0.5: V = 76.923·0.17784·√0.0005
    = 76.923·0.17784·0.022361 = 0.306 m/s < 0.75 → anomaly.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.hydraulics import sewer_design  # noqa: F401  self-registers hyd.sewer_design

CITE = "Manning; Sewers for Adoption; BS EN 752"

CHECK_HALF = {"solve_for": "check", "D": 0.3, "n": 0.013, "bed_slope": 0.005,
              "depth_ratio": 0.5}
CHECK_FULL = {"solve_for": "check", "D": 0.3, "n": 0.013, "bed_slope": 0.005}
DESIGN_D = {"solve_for": "diameter", "Q_design": 0.05, "n": 0.013, "bed_slope": 0.005}
DESIGN_S = {"solve_for": "slope", "Q_design": 0.05, "D": 0.3, "n": 0.013,
            "depth_ratio": 0.8}
TOO_SLOW = {"solve_for": "check", "D": 0.3, "n": 0.013, "bed_slope": 0.0005,
            "depth_ratio": 0.5}
TOO_BIG = {"solve_for": "diameter", "Q_design": 3.0, "n": 0.013, "bed_slope": 0.005}


def _run(inputs):
    module = registry.get("hyd.sewer_design")
    assert module is not None, "hyd.sewer_design should be registered"
    return module.run(inputs, standard_citation=CITE)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


# ── Registration & check mode ─────────────────────────────────────────────────

def test_registered_and_ok():
    assert _run(CHECK_HALF)["status"] == "ok"


def test_half_full_flow_matches_hand_calc():
    v = _vals(_run(CHECK_HALF))
    assert math.isclose(v["V"], 0.967, abs_tol=0.005)
    assert math.isclose(v["Q"], 0.0342, abs_tol=0.0005)
    assert math.isclose(v["Q_full"], 0.0684, abs_tol=0.0005)
    assert math.isclose(v["V_full"], 0.967, abs_tol=0.005)


def test_full_bore_check_carries_the_full_flow():
    v = _vals(_run(CHECK_FULL))
    assert math.isclose(v["Q"], 0.0684, abs_tol=0.0005)
    assert math.isclose(v["V"], 0.967, abs_tol=0.005)
    assert math.isclose(v["y_over_D"], 1.0, abs_tol=1e-9)


# ── Kernel reuse: same pipe and depth as hyd.manning ──────────────────────────

def test_flow_agrees_with_manning():
    from omniciv_compute.modules.hydraulics import manning  # noqa: F401
    man = registry.get("hyd.manning")
    assert man is not None, "hyd.manning should be registered"
    man_out = man.run({"shape": "circular", "diameter": 0.3, "y": 0.15,
                       "n": 0.013, "bed_slope": 0.005, "solve_for": "Q"},
                      standard_citation=CITE)
    man_vals = {r["key"]: r["value"] for r in man_out["results"]}
    v = _vals(_run(CHECK_HALF))
    # Both modules round their outputs (sewer Q to 4 dp, manning Q to 3 dp),
    # so the agreement is checked to the coarser rounding, not to 1e-9.
    assert math.isclose(v["Q"], man_vals["Q"], abs_tol=0.0005)
    assert math.isclose(v["V"], man_vals["V"], abs_tol=0.0005)


# ── Design modes ─────────────────────────────────────────────────────────────

def test_design_diameter_picks_smallest_adequate_standard_size():
    v = _vals(_run(DESIGN_D))
    assert math.isclose(v["D"], 0.3, abs_tol=1e-9)
    assert math.isclose(v["Q_full"], 0.0684, abs_tol=0.0005)
    assert math.isclose(v["utilisation"], 0.05 / 0.0684, abs_tol=0.01)


def test_design_diameter_depth_and_velocity_match_hand_bracket():
    v = _vals(_run(DESIGN_D))
    assert math.isclose(v["y_over_D"], 0.635, abs_tol=0.02)
    assert math.isclose(v["V"], 1.06, abs_tol=0.03)
    assert _run(DESIGN_D)["status"] == "ok"


def test_design_slope_matches_hand_calc():
    v = _vals(_run(DESIGN_S))
    assert math.isclose(v["S"], 0.00280, abs_tol=0.00005)
    assert math.isclose(v["V"], 0.825, abs_tol=0.005)
    assert math.isclose(v["y_over_D"], 0.8, abs_tol=1e-9)
    # Honest flip (audit C2): the slope and the design-flow velocity are
    # unchanged, but the foul self-cleansing check is now at one-third
    # design flow — V = 0.647 m/s < 0.75 m/s, so the design is refused.
    assert math.isclose(v["V_self_cleansing"], 0.647, abs_tol=0.005)
    out = _run(DESIGN_S)
    assert out["status"] == "anomaly"
    assert any(c["name"] == "velocity_self_cleansing" and not c["passed"]
               for c in out["checks"])
    assert any("one-third design flow" in lim for lim in out["limitations"])


def test_design_diameter_self_cleansing_at_one_third_flow():
    # Foul (default): V at Q/3 = 0.798 m/s ≥ 0.75 — the diameter design
    # that passed under the old rule still passes under the new one.
    out = _run(DESIGN_D)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["V_self_cleansing"], 0.798, abs_tol=0.005)
    assert any(c["name"] == "velocity_self_cleansing" and c["passed"]
               for c in out["checks"])
    assert any(s["label"] == "Self-cleansing velocity" for s in out["steps"])


def test_surface_water_checked_at_full_bore():
    # Surface water: V_full = 0.967 m/s < 1.0 m/s — the same pipe that
    # passes as a foul sewer fails as a surface-water sewer.
    out = _run(dict(DESIGN_D, sewer_type="surface_water"))
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["V_self_cleansing"], 0.967, abs_tol=0.005)
    assert any(c["name"] == "velocity_self_cleansing" and not c["passed"]
               for c in out["checks"])
    out = _run(dict(CHECK_HALF, sewer_type="surface_water"))
    assert out["status"] == "anomaly"


def test_check_mode_foul_uses_one_third_flow_when_flow_given():
    out = _run(dict(CHECK_HALF, Q_design=0.05))
    assert out["status"] == "ok"
    # Same pipe and slope as DESIGN_D, so the same one-third-flow velocity.
    assert math.isclose(_vals(out)["V_self_cleansing"], 0.798, abs_tol=0.005)
    # Without Q_design the check falls back to the stated depth and says so.
    out = _run(CHECK_HALF)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["V_self_cleansing"], 0.967, abs_tol=0.005)
    assert any("one-third design flow" in lim and "no Q_design" in lim
               for lim in out["limitations"])


def test_explicit_v_min_overrides_the_type_default():
    # The slope design fails the 0.75 m/s foul default but passes an
    # explicit 0.6 m/s minimum — the override is honoured.
    out = _run(dict(DESIGN_S, v_min=0.6))
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["V_self_cleansing"], 0.647, abs_tol=0.005)


# ── Refusals ──────────────────────────────────────────────────────────────────

def test_velocity_below_self_cleansing_is_anomaly():
    out = _run(TOO_SLOW)
    assert out["status"] == "anomaly"
    assert any(c["name"] == "velocity_self_cleansing" and not c["passed"]
               for c in out["checks"])
    assert math.isclose(_vals(out)["V"], 0.306, abs_tol=0.005)
    assert any("REFUSED" in lim for lim in out["limitations"])


def test_flow_beyond_largest_standard_diameter_is_anomaly():
    out = _run(TOO_BIG)
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("largest standard diameter" in lim for lim in out["limitations"])


# ── Trace, reproducibility, validation ────────────────────────────────────────

def test_worked_trace_covers_manning_and_design():
    out = _run(DESIGN_D)
    labels = [s["label"] for s in out["steps"]]
    assert "Smallest standard diameter carrying the design flow" in labels
    assert "Velocity at the design flow" in labels
    assert "Self-cleansing velocity" in labels
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "channel_section"
    assert out["provenance"]["module_key"] == "hyd.sewer_design"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _run(DESIGN_D) == _run(DESIGN_D)
    assert _run(CHECK_HALF) == _run(CHECK_HALF)


def test_rejects_ill_posed_inputs():
    module = registry.get("hyd.sewer_design")
    assert module.run({"solve_for": "check", "n": 0.013, "bed_slope": 0.005})["status"] == "validation_error"
    assert module.run({"solve_for": "diameter", "n": 0.013, "bed_slope": 0.005})["status"] == "validation_error"
    assert module.run({"solve_for": "slope", "D": 0.3, "n": 0.013})["status"] == "validation_error"
    assert module.run(dict(CHECK_HALF, depth_ratio=1.2))["status"] == "validation_error"
    # Contradictory limits (v_min > v_max) are user error, not schema error —
    # the velocity fails the self-cleansing check and the run is an anomaly.
    assert module.run(dict(CHECK_HALF, v_min=5.0, v_max=3.0))["status"] == "anomaly"


# ── Plot: circular-pipe section (the hyd.manning channel_section kind) ───────

def test_plot_carries_pipe_section_for_diameter_design():
    out = _run(DESIGN_D)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "channel_section" and p["shape"] == "circular"
    assert p["diameter"] == 0.3 and p["y"] == 0.19
    assert p["top_width"] == 0.289 and p["area"] == 0.047
    assert p["hydraulic_radius"] == 0.086
    assert p["froude"] == 0.833 and p["regime"] == "subcritical"


def test_plot_carries_pipe_section_for_check_and_slope():
    p = _run(CHECK_HALF)["plots"][0]
    assert p["kind"] == "channel_section" and p["y"] == 0.15
    assert p["top_width"] == 0.3  # half-full: the free surface is the diameter
    p = _run(DESIGN_S)["plots"][0]
    assert p["y"] == 0.24 and p["froude"] == 0.524


def test_refused_velocity_keeps_its_plot_but_no_diameter_keeps_none():
    # Anomaly WITH results (too slow to self-cleanse): the section is the
    # geometry, not a pass, so the plot stays — the settlement-exceedance
    # precedent. Anomaly with NO design at all carries no plot.
    p = _run(TOO_SLOW)["plots"]
    assert len(p) == 1 and p[0]["kind"] == "channel_section"
    assert _run(TOO_BIG)["plots"] == []
