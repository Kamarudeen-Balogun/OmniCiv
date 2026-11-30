"""Excel export for the OmniCiv compute engine (POST /export/xlsx/{module_key}).

Builds a .xlsx workbook from one module run — the same result dict
``POST /compute/{module_key}`` returns — using openpyxl (MIT). No numbers are
re-derived here: every value comes from the deterministic run, so the
spreadsheet is the engine's own output in tabular form.

Sheets:
  Cover              — what this file is, module@version, input hash, citation.
  Inputs             — the validated inputs, flattened (quantities keep their
                       units; specimen/trial lists become small tables).
  Results            — headline results: symbol, quantity, value, unit.
  Worked calculation — every step with its formula AND substituted values
                       side by side with the result ("live-formula feel":
                       the formula text sits next to the value it produced,
                       never just a pasted number with no derivation).
  Checks             — the engine's self-checks, pass/fail + detail.
  Assumptions        — the run's stated assumptions, one per row.
  Provenance         — input hash, module@version, engine version, citation.

All helpers are defensive: a run dict missing a section degrades to an empty
sheet, never a crash — a half-shaped result still exports what it has.
"""
from __future__ import annotations

import io
import re
from datetime import datetime, timezone
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.worksheet import Worksheet

XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

# OmniCiv teal (same accent as the web app / print documents).
_ACCENT = "0F766E"
_HEADER_FILL = PatternFill("solid", fgColor=_ACCENT)
_HEADER_FONT = Font(bold=True, color="FFFFFF", size=11)
_TITLE_FONT = Font(bold=True, size=14, color=_ACCENT)
_BODY_FONT = Font(size=11)
_MUTED_FONT = Font(size=11, color="475569")
_WRAP = Alignment(wrap_text=True, vertical="top")
_TOP = Alignment(vertical="top")

# ── LaTeX-ish → plain Unicode (mirrors apps/web/src/lib/compute/sci-format.ts)
# The engine emits symbols like "\\varphi'" and "s·m^{-1/3}"; a spreadsheet
# reader should see φ′ and s·m⁻¹ᐟ³, not backslash commands. Unknown macros
# degrade to their bare name, never a crash.
_GREEK = {
    "alpha": "α", "beta": "β", "gamma": "γ", "Gamma": "Γ", "delta": "δ", "Delta": "Δ",
    "epsilon": "ε", "varepsilon": "ε", "zeta": "ζ", "eta": "η", "theta": "θ", "Theta": "Θ",
    "vartheta": "ϑ", "iota": "ι", "kappa": "κ", "lambda": "λ", "Lambda": "Λ", "mu": "μ",
    "nu": "ν", "xi": "ξ", "Xi": "Ξ", "pi": "π", "Pi": "Π", "rho": "ρ", "varrho": "ϱ",
    "sigma": "σ", "Sigma": "Σ", "tau": "τ", "upsilon": "υ", "phi": "φ", "varphi": "φ",
    "Phi": "Φ", "chi": "χ", "psi": "ψ", "Psi": "Ψ", "omega": "ω", "Omega": "Ω",
}
_OPS = {
    "times": "×", "cdot": "·", "div": "÷", "pm": "±", "mp": "∓", "ast": "∗",
    "le": "≤", "leq": "≤", "ge": "≥", "geq": "≥", "ne": "≠", "neq": "≠",
    "approx": "≈", "equiv": "≡", "sim": "∼", "simeq": "≃", "propto": "∝",
    "langle": "⟨", "rangle": "⟩", "lvert": "|", "rvert": "|", "vert": "|",
    "sum": "∑", "prod": "∏", "int": "∫", "sqrt": "√",
    "infty": "∞", "partial": "∂", "nabla": "∇", "circ": "∘", "degree": "°",
    "leftarrow": "←", "rightarrow": "→", "Rightarrow": "⇒", "to": "→",
    "cdots": "⋯", "ldots": "…", "dots": "…", "prime": "′",
}
_SUB = str.maketrans("0123456789+-=()aehijklmnoprstuvx", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ")
_SUP = str.maketrans(
    "0123456789+-=()abcdefghijklmnoprstuvwxyz",
    "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ",
)
_ACCENTS = {"bar": "̄", "hat": "̂", "tilde": "̃", "dot": "̇", "vec": "⃗"}


def _read_group(s: str, open_idx: int) -> tuple[str, int] | None:
    if open_idx >= len(s) or s[open_idx] != "{":
        return None
    depth = 0
    for i in range(open_idx, len(s)):
        if s[i] == "{":
            depth += 1
        elif s[i] == "}":
            depth -= 1
            if depth == 0:
                return s[open_idx + 1:i], i + 1
    return None


def latex_to_text(src: Any) -> str:
    """One LaTeX-ish expression → readable plain text (no backslashes)."""
    if src is None:
        return ""
    s = str(src)
    if not s:
        return ""

    # Fractions first (they own their braces): \frac{a}{b} → a/b.
    guard = 0
    while guard < 100:
        guard += 1
        m = re.search(r"\\(?:d|t)?frac\s*\{", s)
        if not m:
            break
        num = _read_group(s, m.end() - 1)
        if not num:
            break
        den = _read_group(s, num[1])
        if not den:
            break
        n = f"({num[0]})" if re.search(r"[+\-±=]", num[0]) else num[0]
        d = f"({den[0]})" if re.search(r"[\s+\-±·×*/]", den[0]) else den[0]
        s = s[:m.start()] + n + "/" + d + s[den[1]:]

    s = re.sub(r"\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}", r"\1√(\2)", s)
    s = re.sub(r"\\sqrt\s*\{([^{}]*)\}", r"√(\1)", s)
    s = re.sub(
        r"\\(?:text|textrm|textbf|textit|textsf|mathrm|mathit|mathbf|mathsf|operatorname)\s*\{([^{}]*)\}",
        r"\1", s,
    )
    s = re.sub(r"\^\s*\{?\s*\\circ\s*\}?", "°", s)
    s = re.sub(r"\\(?:quad|qquad)", "  ", s)
    s = re.sub(r"\\[,;:!> ]", " ", s)
    s = re.sub(r"\\(?:left|right|big|Big|bigg|Bigg|bigl|bigr|Bigl|Bigr|mathopen|mathclose)\b", "", s)
    s = re.sub(r"\\(?:displaystyle|textstyle|scriptstyle|limits|nolimits)\b", "", s)
    s = re.sub(r"\\([%#&_$])", r"\1", s)

    def _sub(m: re.Match[str]) -> str:
        return m.group(1).translate(_SUB)

    def _sup(m: re.Match[str]) -> str:
        return m.group(1).translate(_SUP)

    s = re.sub(r"_\{([^{}]*)\}", _sub, s)
    s = re.sub(r"\^\{([^{}]*)\}", _sup, s)
    s = re.sub(r"_([A-Za-z0-9](?:[A-Za-z0-9,]*[A-Za-z0-9])?)", _sub, s)
    s = re.sub(r"\^([A-Za-z0-9])", _sup, s)

    def _accent(m: re.Match[str]) -> str:
        mark = _ACCENTS[m.group(1)]
        base = m.group(2) or m.group(3) or ""
        if base.startswith("\\"):
            base = _GREEK.get(base[1:], _OPS.get(base[1:], base[1:]))
        return "".join(c + mark for c in base)

    s = re.sub(r"\\(bar|hat|tilde|dot|vec)\s*(?:\{([^{}]*)\}|\\([A-Za-z]+)|([A-Za-z]))", _accent, s)
    s = re.sub(r"\\([A-Za-z]+)", lambda m: _GREEK.get(m.group(1), _OPS.get(m.group(1), m.group(1))), s)
    s = s.replace("{", "").replace("}", "").replace("\\", "").replace("'", "′")
    return re.sub(r"[ \t]{2,}", " ", s).strip()


# ── sheet helpers ───────────────────────────────────────────────────────────

def _header(ws: Worksheet, row: int, titles: list[str]) -> None:
    for col, title in enumerate(titles, start=1):
        cell = ws.cell(row=row, column=col, value=title)
        cell.fill = _HEADER_FILL
        cell.font = _HEADER_FONT
    ws.freeze_panes = ws.cell(row=row + 1, column=1)


def _widths(ws: Worksheet, widths: list[float]) -> None:
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w


def _num(value: Any) -> Any:
    """Numbers stay numbers (so the sheet is computable); anything else passes
    through as text. Booleans are NOT numbers here — they read as Yes/No."""
    if isinstance(value, bool) or value is None:
        return "Yes" if value is True else ("No" if value is False else "")
    if isinstance(value, (int, float)):
        return value
    return value


def _display(value: Any) -> str:
    """Short plain-text rendering of an arbitrary JSON value for a table cell."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, (int, float)):
        return _fmt_num(value)
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return ", ".join(_display(v) for v in value)
    if isinstance(value, dict):
        if set(value.keys()) == {"value", "unit"}:
            return _qty(value)
        return "; ".join(f"{k}: {_display(v)}" for k, v in value.items())
    return str(value)


def _fmt_num(value: float) -> str:
    if value == int(value) and abs(value) < 1e15:
        return str(int(value))
    return f"{value:.6g}"


def _qty(q: Any) -> str:
    """A Quantity object {value, unit} → "8 m". Anything else → plain text."""
    if isinstance(q, dict) and "value" in q:
        v = _num(q["value"])
        unit = q.get("unit")
        unit_s = "" if unit is None else ("°" if unit == "deg" else latex_to_text(unit))
        if isinstance(v, (int, float)):
            return f"{_fmt_num(v)}{(' ' + unit_s) if unit_s else ''}"
        return f"{v}{(' ' + unit_s) if unit_s else ''}"
    return _display(q)


def _flatten_inputs(inputs: Any, prefix: str, rows: list[tuple[str, Any]]) -> None:
    """Validated inputs → (label, value) rows. Quantity dicts become one row;
    lists of dicts (specimens, trials, sieve readings) become one mini-table
    per list, headed by the field name."""
    if isinstance(inputs, dict):
        if set(inputs.keys()) <= {"value", "unit"} and "value" in inputs:
            rows.append((prefix, _qty(inputs)))
            return
        for key, val in inputs.items():
            label = f"{prefix}.{key}" if prefix else str(key)
            _flatten_inputs(val, label, rows)
    elif isinstance(inputs, list):
        if not inputs:
            rows.append((prefix, "—"))
        elif all(isinstance(it, dict) for it in inputs):
            cols: list[str] = []
            for it in inputs:
                for k in it:
                    if k not in cols:
                        cols.append(k)
            rows.append((prefix, " | ".join(cols)))
            for i, it in enumerate(inputs, start=1):
                rows.append((f"{prefix} #{i}", " | ".join(_display(it.get(c)) for c in cols)))
        else:
            rows.append((prefix, ", ".join(_display(v) for v in inputs)))
    else:
        rows.append((prefix, _num(inputs)))


# ── sheet builders ──────────────────────────────────────────────────────────

def _cover(wb: Workbook, module_key: str, module_version: str, result: dict) -> None:
    ws = wb.active
    assert ws is not None
    ws.title = "Cover"
    prov = result.get("provenance") or {}
    status = result.get("status") or ""
    rows = [
        ("OmniCiv — verified calculation", None),
        ("", None),
        ("Module", module_key),
        ("Module version", module_version),
        ("Engine version", prov.get("engine_version") or ""),
        ("Status", status),
        ("Generated (UTC)", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")),
        ("Input hash", prov.get("input_hash") or ""),
        ("Standard citation", prov.get("standard_citation") or ""),
        ("Formula", latex_to_text(prov.get("formula_id") or "")),
        ("", None),
        (
            "Values in this workbook were computed by the OmniCiv deterministic "
            "engine. The Worked calculation sheet shows the formula beside each "
            "value it produced, so every number can be checked by hand.",
            None,
        ),
    ]
    for i, (k, v) in enumerate(rows, start=1):
        if i == 1:
            c = ws.cell(row=i, column=1, value=k)
            c.font = _TITLE_FONT
            continue
        if v is None:
            continue
        ws.cell(row=i, column=1, value=k).font = Font(bold=True, size=11)
        ws.cell(row=i, column=2, value=v).font = _BODY_FONT
        ws.cell(row=i, column=2).alignment = _WRAP
    _widths(ws, [22, 95])


def _inputs(wb: Workbook, inputs: dict) -> None:
    ws = wb.create_sheet("Inputs")
    rows: list[tuple[str, Any]] = []
    _flatten_inputs(inputs or {}, "", rows)
    _header(ws, 1, ["Input", "Value"])
    for i, (label, value) in enumerate(rows, start=2):
        ws.cell(row=i, column=1, value=label).font = _BODY_FONT
        c = ws.cell(row=i, column=2, value=_num(value) if not isinstance(value, str) else value)
        c.font = _BODY_FONT
        c.alignment = _WRAP
    _widths(ws, [46, 80])


def _results(wb: Workbook, result: dict) -> None:
    ws = wb.create_sheet("Results")
    _header(ws, 1, ["Symbol", "Quantity", "Value", "Unit", "Type"])
    for i, r in enumerate(result.get("results") or [], start=2):
        ws.cell(row=i, column=1, value=latex_to_text(r.get("symbol") or r.get("key") or "")).font = _BODY_FONT
        # The engine rarely ships a human label (the web fills those from its
        # own RESULT_META); the machine key is the honest fallback.
        ws.cell(row=i, column=2, value=r.get("label") or r.get("key") or "").font = _BODY_FONT
        ws.cell(row=i, column=2).alignment = _WRAP
        v = ws.cell(row=i, column=3, value=_num(r.get("value")))
        v.font = _BODY_FONT
        v.number_format = "0.0000"
        ws.cell(row=i, column=4, value="" if r.get("unit") is None else ("°" if r.get("unit") == "deg" else latex_to_text(r.get("unit")))).font = _BODY_FONT
        ws.cell(row=i, column=5, value=r.get("classification") or "").font = _MUTED_FONT
    _widths(ws, [16, 52, 18, 12, 16])


def _steps(wb: Workbook, result: dict) -> None:
    ws = wb.create_sheet("Worked calculation")
    _header(ws, 1, ["#", "Step", "Formula", "Substituted", "Result", "Unit", "Citation"])
    for i, s in enumerate(result.get("steps") or [], start=2):
        ws.cell(row=i, column=1, value=i - 1).font = _BODY_FONT
        ws.cell(row=i, column=2, value=s.get("label") or "").font = _BODY_FONT
        ws.cell(row=i, column=2).alignment = _WRAP
        f = ws.cell(row=i, column=3, value=latex_to_text(s.get("expression") or ""))
        f.font = _BODY_FONT
        f.alignment = _WRAP
        sub = ws.cell(row=i, column=4, value=s.get("substituted") or "")
        sub.font = _BODY_FONT
        sub.alignment = _WRAP
        v = ws.cell(row=i, column=5, value=_num(s.get("value")))
        v.font = _BODY_FONT
        v.number_format = "0.0000"
        ws.cell(row=i, column=6, value="" if s.get("unit") is None else ("°" if s.get("unit") == "deg" else latex_to_text(s.get("unit")))).font = _BODY_FONT
        ws.cell(row=i, column=7, value=s.get("citation") or "").font = _MUTED_FONT
        ws.cell(row=i, column=7).alignment = _WRAP
    _widths(ws, [5, 34, 42, 42, 14, 10, 26])


def _checks(wb: Workbook, result: dict) -> None:
    ws = wb.create_sheet("Checks")
    _header(ws, 1, ["Check", "Passed", "Detail"])
    for i, c in enumerate(result.get("checks") or [], start=2):
        ws.cell(row=i, column=1, value=c.get("name") or "").font = _BODY_FONT
        ws.cell(row=i, column=1).alignment = _WRAP
        ws.cell(row=i, column=2, value="Yes" if c.get("passed") else "No").font = _BODY_FONT
        d = ws.cell(row=i, column=3, value=c.get("detail") or "")
        d.font = _BODY_FONT
        d.alignment = _WRAP
    _widths(ws, [30, 10, 90])


def _assumptions(wb: Workbook, result: dict) -> None:
    ws = wb.create_sheet("Assumptions")
    _header(ws, 1, ["Assumption"])
    for i, a in enumerate(result.get("assumptions") or [], start=2):
        c = ws.cell(row=i, column=1, value=a)
        c.font = _BODY_FONT
        c.alignment = _WRAP
    _widths(ws, [130])


def _provenance(wb: Workbook, module_key: str, module_version: str, result: dict) -> None:
    ws = wb.create_sheet("Provenance")
    prov = result.get("provenance") or {}
    rows = [
        ("Module", module_key),
        ("Module version", module_version),
        ("Engine version", prov.get("engine_version") or ""),
        ("Input hash", prov.get("input_hash") or ""),
        ("Standard citation", prov.get("standard_citation") or ""),
        ("Formula ID", prov.get("formula_id") or ""),
        ("Status", result.get("status") or ""),
    ]
    _header(ws, 1, ["Field", "Value"])
    for i, (k, v) in enumerate(rows, start=2):
        ws.cell(row=i, column=1, value=k).font = Font(bold=True, size=11)
        c = ws.cell(row=i, column=2, value=v)
        c.font = _BODY_FONT
        c.alignment = _WRAP
    _widths(ws, [22, 95])


def build_workbook(
    module_key: str,
    module_version: str,
    inputs: dict | None,
    result: dict,
) -> bytes:
    """One module run → .xlsx bytes. `result` is the module.run() dict
    (results/steps/checks/assumptions/parameters/provenance)."""
    wb = Workbook()
    _cover(wb, module_key, module_version, result)
    _inputs(wb, inputs or {})
    _results(wb, result)
    _steps(wb, result)
    _checks(wb, result)
    _assumptions(wb, result)
    _provenance(wb, module_key, module_version, result)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
