"""Excel export (POST /export/xlsx/{module_key}).

The workbook must carry the engine's own numbers — same inputs, same run as
/compute — with the formula beside each worked value, not just pasted values.
"""
from __future__ import annotations

import io

from fastapi.testclient import TestClient
from openpyxl import load_workbook

from omniciv_compute.core import registry
from omniciv_compute.export_xlsx import build_workbook, latex_to_text
from omniciv_compute.main import app

INPUTS = {
    "span": {"value": 8, "unit": "m"},
    "udl": {"value": 10, "unit": "kN/m"},
    "point_loads": [
        {"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 4, "unit": "m"}},
    ],
}


def _run():
    module = registry.get("struct.beam_simply_supported")
    assert module is not None
    return module, module.run(INPUTS, standard_citation="Static equilibrium (ΣFy = 0, ΣM = 0)")


def _sheet_values(wb, name):
    ws = wb[name]
    return [[c.value for c in row] for row in ws.iter_rows()]


def test_workbook_has_all_sheets_and_real_numbers():
    module, out = _run()
    assert out["status"] == "ok"
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, INPUTS, out)))
    assert wb.sheetnames == [
        "Cover", "Inputs", "Results", "Worked calculation", "Live calculation", "Checks", "Assumptions", "Provenance",
    ]
    results = _sheet_values(wb, "Results")
    by_key = {r[1]: r for r in results[1:]}
    assert by_key["R_A"][2] == 60.0
    assert by_key["M_max"][2] == 160.0
    # Headline values stay numbers, so the sheet is computable.
    assert isinstance(by_key["R_A"][2], (int, float))
    # Cover carries the run's provenance.
    cover = _sheet_values(wb, "Cover")
    flat = {r[0]: r[1] for r in cover if r[0]}
    assert flat["Module"] == "struct.beam_simply_supported"
    assert str(flat["Input hash"]).startswith("sha256:")
    assert flat["Engine version"]


def test_worked_calculation_pairs_formula_with_value():
    module, out = _run()
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, INPUTS, out)))
    steps = _sheet_values(wb, "Worked calculation")
    assert steps[0] == ["#", "Step", "Formula", "Substituted", "Result", "Unit", "Citation"]
    body = [r for r in steps[1:] if r[1]]
    assert len(body) >= 4
    # Every step that produced a number shows the formula beside it.
    valued = [r for r in body if isinstance(r[4], (int, float))]
    assert valued, "no valued steps exported"
    assert all(r[2] for r in valued), "a valued step has no formula text"
    assert not any("\\" in str(r[2]) for r in valued), "raw LaTeX leaked into a formula cell"


def test_inputs_sheet_flattens_quantities_and_lists():
    module, out = _run()
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, INPUTS, out)))
    rows = {r[0]: r[1] for r in _sheet_values(wb, "Inputs")[1:] if r[0]}
    assert rows["span"] == "8 m"
    assert rows["udl"] == "10 kN/m"
    assert "magnitude" in str(rows["point_loads"])
    assert "40 kN" in str(rows["point_loads #1"])


def test_latex_to_text():
    assert latex_to_text("\\varphi'") == "φ′"
    assert latex_to_text("\\sigma_3") == "σ₃"
    assert latex_to_text("M_{Rd}") == "MRd"  # no Unicode subscript d exists; web twin keeps it plain too
    assert latex_to_text("\\dfrac{\\pi D_0^2}{4}") == "π D₀²/4"  # space kept, as the web twin renders it
    assert latex_to_text("\\bar{x}") == "x̄"
    assert latex_to_text("s·m^{-1/3}") == "s·m⁻¹/³"
    assert latex_to_text("") == ""
    assert latex_to_text(None) == ""


def test_export_degrades_on_partial_result():
    wb = load_workbook(io.BytesIO(build_workbook("struct.beam_simply_supported", "0.3.0", {}, {})))
    assert wb.sheetnames[0] == "Cover"
    assert _sheet_values(wb, "Results") == [["Symbol", "Quantity", "Value", "Unit", "Type"]]


def test_endpoint_returns_xlsx():
    client = TestClient(app)
    res = client.post("/export/xlsx/struct.beam_simply_supported", json={"inputs": INPUTS})
    assert res.status_code == 200, res.text
    assert res.headers["content-type"].startswith(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    wb = load_workbook(io.BytesIO(res.content))
    assert "Results" in wb.sheetnames
    assert wb["Cover"]["B3"].value == "struct.beam_simply_supported"


def test_endpoint_rejects_unknown_module_and_bad_inputs():
    client = TestClient(app)
    assert client.post("/export/xlsx/nope.module", json={"inputs": {}}).status_code == 404
    bad = client.post("/export/xlsx/struct.beam_simply_supported", json={"inputs": {"span": 1}})
    assert bad.status_code == 422, bad.text


# ── Live calculation sheet ──────────────────────────────────────────────
# The sheet must carry real Excel formulas (not pasted values) for every
# step that can be proven into one, with an honest Live/Partial/Static
# status per row — and the formulas must actually recalculate (see
# test_live_xlsx_recalc.py for the LibreOffice end-to-end).

MANNING_INPUTS = {"b": 6.0, "y": 2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001}

CUSTOM_SAMPLE = {
    "title": "Beam moment — wL²/8",
    "inputs": [
        {"key": "w", "label": "Uniform load", "value": 10, "unit": "kN/m"},
        {"key": "L", "label": "Span", "value": 8, "unit": "m"},
    ],
    "steps": [
        {"key": "M", "label": "Maximum moment", "expression": "w * L ** 2 / 8", "unit": "kN*m"},
        {"key": "V", "label": "Maximum shear", "expression": "w * L / 2", "unit": "kN"},
    ],
    "checks": [
        {"name": "Moment within capacity", "expression": "M <= 100", "message": "M must not exceed 100 kN·m"},
    ],
}


def _live_rows(wb):
    """Live sheet rows grouped by section: {"inputs": [...], "calc": [...],
    "results": [...], "checks": [...]} — each row is the tuple of cell values."""
    ws = wb["Live calculation"]
    sections: dict[str, list[list]] = {"inputs": [], "calc": [], "results": [], "checks": []}
    current = None
    for row in ws.iter_rows():
        values = [c.value for c in row]
        first = values[0]
        if isinstance(first, str) and first.startswith("Inputs —"):
            current = "inputs"
            continue
        if first == "Calculation":
            current = "calc"
            continue
        if first == "Results":
            current = "results"
            continue
        if first == "Checks — live":
            current = "checks"
            continue
        if current is None or all(v is None for v in values):
            continue
        if first in ("Symbol", "#", "Check"):
            continue
        if isinstance(first, str) and first.startswith("Checks on the Checks sheet"):
            continue
        sections[current].append(values)
    return sections


def test_live_sheet_beam_is_all_static_but_values_match():
    # The beam's steps use sums, maxima and multi-equation lines — none
    # translate — so the sheet must say so honestly (0 live) and keep the
    # engine's own values as static numbers.
    module, out = _run()
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, INPUTS, out)))
    assert "Live calculation" in wb.sheetnames
    ws = wb["Live calculation"]
    assert ws["A2"].value.startswith("0 of ")
    rows = _live_rows(wb)
    assert rows["calc"], "beam has worked steps"
    assert all(r[5] == "Static" for r in rows["calc"])
    assert all(isinstance(r[2], (int, float)) for r in rows["calc"])
    by_symbol = {r[1]: r for r in rows["results"]}
    assert by_symbol["M_max"][2] == 160.0
    assert by_symbol["R_A"][2] == 60.0


def test_live_sheet_manning_steps_are_live():
    module = registry.get("hyd.manning")
    assert module is not None
    out = module.run(MANNING_INPUTS)
    assert out["status"] == "ok", out
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, MANNING_INPUTS, out)))
    rows = _live_rows(wb)
    # Only the five given inputs are editable — the derived parameters
    # (A, P, R, V, Q, T, Fr, E) are results, not inputs.
    assert [r[0] for r in rows["inputs"]] == ["b", "z", "y", "n", "S"]
    assert [r[2] for r in rows["inputs"]] == [6.0, 2.0, 2.0, 0.025, 0.001]
    calc = {r[1]: r for r in rows["calc"]}
    for label in ("Flow area", "Wetted perimeter", "Hydraulic radius", "Mean velocity (Manning)", "Discharge (continuity)", "Top (free-surface) width"):
        assert calc[label][5] == "Live", (label, calc[label])
        assert isinstance(calc[label][2], str) and calc[label][2].startswith("="), calc[label]
    # Fr and E reference g, which is not a given input — honestly static.
    assert calc["Froude number and flow regime"][5] == "Static"
    assert calc["Specific energy"][5] == "Static"
    assert wb["Live calculation"]["A2"].value.startswith("6 of 8")
    # Results link to the step that produced them.
    results = {r[0]: r for r in rows["results"]}
    assert isinstance(results["Q"][2], str) and results["Q"][2].startswith("=")
    assert results["Q"][4] == "Live"
    assert results["Fr"][2] == 0.41 and results["Fr"][4] == "Static"


def test_live_sheet_custom_formula_is_fully_live():
    module = registry.get("custom.formula")
    assert module is not None
    out = module.run(CUSTOM_SAMPLE)
    assert out["status"] == "ok", out
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, CUSTOM_SAMPLE, out)))
    rows = _live_rows(wb)
    assert [r[0] for r in rows["inputs"]] == ["w", "L"]
    assert [r[2] for r in rows["inputs"]] == [10.0, 8.0]
    calc = {r[1]: r for r in rows["calc"]}
    assert calc["Maximum moment"][5] == "Live"
    assert calc["Maximum moment"][2].startswith("=")
    assert calc["Maximum shear"][5] == "Live"
    assert wb["Live calculation"]["A2"].value.startswith("2 of 2")
    results = {r[0]: r for r in rows["results"]}
    assert results["M"][2].startswith("=") and results["M"][4] == "Live"
    assert results["V"][2].startswith("=") and results["V"][4] == "Live"
    checks = rows["checks"]
    assert len(checks) == 1
    assert checks[0][1].startswith("=")  # live TRUE/FALSE formula
    assert "<=" in checks[0][1]


def test_live_sheet_buckling_unit_conversion_is_corrected_not_hidden():
    # σ_cr = P_cr/A reads kN/mm² while the engine reports MPa — a bare
    # translation would be 1000× wrong. The builder must emit the formula
    # with the ×1000 factor SHOWN, not ship the wrong one and not silently
    # freeze the value. λ_1 hides √1000 under a square root — not a power
    # of ten — so it stays honestly Static.
    module = registry.get("struct.column_buckling")
    assert module is not None
    inputs = {"E": 200.0, "I": 8_333_333.333, "A": 10_000.0, "L": 3000.0,
              "end_condition": "pinned_pinned", "yield_strength": 275.0}
    out = module.run(inputs)
    assert out["status"] == "ok", out
    wb = load_workbook(io.BytesIO(build_workbook(module.key, module.version, inputs, out)))
    rows = _live_rows(wb)
    calc = {r[1]: r for r in rows["calc"]}
    assert calc["Critical (Euler) stress"][5] == "Live"
    assert "*1000" in calc["Critical (Euler) stress"][2]
    assert calc["Critical stress — cross-check via slenderness"][5] == "Live"
    assert calc["Limiting slenderness & buckling mode"][5] == "Static"
    assert wb["Live calculation"]["A2"].value.startswith("6 of 7")
    results = {r[1]: r for r in rows["results"]}
    assert results["sigma_cr"][2].startswith("=") and results["sigma_cr"][4] == "Live"
