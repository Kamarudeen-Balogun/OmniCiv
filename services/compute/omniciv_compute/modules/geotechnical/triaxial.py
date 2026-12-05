"""geotech.triaxial — CU triaxial with pore-pressure → total AND effective
Mohr-Coulomb shear strength, reduced from RAW bench readings.

The operator enters only what is measured at the bench; the engine derives every
intermediate as a worked step (docs/GUARDRAILS.md §4):

  A₀ = π·D₀²/4                              (initial area, from the diameter)
  εₐ = ΔL / L₀                              (axial strain at failure)
  A_c = A₀ / (1 − εₐ)                        (right-cylinder area correction)
  P  = R · C                                (axial/deviator force, from the ring)
  q  = P / A_c                              (deviator stress; ×1000 → kPa)
  σ₁ = σ₃ + q                               (major principal, total)
  σ₃′ = σ₃ − u,  σ₁′ = σ₁ − u                (effective, Terzaghi)

then fits the modified failure envelope (Kf line) through the stress points in
BOTH total and effective stress space:

  s = (σ₁ + σ₃)/2     t = (σ₁ − σ₃)/2       (t is identical for total/effective)
  t = a + s·tan(α)    (least-squares)
  φ = arcsin(tan α)   c = a / cos(φ)

Effective φ′/c′ are the geotechnically meaningful strength parameters (headline);
the total-stress φ_cu/c_cu are also reported. Deterministic, self-checking, and
fully transparent. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.geotechnical.triaxial import TriaxialInput

VERSION = "0.2.0"
_U = "kPa"


def _fit(s_vals: list[float], t_vals: list[float]) -> tuple[float, float, float, float]:
    """Least-squares Kf line t = a + s·tan(α) → (slope, intercept, φ°, c)."""
    slope, intercept = (float(x) for x in np.polyfit(np.array(s_vals), np.array(t_vals), 1))
    phi = math.degrees(math.asin(max(-0.999999, min(0.999999, slope))))
    c = intercept / math.cos(math.radians(phi))
    return slope, intercept, phi, c


def run(model: TriaxialInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — specimen dimensions and stresses in the units the exam gave
    # them, converted explicitly to the module's canonical mm / kPa.
    size_converted = model.specimen_size_unit == "m"
    stress_converted = model.stress_unit == "MPa"
    if size_converted:
        D0_mm, d0_note = length_to_mm(model.initial_diameter, "m")
        L0_mm, l0_note = length_to_mm(model.initial_length, "m")
        new_specimens = []
        dL_notes = []
        for sp in model.specimens:
            dL_mm, dL_note = length_to_mm(sp.axial_deformation, "m")
            new_specimens.append(sp.model_copy(update={"axial_deformation": dL_mm}))
            dL_notes.append(dL_note)
        model = model.model_copy(update={
            "initial_diameter": D0_mm,
            "initial_length": L0_mm,
            "specimens": new_specimens,
        })
        steps.append(
            {
                "label": "Specimen dimensions in millimetres",
                "expression": r"L = L_m \times 1000",
                "substituted": f"D₀: {d0_note};  L₀: {l0_note};  ΔL: " + "; ".join(dL_notes),
                "value": round(D0_mm, 3),
                "unit": "mm",
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam gives the specimen dimensions in m while the bench works in mm — converted here, not assumed.",
            }
        )
    if stress_converted:
        new_specimens = []
        stress_notes = []
        for sp in model.specimens:
            s3_kpa = sp.cell_pressure * 1000.0
            u_kpa = sp.pore_pressure * 1000.0
            new_specimens.append(sp.model_copy(update={"cell_pressure": s3_kpa, "pore_pressure": u_kpa}))
            stress_notes.append(f"σ₃: {sp.cell_pressure:g} MPa × 1000 = {s3_kpa:g} kPa; u: {sp.pore_pressure:g} MPa × 1000 = {u_kpa:g} kPa")
        model = model.model_copy(update={"specimens": new_specimens})
        steps.append(
            {
                "label": "Cell and pore pressures in kPa",
                "expression": r"\sigma = \sigma_{MPa} \times 1000",
                "substituted": "; ".join(stress_notes),
                "value": round(model.specimens[0].cell_pressure, 3),
                "unit": _U,
                "formula_id": "unit-stress-mpa-kpa",
                "citation": standard_citation,
                "note": "The exam gives the pressures in MPa while the test works in kPa (1 MPa = 1000 kPa) — converted here, not assumed.",
            }
        )

    D0 = model.initial_diameter
    L0 = model.initial_length
    C = model.proving_ring

    # 1. Initial cross-sectional area from the specimen diameter (once).
    A0 = math.pi * D0**2 / 4.0
    steps.append(
        {
            "label": "Initial specimen area",
            "expression": r"A_0 = \dfrac{\pi D_0^2}{4}",
            "substituted": f"A₀ = π·({D0:g})²/4 = {A0:.2f} mm²",
            "value": round(A0, 2),
            "unit": "mm²",
            "formula_id": "specimen_initial_area",
            "citation": standard_citation,
        }
    )

    # 2. Per-specimen reduction: raw readings → total & effective stress points.
    s3_list, R_list, dL_list, u_list = [], [], [], []
    eps_list, Ac_list, P_list, q_list = [], [], [], []
    s1_list, s3p_list, s1p_list = [], [], []
    s_tot, t_tot, s_eff = [], [], []  # t is common to both (t' = t)

    for i, sp in enumerate(model.specimens):
        n = i + 1
        s3, R, dL, u = sp.cell_pressure, sp.ring_reading, sp.axial_deformation, sp.pore_pressure
        s3_list.append(s3)
        R_list.append(R)
        dL_list.append(dL)
        u_list.append(u)

        eps = dL / L0
        Ac = A0 / (1.0 - eps)
        P = R * C
        q = P / Ac * 1000.0  # N/mm² → kPa
        s1 = s3 + q
        s3p = s3 - u
        s1p = s1 - u
        eps_list.append(eps)
        Ac_list.append(Ac)
        P_list.append(P)
        q_list.append(q)
        s1_list.append(s1)
        s3p_list.append(s3p)
        s1p_list.append(s1p)

        s_tot.append((s1 + s3) / 2.0)
        t_tot.append((s1 - s3) / 2.0)
        s_eff.append((s1p + s3p) / 2.0)

        checks.assert_true(f"strain_valid[{i}]", 0.0 <= eps < 1.0, f"0 ≤ εₐ < 1 (specimen {n})")
        checks.assert_true(f"deviator_positive[{i}]", q > 0, f"deviator q > 0 (specimen {n})")
        checks.assert_true(f"eff_sigma3_positive[{i}]", s3p > 0, f"σ₃′ > 0 (specimen {n})")

        steps.append(
            {
                "label": f"Axial strain at failure (specimen {n})",
                "expression": r"\varepsilon_a = \dfrac{\Delta L}{L_0}",
                "substituted": f"εₐ = {dL:g}/{L0:g} = {eps:.4f} ({eps * 100:.2f} %)",
                "value": round(eps, 4),
                "unit": None,
                "formula_id": "axial_strain",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Corrected area (specimen {n})",
                "expression": r"A_c = \dfrac{A_0}{1 - \varepsilon_a}",
                "substituted": f"A_c = {A0:.2f}/(1 − {eps:.4f}) = {Ac:.2f} mm²",
                "value": round(Ac, 2),
                "unit": "mm²",
                "formula_id": "corrected_area",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Deviator force (specimen {n})",
                "expression": r"P = R\,C",
                "substituted": f"P = {R:g} × {C:g} = {P:.2f} N",
                "value": round(P, 2),
                "unit": "N",
                "formula_id": "deviator_force_proving_ring",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Deviator stress (specimen {n})",
                "expression": r"q = \dfrac{P}{A_c}",
                "substituted": f"q = {P:.2f}/{Ac:.2f} × 1000 = {q:.2f} kPa",
                "value": round(q, 2),
                "unit": _U,
                "formula_id": "deviator_stress",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Major principal stress (specimen {n})",
                "expression": r"\sigma_1 = \sigma_3 + q",
                "substituted": f"σ₁ = {s3:g} + {q:.2f} = {s1:.2f} kPa",
                "value": round(s1, 2),
                "unit": _U,
                "formula_id": "major_principal_stress",
                "citation": standard_citation,
            }
        )
        steps.append(
            {
                "label": f"Effective principal stresses (specimen {n})",
                "expression": r"\sigma_3' = \sigma_3 - u, \quad \sigma_1' = \sigma_1 - u",
                "substituted": f"σ₃′ = {s3:g} − {u:g} = {s3p:.2f} kPa;  "
                f"σ₁′ = {s1:.2f} − {u:g} = {s1p:.2f} kPa",
                "value": round(s3p, 2),
                "unit": _U,
                "formula_id": "effective_stress",
                "citation": standard_citation,
            }
        )

    # 3. Effective-stress envelope (the headline strength parameters).
    slope_e, a_e, phi_p, c_p = _fit(s_eff, t_tot)
    steps.append(
        {
            "label": "Effective failure envelope fit",
            "expression": r"t = a + s'\,\tan\alpha",
            "substituted": f"least-squares over {len(s_eff)} effective points → "
            f"slope tan(α) = {slope_e:.4f}, intercept a = {a_e:.4f} kPa",
            "value": None,
            "unit": None,
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    steps.append(
        {
            "label": "Effective friction angle",
            "expression": r"\varphi' = \arcsin(\tan\alpha)",
            "substituted": f"φ′ = arcsin({slope_e:.4f}) = {phi_p:.2f}°",
            "value": round(phi_p, 2),
            "unit": "deg",
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
            "note": "φ′ from effective stresses — valid for a saturated specimen (B ≈ 1)",
        }
    )
    steps.append(
        {
            "label": "Effective cohesion",
            "expression": r"c' = \dfrac{a}{\cos\varphi'}",
            "substituted": f"c′ = {a_e:.4f}/cos({phi_p:.2f}°) = {c_p:.2f} kPa",
            "value": round(c_p, 2),
            "unit": _U,
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    checks.assert_true("eff_slope_lt_1", abs(slope_e) < 1.0, "tan(α) < 1 for a real φ′")
    checks.in_range("phi_prime_range", phi_p, 0.0, 90.0, "φ′")
    checks.non_negative("c_prime_non_negative", c_p, "c′")

    # 4. Total-stress envelope (consolidated-undrained φ_cu, c_cu).
    slope_t, a_t, phi_cu, c_cu = _fit(s_tot, t_tot)
    steps.append(
        {
            "label": "Total-stress envelope fit",
            "expression": r"t = a + s\,\tan\alpha",
            "substituted": f"least-squares over {len(s_tot)} total points → "
            f"slope tan(α) = {slope_t:.4f}, intercept a = {a_t:.4f} kPa",
            "value": None,
            "unit": None,
            "formula_id": "mohr_coulomb_shear",
            "citation": standard_citation,
        }
    )
    _phi_cu_step = {
        "label": "Total (CU) friction angle",
        "expression": r"\varphi_{cu} = \arcsin(\tan\alpha)",
        "substituted": f"φ_cu = arcsin({slope_t:.4f}) = {phi_cu:.2f}°",
        "value": round(phi_cu, 2),
        "unit": "deg",
        "formula_id": "mohr_coulomb_shear",
        "citation": standard_citation,
    }
    if phi_cu > phi_p + 1e-6 and not all(u >= 0.0 for u in u_list):
        _phi_cu_step["note"] = (
            f"φ_cu ({phi_cu:.2f}°) exceeds φ′ ({phi_p:.2f}°) — consistent with negative "
            "failure pore pressure (dilatant behaviour); if the pore pressures were "
            "positive this would indicate a data error"
        )
    elif phi_cu > phi_p + 1e-6:
        _phi_cu_step["note"] = (
            f"φ_cu ({phi_cu:.2f}°) exceeds φ′ ({phi_p:.2f}°) with non-negative failure pore "
            "pressure — check the data: positive pore pressure should flatten the total "
            "envelope, so φ_cu should sit below φ′"
        )
    else:
        _phi_cu_step["note"] = (
            f"φ_cu ({phi_cu:.2f}°) sits at or below φ′ ({phi_p:.2f}°) — positive failure pore "
            "pressure flattens the total envelope, as expected"
        )
    steps.append(_phi_cu_step)
    _c_cu_step = {
        "label": "Total (CU) cohesion",
        "expression": r"c_{cu} = \dfrac{a}{\cos\varphi_{cu}}",
        "substituted": f"c_cu = {a_t:.4f}/cos({phi_cu:.2f}°) = {c_cu:.2f} kPa",
        "value": round(c_cu, 2),
        "unit": _U,
        "formula_id": "mohr_coulomb_shear",
        "citation": standard_citation,
    }
    if c_cu < 0.0 and not all(u >= 0.0 for u in u_list):
        _c_cu_step["note"] = (
            f"c_cu = {c_cu:.2f} kPa is negative — the fitted total envelope passes below the origin, "
            "consistent with negative failure pore pressure (dilatant behaviour); reported as fitted, not clamped to zero"
        )
    elif c_cu < 0.0:
        _c_cu_step["note"] = (
            f"c_cu = {c_cu:.2f} kPa is negative — the fitted total envelope passes below the origin; "
            "check the data, since a negative cohesion intercept has no physical meaning here"
        )
    steps.append(_c_cu_step)
    checks.in_range("phi_cu_range", phi_cu, 0.0, 90.0, "φ_cu")
    # φ_cu > φ′ is legitimate for a dilatant (overconsolidated) clay, where the
    # failure pore pressure is negative and grows more negative with confining
    # pressure, steepening the total-stress envelope. It is an error only when
    # the failure pore pressures are non-negative (normally consolidated clay:
    # positive u flattens the total envelope, so φ_cu must stay below φ′).
    # Likewise a negative fitted c_cu intercept is legitimate in the dilatant
    # case — the fitted total envelope passes below the origin when u_f varies
    # — so it is reported as fitted, not hard-failed.
    u_all_nonneg = all(u >= 0.0 for u in u_list)
    if c_cu < 0.0 and not u_all_nonneg:
        checks.assert_true(
            "c_cu_non_negative", True,
            f"c_cu = {c_cu:.2f} kPa (negative intercept fitted — consistent with negative "
            "failure pore pressure, dilatant behaviour; reported as fitted, not clamped)",
        )
    else:
        checks.non_negative("c_cu_non_negative", c_cu, "c_cu")
    if phi_cu > phi_p + 1e-6 and u_all_nonneg:
        checks.assert_true(
            "effective_ge_total_phi", False,
            f"φ_cu ({phi_cu:.2f}°) exceeds φ′ ({phi_p:.2f}°) with non-negative failure pore "
            "pressure — check the data (positive pore pressure should flatten the total envelope)",
        )
    else:
        checks.assert_true(
            "effective_ge_total_phi", True,
            (f"φ_cu ({phi_cu:.2f}°) exceeds φ′ ({phi_p:.2f}°) — consistent with negative "
             "failure pore pressure (dilatant behaviour); if the pore pressures were "
             "positive this would indicate a data error"
             if phi_cu > phi_p + 1e-6 else
             f"φ′ ({phi_p:.2f}°) ≥ φ_cu ({phi_cu:.2f}°) — positive failure pore pressure "
             "flattens the total envelope"),
        )

    def _join(xs: list[float], fmt: str = "g") -> str:
        return ", ".join(f"{v:{fmt}}" for v in xs)

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": [
            {"key": "phi_prime", "symbol": "φ′", "value": round(phi_p, 2), "unit": "deg", "classification": "result"},
            {"key": "c_prime", "symbol": "c′", "value": round(c_p, 2), "unit": _U, "classification": "result"},
            {"key": "phi_cu", "symbol": "φ_cu", "value": round(phi_cu, 2), "unit": "deg", "classification": "result"},
            {"key": "c_cu", "symbol": "c_cu", "value": round(c_cu, 2), "unit": _U, "classification": "result"},
        ],
        # Nomenclature: every symbol used in the steps, raw (given) then derived,
        # so the Worked Calculation reads like a proper hand calc.
        "parameters": [
            {"symbol": r"D_0", "name": "Initial specimen diameter", "value": f"{D0:g}", "unit": "mm", "role": "derived" if size_converted else "given"},
            {"symbol": r"L_0", "name": "Initial specimen length", "value": f"{L0:g}", "unit": "mm", "role": "derived" if size_converted else "given"},
            {"symbol": "C", "name": "Proving-ring calibration", "value": f"{C:g}", "unit": "N/div", "role": "given"},
            {"symbol": r"\sigma_3", "name": "Cell (confining) pressure — total",
             "value": _join(s3_list), "unit": _U, "role": "derived" if stress_converted else "given"},
            {"symbol": "R", "name": "Proving-ring reading at failure",
             "value": _join(R_list), "unit": "div", "role": "given"},
            {"symbol": r"\Delta L", "name": "Axial deformation at failure",
             "value": _join(dL_list), "unit": "mm", "role": "derived" if size_converted else "given"},
            {"symbol": "u", "name": "Pore-water pressure at failure",
             "value": _join(u_list), "unit": _U, "role": "derived" if stress_converted else "given"},
            {"symbol": r"A_0", "name": "Initial area, πD₀²/4", "value": f"{A0:.2f}", "unit": "mm²", "role": "derived"},
            {"symbol": r"\varepsilon_a", "name": "Axial strain at failure",
             "value": _join([e * 100 for e in eps_list], ".2f"), "unit": "%", "role": "derived"},
            {"symbol": r"A_c", "name": "Corrected area, A₀/(1−εₐ)",
             "value": _join(Ac_list, ".1f"), "unit": "mm²", "role": "derived"},
            {"symbol": "P", "name": "Deviator (axial) force, R·C",
             "value": _join(P_list, ".1f"), "unit": "N", "role": "derived"},
            {"symbol": "q", "name": "Deviator stress at failure, P/A_c",
             "value": _join(q_list, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": r"\sigma_1", "name": "Major principal stress — total, σ₃+q",
             "value": _join(s1_list, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": r"\sigma_3'", "name": "Minor principal stress — effective, σ₃−u",
             "value": _join(s3p_list, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": r"\sigma_1'", "name": "Major principal stress — effective, σ₁−u",
             "value": _join(s1p_list, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": "t", "name": "Max shear, ½(σ₁−σ₃)",
             "value": _join(t_tot, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": "s'", "name": "Effective mean stress, ½(σ₁′+σ₃′)",
             "value": _join(s_eff, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": "s", "name": "Total mean stress, ½(σ₁+σ₃)",
             "value": _join(s_tot, ".1f"), "unit": _U, "role": "derived"},
            {"symbol": r"\varphi'", "name": "Effective friction angle", "value": f"{phi_p:.2f}", "unit": "°", "role": "derived"},
            {"symbol": "c'", "name": "Effective cohesion", "value": f"{c_p:.2f}", "unit": _U, "role": "derived"},
            {"symbol": r"\varphi_{cu}", "name": "Total (CU) friction angle", "value": f"{phi_cu:.2f}", "unit": "°", "role": "derived"},
            {"symbol": "c_{cu}", "name": "Total (CU) cohesion", "value": f"{c_cu:.2f}", "unit": _U, "role": "derived"},
        ],
        "assumptions": [
            "consolidated-undrained (CU) shear with pore-pressure measurement",
            "saturated specimen (B ≈ 1)",
            "right-cylinder area correction, A_c = A₀/(1 − εₐ)",
            "linear Mohr-Coulomb failure envelope",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "mohr_circles",
                "format": "svg",
                "storage_path": None,
                "unit": _U,
                # Primary layer = EFFECTIVE stress (the headline φ′, c′).
                "circles": [
                    {"sigma3": s3p_list[i], "sigma1": s1p_list[i], "label": f"Test {i + 1}"}
                    for i in range(len(model.specimens))
                ],
                "phi": round(phi_p, 2),
                "cohesion": round(c_p, 2),
                "primary_label": "Effective (σ′)",
                # Secondary layer = TOTAL stress (φ_cu, c_cu).
                "total_circles": [
                    {"sigma3": s3_list[i], "sigma1": s1_list[i], "label": f"Test {i + 1}"}
                    for i in range(len(model.specimens))
                ],
                "phi_total": round(phi_cu, 2),
                "cohesion_total": round(c_cu, 2),
                "secondary_label": "Total (σ)",
                # Raw fits retained for full transparency / reproducibility.
                "spec": {
                    "effective_points": [{"s": s, "t": t} for s, t in zip(s_eff, t_tot)],
                    "total_points": [{"s": s, "t": t} for s, t in zip(s_tot, t_tot)],
                    "effective_fit": {"slope": slope_e, "intercept": a_e},
                    "total_fit": {"slope": slope_t, "intercept": a_t},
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
        output_keys=["phi_prime", "c_prime", "phi_cu", "c_cu"],
        formula_ids=[
            "specimen_initial_area",
            "axial_strain",
            "corrected_area",
            "deviator_force_proving_ring",
            "deviator_stress",
            "major_principal_stress",
            "effective_stress",
            "mohr_coulomb_shear",
        ],
    )
)
