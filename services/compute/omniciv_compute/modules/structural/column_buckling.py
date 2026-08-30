"""struct.column_buckling — elastic critical (Euler) buckling load of an axially
loaded column (Euler theory; slenderness / effective length per BS EN 1993-1-1).

An ideal, initially-straight, pin-ended column carrying an axial load buckles
elastically when the load reaches the Euler critical value. For other end
restraints the effective length K·L captures the buckled half-wavelength:

    effective length:   L_e  = K·L                 (K: 1.0 / 0.5 / 0.7 / 2.0)
    radius of gyration: r    = √(I / A)
    slenderness:        λ    = L_e / r
    critical load:      P_cr = π²·E·I / L_e²
    critical stress:    σ_cr = P_cr / A = π²·E / λ²

With E in GPa (= kN/mm²), I in mm⁴ and L_e in mm, P_cr comes out directly in kN;
σ_cr follows in MPa. When a yield strength f_y is supplied the module also finds
the limiting slenderness λ₁ = π·√(E/f_y) and reports whether the column is slender
enough for elastic buckling to govern (σ_cr ≤ f_y) — otherwise Euler over-predicts
the capacity and the result is flagged rather than reported as a real strength.

Deterministic, self-checking and fully transparent — the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.structural.column_buckling import ColumnBucklingInput

VERSION = "0.1.0"
_MM = "mm"
_MM4 = "mm⁴"
_MPA = "MPa"
_KN = "kN"

# End restraint → theoretical effective-length factor K and a human label.
_K_FACTOR: dict[str, float] = {
    "pinned_pinned": 1.0,
    "fixed_fixed": 0.5,
    "fixed_pinned": 0.7,
    "fixed_free": 2.0,
}
_END_LABEL: dict[str, str] = {
    "pinned_pinned": "pinned–pinned",
    "fixed_fixed": "fixed–fixed",
    "fixed_pinned": "fixed–pinned",
    "fixed_free": "fixed–free (cantilever)",
}


def run(model: ColumnBucklingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    E_gpa, I, A, L = model.E, model.I, model.A, model.L
    K = _K_FACTOR[model.end_condition]
    E_mpa = E_gpa * 1000.0  # GPa → MPa (= N/mm²)
    pi2 = math.pi * math.pi

    # 1. Effective length from the end restraints.
    L_e = K * L
    steps.append(
        {
            "label": "Effective length",
            "expression": r"L_e = K\,L",
            "substituted": f"L_e = {K:g}·{L:g} = {L_e:.1f} {_MM}  ({_END_LABEL[model.end_condition]}, K = {K:g})",
            "value": round(L_e, 1),
            "unit": _MM,
            "formula_id": "effective_length",
            "citation": standard_citation,
        }
    )
    checks.assert_true("effective_length_positive", L_e > 0.0, "effective length must be positive")

    # 2. Radius of gyration of the section.
    r = math.sqrt(I / A)
    steps.append(
        {
            "label": "Radius of gyration",
            "expression": r"r = \sqrt{\dfrac{I}{A}}",
            "substituted": f"r = √({I:g}/{A:g}) = {r:.3f} {_MM}",
            "value": round(r, 3),
            "unit": _MM,
            "formula_id": "radius_of_gyration",
            "citation": standard_citation,
        }
    )
    checks.assert_true("radius_positive", r > 0.0, "radius of gyration must be positive")

    # 3. Slenderness ratio.
    lam = L_e / r
    steps.append(
        {
            "label": "Slenderness ratio",
            "expression": r"\lambda = \dfrac{L_e}{r}",
            "substituted": f"λ = {L_e:.1f}/{r:.3f} = {lam:.2f}",
            "value": round(lam, 2),
            "unit": None,
            "formula_id": "slenderness",
            "citation": standard_citation,
        }
    )

    # 4. Euler critical load.  E in GPa (= kN/mm²), I in mm⁴, L_e in mm → P_cr in kN.
    P_cr = pi2 * E_gpa * I / (L_e * L_e)
    steps.append(
        {
            "label": "Euler critical buckling load",
            "expression": r"P_{cr} = \dfrac{\pi^2\,E\,I}{L_e^2}",
            "substituted": f"P_cr = π²·{E_gpa:g}·{I:g}/{L_e:.1f}² = {P_cr:.2f} {_KN}",
            "value": round(P_cr, 2),
            "unit": _KN,
            "formula_id": "critical_load",
            "citation": standard_citation,
        }
    )
    checks.non_negative("critical_load_positive", P_cr, "P_cr")

    # 5. Critical (Euler) stress from the load over the area.
    sigma_cr = P_cr * 1000.0 / A  # kN → N over mm² = MPa
    steps.append(
        {
            "label": "Critical (Euler) stress",
            "expression": r"\sigma_{cr} = \dfrac{P_{cr}}{A}",
            "substituted": f"σ_cr = {P_cr:.2f}×10³/{A:g} = {sigma_cr:.2f} {_MPA}",
            "value": round(sigma_cr, 2),
            "unit": _MPA,
            "formula_id": "critical_stress",
            "citation": standard_citation,
        }
    )

    # 6. Independent cross-check of the critical stress via the slenderness form.
    sigma_cr_lambda = pi2 * E_mpa / (lam * lam)
    steps.append(
        {
            "label": "Critical stress — cross-check via slenderness",
            "expression": r"\sigma_{cr} = \dfrac{\pi^2 E}{\lambda^2}",
            "substituted": f"σ_cr = π²·{E_mpa:g}/{lam:.2f}² = {sigma_cr_lambda:.2f} {_MPA}  (agrees with P_cr/A)",
            "value": round(sigma_cr_lambda, 2),
            "unit": _MPA,
            "formula_id": "critical_stress",
            "citation": standard_citation,
        }
    )
    checks.assert_true(
        "critical_stress_consistent",
        math.isclose(sigma_cr, sigma_cr_lambda, rel_tol=1e-6),
        "the two routes to σ_cr (P_cr/A and π²E/λ²) must agree",
    )

    # 7. Slenderness classification against yield, when f_y is given. Euler elastic
    #    buckling is only valid while σ_cr ≤ f_y (λ ≥ the limiting slenderness λ₁).
    lambda_1: float | None = None
    elastic: bool | None = None
    if model.yield_strength is not None:
        f_y = model.yield_strength
        lambda_1 = math.pi * math.sqrt(E_mpa / f_y)
        elastic = sigma_cr <= f_y
        steps.append(
            {
                "label": "Limiting slenderness & buckling mode",
                "expression": r"\lambda_1 = \pi\sqrt{\dfrac{E}{f_y}}",
                "substituted": (
                    f"λ₁ = π·√({E_mpa:g}/{f_y:g}) = {lambda_1:.2f};  "
                    f"λ = {lam:.2f} {'≥' if lam >= lambda_1 else '<'} λ₁ → "
                    f"{'slender: elastic (Euler) buckling governs' if elastic else 'short/intermediate: yields before Euler — σ_cr over-predicts'}"
                ),
                "value": round(lambda_1, 2),
                "unit": None,
                "formula_id": "limiting_slenderness",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "euler_elastic_valid",
            bool(elastic),
            (
                f"σ_cr = {sigma_cr:.1f} MPa ≤ f_y = {f_y:g} MPa — elastic buckling governs"
                if elastic
                else f"σ_cr = {sigma_cr:.1f} MPa exceeds f_y = {f_y:g} MPa — the column squashes/yields first; Euler over-predicts its capacity"
            ),
        )

    results = [
        {"key": "P_cr", "symbol": "P_{cr}", "value": round(P_cr, 2), "unit": _KN, "classification": "result"},
        {"key": "sigma_cr", "symbol": r"\sigma_{cr}", "value": round(sigma_cr, 2), "unit": _MPA, "classification": "result"},
        {"key": "lambda", "symbol": r"\lambda", "value": round(lam, 2), "unit": "", "classification": "result"},
        {"key": "L_e", "symbol": "L_e", "value": round(L_e, 1), "unit": _MM, "classification": "intermediate"},
        {"key": "r", "symbol": "r", "value": round(r, 3), "unit": _MM, "classification": "intermediate"},
    ]

    parameters = [
        {"symbol": "E", "name": "Modulus of elasticity", "value": f"{E_gpa:g}", "unit": "GPa", "role": "given"},
        {"symbol": "I", "name": "Second moment of area (buckling axis)", "value": f"{I:g}", "unit": _MM4, "role": "given"},
        {"symbol": "A", "name": "Cross-sectional area", "value": f"{A:g}", "unit": "mm²", "role": "given"},
        {"symbol": "L", "name": "Unbraced length", "value": f"{L:g}", "unit": _MM, "role": "given"},
        {"symbol": "K", "name": f"Effective-length factor ({_END_LABEL[model.end_condition]})", "value": f"{K:g}", "unit": "", "role": "given"},
        {"symbol": "L_e", "name": "Effective length", "value": f"{L_e:.1f}", "unit": _MM, "role": "derived"},
        {"symbol": "r", "name": "Radius of gyration", "value": f"{r:.3f}", "unit": _MM, "role": "derived"},
        {"symbol": r"\lambda", "name": "Slenderness ratio", "value": f"{lam:.2f}", "unit": "", "role": "derived"},
        {"symbol": "P_{cr}", "name": "Euler critical load", "value": f"{P_cr:.2f}", "unit": _KN, "role": "derived"},
        {"symbol": r"\sigma_{cr}", "name": "Critical stress", "value": f"{sigma_cr:.2f}", "unit": _MPA, "role": "derived"},
    ]
    if model.yield_strength is not None:
        parameters.append({"symbol": "f_y", "name": "Yield strength", "value": f"{model.yield_strength:g}", "unit": _MPA, "role": "given"})
        parameters.append({"symbol": r"\lambda_1", "name": "Limiting slenderness", "value": f"{lambda_1:.2f}", "unit": "", "role": "derived"})

    limitations = [
        "elastic Euler theory: an ideal, initially-straight, concentrically-loaded prismatic column with no imperfections or residual stresses",
        "no material yielding is modelled — a real design curve (e.g. EC3 buckling curves) reduces this capacity for imperfections",
        "the minor-axis I must be used unless the column is braced about that axis",
    ]
    if elastic is False:
        limitations.insert(
            0,
            "σ_cr exceeds the yield strength — this is a short/intermediate column that yields before it buckles elastically; the Euler load is not attainable",
        )

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "ideal Euler column: initially straight, prismatic, axially and concentrically loaded",
            "linear-elastic material up to buckling (no yielding, no residual stresses)",
            "effective length from the theoretical K for the stated end restraints",
            "buckling about the axis of the supplied second moment of area I",
        ],
        "limitations": limitations,
        "steps": steps,
        # No diagram for this module — the worked derivation of L_e, r, λ, P_cr and
        # σ_cr in `steps[]` carries every number; a slenderness curve is a later add.
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.column_buckling",
            module_version=VERSION,
            formula_id="critical_load",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.column_buckling",
        version=VERSION,
        domain="structural",
        schema=ColumnBucklingInput,
        fn=run,
        output_keys=["P_cr", "sigma_cr", "lambda", "L_e", "r"],
        formula_ids=[
            "effective_length",
            "radius_of_gyration",
            "slenderness",
            "critical_load",
            "critical_stress",
            "limiting_slenderness",
        ],
    )
)
