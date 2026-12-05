"""mat.slump — consistence class of fresh concrete from the slump test
(BS EN 12350-2 test, BS EN 206 classes).

The slump test produces a single measurement: the drop, in millimetres, of
a cone of fresh concrete after the mould is lifted. This module does the
honest computation that measurement supports — it reports the result the
way the standard reports it and maps it to the consistence class the
standard defines:

    reported slump:  the measured slump rounded to the nearest 10 mm
                     (BS EN 12350-2 reporting)
    consistence:     S1 10–40 mm, S2 50–90 mm, S3 100–150 mm,
                     S4 160–210 mm, S5 ≥ 220 mm   (BS EN 206)

A slump below 10 mm (reported 0 mm) falls below the S1 range — BS EN 206
assigns it no class, and this module says so rather than forcing it into
S1. A shear or collapse slump is not a true slump: the cone shears or
collapses instead of subsiding evenly, the measurement does not represent
the mix, and the test is repeated on a fresh sample — so no class is
assigned for those types at all.

A specified class may be supplied (the class the mix was ordered to);
the module then checks the measured slump against that class's range.
No workability verdict beyond the class is claimed: the class IS the
verdict the standard gives, and the descriptive words attached to each
class (stiff → flowing) are plain-language descriptions of the range,
not a second measurement.

Deterministic, self-checking and fully transparent — the returned `steps[]`
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.materials.slump import SlumpInput

VERSION = "0.1.0"
_MM = "mm"

# BS EN 206 slump (consistence) classes: (class, low mm, high mm or None).
# S5 has no upper bound.
_CLASSES: list[tuple[str, float, float | None, str]] = [
    ("S1", 10.0, 40.0, "stiff — low workability, placed by shovel or vibrating screed, not by pump"),
    ("S2", 50.0, 90.0, "medium workability — holds its shape in a trench, needs poker vibration"),
    ("S3", 100.0, 150.0, "soft — pumps well, the usual class for reinforced foundations, slabs and walls"),
    ("S4", 160.0, 210.0, "very soft — flows readily, for deep sections and congested reinforcement"),
    ("S5", 220.0, None, "flowing — self-levelling with minimal vibration"),
]


def _class_for(reported: float) -> tuple[str, int] | None:
    """(class label, class number) for a reported slump, or None below S1."""
    for i, (label, lo, hi, _desc) in enumerate(_CLASSES, start=1):
        if reported >= lo and (hi is None or reported <= hi):
            return label, i
    return None


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "the slump is measured to BS EN 12350-2 (300 mm cone, lifted vertically) and reported to the nearest 10 mm",
            "the consistence classes are the BS EN 206 slump classes S1–S5",
            "a shear or collapse slump is not a true slump — the test is repeated on a fresh sample and no class is assigned",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.slump",
            module_version=VERSION,
            formula_id="slump_class",
            standard_citation=standard_citation,
        ),
    }


def run(model: SlumpInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — the slump in the unit the exam gave it, converted explicitly
    # to the module's canonical mm.
    slump_alt = model.slump_unit == "m"
    if slump_alt:
        v, note = length_to_mm(model.slump_mm, "m")
        model = model.model_copy(update={"slump_mm": v})
        steps.append(
            {
                "label": "Slump in millimetres",
                "expression": r"s = s_{m} \times 1000",
                "substituted": note,
                "value": round(v, 3),
                "unit": _MM,
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam states the slump in m; the test reports in mm — the conversion is shown, not assumed.",
            }
        )

    measured = model.slump_mm

    # ── A shear or collapse slump is not a measurement of the mix ────────────
    if model.slump_type in ("shear", "collapse"):
        steps.append(
            {
                "label": "Slump type",
                "expression": r"\text{true slump only}",
                "substituted": f"the cone {model.slump_type}d — this is not a true slump",
                "value": measured,
                "unit": _MM,
                "formula_id": "slump_class",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "true_slump",
            False,
            f"a {model.slump_type} slump is not a true slump — repeat the test on a fresh sample; no class is assigned",
        )
        limitations.append(
            f"a {model.slump_type} slump does not measure the mix's consistence — "
            "repeat the test on a fresh sample (BS EN 12350-2)"
        )
        return _fail(model, steps, checks, limitations, standard_citation)

    # 1. Reported slump — the measured slump rounded to the nearest 10 mm.
    #    Round half up (not Python's banker's rounding): 45 mm reports 50 mm.
    reported = math.floor(measured / 10.0 + 0.5) * 10.0
    steps.append(
        {
            "label": "Reported slump (BS EN 12350-2)",
            "expression": r"s_{rep} = 10\cdot\mathrm{round}\!\left(\dfrac{s}{10}\right)",
            "substituted": f"measured {measured:g} mm → reported {reported:.0f} mm (nearest 10 mm)",
            "value": round(reported, 0),
            "unit": _MM,
            "formula_id": "slump_reported",
            "citation": standard_citation,
        }
    )

    # 2. Consistence class from the BS EN 206 table.
    found = _class_for(reported)
    if found is None:
        label, class_no, desc = "below S1", 0, "stiffer than the S1 range — BS EN 206 assigns no class below 10 mm"
        checks.assert_true(
            "class_assigned",
            False,
            f"reported slump {reported:.0f} mm is below the S1 range (10–40 mm) — BS EN 206 assigns no class",
        )
        limitations.append(
            "the reported slump falls below the S1 range, so BS EN 206 assigns no consistence class — "
            "the mix is stiffer than the class table covers"
        )
    else:
        label, class_no = found
        desc = next(d for (l2, _lo, _hi, d) in _CLASSES if l2 == label)
        lo_v = next(lv for (l2, lv, _h, _d) in _CLASSES if l2 == label)
        hi_v = next(hv for (l2, _l, hv, _d) in _CLASSES if l2 == label)
        band = f"{lo_v:.0f}–{hi_v:.0f} mm" if hi_v is not None else f"≥ {lo_v:.0f} mm"
        checks.assert_true(
            "class_assigned",
            True,
            f"reported slump {reported:.0f} mm falls in the {label} range ({band})",
        )
    steps.append(
        {
            "label": "Consistence class (BS EN 206)",
            "expression": r"S1\ 10\text{–}40,\quad S2\ 50\text{–}90,\quad S3\ 100\text{–}150,\quad S4\ 160\text{–}210,\quad S5\ \ge 220\ \mathrm{mm}",
            "substituted": (
                f"reported {reported:.0f} mm lies in the {label} band ({band}) — {desc}"
                if found is not None
                else f"reported {reported:.0f} mm is below the S1 band (10–40 mm) — {desc}"
            ),
            "value": class_no,
            "unit": "",
            "formula_id": "slump_class",
            "citation": standard_citation,
        }
    )

    # 3. Specified-class check, where a class was ordered.
    if model.specified_class is not None:
        spec = model.specified_class
        spec_lo = next(l for (l2, l, _h, _d) in _CLASSES if l2 == spec)
        spec_hi = next(h for (l2, _l, h, _d) in _CLASSES if l2 == spec)
        within = reported >= spec_lo and (spec_hi is None or reported <= spec_hi)
        band = f"{spec_lo:.0f}–{spec_hi:.0f} mm" if spec_hi is not None else f"{spec_lo:.0f} mm or more"
        checks.assert_true(
            "specified_class_met",
            within,
            f"reported slump {reported:.0f} mm must lie in the specified {spec} range ({band})",
        )
        steps.append(
            {
                "label": "Check against the specified class",
                "expression": rf"s_{{rep}} \in {spec}",
                "substituted": (
                    f"reported {reported:.0f} mm vs specified {spec} ({band})"
                    + f" → {'met' if within else 'NOT met'}"
                ),
                "value": reported,
                "unit": _MM,
                "formula_id": "slump_specified_class",
                "citation": standard_citation,
                "note": (
                    f"reported {reported:.0f} mm lies inside the specified {spec} range ({band}), "
                    "so the mix meets the class it was ordered to"
                    if within
                    else f"reported {reported:.0f} mm lies outside the specified {spec} range "
                    f"({band}), so the mix does NOT meet the class it was ordered to"
                ),
            }
        )

    results: list[dict] = [
        {"key": "slump_measured", "symbol": "s", "value": round(measured, 1), "unit": _MM, "classification": "result"},
        {"key": "slump_reported", "symbol": "s_{rep}", "value": round(reported, 0), "unit": _MM, "classification": "result"},
        {"key": "class_no", "symbol": "S", "value": class_no, "unit": "", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "s", "name": "Measured slump", "value": f"{measured:g}", "unit": _MM, "role": "derived" if slump_alt else "given"},
        {"symbol": "type", "name": "Slump type", "value": model.slump_type, "unit": "", "role": "given"},
        {"symbol": "s_{rep}", "name": "Reported slump (nearest 10 mm)", "value": f"{reported:.0f}", "unit": _MM, "role": "derived"},
        {"symbol": "S", "name": "Consistence class (BS EN 206)", "value": f"{label} — {desc}", "unit": "", "role": "derived"},
    ]
    if model.specified_class is not None:
        parameters.append(
            {"symbol": "S_{spec}", "name": "Specified consistence class", "value": model.specified_class, "unit": "", "role": "given"}
        )

    assumptions = [
        "the slump is measured to BS EN 12350-2 (300 mm cone, lifted vertically) and reported to the nearest 10 mm",
        "the consistence classes are the BS EN 206 slump classes S1–S5 (S1 10–40, S2 50–90, S3 100–150, S4 160–210, S5 ≥ 220 mm)",
        "a shear or collapse slump is not a true slump — the test is repeated on a fresh sample and no class is assigned",
        "the descriptive words attached to each class (stiff → flowing) describe the range in plain language; the class itself is the verdict",
    ]
    limitations.extend(
        [
            "the slump measures consistence only — it says nothing about strength, and a high slump can mean a wet mix rather than a good one",
            "the test is insensitive beyond the class table: a slump above 220 mm is S5 whatever the exact reading",
        ]
    )

    # The class scale is the BS EN 206 table itself, carried so the
    # diagram draws the bands the standard defines. A run below S1 is an
    # anomaly with results kept — its diagram shows the marker below the
    # first band instead of forcing it into S1.
    slump_plot = {
        "kind": "slump_test",
        "measured": round(measured, 1),
        "reported": round(reported, 0),
        "class_label": label,
        "class_no": class_no,
        "specified": model.specified_class,
        "classes": [
            {"label": lab, "lo": lo, "hi": hi, "desc": desc}
            for (lab, lo, hi, desc) in _CLASSES
        ],
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [slump_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.slump",
            module_version=VERSION,
            formula_id="slump_class",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.slump",
        version=VERSION,
        domain="materials",
        schema=SlumpInput,
        fn=run,
        output_keys=["slump_measured", "slump_reported", "class_no"],
        formula_ids=[
            "slump_reported",
            "slump_class",
            "slump_specified_class",
        ],
    )
)
