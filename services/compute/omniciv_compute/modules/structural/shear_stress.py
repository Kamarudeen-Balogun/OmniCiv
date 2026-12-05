"""struct.shear_stress — maximum shear stress in a rectangular beam
(Gere & Goodno, *Mechanics of Materials*).

Method
------
    τ_avg = V / A              (average shear stress)
    τ_max = 1.5 · τ_avg        (maximum, at the neutral axis — rectangle only)
    τ     = 0 at y = ±d/2      (zero at the outer fibres)
    τ     = V·Q / (I·b)        (the check: Q and I at the neutral axis)

For a rectangle the shear distribution is a parabola peaking at the
neutral axis, and the peak is exactly 1.5 times the average — the check
step shows why: at the neutral axis Q = b·d²/8 and I = b·d³/12, so
VQ/Ib = V·(b·d²/8) / ((b·d³/12)·b) = 1.5·V/A. The 1.5 is a property of
the rectangle, not a general rule: in an I-beam the thin web carries
nearly all the shear, the flanges almost none, and the peak is close to
V divided by the web area alone.

Codes
-----
* **Gere & Goodno — Mechanics of Materials** — the governing textbook
  reference for the shear-stress distribution and the τ = VQ/Ib
  formula. No clause, edition or page number is cited: these are
  method-level first principles, not code-specific paths, so the module
  carries no ``code`` field.
* Left out and flagged: any non-rectangular section (the 1.5 factor
  and the Q/I of the check step are computed for the rectangle only);
  no shear check against a material allowable — the hand example it
  replaces has no allowable input.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, single_span_effect
from ...core.validation import Checks
from ...schemas.structural.shear_stress import ShearStressInput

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


def run(model: ShearStressInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the shear and the section dimensions in the units the exam
    # gave them, converted explicitly to the module's canonical kN / mm.
    if model.force_unit == "N" and model.shear_kn is not None:
        V_kn, _note = force_to_kn(model.shear_kn, "N")
        model = model.model_copy(update={"shear_kn": V_kn})
        steps.append(_step(
            "Shear force in kN",
            r"V = V_{N} / 1000",
            f"V = {_note}",
            round(V_kn, 3), "kN", "unit-shear-n-kn", cite,
            note="The exam gives the shear in newtons; the calculation works in kN — the conversion is shown, not assumed.",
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

    # ── H8: the shear from the span load when given ──────────────────────────
    if model.span_load is not None:
        eff = single_span_effect(model.span_load.w_kn_m, model.span_load.span_m, model.span_load.support, "shear")
        V_kn = eff["value"]
        steps.append(_step(
            f"Design shear V ({eff['support_label']})",
            eff["formula"],
            eff["substituted"],
            V_kn, "kN", eff["formula_id"], cite,
            note="Single-span elastic analysis under the uniform line load — the shear the exam's load produces, before any stress is calculated.",
        ))
    else:
        V_kn = model.shear_kn
    b = model.width_mm
    d = model.depth_mm

    V_N = V_kn * 1000.0
    A = b * d

    # ── Step 1: average shear stress ─────────────────────────────────────────
    tau_avg_raw = V_N / A
    tau_avg = round(tau_avg_raw, 2)
    steps.append(_step(
        "Average shear stress",
        r"\tau_{avg} = \frac{V}{A}",
        f"{_num(V_N)} N ÷ ({_num(b)} × {_num(d)} mm²) = {tau_avg} N/mm² = {tau_avg} {_MPA}",
        tau_avg, _MPA, "shear-stress-average", cite,
        note="The average is only the starting point — shear is not uniform across the depth.",
    ))

    # ── Step 2: maximum shear stress (rectangle) ─────────────────────────────
    tau_max_raw = 1.5 * tau_avg_raw
    tau_max = round(tau_max_raw, 2)
    steps.append(_step(
        "Maximum shear stress (rectangle)",
        r"\tau_{max} = 1.5\,\tau_{avg}",
        f"1.5 × {tau_avg} = {tau_max} {_MPA} at the neutral axis",
        tau_max, _MPA, "shear-stress-rect", cite,
        note="For a rectangle the distribution is a parabola peaking at the neutral axis — 1.5× the average. For an I-beam the web carries nearly all the shear and this factor does not apply.",
    ))

    # ── Step 3: shear stress at the outer fibres ─────────────────────────────
    steps.append(_step(
        "Shear stress at the outer fibres",
        r"\tau = 0 \text{ at } y = \pm d/2",
        f"0 {_MPA} at the top and bottom faces",
        0, _MPA, "shear-stress-profile", cite,
        note="No material beyond the face to carry shear — the parabola meets zero at both extremes.",
    ))

    # ── Step 4: check — VQ/Ib at the neutral axis ────────────────────────────
    Q_raw = b * d**2 / 8.0  # first moment of the area above the neutral axis
    I_raw = b * d**3 / 12.0
    Q = round(Q_raw, 2)
    I = round(I_raw, 2)
    tau_check_raw = V_N * Q_raw / (I_raw * b)
    tau_check = round(tau_check_raw, 2)
    steps.append(_step(
        "Check — VQ/Ib at the neutral axis",
        r"\tau = \frac{VQ}{Ib}",
        f"{_num(V_N)} × {_num(Q)} ÷ ({_num(I)} × {_num(b)}) = {tau_check} {_MPA} — agrees",
        tau_check, _MPA, "shear-stress-vqib", cite,
        note=f"At the neutral axis Q = {_num(Q)} mm³ and I = {_num(I)} mm⁴ — VQ/Ib gives the same 1.5× the average, which is where the factor comes from.",
    ))

    # ── Checks ───────────────────────────────────────────────────────────────
    checks.assert_true(
        "max_exceeds_average",
        abs(tau_max_raw) > abs(tau_avg_raw),
        f"τ_max = {tau_max} MPa > τ_avg = {tau_avg} MPa, as a parabolic distribution requires.",
    )
    checks.assert_true(
        "vqib_agrees",
        math.isclose(tau_max_raw, tau_check_raw, rel_tol=1e-9, abs_tol=1e-9),
        f"1.5·τ_avg and VQ/Ib both give {tau_max} MPa.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    limitations.append(
        "rectangular section only — the 1.5 factor is a property of the rectangle's "
        "parabolic shear distribution, not a general rule"
    )
    limitations.append(
        "shear stress is zero at the top and bottom fibres, maximum at the neutral axis"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "tau_avg", "symbol": r"\tau_{avg}", "value": tau_avg, "unit": _MPA, "classification": "intermediate"},
        {"key": "tau_max", "symbol": r"\tau_{max}", "value": tau_max, "unit": _MPA, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "V", "name": "Shear force", "value": f"{V_kn:g}", "unit": "kN", "role": "derived" if (model.span_load is not None or model.force_unit == "N") else "given"},
        {"symbol": "b", "name": "Section width", "value": f"{b:g}", "unit": "mm", "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "d", "name": "Section depth", "value": f"{d:g}", "unit": "mm", "role": "derived" if model.length_unit == "m" else "given"},
        {"symbol": "Q", "name": "First moment of area above the neutral axis", "value": f"{Q}", "unit": _MM3, "role": "derived"},
        {"symbol": "I", "name": "Second moment of area", "value": f"{I}", "unit": _MM4, "role": "derived"},
        {"symbol": r"\tau_{avg}", "name": "Average shear stress", "value": f"{tau_avg}", "unit": _MPA, "role": "derived"},
        {"symbol": r"\tau_{max}", "name": "Maximum shear stress (neutral axis)", "value": f"{tau_max}", "unit": _MPA, "role": "derived"},
    ]

    assumptions = [
        "rectangular section only — the 1.5 factor is a property of the rectangle's parabolic shear distribution, not a general rule",
        "shear stress is zero at the top and bottom fibres, maximum at the neutral axis",
    ]

    # ── Plot: the parabolic shear distribution across the depth ─────────────
    # y is measured from the neutral axis, positive toward the bottom fibre;
    # τ(y) = V·((d/2)² − y²)/(2I) is the VQ/Ib profile for the rectangle —
    # zero at both faces, τ_max at the neutral axis. The 13 samples include
    # the neutral axis and both faces, so the renderer draws the parabola
    # straight from them.
    n_prof = 13
    profile = [
        {"y": round(-d / 2.0 + d * i / (n_prof - 1), 3),
         "tau": round(V_N * ((d / 2.0) ** 2 - (-d / 2.0 + d * i / (n_prof - 1)) ** 2) / (2.0 * I_raw), 3)}
        for i in range(n_prof)
    ]
    plot = {
        "kind": "stress_profile",
        "distribution": "parabolic",
        "shape": "rectangular",
        "b": b,
        "d": d,
        "V": V_kn,
        "tau_avg": tau_avg,
        "tau_max": tau_max,
        "profile": profile,
        "length_unit": "mm",
        "stress_unit": _MPA,
        "force_unit": "kN",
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
            module_key="struct.shear_stress",
            module_version=VERSION,
            formula_id="shear-stress-rect",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.shear_stress",
        version=VERSION,
        domain="structural",
        schema=ShearStressInput,
        fn=run,
        output_keys=["tau_avg", "tau_max"],
        formula_ids=[
            "shear-stress-average",
            "shear-stress-rect",
            "shear-stress-profile",
            "shear-stress-vqib",
        ],
    )
)
