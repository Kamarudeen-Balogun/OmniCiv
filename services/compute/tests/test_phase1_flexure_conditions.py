"""Phase 1 stated-conditions, flexure first pass.

Every flexure condition the engine applies must be stated in the step text
with the numbers compared and the branch taken — whether the condition bites
or not. These tests assert the wording on both sides of each branch, and
that the numbers themselves did not move (goldens live in the module tests;
here the headline values are re-asserted only where the branch is exercised).

Text only: no test here asserts a new number, only that the step says what
the engine did.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry


def _run(key, inputs, citation="BS 8110-1:1997, §3.4.4.4"):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=citation)


def _step(out, label_start):
    return next(s for s in out["steps"] if s["label"].startswith(label_start))


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


BEAM = {"b": 300.0, "d": 450.0, "As": 1470.0, "fck": 30.0, "fyk": 500.0}
BEAM_DESIGN = {"b": 300.0, "d": 400.0, "h": 450.0, "fck": 30.0, "fyk": 460.0}


# ── rc_beam_flexure: lever-arm cap ────────────────────────────────────────────

def test_beam_cap_governs_says_so():
    # Small steel → shallow block → uncapped z = 432.9 mm > 0.95d = 427.5 mm.
    out = _run("struct.rc_beam_flexure",
               {**BEAM, "As": 400.0}, "BS EN 1992-1-1:2004, §6.1")
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["z"], 427.5, abs_tol=0.01)
    assert "0.95d cap governs" in _step(out, "Lever arm")["substituted"]


def test_beam_cap_stands_says_so():
    # The EC2 golden section: z = 387.34 mm, cap does not bite.
    out = _run("struct.rc_beam_flexure", BEAM, "BS EN 1992-1-1:2004, §6.1")
    assert math.isclose(_vals(out)["z"], 387.34, abs_tol=0.01)
    assert "cap does not bite" in _step(out, "Lever arm")["substituted"]


# ── rc_beam_flexure: K vs K' ──────────────────────────────────────────────────

def test_beam_k_singly_and_doubly_both_stated():
    singly = _run("struct.rc_beam_flexure",
                  {**BEAM_DESIGN, "solve_for": "steel", "M_Ed": 200.0})
    assert "singly reinforced" in _step(singly, "Demand ratio")["substituted"]
    assert "no compression steel needed" in _step(singly, "Demand ratio")["substituted"]
    doubly = _run("struct.rc_beam_flexure",
                  {**BEAM_DESIGN, "solve_for": "steel", "M_Ed": 300.0})
    assert "doubly reinforced" in _step(doubly, "Demand ratio")["substituted"]
    assert "compression steel carries the excess" in _step(doubly, "Demand ratio")["substituted"]
    # The doubly branch also states the d' < x condition and the cap check.
    assert "lies above the neutral axis" in _step(doubly, "Balanced concrete")["substituted"]
    assert "cap does not bite" in _step(doubly, "Balanced concrete")["substituted"]


# ── rc_beam_flexure: minimum steel governs ────────────────────────────────────

def test_beam_minimum_governs_says_so():
    # A 20 kN·m demand needs ~132 mm², below the Table 3.25 minimum 175.5 mm².
    out = _run("struct.rc_beam_flexure",
               {**BEAM_DESIGN, "solve_for": "steel", "M_Ed": 20.0})
    assert out["status"] == "anomaly"  # the minimum check fails; nothing is hidden
    assert "minimum governs" in _step(out, "Reinforcement ratio")["substituted"]
    assert "must be increased to at least" in _step(out, "Reinforcement ratio")["substituted"]


def test_beam_minimum_does_not_govern_says_so():
    out = _run("struct.rc_beam_flexure", BEAM, "BS EN 1992-1-1:2004, §6.1")
    assert "minimum does not govern" in _step(out, "Reinforcement ratio")["substituted"]


# ── rc_beam_flexure: stress-block branches ────────────────────────────────────

def test_beam_beta1_branches_both_stated():
    low = _run("struct.rc_beam_flexure",
               {**BEAM, "code": "ACI", "fck": 25.0, "fyk": 420.0}, "ACI 318")
    assert "stays at 0.85" in _step(low, "Whitney")["substituted"]
    high = _run("struct.rc_beam_flexure",
                {**BEAM, "code": "ACI", "fck": 40.0, "fyk": 420.0}, "ACI 318")
    assert "reduces 0.05 per 7 MPa" in _step(high, "Whitney")["substituted"]


def test_beam_ec2_high_strength_block_states_reduction():
    out = _run("struct.rc_beam_flexure",
               {**BEAM, "fck": 60.0}, "BS EN 1992-1-1:2004, §6.1")
    assert out["status"] == "ok"
    assert "f_ck > 50 MPa, so λ and η reduce" in _step(out, "Rectangular stress-block")["substituted"]


def test_beam_aci_phi_transition_states_the_strain_comparison():
    # ε_t ≈ 0.0040 sits between ε_ty and 0.005: transition, not tension-controlled.
    out = _run("struct.rc_beam_flexure",
               {**BEAM, "code": "ACI", "As": 3000.0, "fyk": 420.0}, "ACI 318")
    assert "transition" in _step(out, "Net tensile strain")["substituted"]
    assert "interpolates between 0.65 and 0.90" in _step(out, "Net tensile strain")["substituted"]


def test_beam_compression_steel_yielded_and_not_yielded():
    yielded = _run("struct.rc_beam_flexure",
                   {"code": "BS8110", "shape": "rectangular", "solve_for": "moment",
                    "b": 300.0, "d": 450.0, "As": 2500.0, "As_prime": 800.0,
                    "d_prime": 50.0, "fck": 30.0, "fyk": 460.0})
    assert "has yielded" in _step(yielded, "Neutral-axis depth (doubly")["substituted"]
    not_yielded = _run("struct.rc_beam_flexure",
                       {"code": "BS8110", "shape": "rectangular", "solve_for": "moment",
                        "b": 300.0, "d": 450.0, "As": 1800.0, "As_prime": 1400.0,
                        "d_prime": 50.0, "fck": 30.0, "fyk": 460.0})
    assert "has not yielded" in _step(not_yielded, "Neutral-axis depth (doubly")["substituted"]


# ── rc_slab: cap governs, minimum governs, ACI has no cap ────────────────────

SLAB = {"support": "simply_supported", "L": 4000.0, "w_Ed": 12.0,
        "d": 185.0, "h": 210.0}


def test_slab_bs8110_cap_governs_and_flexure_governs():
    out = _run("struct.rc_slab", {**SLAB, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    assert "0.95d cap governs" in _step(out, "Required main steel")["substituted"]
    assert "singly reinforced" in _step(out, "Required main steel")["substituted"]
    gov = _step(out, "Required steel — flexure or minimum governs")
    assert "flexure governs" in gov["substituted"]


def test_slab_aci_minimum_governs_and_no_cap():
    # ACI golden: flexure needs 348.6 mm²/m, the §7.6.1.1 minimum is 378.0.
    out = _run("struct.rc_slab", {**SLAB, "code": "ACI", "fck": 30.0, "fyk": 420.0},
               "ACI 318")
    assert out["status"] == "ok"
    steel = _step(out, "Required main steel")
    assert "no 0.95d cap in ACI" in steel["substituted"]
    assert "tension-controlled" in steel["substituted"]
    gov = _step(out, "Required steel — flexure or minimum governs")
    assert "minimum governs" in gov["substituted"]


# ── pad / strip / raft: governing steel stated ────────────────────────────────

def test_pad_minimum_governs():
    # Pad golden: flexure 530.4 mm²/m, minimum 845.0 mm²/m.
    out = _run("struct.pad_footing",
               {"N_Ed": 1200.0, "q_allow": 150.0, "bc": 400.0,
                "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    assert "0.95d cap governs" in _step(out, "Required bottom steel")["substituted"]
    gov = _step(out, "Required steel — flexure or minimum governs")
    assert "minimum governs" in gov["substituted"]


def test_strip_cap_and_governing_stated():
    out = _run("struct.strip_footing",
               {"N_Ed": 180.0, "q_allow": 150.0, "t": 300.0,
                "d": 350.0, "h": 450.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    steel = _step(out, "Required bottom steel")
    assert ("0.95d cap governs" in steel["substituted"]
            or "cap does not bite" in steel["substituted"])
    assert "singly reinforced" in steel["substituted"]
    assert "Required steel — flexure or minimum governs" in {s["label"] for s in out["steps"]}


def test_raft_governing_step_present():
    out = _run("struct.raft_foundation",
               {"N_total": 6000.0, "q_allow": 150.0, "N_col": 1200.0, "bc": 400.0,
                "edge_B": 1500.0, "edge_L": 1500.0, "d": 600.0, "h": 700.0,
                "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    gov = _step(out, "Required steel — flexure or minimum governs")
    assert "governs" in gov["substituted"]


# ── combined footing: longitudinal + transverse governing ─────────────────────

def test_combined_governing_steps_present():
    out = _run("struct.combined_footing",
               {"N1": 900.0, "N2": 1200.0, "s": 3000.0, "bc1": 400.0,
                "q_allow": 150.0, "d": 550.0, "h": 650.0, "fck": 30.0, "fyk": 460.0})
    assert out["status"] == "ok"
    long_steel = _step(out, "Required longitudinal steel")
    assert "singly reinforced" in long_steel["substituted"]
    assert ("0.95d cap governs" in long_steel["substituted"]
            or "cap does not bite" in long_steel["substituted"])
    gov = _step(out, "Required longitudinal steel — flexure or minimum governs")
    assert "governs" in gov["substituted"]
    trans_min = _step(out, "Minimum transverse steel")
    assert "governs" in trans_min["substituted"]
