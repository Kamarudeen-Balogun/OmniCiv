"""Golden tests for geotech.pile_group (individual piles versus block
failure, Das, *Principles of Geotechnical Engineering*).

The worked group — the same 3 × 3 group as the deep-foundations
course's hand example — all by hand:

    B          = 2 × 1.8 + 0.6 = 4.2 m
    Q_u,ind    = 9 × 1,391.1 = 12,519.9 kN
    Q_s,block  = (4 × 4.2) × 15 × 42 = 10,584 kN
    Q_b,block  = 4.2² × 720 = 12,700.8 kN
    Q_u,block  = 10,584 + 12,700.8 = 23,284.8 kN
    Q_u,group  = min(12,519.9, 23,284.8) = 12,519.9 kN

Against the hand example: identical numbers. The single-pile capacity
(1,391.1 kN) and the unit resistances (f_s = 42 kPa, q_b = 720 kPa) are
the single-pile lesson's own engine numbers — geotech.pile_capacity on
the same clay (c_u 60 kPa average / 80 kPa at the base, α = 0.7,
N_c = 9, D = 0.6 m, L = 15 m) returns Q_s = 1,187.5, Q_b = 203.6,
Q_u = 1,391.1 kN, f_s = 42.0 kPa, q_b = 720.0 kPa — so the group
module takes them as GIVEN inputs and never re-derives them from c_u.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "rows": 3,
    "cols": 3,
    "spacing": 1.8,
    "diameter": 0.6,
    "length": 15.0,
    "single_capacity": 1391.1,
    "shaft_friction": 42.0,
    "base_pressure": 720.0,
}

CITATION = "Das — Geotechnical Engineering"


def _result(inputs, citation=CITATION):
    module = registry.get("geotech.pile_group")
    assert module is not None, "geotech.pile_group should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_group_matches_hand_calc():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["block_width"] == 4.2
    assert vals["block_length"] == 4.2
    assert vals["Qu_ind"] == 12519.9
    assert vals["Qs_block"] == 10584.0
    assert vals["Qb_block"] == 12700.8
    assert vals["Qu_block"] == 23284.8
    assert vals["Qu_group"] == 12519.9
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("geotech.pile_group").output_keys
    # Every step cites Das — Geotechnical Engineering — never a clause number.
    assert all("Das — Geotechnical Engineering" in s["citation"] for s in out["steps"])
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["both_modes_checked"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "individuals, block shaft, block base, block total, governs"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "geotech.pile_group"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert "12,519.9" in out["steps"][0]["substituted"]
    assert "10,584" in out["steps"][1]["substituted"]
    assert "12,700.8" in out["steps"][2]["substituted"]
    assert "23,284.8" in out["steps"][3]["substituted"]
    assert "12,519.9" in out["steps"][4]["substituted"]
    # The shaft step shows the block perimeter, not just the answer.
    assert "16.8" in out["steps"][1]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_single_pile_inputs_agree_with_pile_capacity():
    """The group lesson's GIVEN inputs are the single-pile module's own
    outputs on the same clay — cross-checked here, not assumed."""
    pile = registry.get("geotech.pile_capacity")
    assert pile is not None
    out = pile.run(
        {"code": "BS8004", "solve_for": "capacity", "soil": "clay", "D": 0.6,
         "L": 15.0, "cu": 60.0, "cu_base": 80.0, "alpha": 0.7, "Nc": 9, "FS": 2.5},
        standard_citation="BS 8004",
    )
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert vals["Qult"] == 1391.1
    assert vals["fs"] == 42.0
    assert vals["qb"] == 720.0


def test_block_governs():
    """Low unit resistances against a strong single pile: 3 × 3, s = 1.8,
    D = 0.6, L = 15, Q_u = 2,000 kN, f_s = 10 kPa, q_b = 100 kPa.
    Block: shaft 16.8 × 15 × 10 = 2,520; base 17.64 × 100 = 1,764;
    total 4,284 kN < individuals 18,000 kN — the block governs."""
    out = _result({**BASE, "single_capacity": 2000.0, "shaft_friction": 10.0, "base_pressure": 100.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["Qu_ind"] == 18000.0
    assert vals["Qs_block"] == 2520.0
    assert vals["Qb_block"] == 1764.0
    assert vals["Qu_block"] == 4284.0
    assert vals["Qu_group"] == 4284.0
    assert "the block governs" in out["steps"][4]["substituted"]


def test_rectangular_group():
    """2 × 3 group, same spacing and soil: B_x = 2 × 1.8 + 0.6 = 4.2 m,
    B_y = 1 × 1.8 + 0.6 = 2.4 m; perimeter 13.2 m; shaft
    13.2 × 15 × 42 = 8,316 kN; base 4.2 × 2.4 × 720 = 7,257.6 kN;
    block 15,573.6 kN; individuals 6 × 1,391.1 = 8,346.6 kN govern."""
    out = _result({**BASE, "rows": 2, "cols": 3})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["block_width"] == 4.2
    assert vals["block_length"] == 2.4
    assert vals["Qu_ind"] == 8346.6
    assert vals["Qs_block"] == 8316.0
    assert vals["Qb_block"] == 7257.6
    assert vals["Qu_block"] == 15573.6
    assert vals["Qu_group"] == 8346.6


def test_single_pile_group():
    """1 × 1: the block is one pile wide (B = D = 0.6 m); shaft
    2.4 × 15 × 42 = 1,512 kN, base 0.36 × 720 = 259.2 kN, block
    1,771.2 kN > the single pile's 1,391.1 kN — the pile governs."""
    out = _result({**BASE, "rows": 1, "cols": 1})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["block_width"] == 0.6
    assert vals["Qu_ind"] == 1391.1
    assert vals["Qu_block"] == 1771.2
    assert vals["Qu_group"] == 1391.1


def test_rejects_invalid_inputs():
    module = registry.get("geotech.pile_group")
    assert module is not None
    # A grid with no rows is no group.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "rows": 0})
    # Piles cannot touch: spacing must be positive.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "spacing": 0.0})
    # A pile with no diameter has no shaft and no base.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "diameter": 0.0})
    # A pile with no length carries nothing by shaft.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "length": 0.0})
    # The single-pile capacity is the input the whole comparison hangs on.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "single_capacity": 0.0})
    # A negative shaft friction is impossible.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "shaft_friction": -1.0})


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_is_the_grid_in_its_block():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "pile_group"
    assert p["rows"] == 3 and p["cols"] == 3 and p["n"] == 9
    assert p["spacing"] == 1.8 and p["D"] == 0.6 and p["L"] == 15.0
    assert p["Bx"] == 4.2 and p["By"] == 4.2
    assert p["Qu_ind"] == 12519.9 and p["Qu_block"] == 23284.8
    assert p["Qu_group"] == 12519.9 and p["governs"] == "individual"
