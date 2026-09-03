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


def test_rejects_indeterminate_three_supports():
    # Three simple supports → r = 3 > 2 → statically indeterminate → refused.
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
    assert out["status"] == "validation_error"


def test_rejects_propped_cantilever():
    # Fixed (r=2) + a roller (r=1) → r = 3 > 2 → indeterminate → refused.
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
    assert out["status"] == "validation_error"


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
