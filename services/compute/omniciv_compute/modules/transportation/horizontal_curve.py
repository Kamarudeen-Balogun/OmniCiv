"""``trn.horizontal_curve`` — geometric **design** of a highway horizontal curve
from the point-mass equation, for **either unit system**, answering **whichever
design question is asked** (AASHTO Green Book).

A vehicle on a curve of radius ``R`` at speed ``V`` is held by the super-elevation
(banking) ``e`` and the side friction ``f``. The point-mass balance gives

    e + f = V² / (g·R)   →   metric: e + f = V²/(127·R)   (V km/h, R m)
                             US:     e + f = V²/(15·R)     (V mph,  R ft)

with 127 = 3.6²·g and 15 = g·1.4667² absorbing the units. Fix three of {V,R,e,f}
and the fourth is a closed form — so every design question about a curve is one
rearrangement of a single equation:

* ``min_radius``     R_min = V²/(127·(e_max+f_max))     — sharpest radius for a speed
* ``superelevation`` e     = V²/(127·R) − f              — banking a radius needs
* ``safe_speed``     V     = √(127·R·(e+f_max))          — fastest safe speed on a curve
* ``side_friction``  f     = V²/(127·R) − e              — friction an existing curve demands

Side friction f_max falls with speed; when not supplied it is read from the
AASHTO Green Book Table 3-7 (2018) for the speed (linearly interpolated) and
always overridable. An optional sight distance gives the middle-ordinate
clearance M = R[1−cos(28.65·S/R)]; an optional lane width and relative gradient
give the super-elevation runoff length.

This is the curve's DESIGN — distinct from ``svy.circular_curve`` (setting-out of a
fixed R, Δ). Deterministic, self-checking and fully transparent (docs/GUARDRAILS.md
§4): the returned ``steps[]`` reproduce every number by hand.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.transportation.horizontal_curve import HorizontalCurveInput

VERSION = "0.1.0"

# AASHTO Green Book Table 3-7 (2018) side-friction factors f_max, falling with
# speed. Used only when the user does not supply f_max; linearly interpolated,
# clamped beyond the end nodes.
_FMAX_METRIC = [  # (km/h, f_max)
    (30, 0.28), (40, 0.23), (50, 0.19), (60, 0.17), (70, 0.15),
    (80, 0.14), (90, 0.13), (100, 0.12), (110, 0.11), (120, 0.09),
]
_FMAX_US = [  # (mph, f_max)
    (20, 0.27), (25, 0.23), (30, 0.20), (35, 0.18), (40, 0.16), (45, 0.15),
    (50, 0.14), (55, 0.13), (60, 0.12), (65, 0.11), (70, 0.10), (75, 0.09), (80, 0.08),
]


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


def _interp_fmax(speed: float, table: list[tuple[float, float]]) -> float:
    """Linear interpolation of the AASHTO f_max table, clamped at both ends."""
    if speed <= table[0][0]:
        return table[0][1]
    if speed >= table[-1][0]:
        return table[-1][1]
    for (v0, f0), (v1, f1) in zip(table, table[1:]):
        if v0 <= speed <= v1:
            return f0 + (f1 - f0) * (speed - v0) / (v1 - v0)
    return table[-1][1]  # unreachable


def run(model: HorizontalCurveInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    metric = model.unit_system == "metric"
    K = 127.0 if metric else 15.0
    Ktxt = "127" if metric else "15"
    su = "km/h" if metric else "mph"      # speed unit
    lu = "m" if metric else "ft"          # length unit
    fmax_table = _FMAX_METRIC if metric else _FMAX_US

    V = model.design_speed
    R = model.radius
    e_max = model.e_max
    e_built = model.superelevation

    # ── Resolve the allowable side friction f_max (given, or from the table) ────
    if model.side_friction_max is not None:
        f_max = model.side_friction_max
        f_src = "given"
    elif V is not None:
        f_max = _interp_fmax(V, fmax_table)
        f_src = "table"
    else:
        # safe_speed with no speed and no f_max — resolved by iteration below.
        f_max = _interp_fmax(fmax_table[len(fmax_table) // 2][0], fmax_table)
        f_src = "table"

    # ── Governing equation (always shown) ──────────────────────────────────────
    steps.append(_step(
        "Point-mass equation for a curve",
        r"e + f = \dfrac{V^2}{gR} = \dfrac{V^2}{" + Ktxt + r"\,R}",
        (f"balance of the centrifugal effect against banking (e) and side friction (f); "
         f"the constant {Ktxt} folds in g and the {su}→{'m/s' if metric else 'ft/s'} conversion "
         f"(R in {lu}, V in {su})"),
        None, "", "hc_superelevation_eq", cite,
    ))
    if f_src == "table":
        if V is not None:
            if V <= fmax_table[0][0]:
                _fmax_note = (f"V = {V:g} {su} is at or below the table's first speed "
                              f"({fmax_table[0][0]:g} {su}), so f_max is clamped at the end value {fmax_table[0][1]:g} — not interpolated")
            elif V >= fmax_table[-1][0]:
                _fmax_note = (f"V = {V:g} {su} is at or above the table's last speed "
                              f"({fmax_table[-1][0]:g} {su}), so f_max is clamped at the end value {fmax_table[-1][1]:g} — not interpolated")
            elif V in [v for v, _ in fmax_table]:
                _fmax_note = (f"V = {V:g} {su} is a table speed, so f_max = {f_max:.3f} "
                              f"is the table value directly — no interpolation needed")
            else:
                _lo = max(v for v, _ in fmax_table if v <= V)
                _hi = min(v for v, _ in fmax_table if v >= V)
                _fmax_note = (f"V = {V:g} {su} falls between the table speeds {_lo:g} and {_hi:g} {su}, "
                              f"so f_max = {f_max:.3f} is linearly interpolated — side friction falls with speed")
        else:
            _fmax_note = "side friction falls with speed; supply f_max to override the table value"
        steps.append(_step(
            "Allowable side friction from the design table",
            r"f_{max} = f_{max}(V)\ \text{(AASHTO design table)}",
            (f"V = {V:g} {su} → f_max = {f_max:.3f} (AASHTO Green Book Table 3-7 (2018), interpolated)"
             if V is not None else
             f"f_max ≈ {f_max:.3f} (mid-table starting value; refined with the speed by iteration)"),
            round(f_max, 3), "", "hc_superelevation_eq", cite,
            note=_fmax_note,
        ))
    else:
        steps.append(_step(
            "Allowable side friction (given)",
            r"f_{max}",
            f"f_max = {f_max:.3f} (specified)",
            round(f_max, 3), "", "hc_superelevation_eq", cite,
        ))

    results: list[dict] = []
    R_min = None
    R_nc = None
    e_required = None
    f_required = None
    e_design = None
    V_safe = None
    f_demand = None
    utilization = None
    ef_demand = None
    R_op = None       # operating radius for the plot / clearance
    e_op = None       # operating super-elevation for the plot marker
    V_ref = V         # reference speed for the design chart

    # ── The four design questions ───────────────────────────────────────────────
    if model.solve_for == "min_radius":
        ef_allow = e_max + f_max
        R_min = V * V / (K * ef_allow)
        R_nc = V * V / (K * f_max)
        R_op, e_op = R_min, e_max
        steps.append(_step(
            "Minimum radius at the design speed",
            r"R_{min} = \dfrac{V^2}{" + Ktxt + r"\,(e_{max}+f_{max})}",
            f"R_min = {V:g}² / ({Ktxt} × ({e_max:g} + {f_max:.3f})) = {V*V:g} / {K*ef_allow:.3f} = {R_min:.3f} {lu}",
            round(R_min, 3), lu, "hc_min_radius", cite,
            note=f"at R_min the curve is fully super-elevated (e = e_max = {e_max:g}) with side friction at f_max = {f_max:.3f}",
        ))
        steps.append(_step(
            "Radius beyond which no super-elevation is needed",
            r"R_{nc} = \dfrac{V^2}{" + Ktxt + r"\,f_{max}}",
            f"R_nc = {V*V:g} / ({Ktxt} × {f_max:.3f}) = {R_nc:.3f} {lu}  (for R ≥ R_nc, side friction alone suffices)",
            round(R_nc, 3), lu, "hc_no_superelevation_radius", cite,
        ))
        checks.assert_true("R_min_positive", R_min > 0, "the minimum radius must be positive")
        results.append({"key": "R_min", "symbol": "R_{min}", "value": round(R_min, 3), "unit": lu, "classification": "result"})
        results.append({"key": "e_design", "symbol": "e", "value": round(e_max, 4), "unit": "", "classification": "result"})
        e_design = e_max

    elif model.solve_for == "superelevation":
        ef_demand = V * V / (K * R)
        e_required = ef_demand - f_max          # friction-first closure
        f_required = ef_demand - e_max          # super-elevation-first closure
        R_min = V * V / (K * (e_max + f_max))
        R_nc = V * V / (K * f_max)
        R_op = R
        steps.append(_step(
            "Super-elevation + side-friction demand for the radius",
            r"e + f = \dfrac{V^2}{" + Ktxt + r"\,R}",
            f"(e + f) = {V:g}² / ({Ktxt} × {R:g}) = {ef_demand:.4f}",
            round(ef_demand, 4), "", "hc_superelevation_eq", cite,
        ))
        steps.append(_step(
            "Required super-elevation (side friction at f_max)",
            r"e = \dfrac{V^2}{" + Ktxt + r"\,R} - f_{max}",
            f"e = {ef_demand:.4f} − {f_max:.3f} = {e_required:.4f}",
            round(e_required, 4), "", "hc_superelevation", cite,
        ))
        steps.append(_step(
            "Alternative: super-elevation at e_max, friction takes the rest",
            r"f = \dfrac{V^2}{" + Ktxt + r"\,R} - e_{max}",
            f"f = {ef_demand:.4f} − {e_max:g} = {f_required:.4f}  (needs f ≤ f_max = {f_max:.3f})",
            round(f_required, 4), "", "hc_side_friction", cite,
            note=(f"f = {f_required:.4f} ≤ f_max = {f_max:.3f}, so banking the curve to e_max and letting "
                  f"friction take the rest also works — the two closures agree"
                  if f_required <= f_max + 1e-9 else
                  f"f = {f_required:.4f} > f_max = {f_max:.3f}, so even at e_max the friction demand "
                  f"exceeds what is available — this closure fails too; the radius is too sharp for {V:g} {su}"),
        ))
        # Adopt the design super-elevation and interpret the result.
        if e_required <= 0.0:
            e_design = 0.0
            note = (f"R = {R:g} {lu} ≥ R_nc = {R_nc:.1f} {lu}: side friction alone suffices — a normal "
                    f"crown (no super-elevation) is adequate at {V:g} {su}")
        elif e_required <= e_max + 1e-9:
            e_design = e_required
            note = f"adopt e ≈ {e_required:.4f} (round up in practice); within e_max = {e_max:g}"
        else:
            e_design = e_max
            note = (f"e_required {e_required:.4f} EXCEEDS e_max {e_max:g}: the radius is too sharp for {V:g} {su} — "
                    f"use R ≥ R_min = {R_min:.1f} {lu}, raise e_max, or lower the design speed")
            limitations.append(note)
            checks.assert_true("radius_adequate", False,
                               "the radius is too sharp for the design speed at the allowed e_max and f_max")
        e_op = max(e_design, 0.0)
        steps.append(_step(
            "Design super-elevation to adopt",
            r"e_{design} = \min(e_{required},\, e_{max})",
            f"e_design = {e_design:.4f}  [{note}]",
            round(e_design, 4), "", "hc_superelevation", cite,
        ))
        results.append({"key": "e_required", "symbol": "e", "value": round(e_required, 4), "unit": "", "classification": "result"})
        results.append({"key": "e_design", "symbol": "e_{design}", "value": round(e_design, 4), "unit": "", "classification": "result"})
        results.append({"key": "f_required", "symbol": "f", "value": round(f_required, 4), "unit": "", "classification": "intermediate"})
        results.append({"key": "ef_demand", "symbol": "e+f", "value": round(ef_demand, 4), "unit": "", "classification": "intermediate"})

    elif model.solve_for == "safe_speed":
        # f_max ideally depends on the (unknown) speed; if it came from the table, refine
        # by a short fixed-point iteration V → f_max(V) → V.
        if model.side_friction_max is None:
            for _ in range(8):
                V_try = math.sqrt(K * R * (e_built + f_max))
                f_new = _interp_fmax(V_try, fmax_table)
                if abs(f_new - f_max) < 1e-6:
                    f_max = f_new
                    break
                f_max = f_new
            steps.append(_step(
                "Side friction refined for the solved speed",
                r"f_{max} = f_{max}(V)\ \text{(iterated)}",
                f"converged f_max = {f_max:.3f} at the solved speed (table interpolation)",
                round(f_max, 3), "", "hc_superelevation_eq", cite,
            ))
        V_safe = math.sqrt(K * R * (e_built + f_max))
        R_op, e_op, V_ref = R, e_built, V_safe
        steps.append(_step(
            "Greatest safe speed on the built curve",
            r"V = \sqrt{" + Ktxt + r"\,R\,(e + f_{max})}",
            f"V = √({Ktxt} × {R:g} × ({e_built:g} + {f_max:.3f})) = √{K*R*(e_built+f_max):.2f} = {V_safe:.2f} {su}",
            round(V_safe, 2), su, "hc_safe_speed", cite,
        ))
        checks.non_negative("V_safe_nonneg", V_safe, "V_safe")
        results.append({"key": "V_safe", "symbol": "V_{safe}", "value": round(V_safe, 2), "unit": su, "classification": "result"})
        if V is not None:
            margin = V_safe - V
            ok = margin >= -1e-9
            steps.append(_step(
                "Compare with the intended design speed",
                r"V_{safe} \ge V_{design}?",
                f"V_safe = {V_safe:.2f} vs V_design = {V:g} {su} → {'OK, ' + f'{margin:.1f} {su} spare' if ok else f'SHORT by {-margin:.1f} {su}'}",
                round(margin, 2), su, "hc_safe_speed", cite,
            ))
            checks.assert_true("speed_adequate", ok, "the safe speed should be at least the intended design speed")

    else:  # side_friction — check an existing curve
        ef_demand = V * V / (K * R)
        f_demand = ef_demand - e_built
        utilization = f_demand / f_max if f_max > 0 else math.inf
        R_op, e_op = R, e_built
        steps.append(_step(
            "Super-elevation + side-friction demand",
            r"e + f = \dfrac{V^2}{" + Ktxt + r"\,R}",
            f"(e + f) = {V:g}² / ({Ktxt} × {R:g}) = {ef_demand:.4f}",
            round(ef_demand, 4), "", "hc_superelevation_eq", cite,
        ))
        steps.append(_step(
            "Side friction the curve demands",
            r"f = \dfrac{V^2}{" + Ktxt + r"\,R} - e",
            f"f = {ef_demand:.4f} − {e_built:g} = {f_demand:.4f}",
            round(f_demand, 4), "", "hc_side_friction", cite,
        ))
        ok = f_demand <= f_max + 1e-9
        steps.append(_step(
            "Check against the allowable side friction",
            r"f \le f_{max}\ \Leftrightarrow\ f/f_{max} \le 1",
            (f"f/f_max = {f_demand:.4f}/{f_max:.3f} = {utilization:.3f} → "
             f"{'OK (safe)' if ok else 'UNSAFE — demand exceeds available side friction'}"),
            round(utilization, 3) if math.isfinite(utilization) else None, "", "hc_side_friction", cite,
            note=("negative f means the curve is over-banked for this speed (safe; the vehicle tends to slide inward)"
                  if f_demand < 0 else None),
        ))
        checks.assert_true("side_friction_ok", ok, f"the demanded side friction must not exceed f_max = {f_max:.3f}")
        results.append({"key": "f_demand", "symbol": "f", "value": round(f_demand, 4), "unit": "", "classification": "result"})
        results.append({"key": "utilization", "symbol": "f/f_{max}",
                        "value": round(utilization, 3) if math.isfinite(utilization) else None, "unit": "", "classification": "result"})
        results.append({"key": "ef_demand", "symbol": "e+f", "value": round(ef_demand, 4), "unit": "", "classification": "intermediate"})

    # ── Optional: sight-distance clearance (middle ordinate) ────────────────────
    M_clearance = None
    if model.sight_distance is not None and R_op is not None:
        S = model.sight_distance
        theta = S / (2.0 * R_op)  # radians (half the arc angle subtended by S)
        M_clearance = R_op * (1.0 - math.cos(theta))
        steps.append(_step(
            "Sight-distance clearance (middle ordinate)",
            r"M = R\left[1 - \cos\dfrac{28.65\,S}{R}\right]",
            (f"M = {R_op:.3f}·[1 − cos({math.degrees(theta):.4f}°)] = {M_clearance:.3f} {lu}  "
             f"(lateral clearance to an obstruction for S = {S:g} {lu})"),
            round(M_clearance, 3), lu, "hc_sight_clearance", cite,
        ))
        results.append({"key": "M_clearance", "symbol": "M", "value": round(M_clearance, 3), "unit": lu, "classification": "result"})

    # ── Optional: super-elevation runoff length ─────────────────────────────────
    L_runoff = None
    if model.lane_width is not None and model.relative_gradient is not None:
        e_for_runoff = (e_design if e_design is not None
                        else (e_built if e_built is not None else e_max))
        L_runoff = model.lane_width * model.num_lanes_rotated * max(e_for_runoff, 0.0) / model.relative_gradient
        steps.append(_step(
            "Super-elevation runoff length",
            r"L_r = \dfrac{w\,n\,e}{\Delta}",
            (f"L_r = {model.lane_width:g} × {model.num_lanes_rotated:g} × {max(e_for_runoff,0.0):.4f} / {model.relative_gradient:g} "
             f"= {L_runoff:.3f} {lu}"),
            round(L_runoff, 3), lu, "hc_runoff_length", cite,
            note=(f"the super-elevation to run off is e = {e_for_runoff:.4f} (the adopted design value)"
                  if e_for_runoff > 0 else
                  "no super-elevation is adopted (e ≤ 0), so there is nothing to run off — L_r = 0 and the normal crown stands"),
        ))
        results.append({"key": "L_runoff", "symbol": "L_r", "value": round(L_runoff, 3), "unit": lu, "classification": "result"})

    # ── Reference results common to the radius-based modes ──────────────────────
    if R_min is not None and model.solve_for != "min_radius":
        results.append({"key": "R_min", "symbol": "R_{min}", "value": round(R_min, 3), "unit": lu, "classification": "intermediate"})
    if R_nc is not None:
        results.append({"key": "R_nc", "symbol": "R_{nc}", "value": round(R_nc, 3), "unit": lu, "classification": "intermediate"})

    # ── Design chart: required super-elevation vs radius at the reference speed ──
    plot = None
    if V_ref is not None and R_op is not None and R_op > 0:
        r_lo = max(0.5 * min(R_op, (R_min or R_op)), 1.0)
        r_hi = 2.2 * max(R_op, (R_nc or R_op))
        n = 48
        curve = []
        for i in range(n + 1):
            rr = r_lo + (r_hi - r_lo) * i / n
            ef = V_ref * V_ref / (K * rr)
            curve.append({"R": round(rr, 3), "e_req": round(ef - f_max, 5), "ef": round(ef, 5)})
        plot = {
            "kind": "horizontal_curve",
            "format": "svg",
            "storage_path": None,
            "unit_system": model.unit_system,
            "mode": model.solve_for,
            "speed": round(V_ref, 2),
            "speed_unit": su,
            "length_unit": lu,
            "e_max": round(e_max, 4),
            "f_max": round(f_max, 4),
            "r_min": round(R_min, 3) if R_min is not None else None,
            "r_nc": round(R_nc, 3) if R_nc is not None else None,
            "curve": curve,
            "operating": {"R": round(R_op, 3), "e": round(e_op if e_op is not None else 0.0, 4),
                          "label": {"min_radius": "R_min", "superelevation": "design R",
                                    "safe_speed": "built curve", "side_friction": "built curve"}[model.solve_for]},
        }

    # ── Parameters (nomenclature) ───────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "\\text{units}", "name": "Unit system", "value": model.unit_system, "unit": "", "role": "given"},
    ]
    if V is not None:
        parameters.append({"symbol": "V", "name": "Design speed", "value": f"{V:g}", "unit": su, "role": "given"})
    if R is not None:
        parameters.append({"symbol": "R", "name": "Curve radius", "value": f"{R:g}", "unit": lu, "role": "given"})
    if e_built is not None:
        parameters.append({"symbol": "e", "name": "Built super-elevation", "value": f"{e_built:g}", "unit": "", "role": "given"})
    parameters.append({"symbol": "e_{max}", "name": "Max super-elevation", "value": f"{e_max:g}", "unit": "", "role": "given"})
    parameters.append({"symbol": "f_{max}", "name": "Allowable side friction",
                       "value": f"{f_max:.3f}", "unit": "", "role": "given" if f_src == "given" else "derived"})
    if R_min is not None:
        parameters.append({"symbol": "R_{min}", "name": "Minimum radius", "value": f"{R_min:.3f}", "unit": lu, "role": "derived"})
    if R_nc is not None:
        parameters.append({"symbol": "R_{nc}", "name": "No-super-elevation radius", "value": f"{R_nc:.3f}", "unit": lu, "role": "derived"})

    # ── Assumptions & limitations ───────────────────────────────────────────────
    assumptions = [
        "Point-mass model: the vehicle is a particle; roll, track width and load transfer are ignored.",
        f"Metric constant 127 = 3.6²·g (g = 9.81 m/s²); US constant 15 = g·1.4667² — R in {lu}, V in {su}.",
        "Super-elevation e and side friction f are small, so tan ≈ sin and the e·f product is dropped (standard highway form).",
        ("Side friction f_max taken from AASHTO Green Book Table 3-7 (2018) for the speed; supply f_max to use a code-specific value."
         if f_src == "table" else "Side friction f_max as specified."),
    ]
    limitations = limitations + [
        "Design of the curve only — this does not set the curve out (tangent length, chainages, deflection angles); use svy.circular_curve for that.",
        "Comfort/limiting-equilibrium side-friction model; it is not a skid or rollover margin against the tyre-road limit.",
        "Transition (spiral) curves and super-elevation attainment along the transition are not modelled beyond the optional runoff length.",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [plot] if plot is not None else [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="trn.horizontal_curve",
            module_version=VERSION,
            formula_id="hc_superelevation_eq",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="trn.horizontal_curve",
        version=VERSION,
        domain="transportation",
        schema=HorizontalCurveInput,
        fn=run,
        output_keys=["R_min", "e_required", "f_required", "e_design", "V_safe",
                     "f_demand", "utilization", "ef_demand", "R_nc", "M_clearance", "L_runoff"],
        formula_ids=[
            "hc_superelevation_eq",
            "hc_min_radius",
            "hc_superelevation",
            "hc_safe_speed",
            "hc_side_friction",
            "hc_no_superelevation_radius",
            "hc_sight_clearance",
            "hc_runoff_length",
        ],
    )
)
