"""Golden tests for struct.rc_slab_two_way (BS 8110-1:1997 only).

The coefficient tables were verified in Phase 1 against the standard text
itself (BS 8110-1:1997 pp. 37–38, Tables 3.13/3.14/3.15) and two
independent secondary sources that agree cell for cell (IStructE
"Restrained slabs" Tables 3.11/3.12/3.13; textbook Tables 8.4/8.5).

Three goldens, each by hand:

* INTERIOR (ratio 1.0, hand-checkable): 5000 × 5000 mm, w = 20 kN/m²,
  d = 150 mm, h = 175 mm, f_cu = 30 MPa, f_y = 460 MPa. n·l_x² = 500.
  βsx,neg 0.031 → m_sx,sup 15.5; βsx,pos 0.024 → 12.0; βsy,neg 0.032 →
  16.0; βsy,pos 0.024 → 12.0 kN·m/m. Steel (f_yd = 460/1.15 = 400.0,
  z capped at 0.95d = 142.5 mm): 271.9 / 210.5 / 280.7 / 210.5 mm²/m;
  minimum Table 3.25 0.13%·1000·175 = 227.5 (flexure governs both
  directions). Shear Table 3.15: βvx = βvy = 0.33 → V = 33.0 kN/m each
  way; v_c,x = 0.4857 MPa → V_Rd,x = 72.9, v_c,y = 0.4909 → 73.6 kN/m.
  Deflection: basic 26, f_s = (5/8)·460·(210.5/227.5) = 266.0 MPa,
  M/bd² = 0.5333 → MF = 1.7765 → allowable l_x/d = 46.19 vs actual
  33.33 (U 0.722, governing). d_req = 127.2 mm (the bisection root of
  l_x/d = 26·MF(d) — NOT the one-shot flexure depth 58.5 mm; at
  d = 127.2, MF = 1.5119 gives 39.31 against an actual 39.31).

* SIMPLY SUPPORTED (published worked example, blogspot — Engr. Abdul
  Latif): 4000 × 5000 mm, w = 12.08 kN/m², d = 145 mm, d_y = 135 mm,
  h = 175 mm, f_cu = 30 MPa, f_y = 500 MPa. ly/lx = 1.25 → αsx = 0.0885,
  αsy = 0.0570 by linear interpolation (exactly as the example does) →
  m_sx = 17.11, m_sy = 11.02 kN·m/m. The example's STEEL (285 / 197
  mm²/m) uses 0.87·f_y (γ_m = 1.15); this module now follows the final
  amended BS 8110-1:1997 (Amendment 3, 2005), f_yd = f_y/1.15, so its
  steel is 285.6 / 197.6 mm²/m — matching the published areas (the
  moments agree exactly).
  Table 3.25 minimum is NOT evaluated (f_y = 500 is not tabulated).
  Shear is NOT evaluated (Table 3.15 covers restrained panels only).
  Deflection honestly FAILS in design mode (f_s = (5/8)·500 = 312.5 MPa,
  MF = 1.3499, allowable 27.00 vs actual 27.59, U 1.022): the example
  passes only because its PROVIDED steel (H10 @ 200 = 393 mm²/m) exceeds
  the required steel, lowering f_s to 242 MPa and MF to 1.69. The
  module reports the failure, it does not hide it.

* TWO ADJACENT EDGES (published worked example 3, Owen Brooker,
  IStructE CCIP-018): 7200 × 9000 mm, w = 18.5 kN/m², d = 217 mm,
  h = 250 mm, f_cu = 35 MPa, f_y = 500 MPa. ly/lx = 1.25 → βsx,neg
  0.0660, βsx,pos 0.0490, βsy,neg 0.0450, βsy,pos 0.0340 (interpolated).
  Brooker reads the 1.3 COLUMN instead (β −0.069 / +0.051, i.e. he
  rounds the ratio up), so his moments (66.2 / 48.9) run ~4% above the
  module's (63.3 / 47.0) — same table, different between-table rule;
  interpolation is the module's stated rule (Structville). Moments:
  63.3 / 47.0 / 43.2 / 32.6 kN·m/m. Steel (f_yd = 434.78): 706.2 /
  524.3 / 481.5 / 363.8 mm²/m (Brooker's 738 at the support is the
  0.87·f_y figure — the module now agrees with it). Shear Table 3.15:
  βvx = 0.485 (0.47→0.50 interpolated), βvy = 0.40 → V_sx = 64.6,
  V_sy = 53.3 kN/m; v_c,x = 0.5667 MPa → V_Rd,x = 123.0 kN/m
  (Brooker's βvx = 0.50 / V = 66.6 is again the rounded-up 1.3 column).
  Deflection honestly FAILS in design mode (MF = 1.2723, allowable
  33.08 vs actual 33.18, U 1.003 — Brooker passes with provided steel
  646 mm²/m giving f_s = 280 MPa, MF = 1.39, allowable 36.2).
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core import registry

INTERIOR = {"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
            "w_Ed": 20.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0}
SIMPLY = {"edge_condition": "simply_supported", "lx": 4000.0, "ly": 5000.0,
          "w_Ed": 12.08, "d": 145.0, "dy": 135.0, "h": 175.0,
          "fcu": 30.0, "fy": 500.0}
BROOKER = {"edge_condition": "two_adjacent_edges_discontinuous",
           "lx": 7200.0, "ly": 9000.0, "w_Ed": 18.5, "d": 217.0,
           "h": 250.0, "fcu": 35.0, "fy": 500.0}


def _result(inputs, citation="BS 8110-1:1997, §3.5.3"):
    module = registry.get("struct.rc_slab_two_way")
    assert module is not None, "struct.rc_slab_two_way should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _params(out):
    return {(p["symbol"], p["name"]): p["value"] for p in out["parameters"]}


# ── Interior panel — the hand-checkable golden ───────────────────────────────

def test_interior_panel_matches_hand_calc():
    out = _result(INTERIOR)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_sup"], 15.5, abs_tol=0.01)
    assert math.isclose(vals["M_sx_span"], 12.0, abs_tol=0.01)
    assert math.isclose(vals["M_sy_sup"], 16.0, abs_tol=0.01)
    assert math.isclose(vals["M_sy_span"], 12.0, abs_tol=0.01)
    assert math.isclose(vals["A_sx_req"], 271.9, abs_tol=0.5)
    assert math.isclose(vals["A_sy_req"], 280.7, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 33.0, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 72.9, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 127.2, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.722, abs_tol=0.002)
    params = _params(out)
    assert params[("A_{sx,span}", "Required bottom steel, short span (flexure)")] == "210.5"
    assert params[("A_{sy,sup}", "Required top steel, long span (flexure)")] == "280.7"
    assert all(c["passed"] for c in out["checks"])
    assert out["provenance"]["module_key"] == "struct.rc_slab_two_way"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert out["provenance"]["formula_id"] == "slab_twoway_moments"


def test_interior_worked_calc_is_reproducible():
    out1 = _result({"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
                    "w_Ed": 20.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0})
    out2 = _result({"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
                    "w_Ed": 20.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out1 == out2
    # 12, not 10: Phase 1 stated-conditions adds the "flexure or minimum
    # governs" step after the minimum-steel step, and H3 adds the proposed
    # reinforcement step at the end.
    assert len(out1["steps"]) == 12
    for s in out1["steps"]:
        assert s["expression"] and s["substituted"] and s["citation"]
        assert "value" in s and "formula_id" in s
    assert out1["steps"][2]["formula_id"] == "slab_twoway_moments"
    assert "15.500" in out1["steps"][3]["substituted"]
    assert "46.19" in out1["steps"][8]["substituted"]
    # Phase 1: the governing step states which steel governs, per direction.
    assert out1["steps"][6]["label"] == "Required steel — flexure or minimum governs"
    assert "flexure governs" in out1["steps"][6]["substituted"]
    # Phase 1: the flexure step states the 0.95d cap outcome (here it governs).
    assert "0.95d cap governs" in out1["steps"][4]["substituted"]


# ── Simply supported — the published blogspot example ────────────────────────

def test_simply_supported_matches_published_example():
    out = _result(SIMPLY)
    # Deflection fails honestly in design mode (see module docstring), so
    # the status is anomaly — but the moments and steel are still reported.
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_span"], 17.11, abs_tol=0.02)
    assert math.isclose(vals["M_sy_span"], 11.02, abs_tol=0.02)
    assert math.isclose(vals["M_sx_sup"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["M_sy_sup"], 0.0, abs_tol=1e-9)
    # Steel by the platform convention (f_yd = f_y/1.05), NOT the
    # example's 0.87·f_y figures (285 / 197).
    assert math.isclose(vals["A_sx_req"], 285.6, abs_tol=0.5)
    assert math.isclose(vals["A_sy_req"], 197.6, abs_tol=0.5)
    # No shear check for a simply-supported panel (Table 3.15 is
    # restrained panels only).
    assert math.isclose(vals["V_Ed"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["V_Rd"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["d_req"], 147.0, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.022, abs_tol=0.002)
    failed = [c for c in out["checks"] if not c["passed"]]
    assert [c["name"] for c in failed] == ["deflection_adequate"]
    assert any("Table 3.15 covers restrained panels" in lim for lim in out["limitations"])
    assert any("gives minima only for f_y = 250 and 460" in lim for lim in out["limitations"])
    # The long-span steel uses the inner-layer depth dy = 135, not d.
    assert "d_y = 135" in out["steps"][4]["substituted"]


# ── Two adjacent edges — Brooker worked example 3 ────────────────────────────

def test_two_adjacent_matches_brooker_coefficients():
    out = _result(BROOKER)
    assert out["status"] == "anomaly"  # deflection fails in design mode (see docstring)
    vals = _vals(out)
    # Interpolated coefficients (Brooker's rounded-up 1.3-column moments
    # are 66.2 / 48.9; the module's interpolated moments are ~4% lower).
    assert math.isclose(vals["M_sx_sup"], 63.3, abs_tol=0.05)
    assert math.isclose(vals["M_sx_span"], 47.0, abs_tol=0.05)
    assert math.isclose(vals["M_sy_sup"], 43.2, abs_tol=0.05)
    assert math.isclose(vals["M_sy_span"], 32.6, abs_tol=0.05)
    assert math.isclose(vals["A_sx_req"], 706.2, abs_tol=0.5)
    assert math.isclose(vals["A_sy_req"], 481.5, abs_tol=0.5)
    # Shear: βvx 0.485 interpolated (Brooker's 0.50 is the 1.3 column).
    assert math.isclose(vals["V_Ed"], 64.6, abs_tol=0.1)
    assert math.isclose(vals["V_Rd"], 123.0, abs_tol=0.5)
    assert math.isclose(vals["d_req"], 217.4, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 1.003, abs_tol=0.002)
    failed = [c for c in out["checks"] if not c["passed"]]
    assert [c["name"] for c in failed] == ["deflection_adequate"]
    assert "0.0660" in out["steps"][2]["substituted"]
    assert "0.0490" in out["steps"][2]["substituted"]


# ── Exact tabulated ratio + the "—" (no support moment) cases ───────────────

def test_exact_tabulated_ratio_and_minimum_governs():
    # ly/lx = 1.5 exactly — coefficients read straight off Table 3.14, no
    # interpolation. One long edge discontinuous.
    out = _result({"edge_condition": "one_long_edge_discontinuous",
                   "lx": 4000.0, "ly": 6000.0, "w_Ed": 15.0, "d": 175.0,
                   "h": 200.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_sup"], 17.52, abs_tol=0.01)  # 0.073·240
    assert math.isclose(vals["M_sx_span"], 13.2, abs_tol=0.01)  # 0.055·240
    assert math.isclose(vals["M_sy_sup"], 8.88, abs_tol=0.01)   # 0.037·240
    assert math.isclose(vals["M_sy_span"], 6.72, abs_tol=0.01)  # 0.028·240
    # Flexure needs 263.5 / 133.5: the 0.13% minimum (260.0) still
    # governs y, but flexure now governs x.
    assert math.isclose(vals["A_sx_req"], 263.5, abs_tol=0.5)
    assert math.isclose(vals["A_sy_req"], 260.0, abs_tol=0.5)
    assert math.isclose(vals["V_Ed"], 30.6, abs_tol=0.1)  # 0.51·15·4
    assert math.isclose(vals["V_Rd"], 76.9, abs_tol=0.5)
    assert math.isclose(vals["utilisation"], 0.440, abs_tol=0.003)
    assert math.isclose(vals["d_req"], 112.7, abs_tol=1.0)
    # Slab-panel plot: the panel carries the run's own spans and moments.
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "slab_twoway"
    plot = out["plots"][0]
    assert plot["lx"] == 4000.0 and plot["ly"] == 6000.0
    assert plot["edge"] == "one_long_edge_discontinuous"
    assert plot["M_sx_sup"] == 17.52 and plot["M_sx_span"] == 13.2
    assert plot["M_sy_sup"] == 8.88 and plot["M_sy_span"] == 6.72


def test_two_long_edges_has_no_short_support_moment():
    out = _result({"edge_condition": "two_long_edges_discontinuous",
                   "lx": 4000.0, "ly": 5000.0, "w_Ed": 12.0, "d": 150.0,
                   "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_sup"], 0.0, abs_tol=1e-9)  # "—" in Table 3.14
    assert math.isclose(vals["M_sy_sup"], 8.64, abs_tol=0.01)  # 0.045·192
    assert math.isclose(vals["M_sx_span"], 11.62, abs_tol=0.02)  # interp 0.0605·192
    assert "no support moment" in out["steps"][4]["substituted"]


def test_four_edges_discontinuous_has_no_support_moments():
    out = _result({"edge_condition": "four_edges_discontinuous",
                   "lx": 4000.0, "ly": 4000.0, "w_Ed": 10.0, "d": 150.0,
                   "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_sup"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["M_sy_sup"], 0.0, abs_tol=1e-9)
    assert math.isclose(vals["M_sx_span"], 8.8, abs_tol=0.01)  # 0.055·160
    assert math.isclose(vals["M_sy_span"], 8.96, abs_tol=0.01)  # 0.056·160
    assert math.isclose(vals["A_sx_req"], 227.5, abs_tol=0.5)  # minimum governs
    assert math.isclose(vals["V_Ed"], 13.2, abs_tol=0.1)  # 0.33·10·4
    assert math.isclose(vals["utilisation"], 0.667, abs_tol=0.003)  # deflection governs


def test_ratio_2_boundary_is_two_way():
    out = _result({"edge_condition": "interior", "lx": 3000.0, "ly": 6000.0,
                   "w_Ed": 10.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["M_sx_sup"], 5.67, abs_tol=0.01)  # 0.063·90
    assert math.isclose(vals["M_sy_sup"], 2.88, abs_tol=0.01)  # 0.032·90


# ── Validation: impossible panels are refused, not computed ──────────────────

def test_validation_refuses_impossible_panels():
    # Module.run returns a validation_error envelope (registry pattern),
    # it does not raise — the error message is what the engineer sees.
    base = {"edge_condition": "interior", "lx": 4000.0, "ly": 5000.0,
            "w_Ed": 12.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0}

    def errors_for(bad):
        out = _result({**base, **bad})
        assert out["status"] == "validation_error", out
        return " ".join(e["msg"] for e in out["errors"])

    assert "shorter span" in errors_for({"lx": 5000.0, "ly": 4000.0})
    assert "one-way" in errors_for({"ly": 9000.0})
    assert "must not exceed d" in errors_for({"dy": 175.0})
    assert "must exceed the effective depth" in errors_for({"h": 150.0})
    for bad in ({"w_Ed": 0.0}, {"d": 0.0}, {"fcu": 0.0}, {"fy": -1.0},
                {"edge_condition": "three_sides_continuous"}):
        out = _result({**base, **bad})
        assert out["status"] == "validation_error", bad


def test_over_reinforced_panel_is_anomaly_not_fabrication():
    # w = 150 kN/m² on a 150 mm slab: the governing moment is 120 kN·m/m,
    # K = 0.1778 > K′ = 0.1558, so no steel area is fabricated.
    out = _result({"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
                   "w_Ed": 150.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("exceeds the balanced limit" in lim for lim in out["limitations"])
    assert any(c["name"] == "section_adequate" and not c["passed"] for c in out["checks"])


def test_dy_defaults_to_d_and_is_not_shown():
    out = _result({"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
                   "w_Ed": 20.0, "d": 150.0, "h": 175.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    assert not any(p["symbol"] == "d_y" for p in out["parameters"])
    assert any("same effective depth d as the short-span steel" in a for a in out["assumptions"])


def test_minimum_not_evaluated_without_h():
    out = _result({"edge_condition": "interior", "lx": 5000.0, "ly": 5000.0,
                   "w_Ed": 20.0, "d": 150.0, "fcu": 30.0, "fy": 460.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    # Without h there is no minimum to meet: the governing steel is the
    # flexure steel, not max(flexure, minimum).
    assert math.isclose(vals["A_sx_req"], 271.9, abs_tol=0.5)
    assert any("overall depth h was not supplied" in lim for lim in out["limitations"])
