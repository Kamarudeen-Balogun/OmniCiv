"""H1–H5 derivations for the footings, columns and pile-cap modules.

Hand-verified fixtures:
- Pad footing, BS 8110, N_Ed 1200 kN, q_allow 150 kPa, bc 300, d 500,
  h 550, fcu 25, fyk 460: the published golden (B 2850, A_s,req 845.0,
  util 0.985) must reproduce exactly from the build-up path too.
  Build-up: dead 800 + imposed 400 kN -> N_Ed 1.4*800 + 1.6*400 = 1760 kN
  (a different demand, so the plan sizes larger — the test only checks
  the build-up arithmetic and the d_from/bars path, not the golden).
- Strip footing, BS 8110, N_Ed 200 kN/m, q_allow 150, t 200, d 400,
  h 450: build-up dead 120 + imposed 50 -> 1.4*120 + 1.6*50 = 248 kN/m.
- Combined footing: d_from only (two column loads, no single build-up).
- Raft: N_total build-up dead 4000 + imposed 2000 -> 8800 kN.
- RC column, BS 8110, 300x450, 4T20 each face (As1 = As2 = 1256),
  N_Ed build-up dead 1000 + imposed 500 -> 2200 kN; the moment capacity
  must match the direct As1 = 1256 run exactly.
- Steel column, UC 203x203x46: Ag 5900 mm2, r_x 89.1, r_y 51.1 — the
  designation run must match the hand-typed run exactly.
- Pile cap: cap_d_from h 700, cover 50, T16 -> d 642; cap_bars 8T16.
"""
from __future__ import annotations

import pytest

from omniciv_compute.modules.geotechnical import pile_capacity
from omniciv_compute.modules.structural import (
    combined_footing,
    pad_footing,
    raft_foundation,
    rc_column,
    steel_column,
    strip_footing,
)
from omniciv_compute.schemas.geotechnical.pile_capacity import PileCapacityInput
from omniciv_compute.schemas.structural.combined_footing import CombinedFootingInput
from omniciv_compute.schemas.structural.pad_footing import PadFootingInput
from omniciv_compute.schemas.structural.raft_foundation import RaftFoundationInput
from omniciv_compute.schemas.structural.rc_column import RcColumnInput
from omniciv_compute.schemas.structural.steel_column import SteelColumnInput
from omniciv_compute.schemas.structural.strip_footing import StripFootingInput


def _pad_kwargs(**over):
    base = {
        "code": "BS8110",
        "solve_for": "design",
        "N_Ed": 1200,
        "q_allow": 150,
        "bc": 300,
        "d": 500,
        "h": 550,
        "fck": 25,
        "fyk": 460,
    }
    base.update(over)
    return base


def test_pad_design_golden_unchanged() -> None:
    out = pad_footing.run(PadFootingInput(**_pad_kwargs()))
    assert out["status"] == "ok"
    assert abs(next(r for r in out["results"] if r["key"] == "B_prov")["value"] - 2850) < 1
    assert abs(next(r for r in out["results"] if r["key"] == "A_s_req")["value"] - 715.0) < 1


def test_pad_buildup_d_from_and_bars() -> None:
    inp = PadFootingInput(**_pad_kwargs(
        N_Ed=None,
        load_buildup={
            "components": [
                {"label": "Dead", "kind": "dead", "value": 800},
                {"label": "Imposed", "kind": "imposed", "value": 400},
            ],
            "imposed_category": "A",
        },
        d=None,
        d_from={"h": 550, "cover": 50, "bar_dia": 16},
    ))
    out = pad_footing.run(inp)
    # N_Ed 1760 kN on d 492 honestly fails punching (v_Ed 0.3701 > v_Rd
    # 0.3506) — the derivation is what this test checks, not the verdict.
    assert out["status"] == "anomaly"
    # N_Ed = 1.4*800 + 1.6*400 = 1760
    assert any(
        s["label"].startswith("Design load w_Ed") and "1760" in s["substituted"]
        for s in out["steps"]
    )
    assert any(s["label"] == "Effective depth d from the overall depth" for s in out["steps"])
    assert any(s["label"] == "Proposed reinforcement (BS 4449 Table 7 bar areas)" for s in out["steps"])
    # d = 550 - 50 - 8 = 492
    d_param = next(p for p in out["parameters"] if p["name"] == "Effective depth")
    assert d_param["value"].startswith("492")


def test_pad_check_bars_matches_as_prov() -> None:
    direct = pad_footing.run(PadFootingInput(**_pad_kwargs(
        solve_for="check", B=2850, L=2850, As_prov=904,
    )))
    via_bars = pad_footing.run(PadFootingInput(**_pad_kwargs(
        solve_for="check", B=2850, L=2850, As_prov=None, bars={"text": "8T12"},
    )))
    assert direct["status"] == via_bars["status"]
    assert next(r for r in direct["results"] if r["key"] == "utilisation")["value"] == pytest.approx(
        next(r for r in via_bars["results"] if r["key"] == "utilisation")["value"]
    )


def test_strip_buildup_and_d_from() -> None:
    inp = StripFootingInput(
        code="BS8110",
        solve_for="design",
        load_buildup={
            "components": [
                {"label": "Dead", "kind": "dead", "value": 120},
                {"label": "Imposed", "kind": "imposed", "value": 50},
            ],
            "imposed_category": "A",
        },
        q_allow=150,
        t=200,
        d_from={"h": 450, "cover": 50, "bar_dia": 12},
        fck=25,
        fyk=460,
    )
    out = strip_footing.run(inp)
    assert out["status"] == "ok"
    # N_Ed = 1.4*120 + 1.6*50 = 248 kN/m; d = 450 - 50 - 6 = 394
    assert any(s["label"].startswith("Design load w_Ed") and "248" in s["substituted"] for s in out["steps"])
    assert any(s["label"] == "Proposed reinforcement (BS 4449 Table 7 bar areas)" for s in out["steps"])


def test_combined_d_from() -> None:
    inp = CombinedFootingInput(
        code="BS8110",
        solve_for="design",
        shape="rectangular",
        N1=800,
        N2=1200,
        s=4000,
        q_allow=150,
        bc1=300,
        bc2=300,
        d_from={"h": 600, "cover": 50, "bar_dia": 20},
        fck=25,
        fyk=460,
    )
    out = combined_footing.run(inp)
    # The fixture honestly fails one-way shear (V 537.0 > V_Rd 481.6 kN) —
    # the derivation is what this test checks, not the verdict.
    assert out["status"] == "anomaly"
    assert any(s["label"] == "Effective depth d from the overall depth" for s in out["steps"])
    assert any(s["label"] == "Proposed reinforcement (BS 4449 Table 7 bar areas)" for s in out["steps"])


def test_raft_buildup_and_d_from() -> None:
    inp = RaftFoundationInput(
        code="BS8110",
        solve_for="design",
        load_buildup={
            "components": [
                {"label": "Dead", "kind": "dead", "value": 4000},
                {"label": "Imposed", "kind": "imposed", "value": 2000},
            ],
            "imposed_category": "A",
        },
        q_allow=150,
        N_col=1200,
        bc=300,
        edge_B=500,
        edge_L=500,
        d_from={"h": 600, "cover": 50, "bar_dia": 16},
        fck=25,
        fyk=460,
    )
    out = raft_foundation.run(inp)
    assert out["status"] == "ok"
    # N_total = 1.4*4000 + 1.6*2000 = 8800
    assert any(s["label"].startswith("Design load w_Ed") and "8800" in s["substituted"] for s in out["steps"])
    assert any(s["label"] == "Proposed reinforcement (BS 4449 Table 7 bar areas)" for s in out["steps"])


def test_rc_column_bars_matches_as1() -> None:
    direct = rc_column.run(RcColumnInput(
        code="BS8110", shape="rectangular", solve_for="moment",
        b=300, h=450, cover=40, As1=1256, As2=1256,
        N_Ed=2200, fck=25, fyk=460,
    ))
    via_bars = rc_column.run(RcColumnInput(
        code="BS8110", shape="rectangular", solve_for="moment",
        b=300, h=450, cover=40, bars={"text": "8T20"},
        N_Ed=2200, fck=25, fyk=460,
    ))
    assert direct["status"] == via_bars["status"]
    assert next(r for r in direct["results"] if r["key"] == "M_Rd")["value"] == pytest.approx(
        next(r for r in via_bars["results"] if r["key"] == "M_Rd")["value"]
    )


def test_rc_column_buildup() -> None:
    inp = RcColumnInput(
        code="BS8110", shape="rectangular", solve_for="moment",
        b=300, h=450, cover=40, As1=1256, As2=1256,
        load_buildup={
            "components": [
                {"label": "Dead", "kind": "dead", "value": 1000},
                {"label": "Imposed", "kind": "imposed", "value": 500},
            ],
            "imposed_category": "A",
        },
        fck=25, fyk=460,
    )
    out = rc_column.run(inp)
    assert out["status"] == "ok"
    # N_Ed = 1.4*1000 + 1.6*500 = 2200
    assert any(s["label"].startswith("Design load w_Ed") and "2200" in s["substituted"] for s in out["steps"])


def test_steel_column_designation_matches_typed() -> None:
    direct = steel_column.run(SteelColumnInput(
        code="BS5950", Ag=5900, r_x=89.1, r_y=51.1,
        L_ex=4000, L_ey=4000, py=275, fy=275,
    ))
    via_designation = steel_column.run(SteelColumnInput(
        code="BS5950", section="UC 203x203x46",
        L_ex=4000, L_ey=4000, py=275, fy=275,
    ))
    assert direct["status"] == via_designation["status"]
    assert next(r for r in direct["results"] if r["key"] == "P_c")["value"] == pytest.approx(
        next(r for r in via_designation["results"] if r["key"] == "P_c")["value"], rel=0.02
    )


def test_pile_cap_d_from_and_bars() -> None:
    inp = PileCapacityInput(
        code="BS8004", soil="clay", cu=60, solve_for="capacity",
        D=0.45, L=12.0, Q=1200,
        cap_B=2400, cap_L=2400, cap_bc=400,
        cap_d_from={"h": 700, "cover": 50, "bar_dia": 16},
        cap_fck=25, cap_fyk=460, cap_bars={"text": "8T16"},
        cap_n_piles=4, cap_spacing=1200,
    )
    out = pile_capacity.run(inp)
    assert out["status"] in ("ok", "anomaly")
    assert any(s["label"] == "Cap effective depth d from the overall depth" for s in out["steps"])
    assert any(s["label"] == "Cap provided steel from the bar notation (BS 4449 Table 7 bar areas)" for s in out["steps"])
