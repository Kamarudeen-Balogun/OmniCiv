"""geotech.direct_shear — direct shear box test (BS 1377-7 / ASTM D3080).

Entered as **raw bench readings** — the applied normal load and the peak
proving-ring reading for each specimen, plus the box size and ring calibration.
The engine reduces these to stresses (showing every step), then fits the
Mohr–Coulomb failure envelope and reports the effective friction angle and the
cohesion intercept:

    shear-box area:   A = L²                         (square split box)
    normal stress:    σₙ = N / A                      (normal load over area)
    shear force:      F  = R · C                      (ring reading × calibration)
    shear stress:     τ  = F / A                      (shear force over area)

    failure envelope (least squares):   τ = c′ + σₙ·tan φ′   ≡   τ = m·σₙ + b
    friction angle:   φ′ = arctan(m)          (m = slope of the fitted line)
    cohesion:         c′ = b                   (τ-intercept at σₙ = 0)
    goodness of fit:  R² = 1 − SS_res / SS_tot

Deterministic, self-checking and fully transparent — the returned `steps[]` are
a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.geotechnical.direct_shear import DirectShearInput

VERSION = "0.2.0"
_KPA = "kPa"
_DEG = "°"
_MM2 = "mm²"
_N = "N"


def run(model: DirectShearInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — the box side and the normal loads in the units the exam gave
    # them, converted explicitly to the module's canonical mm / N.
    box_converted = model.box_side_unit == "m"
    load_converted = model.normal_load_unit == "kN"
    if box_converted:
        L_mm, box_note = length_to_mm(model.box_side, "m")
        model = model.model_copy(update={"box_side": L_mm})
        steps.append(
            {
                "label": "Shear-box side in millimetres",
                "expression": r"L = L_m \times 1000",
                "substituted": box_note,
                "value": round(L_mm, 3),
                "unit": "mm",
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam gives the box side in m while the bench works in mm — converted here, not assumed.",
            }
        )
    if load_converted:
        # No kN→N converter exists in derivations (converters target the
        # canonical kN); 1 kN = 1000 N, stated in the step.
        new_specimens = []
        load_notes = []
        for sp in model.specimens:
            load_n = sp.normal_load * 1000.0
            new_specimens.append(sp.model_copy(update={"normal_load": load_n}))
            load_notes.append(f"{sp.normal_load:g} kN × 1000 = {load_n:g} N")
        model = model.model_copy(update={"specimens": new_specimens})
        steps.append(
            {
                "label": "Normal loads in newtons",
                "expression": r"N = N_{kN} \times 1000",
                "substituted": "; ".join(load_notes),
                "value": round(model.specimens[0].normal_load, 3),
                "unit": _N,
                "formula_id": "unit-force-kn-n",
                "citation": standard_citation,
                "note": "The exam gives the normal loads in kN while the bench works in N (1 kN = 1000 N) — converted here, not assumed.",
            }
        )

    L = model.box_side          # mm
    C = model.proving_ring      # N per division

    # 1. Shear-box plan area A = L² (square box). Loads act over this area.
    area = L * L  # mm²
    steps.append(
        {
            "label": "Shear-box plan area",
            "expression": r"A = L^2",
            "substituted": f"A = ({L:g})^2 = {area:.1f} {_MM2}",
            "value": round(area, 1),
            "unit": _MM2,
            "formula_id": "shear_box_area",
            "citation": standard_citation,
            "note": "original box area — no correction for the reduced contact area at large "
                    "displacement; τ is understated at large Δ",
        }
    )
    checks.assert_true("area_positive", area > 0.0, "shear-box area must be positive")

    # 2. Reduce each specimen's raw readings to (σₙ, τ). 1 N/mm² = 1000 kPa.
    sigma: list[float] = []
    tau: list[float] = []
    for i, sp in enumerate(model.specimens, start=1):
        N = sp.normal_load          # N
        R = sp.shear_ring_reading   # divisions

        sig = N / area * 1000.0     # N/mm² → kPa
        steps.append(
            {
                "label": f"Specimen {i}: normal stress",
                "expression": r"\sigma_n = \dfrac{N}{A}",
                "substituted": f"σₙ = {N:g} / {area:.1f} = {sig / 1000.0:.5g} N/mm² = {sig:.2f} {_KPA}",
                "value": round(sig, 2),
                "unit": _KPA,
                "formula_id": "normal_stress_from_load",
                "citation": standard_citation,
            }
        )

        force = R * C               # N
        steps.append(
            {
                "label": f"Specimen {i}: shear force at failure",
                "expression": r"F = R\,C",
                "substituted": f"F = {R:g} × {C:g} = {force:.2f} {_N}",
                "value": round(force, 2),
                "unit": _N,
                "formula_id": "shear_force_proving_ring",
                "citation": standard_citation,
            }
        )

        t = force / area * 1000.0   # N/mm² → kPa
        steps.append(
            {
                "label": f"Specimen {i}: peak shear stress",
                "expression": r"\tau = \dfrac{F}{A}",
                "substituted": f"τ = {force:.2f} / {area:.1f} = {t / 1000.0:.5g} N/mm² = {t:.2f} {_KPA}",
                "value": round(t, 2),
                "unit": _KPA,
                "formula_id": "shear_stress_from_force",
                "citation": standard_citation,
            }
        )

        sigma.append(sig)
        tau.append(t)

    # 3. Failure envelope — least-squares straight line τ = m·σ + b.
    m, b = (float(x) for x in np.polyfit(np.array(sigma), np.array(tau), 1))
    steps.append(
        {
            "label": "Fit the Mohr–Coulomb failure envelope (least squares)",
            "expression": r"\tau = m\,\sigma_n + b",
            "substituted": f"fit over {len(sigma)} specimens → m = {m:.5f}, b = {b:.3f} {_KPA}",
            "value": None,
            "unit": None,
            "formula_id": "coulomb_envelope",
            "citation": standard_citation,
        }
    )
    checks.assert_true("slope_positive", m > 0.0, "envelope slope tan φ′ must be > 0")

    # 4. Effective friction angle from the slope.
    phi = math.degrees(math.atan(m))
    steps.append(
        {
            "label": "Effective angle of shearing resistance",
            "expression": r"\varphi' = \arctan(m)",
            "substituted": f"φ′ = arctan({m:.5f}) = {phi:.2f} {_DEG}",
            "value": round(phi, 2),
            "unit": _DEG,
            "formula_id": "friction_angle",
            "citation": standard_citation,
        }
    )
    checks.in_range("phi_physical", phi, 0.0, 60.0, "φ′ (typical soils 0–60°)")

    # 5. Cohesion intercept (τ at σₙ = 0).
    c = b
    steps.append(
        {
            "label": "Cohesion intercept",
            "expression": r"c' = b = \tau\big|_{\sigma_n = 0}",
            "substituted": f"c' = {c:.3f} {_KPA}",
            "value": round(c, 3),
            "unit": _KPA,
            "formula_id": "cohesion_intercept",
            "citation": standard_citation,
            "note": (f"c' = {c:.3f} kPa is negative — a negative cohesion intercept has no physical meaning; "
                     "treat the soil as cohesionless (c′ = 0) and check the data"
                     if c < 0 else
                     f"c' = {c:.3f} kPa ≥ 0 — the fitted envelope meets the τ-axis above the origin, "
                     "so the soil carries a real cohesion intercept"),
        }
    )
    checks.assert_true("cohesion_non_negative", c > -1.0, "cohesion intercept should not be materially negative")

    # 6. Goodness of fit — how well the straight envelope explains the data.
    tau_hat = [m * s + b for s in sigma]
    tau_mean = sum(tau) / len(tau)
    ss_res = sum((t - th) ** 2 for t, th in zip(tau, tau_hat))
    ss_tot = sum((t - tau_mean) ** 2 for t in tau)
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 1.0
    steps.append(
        {
            "label": "Goodness of fit of the envelope",
            "expression": r"R^2 = 1 - \dfrac{\sum (\tau_i - \hat\tau_i)^2}{\sum (\tau_i - \bar\tau)^2}",
            "substituted": f"R² = 1 − {ss_res:.4f}/{ss_tot:.4f} = {r2:.4f}",
            "value": round(r2, 4),
            "unit": None,
            "formula_id": "coulomb_envelope",
            "citation": standard_citation,
            "note": (f"R² = {r2:.4f} ≥ 0.90 — the straight envelope explains the data well, so the linear fit stands"
                     if r2 >= 0.90 else
                     f"R² = {r2:.4f} < 0.90 — the straight envelope fits poorly; the strength may be non-linear "
                     "over this stress range, so treat φ′ and c′ with caution"),
        }
    )
    checks.in_range("fit_quality", r2, 0.90, 1.0001, "R² of the linear envelope (a poor fit suggests non-linearity)")

    results = [
        {"key": "phi", "symbol": r"\varphi'", "value": round(phi, 2), "unit": _DEG, "classification": "result"},
        {"key": "c", "symbol": "c'", "value": round(c, 3), "unit": _KPA, "classification": "result"},
        {"key": "R2", "symbol": "R^2", "value": round(r2, 4), "unit": "", "classification": "intermediate"},
    ]

    parameters = [
        {"symbol": "L", "name": "Shear-box side length", "value": f"{L:g}", "unit": "mm", "role": "derived" if box_converted else "given"},
        {"symbol": "C", "name": "Proving-ring calibration", "value": f"{C:g}", "unit": "N/div", "role": "given"},
        {"symbol": "N", "name": "Normal load (per specimen)",
         "value": ", ".join(f"{s.normal_load:g}" for s in model.specimens), "unit": _N, "role": "derived" if load_converted else "given"},
        {"symbol": "R", "name": "Proving-ring reading at failure (per specimen)",
         "value": ", ".join(f"{s.shear_ring_reading:g}" for s in model.specimens), "unit": "div", "role": "given"},
        {"symbol": "A", "name": "Shear-box plan area", "value": f"{area:.1f}", "unit": _MM2, "role": "derived"},
        {"symbol": r"\sigma_n", "name": "Normal stress (per specimen)",
         "value": ", ".join(f"{s:g}" for s in sigma), "unit": _KPA, "role": "derived"},
        {"symbol": r"\tau", "name": "Peak shear stress (per specimen)",
         "value": ", ".join(f"{t:g}" for t in tau), "unit": _KPA, "role": "derived"},
        {"symbol": "m", "name": "Envelope slope (tan φ′)", "value": f"{m:.5f}", "unit": "", "role": "derived"},
        {"symbol": r"\varphi'", "name": "Angle of shearing resistance", "value": f"{phi:.2f}", "unit": _DEG, "role": "derived"},
        {"symbol": "c'", "name": "Cohesion intercept", "value": f"{c:.3f}", "unit": _KPA, "role": "derived"},
        {"symbol": "R^2", "name": "Coefficient of determination", "value": f"{r2:.4f}", "unit": "", "role": "derived"},
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "square shear box, so the plan area A = L²",
            "linear proving-ring calibration (shear force F = R·C)",
            "peak (not residual) shear strength",
            "linear Mohr–Coulomb envelope over the tested stress range",
            "drained conditions (effective-stress parameters φ′, c′)",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "shear_envelope",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _KPA,
                "points": [{"sigma": round(s, 3), "tau": round(t, 3)} for s, t in zip(sigma, tau)],
                "fit": {"slope": m, "intercept": b},
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.direct_shear",
            module_version=VERSION,
            formula_id="coulomb_envelope",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.direct_shear",
        version=VERSION,
        domain="geotechnical",
        schema=DirectShearInput,
        fn=run,
        output_keys=["phi", "c", "R2"],
        formula_ids=[
            "shear_box_area",
            "normal_stress_from_load",
            "shear_force_proving_ring",
            "shear_stress_from_force",
            "coulomb_envelope",
            "friction_angle",
            "cohesion_intercept",
        ],
    )
)
