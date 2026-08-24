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
