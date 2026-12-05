"""Golden tests for struct.steel_bolted_connection (EC3 §3.6 / BS 5950-1
§6.3 / AISC 360 Ch. J).

The worked joint — the steel-design course's connection lesson — all
by hand: four M20 grade 8.8 bolts (f_ub = 800 MPa, A_s = 245 mm²) in
single shear with the threads in the shear plane, on the 200 × 12 mm
S275 bar (f_u = 430 MPa) with end distance 70 mm, edge distance 40 mm
and pitch 90 mm; the member resists 579.6 kN (struct.steel_tension,
EC3, for the same bar).

EC3 (γ_M2 = 1.25; gauge p2 = 200 − 2 × 40 = 120 mm):
    k1  = min(2.8·40/22 − 1.7, 1.4·120/22 − 1.7, 2.5) = 2.5
    α_b = min(70/66, 90/66 − 1/4, 800/430, 1.0) = 1.0
    F_v,Rd = 0.6 × 800 × 245 / 1.25 = 94,080 N = 94.1 kN
    F_b,Rd = 2.5 × 1.0 × 430 × 20 × 12 / 1.25 = 206,400 N = 206.4 kN
    F_Rd   = 4 × min(94.08, 206.4) = 376.32 kN = 376.3 kN
    376.3 < 579.6 — the connection governs the joint

BS 5950-1 (same joint, p_s = 375 N/mm² Table 30, p_bs = 460 N/mm²
Table 32 for S275):
    P_s  = 375 × 245 / 10³ = 91.875 kN = 91.9 kN
    P_bs = min(20 × 12 × 460, 0.5 × 70 × 12 × 460) / 10³
         = min(110.4, 193.2) = 110.4 kN
    F_Rd = 4 × 91.875 = 367.5 kN; 367.5 < 617.8 (BS 5950 member) —
    the connection governs

AISC 360 (same joint, A325 bolts, threads in the plane, F_nv = 372 MPa
Table J3.2, LRFD):
    A_b = π·20²/4 = 314.16 mm²
    φR_n,v = 0.75 × 372 × 314.16 / 10³ = 87.65 kN = 87.7 kN
    L_c = min(70 − 11, 90 − 22) = 59 mm
    R_n = min(1.2 × 59 × 12 × 430, 2.4 × 20 × 12 × 430) / 10³
        = min(365.33, 247.68) = 247.68 kN → φR_n = 185.76 kN = 185.8 kN
    F_Rd = 4 × 87.65 = 350.60 kN = 350.6 kN; 350.6 < 594.0 (AISC
    member) — the connection governs

Against the hand example: the EC3 numbers are identical — the engine
reproduces the hand-verified calculation exactly.
"""
from __future__ import annotations

import pytest
from pydantic import ValidationError

from omniciv_compute.core import registry

BASE = {
    "n_bolts": 4,
    "n_shear_planes": 1,
    "d": 20.0,
    "d0": 22.0,
    "A_s": 245.0,
    "bolt_grade": "8.8",
    "f_ub": 800.0,
    "threads_in_plane": True,
    "fu": 430.0,
    "plate_fy": 275.0,
    "t": 12.0,
    "b": 200.0,
    "e1": 70.0,
    "e2": 40.0,
    "p1": 90.0,
    "member_resistance_kn": 579.6,
}

CITATIONS = {
    "EC3": "BS EN 1993-1-8:2005, §3.6",
    "BS5950": "BS 5950-1:2000, §6.3",
    "AISC": "AISC 360, Ch. J",
}


def _result(inputs, code="EC3"):
    module = registry.get("struct.steel_bolted_connection")
    assert module is not None, "struct.steel_bolted_connection should be registered"
    return module.run({**inputs, "code": code}, standard_citation=CITATIONS[code])


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_worked_joint_matches_hand_calc_ec3():
    out = _result(BASE)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 94.1
    assert vals["F_b_Rd"] == 206.4
    assert vals["F_Rd"] == 376.3
    # Results come back in output_keys order.
    assert [r["key"] for r in out["results"]] == registry.get("struct.steel_bolted_connection").output_keys
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bolt_geometry_minima"] is True
    assert checks["shear_governs_bolt"] is True
    assert checks["connection_governs_joint"] is True
    assert out["status"] == "ok"


def test_worked_calculation_present_ec3():
    out = _result(BASE)
    assert len(out["steps"]) == 5, "geometry, shear, bearing, group, member check"
    assert [s["formula_id"] for s in out["steps"]] == [
        "bolt-geometry",
        "bolt-shear",
        "bolt-bearing",
        "bolt-group",
        "connection-governs",
    ]
    assert all("BS EN 1993-1-8:2005, §3.6" in s["citation"] for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.steel_bolted_connection"
    assert out["provenance"]["module_version"] == "0.1.0"
    # The geometry step states all four Table 3.3 minima; k1 / α_b are
    # derived from the distances inside the bearing step.
    assert "26.4" in out["steps"][0]["substituted"]
    assert "52.8" in out["steps"][0]["substituted"]
    assert "2.5" in out["steps"][2]["substituted"]
    assert "206.4" in out["steps"][2]["substituted"]
    assert "376.3" in out["steps"][3]["substituted"]
    assert "579.6" in out["steps"][4]["substituted"]


def test_reproducible():
    assert _result(BASE)["results"] == _result(BASE)["results"]


def test_bs5950_same_joint():
    """BS 5950-1: shear 91.9 kN (Table 30 p_s = 375), bearing 110.4 kN
    (Table 32 p_bs = 460, end-distance term 193.2 does not bind), group
    367.5 kN — the connection governs against the BS 5950 member
    resistance of 617.8 kN."""
    out = _result({**BASE, "member_resistance_kn": 617.8}, code="BS5950")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 91.9
    assert vals["F_b_Rd"] == 110.4
    assert vals["F_Rd"] == 367.5
    assert len(out["steps"]) == 4
    assert out["steps"][0]["formula_id"] == "bolt-shear-bs5950"
    assert out["steps"][1]["formula_id"] == "bolt-bearing-bs5950"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["shear_governs_bolt"] is True
    assert checks["connection_governs_joint"] is True


def test_aisc_same_joint():
    """AISC 360: shear 87.7 kN (A325-N, F_nv = 372 MPa, A_b = 314.16
    mm²), bearing/tearout 185.8 kN (L_c = 59 mm governs the tearout
    term at 365.33 kN, the 2.4·d·t·F_u cap at 247.68 kN binds), group
    350.6 kN — the connection governs against the AISC member
    resistance of 594.0 kN."""
    out = _result({**BASE, "member_resistance_kn": 594.0}, code="AISC")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 87.7
    assert vals["F_b_Rd"] == 185.8
    assert vals["F_Rd"] == 350.6
    assert len(out["steps"]) == 4
    assert out["steps"][0]["formula_id"] == "bolt-shear-aisc"
    assert out["steps"][1]["formula_id"] == "bolt-bearing-aisc"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["shear_governs_bolt"] is True
    assert checks["connection_governs_joint"] is True


def test_double_shear_member_governs():
    """Double shear doubles the shear resistance to 188.2 kN per bolt —
    still below the 206.4 kN bearing, so shear still governs the bolt —
    but the group reaches 752.6 kN, past the member's 579.6 kN, so the
    MEMBER governs the joint. The flip is an honest outcome, not an
    anomaly."""
    out = _result({**BASE, "n_shear_planes": 2})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 188.2
    assert vals["F_b_Rd"] == 206.4
    assert vals["F_Rd"] == 752.6
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["shear_governs_bolt"] is True
    assert checks["member_governs_joint"] is True


def test_short_end_distance_bearing_governs():
    """End distance 30 mm: α_b falls to min(30/66, …) = 0.4545, bearing
    drops to 93.8 kN per bolt — below the 94.1 kN shear, so bearing
    governs the bolt and the group is 375.3 kN."""
    out = _result({**BASE, "e1": 30.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 94.1
    assert vals["F_b_Rd"] == 93.8
    assert vals["F_Rd"] == 375.3
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["bearing_governs_bolt"] is True


def test_aisc_threads_excluded():
    """A325 with the threads excluded (X): F_nv rises to 469 MPa, shear
    per bolt to 110.5 kN, group to 442.0 kN — still below the 594.0 kN
    member, so the connection still governs."""
    out = _result({**BASE, "threads_in_plane": False, "member_resistance_kn": 594.0}, code="AISC")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 110.5
    assert vals["F_b_Rd"] == 185.8
    assert vals["F_Rd"] == 442.0


def test_no_member_check_without_member_resistance():
    """Without a member resistance there is no member step and no member
    check — the joint alone is checked (4 steps, 2 checks: geometry +
    shear-governs)."""
    out = _result({k: v for k, v in BASE.items() if k != "member_resistance_kn"})
    assert out["status"] == "ok"
    assert len(out["steps"]) == 4
    assert [s["formula_id"] for s in out["steps"]] == ["bolt-geometry", "bolt-shear", "bolt-bearing", "bolt-group"]
    assert len(out["checks"]) == 2
    assert out["checks"][0]["name"] == "bolt_geometry_minima"
    assert out["checks"][1]["name"] == "shear_governs_bolt"


def test_ec3_geometry_minima_refuse_below_table_3_3():
    """S17 (audit): EN 1993-1-8 Table 3.3 minima (d0 = 22 mm): e1, e2 ≥
    26.4 mm, p1 ≥ 48.4 mm, p2 = b − 2·e2 ≥ 52.8 mm. Each broken minimum
    refuses the joint honestly — status anomaly, no results, one geometry
    step, and the limitation names the broken minimum, the supplied value
    and the clause. (The short-end-distance case e1 = 30 mm still passes:
    30 ≥ 26.4 — see test_short_end_distance_bearing_governs.)"""
    for label, over in [
        ("e1", {"e1": 20.0}),
        ("e2", {"e2": 20.0}),
        ("p1", {"p1": 40.0}),
        ("p2", {"e2": 80.0}),
    ]:
        out = _result({**BASE, **over})
        assert out["status"] == "anomaly", label
        assert out["results"] == []
        assert len(out["steps"]) == 1
        assert out["steps"][0]["formula_id"] == "bolt-geometry"
        checks = {c["name"]: c["passed"] for c in out["checks"]}
        assert checks["bolt_geometry_minima"] is False
        assert "Table 3.3" in out["limitations"][0]
        assert label in out["limitations"][0]


def test_bs5950_s460_plate_bearing_670():
    """BS 5950-1 Table 32: an S460 plate takes p_bs = 670 N/mm², not the
    old 550 catch-all for every grade above S275. P_bs =
    min(20 × 12 × 670, 0.5 × 70 × 12 × 670)/10³ = min(160.8, 281.4) =
    160.8 kN (was 132.0 at 550). Shear still governs the group at
    367.5 kN, so no status flips."""
    out = _result({**BASE, "plate_fy": 460.0, "member_resistance_kn": 617.8}, code="BS5950")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert vals["F_v_Rd"] == 91.9
    assert vals["F_b_Rd"] == 160.8
    assert vals["F_Rd"] == 367.5
    assert "670" in out["steps"][1]["substituted"] and "S460" in out["steps"][1]["substituted"]


def test_rejects_invalid_inputs():
    module = registry.get("struct.steel_bolted_connection")
    assert module is not None
    # Hole must exceed the bolt.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "d0": 20.0})
    # End distance must clear half the hole.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "e1": 10.0})
    # Edge distances must leave a gauge.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "e2": 100.0})
    # Pitch must exceed the hole diameter.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "p1": 22.0})
    # EC3 shear needs f_ub.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "f_ub": None})
    # EC3 shear with threads in the plane needs A_s.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "A_s": None})
    # EC3 α_v is tabulated for seven grades only.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "bolt_grade": "12.9"})
    # BS 5950 bearing needs the plate grade.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "code": "BS5950", "plate_fy": None})
    # BS 5950 Table 32 covers S275, S355 and S460 (670 N/mm²).
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "code": "BS5950", "plate_fy": 500.0})
    assert module.schema.model_validate({**BASE, "code": "BS5950", "plate_fy": 460.0}).plate_fy == 460.0
    # BS 5950 p_s is verified only for grade 8.8 threads-in-plane.
    with pytest.raises(ValidationError):
        module.schema.model_validate({**BASE, "code": "BS5950", "bolt_grade": "4.6"})


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_plate_plan():
    out = _result(BASE)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "bolted_connection"
    assert plot["n_bolts"] == 4 and plot["rows"] == 2 and plot["cols"] == 2
    assert plot["d"] == 20.0 and plot["d0"] == 22.0 and plot["t"] == 12.0
    assert plot["b"] == 200.0 and plot["e1"] == 70.0 and plot["e2"] == 40.0
    assert plot["p1"] == 90.0
    # Gauge p2 = b - 2*e2; plate length = e1 + (rows-1)*p1 + e1.
    assert plot["p2"] == 120.0 and plot["length_mm"] == 230.0
    assert plot["F_v_Rd"] == 94.1 and plot["F_b_Rd"] == 206.4
    assert plot["F_Rd"] == 376.3 and plot["governing"] == "shear"
    assert plot["member_resistance"] == 579.6


def test_plot_odd_bolt_count_has_no_plan():
    # An odd count cannot be laid out as two lines of two — no plot
    # rather than a made-up layout.
    out = _result({**BASE, "n_bolts": 3})
    assert out["plots"] == []
    assert any("odd bolt count" in lim for lim in out["limitations"])
