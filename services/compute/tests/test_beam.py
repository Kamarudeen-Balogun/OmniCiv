"""Golden test for struct.beam_simply_supported.

Hand calculation (simply-supported, L = 8 m, full-span UDL w = 10 kN/m, plus a
central point load P = 40 kN at x = 4 m):

    W          = P + wL = 40 + 80 = 120 kN
    R_A = R_B  = W / 2 = 60 kN                         (symmetry)
    M_max      = wL²/8 + PL/4 = 80 + 80 = 160 kN·m     (at midspan)
    V_max      = 60 kN                                 (at the supports)

Every module must ship a test like this against a known worked example.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "span": {"value": 8, "unit": "m"},
    "udl": {"value": 10, "unit": "kN/m"},
    "point_loads": [
        {"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 4, "unit": "m"}},
    ],
}

EXPECTED = {"R_A": 60.0, "R_B": 60.0, "M_max": 160.0, "V_max": 60.0}


def _result():
    module = registry.get("struct.beam_simply_supported")
    assert module is not None, "struct.beam_simply_supported should be registered"
    return module.run(INPUTS, standard_citation="Static equilibrium (ΣFy = 0, ΣM = 0)")


def test_reactions_and_moment_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    for key, expected in EXPECTED.items():
        assert math.isclose(vals[key], expected, abs_tol=0.05), f"{key}: {vals[key]} != {expected}"
    assert out["status"] == "ok"


def test_worked_calculation_and_diagrams_present():
    out = _result()
    assert len(out["steps"]) >= 4, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])

    plot = out["plots"][0]
    assert plot["kind"] == "beam_diagram"
    # Diagrams must be pinned to zero at both simple supports.
    assert math.isclose(plot["moment"][0]["m"], 0.0, abs_tol=1e-6)
    assert math.isclose(plot["moment"][-1]["m"], 0.0, abs_tol=1e-6)
    # Peak of the sampled moment curve agrees with the reported exact maximum.
    sampled_peak = max(p["m"] for p in plot["moment"])
    assert math.isclose(sampled_peak, plot["max_moment"]["m"], abs_tol=0.05)
    assert math.isclose(plot["max_moment"]["x"], 4.0, abs_tol=1e-6)

    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_equilibrium_check_closes():
    out = _result()
    eq = next(c for c in out["checks"] if c["name"] == "moment_equilibrium")
    assert eq["passed"], "ΣM_B must close to zero"


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_udl_only_matches_closed_form():
    # UDL-only beam: R = wL/2, M_max = wL²/8. w = 12 kN/m, L = 6 m → R = 36, M = 54.
    module = registry.get("struct.beam_simply_supported")
    out = module.run({"span": {"value": 6, "unit": "m"}, "udl": {"value": 12, "unit": "kN/m"}})
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 36.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 54.0, abs_tol=0.05)


def test_rejects_no_loads():
    module = registry.get("struct.beam_simply_supported")
    bad = module.run({"span": {"value": 6, "unit": "m"}})  # no loads → validation error
    assert bad["status"] == "validation_error"


# ── General determinate cases (unified beam module) ─────────────────────────
def _run(payload):
    return registry.get("struct.beam_simply_supported").run(payload)


def test_cantilever_tip_point_load():
    # Fixed @ 0, free @ L = 4 m, tip load P = 10 kN.
    #   R = 10 kN,  M_fix = P·L = 40 kN·m,  wall moment = −40 kN·m (hogging).
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "supports": [{"position": {"value": 0, "unit": "m"}, "kind": "fixed"}],
            "point_loads": [
                {"magnitude": {"value": 10, "unit": "kN"}, "position": {"value": 4, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 10.0, abs_tol=0.05)
    assert math.isclose(vals["M_fix"], 40.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], -40.0, abs_tol=0.05)  # governing = hogging at the wall
    assert math.isclose(vals["V_max"], 10.0, abs_tol=0.05)
    # The plot must carry the fixed support so the diagram can draw the wall glyph.
    kinds = {s["kind"] for s in out["plots"][0]["supports"]}
    assert "fixed" in kinds


def test_overhanging_beam_has_sagging_and_hogging():
    # L = 8 m, supports pin @ 1, roller @ 7 (1 m overhang each end), full-span UDL 10 kN/m.
    #   R_A = R_B = 40 kN,  M_mid = +40 (sag),  M over supports = −5 (hog).
    #   Two points of contraflexure at x = 4 ± √8 ≈ 1.17, 6.83 m.
    out = _run(
        {
            "span": {"value": 8, "unit": "m"},
            "udl": {"value": 10, "unit": "kN/m"},
            "supports": [
                {"position": {"value": 1, "unit": "m"}, "kind": "pin"},
                {"position": {"value": 7, "unit": "m"}, "kind": "roller"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 40.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 40.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 40.0, abs_tol=0.1)   # governing = midspan sagging
    assert math.isclose(vals["M_hog"], -5.0, abs_tol=0.1)   # hogging over the supports
    assert math.isclose(vals["V_max"], 30.0, abs_tol=0.1)
    cf = out["plots"][0]["contraflexure"]
    assert len(cf) == 2
    assert math.isclose(cf[0], 4 - 8**0.5, abs_tol=0.05)
    assert math.isclose(cf[1], 4 + 8**0.5, abs_tol=0.05)


def test_partial_udl_patch():
    # Simply-supported L = 6 m, UDL 10 kN/m over the middle patch [2, 4] only.
    #   R = 10 kN each,  M_max at midspan = 25 kN·m.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "distributed_loads": [
                {
                    "start": {"value": 2, "unit": "m"},
                    "end": {"value": 4, "unit": "m"},
                    "w_start": {"value": 10, "unit": "kN/m"},
                }
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 10.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 10.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 25.0, abs_tol=0.1)
    assert math.isclose(out["plots"][0]["max_moment"]["x"], 3.0, abs_tol=0.05)


def test_triangular_load_reactions():
    # Simply-supported L = 6 m, triangular load 0 → 12 kN/m across the full span.
    #   Total W = ½·12·6 = 36 kN at x̄ = 4 m (2/3 span).
    #   R_B = W·x̄/L = 36·4/6 = 24 kN,  R_A = 12 kN.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "distributed_loads": [
                {
                    "start": {"value": 0, "unit": "m"},
                    "end": {"value": 6, "unit": "m"},
                    "w_start": {"value": 0, "unit": "kN/m"},
                    "w_end": {"value": 12, "unit": "kN/m"},
                }
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 12.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 24.0, abs_tol=0.05)


def test_applied_couple_flips_moment_sign():
    # Simply-supported L = 4 m, a single CCW couple M0 = 10 kN·m at midspan.
    #   R_A = +2.5 kN, R_B = −2.5 kN;  M just-left = +5, just-right = −5 kN·m.
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "applied_moments": [
                {"magnitude": {"value": 10, "unit": "kN·m"}, "position": {"value": 2, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 2.5, abs_tol=0.05)
    assert math.isclose(vals["R_B"], -2.5, abs_tol=0.05)
    # Both a +5 sagging and a −5 hogging peak exist; governing is the +5 (tie → sagging).
    assert math.isclose(vals["M_max"], 5.0, abs_tol=0.05)
    assert math.isclose(vals["M_hog"], -5.0, abs_tol=0.05)


def test_continuous_two_equal_spans():
    # Continuous beam, L = 10 m, pin @ 0 / roller @ 5 / roller @ 10, UDL 5 kN/m.
    # Statically indeterminate (r = 3) → solved by the direct-stiffness method.
    #   End reactions   R_A = R_C = 3wℓ/8 = 9.375 kN   (ℓ = 5 m span)
    #   Interior        R_B      = 10wℓ/8 = 31.25 kN
    #   Interior hog    M_B = −wℓ²/8 = −15.625 kN·m     (governing)
    #   Max sag/span    +9wℓ²/128 = 8.789 kN·m at x = 3ℓ/8 = 1.875 m
    # No EI supplied → statics only (no deflection), and the answer is still exact.
    out = _run(
        {
            "span": {"value": 10, "unit": "m"},
            "udl": {"value": 5, "unit": "kN/m"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
                {"position": {"value": 5, "unit": "m"}, "kind": "roller"},
                {"position": {"value": 10, "unit": "m"}, "kind": "roller"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 9.375, abs_tol=0.03)
    assert math.isclose(vals["R_B"], 31.25, abs_tol=0.03)
    assert math.isclose(vals["R_C"], 9.375, abs_tol=0.03)
    assert math.isclose(vals["M_max"], -15.625, abs_tol=0.05)  # governing = interior hogging
    assert math.isclose(vals["M_sag"], 8.789, abs_tol=0.05)    # max sagging in a span
    assert "delta_max" not in vals  # EI omitted → no deflection, reactions unaffected


def test_propped_cantilever():
    # Fixed @ 0 + roller @ 6, UDL 8 kN/m, L = 6 m → r = 3 → indeterminate.
    #   R_fix = 5wL/8 = 30 kN,  R_roller = 3wL/8 = 18 kN
    #   M_fix (wall) = wL²/8 = 36 kN·m (CCW +) → BMD −36 kN·m (hogging, governing)
    #   Max sag +9wL²/128 = 20.25 kN·m at x = 5L/8 = 3.75 m
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "udl": {"value": 8, "unit": "kN/m"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "roller"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 30.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["M_fix"], 36.0, abs_tol=0.05)   # CCW + fixing moment
    assert math.isclose(vals["M_max"], -36.0, abs_tol=0.05)  # governing hogging at the wall
    assert math.isclose(vals["M_sag"], 20.25, abs_tol=0.1)
    # The BMD marks the governing moment — the hogging −36 at the wall (x = 0).
    assert math.isclose(out["plots"][0]["max_moment"]["x"], 0.0, abs_tol=0.05)
    assert math.isclose(out["plots"][0]["max_moment"]["m"], -36.0, abs_tol=0.05)


def test_fixed_fixed_beam_with_deflection():
    # Both ends fixed, UDL 8 kN/m, L = 6 m → r = 4 → indeterminate to degree 2.
    #   R_A = R_B = wL/2 = 24 kN;  M_end = wL²/12 = 24 kN·m (hog); M_mid = wL²/24 = 12 (sag)
    #   With EI = 10000 kN·m²:  δ_max = wL⁴/384EI = 8·6⁴/(384·10000) = 2.7 mm at midspan.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "udl": {"value": 8, "unit": "kN/m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "fixed"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 24.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 24.0, abs_tol=0.05)
    assert math.isclose(abs(vals["M_fix"]), 24.0, abs_tol=0.05)  # end hogging wL²/12
    assert math.isclose(vals["M_max"], -24.0, abs_tol=0.1)       # governing hogging at ends
    assert math.isclose(vals["M_sag"], 12.0, abs_tol=0.1)        # midspan sagging wL²/24
    assert math.isclose(vals["delta_max"], 2.7, abs_tol=0.03)
    assert math.isclose(out["plots"][0]["max_deflection"]["x"], 3.0, abs_tol=0.05)


def test_simply_supported_udl_deflection():
    # SS beam, L = 4 m, UDL 10 kN/m, E = 200 GPa, I = 5e-5 m⁴ → EI = 10000 kN·m².
    #   δ_max = 5wL⁴/384EI = 5·10·256/(384·10000) = 3.333 mm at midspan (x = 2 m).
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "udl": {"value": 10, "unit": "kN/m"},
            "E": {"value": 200, "unit": "GPa"},
            "second_moment": {"value": 5e-5, "unit": "m**4"},
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["delta_max"], 3.333, abs_tol=0.02)
    assert math.isclose(out["plots"][0]["max_deflection"]["x"], 2.0, abs_tol=0.05)
    assert out["plots"][0]["deflection_unit"] == "mm"
    assert len(out["plots"][0]["deflection"]) > 50  # a sampled elastic curve


def test_cantilever_tip_load_deflection():
    # Cantilever, L = 4 m, tip load P = 10 kN, EI = 10000 kN·m² (given directly).
    #   δ_tip = PL³/3EI = 10·64/(3·10000) = 21.333 mm at the free end (x = 4 m).
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [{"position": {"value": 0, "unit": "m"}, "kind": "fixed"}],
            "point_loads": [
                {"magnitude": {"value": 10, "unit": "kN"}, "position": {"value": 4, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["delta_max"], 21.333, abs_tol=0.1)
    assert math.isclose(out["plots"][0]["max_deflection"]["x"], 4.0, abs_tol=0.05)


def test_section_second_moment_is_a_worked_step():
    # A question often gives the SECTION, not I. SS L = 4 m, UDL 10 kN/m,
    # E = 200 GPa, rectangular b = 0.1 m × h = 0.2 m → I = bh³/12 = 6.667e-5 m⁴,
    # EI = 13333 kN·m², δ_max = 5wL⁴/384EI = 2.5 mm. The I-derivation is shown.
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "udl": {"value": 10, "unit": "kN/m"},
            "E": {"value": 200, "unit": "GPa"},
            "section": {
                "shape": "rectangular",
                "b": {"value": 0.1, "unit": "m"},
                "h": {"value": 0.2, "unit": "m"},
            },
        }
    )
    assert out["status"] == "ok"
    labels = [s["label"] for s in out["steps"]]
    assert any("Second moment of area (rectangular" in lab for lab in labels), labels
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["delta_max"], 2.5, abs_tol=0.03)


def test_interior_fixed_support_solves_with_a_warning():
    # A fixed support NOT at an end is valid (a double cantilever / interior clamp):
    # we SOLVE it, but flag that it clamps the beam and splits the spans (rather
    # than refusing a correct configuration).
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "udl": {"value": 10, "unit": "kN/m"},
            "supports": [{"position": {"value": 1, "unit": "m"}, "kind": "fixed"}],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 40.0, abs_tol=0.05)  # one fixed support carries all load
    assert any("interior point" in a for a in out["assumptions"]), out["assumptions"]


def test_rejects_unstable_single_roller():
    # A single pin/roller → r = 1 < 2 → mechanism → refused (never fabricate).
    out = _run(
        {
            "span": {"value": 4, "unit": "m"},
            "point_loads": [
                {"magnitude": {"value": 5, "unit": "kN"}, "position": {"value": 2, "unit": "m"}}
            ],
            "supports": [{"position": {"value": 0, "unit": "m"}, "kind": "pin"}],
        }
    )
    assert out["status"] == "validation_error"


def test_legacy_full_span_udl_still_populates_udl_field():
    # Backward compatibility: the old { span, udl } shape still exposes plot.udl.
    out = _run({"span": {"value": 6, "unit": "m"}, "udl": {"value": 12, "unit": "kN/m"}})
    plot = out["plots"][0]
    assert plot["udl"] is not None
    assert math.isclose(plot["udl"]["w"], 12.0, abs_tol=1e-6)
    # And it is also expressed as a band for the general renderer.
    assert len(plot["distributed_loads"]) == 1


# ── What-if span variation (live failure 2026-12-01) ────────────────────────
# After a 6 m / 12 kN/m photo solve, "what if the span were 8 m?" returned
# 42.667 kN·m / 40 kN: the vary rewrote `span` but left the roller support
# (stored explicitly by the photo path) at 6 m, so the engine solved a 6 m
# span with a 2 m overhang. The vary path now moves the far-end support
# with the span; these two tests pin both geometries so a regression is
# visible as a number, not a shape.

def test_whatif_span_eight_metres_is_ninety_six():
    # 8 m simply-supported, UDL 12 kN/m, roller moved to 8 m:
    #   R = wL/2 = 48 kN,  M_max = wL²/8 = 96 kN·m.
    out = _run(
        {
            "span": {"value": 8, "unit": "m"},
            "udl": {"value": 12, "unit": "kN/m"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
                {"position": {"value": 8, "unit": "m"}, "kind": "roller"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 48.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 48.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 96.0, abs_tol=0.05)
    assert math.isclose(vals["V_max"], 48.0, abs_tol=0.05)


def test_span_eight_with_support_left_at_six_is_an_overhang():
    # The geometry the vary used to produce by mistake: length 8 m, UDL
    # 12 kN/m over the full length, supports at 0 and 6 m. Reactions
    # R_A = 32 kN, R_B = 64 kN; the sagging peak (V = 0 at x = 8/3 m) is
    # 128/3 = 42.667 kN·m and the largest shear magnitude is 40 kN
    # (just left of B). This is the WRONG answer for "span 8 m".
    out = _run(
        {
            "span": {"value": 8, "unit": "m"},
            "udl": {"value": 12, "unit": "kN/m"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
                {"position": {"value": 6, "unit": "m"}, "kind": "roller"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 32.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 64.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 42.667, abs_tol=0.05)
    assert math.isclose(vals["V_max"], 40.0, abs_tol=0.05)


# ── Independent verification 2026-12-05 (beam-solver audit follow-up) ──────
# Every value below was recomputed from textbook closed forms / a from-scratch
# slope-deflection reference in ~/workspace/omniciv-diagnosis/
# beam-solver-verify.py (169 checks, all PASS). These tests pin the two
# defects that verification found, plus the cases the audit left unverified.

def test_fixed_fixed_udl_fixing_moment_sign():
    # Fixed-fixed UDL, L = 6 m, w = 8 kN/m. The stiffness solve returns the
    # left wall couple as 23.999999999999996 and the right as exactly -24.0;
    # max() on raw magnitudes used to pick the right wall and report
    # M_fix = -24, contradicting the cantilever/propped branches (which
    # report the CCW+ couple: +40, +36), the reactions step in the same
    # output ("R_A = 24 kN (M_fix = 24 kN·m)") and the plot's own reaction
    # moments (+24 at A, -24 at B). The headline must be +24.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "udl": {"value": 8, "unit": "kN/m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "fixed"},
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_fix"], 24.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], -24.0, abs_tol=0.05)
    assert math.isclose(vals["M_sag"], 12.0, abs_tol=0.05)
    # Exact tie (-wL^2/12 at BOTH walls): the governing moment is reported
    # at the leftmost location, deterministically — the raw values differ
    # in the last ulp (-23.999999999999996 vs -24.000000000000025) and the
    # noise must not pick the wall.
    assert math.isclose(out["plots"][0]["max_moment"]["x"], 0.0, abs_tol=0.02)
    assert math.isclose(out["plots"][0]["max_hogging"]["x"], 0.0, abs_tol=0.02)
    # Contraflexure at L/2 +/- L/(2*sqrt(3)).
    cf = out["plots"][0]["contraflexure"]
    assert len(cf) == 2
    assert math.isclose(cf[0], 3 - 3 / 3**0.5, abs_tol=0.02)
    assert math.isclose(cf[1], 3 + 3 / 3**0.5, abs_tol=0.02)


def test_fixed_fixed_central_point_contraflexure_on_grid():
    # Fixed-fixed, central P = 24 kN, L = 6 m. M = 0 exactly at x = 1.5 and
    # 4.5 — both land ON the 160-point sample grid, and the old
    # contraflexure scan only looked for sign changes BETWEEN samples, so
    # both points were silently missed (the list came back empty).
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "fixed"},
            ],
            "point_loads": [
                {"magnitude": {"value": 24, "unit": "kN"}, "position": {"value": 3, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_fix"], 18.0, abs_tol=0.05)  # PL/8
    # Exact tie (|+18 sag| = |-18 hog|): sagging governs, hogging is M_hog.
    assert math.isclose(vals["M_max"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["M_hog"], -18.0, abs_tol=0.05)
    assert math.isclose(vals["delta_max"], 2.7, abs_tol=0.03)  # PL^3/192EI
    assert out["plots"][0]["contraflexure"] == [1.5, 4.5]


def test_fixed_fixed_eccentric_point_load():
    # GATE worked example (mse.ecoursale.com fixed-beams): L = 6 m,
    # P = 60 kN at a = 2 m from A. M_A = Pab^2/L^2 = 53.33, M_B = 26.67,
    # R_A = 44.44, R_B = 15.56, moment under the load 35.56 kN·m.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "fixed"},
            ],
            "point_loads": [
                {"magnitude": {"value": 60, "unit": "kN"}, "position": {"value": 2, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["M_fix"], 53.333, abs_tol=0.05)
    assert math.isclose(vals["R_A"], 44.444, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 15.556, abs_tol=0.05)
    assert math.isclose(vals["M_max"], -53.333, abs_tol=0.05)
    moment = out["plots"][0]["moment"]
    under = [p["m"] for p in moment if abs(p["x"] - 2.0) < 1e-6][0]
    assert math.isclose(under, 35.556, abs_tol=0.05)


def test_propped_cantilever_midspan_point_load():
    # Fixed @ 0 + roller @ 6, P = 16 kN at midspan. Force method:
    # R_prop = 5P/16 = 5, R_fix = 11P/16 = 11, M_fix = 3PL/16 = 18 kN·m.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "fixed"},
                {"position": {"value": 6, "unit": "m"}, "kind": "roller"},
            ],
            "point_loads": [
                {"magnitude": {"value": 16, "unit": "kN"}, "position": {"value": 3, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 11.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 5.0, abs_tol=0.05)
    assert math.isclose(vals["M_fix"], 18.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], -18.0, abs_tol=0.05)
    assert math.isclose(vals["delta_max"], 3.22, abs_tol=0.1)


def test_continuous_point_load_lift_off():
    # Two equal spans, P = 40 kN at midspan of span 1 only. Clapeyron:
    # M_B = -3Pl/32 = -18.75 (l = span 5 m); R_A = 13P/32 = 16.25,
    # R_B = 11P/16 = 27.5, R_C = -3P/32 = -3.75 — the unloaded span lifts,
    # so the far reaction is DOWNWARD. The sagging peak under the load
    # (40.625) governs over the hogging (-18.75).
    out = _run(
        {
            "span": {"value": 10, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "supports": [
                {"position": {"value": 0, "unit": "m"}, "kind": "pin"},
                {"position": {"value": 5, "unit": "m"}, "kind": "roller"},
                {"position": {"value": 10, "unit": "m"}, "kind": "roller"},
            ],
            "point_loads": [
                {"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 2.5, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 16.25, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 27.5, abs_tol=0.05)
    assert math.isclose(vals["R_C"], -3.75, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 40.625, abs_tol=0.05)
    assert math.isclose(vals["M_hog"], -18.75, abs_tol=0.05)


def test_triangular_load_exact_maximum():
    # Simply-supported L = 6 m, triangular 0 -> 12 kN/m. Zero shear at
    # x = L/sqrt(3) = 3.4641 m; M_max = wL^2/(9 sqrt 3) = 27.713 kN·m.
    # This is the bisection-on-monotone-shear path (no station sits there).
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "distributed_loads": [
                {
                    "start": {"value": 0, "unit": "m"},
                    "end": {"value": 6, "unit": "m"},
                    "w_start": {"value": 0, "unit": "kN/m"},
                    "w_end": {"value": 12, "unit": "kN/m"},
                }
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 12.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], 24.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], 27.713, abs_tol=0.05)
    assert math.isclose(out["plots"][0]["max_moment"]["x"], 6 / 3**0.5, abs_tol=0.02)


def test_applied_couple_off_centre():
    # Simply-supported L = 6 m, CCW couple M0 = 12 kN·m at x = 1 m.
    # R_A = +2, R_B = -2 kN; M jumps +2 -> -10 at the couple, so the
    # governing moment is the hogging -10 and the sagging peak is M_sag.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "applied_moments": [
                {"magnitude": {"value": 12, "unit": "kN·m"}, "position": {"value": 1, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_A"], 2.0, abs_tol=0.05)
    assert math.isclose(vals["R_B"], -2.0, abs_tol=0.05)
    assert math.isclose(vals["M_max"], -10.0, abs_tol=0.05)
    assert math.isclose(vals["M_sag"], 2.0, abs_tol=0.05)


def test_ss_offcentre_point_deflection():
    # Simply-supported L = 6 m, P = 30 kN at a = 2 m, EI = 10000 kN·m^2.
    # delta at the load = Pa^2b^2/3EIL = 10.667 mm; delta_max =
    # Ps(L^2-s^2)^{3/2}/9sqrt(3)EIL = 11.612 mm at x = 2.734 m (the
    # maximum is NOT under the load). Engine samples the curve on a grid,
    # so the location tolerance is the grid spacing.
    out = _run(
        {
            "span": {"value": 6, "unit": "m"},
            "ei": {"value": 10000, "unit": "kN*m**2"},
            "point_loads": [
                {"magnitude": {"value": 30, "unit": "kN"}, "position": {"value": 2, "unit": "m"}}
            ],
        }
    )
    assert out["status"] == "ok"
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["delta_max"], 11.612, abs_tol=0.05)
    assert math.isclose(out["plots"][0]["max_deflection"]["x"], 2.734, abs_tol=0.05)
