"""mat.flexural_strength — flexural strength (modulus of rupture) of concrete
prisms (BS EN 12390-5 / ASTM C78 third-point loading; ASTM C293 centre-point).

Entered as **raw failure loads** — the maximum load each prism carried in the
flexure rig — plus the specimen geometry and the loading configuration. The
engine reduces these to a modulus of rupture (showing every step), then forms the
sample statistics and the characteristic value, and — when a minimum is specified
— reports whether the concrete clears it:

    section modulus:     Z    = b·d² / 6                      (elastic, rectangular)
    modulus of rupture:  f_r  = M / Z
        third-point:     M = F·L/6  ⇒  f_r =   F·L / (b·d²)
        centre-point:    M = F·L/4  ⇒  f_r = 3·F·L / (2·b·d²)
    mean:                f_rm = Σ f_r,i / n
    std deviation:       s    = √[ Σ(f_r,i − f_rm)² / (n−1) ]
    characteristic:      f_rk = f_rm − k·s                    (k = 1.64 ⇒ 5% fractile)

Deterministic, self-checking and fully transparent — the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, stress_to_mpa
from ...core.validation import Checks
from ...schemas.materials.flexural_strength import FlexuralSpecimen, FlexuralStrengthInput

VERSION = "0.1.0"
_MPA = "MPa"
_MM3 = "mm³"
_NMM = "N·mm"
_MM = "mm"

# loading configuration → (maximum-moment denominator, LaTeX + label for f_r)
#   third-point (four-point):  M = F·L/6  → f_r =   F·L/(b·d²)
#   centre-point (three-point):M = F·L/4  → f_r = 3·F·L/(2·b·d²)
_MOMENT_DENOM: dict[str, float] = {"third_point": 6.0, "centre_point": 4.0}
_FR_EXPR: dict[str, str] = {
    "third_point": r"f_r = \dfrac{M}{Z} = \dfrac{F\,L}{b\,d^2}",
    "centre_point": r"f_r = \dfrac{M}{Z} = \dfrac{3\,F\,L}{2\,b\,d^2}",
}
_LOADING_LABEL: dict[str, str] = {
    "third_point": "third-point (four-point) loading",
    "centre_point": "centre-point (three-point) loading",
}


def run(model: FlexuralStrengthInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # H13 — specimen dimensions, failure loads and the specified strength
    # in the units the exam gave them, converted explicitly to mm / kN / MPa.
    span_alt = model.span_unit == "m"
    width_alt = model.width_unit == "m"
    depth_alt = model.depth_unit == "m"
    load_alt = model.load_unit == "N"
    spec_alt = model.specified_strength is not None and model.specified_strength_unit == "kPa"
    _conv: dict = {}
    if span_alt:
        v, note = length_to_mm(model.span, "m")
        _conv["span"] = v
        steps.append(
            {
                "label": "Span in millimetres",
                "expression": r"L = L_{m} \times 1000",
                "substituted": note,
                "value": round(v, 3),
                "unit": _MM,
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam states the span in m; the calculation works in mm — the conversion is shown, not assumed.",
            }
        )
    if width_alt:
        v, note = length_to_mm(model.width, "m")
        _conv["width"] = v
        steps.append(
            {
                "label": "Specimen width in millimetres",
                "expression": r"b = b_{m} \times 1000",
                "substituted": note,
                "value": round(v, 3),
                "unit": _MM,
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam states the width in m; the calculation works in mm — the conversion is shown, not assumed.",
            }
        )
    if depth_alt:
        v, note = length_to_mm(model.depth, "m")
        _conv["depth"] = v
        steps.append(
            {
                "label": "Specimen depth in millimetres",
                "expression": r"d = d_{m} \times 1000",
                "substituted": note,
                "value": round(v, 3),
                "unit": _MM,
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam states the depth in m; the calculation works in mm — the conversion is shown, not assumed.",
            }
        )
    if load_alt:
        converted = []
        notes = []
        for sp in model.specimens:
            v, note = force_to_kn(sp.failure_load, "N")
            converted.append(FlexuralSpecimen(failure_load=v))
            notes.append(note)
        _conv["specimens"] = converted
        steps.append(
            {
                "label": "Failure loads in kN",
                "expression": r"F = F_{N} / 1000",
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
        _conv["specified_strength"] = v
        steps.append(
            {
                "label": "Specified strength in MPa",
                "expression": r"f_{r} = f_{r,kPa} / 1000",
                "substituted": note + " MPa",
                "value": round(v, 3),
                "unit": "MPa",
                "formula_id": "unit-stress-kpa-mpa",
                "citation": standard_citation,
                "note": "The specification states the strength in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
            }
        )
    if _conv:
        model = model.model_copy(update=_conv)

    b, d, L = model.width, model.depth, model.span
    k = model.fractile_k
    n = len(model.specimens)
    denom = _MOMENT_DENOM[model.loading]

    # 1. Elastic section modulus of the rectangular prism.
    Z = b * d * d / 6.0
    steps.append(
        {
            "label": "Elastic section modulus",
            "expression": r"Z = \dfrac{b\,d^2}{6}",
            "substituted": f"Z = ({b:g})·({d:g})²/6 = {Z:.2f} {_MM3}",
            "value": round(Z, 2),
            "unit": _MM3,
            "formula_id": "section_modulus",
            "citation": standard_citation,
        }
    )
    checks.assert_true("section_modulus_positive", Z > 0.0, "section modulus must be positive")

    # 2. Reduce each prism's failure load to a modulus of rupture f_r = M/Z.
    #    M [N·mm] = F [kN]·1000 · L [mm] / denom ; f_r [MPa = N/mm²] = M / Z.
    values: list[float] = []
    for i, sp in enumerate(model.specimens, start=1):
        F = sp.failure_load  # kN
        M = F * 1000.0 * L / denom  # N·mm
        fr = M / Z  # MPa
        _fr_step = {
            "label": f"Specimen {i}: modulus of rupture",
            "expression": _FR_EXPR[model.loading],
            "substituted": (
                f"M = {F:g}×10³·{L:g}/{denom:g} = {M:.0f} {_NMM};  "
                f"f_r = {M:.0f}/{Z:.2f} = {fr:.2f} {_MPA}"
            ),
            "value": round(fr, 2),
            "unit": _MPA,
            "formula_id": "modulus_of_rupture",
            "citation": standard_citation,
        }
        if model.loading == "third_point":
            _fr_step["note"] = (
                "f_r = FL/(bd²) — valid only if the fracture occurred within the middle third; "
                "a fracture outside the middle third invalidates this specimen "
                "(ASTM C78 / BS EN 12390-5)"
            )
        else:
            _fr_step["note"] = (
                "centre-point loading — the maximum moment is at midspan under the single "
                "central load, so f_r = 3FL/(2bd²); the fracture is expected at midspan"
            )
        steps.append(_fr_step)
        values.append(fr)
    checks.assert_true("mor_positive", all(v > 0 for v in values), "modulus of rupture must be positive")

    # 3. Mean modulus of rupture.
    f_rm = sum(values) / n
    steps.append(
        {
            "label": "Mean modulus of rupture",
            "expression": r"f_{rm} = \dfrac{1}{n}\sum_{i=1}^{n} f_{r,i}",
            "substituted": f"f_rm = ({' + '.join(f'{v:g}' for v in values)}) / {n} = {f_rm:.2f} {_MPA}",
            "value": round(f_rm, 2),
            "unit": _MPA,
            "formula_id": "mean_mor",
            "citation": standard_citation,
        }
    )

    f_r_min = min(values)

    # 4. Sample standard deviation and characteristic value (needs ≥2 specimens).
    s: float | None = None
    f_rk_est: float | None = None
    if n >= 2:
        ss = sum((v - f_rm) ** 2 for v in values)
        s = math.sqrt(ss / (n - 1))
        steps.append(
            {
                "label": "Sample standard deviation",
                "expression": r"s = \sqrt{\dfrac{\sum (f_{r,i} - f_{rm})^2}{n - 1}}",
                "substituted": f"s = √({ss:.4f} / {n - 1}) = {s:.3f} {_MPA}",
                "value": round(s, 3),
                "unit": _MPA,
                "formula_id": "std_dev_mor",
                "citation": standard_citation,
            }
        )

        f_rk_est = f_rm - k * s
        steps.append(
            {
                "label": "Characteristic modulus of rupture (estimated)",
                "expression": r"f_{rk} = f_{rm} - k\,s",
                "substituted": f"f_rk = {f_rm:.2f} − {k:g}×{s:.3f} = {f_rk_est:.2f} {_MPA}",
                "value": round(f_rk_est, 2),
                "unit": _MPA,
                "formula_id": "characteristic_mor",
                "citation": standard_citation,
            }
        )
        checks.in_range("f_rk_physical", f_rk_est, 0.0, 100.0, "estimated f_rk (MPa)")
    else:
        steps.append(
            {
                "label": "Sample standard deviation — not computed",
                "expression": r"s = \sqrt{\dfrac{\sum (f_{r,i} - f_{rm})^2}{n - 1}}",
                "substituted": "only one prism, so there is no spread to measure — sample statistics (s and the characteristic value) need at least two specimens; the single modulus of rupture is reported as a spot value",
                "value": None,
                "unit": None,
                "formula_id": "std_dev_mor",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "single_specimen",
            False,
            "only one prism: reporting a spot modulus of rupture; sample statistics need ≥2",
        )

    # 5. Acceptance against a specified minimum modulus of rupture, when given.
    meets: bool | None = None
    if model.specified_strength is not None:
        f_r_spec = model.specified_strength
        # Compare the characteristic estimate (or the single spot value) to the spec.
        governing = f_rk_est if f_rk_est is not None else f_r_min
        governing_label = "f_rk" if f_rk_est is not None else "f_r"
        meets = governing >= f_r_spec
        steps.append(
            {
                "label": "Acceptance — specified minimum modulus of rupture",
                "expression": r"f_{rk} \ge f_{r,spec}",
                "substituted": f"{governing_label} = {governing:.2f} ≥ {f_r_spec:g} → {'OK' if meets else 'FAIL'}",
                "value": round(governing - f_r_spec, 2),
                "unit": _MPA,
                "formula_id": "specified_check",
                "citation": standard_citation,
                "note": (
                    f"the characteristic estimate f_rk = {governing:.2f} MPa governs the check "
                    f"(n ≥ 2 specimens) — {'it clears' if meets else 'it falls short of'} the "
                    f"specified minimum {f_r_spec:g} MPa, so the concrete "
                    f"{'meets' if meets else 'does NOT meet'} the specification"
                    if f_rk_est is not None
                    else f"only one prism, so the spot value f_r = {governing:.2f} MPa governs the "
                    f"check — {'it clears' if meets else 'it falls short of'} the specified "
                    f"minimum {f_r_spec:g} MPa, so the concrete "
                    f"{'meets' if meets else 'does NOT meet'} the specification"
                ),
            }
        )
        checks.assert_true(
            "meets_specified",
            bool(meets),
            f"concrete {'meets' if meets else 'does NOT meet'} the specified minimum f_r = {f_r_spec:g} MPa",
        )

    results = [
        {"key": "f_rm", "symbol": "f_{rm}", "value": round(f_rm, 2), "unit": _MPA, "classification": "result"},
    ]
    if f_rk_est is not None:
        results.append(
            {"key": "f_rk_est", "symbol": "f_{rk}", "value": round(f_rk_est, 2), "unit": _MPA, "classification": "result"}
        )
    if s is not None:
        results.append({"key": "s", "symbol": "s", "value": round(s, 3), "unit": _MPA, "classification": "intermediate"})
    results.append(
        {"key": "f_r_min", "symbol": "f_{r,min}", "value": round(f_r_min, 2), "unit": _MPA, "classification": "intermediate"}
    )

    parameters = [
        {"symbol": "loading", "name": "Loading configuration", "value": _LOADING_LABEL[model.loading], "unit": "", "role": "given"},
        {"symbol": "L", "name": "Span between supports", "value": f"{L:g}", "unit": _MM, "role": "derived" if span_alt else "given"},
        {"symbol": "b", "name": "Specimen width", "value": f"{b:g}", "unit": _MM, "role": "derived" if width_alt else "given"},
        {"symbol": "d", "name": "Specimen depth", "value": f"{d:g}", "unit": _MM, "role": "derived" if depth_alt else "given"},
        {"symbol": "F", "name": "Failure load (per specimen)",
         "value": ", ".join(f"{sp.failure_load:g}" for sp in model.specimens), "unit": "kN", "role": "derived" if load_alt else "given"},
        {"symbol": "k", "name": "Lower-fractile factor", "value": f"{k:g}", "unit": "", "role": "given"},
        {"symbol": "Z", "name": "Section modulus", "value": f"{Z:.2f}", "unit": _MM3, "role": "derived"},
        {"symbol": "f_{r,i}", "name": "Modulus of rupture (per specimen)",
         "value": ", ".join(f"{v:.2f}" for v in values), "unit": _MPA, "role": "derived"},
        {"symbol": "f_{rm}", "name": "Mean modulus of rupture", "value": f"{f_rm:.2f}", "unit": _MPA, "role": "derived"},
    ]
    if s is not None:
        parameters.append({"symbol": "s", "name": "Standard deviation", "value": f"{s:.3f}", "unit": _MPA, "role": "derived"})
    if f_rk_est is not None:
        parameters.append(
            {"symbol": "f_{rk}", "name": "Characteristic modulus of rupture (estimated)", "value": f"{f_rk_est:.2f}", "unit": _MPA, "role": "derived"}
        )
    if model.specified_strength is not None:
        parameters.append(
            {"symbol": "f_{r,spec}", "name": "Specified minimum modulus of rupture", "value": f"{model.specified_strength:g}", "unit": _MPA, "role": "derived" if spec_alt else "given"}
        )

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "linear-elastic bending to failure; the modulus of rupture is a nominal extreme-fibre stress, not a true tensile strength",
            "rectangular prism; section modulus Z = b·d²/6 from the nominal cast dimensions",
            "third-point loading assumes the fracture initiates within the middle third (BS EN 12390-5 / ASTM C78)",
            "k = 1.64 gives the 5% lower fractile assuming a normal distribution of results (EN 1990)",
            "loads are the maximum (failure) loads at the standard loading rate",
        ],
        "limitations": [
            "the modulus of rupture overestimates direct tensile strength (it assumes an elastic stress distribution to failure)",
            "a fracture outside the middle third in third-point loading invalidates the result and the specimen should be discarded, not averaged",
            "a statistical estimate from this sample — not a full production characteristic strength",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "flexural_prism",
                "loading": model.loading,
                "span_mm": L,
                "width_mm": b,
                "depth_mm": d,
                "specimens": [
                    {"load_kn": sp.failure_load, "f_r": round(v, 2)}
                    for sp, v in zip(model.specimens, values)
                ],
                "f_rm": round(f_rm, 2),
                "f_rk": round(f_rk_est, 2) if f_rk_est is not None else None,
                "s": round(s, 3) if s is not None else None,
                "f_r_min": round(f_r_min, 2),
                "specified": model.specified_strength,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.flexural_strength",
            module_version=VERSION,
            formula_id="modulus_of_rupture",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.flexural_strength",
        version=VERSION,
        domain="materials",
        schema=FlexuralStrengthInput,
        fn=run,
        output_keys=["f_rm", "f_rk_est", "s", "f_r_min"],
        formula_ids=[
            "section_modulus",
            "modulus_of_rupture",
            "mean_mor",
            "std_dev_mor",
            "characteristic_mor",
            "specified_check",
        ],
    )
)
