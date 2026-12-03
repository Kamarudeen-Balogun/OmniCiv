"""Golden tests for struct.rc_section (one RC section: flexure + shear +
axial-moment composed, with a combined utilisation verdict).

Verifies the module: (a) is registered at version 0.1.0, (b) its three
capacities EQUAL the three sub-modules' values for the same inputs (composition
consistency — pinned against the flagship goldens of test_rc_beam_flexure.py,
test_rc_beam_shear.py and test_rc_column.py, adapting only what each schema
demands), (c) utilisations / governing utilisation / verdict behave as
specified, (d) no-demand runs report capacities only, (e) validation rejects
bad geometry and a missing link set, (f) a sub-module anomaly propagates,
(g) runs are reproducible and every step is labelled by part with a citation.

Flagship goldens pinned here
-----------------------------
* Flexure (test_rc_beam_flexure.py): b=300, d=450, As=1470, fck=30, fyk=500
  → M_Rd = 247.561 kN·m, x = 156.65 mm, x/d = 0.3481.
* Shear (test_rc_beam_shear.py): capacity round-trip, Asw/s = 0.8178 mm²/mm
  (Asw = 163.56, s = 200), b=300, d=500 → V_Rd ≈ 400 kN, θ = 21.8°.
* Column (test_rc_column.py): b=300, h=500, cover=50, As1=As2=1470,
  N_Ed = 1107.57 → M_bal = 408.04 kN·m. NOTE: that symmetric section cannot be
  composed as-is — the flexure part requires As > As2 for a doubly-reinforced
  section, so the column golden is pinned on the adapted section below
  (As2 = 1000, N_Ed = 500 → M_Rd = 340.71, N_bal = 911.2, M_bal = 368.8,
  values read off the column module itself) and the symmetric case is tested
  separately as anomaly propagation (test_symmetric_steel_propagates_anomaly).
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

CITE = "BS EN 1992-1-1:2004, §6.1"

# Shared section geometry/materials (EC2 defaults α_cc=0.85, γ_c=1.5, γ_s=1.15):
#   b = 300, h = 500, d = 450, cover = 50, As = 1470, fck = 30, fyk = 500,
#   links Asw = 163.56 mm² @ s = 200 mm (Asw/s = 0.8178, the shear golden).
BASE = {
    "b": 300.0, "h": 500.0, "d": 450.0, "cover": 50.0,
    "As": 1470.0, "As2": 0.0,
    "Asw": 163.56, "s": 200.0,
    "fck": 30.0, "fyk": 500.0,
    "N_Ed": 0.0, "M_Ed": 0.0, "V_Ed": 0.0,
}

EXPECTED_FLEX_M_RD = 247.561   # kN·m — flexure flagship golden
EXPECTED_FLEX_X = 156.65       # mm
EXPECTED_FLEX_XD = 0.348       # x/d, rounded to 3 decimals by this module
EXPECTED_SHEAR_V_RD = 400.04   # kN — shear capacity round-trip at d = 500
EXPECTED_COL_M_RD = 340.71     # kN·m — column module, adapted section, N_Ed = 500
EXPECTED_COL_N_BAL = 911.2     # kN
EXPECTED_COL_M_BAL = 368.8     # kN·m


def _module():
    module = registry.get("struct.rc_section")
    assert module is not None, "struct.rc_section should be registered"
    return module


def _result(inputs=None, cite=CITE):
    return _module().run(inputs or BASE, standard_citation=cite)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def _sub_run(key, inputs, cite=CITE):
    module = registry.get(key)
    assert module is not None, f"{key} should be registered"
    return module.run(inputs, standard_citation=cite)


# ── Registration ──────────────────────────────────────────────────────────────

def test_registered_version_0_2_0():
    module = registry.get("struct.rc_section")
    assert module is not None
    assert module.version == "0.2.0"


# ── Composition consistency — flexure flagship golden ─────────────────────────

def test_flexure_golden_matches_submodule():
    """Singly-reinforced BASE section: flex_M_Rd must equal the flexure
    flagship golden (247.561 kN·m) and the direct flexure run."""
    out = _result()
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["flex_M_Rd"] == EXPECTED_FLEX_M_RD
    assert math.isclose(v["flex_x"], EXPECTED_FLEX_X, abs_tol=0.05)
    assert math.isclose(v["flex_x_d"], EXPECTED_FLEX_XD, abs_tol=0.001)
    assert math.isclose(v["flex_rho"], 1470.0 / (300.0 * 450.0), abs_tol=0.001)

    direct = _sub_run("struct.rc_beam_flexure", {
        "b": 300.0, "d": 450.0, "As": 1470.0, "As_prime": 0.0, "d_prime": 50.0,
        "fck": 30.0, "fyk": 500.0,
    })
    dv = {r["key"]: r["value"] for r in direct["results"]}
    assert v["flex_M_Rd"] == dv["M_Rd"]
    assert v["flex_x"] == dv["x"]


# ── Composition consistency — shear flagship golden ───────────────────────────

def test_shear_golden_matches_submodule():
    """Same links at d = 500 (h = 550 so d < h): shear_V_Rd must equal the
    shear capacity round-trip golden (≈ 400 kN) and the direct shear run."""
    inputs = {**BASE, "h": 550.0, "d": 500.0}
    out = _result(inputs)
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["shear_V_Rd"], EXPECTED_SHEAR_V_RD, abs_tol=0.5)
    assert math.isclose(v["shear_theta"], 21.8, abs_tol=0.05)
    assert v["shear_V_Rd_c"] > 0.0  # concrete-alone term reported (Asl = As)

    direct = _sub_run("struct.rc_beam_shear", {
        "solve_for": "capacity", "b": 300.0, "d": 500.0,
        "Asw": 163.56, "s": 200.0, "Asl": 1470.0, "N_Ed": 0.0,
        "fck": 30.0, "fyk": 500.0, "alpha_cc": 0.85,
    })
    dv = {r["key"]: r["value"] for r in direct["results"]}
    assert v["shear_V_Rd"] == dv["V_Rd"]
    assert v["shear_theta"] == dv["theta"]
    assert v["shear_V_Rd_c"] == dv["V_Rd_c"]


# ── Composition consistency — column golden (adapted section) ─────────────────

def test_column_golden_matches_submodule():
    """Adapted column section (As2 = 1000 < As, N_Ed = 500): col_M_Rd and the
    balanced-point anchors must equal the direct column run."""
    inputs = {**BASE, "As2": 1000.0, "N_Ed": 500.0}
    out = _result(inputs)
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["col_M_Rd"], EXPECTED_COL_M_RD, abs_tol=0.5)
    assert math.isclose(v["col_N_bal"], EXPECTED_COL_N_BAL, abs_tol=0.5)
    assert math.isclose(v["col_M_bal"], EXPECTED_COL_M_BAL, abs_tol=0.5)

    direct = _sub_run("struct.rc_column", {
        "solve_for": "moment", "b": 300.0, "h": 500.0, "cover": 50.0,
        "As1": 1470.0, "As2": 1000.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 500.0,
    })
    dv = {r["key"]: r["value"] for r in direct["results"]}
    assert v["col_M_Rd"] == dv["M_Rd"]
    assert v["col_N_bal"] == dv["N_bal"]
    assert v["col_M_bal"] == dv["M_bal"]


# ── Utilisations, governing utilisation, verdict ──────────────────────────────

def test_hand_checked_utilisation():
    """Demands at 0.5 × flex_M_Rd and 0.25 × shear_V_Rd (taken from the run's
    own outputs) → util_M ≈ 0.5, util_V ≈ 0.25, governing ≈ 0.5, verdict 1."""
    caps = _vals(_result())
    out = _result({**BASE,
                   "M_Ed": 0.5 * caps["flex_M_Rd"],
                   "V_Ed": 0.25 * caps["shear_V_Rd"]})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["util_M"], 0.5, abs_tol=0.001)
    assert math.isclose(v["util_V"], 0.25, abs_tol=0.001)
    assert math.isclose(v["governing_utilisation"], 0.5, abs_tol=0.001)
    assert v["verdict"] == 1
    # headline results sort first: verdict, governing, flex, shear, column
    keys = [r["key"] for r in out["results"]]
    assert keys[:5] == ["verdict", "governing_utilisation", "flex_M_Rd", "shear_V_Rd", "col_M_Rd"]
    checks = {c["name"]: c for c in out["checks"]}
    assert checks["demands_within_capacity"]["passed"] is True
    assert "0.500 (moment)" in checks["demands_within_capacity"]["detail"]


def test_verdict_failure():
    """M_Ed = 1.2 × flex_M_Rd → verdict 0, status anomaly, governing ≈ 1.2."""
    caps = _vals(_result())
    out = _result({**BASE, "M_Ed": 1.2 * caps["flex_M_Rd"]})
    assert out["status"] == "anomaly"
    v = _vals(out)
    assert v["verdict"] == 0
    assert math.isclose(v["governing_utilisation"], 1.2, abs_tol=0.001)
    assert math.isclose(v["util_M"], 1.2, abs_tol=0.001)
    checks = {c["name"]: c for c in out["checks"]}
    assert checks["demands_within_capacity"]["passed"] is False
    assert "1.200 (moment)" in checks["demands_within_capacity"]["detail"]


def test_no_demands_reports_capacities_only():
    """M_Ed = V_Ed = 0 (N_Ed = 0) → no util_* results, no governing
    utilisation, verdict 1, status ok."""
    out = _result()
    assert out["status"] == "ok"
    v = _vals(out)
    assert v["verdict"] == 1
    assert not any(k.startswith("util_") for k in v)
    assert "governing_utilisation" not in v
    assert v["flex_M_Rd"] == EXPECTED_FLEX_M_RD
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["demands_within_capacity"] is True


def test_axial_moment_utilisation_uses_column_capacity():
    """With an axial load the same moment is also checked against the column
    envelope (util_NM = M_Ed / col_M_Rd), which may govern over util_M."""
    caps = _vals(_result({**BASE, "As2": 1000.0, "N_Ed": 500.0}))
    m_ed = 0.5 * caps["col_M_Rd"]
    out = _result({**BASE, "As2": 1000.0, "N_Ed": 500.0, "M_Ed": m_ed})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["util_NM"], 0.5, abs_tol=0.001)
    assert math.isclose(v["util_M"], m_ed / caps["flex_M_Rd"], abs_tol=0.001)


# ── Validation ────────────────────────────────────────────────────────────────

def test_rejects_d_not_less_than_h():
    bad = _module().run({**BASE, "d": 500.0})
    assert bad["status"] == "validation_error"


def test_rejects_missing_links():
    inputs = {k: v for k, v in BASE.items() if k != "Asw"}
    bad = _module().run(inputs)
    assert bad["status"] == "validation_error"


def test_singly_reinforced_runs():
    out = _result({**BASE, "As2": 0.0})
    assert out["status"] == "ok"
    assert _vals(out)["flex_M_Rd"] == EXPECTED_FLEX_M_RD


# ── Anomaly propagation ───────────────────────────────────────────────────────

def test_symmetric_steel_propagates_flexure_anomaly():
    """The column flagship's symmetric section (As2 = As) is not a valid
    doubly-reinforced flexure section (the flexure part needs As > As2), so
    the flexure part fails and this module reports an anomaly with the
    failing checks prefixed — never a fabricated capacity."""
    out = _result({**BASE, "As2": 1470.0, "N_Ed": 1107.57})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["flexure:valid_doubly_section"] is False
    assert any(n.startswith("flexure:") for n in checks)
    assert any("compression" in lim.lower() for lim in out.get("limitations", []))


def test_axial_beyond_capacity_propagates_column_anomaly():
    out = _result({**BASE, "N_Ed": 5000.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["column:axial_within_capacity"] is False


# ── Steps, provenance, reproducibility ────────────────────────────────────────

def test_steps_prefixed_and_cited():
    out = _result({**BASE, "M_Ed": 100.0, "V_Ed": 100.0})
    assert len(out["steps"]) >= 10
    prefixes = ("Flexure — ", "Shear — ", "Column — ")
    assert all(s["label"].startswith(prefixes) for s in out["steps"])
    assert all(s.get("citation") for s in out["steps"])
    assert all("expression" in s for s in out["steps"])
    assert {s["label"].split(" — ")[0] for s in out["steps"]} == {"Flexure", "Shear", "Column"}


def test_provenance_citation_per_code():
    ec2 = _module().run(BASE)  # no citation passed
    assert ec2["provenance"]["standard_citation"] == "BS EN 1992-1-1"
    assert ec2["provenance"]["module_key"] == "struct.rc_section"
    assert ec2["provenance"]["module_version"] == "0.2.0"
    assert ec2["provenance"]["formula_id"] == "rc_moment_resistance"
    assert ec2["provenance"]["input_hash"].startswith("sha256:")
    aci = _module().run({**BASE, "code": "ACI"})
    assert aci["status"] == "ok"
    assert aci["provenance"]["standard_citation"] == "ACI 318"
    # ACI has no strut angle: shear_theta is omitted, not zero.
    assert "shear_theta" not in _vals(aci)
    bs8110 = _module().run({**BASE, "code": "BS8110", "fyk": 460.0})
    assert bs8110["status"] == "ok"
    assert bs8110["provenance"]["standard_citation"] == "BS 8110-1"
    assert bs8110["provenance"]["module_version"] == "0.2.0"
    # BS 8110 has no strut angle either, and no V_Rd,c (it reports V_c instead).
    assert "shear_theta" not in _vals(bs8110)
    assert "shear_V_Rd_c" not in _vals(bs8110)


def test_carries_flexure_section_plot():
    out = _result()
    # The section diagram is the flexure part's own rc_section plot, carried
    # through verbatim — the same dict the flexure sub-module returns.
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "rc_section"
    flex = _sub_run("struct.rc_beam_flexure", {
        "b": 300.0, "d": 450.0, "As": 1470.0, "As_prime": 0.0, "d_prime": 50.0,
        "fck": 30.0, "fyk": 500.0,
    })
    assert plot == flex["plots"][0]
    assert out["plot"] is None


def test_reproducible():
    assert _result()["results"] == _result()["results"]
    assert _result() == _result()


# ── BS 8110-1:1997 composition ─────────────────────────────────────────────────

# BS 8110 goldens pinned here (hand calc, f_cu = 30, f_y = 460):
#   flexure (b=300, d=450, h=500, As=1470): M_Rd = 238.216 kN·m
#   shear (Asw = 163.56 @ 200, d=450, Asl=1470):
#     v_c = 0.6909, v_s = 1.1913 → V_Rd = 254.10 kN
#   column (As2 = 1000, N_Ed = 500): M_Rd = 329.21, N_bal = 782.08, M_bal = 339.36
EXPECTED_BS_FLEX_M_RD = 238.216
EXPECTED_BS_SHEAR_V_RD = 254.10
EXPECTED_BS_COL_M_RD = 329.21
EXPECTED_BS_COL_N_BAL = 782.08
EXPECTED_BS_COL_M_BAL = 339.36


def test_bs8110_flexure_and_shear_goldens_match_submodules():
    """BS 8110 BASE section (As2 = 0): flex_M_Rd and shear_V_Rd must equal the
    BS 8110 flagship goldens and the direct sub-module runs."""
    out = _result({**BASE, "code": "BS8110", "fyk": 460.0}, cite="BS 8110-1:1997")
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["flex_M_Rd"], EXPECTED_BS_FLEX_M_RD, abs_tol=0.05)
    assert math.isclose(v["shear_V_Rd"], EXPECTED_BS_SHEAR_V_RD, abs_tol=0.5)
    assert "shear_theta" not in v
    assert "shear_V_Rd_c" not in v

    direct_flex = _sub_run("struct.rc_beam_flexure", {
        "code": "BS8110", "b": 300.0, "d": 450.0, "h": 500.0,
        "As": 1470.0, "As_prime": 0.0, "d_prime": 50.0,
        "fck": 30.0, "fyk": 460.0,
    }, cite="BS 8110-1:1997")
    dv = {r["key"]: r["value"] for r in direct_flex["results"]}
    assert v["flex_M_Rd"] == dv["M_Rd"]

    direct_shear = _sub_run("struct.rc_beam_shear", {
        "code": "BS8110", "solve_for": "capacity", "b": 300.0, "d": 450.0,
        "Asw": 163.56, "s": 200.0, "Asl": 1470.0, "N_Ed": 0.0,
        "fck": 30.0, "fyk": 460.0,
    }, cite="BS 8110-1:1997")
    sv = {r["key"]: r["value"] for r in direct_shear["results"]}
    assert v["shear_V_Rd"] == sv["V_Rd"]


def test_bs8110_column_golden_matches_submodule():
    """Adapted column section (As2 = 1000, N_Ed = 500): col_M_Rd and the
    balanced-point anchors must equal the direct column run."""
    inputs = {**BASE, "code": "BS8110", "fyk": 460.0, "As2": 1000.0, "N_Ed": 500.0}
    out = _result(inputs, cite="BS 8110-1:1997")
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["col_M_Rd"], EXPECTED_BS_COL_M_RD, abs_tol=0.5)
    assert math.isclose(v["col_N_bal"], EXPECTED_BS_COL_N_BAL, abs_tol=0.5)
    assert math.isclose(v["col_M_bal"], EXPECTED_BS_COL_M_BAL, abs_tol=0.5)

    direct = _sub_run("struct.rc_column", {
        "code": "BS8110", "solve_for": "moment", "b": 300.0, "h": 500.0, "cover": 50.0,
        "As1": 1470.0, "As2": 1000.0, "N_Ed": 500.0, "fck": 30.0, "fyk": 460.0,
    }, cite="BS 8110-1:1997")
    dv = {r["key"]: r["value"] for r in direct["results"]}
    assert v["col_M_Rd"] == dv["M_Rd"]
    assert v["col_N_bal"] == dv["N_bal"]
    assert v["col_M_bal"] == dv["M_bal"]


def test_bs8110_utilisation_and_verdict():
    """Demands at 0.5 × flex_M_Rd and 0.25 × shear_V_Rd (BS 8110 caps) →
    util_M ≈ 0.5, util_V ≈ 0.25, governing ≈ 0.5, verdict 1."""
    caps = _vals(_result({**BASE, "code": "BS8110", "fyk": 460.0}))
    out = _result({**BASE, "code": "BS8110", "fyk": 460.0,
                   "M_Ed": 0.5 * caps["flex_M_Rd"],
                   "V_Ed": 0.25 * caps["shear_V_Rd"]})
    assert out["status"] == "ok"
    v = _vals(out)
    assert math.isclose(v["util_M"], 0.5, abs_tol=0.001)
    assert math.isclose(v["util_V"], 0.25, abs_tol=0.001)
    assert math.isclose(v["governing_utilisation"], 0.5, abs_tol=0.001)
    assert v["verdict"] == 1
