"""struct.bending_stress — maximum bending stress in a rectangular section
by the flexure formula (Gere & Goodno, *Mechanics of Materials*).

Method
------
    I   = b·d³ / 12        (second moment of area of a rectangle)
    Z   = I / y_max = b·d² / 6   (section modulus; y_max = d/2)
    σ_max = M / Z          (maximum fibre stress)
    σ   = M·y / I          (the same stress at any depth — the check)

The moment is in kN·m, the section in mm, so M/Z comes out directly in
MPa (= N/mm²). Sagging is positive: the bottom fibre is in tension and
the top in compression, equal in magnitude for a symmetric section; a
hogging moment reverses both and the sign of σ_max follows the sign of
M. Depth matters cubed: doubling the depth multiplies I by eight and Z
by four, so the stress under the same moment quarters.

Codes
-----
* **Gere & Goodno — Mechanics of Materials** — the governing textbook
  reference for the flexure formula, the second moment of area and the
  section modulus. No clause, edition or page number is cited: these
  are method-level first principles, not code-specific paths, so the
  module carries no ``code`` field.
* Left out and flagged: any non-rectangular section (I and Z for other
  shapes are not taken as inputs here); no yield check — the hand
  example it replaces has no yield input, and a bending-stress limit
  belongs to the material's design code, not to the flexure formula.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import length_to_mm, moment_to_knm, single_span_effect
from ...core.validation import Checks
from ...schemas.structural.bending_stress import BendingStressInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM3 = "mm³"
_MM4 = "mm⁴"


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    s = {
        "label": label,
        "expression": expression,
        "substituted": substituted,
        "value": value,
        "unit": unit,
        "formula_id": formula_id,
        "citation": citation,
    }
    if note is not None:
        s["note"] = note
    return s


def _num(v: float) -> str:
    """Render a number for a substituted line: fixed form, never scientific
    notation (``:g`` prints 20,000,000 as 2e+07). Trailing zeroes stripped."""
    text = f"{float(v):f}"
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text if text not in ("", "-") else "0"


def run(model: BendingStressInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the moment and the section dimensions in the units the exam
    # gave them, converted explicitly to the module's canonical kN·m / mm.
    if model.moment_unit == "N·m" and model.moment_knm is not None:
        M_knm, _note = moment_to_knm(model.moment_knm, "N·m")
        model = model.model_copy(update={"moment_knm": M_knm})
        steps.append(_step(
            "Bending moment in kN·m",
            r"M = M_{N\cdot m} / 1000",
            f"M = {_note}",
            round(M_knm, 3), "kN·m", "unit-moment-nm-knm", cite,
            note="The exam gives the moment in N·m; the calculation works in kN·m — the conversion is shown, not assumed.",
        ))
    if model.length_unit == "m":
        b_mm, _b_note = length_to_mm(model.width_mm, "m")
        d_mm, _d_note = length_to_mm(model.depth_mm, "m")
        model = model.model_copy(update={"width_mm": b_mm, "depth_mm": d_mm})
        steps.append(_step(
            "Section dimensions in mm",
            r"b = b_{m} \times 1000, \quad d = d_{m} \times 1000",
            f"b = {_b_note}; d = {_d_note}",
            round(b_mm, 3), "mm", "unit-section-m-mm", cite,
            note="The exam drawing gives the section in metres; the calculation works in mm — the conversion is shown, not assumed.",
        ))

    # ── H8: the moment from the span load when given ─────────────────────────
    if model.span_load is not None:
        eff = single_span_effect(model.span_load.w_kn_m, model.span_load.span_m, model.span_load.support, "moment")
        M_knm = eff["value"]
        steps.append(_step(
            f"Design moment M ({eff['support_label']})",
            eff["formula"],
            eff["substituted"],
            M_knm, "kN·m", eff["formula_id"], cite,
            note="Single-span elastic analysis under the uniform line load — the moment the exam's load produces, before any stress is calculated.",
        ))
    else:
        M_knm = model.moment_knm
    b = model.width_mm
    d = model.depth_mm

    M_Nmm = M_knm * 1_000_000.0
    y_max = d / 2.0

    # ── Step 1: second moment of area ────────────────────────────────────────
    I_raw = b * d**3 / 12.0
    I = round(I_raw, 2)
    steps.append(_step(
        "Second moment of area",
        r"I = \frac{bd^3}{12}",
        f"{_num(b)} × {_num(d)}³ ÷ 12 = {I} {_MM4}",
        I, _MM4, "second-moment", cite,
        note="Depth matters cubed — doubling the depth multiplies I by eight.",
    ))

    # ── Step 2: section modulus ──────────────────────────────────────────────
    Z_raw = I_raw / y_max
    Z = round(Z_raw)
    steps.append(_step(
        "Section modulus",
        r"Z = \frac{I}{y_{max}} = \frac{bd^2}{6}",
        f"{I} ÷ {_num(y_max)} = {Z} {_MM3}",
        Z, _MM3, "section-modulus", cite,
        note=f"y_max is half the depth, {_num(y_max)} mm, for a symmetric rectangle.",
    ))

    # ── Step 3: maximum fibre stress ─────────────────────────────────────────
    sigma_raw = M_Nmm / Z_raw
    sigma = round(sigma_raw, 2)
    steps.append(_step(
        "Maximum fibre stress",
        r"\sigma_{max} = \frac{M}{Z}",
        f"{_num(M_Nmm)} N·mm ÷ {Z} mm³ = {sigma} N/mm² = {sigma} {_MPA}",
        sigma, _MPA, "bending-stress", cite,
        note=("Sagging (M ≥ 0): tension at the bottom fibre, compression at the top, zero at the neutral axis."
              if M_knm >= 0 else
              f"Hogging (M = {M_knm:g} kN·m < 0): the fibres reverse — tension at the top, compression at the bottom; the magnitude is |σ_max| = {abs(sigma)} MPa."),
    ))

    # ── Step 4: check — My/I ─────────────────────────────────────────────────
    sigma_check_raw = M_Nmm * y_max / I_raw
    sigma_check = round(sigma_check_raw, 2)
    steps.append(_step(
        "Check — My/I",
        r"\sigma = \frac{My}{I}",
        f"{_num(M_Nmm)} × {_num(y_max)} ÷ {I} = {sigma_check} {_MPA} — agrees",
        sigma_check, _MPA, "flexure-formula", cite,
        note="M/Z and My/I are the same formula — Z is just I/y_max.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "two_routes_agree",
        math.isclose(sigma_raw, sigma_check_raw, rel_tol=1e-9, abs_tol=1e-9),
        f"M/Z and My/I both give {sigma} MPa.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "rectangular section only — I = bd³/12 and Z = bd²/6 are properties of the rectangle"
    )
    limitations.append(
        "pure bending; plane sections remain plane; linear-elastic material"
    )
    limitations.append(
        "sagging moment: top fibres in compression, bottom fibres in tension — "
        "equal magnitude for a symmetric section; a hogging moment reverses both"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "I", "symbol": "I", "value": I, "unit": _MM4, "classification": "intermediate"},
        {"key": "Z", "symbol": "Z", "value": Z, "unit": _MM3, "classification": "intermediate"},
        {"key": "sigma_max_bend", "symbol": r"\sigma_{max}", "value": sigma, "unit": _MPA, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "b", "name": "Section width", "value": f"{b:g}", "unit": "mm", "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "d", "name": "Section depth", "value": f"{d:g}", "unit": "mm", "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "M", "name": "Bending moment", "value": f"{M_knm:g}", "unit": "kN·m", "role": "derived" if (model.span_load is not None or model.moment_unit == "N·m") else "given"},
        {"symbol": "I", "name": "Second moment of area", "value": f"{I}", "unit": _MM4, "role": "derived"},
        {"symbol": "Z", "name": "Section modulus", "value": f"{Z}", "unit": _MM3, "role": "derived"},
        {"symbol": r"\sigma_{max}", "name": "Maximum fibre stress", "value": f"{sigma}", "unit": _MPA, "role": "derived"},
    ]

    assumptions = [
        "pure bending; plane sections remain plane; linear-elastic material",
        "sagging moment: top fibres in compression, bottom fibres in tension — equal magnitude for a symmetric section",
    ]

    # ── Plot: the linear stress distribution across the depth ───────────────
    # y is measured from the neutral axis, positive toward the bottom fibre
    # (the tension side for a sagging moment), so σ = M·y/I is positive
    # (tension) at the bottom and negative (compression) at the top. The
    # 13 samples include the neutral axis (y = 0, σ = 0) and both faces
    # (σ = ±σ_max) — the renderer draws the profile straight from them.
    n_prof = 13
    profile = [
        {"y": round(-d / 2.0 + d * i / (n_prof - 1), 3),
         "sigma": round(M_Nmm * (-d / 2.0 + d * i / (n_prof - 1)) / I_raw, 3)}
        for i in range(n_prof)
    ]
    plot = {
        "kind": "stress_profile",
        "distribution": "linear",
        "shape": "rectangular",
        "b": b,
        "d": d,
        "moment": M_knm,
        "sigma_max": sigma,
        "profile": profile,
        "length_unit": "mm",
        "stress_unit": _MPA,
        "moment_unit": "kN·m",
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.bending_stress",
            module_version=VERSION,
            formula_id="bending-stress",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.bending_stress",
        version=VERSION,
        domain="structural",
        schema=BendingStressInput,
        fn=run,
        output_keys=["I", "Z", "sigma_max_bend"],
        formula_ids=[
            "second-moment",
            "section-modulus",
            "bending-stress",
            "flexure-formula",
        ],
    )
)
