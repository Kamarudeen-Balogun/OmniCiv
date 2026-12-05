"""struct.axial_stress — axial stress, strain and extension of a prismatic
bar (Gere & Goodno, *Mechanics of Materials*).

Method
------
    σ = P / A          (axial stress; 1 N/mm² is exactly 1 MPa)
    ε = σ / E          (Hooke's law, linear-elastic range only)
    δ = ε · L          (extension from strain times length)
    δ = P·L / (A·E)    (the same extension in one step — the check)

The load is in kN, the area in mm², E in GPa (= kN/mm² = 1000 MPa) and
the length in m, so the stress comes out directly in MPa and the
extension in mm. Tension is positive: a tensile load stretches the bar
(δ > 0); a compressive load (negative P) shortens it (δ < 0) and the
same formulas apply — but this module does NOT check buckling, and a
long slender bar in compression buckles before it yields (see
``struct.column_buckling``).

Codes
-----
* **Gere & Goodno — Mechanics of Materials** — the governing textbook
  reference for axial stress, Hooke's law and the PL/AE extension. No
  clause, edition or page number is cited: these are method-level
  first principles, not code-specific paths, so the module carries no
  ``code`` field.
* Left out and flagged: any buckling check for compression (the axial
  formulas say nothing about buckling); the yield strength f_y is a
  required input — without it the "below yield" check that makes
  Hooke's law valid would be an assertion, not a check.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import circle_section_props, force_to_kn, rect_section_props, stress_to_mpa
from ...core.validation import Checks
from ...schemas.structural.axial_stress import AxialStressInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM = "mm"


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


def run(model: AxialStressInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the load, length and yield strength in the units the exam gave
    # them, converted explicitly to the module's canonical kN / m / MPa.
    if model.force_unit == "N":
        P_kn, _note = force_to_kn(model.load_kn, "N")
        model = model.model_copy(update={"load_kn": P_kn})
        steps.append(_step(
            "Axial load in kN",
            r"P = P_{N} / 1000",
            f"P = {_note}",
            round(P_kn, 3), "kN", "unit-load-n-kn", cite,
            note="The exam gives the load in newtons; the calculation works in kN — the conversion is shown, not assumed.",
        ))
    if model.length_unit == "mm":
        L_m = model.length_m / 1000.0
        model = model.model_copy(update={"length_m": L_m})
        steps.append(_step(
            "Bar length in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.length_m * 1000:g} mm ÷ 1000 = {L_m:g} m",
            round(L_m, 3), "m", "unit-length-mm-m", cite,
            note="The exam drawing gives the length in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.stress_unit == "kPa":
        f_y, _note = stress_to_mpa(model.yield_mpa, "kPa")
        model = model.model_copy(update={"yield_mpa": f_y})
        steps.append(_step(
            "Yield strength in MPa",
            r"f_y = f_{y,kPa} / 1000",
            f"f_y = {_note}",
            round(f_y, 3), _MPA, "unit-yield-kpa-mpa", cite,
            note="The exam gives the yield strength in kPa; 1 MPa = 1000 kPa — the conversion is shown, not assumed.",
        ))

    P_kn = model.load_kn
    # ── H12: A from the section dimensions when given ───────────────────────
    if model.section is not None:
        props = (
            rect_section_props(model.section.b_mm, model.section.h_mm)
            if model.section.shape == "rectangle"
            else circle_section_props(model.section.d_mm)
        )
        A = props["A_mm2"]
        steps.extend(s for s in props["steps"] if s["formula_id"].endswith("-area"))
    else:
        A = model.area_mm2
    E_gpa = model.modulus_gpa
    L_m = model.length_m
    f_y = model.yield_mpa

    P_N = P_kn * 1000.0
    E_mpa = E_gpa * 1000.0
    L_mm = L_m * 1000.0
    tension = P_kn > 0

    # ── Step 1: axial stress ─────────────────────────────────────────────────
    sigma_raw = P_N / A  # MPa (= N/mm²)
    sigma = round(sigma_raw, 2)
    steps.append(_step(
        "Axial stress",
        r"\sigma = \frac{P}{A}",
        f"{_num(P_N)} N ÷ {_num(A)} mm² = {sigma} N/mm² = {sigma} {_MPA}",
        sigma, _MPA, "axial-stress", cite,
        note="Tension positive. 1 N/mm² is exactly 1 MPa.",
    ))

    # ── Step 2: axial strain (Hooke's law) ──────────────────────────────────
    eps_raw = sigma_raw / E_mpa
    eps = round(eps_raw, 6)
    steps.append(_step(
        "Axial strain (Hooke's law)",
        r"\epsilon = \frac{\sigma}{E}",
        f"{sigma} ÷ {_num(E_mpa)} = {eps}",
        eps, "", "hookes-law", cite,
        note="Strain has no units — millimetres per millimetre.",
    ))

    # ── Step 3: extension ───────────────────────────────────────────────────
    delta_raw = eps_raw * L_mm
    delta = round(delta_raw, 2)
    steps.append(_step(
        "Extension",
        r"\delta = \epsilon L",
        f"{eps} × {_num(L_mm)} mm = {delta} {_MM}",
        delta, _MM, "axial-deformation", cite,
        note=(
            f"The bar gets {delta} mm longer under the {_num(P_kn)} kN pull."
            if tension else
            f"The bar shortens by {abs(delta)} mm under the {_num(abs(P_kn))} kN push."
        ),
    ))

    # ── Step 4: check — PL/AE in one step ───────────────────────────────────
    delta_check_raw = P_N * L_mm / (A * E_mpa)
    delta_check = round(delta_check_raw, 2)
    steps.append(_step(
        "Check — PL/AE in one step",
        r"\delta = \frac{PL}{AE}",
        f"{_num(P_N)} × {_num(L_mm)} ÷ ({_num(A)} × {_num(E_mpa)}) = {delta_check} {_MM} — agrees",
        delta_check, _MM, "axial-deformation-check", cite,
        note="Two routes to the same extension — the arithmetic closes.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "two_routes_agree",
        math.isclose(delta_raw, delta_check_raw, rel_tol=1e-9, abs_tol=1e-9),
        f"εL and PL/AE both give {delta} mm.",
    )
    checks.assert_true(
        "below_yield",
        abs(sigma_raw) < f_y,
        f"σ = {sigma} MPa is below the yield strength f_y = {f_y:g} MPa, so Hooke's law applies."
        if abs(sigma_raw) < f_y else
        f"σ = {sigma} MPa reaches or passes the yield strength f_y = {f_y:g} MPa — Hooke's law no longer applies.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "uniform stress over the cross-section; load applied concentrically"
    )
    limitations.append(
        "linear-elastic behaviour only — the stress must stay below the yield "
        "strength, which the below-yield check verifies against the given f_y"
    )
    if not tension:
        limitations.append(
            "compression: this module does not check buckling — a long slender "
            "bar in compression buckles before it yields (see struct.column_buckling)"
        )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "sigma", "symbol": r"\sigma", "value": sigma, "unit": _MPA, "classification": "result"},
        {"key": "epsilon", "symbol": r"\epsilon", "value": eps, "unit": "", "classification": "result"},
        {"key": "extension", "symbol": r"\delta", "value": delta, "unit": _MM, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "P", "name": "Axial load", "value": f"{P_kn:g}", "unit": "kN", "role": "derived" if model.force_unit == "N" else "given"},
        {"symbol": "A", "name": "Cross-sectional area", "value": f"{A:g}", "unit": "mm²", "role": "derived" if model.section is not None else "given"},
        {"symbol": "E", "name": "Modulus of elasticity", "value": f"{E_gpa:g}", "unit": "GPa", "role": "given"},
        {"symbol": "L", "name": "Bar length", "value": f"{L_m:g}", "unit": "m", "role": "derived" if model.length_unit == "mm" else "given"},
        {"symbol": "f_y", "name": "Yield strength", "value": f"{f_y:g}", "unit": "MPa", "role": "derived" if model.stress_unit == "kPa" else "given"},
        {"symbol": r"\sigma", "name": "Axial stress", "value": f"{sigma}", "unit": _MPA, "role": "derived"},
        {"symbol": r"\epsilon", "name": "Axial strain", "value": f"{eps}", "unit": "", "role": "derived"},
        {"symbol": r"\delta", "name": "Extension", "value": f"{delta}", "unit": _MM, "role": "derived"},
    ]

    assumptions = [
        "uniform stress over the cross-section; load applied concentrically",
        "linear-elastic behaviour: the stress is below the yield strength of the material, so Hooke's law applies",
    ]

    # ── Plot: the bar in tension/compression ─────────────────────────────────
    # The section shape is NOT an input — only its area A — so the 3D view
    # draws the bar as a square of side √A (stated in the caption), never as
    # a shape the run did not supply. The extension δ is millimetres
    # against a bar of metres, so the stretched outline in 2D is drawn
    # exaggerated and labelled as such — the number is the engine's δ.
    plot = {
        "kind": "axial_bar",
        "P": P_kn,
        "A": A,
        "E": E_gpa,
        "L": L_m,
        "sigma": sigma,
        "epsilon": eps,
        "delta": delta,
        "side_mm": round(math.sqrt(A), 2),
        "tension": tension,
        "length_unit": "m",
        "force_unit": "kN",
        "stress_unit": _MPA,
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
            module_key="struct.axial_stress",
            module_version=VERSION,
            formula_id="axial-stress",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.axial_stress",
        version=VERSION,
        domain="structural",
        schema=AxialStressInput,
        fn=run,
        output_keys=["sigma", "epsilon", "extension"],
        formula_ids=[
            "axial-stress",
            "hookes-law",
            "axial-deformation",
            "axial-deformation-check",
        ],
    )
)
