"""Golden tests for struct.steel_tension (EC3 §6.2.3 / BS 5950-1 §4.6.1
/ AISC 360 Ch. D).

The worked bar — the steel-design course's tension lesson — all by hand:

    A       = 200 × 12 = 2,400 mm²
    A_net   = (200 − 2 × 22) × 12 = 1,872 mm²

EC3 (S275, f_y = 275, f_u = 430, γ_M0 = 1.0, γ_M2 = 1.25):
    N_pl,Rd = 2,400 × 275 / 1.0 = 660,000 N = 660.0 kN
    N_u,Rd  = 0.9 × 1,872 × 430 / 1.25 = 579,571 N = 579.6 kN
    N_t,Rd  = min(660.0, 579.6) = 579.6 kN — the holes govern

BS 5950-1 (same bar, K_e = 1.2 for S275, cl 3.4.3):
    A_e     = min(1.2 × 1,872, 2,400) = 2,246.4 mm²
    P_t     = min(275 × 2,400, 275 × 2,246.4) / 10³
            = min(660.0, 617.8) = 617.8 kN — the net section governs

AISC 360 (same bar, U = 1.0 — plate bolted through its full width,
Table D3.1 case 7, LRFD):
    yielding  φ_t·P_n = 0.90 × 275 × 2,400 / 10³ = 594.0 kN
    rupture   φ_t·P_n = 0.75 × 430 × 1,872 / 10³ = 603.7 kN
    design    φ_t·P_n = min(594.0, 603.7) = 594.0 kN — yielding governs

Against the hand example: the EC3 numbers are identical — the engine
reproduces the hand-verified calculation exactly.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "b": 200.0,
    "t": 12.0,
    "n_holes": 2,
    "d0": 22.0,
    "fy": 275.0,
    "fu": 430.0,
}

CITATIONS = {
    "EC3": "BS EN 1993-1-1:2005, §6.2.3",
    "BS5950": "BS 5950-1:2000, §4.6",
    "AISC": "AISC 360, Ch. D",
}


def _result(inputs, code="EC3"):
    module = registry.get("struct.steel_tension")
    assert module is not None, "struct.steel_tension should be registered"
    return module.run({**inputs, "code": code}, standard_citation=CITATIONS[code])


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_bar_matches_hand_calc_ec3():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_gross"] == 2400
    assert vals["A_net"] == 1872
    assert vals["A_eff"] == 1872
    assert vals["N_pl_Rd"] == 660.0
    assert vals["N_u_Rd"] == 579.6
    assert vals["N_t_Rd"] == 579.6
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.steel_tension").output_keys
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["governing_limit_state"] is True
    assert out["status"] == "ok"


def test_ec3_gross_governs_when_net_exceeds_gross():
    """Audit W6: EN 1993-1-1 §6.2.3 takes the SMALLER of the plastic
    resistance of the gross section and the ultimate resistance of the
    net section. One small hole (n = 1, d0 = 13): A = 2400, A_net = 2244,
    N_pl,Rd = 660.0 kN, N_u,Rd = 0.9·2244·430/1.25 = 694.7 kN — the net
    resistance EXCEEDS the gross one, so the gross section governs and
    N_t,Rd = 660.0 kN. The old `net_below_gross` check refused exactly
    this valid input as an anomaly; the `governing_limit_state` check
    passes it."""
    out = _result({**BASE, "n_holes": 1, "d0": 13.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_gross"] == 2400
    assert vals["A_net"] == 2244
    assert vals["N_pl_Rd"] == 660.0
    assert vals["N_u_Rd"] == 694.7
    assert vals["N_t_Rd"] == 660.0
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["governing_limit_state"] is True
    gov = next(s for s in out["steps"] if s["label"].startswith("Design tension resistance"))
    assert "The gross section governs" in gov["note"]


def test_worked_calculation_present_ec3():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "gross, net, plastic, ultimate, governs"
    assert [s["formula_id"] for s in out["steps"]] == [
        "tension-gross-area",
        "tension-net-area",
        "tension-plastic",
        "tension-ultimate",
        "tension-governs",
    ]
    assert all("BS EN 1993-1-1:2005, §6.2.3" in s["citation"] for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.steel_tension"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "2400" in out["steps"][0]["substituted"]
    assert "1872" in out["steps"][1]["substituted"]
    # The substituted line shows the exact intermediate (579,571.2 N) and
    # the rounded resistance (579.6 kN); the step value is the rounded one.
    assert "579571.2" in out["steps"][3]["substituted"]
    assert "579.6" in out["steps"][3]["substituted"]
    assert out["steps"][3]["value"] == 579.6


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_bs5950_same_bar():
    """BS 5950-1: K_e = 1.2 (S275, cl 3.4.3) lifts the net area to
    2,246.4 mm², so the net capacity is 617.8 kN against a gross 660.0 —
    the holes still govern, but less harshly than EC3's 579.6."""
    out = _result(BASE, code="BS5950")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_gross"] == 2400
    assert vals["A_net"] == 1872
    assert vals["A_eff"] == 2246.4
    assert vals["N_pl_Rd"] == 660.0
    assert vals["N_u_Rd"] == 617.8
    assert vals["N_t_Rd"] == 617.8
    assert len(out["steps"]) == 6, "gross, net, effective, gross cap, net cap, governs"
    assert out["steps"][2]["formula_id"] == "tension-effective-area"
    assert "1.2" in out["steps"][2]["substituted"]


def test_bs5950_s355():
    """S355 bar (f_y 355, f_u 510): K_e drops to 1.1, A_e = 2,059.2 mm²,
    gross 852.0 kN, net 731.0 kN — the net section governs."""
    out = _result({**BASE, "fy": 355.0, "fu": 510.0}, code="BS5950")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_eff"] == 2059.2
    assert vals["N_pl_Rd"] == 852.0
    assert vals["N_u_Rd"] == 731.0
    assert vals["N_t_Rd"] == 731.0


def test_aisc_same_bar():
    """AISC 360: yielding 594.0 kN against rupture 603.7 kN — yielding
    governs, so the holes do NOT decide this bar to AISC, unlike EC3."""
    out = _result(BASE, code="AISC")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_gross"] == 2400
    assert vals["A_net"] == 1872
    assert vals["A_eff"] == 1872
    assert vals["N_pl_Rd"] == 594.0
    assert vals["N_u_Rd"] == 603.7
    assert vals["N_t_Rd"] == 594.0
    assert len(out["steps"]) == 6, "gross, net, effective, yield, rupture, governs"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["governing_limit_state"] is True


def test_aisc_shear_lag_below_one():
    """With U = 0.85 (only part of the section connected) the effective
    net area falls to 1,591.2 mm² and rupture drops to 513.2 kN — rupture
    now governs over yielding at 594.0 kN."""
    out = _result({**BASE, "shear_lag_U": 0.85}, code="AISC")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_eff"] == 1591.2
    assert vals["N_u_Rd"] == 513.2
    assert vals["N_t_Rd"] == 513.2


def test_no_holes_gross_governs():
    """A bar with no holes: A_net = A = 2,400 mm², N_u,Rd = 743.0 kN
    (the 0.9 factor still evaluates) but the gross resistance 660.0 kN
    governs — and that is a normal result, not an anomaly."""
    out = _result({**BASE, "n_holes": 0, "d0": None})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_net"] == 2400
    assert vals["N_u_Rd"] == 743.0
    assert vals["N_t_Rd"] == 660.0


def test_smaller_bar_single_hole():
    """100 × 10 mm bar, one 18 mm hole: A = 1,000, A_net = 820,
    N_pl,Rd = 275.0 kN, N_u,Rd = 253.9 kN — the holes govern."""
    out = _result({"b": 100.0, "t": 10.0, "n_holes": 1, "d0": 18.0, "fy": 275.0, "fu": 430.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["A_gross"] == 1000
    assert vals["A_net"] == 820
    assert vals["N_pl_Rd"] == 275.0
    assert vals["N_u_Rd"] == 253.9
    assert vals["N_t_Rd"] == 253.9


def test_rejects_invalid_inputs():
    module = registry.get("struct.steel_tension")
    assert module is not None
    # Holes wider than the bar leave no net area.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "n_holes": 10})
    # Holes without a diameter have no net area.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "d0": None})
    # Ultimate below yield is not a steel.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "fu": 200.0})
    # BS 5950 K_e is tabulated only for S275 and S355.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "code": "BS5950", "fy": 460.0})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_bar_plan():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "tension_bar"
    assert plot["b"] == 200.0 and plot["t"] == 12.0
    assert plot["n_holes"] == 2 and plot["d0"] == 22.0
    assert plot["A"] == 2400.0 and plot["A_net"] == 1872.0
    assert plot["N_t_Rd"] == 579.6
    assert plot["governing"] == "net section"
    # The bar length is not an input — the diagram uses a nominal 3x width.
    assert plot["length_mm"] == 600.0
