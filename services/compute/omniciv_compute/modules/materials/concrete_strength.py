"""mat.concrete_strength — concrete compressive strength (BS EN 12390-3 / ASTM C39).

Entered as **raw failure loads** — the maximum load each cube or cylinder carried
in the compression machine — plus the specimen type. The engine reduces these to
strengths (showing every step), then forms the sample statistics and the
characteristic strength, and — when a class is specified — applies the BS EN 206
conformity criteria:

    area:            A = d²  (cube)   or   A = πD²/4  (cylinder)
    strength:        f_c,i = P_i / A                       (load over area)
    mean:            f_cm  = Σ f_c,i / n
    std deviation:   s     = √[ Σ(f_c,i − f_cm)² / (n−1) ]
    characteristic:  f_ck  = f_cm − k·s                    (k = 1.64 ⇒ 5% fractile)

    conformity (EN 206):   each consecutive group of 3 results (initial
                           production) or 15 results (continuous production)
                           must satisfy f_cm,group ≥ f_ck,spec + Δ
                           (Δ = 1.48·s if n≥15 else 4 MPa) — the worst group
                           governs; and f_ci,min ≥ f_ck,spec − 4 MPa

Deterministic, self-checking and fully transparent — the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, stress_to_mpa
from ...core.validation import Checks
from ...schemas.materials.concrete_strength import ConcreteSpecimen, ConcreteStrengthInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM2 = "mm²"
_MM = "mm"

# specimen type → (shape, nominal dimension in mm)
_GEOM: dict[str, tuple[str, float]] = {
    "cube_150": ("cube", 150.0),
    "cube_100": ("cube", 100.0),
    "cylinder_150x300": ("cylinder", 150.0),
}


def run(model: ConcreteStrengthInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — failure loads and the specified strength in the units the exam
    # gave them, converted explicitly to the module's canonical kN / MPa.
    load_alt = model.load_unit == "N"
    spec_alt = model.specified_strength is not None and model.specified_strength_unit == "kPa"
    if load_alt:
        converted = []
        notes = []
        for sp in model.specimens:
            v, note = force_to_kn(sp.failure_load, "N")
            converted.append(ConcreteSpecimen(failure_load=v))
            notes.append(note)
        model = model.model_copy(update={"specimens": converted})
        steps.append(
            {
                "label": "Failure loads in kN",
                "expression": r"P = P_{N} / 1000",
                "substituted": "; ".join(notes) + " kN",
                "value": round(converted[0].failure_load, 3),
                "unit": "kN",
                "formula_id": "unit-load-n-kn",
                "citation": standard_citation,
                "note": "The exam states the failure loads in N; the calculation works in kN — the conversion is shown, not assumed.",
            }
        )
    if spec_alt:
        v, note = stress_to_mpa(model.specified_strength, "kPa")  # type: ignore[arg-type]
        model = model.model_copy(update={"specified_strength": v})
        steps.append(
            {
                "label": "Specified strength in MPa",
                "expression": r"f_{ck} = f_{ck,kPa} / 1000",
                "substituted": note + " MPa",
                "value": round(v, 3),
                "unit": "MPa",
                "formula_id": "unit-stress-kpa-mpa",
                "citation": standard_citation,
                "note": "The specification states the strength in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
            }
        )

    shape, dim = _GEOM[model.specimen]
    k = model.fractile_k
    n = len(model.specimens)

    # 1. Cross-sectional area from the nominal specimen geometry.
    if shape == "cube":
        area = dim * dim
        steps.append(
            {
                "label": "Cross-sectional area",
                "expression": r"A = d^2",
                "substituted": f"A = ({dim:g})^2 = {area:.1f} {_MM2}",
                "value": round(area, 1),
                "unit": _MM2,
                "formula_id": "specimen_area",
                "citation": standard_citation,
                "note": "cube specimen — the loaded area is the square of the side",
            }
        )
    else:  # cylinder
        area = math.pi * dim * dim / 4.0
        steps.append(
            {
                "label": "Cross-sectional area",
                "expression": r"A = \dfrac{\pi D^2}{4}",
                "substituted": f"A = π·({dim:g})²/4 = {area:.1f} {_MM2}",
                "value": round(area, 1),
                "unit": _MM2,
                "formula_id": "specimen_area",
                "citation": standard_citation,
                "note": "cylinder specimen — the loaded area is the circular cross-section",
            }
        )
    checks.assert_true("area_positive", area > 0.0, "cross-sectional area must be positive")

    # 2. Reduce each specimen's failure load to a compressive strength.
    #    f_c [MPa = N/mm²] = P [kN] · 1000 / A [mm²].
    strengths: list[float] = []
    for i, sp in enumerate(model.specimens, start=1):
        P = sp.failure_load  # kN
        fc = P * 1000.0 / area  # MPa
        steps.append(
            {
                "label": f"Specimen {i}: compressive strength",
                "expression": r"f_{c,i} = \dfrac{P_i}{A}",
                "substituted": f"f_c = {P:g}×10³ / {area:.1f} = {fc:.2f} {_MPA}",
                "value": round(fc, 2),
                "unit": _MPA,
                "formula_id": "compressive_strength",
                "citation": standard_citation,
            }
        )
        strengths.append(fc)
    checks.assert_true("strengths_positive", all(f > 0 for f in strengths), "specimen strengths must be positive")

    # 3. Mean strength of the sample.
    f_cm = sum(strengths) / n
    steps.append(
        {
            "label": "Mean compressive strength",
            "expression": r"f_{cm} = \dfrac{1}{n}\sum_{i=1}^{n} f_{c,i}",
            "substituted": f"f_cm = ({' + '.join(f'{f:g}' for f in strengths)}) / {n} = {f_cm:.2f} {_MPA}",
            "value": round(f_cm, 2),
            "unit": _MPA,
            "formula_id": "mean_strength",
            "citation": standard_citation,
        }
    )

    f_ci_min = min(strengths)

    # 4. Sample standard deviation and the characteristic strength (needs ≥2 specimens).
    s: float | None = None
    f_ck_est: float | None = None
    if n >= 2:
        ss = sum((f - f_cm) ** 2 for f in strengths)
        s = math.sqrt(ss / (n - 1))
        steps.append(
            {
                "label": "Sample standard deviation",
                "expression": r"s = \sqrt{\dfrac{\sum (f_{c,i} - f_{cm})^2}{n - 1}}",
                "substituted": f"s = √({ss:.4f} / {n - 1}) = {s:.3f} {_MPA}",
                "value": round(s, 3),
                "unit": _MPA,
                "formula_id": "std_dev_strength",
                "citation": standard_citation,
            }
        )

        f_ck_est = f_cm - k * s
        steps.append(
            {
                "label": "Characteristic compressive strength (estimated)",
                "expression": r"f_{ck} = f_{cm} - k\,s",
                "substituted": f"f_ck = {f_cm:.2f} − {k:g}×{s:.3f} = {f_ck_est:.2f} {_MPA}",
                "value": round(f_ck_est, 2),
                "unit": _MPA,
                "formula_id": "characteristic_strength",
                "citation": standard_citation,
            }
        )
        checks.in_range("f_ck_physical", f_ck_est, 0.0, 200.0, "estimated f_ck (MPa)")
    else:
        steps.append(
            {
                "label": "Sample standard deviation — not computed",
                "expression": r"s = \sqrt{\dfrac{\sum (f_{c,i} - f_{cm})^2}{n - 1}}",
                "substituted": "only one specimen, so there is no spread to measure — sample statistics (s and the characteristic strength) need at least two specimens; the single strength is reported as a spot value",
                "value": None,
                "unit": None,
                "formula_id": "std_dev_strength",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "single_specimen",
            False,
            "only one specimen: reporting a spot strength; sample statistics need ≥2",
        )

    # 5. BS EN 206 conformity, when a specified characteristic strength is given.
    #    Criterion 1 is judged on the mean of EACH consecutive group of 3
    #    (initial production, n<15) or 15 (continuous production, n≥15) results —
    #    the worst (lowest-mean) group governs. A batch can pass on the
    #    whole-sample mean while one group fails, so the whole-sample mean is
    #    never the criterion-1 test. With fewer results than one group, the
    #    whole sample is the single group.
    conforms: bool | None = None
    if model.specified_strength is not None:
        f_ck_spec = model.specified_strength
        # Δ margin: continuous production (n≥15) uses 1.48·s; initial production uses 4 MPa.
        if n >= 15 and s is not None:
            margin = 1.48 * s
            margin_note = f"1.48×{s:.3f}"
            group_size = 15
            production = "continuous production"
        else:
            margin = 4.0
            margin_note = "4 (initial production, n<15)"
            group_size = 3
            production = "initial production"
        groups = [strengths[i:i + group_size] for i in range(max(1, n - group_size + 1))]
        group_means = [sum(g) / len(g) for g in groups]
        worst_mean = min(group_means)
        worst_i = group_means.index(worst_mean)
        crit1 = worst_mean >= f_ck_spec + margin
        steps.append(
            {
                "label": f"EN 206 criterion 1 — mean of each group of {group_size} consecutive results ({production})",
                "expression": r"f_{cm,group} \ge f_{ck} + \Delta \quad \text{(worst group governs)}",
                "substituted": (f"worst group (results {worst_i + 1}–{worst_i + len(groups[worst_i])}): "
                                f"mean {worst_mean:.2f} ≥ {f_ck_spec:g} + {margin_note} = {f_ck_spec + margin:.2f} "
                                f"→ {'OK' if crit1 else 'FAIL'}  ({len(groups)} group(s) of {group_size} checked; "
                                f"whole-sample mean {f_cm:.2f} is NOT the test)"),
                "value": round(worst_mean - (f_ck_spec + margin), 2),
                "unit": _MPA,
                "formula_id": "en206_criterion_mean",
                "citation": standard_citation,
                "note": (
                    f"n = {n} ≥ 15, so continuous production applies — the margin is 1.48·s = "
                    f"{margin:.2f} MPa and each group is 15 consecutive results"
                    if n >= 15 and s is not None
                    else f"n = {n} < 15, so initial production applies — the margin is a flat 4 MPa "
                    "and each group is 3 consecutive results"
                ),
            }
        )
        crit2 = f_ci_min >= f_ck_spec - 4.0
        steps.append(
            {
                "label": "EN 206 criterion 2 — any individual result",
                "expression": r"f_{ci,\min} \ge f_{ck} - 4",
                "substituted": f"{f_ci_min:.2f} ≥ {f_ck_spec:g} − 4 = {f_ck_spec - 4.0:.2f} → {'OK' if crit2 else 'FAIL'}",
                "value": round(f_ci_min - (f_ck_spec - 4.0), 2),
                "unit": _MPA,
                "formula_id": "en206_criterion_individual",
                "citation": standard_citation,
                "note": (
                    "criterion 1 and criterion 2 both pass, so the concrete CONFORMS to the "
                    f"specified f_ck = {f_ck_spec:g} MPa"
                    if crit1 and crit2
                    else (
                        "criterion 1 fails, so the concrete does NOT conform to the specified "
                        f"f_ck — the group mean is too low, even if individual results pass"
                        if not crit1
                        else "criterion 2 fails, so the concrete does NOT conform to the specified "
                        "f_ck — one individual result is too low, even if the group mean passes"
                    )
                ),
            }
        )
        conforms = bool(crit1 and crit2)
        checks.assert_true(
            "en206_conformity",
            conforms,
            f"concrete {'conforms to' if conforms else 'does NOT conform to'} the specified f_ck = {f_ck_spec:g} MPa",
        )

    results = [
        {"key": "f_cm", "symbol": "f_{cm}", "value": round(f_cm, 2), "unit": _MPA, "classification": "result"},
    ]
    if f_ck_est is not None:
        results.append(
            {"key": "f_ck_est", "symbol": "f_{ck}", "value": round(f_ck_est, 2), "unit": _MPA, "classification": "result"}
        )
    if s is not None:
        results.append({"key": "s", "symbol": "s", "value": round(s, 3), "unit": _MPA, "classification": "intermediate"})
    results.append(
        {"key": "f_ci_min", "symbol": "f_{ci,min}", "value": round(f_ci_min, 2), "unit": _MPA, "classification": "intermediate"}
    )

    parameters = [
        {"symbol": "type", "name": "Specimen type", "value": model.specimen, "unit": "", "role": "given"},
        {"symbol": "d", "name": "Nominal dimension", "value": f"{dim:g}", "unit": _MM, "role": "given"},
        {"symbol": "P", "name": "Failure load (per specimen)",
         "value": ", ".join(f"{sp.failure_load:g}" for sp in model.specimens), "unit": "kN", "role": "derived" if load_alt else "given"},
        {"symbol": "k", "name": "Lower-fractile factor", "value": f"{k:g}", "unit": "", "role": "given"},
        {"symbol": "A", "name": "Cross-sectional area", "value": f"{area:.1f}", "unit": _MM2, "role": "derived"},
        {"symbol": "f_{c,i}", "name": "Compressive strength (per specimen)",
         "value": ", ".join(f"{f:.2f}" for f in strengths), "unit": _MPA, "role": "derived"},
        {"symbol": "f_{cm}", "name": "Mean strength", "value": f"{f_cm:.2f}", "unit": _MPA, "role": "derived"},
    ]
    if s is not None:
        parameters.append({"symbol": "s", "name": "Standard deviation", "value": f"{s:.3f}", "unit": _MPA, "role": "derived"})
    if f_ck_est is not None:
        parameters.append(
            {"symbol": "f_{ck}", "name": "Characteristic strength (estimated)", "value": f"{f_ck_est:.2f}", "unit": _MPA, "role": "derived"}
        )
    if model.specified_strength is not None:
        parameters.append(
            {"symbol": "f_{ck,spec}", "name": "Specified characteristic strength", "value": f"{model.specified_strength:g}", "unit": _MPA, "role": "derived" if spec_alt else "given"}
        )

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "specimens cast and tested to the nominal size; area from the nominal dimension",
            "k = 1.64 gives the 5% lower fractile assuming a normal distribution of strengths (EN 1990)",
            "conformity by BS EN 206: criterion 1 judged on each consecutive group of 3 (initial production, n<15) "
            "or 15 (continuous, n≥15) results — worst group governs; margin 4 MPa (n<15) or 1.48·s (n≥15)",
            "no cube↔cylinder conversion — the specified strength must be for the tested specimen type",
            "loads are the maximum (failure) loads at the standard loading rate",
        ],
        "limitations": [
            "a statistical estimate from this sample — not a full production characteristic strength",
            "anomalous specimens should be investigated per the standard, not silently averaged",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "concrete_strength",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _MPA,
                "bars": [{"label": str(i), "strength": round(f, 2)} for i, f in enumerate(strengths, start=1)],
                "mean": round(f_cm, 2),
                "characteristic": round(f_ck_est, 2) if f_ck_est is not None else None,
                "target": model.specified_strength,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.concrete_strength",
            module_version=VERSION,
            formula_id="characteristic_strength",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.concrete_strength",
        version=VERSION,
        domain="materials",
        schema=ConcreteStrengthInput,
        fn=run,
        output_keys=["f_cm", "f_ck_est", "s", "f_ci_min"],
        formula_ids=[
            "specimen_area",
            "compressive_strength",
            "mean_strength",
            "std_dev_strength",
            "characteristic_strength",
            "en206_criterion_mean",
            "en206_criterion_individual",
        ],
    )
)
