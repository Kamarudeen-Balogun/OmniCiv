"""``hyd.hydraulic_jump`` — sequent depths and energy loss of a hydraulic jump in
a wide rectangular channel (Chow, *Open-Channel Hydraulics*, 1959, §15).

A supercritical stream (depth ``y1``, unit discharge ``q``) passing to subcritical
flow does so through a hydraulic jump — an abrupt, turbulent rise from ``y1`` to
the **sequent depth** ``y2`` that conserves momentum while dissipating energy. The
governing relations, all one-dimensional (rectangular section, hydrostatic
pressure):

    mean velocity          V = q / y                              (continuity)
    Froude number          Fr = V / √(g·y)                        (Fr>1 supercritical)
    sequent depth          y2 = (y1/2)·(√(1 + 8·Fr1²) − 1)        (Bélanger, momentum)
    energy loss            ΔE = (y2 − y1)³ / (4·y1·y2)            (head dissipated)
    specific energy        E = y + V²/(2g)                        (cross-checks ΔE = E1 − E2)
    critical depth         y_c = (q²/g)^(1/3),  E_min = 1.5·y_c   (nose of the E–y curve)

The jump is classified by its approach Froude number after the USBR/Chow scheme
(undular < 1.7, weak < 2.5, oscillating < 4.5, steady < 9, strong ≥ 9). A jump is
physical only when the approach is supercritical; Fr1 ≤ 1 is reported as an
*anomaly* (the algebra still runs) rather than a validation error.

Deterministic, self-checking and fully transparent — the returned ``steps[]`` are
a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.hydraulics.hydraulic_jump import HydraulicJumpInput

VERSION = "0.1.0"
_M = "m"
_MS = "m/s"


def _classify(fr1: float) -> str:
    """USBR / Chow classification of a hydraulic jump by approach Froude number."""
    if fr1 <= 1.0:
        return "no jump (approach not supercritical)"
    if fr1 < 1.7:
        return "undular jump"
    if fr1 < 2.5:
        return "weak jump"
    if fr1 < 4.5:
        return "oscillating jump"
    if fr1 < 9.0:
        return "steady jump"
    return "strong jump"


def _classify_note(fr1: float) -> str:
    """State the USBR/Chow band the approach Froude number falls in."""
    if fr1 <= 1.0:
        return (
            f"Fr₁ = {fr1:.3f} ≤ 1, so no jump forms at all — the USBR/Chow "
            "classification needs a supercritical approach"
        )
    if fr1 < 1.7:
        return f"1 < Fr₁ = {fr1:.3f} < 1.7, so an undular jump (USBR/Chow)"
    if fr1 < 2.5:
        return f"1.7 ≤ Fr₁ = {fr1:.3f} < 2.5, so a weak jump (USBR/Chow)"
    if fr1 < 4.5:
        return f"2.5 ≤ Fr₁ = {fr1:.3f} < 4.5, so an oscillating jump (USBR/Chow)"
    if fr1 < 9.0:
        return f"4.5 ≤ Fr₁ = {fr1:.3f} < 9, so a steady jump (USBR/Chow)"
    return f"Fr₁ = {fr1:.3f} ≥ 9, so a strong jump (USBR/Chow)"


def run(model: HydraulicJumpInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — the upstream depth in the unit the exam gave it, converted
    # explicitly to the module's canonical metres.
    y1_converted = False
    if model.y1_unit == "mm":
        y1_m = model.y1 / 1000.0
        model = model.model_copy(update={"y1": y1_m})
        y1_converted = True
        steps.append(
            {
                "label": "Upstream depth in metres",
                "expression": r"y_1 = y_{1,mm} / 1000",
                "substituted": f"y₁ = {model.y1 * 1000:g} mm ÷ 1000 = {y1_m:g} m",
                "value": round(y1_m, 3),
                "unit": _M,
                "formula_id": "unit-depth-mm-m",
                "citation": standard_citation,
                "note": "The exam drawing gives the depth in mm; the calculation works in metres — the conversion is shown, not assumed.",
            }
        )

    y1, q, g = model.y1, model.q, model.g

    # 1. Upstream mean velocity (continuity, unit width).
    V1 = q / y1
    steps.append(
        {
            "label": "Upstream velocity (continuity)",
            "expression": r"V_1 = \dfrac{q}{y_1}",
            "substituted": f"V₁ = {q:g}/{y1:g} = {V1:.3f} {_MS}",
            "value": round(V1, 3),
            "unit": _MS,
            "formula_id": "jump_velocity",
            "citation": standard_citation,
        }
    )

    # 2. Upstream Froude number → flow regime (a jump needs Fr1 > 1).
    Fr1 = V1 / math.sqrt(g * y1)
    steps.append(
        {
            "label": "Upstream Froude number",
            "expression": r"Fr_1 = \dfrac{V_1}{\sqrt{g\,y_1}}",
            "substituted": f"Fr₁ = {V1:.3f}/√({g:g}·{y1:g}) = {Fr1:.3f} → {'supercritical' if Fr1 > 1 else 'not supercritical'}",
            "value": round(Fr1, 3),
            "unit": None,
            "formula_id": "jump_froude",
            "citation": standard_citation,
            "note": (
                f"Fr₁ = {Fr1:.3f} > 1, so the approach is supercritical — a jump can form"
                if Fr1 > 1
                else f"Fr₁ = {Fr1:.3f} ≤ 1, so the approach is not supercritical — "
                     "no jump forms and the run is an anomaly"
            ),
        }
    )
    checks.assert_true(
        "approach_supercritical",
        Fr1 > 1.0,
        "a hydraulic jump forms only from supercritical flow (Fr₁ > 1)",
    )

    # 3. Sequent (conjugate) depth — Bélanger's momentum equation.
    y2 = (y1 / 2.0) * (math.sqrt(1.0 + 8.0 * Fr1 * Fr1) - 1.0)
    steps.append(
        {
            "label": "Sequent depth (Bélanger momentum equation)",
            "expression": r"y_2 = \dfrac{y_1}{2}\left(\sqrt{1 + 8\,Fr_1^{2}} - 1\right)",
            "substituted": f"y₂ = ({y1:g}/2)·(√(1+8·{Fr1:.3f}²) − 1) = {y2:.3f} {_M}",
            "value": round(y2, 3),
            "unit": _M,
            "formula_id": "sequent_depth",
            "citation": standard_citation,
        }
    )
    checks.assert_true("sequent_depth_positive", y2 > 0.0, "sequent depth y₂ must be positive")

    # 4. Downstream velocity and Froude number (must be subcritical).
    V2 = q / y2
    Fr2 = V2 / math.sqrt(g * y2)
    steps.append(
        {
            "label": "Downstream velocity & Froude number",
            "expression": r"V_2 = \dfrac{q}{y_2},\quad Fr_2 = \dfrac{V_2}{\sqrt{g\,y_2}}",
            "substituted": (
                f"V₂ = {q:g}/{y2:.3f} = {V2:.3f} {_MS};  "
                f"Fr₂ = {V2:.3f}/√({g:g}·{y2:.3f}) = {Fr2:.3f} → {'subcritical' if Fr2 < 1 else 'not subcritical'}"
            ),
            "value": round(Fr2, 3),
            "unit": None,
            "formula_id": "jump_froude",
            "citation": standard_citation,
            "note": (
                f"Fr₂ = {Fr2:.3f} < 1, so the flow leaves subcritical, as a jump requires"
                if Fr2 < 1
                else f"Fr₂ = {Fr2:.3f} ≥ 1, so the flow does not leave subcritical — "
                     "the jump does not close (expected when Fr₁ ≤ 1)"
            ),
        }
    )
    checks.assert_true(
        "downstream_subcritical",
        Fr2 < 1.0 or Fr1 <= 1.0,
        "the flow leaving a jump must be subcritical (Fr₂ < 1)",
    )

    # 5. Specific energy each side (depth + velocity head).
    E1 = y1 + V1 * V1 / (2.0 * g)
    E2 = y2 + V2 * V2 / (2.0 * g)
    steps.append(
        {
            "label": "Specific energy upstream",
            "expression": r"E_1 = y_1 + \dfrac{V_1^{2}}{2g}",
            "substituted": f"E₁ = {y1:g} + {V1:.3f}²/(2·{g:g}) = {E1:.3f} {_M}",
            "value": round(E1, 3),
            "unit": _M,
            "formula_id": "specific_energy",
            "citation": standard_citation,
        }
    )
    steps.append(
        {
            "label": "Specific energy downstream",
            "expression": r"E_2 = y_2 + \dfrac{V_2^{2}}{2g}",
            "substituted": f"E₂ = {y2:.3f} + {V2:.3f}²/(2·{g:g}) = {E2:.3f} {_M}",
            "value": round(E2, 3),
            "unit": _M,
            "formula_id": "specific_energy",
            "citation": standard_citation,
        }
    )

    # 6. Energy dissipated in the jump — closed form, cross-checked against E1 − E2.
    dE = (y2 - y1) ** 3 / (4.0 * y1 * y2)
    steps.append(
        {
            "label": "Energy loss across the jump",
            "expression": r"\Delta E = \dfrac{(y_2 - y_1)^{3}}{4\,y_1\,y_2}",
            "substituted": (
                f"ΔE = ({y2:.3f} − {y1:g})³/(4·{y1:g}·{y2:.3f}) = {dE:.3f} {_M}  "
                f"(check E₁ − E₂ = {E1 - E2:.3f} {_M})"
            ),
            "value": round(dE, 3),
            "unit": _M,
            "formula_id": "energy_loss",
            "citation": standard_citation,
        }
    )
    checks.assert_true("energy_loss_non_negative", dE >= -1e-9, "energy loss ΔE cannot be negative")
    checks.assert_true(
        "energy_balance",
        abs(dE - (E1 - E2)) < 1.0e-3 or Fr1 <= 1.0,
        "the closed-form ΔE must equal the specific-energy drop E₁ − E₂",
    )

    # 7. Critical depth and minimum specific energy (the nose of the E–y curve).
    yc = (q * q / g) ** (1.0 / 3.0)
    E_min = 1.5 * yc
    steps.append(
        {
            "label": "Critical depth & minimum specific energy",
            "expression": r"y_c = \left(\dfrac{q^{2}}{g}\right)^{1/3},\quad E_{\min} = \tfrac{3}{2}\,y_c",
            "substituted": (
                f"y_c = ({q:g}²/{g:g})^(1/3) = {yc:.3f} {_M};  "
                f"E_min = 1.5·{yc:.3f} = {E_min:.3f} {_M}"
            ),
            "value": round(yc, 3),
            "unit": _M,
            "formula_id": "critical_depth",
            "citation": standard_citation,
        }
    )
    # y1 < yc < y2: the jump straddles critical depth (supercritical → subcritical).
    checks.assert_true(
        "straddles_critical",
        y1 <= yc <= y2 or Fr1 <= 1.0,
        "a jump goes from below critical depth (y₁ < y_c) to above it (y₂ > y_c)",
    )

    # 8. Jump classification (USBR / Chow) and relative measures.
    jump_type = _classify(Fr1)
    height = y2 - y1
    efficiency = E2 / E1 if E1 > 0 else 0.0
    steps.append(
        {
            "label": "Jump classification & height",
            "expression": r"\text{type}(Fr_1),\quad h_j = y_2 - y_1,\quad \eta = \dfrac{E_2}{E_1}",
            "substituted": (
                f"Fr₁ = {Fr1:.3f} → {jump_type};  height h_j = {height:.3f} {_M};  "
                f"efficiency E₂/E₁ = {efficiency:.3f}"
            ),
            "value": round(height, 3),
            "unit": _M,
            "formula_id": "jump_classification",
            "citation": standard_citation,
            "note": _classify_note(Fr1),
        }
    )

    # --- Specific-energy curve E(y) = y + q²/(2g y²) for the plot (the classic C). ---
    y_lo, y_hi = 0.9 * y1, 1.5 * y2
    N = 44
    curve = []
    for i in range(N + 1):
        yv = y_lo + (y_hi - y_lo) * i / N
        Ev = yv + q * q / (2.0 * g * yv * yv)
        curve.append({"depth": round(yv, 4), "energy": round(Ev, 4)})

    results = [
        {"key": "y2", "symbol": "y_2", "value": round(y2, 3), "unit": _M, "classification": "result"},
        {"key": "energy_loss", "symbol": "ΔE", "value": round(dE, 3), "unit": _M, "classification": "result"},
        {"key": "Fr1", "symbol": "Fr_1", "value": round(Fr1, 3), "unit": "", "classification": "result"},
        {"key": "V1", "symbol": "V_1", "value": round(V1, 3), "unit": _MS, "classification": "intermediate"},
        {"key": "Fr2", "symbol": "Fr_2", "value": round(Fr2, 3), "unit": "", "classification": "intermediate"},
        {"key": "critical_depth", "symbol": "y_c", "value": round(yc, 3), "unit": _M, "classification": "intermediate"},
    ]

    parameters = [
        {"symbol": "y_1", "name": "Upstream (supercritical) depth", "value": f"{y1:g}", "unit": _M, "role": "derived" if y1_converted else "given"},
        {"symbol": "q", "name": "Unit discharge", "value": f"{q:g}", "unit": "m²/s", "role": "given"},
        {"symbol": "g", "name": "Gravitational acceleration", "value": f"{g:g}", "unit": _MS + "²", "role": "given"},
        {"symbol": "V_1", "name": "Upstream velocity", "value": f"{V1:.3f}", "unit": _MS, "role": "derived"},
        {"symbol": "Fr_1", "name": "Upstream Froude number", "value": f"{Fr1:.3f}", "unit": "", "role": "derived"},
        {"symbol": "y_2", "name": "Sequent depth", "value": f"{y2:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "V_2", "name": "Downstream velocity", "value": f"{V2:.3f}", "unit": _MS, "role": "derived"},
        {"symbol": "Fr_2", "name": "Downstream Froude number", "value": f"{Fr2:.3f}", "unit": "", "role": "derived"},
        {"symbol": "E_1", "name": "Specific energy upstream", "value": f"{E1:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "E_2", "name": "Specific energy downstream", "value": f"{E2:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "ΔE", "name": "Energy dissipated", "value": f"{dE:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "y_c", "name": "Critical depth", "value": f"{yc:.3f}", "unit": _M, "role": "derived"},
    ]

    plot = {
        "kind": "hydraulic_jump",
        "format": "svg",
        "storage_path": None,
        "depth_unit": _M,
        "energy_unit": _M,
        "discharge": round(q, 4),
        "critical": {"depth": round(yc, 4), "energy": round(E_min, 4)},
        "upstream": {"depth": round(y1, 4), "energy": round(E1, 4), "froude": round(Fr1, 4), "label": "supercritical"},
        "downstream": {"depth": round(y2, 4), "energy": round(E2, 4), "froude": round(Fr2, 4), "label": "subcritical"},
        "energy_loss": round(dE, 4),
        "jump_type": jump_type,
        "curve": curve,
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Wide rectangular channel — the flow is treated per unit width (unit discharge q), so V = q/y.",
            "Momentum is conserved across the jump with hydrostatic pressure and negligible boundary friction over its short length (Bélanger).",
            "Steady flow; the channel bed is horizontal or nearly so over the length of the jump.",
            "Energy is NOT conserved — the jump dissipates head ΔE; that loss is what the jump computes.",
        ],
        "limitations": [
            "Sequent depths only — this locates the jump's before/after depths and its energy loss, not its length or the roller profile (use Chow's length-of-jump chart separately).",
            "Rectangular section; trapezoidal or circular jumps need the full momentum function M(y).",
            "Fr₁ ≤ 1 is unphysical for a jump and is flagged as an anomaly rather than a result.",
        ],
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.hydraulic_jump",
            module_version=VERSION,
            formula_id="sequent_depth",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.hydraulic_jump",
        version=VERSION,
        domain="hydraulics",
        schema=HydraulicJumpInput,
        fn=run,
        output_keys=["y2", "energy_loss", "Fr1", "V1", "Fr2", "critical_depth"],
        formula_ids=[
            "jump_velocity",
            "jump_froude",
            "sequent_depth",
            "specific_energy",
            "energy_loss",
            "critical_depth",
            "jump_classification",
        ],
    )
)
