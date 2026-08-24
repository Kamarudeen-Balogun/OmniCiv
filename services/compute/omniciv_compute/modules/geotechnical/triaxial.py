"""geotech.triaxial — Mohr-Coulomb shear strength from consolidated triaxial tests.

Fits the modified failure envelope (Kf line) through the (s, t) stress points,
then derives the effective friction angle φ′ and cohesion c′.

    s = (σ₁ + σ₃) / 2        t = (σ₁ − σ₃) / 2
    t = a + s · tan(α)       (least-squares fit)
    φ′ = arcsin(tan α)       c′ = a / cos(φ′)

Deterministic, unit-safe, self-checking, and fully transparent: it returns a
`steps[]` Worked Calculation sufficient to reproduce φ′ and c′ by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.geotechnical.triaxial import TriaxialInput

VERSION = "0.1.0"
_WORK_UNIT = "kPa"


def run(model: TriaxialInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # 1. Convert every stress to a common unit (unit-safe) and build s, t points.
    s_vals, t_vals = [], []
    sigma3_list, sigma1_list = [], []
    for i, test in enumerate(model.tests):
        s3 = magnitude(quantity(test.sigma3.model_dump()), _WORK_UNIT)
        s1 = magnitude(quantity(test.sigma1_failure.model_dump()), _WORK_UNIT)
        checks.assert_true(f"sigma1_ge_sigma3[{i}]", s1 >= s3, f"σ₁ ≥ σ₃ (test {i + 1})")
        s = (s1 + s3) / 2.0
        t = (s1 - s3) / 2.0
        s_vals.append(s)
        t_vals.append(t)
        sigma3_list.append(s3)
        sigma1_list.append(s1)
        steps.append(
            {
                "label": f"Stress point (test {i + 1})",
                "expression": r"s = \dfrac{\sigma_1 + \sigma_3}{2}, \quad t = \dfrac{\sigma_1 - \sigma_3}{2}",
                "substituted": f"s = ({s1:g} + {s3:g})/2 = {s:g} kPa; "
                f"t = ({s1:g} − {s3:g})/2 = {t:g} kPa",
                "value": round(t, 3),
                "unit": _WORK_UNIT,
            }
        )

    # 2. Least-squares fit t = a + s·tan(α). Cast numpy scalars to native floats
    #    so results serialize cleanly to JSON in the API (np.float64 is not
    #    JSON-serializable by default) and compare cleanly in tests.
    slope, intercept = (float(x) for x in np.polyfit(np.array(s_vals), np.array(t_vals), 1))
    steps.append(
        {
            "label": "Failure envelope fit",
            "expression": r"t = a + s\,\tan\alpha",
            "substituted": f"least-squares fit over {len(s_vals)} points → "
            f"slope tan(α) = {slope:.4f}, intercept a = {intercept:.4f} kPa",
            "value": None,
            "unit": None,
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    checks.assert_true("slope_lt_1", abs(slope) < 1.0, "tan(α) must be < 1 for a real φ′")

    # 3. Friction angle φ′ = arcsin(tan α).
    phi = math.degrees(math.asin(max(-0.999999, min(0.999999, slope))))
    steps.append(
        {
            "label": "Effective friction angle",
            "expression": r"\varphi' = \arcsin(\tan\alpha)",
            "substituted": f"φ′ = arcsin({slope:.4f})",
            "value": round(phi, 2),
            "unit": "deg",
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    checks.in_range("phi_range", phi, 0.0, 90.0, "φ′")

    # 4. Cohesion c′ = a / cos(φ′).
    c = intercept / math.cos(math.radians(phi))
    steps.append(
        {
            "label": "Effective cohesion",
            "expression": r"c' = \dfrac{a}{\cos\varphi'}",
            "substituted": f"c′ = {intercept:.4f} / cos({phi:.2f}°)",
            "value": round(c, 2),
            "unit": _WORK_UNIT,
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    checks.non_negative("cohesion_non_negative", c, "c′")

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": [
            {"key": "phi_prime", "symbol": "φ′", "value": round(phi, 2), "unit": "deg", "classification": "result"},
            {"key": "c_prime", "symbol": "c′", "value": round(c, 2), "unit": _WORK_UNIT, "classification": "result"},
        ],
        # Nomenclature: declare every symbol used in the steps, with its meaning
        # and value, so the Worked Calculation reads like a proper hand calc.
        "parameters": [
            {"symbol": r"\sigma_3", "name": "Confining (cell) pressure",
             "value": ", ".join(f"{v:g}" for v in sigma3_list), "unit": _WORK_UNIT, "role": "given"},
            {"symbol": r"\sigma_1", "name": "Major principal stress at failure",
             "value": ", ".join(f"{v:g}" for v in sigma1_list), "unit": _WORK_UNIT, "role": "given"},
            {"symbol": "s", "name": "Mean stress, ½(σ₁+σ₃)",
             "value": ", ".join(f"{v:g}" for v in s_vals), "unit": _WORK_UNIT, "role": "derived"},
            {"symbol": "t", "name": "Max shear stress, ½(σ₁−σ₃)",
             "value": ", ".join(f"{v:g}" for v in t_vals), "unit": _WORK_UNIT, "role": "derived"},
            {"symbol": "a", "name": "Kf-line intercept",
             "value": f"{intercept:.2f}", "unit": _WORK_UNIT, "role": "derived"},
            {"symbol": r"\varphi'", "name": "Effective friction angle",
             "value": f"{phi:.2f}", "unit": "°", "role": "derived"},
            {"symbol": "c'", "name": "Effective cohesion",
             "value": f"{c:.2f}", "unit": _WORK_UNIT, "role": "derived"},
        ],
        "assumptions": [
            "drained (effective-stress) conditions" if model.drained else "undrained conditions",
            "saturated specimen",
            "linear Mohr-Coulomb failure envelope",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "mohr_circles",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _WORK_UNIT,
                "circles": [
                    {"sigma3": s3, "sigma1": s1, "label": f"Test {i + 1}"}
                    for i, (s3, s1) in enumerate(zip(sigma3_list, sigma1_list))
                ],
                "phi": round(phi, 2),
                "cohesion": round(c, 2),
                # Raw fit retained for full transparency / reproducibility.
                "spec": {
                    "points": [{"s": s, "t": t} for s, t in zip(s_vals, t_vals)],
                    "fit": {"slope": float(slope), "intercept": float(intercept)},
                },
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.triaxial",
            module_version=VERSION,
            formula_id="mohr_coulomb_shear",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.triaxial",
        version=VERSION,
        domain="geotechnical",
        schema=TriaxialInput,
        fn=run,
        output_keys=["phi_prime", "c_prime"],
        formula_ids=["mohr_coulomb_shear"],
    )
)
