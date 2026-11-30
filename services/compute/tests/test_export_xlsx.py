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
        "Cover", "Inputs", "Results", "Worked calculation", "Checks", "Assumptions", "Provenance",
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
