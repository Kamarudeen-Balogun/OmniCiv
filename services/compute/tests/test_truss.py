"""Golden test for ``struct.truss`` (planar pin-jointed truss, method of joints).

A determinate Pratt-style truss, hand-reduced below. Pin at A, vertical roller at
C, a single 9 kN downward load at the top-right joint E.

    joints            members                 load
    A(0,0) pin        AB, BC   (bottom chord)  E: (0, −9) kN
    B(4,0)            DE       (top chord)
    C(8,0) roller↑    AD, BE   (verticals)
    D(0,3)            DB, EC   (diagonals, 3-4-5)
    E(4,3)

    j = 5, m = 7, r = 3  →  m + r = 10 = 2j  (statically determinate)

Reactions (ΣM_A: 8·R_Cy = 9·4 → R_Cy = 4.5; ΣF_y → R_Ay = 4.5; ΣF_x → R_Ax = 0):
    R_Ax = 0,  R_Ay = 4.5 kN,  R_C = 4.5 kN.

Member forces (tension +ve), joint by joint:
    Joint C:  F_CE = −4.5/0.6 = −7.5 (C),  F_BC = +6.0 (T)
    Joint E:  F_DE = −6.0 (C),  F_BE = −4.5 (C)
    Joint B:  F_DB = +7.5 (T),  F_AB = 0        ← zero-force member
    Joint A:  F_AD = −4.5 (C)
      →  AB = 0,  BC = +6,  AD = −4.5,  DE = −6,  BE = −4.5,  DB = +7.5,  EC = −7.5

Method of sections, member DE — cut {AB, DE, DB} (side {A, D}); AB and DB meet at
B(4,0); ΣM_B on the free body = R_Ay·(0−4) = −18; F_DE·(coeff −3) = −18 → F_DE = −6,
agreeing with the method of joints.
"""
from __future__ import annotations

import math
from copy import deepcopy

import pytest

from omniciv_compute.core import registry

INPUTS = {
    "method": "both",
    "section_member": ["D", "E"],
    "joints": [
        {"name": "A", "x": 0.0, "y": 0.0, "support": "pin"},
        {"name": "B", "x": 4.0, "y": 0.0},
        {"name": "C", "x": 8.0, "y": 0.0, "support": "roller"},
        {"name": "D", "x": 0.0, "y": 3.0},
        {"name": "E", "x": 4.0, "y": 3.0},
    ],
    "members": [
        {"start": "A", "end": "B"},
        {"start": "B", "end": "C"},
        {"start": "A", "end": "D"},
        {"start": "D", "end": "E"},
        {"start": "B", "end": "E"},
        {"start": "D", "end": "B"},
        {"start": "E", "end": "C"},
    ],
    "loads": [{"joint": "E", "fx": 0.0, "fy": -9.0}],
    "length_unit": "m",
    "force_unit": "kN",
}

_EXPECTED = {
    "F_AB": 0.0,
    "F_BC": 6.0,
    "F_AD": -4.5,
    "F_DE": -6.0,
    "F_BE": -4.5,
    "F_DB": 7.5,
    "F_EC": -7.5,
}


def _result(inputs=None):
    module = registry.get("struct.truss")
    assert module is not None, "struct.truss should be registered"
    return module.run(inputs or INPUTS, standard_citation="Hibbeler — Structural Analysis")


def test_reactions_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["R_Ax"], 0.0, abs_tol=1e-3)
    assert math.isclose(vals["R_Ay"], 4.5, abs_tol=1e-3)
    assert math.isclose(vals["R_C"], 4.5, abs_tol=1e-3)


def test_member_forces_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    for key, expected in _EXPECTED.items():
        assert math.isclose(vals[key], expected, abs_tol=1e-3), f"{key}: {vals[key]} != {expected}"
    assert out["status"] == "ok"


def test_max_tension_and_compression():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["F_max_tension"], 7.5, abs_tol=1e-3)      # DB
    assert math.isclose(vals["F_max_compression"], -7.5, abs_tol=1e-3)  # EC


def test_all_checks_pass():
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["joints_match_matrix"] is True
    assert checks["all_joints_balanced"] is True
    assert checks["global_Fx"] is True
    assert checks["global_Fy"] is True
    assert checks["sections_match_joints"] is True


def test_zero_force_member_flagged():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["F_AB"], 0.0, abs_tol=1e-6)
    zf_steps = [s for s in out["steps"] if s.get("formula_id") == "truss_zero_force"]
    assert zf_steps, "a zero-force-member step should be produced"
    assert "AB" in zf_steps[0]["substituted"]


def test_method_of_sections_step():
    out = _result()
    sec = [s for s in out["steps"] if s.get("formula_id") == "truss_method_sections"]
    assert sec, "a method-of-sections step should be produced when method='both'"
    assert math.isclose(sec[0]["value"], -6.0, abs_tol=1e-3)  # F_DE


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 8
    for s in out["steps"]:
        assert "expression" in s and s["expression"]
    ids = {s.get("formula_id") for s in out["steps"]}
    assert {
        "truss_determinacy",
        "truss_member_length",
        "truss_reactions",
        "truss_joint_equilibrium",
        "truss_method_sections",
        "truss_zero_force",
    } <= ids
    assert out["provenance"]["input_hash"].startswith("sha256:")


def test_truss_diagram_plot():
    out = _result()
    plot = out["plots"][0]
    assert plot["kind"] == "truss_diagram"
    assert len(plot["members"]) == 7
    assert len(plot["joints"]) == 5
    states = {f"{mm['start']}{mm['end']}": mm["state"] for mm in plot["members"]}
    assert states["DB"] == "tension"
    assert states["EC"] == "compression"
    assert states["AB"] == "zero"
    assert math.isclose(plot["max_force"], 7.5, abs_tol=1e-3)
    assert plot["section"] is not None


def test_joints_only_omits_section_step():
    inp = {**INPUTS, "method": "joints", "section_member": None}
    out = _result(inp)
    ids = {s.get("formula_id") for s in out["steps"]}
    assert "truss_method_sections" not in ids
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["F_DB"], 7.5, abs_tol=1e-3)  # forces unchanged


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_mechanism():
    """m + r < 2j — too few members to be stable."""
    module = registry.get("struct.truss")
    inp = {**INPUTS, "members": INPUTS["members"][:-1]}  # drop EC → m = 6
    bad = module.run(inp)
    assert bad["status"] == "validation_error"


def test_rejects_indeterminate():
    """m + r > 2j — an extra diagonal makes it statically indeterminate."""
    module = registry.get("struct.truss")
    inp = {**INPUTS, "members": INPUTS["members"] + [{"start": "A", "end": "E"}]}  # m = 8
    bad = module.run(inp)
    assert bad["status"] == "validation_error"


def test_rejects_too_few_reactions():
    """Only a pin (r = 2 < 3) — externally a mechanism."""
    module = registry.get("struct.truss")
    joints = [{**j} for j in INPUTS["joints"]]
    for j in joints:
        if j["name"] == "C":
            j["support"] = "free"  # leaves only the pin at A → r = 2
    inp = {**INPUTS, "joints": joints}
    bad = module.run(inp)
    assert bad["status"] == "validation_error"


def test_geometric_mechanism_returns_validation_error():
    inp = {
        "joints": [{"name": "A", "x": 0, "y": 0, "support": "pin"},
                   {"name": "B", "x": 2, "y": 0},
                   {"name": "C", "x": 4, "y": 0, "support": "roller"}],
        "members": [{"start": "A", "end": "B"}, {"start": "B", "end": "C"},
                    {"start": "A", "end": "C"}],
        "loads": [{"joint": "B", "fy": -1}],
    }
    out = _result(inp)
    assert out["status"] == "validation_error"
    assert "geometrically unstable" in out["errors"][0]["msg"]


def test_unavailable_requested_section_does_not_switch_member():
    out = _result({**INPUTS, "section_member": ["A", "D"]})
    assert out["status"] == "anomaly"
    assert out["plots"][0]["section"] is None
    assert not any(s.get("formula_id") == "truss_method_sections" for s in out["steps"])
    check = next(c for c in out["checks"] if c["name"] == "section_available")
    assert check["passed"] is False and "A–D" in check["detail"]
    assert {r["key"]: r["value"] for r in out["results"]}["F_AD"] == -4.5


def test_automatic_section_selects_available_member():
    out = _result({**INPUTS, "section_member": None})
    assert out["status"] == "ok"
    assert out["plots"][0]["section"] is not None


def test_cut_line_separates_the_reported_free_body():
    plot = _result()["plots"][0]
    section = plot["section"]
    a, b = section["line"]
    assert a["x"] == b["x"]
    assert {j["name"] for j in plot["joints"] if j["x"] < a["x"]} == set(section["side"])


def test_load_superposition_and_reversal():
    split = _result({**INPUTS, "loads": [{"joint": "E", "fy": -4}, {"joint": "E", "fy": -5}]})
    assert split["results"] == _result()["results"]
    reversed_load = _result({**INPUTS, "loads": [{"joint": "E", "fy": 18}]})
    before = {r["key"]: r["value"] for r in _result()["results"]}
    for row in reversed_load["results"]:
        if "max" not in row["key"]:
            assert row["value"] == pytest.approx(-2 * before[row["key"]])
    assert reversed_load["status"] == "ok"


def test_joint_order_and_member_orientation_do_not_change_forces():
    inp = deepcopy(INPUTS)
    inp["joints"].reverse()
    inp["members"] = [{"start": m["end"], "end": m["start"]} for m in reversed(inp["members"])]
    out = _result(inp)
    expected = {frozenset((m["start"], m["end"])): m["force"] for m in _result()["plots"][0]["members"]}
    for m in out["plots"][0]["members"]:
        assert m["force"] == pytest.approx(expected[frozenset((m["start"], m["end"]))])
    assert out["status"] == "ok"


def test_rotation_with_inclined_roller_preserves_axial_forces():
    inp = deepcopy(INPUTS)
    inp["method"] = "joints"
    angle = math.radians(30)
    c, s = math.cos(angle), math.sin(angle)
    for j in inp["joints"]:
        j["x"], j["y"] = c * j["x"] - s * j["y"], s * j["x"] + c * j["y"]
        if j.get("support") == "roller":
            j["roller_normal_deg"] = 120
    inp["loads"] = [{"joint": "E", "fx": 9 * s, "fy": -9 * c}]
    out = _result(inp)
    vals = {r["key"]: r["value"] for r in out["results"]}
    for key, expected in _EXPECTED.items():
        assert vals[key] == pytest.approx(expected, abs=1e-3)
    assert out["status"] == "ok"


def test_no_loads_produces_zero_forces():
    out = _result({**INPUTS, "loads": []})
    assert out["status"] == "ok"
    assert all(r["value"] == 0 for r in out["results"])


@pytest.mark.parametrize("field,unit", [("length_unit", "kg"), ("force_unit", "m"), ("force_unit", "banana")])
def test_rejects_dimensionally_invalid_units(field, unit):
    assert _result({**INPUTS, field: unit})["status"] == "validation_error"


def test_valid_consistent_units_preserve_member_forces():
    inp = deepcopy(INPUTS)
    for j in inp["joints"]:
        j["x"] *= 1000
        j["y"] *= 1000
    inp["length_unit"] = "mm"
    assert _result(inp)["results"] == _result()["results"]


@pytest.mark.parametrize("bad", [float("nan"), float("inf"), -float("inf")])
def test_rejects_nonfinite_loads(bad):
    assert _result({**INPUTS, "loads": [{"joint": "E", "fy": bad}]})["status"] == "validation_error"


def test_rejects_duplicate_member_and_unknown_joint():
    for member in [{"start": "B", "end": "A"}, {"start": "X", "end": "Y"}]:
        inp = deepcopy(INPUTS)
        inp["members"][-1] = member
        assert _result(inp)["status"] == "validation_error"


def test_default_citation_and_global_moment_check():
    out = registry.get("struct.truss").run(INPUTS)
    assert out["provenance"]["standard_citation"] == "Hibbeler — Structural Analysis"
    assert all(s.get("citation") for s in out["steps"])
    assert next(c for c in out["checks"] if c["name"] == "global_M")["passed"]


def test_simultaneous_solution_has_an_honest_trace():
    names = list("ABCDEF")
    coords = [(0, 0), (2, 3), (5, 1), (1, 4), (6, 5), (8, 0)]
    inp = {
        "joints": [{"name": n, "x": x, "y": y, "support": "pin" if n == "A" else "roller" if n == "F" else "free"}
                   for n, (x, y) in zip(names, coords)],
        "members": [{"start": a, "end": b} for a in names[:3] for b in names[3:]],
        "loads": [{"joint": "D", "fy": -4}],
    }
    out = _result(inp)
    assert out["status"] == "ok"
    step = next(s for s in out["steps"] if s.get("formula_id") == "truss_method_joints")
    assert "A x:" in step["substituted"] and "F_CF =" in step["substituted"]
    assert not any(c["name"] == "joints_match_matrix" for c in out["checks"])


def test_ambiguous_multicharacter_labels_are_rejected():
    inp = deepcopy(INPUTS)
    labels = {"A": "A", "B": "BC", "C": "Z", "D": "AB", "E": "C"}
    for j in inp["joints"]:
        j["name"] = labels[j["name"]]
    for m in inp["members"]:
        m["start"], m["end"] = labels[m["start"]], labels[m["end"]]
    for l in inp["loads"]:
        l["joint"] = labels[l["joint"]]
    inp["section_member"] = None
    out = _result(inp)
    assert out["status"] == "validation_error"
    assert "ambiguous" in out["errors"][0]["msg"]
