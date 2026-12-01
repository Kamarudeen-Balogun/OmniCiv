"""LibreOffice end-to-end: the Live calculation sheet must REALLY recalculate.

Builds a workbook, edits an input value, lets LibreOffice recalculate it
headless, then reads the values back and compares them with a fresh engine
run at the new inputs. This is the gold standard — it proves the formulas
are real Excel, not text that looks like formulas.

Skipped when LibreOffice is not installed.
"""
from __future__ import annotations

import io
import shutil
import subprocess
import tempfile
from pathlib import Path

import pytest
from openpyxl import load_workbook

from omniciv_compute.core import registry
from omniciv_compute.export_xlsx import build_workbook

SOFFICE = shutil.which("soffice")
pytestmark = pytest.mark.skipif(not SOFFICE, reason="LibreOffice (soffice) is not installed")


def _recalc(path: Path) -> Path:
    """Run LibreOffice headless over the workbook (openpyxl writes formulas
    with no cached values, so LibreOffice must calculate them on load) and
    return the recalculated file."""
    outdir = path.parent / "recalc"
    outdir.mkdir(exist_ok=True)
    profile = path.parent / "lo-profile"
    res = subprocess.run(
        [
            SOFFICE, "--headless", "--norestore",
            f"-env:UserInstallation=file://{profile}",
            "--convert-to", "xlsx", "--outdir", str(outdir), str(path),
        ],
        capture_output=True, text=True, timeout=120,
    )
    assert res.returncode == 0, res.stderr
    out = outdir / path.name
    assert out.exists(), res.stdout
    return out


def _edit_input(src: Path, symbol: str, new_value: float) -> Path:
    """Set one editable input on the Live sheet (found by its symbol) and
    save a copy — formulas are preserved by openpyxl."""
    wb = load_workbook(src)
    ws = wb["Live calculation"]
    for row in ws.iter_rows():
        if row[0].value == symbol and isinstance(row[2].value, (int, float)):
            row[2].value = new_value
            break
    else:
        raise AssertionError(f"input {symbol!r} not found on the Live sheet")
    dst = src.parent / f"edited-{src.name}"
    wb.save(dst)
    return dst


def _live_values(path: Path) -> dict[str, float]:
    """Live sheet → {result key: value} from the Results section, plus the
    Calculation rows keyed by step label."""
    wb = load_workbook(path, data_only=True)
    ws = wb["Live calculation"]
    section = None
    out: dict[str, float] = {}
    for row in ws.iter_rows():
        vals = [c.value for c in row]
        first = vals[0]
        if first == "Results":
            section = "results"
            continue
        if first == "Calculation":
            section = "calc"
            continue
        if section == "results" and isinstance(first, str) and first not in ("Symbol",):
            # Column A is the symbol, column B the machine key/label,
            # column C the (recalculated) value — index by both.
            if isinstance(vals[2], (int, float)):
                out[vals[0]] = vals[2]
                out[vals[1]] = vals[2]
        if section == "calc" and isinstance(first, int) and isinstance(vals[2], (int, float)):
            out[f"step:{vals[1]}"] = vals[2]
    return out


def _engine_values(module_key: str, inputs: dict) -> dict[str, float]:
    module = registry.get(module_key)
    assert module is not None
    out = module.run(inputs)
    assert out["status"] == "ok", out
    return {r["key"]: r["value"] for r in out["results"]}


def test_manning_recalculates_after_input_change(tmp_path: Path):
    inputs = {"b": 6.0, "y": 2.0, "side_slope": 2.0, "n": 0.025, "bed_slope": 0.001}
    module = registry.get("hyd.manning")
    assert module is not None
    out = module.run(inputs)
    assert out["status"] == "ok", out
    src = tmp_path / "manning.xlsx"
    src.write_bytes(build_workbook(module.key, module.version, inputs, out))
    edited = _edit_input(src, "b", 10.0)
    recalculated = _recalc(edited)
    got = _live_values(recalculated)
    expected = _engine_values("hyd.manning", {**inputs, "b": 10.0})
    assert got["Q"] == pytest.approx(expected["Q"], abs=0.01)
    assert got["V"] == pytest.approx(expected["V"], abs=0.01)
    assert got["R"] == pytest.approx(expected["R"], abs=0.01)
    assert got["step:Flow area"] == pytest.approx(28.0, abs=0.01)


def test_column_buckling_recalculates_after_input_change(tmp_path: Path):
    inputs = {"E": 200.0, "I": 8_333_333.333, "A": 10_000.0, "L": 3000.0,
              "end_condition": "pinned_pinned", "yield_strength": 275.0}
    module = registry.get("struct.column_buckling")
    assert module is not None
    out = module.run(inputs)
    assert out["status"] == "ok", out
    src = tmp_path / "buckling.xlsx"
    src.write_bytes(build_workbook(module.key, module.version, inputs, out))
    edited = _edit_input(src, "L", 4000.0)
    recalculated = _recalc(edited)
    got = _live_values(recalculated)
    expected = _engine_values("struct.column_buckling", {**inputs, "L": 4000.0})
    assert got["P_cr"] == pytest.approx(expected["P_cr"], abs=0.1)
    assert got["sigma_cr"] == pytest.approx(expected["sigma_cr"], abs=0.05)
    assert got["lambda"] == pytest.approx(expected["lambda"], abs=0.01)


def test_custom_formula_recalculates_after_input_change(tmp_path: Path):
    definition = {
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
    module = registry.get("custom.formula")
    assert module is not None
    out = module.run(definition)
    assert out["status"] == "ok", out
    src = tmp_path / "custom.xlsx"
    src.write_bytes(build_workbook(module.key, module.version, definition, out))
    edited = _edit_input(src, "w", 20.0)
    recalculated = _recalc(edited)
    got = _live_values(recalculated)
    assert got["M"] == pytest.approx(160.0, rel=1e-9)
    assert got["V"] == pytest.approx(80.0, rel=1e-9)
    # The check was TRUE at w=10 (M=80 ≤ 100); at w=20 M=160 it must flip FALSE.
    wb = load_workbook(recalculated, data_only=True)
    ws = wb["Live calculation"]
    check_values = [
        row[1].value for row in ws.iter_rows()
        if row[0].value == "Moment within capacity"
    ]
    assert check_values == [False]


def test_beam_static_values_do_not_move(tmp_path: Path):
    # The beam has no live steps — its exported values are static by design,
    # so changing an input must NOT change the Live sheet's numbers.
    inputs = {
        "span": {"value": 8, "unit": "m"},
        "udl": {"value": 10, "unit": "kN/m"},
        "point_loads": [
            {"magnitude": {"value": 40, "unit": "kN"}, "position": {"value": 4, "unit": "m"}},
        ],
    }
    module = registry.get("struct.beam_simply_supported")
    assert module is not None
    out = module.run(inputs, standard_citation="Static equilibrium (ΣFy = 0, ΣM = 0)")
    assert out["status"] == "ok", out
    src = tmp_path / "beam.xlsx"
    src.write_bytes(build_workbook(module.key, module.version, inputs, out))
    edited = _edit_input(src, "w₁", 12.0)
    recalculated = _recalc(edited)
    got = _live_values(recalculated)
    assert got["M_max"] == pytest.approx(160.0, rel=1e-9)
    assert got["R_A"] == pytest.approx(60.0, rel=1e-9)
