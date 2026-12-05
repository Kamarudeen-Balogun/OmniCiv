"""H1–H5 derivations for the two-way slab and the DDM slab modules.

Hand-verified fixtures:
- Two-way panel, 4.5 x 6.0 m, interior, h 250 mm, cover 25 mm, T12,
  finishes 1.0 + partitions 1.0 + imposed 3.0 kN/m2: G_k 8.25 (self-weight
  6.25 + 1.0 + 1.0), w_Ed 1.4*8.25 + 1.6*3.0 = 16.35, d 219, dy 207,
  M_sx,span 0.0357*16.35*4.5^2 = 11.81 kN.m/m (Table 3.14 interior,
  ly/lx 1.333, interpolated span coefficient 0.0357).
- DDM panel, 6.0 x 6.0 m, c 400 x 400, h 200 mm, cover 20 mm, T16,
  finishes 1.0 + imposed 3.0 kN/m2: G_k 6.0 (self-weight 5.0 + 1.0),
  q_u 1.2*6.0 + 1.6*3.0 = 12.0, D 6.0, L 3.0 (L/D 0.5 <= 2), d 172,
  M0 12.0*6.0*5.6^2/8 = 282.24 kN.m.
"""
from __future__ import annotations

import pytest

from omniciv_compute.modules.structural import rc_slab_ddm, rc_slab_two_way
from omniciv_compute.schemas.structural.rc_slab_ddm import RcSlabDdmInput
from omniciv_compute.schemas.structural.rc_slab_two_way import RcSlabTwoWayInput


def test_two_way_buildup_and_d_from() -> None:
    inp = RcSlabTwoWayInput(
        edge_condition="interior",
        lx=4500,
        ly=6000,
        load_buildup={
            "components": [
                {"label": "Finishes", "kind": "dead", "value": 1.0},
                {"label": "Partitions", "kind": "dead", "value": 1.0},
                {"label": "Imposed", "kind": "imposed", "value": 3.0},
            ],
            "imposed_category": "A",
        },
        d_from={"h": 250, "cover": 25, "bar_dia": 12},
        fcu=25,
        fy=460,
    )
    out = rc_slab_two_way.run(inp)
    assert out["status"] == "ok"
    # G_k = 6.25 (self-weight) + 1.0 + 1.0 = 8.25; w_Ed = 1.4*8.25 + 1.6*3 = 16.35
    assert any(
        s["label"].startswith("Design load w_Ed")
        and "16.35 kN/m²" in s["substituted"]
        for s in out["steps"]
    )
    assert any(s["label"] == "Effective depth d from the overall depth (BS 8110-1 §3.4.4.3)" for s in out["steps"])
    # d = 250 - 25 - 6 = 219; dy = 219 - 12 = 207 (inner layer)
    d_param = next(p for p in out["parameters"] if p["name"] == "Effective depth (short-span steel)")
    assert d_param["value"] == "219"
    dy_param = next(p for p in out["parameters"] if p["name"] == "Effective depth (long-span steel)")
    assert dy_param["value"] == "207"
    # M_sx,span = 0.0357 * 16.35 * 4.5^2 = 11.81 (Table 3.14 interior)
    assert abs(next(r for r in out["results"] if r["key"] == "M_sx_span")["value"] - 11.81) < 0.05
    assert any(s["label"] == "Proposed reinforcement (BS 4449 Table 7 bar areas)" for s in out["steps"])


def test_two_way_direct_path_unchanged() -> None:
    """Direct w_Ed + direct d must reproduce the existing golden exactly."""
    inp = RcSlabTwoWayInput(
        edge_condition="interior",
        lx=4500,
        ly=6000,
        w_Ed=16.35,
        d=219,
        fcu=25,
        fy=460,
    )
    out = rc_slab_two_way.run(inp)
    assert out["status"] == "ok"
    assert abs(next(r for r in out["results"] if r["key"] == "M_sx_span")["value"] - 11.81) < 0.05
    assert not any("Effective depth d from" in s["label"] for s in out["steps"])


def test_two_way_both_loads_refused() -> None:
    with pytest.raises(ValueError, match="give exactly one of the design load w_Ed"):
        RcSlabTwoWayInput(
            edge_condition="interior",
            lx=4500,
            ly=6000,
            w_Ed=16.35,
            load_buildup={"components": [{"label": "Imposed", "kind": "imposed", "value": 3.0}]},
            d=219,
            fcu=25,
            fy=460,
        )


def test_ddm_buildup_and_d_from() -> None:
    inp = RcSlabDdmInput(
        l1=6000,
        l2=6000,
        c1=400,
        c2=400,
        load_buildup={
            "components": [
                {"label": "Finishes", "kind": "dead", "value": 1.0},
                {"label": "Imposed", "kind": "imposed", "value": 3.0},
            ],
            "imposed_category": "A",
        },
        h=200,
        d_from={"h": 200, "cover": 20, "bar_dia": 16},
        fc=25,
        fy=420,
    )
    out = rc_slab_ddm.run(inp)
    assert out["status"] == "ok"
    # G_k = 5.0 (self-weight) + 1.0 = 6.0; q_u = 1.2*6.0 + 1.6*3.0 = 12.0
    assert any(
        s["label"].startswith("Design load w_Ed")
        and "= 12 kN/m²" in s["substituted"]
        for s in out["steps"]
    )
    # d = 200 - 20 - 8 = 172
    d_param = next(p for p in out["parameters"] if p["name"] == "Effective depth (direction being designed)")
    assert d_param["value"].startswith("172")
    # M0 = q_u*l2*ln^2/8 = 12.0*6.0*5.6^2/8 = 282.24
    assert abs(next(r for r in out["results"] if r["key"] == "M0")["value"] - 282.24) < 0.05
    assert any(s["label"] == "Proposed reinforcement (ASTM A615 bar areas)" for s in out["steps"])


def test_ddm_direct_path_unchanged() -> None:
    inp = RcSlabDdmInput(
        l1=6000,
        l2=6000,
        c1=400,
        c2=400,
        qu=12.0,
        D=6.0,
        L=3.0,
        h=200,
        d=172,
        fc=25,
        fy=420,
    )
    out = rc_slab_ddm.run(inp)
    assert out["status"] == "ok"
    assert abs(next(r for r in out["results"] if r["key"] == "M0")["value"] - 282.24) < 0.05


def test_ddm_buildup_ld_over_two_refused() -> None:
    """L/D > 2 from the build-up must be refused in the module."""
    with pytest.raises(ValueError, match="L/D = 3.000 exceeds 2.0"):
        inp = RcSlabDdmInput(
            l1=6000,
            l2=6000,
            c1=400,
            c2=400,
            load_buildup={
                "components": [
                    # G_k is the 200 mm self-weight alone (5.0); Q_k 15.0
                    # gives L/D = 15.0/5.0 = 3.0, over the §8.10.2.6 limit.
                    {"label": "Imposed", "kind": "imposed", "value": 15.0},
                ],
                "imposed_category": "A",
            },
            h=200,
            d_from={"h": 200, "cover": 20, "bar_dia": 16},
            fc=25,
            fy=420,
        )
        rc_slab_ddm.run(inp)
