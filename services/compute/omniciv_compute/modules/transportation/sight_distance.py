"""``trn.sight_distance`` — stopping, decision and passing sight distance
(AASHTO Green Book).

Stopping sight distance is the distance a driver needs to see an object,
react, and stop — perception–reaction distance plus braking distance.
Decision sight distance uses the same braking distance with a longer
reaction time for a decision manoeuvre (reported only when that time is
supplied). Passing sight distance is the AASHTO four-part overtaking
manoeuvre (reported only when all six passing inputs are supplied).

This module does **not** check crest/sag curve sight distance — that is
a property of the curve length and the object/eye heights (see
``trn.vertical_curve`` for the curve geometry and compare its K against
the design tables separately). It also does not set the middle-ordinate
clearance on a horizontal curve (see ``trn.horizontal_curve``).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` reproduce every number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.transportation.sight_distance import SightDistanceInput

VERSION = "0.1.0"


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


def run(model: SightDistanceInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    metric = model.unit_system == "metric"
    k_pr = 0.278 if metric else 1.47
    k_br = 254.0 if metric else 30.0
    lu = "m" if metric else "ft"
    su = "km/h" if metric else "mph"

    V = model.design_speed
    t = model.reaction_time
    f = model.friction
    G = model.grade_percent / 100.0  # signed decimal, + uphill

    # ── Perception–reaction distance ─────────────────────────────────────────
    d_pr = k_pr * V * t
    steps.append(_step(
        "Perception–reaction distance",
        r"d_{pr} = " + (r"0.278\,V\,t" if metric else r"1.47\,V\,t"),
        f"d_pr = {k_pr:g}·{V:g}·{t:g} = {d_pr:.2f} {lu}",
        round(d_pr, 2), lu, "sd_reaction", cite,
        note=f"reaction time t = {t:g} s (AASHTO design value 2.5 s unless changed)",
    ))

    # ── Braking distance ─────────────────────────────────────────────────────
    denom = f + G
    d_br = V * V / (k_br * denom)
    grade_txt = f"+ {G:.2f} (uphill)" if G > 0 else (f"− {abs(G):.2f} (downhill)" if G < 0 else "0 (level)")
    steps.append(_step(
        "Braking distance",
        r"d_{br} = \dfrac{V^2}{" + (r"254\,(f + G)" if metric else r"30\,(f + G)") + r"}",
        f"d_br = {V:g}² / ({k_br:g}·({f:g} {grade_txt})) = {d_br:.2f} {lu}",
        round(d_br, 2), lu, "sd_braking", cite,
        note=f"braking friction f = {f:g} (assumed wet-pavement value unless changed); grade {model.grade_percent:g}% {'helps' if G > 0 else 'hurts' if G < 0 else 'does not affect'} braking",
    ))

    # ── Stopping sight distance ─────────────────────────────────────────────
    ssd = d_pr + d_br
    steps.append(_step(
        "Stopping sight distance",
        r"SSD = d_{pr} + d_{br}",
        f"SSD = {d_pr:.2f} + {d_br:.2f} = {ssd:.2f} {lu}",
        round(ssd, 2), lu, "sd_ssd", cite,
    ))
    checks.assert_true("ssd_positive", ssd > 0, "the stopping sight distance must be positive")

    results: list[dict] = [
        {"key": "d_reaction", "symbol": "d_{pr}", "value": round(d_pr, 2), "unit": lu, "classification": "result"},
        {"key": "d_braking", "symbol": "d_{br}", "value": round(d_br, 2), "unit": lu, "classification": "result"},
        {"key": "SSD", "symbol": "SSD", "value": round(ssd, 2), "unit": lu, "classification": "result"},
    ]

    # ── Provided sight distance check ────────────────────────────────────────
    if model.provided_sight_distance is not None:
        provided = model.provided_sight_distance
        ok = provided >= ssd
        steps.append(_step(
            "Check the sight distance available",
            r"S_{provided} \ge SSD?",
            f"{provided:g} {lu} available vs SSD = {ssd:.2f} {lu} → {'ADEQUATE' if ok else 'INADEQUATE — short by ' + format(ssd - provided, '.2f') + ' ' + lu}",
            round(provided - ssd, 2), lu, "sd_ssd", cite,
        ))
        checks.assert_true("provided_adequate", ok,
                           f"the available sight distance ({provided:g} {lu}) must reach the required SSD ({ssd:.2f} {lu})")

    # ── Decision sight distance (only when a decision time is supplied) ─────
    dsd = None
    if model.decision_time is not None:
        t_dec = model.decision_time
        d_pr_dec = k_pr * V * t_dec
        dsd = d_pr_dec + d_br
        steps.append(_step(
            "Decision sight distance",
            r"DSD = " + (r"0.278\,V\,t_{dec}" if metric else r"1.47\,V\,t_{dec}") + r" + d_{br}",
            f"DSD = {k_pr:g}·{V:g}·{t_dec:g} + {d_br:.2f} = {d_pr_dec:.2f} + {d_br:.2f} = {dsd:.2f} {lu}",
            round(dsd, 2), lu, "sd_dsd", cite,
            note=(f"same braking distance as SSD — only the perception–reaction time is longer "
                  f"(t_dec = {t_dec:g} s vs t = {t:g} s), so DSD = {dsd:.2f} {lu} exceeds SSD = {ssd:.2f} {lu}"
                  if t_dec > t else
                  f"decision time t_dec = {t_dec:g} s is no longer than the SSD reaction time t = {t:g} s, "
                  f"so DSD = {dsd:.2f} {lu} does not exceed SSD = {ssd:.2f} {lu} — the decision manoeuvre buys no extra distance"),
        ))
        results.append({"key": "DSD", "symbol": "DSD", "value": round(dsd, 2), "unit": lu, "classification": "result"})
        checks.assert_true("dsd_exceeds_ssd", dsd >= ssd, "decision sight distance must be at least the stopping sight distance")

    # ── Passing sight distance (only when all six passing inputs supplied) ──
    psd = None
    if model.passing_t1 is not None:
        t1, m, a = model.passing_t1, model.passing_speed_diff, model.passing_accel
        t2 = model.passing_t2
        v_opp = model.opposing_speed
        d3 = model.passing_clearance
        d1 = k_pr * t1 * (V - m + a * t1 / 2.0)
        d2 = k_pr * V * t2
        d4 = k_pr * v_opp * t2
        psd = d1 + d2 + d3 + d4
        steps.append(_step(
            "Passing sight distance — initial manoeuvre",
            r"d_1 = " + (r"0.278\,t_1\left(V - m + \dfrac{a\,t_1}{2}\right)" if metric else r"1.47\,t_1\left(V - m + \dfrac{a\,t_1}{2}\right)"),
            f"d1 = {k_pr:g}·{t1:g}·({V:g} − {m:g} + {a:g}·{t1:g}/2) = {d1:.2f} {lu}",
            round(d1, 2), lu, "sd_psd_d1", cite,
        ))
        steps.append(_step(
            "Passing sight distance — in the opposing lane",
            r"d_2 = " + (r"0.278\,V\,t_2" if metric else r"1.47\,V\,t_2"),
            f"d2 = {k_pr:g}·{V:g}·{t2:g} = {d2:.2f} {lu}",
            round(d2, 2), lu, "sd_psd_d2", cite,
        ))
        steps.append(_step(
            "Passing sight distance — opposing vehicle",
            r"d_4 = " + (r"0.278\,V_{opp}\,t_2" if metric else r"1.47\,V_{opp}\,t_2"),
            f"d3 (clearance, given) = {d3:g} {lu};  d4 = {k_pr:g}·{v_opp:g}·{t2:g} = {d4:.2f} {lu}",
            round(d4, 2), lu, "sd_psd_d4", cite,
        ))
        steps.append(_step(
            "Passing sight distance",
            r"PSD = d_1 + d_2 + d_3 + d_4",
            f"PSD = {d1:.2f} + {d2:.2f} + {d3:g} + {d4:.2f} = {psd:.2f} {lu}",
            round(psd, 2), lu, "sd_psd", cite,
        ))
        results.append({"key": "PSD", "symbol": "PSD", "value": round(psd, 2), "unit": lu, "classification": "result"})
        checks.assert_true("psd_exceeds_ssd", psd >= ssd, "passing sight distance must be at least the stopping sight distance")

    parameters: list[dict] = [
        {"symbol": "V", "name": "Design speed", "value": f"{V:g}", "unit": su, "role": "given"},
        {"symbol": "t", "name": "Perception–reaction time", "value": f"{t:g}", "unit": "s", "role": "given"},
        {"symbol": "f", "name": "Coefficient of braking friction", "value": f"{f:g}", "unit": "", "role": "given"},
        {"symbol": "G", "name": "Grade (signed, + uphill)", "value": f"{model.grade_percent:g}", "unit": "%", "role": "given"},
        {"symbol": "d_{pr}", "name": "Perception–reaction distance", "value": f"{d_pr:.2f}", "unit": lu, "role": "derived"},
        {"symbol": "d_{br}", "name": "Braking distance", "value": f"{d_br:.2f}", "unit": lu, "role": "derived"},
        {"symbol": "SSD", "name": "Stopping sight distance", "value": f"{ssd:.2f}", "unit": lu, "role": "derived"},
    ]
    if model.provided_sight_distance is not None:
        parameters.append({"symbol": "S_{provided}", "name": "Sight distance available", "value": f"{model.provided_sight_distance:g}", "unit": lu, "role": "given"})
    if dsd is not None:
        parameters.append({"symbol": "t_{dec}", "name": "Decision perception–reaction time", "value": f"{model.decision_time:g}", "unit": "s", "role": "given"})
        parameters.append({"symbol": "DSD", "name": "Decision sight distance", "value": f"{dsd:.2f}", "unit": lu, "role": "derived"})
    if psd is not None:
        parameters.append({"symbol": "PSD", "name": "Passing sight distance", "value": f"{psd:.2f}", "unit": lu, "role": "derived"})

    assumptions = [
        f"perception–reaction time t = {t:g} s (AASHTO design value 2.5 s unless changed) — an assumption, not a measurement",
        f"braking friction f = {f:g} (assumed wet-pavement value unless changed)",
        "the driver brakes at a constant deceleration on a uniform grade; the grade is signed, positive uphill",
        "SSD is for a level-eyed driver stopping for an object on the carriageway — no curve, no obstruction and no headlight limit is modelled here",
    ]
    if dsd is not None:
        assumptions.append("decision sight distance uses the same braking distance as SSD — only the reaction time is longer")
    if psd is not None:
        assumptions.append("passing sight distance is the AASHTO four-part overtaking manoeuvre with the supplied phase times, speed differential, acceleration and clearance — none of them assumed")
    else:
        limitations.append("passing sight distance is not reported — it needs all six passing inputs (t1, speed differential, acceleration, t2, opposing speed, clearance); no phase time or clearance is assumed")
    if dsd is None:
        limitations.append("decision sight distance is not reported — it needs a decision perception–reaction time; no decision time is assumed")
    limitations.extend([
        "crest/sag curve sight distance is not checked here — it depends on the curve length and the eye/object heights; use trn.vertical_curve for the curve geometry",
        "horizontal-curve sight-line clearance (middle ordinate) is not checked here — see trn.horizontal_curve",
    ])

    # The profile is drawn even on an anomaly with results (e.g. the
    # provided sight distance falls short) — the shortfall is what the
    # diagram shows. PSD parts are the engine's own four distances.
    psd_parts = None
    if psd is not None:
        psd_parts = {"d1": round(d1, 2), "d2": round(d2, 2), "d3": round(d3, 2), "d4": round(d4, 2)}
    plot = {
        "kind": "sight_distance",
        "speed": V,
        "speed_unit": su,
        "length_unit": lu,
        "grade_percent": model.grade_percent,
        "d_reaction": round(d_pr, 2),
        "d_braking": round(d_br, 2),
        "ssd": round(ssd, 2),
        "dsd": round(dsd, 2) if dsd is not None else None,
        "psd": round(psd, 2) if psd is not None else None,
        "psd_parts": psd_parts,
        "provided": model.provided_sight_distance,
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
            module_key="trn.sight_distance",
            module_version=VERSION,
            formula_id="sd_ssd",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="trn.sight_distance",
        version=VERSION,
        domain="transportation",
        schema=SightDistanceInput,
        fn=run,
        output_keys=["d_reaction", "d_braking", "SSD", "DSD", "PSD"],
        formula_ids=["sd_reaction", "sd_braking", "sd_ssd", "sd_dsd", "sd_psd_d1", "sd_psd_d2", "sd_psd_d4", "sd_psd"],
    )
)
