"""transport.pavement_rigid — rigid pavement: Westergaard load stresses in
a concrete slab. The radius of relative stiffness l is COMPUTED from the
slab and subgrade stiffness (never taken as a given), the equivalent
contact radius b is computed from the contact radius, and the interior,
edge and corner stresses are computed alongside their stress ratios
against the flexural strength.

Method
------
A concrete slab on a Winkler (spring) subgrade spreads a wheel load over
a radius of relative stiffness:

    l = [E·h³ / (12·(1−μ²)·k)]^¼

The wheel's contact radius a becomes an equivalent radius of resisting
section b (Westergaard):

    b = √(1.6a² + h²) − 0.675h        when a < 1.724h
    b = a                             otherwise

Westergaard's three load positions (P in N, h in mm, stresses in MPa):

    σ_i = 0.316·P/h² · [4·log₁₀(l/b) + 1.069]     interior (tension, bottom)
    σ_e = 0.572·P/h² · [4·log₁₀(l/b) + 0.359]     edge (tension, bottom)
    σ_c = 3·P/h² · [1 − (a√2/l)^0.6]              corner (tension, top)

Each stress is compared with the flexural strength f_r (modulus of
rupture) as a stress ratio SR = σ/f_r. A ratio above ~0.45 does NOT fail
the slab — it means the concrete has a finite fatigue life at that load
position, not that it is overstressed. The module fails only when a
stress exceeds the flexural strength; fatigue implications above 0.45
are reported as limitations, not as failures.

Codes
-----
* **AASHTO 1993** — the only path implemented (v0.1.0). Westergaard's
  closed-form load-stress equations are the rigid-design background of
  the AASHTO 1993 Guide for Design of Pavement Structures. The PCA
  thickness-design method (fatigue and erosion charts) and the UK DMRB
  rigid method (HD 26/06, design charts) are chart methods with no
  verifiable closed form, so they are NOT implemented — the schema
  accepts ``code="AASHTO"`` only and the gap is recorded in
  docs/HANDOVER.md.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, length_to_mm, stress_to_mpa
from ...core.validation import Checks
from ...schemas.transportation.pavement_rigid import PavementRigidInput

VERSION = "0.1.0"
_MM = "mm"
_MPA = "MPa"

_FATIGUE_THRESHOLD = 0.45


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


def run(model: PavementRigidInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — modulus, thicknesses, load and strength in the units the exam
    # gave them, converted explicitly to MPa / mm / kN. (k stays MPa/mm —
    # no converter covers a stress-per-length; see the limitations.)
    e_alt = model.E_unit == "kPa"
    h_alt = model.h_unit == "m"
    p_alt = model.P_unit == "N"
    a_alt = model.a_unit == "m"
    fr_alt = model.f_r_unit == "kPa"
    if e_alt:
        v, note = stress_to_mpa(model.E, "kPa")
        model = model.model_copy(update={"E": v})
        steps.append(_step(
            "Elastic modulus in MPa",
            r"E = E_{kPa} / 1000",
            note + " MPa",
            round(v, 3), _MPA, "unit-stress-kpa-mpa", cite,
            note="The exam states the modulus in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
        ))
    if h_alt:
        v, note = length_to_mm(model.h, "m")
        model = model.model_copy(update={"h": v})
        steps.append(_step(
            "Slab thickness in millimetres",
            r"h = h_{m} \times 1000",
            note,
            round(v, 3), _MM, "unit-length-m-mm", cite,
            note="The exam states the thickness in m; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if p_alt:
        v, note = force_to_kn(model.P, "N")
        model = model.model_copy(update={"P": v})
        steps.append(_step(
            "Wheel load in kN",
            r"P = P_{N} / 1000",
            note + " kN",
            round(v, 3), "kN", "unit-load-n-kn", cite,
            note="The exam states the wheel load in N; the calculation works in kN — the conversion is shown, not assumed.",
        ))
    if a_alt:
        v, note = length_to_mm(model.a, "m")
        model = model.model_copy(update={"a": v})
        steps.append(_step(
            "Contact radius in millimetres",
            r"a = a_{m} \times 1000",
            note,
            round(v, 3), _MM, "unit-length-m-mm", cite,
            note="The exam states the contact radius in m; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if fr_alt:
        v, note = stress_to_mpa(model.f_r, "kPa")
        model = model.model_copy(update={"f_r": v})
        steps.append(_step(
            "Flexural strength in MPa",
            r"f_r = f_{r,kPa} / 1000",
            note + " MPa",
            round(v, 3), _MPA, "unit-stress-kpa-mpa", cite,
            note="The exam states the flexural strength in kPa; the calculation works in MPa — the conversion is shown, not assumed.",
        ))

    E = model.E
    h = model.h
    k = model.k
    mu = model.mu
    P = model.P
    a = model.a
    f_r = model.f_r
    P_N = P * 1000.0

    # ── Radius of relative stiffness (computed, never given) ─────────────────
    l = (E * h ** 3 / (12.0 * (1.0 - mu ** 2) * k)) ** 0.25
    steps.append(_step(
        "Radius of relative stiffness",
        r"l = \left[\frac{E\,h^3}{12\,(1-\mu^2)\,k}\right]^{1/4}",
        f"l = [{E:g} × {h:g}³ ÷ (12 × (1 − {mu:g}²) × {k:g})]^¼ = [{E:g} × {h ** 3:,.0f} ÷ (12 × {1.0 - mu ** 2:.4f} × {k:g})]^¼ = {l:.2f} {_MM}",
        round(l, 2), _MM, "rigid-relative-stiffness", cite,
        note="How far the slab spreads the wheel load before the subgrade takes it — a stiff slab on a soft subgrade spreads it furthest.",
    ))
    checks.assert_true("stiffness_spreads_load", l > 0,
                       f"radius of relative stiffness l = {l:.2f} mm must be positive")

    # ── Equivalent radius of resisting section ──────────────────────────────
    if a < 1.724 * h:
        b = math.sqrt(1.6 * a * a + h * h) - 0.675 * h
        b_note = f"a = {a:g} mm < 1.724h = {1.724 * h:.1f} mm, so b = √(1.6a² + h²) − 0.675h"
        b_sub = (
            f"b = √(1.6 × {a:g}² + {h:g}²) − 0.675 × {h:g} "
            f"= √{1.6 * a * a + h * h:,.0f} − {0.675 * h:.1f} = {b:.2f} {_MM}"
        )
    else:
        b = a
        b_note = f"a = {a:g} mm ≥ 1.724h = {1.724 * h:.1f} mm, so the contact radius itself resists — b = a"
        b_sub = f"a = {a:g} mm ≥ 1.724h = {1.724 * h:.1f} mm → b = a = {b:.2f} {_MM}"
    steps.append(_step(
        "Equivalent radius of resisting section",
        r"b = \sqrt{1.6a^2 + h^2} - 0.675h\ \text{when } a < 1.724h,\ \text{else } b = a",
        b_sub,
        round(b, 2), _MM, "rigid-resisting-radius", cite,
        note=b_note,
    ))
    checks.assert_true("geometry_valid", l > b,
                       f"radius of relative stiffness l = {l:.2f} mm must exceed the resisting radius b = {b:.2f} mm, or the Westergaard geometry term goes negative")

    # ── Westergaard stresses ────────────────────────────────────────────────
    log_term = 4.0 * math.log10(l / b)
    base_i = 0.316 * P_N / h ** 2
    base_e = 0.572 * P_N / h ** 2
    sigma_i = base_i * (log_term + 1.069)
    steps.append(_step(
        "Interior load stress (Westergaard)",
        r"\sigma_i = \frac{0.316\,P}{h^2}\left[4\,\log_{10}\!\left(\frac{l}{b}\right) + 1.069\right]",
        f"0.316 × {P_N:,.0f} ÷ {h:g}² = {base_i:.3f} MPa;  4·log₁₀({l:.2f} ÷ {b:.2f}) = {log_term:.3f} → "
        f"σ_i = {base_i:.3f} × ({log_term:.3f} + 1.069) = {sigma_i:.3f} {_MPA}",
        round(sigma_i, 3), _MPA, "rigid-interior-stress", cite,
        note="The stress under the wheel, mid-slab — tension at the bottom, the lowest of the three load positions.",
    ))
    sigma_e = base_e * (log_term + 0.359)
    steps.append(_step(
        "Edge load stress (Westergaard)",
        r"\sigma_e = \frac{0.572\,P}{h^2}\left[4\,\log_{10}\!\left(\frac{l}{b}\right) + 0.359\right]",
        f"0.572 × {P_N:,.0f} ÷ {h:g}² = {base_e:.3f} MPa → "
        f"σ_e = {base_e:.3f} × ({log_term:.3f} + 0.359) = {sigma_e:.3f} {_MPA}",
        round(sigma_e, 3), _MPA, "rigid-edge-stress", cite,
        note="The wheel at the slab edge — one side of the slab is missing, so the same load bends it harder. Tension at the bottom.",
    ))
    corner_ratio = (a * math.sqrt(2.0) / l) ** 0.6
    sigma_c = 3.0 * P_N / h ** 2 * (1.0 - corner_ratio)
    steps.append(_step(
        "Corner load stress (Westergaard)",
        r"\sigma_c = \frac{3\,P}{h^2}\left[1 - \left(\frac{a\sqrt{2}}{l}\right)^{0.6}\right]",
        f"3 × {P_N:,.0f} ÷ {h:g}² = {3.0 * P_N / h ** 2:.3f} MPa;  (a√2/l)^0.6 = ({a:g} × 1.414 ÷ {l:.2f})^0.6 = {corner_ratio:.3f} → "
        f"σ_c = {3.0 * P_N / h ** 2:.3f} × (1 − {corner_ratio:.3f}) = {sigma_c:.3f} {_MPA}",
        round(sigma_c, 3), _MPA, "rigid-corner-stress", cite,
        note="The wheel at the corner — two sides missing, tension at the TOP of the slab, not the bottom.",
    ))

    # ── Stress ratios and governing stress ──────────────────────────────────
    sr_i = sigma_i / f_r
    sr_e = sigma_e / f_r
    sr_c = sigma_c / f_r
    sigma_max = max(sigma_i, sigma_e, sigma_c)
    governing = "edge" if sigma_max == sigma_e else ("corner" if sigma_max == sigma_c else "interior")
    utilisation = sigma_max / f_r
    _over_fatigue = [name for name, sr in (("interior", sr_i), ("edge", sr_e), ("corner", sr_c)) if sr > _FATIGUE_THRESHOLD]
    _sr_note = (
        f"Governing stress {sigma_max:.3f} MPa {'≤' if sigma_max <= f_r else '>'} f_r = {f_r:g} MPa, so the slab "
        + ("is not overstressed" if sigma_max <= f_r else "IS overstressed — the slab fails at the "
           f"{governing} position")
        + (f"; stress ratio above 0.45 at the {', '.join(_over_fatigue)} position(s) — finite fatigue life there, "
           "not an overstress"
           if _over_fatigue else
           "; every stress ratio is at or below 0.45, so the concrete effectively never fatigues at any position")
    )
    steps.append(_step(
        "Stress ratios against flexural strength",
        r"SR = \frac{\sigma}{f_r}",
        f"SR_i = {sigma_i:.3f} ÷ {f_r:g} = {sr_i:.3f};  SR_e = {sigma_e:.3f} ÷ {f_r:g} = {sr_e:.3f};  "
        f"SR_c = {sigma_c:.3f} ÷ {f_r:g} = {sr_c:.3f} → governing: {governing} stress {sigma_max:.3f} MPa, "
        f"utilisation {utilisation:.3f}",
        round(utilisation, 3), "", "rigid-stress-ratio", cite,
        note=_sr_note,
    ))
    checks.assert_true("stress_below_strength", sigma_max <= f_r,
                       f"governing stress {sigma_max:.3f} MPa must not exceed flexural strength f_r = {f_r:g} MPa")

    # ── Fatigue implications (limitations, never failures) ──────────────────
    fatigued = [name for name, sr in (("interior", sr_i), ("edge", sr_e), ("corner", sr_c)) if sr > _FATIGUE_THRESHOLD]
    if fatigued:
        limitations.append(
            f"stress ratio above 0.45 at the {', '.join(fatigued)} position(s) — the concrete has a finite "
            "fatigue life there (PCA fatigue: repetitions to failure fall as the ratio rises); the slab is "
            "not overstressed, but repeated loading matters"
        )

    # ── Results, in output_keys order ────────────────────────────────────────
    results: list[dict] = [
        {"key": "l", "symbol": "l", "value": round(l, 2), "unit": _MM, "classification": "intermediate"},
        {"key": "b", "symbol": "b", "value": round(b, 2), "unit": _MM, "classification": "intermediate"},
        {"key": "sigma_i", "symbol": "\\sigma_i", "value": round(sigma_i, 3), "unit": _MPA, "classification": "result"},
        {"key": "sigma_e", "symbol": "\\sigma_e", "value": round(sigma_e, 3), "unit": _MPA, "classification": "result"},
        {"key": "sigma_c", "symbol": "\\sigma_c", "value": round(sigma_c, 3), "unit": _MPA, "classification": "result"},
        {"key": "sigma_max", "symbol": "\\sigma_{max}", "value": round(sigma_max, 3), "unit": _MPA, "classification": "result"},
        {"key": "SR_i", "symbol": "SR_i", "value": round(sr_i, 3), "unit": "", "classification": "result"},
        {"key": "SR_e", "symbol": "SR_e", "value": round(sr_e, 3), "unit": "", "classification": "result"},
        {"key": "SR_c", "symbol": "SR_c", "value": round(sr_c, 3), "unit": "", "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "code", "name": "Design standard", "value": "AASHTO 1993", "unit": "", "role": "given"},
        {"symbol": "E", "name": "Concrete elastic modulus", "value": f"{E:g}", "unit": _MPA, "role": "derived" if e_alt else "given"},
        {"symbol": "h", "name": "Slab thickness", "value": f"{h:g}", "unit": _MM, "role": "derived" if h_alt else "given"},
        {"symbol": "k", "name": "Modulus of subgrade reaction", "value": f"{k:g}", "unit": "MPa/mm", "role": "given"},
        {"symbol": "\\mu", "name": "Poisson's ratio of the concrete", "value": f"{mu:g}", "unit": "", "role": "given"},
        {"symbol": "P", "name": "Wheel load", "value": f"{P:g}", "unit": "kN", "role": "derived" if p_alt else "given"},
        {"symbol": "a", "name": "Contact radius of the wheel load", "value": f"{a:g}", "unit": _MM, "role": "derived" if a_alt else "given"},
        {"symbol": "f_r", "name": "Concrete flexural strength", "value": f"{f_r:g}", "unit": _MPA, "role": "derived" if fr_alt else "given"},
        {"symbol": "l", "name": "Radius of relative stiffness", "value": f"{l:.2f}", "unit": _MM, "role": "derived"},
        {"symbol": "b", "name": "Equivalent radius of resisting section", "value": f"{b:.2f}", "unit": _MM, "role": "derived"},
        {"symbol": "\\sigma_i", "name": "Interior load stress", "value": f"{sigma_i:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "\\sigma_e", "name": "Edge load stress", "value": f"{sigma_e:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "\\sigma_c", "name": "Corner load stress", "value": f"{sigma_c:.3f}", "unit": _MPA, "role": "derived"},
        {"symbol": "SR", "name": "Governing stress ratio", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
        {"symbol": "U", "name": "Utilisation (governing stress / strength)", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
    ]

    assumptions = [
        "Westergaard load stresses on a Winkler (spring) subgrade — homogeneous, isotropic slab, subgrade reaction proportional to deflection",
        "the radius of relative stiffness l is computed from E, h, μ and k — it is never taken as a given",
        "a stress ratio above 0.45 means a finite fatigue life, not an overstress — the module fails only when a stress exceeds the flexural strength",
        "temperature (warping/curling) and frictional stresses are not included — load stress only",
    ]
    limitations.extend([
        "the PCA thickness-design method (fatigue and erosion charts) is not implemented — no closed-form path could be verified from the standard itself",
        "the DMRB (UK) rigid-pavement method (HD 26/06, design charts) is not implemented — no closed-form path could be verified from the standard itself",
        "joint spacing, load transfer (dowels) and slab length effects are outside this module — they change the edge and corner stresses in a real slab",
    ])

    rigid_plot = {
        "kind": "rigid_slab",
        "h_mm": h,
        "l_mm": round(l, 2),
        "b_mm": round(b, 2),
        "a_mm": a,
        "load_kn": P,
        "sigma_i": round(sigma_i, 3),
        "sigma_e": round(sigma_e, 3),
        "sigma_c": round(sigma_c, 3),
        "sigma_max": round(sigma_max, 3),
        "sr_i": round(sr_i, 3),
        "sr_e": round(sr_e, 3),
        "sr_c": round(sr_c, 3),
        "f_r": f_r,
        "governing": governing,
        "utilisation": round(utilisation, 3),
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [rigid_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="transport.pavement_rigid",
            module_version=VERSION,
            formula_id="rigid-interior-stress",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="transport.pavement_rigid",
        version=VERSION,
        domain="transportation",
        schema=PavementRigidInput,
        fn=run,
        output_keys=["l", "b", "sigma_i", "sigma_e", "sigma_c", "sigma_max", "SR_i", "SR_e", "SR_c", "utilisation"],
        formula_ids=[
            "rigid-relative-stiffness",
            "rigid-resisting-radius",
            "rigid-interior-stress",
            "rigid-edge-stress",
            "rigid-corner-stress",
            "rigid-stress-ratio",
        ],
    )
)
