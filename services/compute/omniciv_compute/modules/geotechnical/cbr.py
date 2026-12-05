"""geotech.cbr — California Bearing Ratio from a load–penetration test
(BS 1377-4 / ASTM D1883).

Scope (v0.1.0)
--------------
The laboratory CBR test drives a 50 mm plunger into a compacted
specimen and records the load at 2.5 mm and at 5.0 mm penetration.
The CBR at each penetration is the test load as a percentage of the
standard load for a standard crushed rock::

    CBR at 2.5 mm = load / standard load at 2.5 mm × 100
    CBR at 5.0 mm = load / standard load at 5.0 mm × 100

The standard loads depend on the test standard: BS 1377-4:1990 Cl. 7
gives 13.2 kN at 2.5 mm and 20.0 kN at 5.0 mm; ASTM D1883 gives
3000 lbf = 13.34 kN at 0.1 in and 4500 lbf = 20.02 kN at 0.2 in.
(The old code used the IS 2720 values, 13.44/20.16 kN from 1370/
2055 kgf, for both standards — audit finding W5.)

The governing value is the 2.5 mm CBR — UNLESS the 5.0 mm value is
higher, in which case the test must be repeated; if the repeat
confirms the higher 5.0 mm value, the 5.0 mm CBR governs. The module
takes ``repeat_confirmed`` (whether that repeat was done and
confirmed); a higher 5.0 mm value without a confirmed repeat is
flagged as a failed check and the run reports ``anomaly``, with the
2.5 mm value still returned and the repeat stated as the required
next step — the higher value is never silently adopted.

The design summary reports the governing CBR, an indicative subgrade
description (typical guidance, not a standard clause), and — for
CBR ≤ 10 only — the resilient modulus ``Mr = 10 × CBR`` (MPa), the
Heukelom & Klomp correlation already used by the pavement module
(``transportation.pavement_flexible``), labelled EMPIRICAL with its
stated range. Above CBR 10 the correlation is withheld, not
extrapolated.

The run carries a ``cbr_curve`` plot: the load–penetration curve
through the two measured points (0, 2.5 mm, 5.0 mm) against the
standard-load line for a standard crushed rock (13.2 kN at 2.5 mm,
20.0 kN at 5.0 mm under BS 1377-4; 13.34/20.02 kN under ASTM D1883)
— the two ratios the CBRs are. A chart, not geometry, so 2D-only.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.cbr import CbrInput

VERSION = "0.1.0"
_PCT = "%"
_KN = "kN"
_MPA = "MPa"
# Standard loads for a standard crushed rock (kN) — per test standard.
# BS 1377-4:1990 Cl. 7: 13.2 kN at 2.5 mm, 20.0 kN at 5.0 mm.
# ASTM D1883: 3000 lbf = 13.34 kN at 0.1 in, 4500 lbf = 20.02 kN
# at 0.2 in. (The IS 2720 values, 13.44/20.16 kN, belong to neither.)
_STD_LOADS = {
    "BS": (13.2, 20.0),
    "ASTM": (13.34, 20.02),
}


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


def _subgrade_description(cbr: float) -> str:
    """Indicative subgrade description for a governing CBR — typical
    guidance, not a standard clause."""
    if cbr < 3.0:
        return "very poor subgrade"
    if cbr < 5.0:
        return "poor subgrade"
    if cbr < 8.0:
        return "fair subgrade"
    if cbr <= 20.0:
        return "good subgrade"
    return "excellent subgrade"


def _subgrade_band(cbr: float) -> str:
    """The CBR band the governing value falls in, as a stated range."""
    if cbr < 3.0:
        return "CBR < 3%"
    if cbr < 5.0:
        return "CBR 3–5%"
    if cbr < 8.0:
        return "CBR 5–8%"
    if cbr <= 20.0:
        return "CBR 8–20%"
    return "CBR > 20%"


def _subgrade_note(cbr: float) -> str:
    """Teacher-voice note stating which subgrade band the governing CBR falls in."""
    return f"governing CBR = {cbr:.2f}% falls in the {_subgrade_band(cbr)} band — {_subgrade_description(cbr)}"


def run(model: CbrInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation or ("ASTM D1883" if model.standard == "ASTM" else "BS 1377-4")
    std_name = "ASTM D1883" if model.standard == "ASTM" else "BS 1377-4"
    std_2_5, std_5_0 = _STD_LOADS[model.standard]

    # H13 — both plunger loads in the unit the exam gave them, converted
    # explicitly to the module's canonical kN. One shared unit field: the
    # two loads come off the same proving ring.
    load_converted = model.load_unit == "N"
    if load_converted:
        l25_kn = model.load_2_5 / 1000.0
        l50_kn = model.load_5_0 / 1000.0
        model = model.model_copy(update={"load_2_5": l25_kn, "load_5_0": l50_kn})
        steps.append(_step(
            "Plunger loads in kN",
            r"P = P_N / 1000",
            f"P_2.5: {model.load_2_5 * 1000:g} N ÷ 1000 = {l25_kn:g} kN;  "
            f"P_5.0: {model.load_5_0 * 1000:g} N ÷ 1000 = {l50_kn:g} kN",
            round(l25_kn, 3), _KN, "unit-force-n-kn", cite,
            note="The exam gives the plunger loads in N while the standard loads are in kN (1 kN = 1000 N) — converted here, not assumed.",
        ))

    cbr_2_5 = model.load_2_5 / std_2_5 * 100.0
    cbr_5_0 = model.load_5_0 / std_5_0 * 100.0

    steps.append(_step(
        "CBR at 2.5 mm penetration",
        f"CBR_{{2.5}} = \\dfrac{{P_{{2.5}}}}{{{std_2_5:g}\\,\\mathrm{{kN}}}} \\times 100",
        f"CBR_2.5 = {model.load_2_5:g}/{std_2_5:g}·100 = {cbr_2_5:.2f}%",
        round(cbr_2_5, 2), _PCT, "cbr_2_5", cite,
    ))
    steps.append(_step(
        "CBR at 5.0 mm penetration",
        f"CBR_{{5.0}} = \\dfrac{{P_{{5.0}}}}{{{std_5_0:g}\\,\\mathrm{{kN}}}} \\times 100",
        f"CBR_5.0 = {model.load_5_0:g}/{std_5_0:g}·100 = {cbr_5_0:.2f}%",
        round(cbr_5_0, 2), _PCT, "cbr_5_0", cite,
    ))

    # ── Governing value: the 2.5 mm rule ─────────────────────────────────
    gov_at = "2.5 mm"
    if cbr_5_0 > cbr_2_5:
        checks.assert_true(
            "repeat_rule", model.repeat_confirmed,
            f"CBR at 5.0 mm ({cbr_5_0:.2f}%) exceeds CBR at 2.5 mm ({cbr_2_5:.2f}%) — the test must be repeated and the higher value confirmed before it may govern",
        )
        if model.repeat_confirmed:
            governing = cbr_5_0
            gov_at = "5.0 mm"
            gov_note = "the 5.0 mm value governs — it is higher than the 2.5 mm value and the repeat confirmed it"
            steps.append(_step(
                "Governing CBR (repeat rule)",
                r"CBR = CBR_{5.0}\ \text{if}\ CBR_{5.0} > CBR_{2.5}\ \text{and the repeat confirms it}",
                f"CBR_5.0 ({cbr_5_0:.2f}%) > CBR_2.5 ({cbr_2_5:.2f}%) and the repeat confirmed it → governing CBR = {governing:.2f}%",
                round(governing, 2), _PCT, "cbr_governing", cite,
                note=_subgrade_note(governing),
            ))
        else:
            governing = cbr_2_5
            limitations.append(
                f"CBR at 5.0 mm ({cbr_5_0:.2f}%) exceeds CBR at 2.5 mm ({cbr_2_5:.2f}%) but no confirmed repeat was "
                "supplied — the 2.5 mm value governs and the test must be repeated before the higher value may be used"
            )
            steps.append(_step(
                "Governing CBR (repeat rule)",
                r"CBR = CBR_{2.5}\ \text{unless the higher}\ CBR_{5.0}\ \text{is confirmed by a repeat}",
                f"CBR_5.0 ({cbr_5_0:.2f}%) > CBR_2.5 ({cbr_2_5:.2f}%) with no confirmed repeat → governing CBR = {governing:.2f}% (2.5 mm value)",
                round(governing, 2), _PCT, "cbr_governing", cite,
                note=_subgrade_note(governing),
            ))
    else:
        governing = cbr_2_5
        checks.assert_true(
            "repeat_rule", True,
            f"CBR at 2.5 mm ({cbr_2_5:.2f}%) governs — the 5.0 mm value ({cbr_5_0:.2f}%) is not higher, so no repeat is required",
        )
        steps.append(_step(
            "Governing CBR (repeat rule)",
            r"CBR = CBR_{2.5}\ \text{unless the higher}\ CBR_{5.0}\ \text{is confirmed by a repeat}",
            f"CBR_5.0 ({cbr_5_0:.2f}%) is not higher than CBR_2.5 ({cbr_2_5:.2f}%) → governing CBR = {governing:.2f}%",
            round(governing, 2), _PCT, "cbr_governing", cite,
            note=_subgrade_note(governing),
        ))

    description = _subgrade_description(governing)

    # ── Resilient modulus — EMPIRICAL, CBR ≤ 10 only ─────────────────────
    mr = None
    if governing <= 10.0:
        mr = 10.0 * governing
        steps.append(_step(
            "Resilient modulus — EMPIRICAL (Heukelom & Klomp)",
            r"M_r = 10 \times CBR",
            f"M_r = 10·{governing:.2f} = {mr:.1f} MPa  (EMPIRICAL — stated for CBR ≤ 10)",
            round(mr, 1), _MPA, "cbr_mr", cite,
            note="EMPIRICAL correlation — a rough but standard estimate of the subgrade stiffness; the weakest input in a pavement design.",
        ))
    else:
        limitations.append(
            f"resilient modulus NOT computed — governing CBR = {governing:.2f}% exceeds the Heukelom & Klomp "
            "range of CBR ≤ 10; the correlation was not extrapolated"
        )
        steps.append(_step(
            "Resilient modulus — NOT computed (outside stated range)",
            r"M_r = 10 \times CBR",
            f"governing CBR = {governing:.2f}% exceeds the Heukelom & Klomp range of CBR ≤ 10 "
            "— the correlation was not extrapolated, so no resilient modulus is reported",
            None, None, "cbr_mr", cite,
        ))

    results: list[dict] = [
        {"key": "CBR_2_5", "symbol": "CBR_{2.5}", "value": round(cbr_2_5, 2), "unit": _PCT, "classification": "result"},
        {"key": "CBR_5_0", "symbol": "CBR_{5.0}", "value": round(cbr_5_0, 2), "unit": _PCT, "classification": "result"},
        {"key": "CBR", "symbol": "CBR", "value": round(governing, 2), "unit": _PCT, "classification": "result"},
    ]
    if mr is not None:
        results.append({"key": "Mr", "symbol": "M_r", "value": round(mr, 1), "unit": _MPA, "classification": "result"})

    parameters: list[dict] = [
        {"symbol": "P_{2.5}", "name": "Plunger load at 2.5 mm penetration", "value": f"{model.load_2_5:g}", "unit": _KN, "role": "derived" if load_converted else "given"},
        {"symbol": "P_{5.0}", "name": "Plunger load at 5.0 mm penetration", "value": f"{model.load_5_0:g}", "unit": _KN, "role": "derived" if load_converted else "given"},
        {"symbol": "CBR", "name": f"Governing CBR — {description}", "value": f"{governing:.2f}", "unit": _PCT, "role": "derived"},
    ]
    if model.dry_density is not None:
        parameters.append({"symbol": r"\rho_d", "name": "Dry density of the compacted specimen", "value": f"{model.dry_density:g}", "unit": "Mg/m³", "role": "given"})
    if model.moisture_content is not None:
        parameters.append({"symbol": "w", "name": "Moisture content of the compacted specimen", "value": f"{model.moisture_content:g}", "unit": _PCT, "role": "given"})
    if mr is not None:
        parameters.append({"symbol": "M_r", "name": "Resilient modulus (Heukelom & Klomp, EMPIRICAL)", "value": f"{mr:.1f}", "unit": _MPA, "role": "derived"})

    assumptions = [
        f"test procedure to {std_name} — 50 mm plunger, loads read at 2.5 mm and 5.0 mm penetration",
        f"standard loads are those for a standard crushed rock under {std_name}: {std_2_5:g} kN at 2.5 mm and {std_5_0:g} kN at 5.0 mm",
        "the specimen was compacted and soaked as the standard requires; the CBR is the soaked value where soaking was applied",
        "the subgrade description is indicative guidance for the governing CBR, not a standard clause",
    ]

    plot = {
        "kind": "cbr_curve",
        "test_points": [
            {"penetration_mm": 0.0, "load_kN": 0.0},
            {"penetration_mm": 2.5, "load_kN": model.load_2_5},
            {"penetration_mm": 5.0, "load_kN": model.load_5_0},
        ],
        "standard_points": [
            {"penetration_mm": 0.0, "load_kN": 0.0},
            {"penetration_mm": 2.5, "load_kN": std_2_5},
            {"penetration_mm": 5.0, "load_kN": std_5_0},
        ],
        "cbr_2_5": round(cbr_2_5, 2),
        "cbr_5_0": round(cbr_5_0, 2),
        "governing": round(governing, 2),
        "governing_at": gov_at,
        "mr": round(mr, 1) if mr is not None else None,
        "description": description,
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
            module_key="geotech.cbr",
            module_version=VERSION,
            formula_id="cbr_governing",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.cbr",
        version=VERSION,
        domain="geotechnical",
        schema=CbrInput,
        fn=run,
        output_keys=["CBR_2_5", "CBR_5_0", "CBR", "Mr"],
        formula_ids=["cbr_2_5", "cbr_5_0", "cbr_governing", "cbr_mr"],
    )
)
