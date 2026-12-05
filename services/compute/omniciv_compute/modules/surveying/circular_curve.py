"""`svy.circular_curve` — setting-out of a simple circular horizontal curve by the
deflection-angle (Rankine's) method.

Ghilani, *Elementary Surveying*. Two straights meet at the point of intersection
(PI) with a deflection angle Δ; a circular arc of radius R fits between them,
tangent to each straight at the tangent points PC (point of curvature) and PT
(point of tangency). From Δ, R and the PI chainage the whole curve is fixed:

    tangent length       T = R·tan(Δ/2)
    arc (curve) length   L = R·Δ_rad = πRΔ/180
    long chord           C = 2R·sin(Δ/2)
    external distance    E = R·(sec(Δ/2) − 1)
    mid-ordinate         M = R·(1 − cos(Δ/2))
    degree of curve      D = 5729.578 / R              (arc definition, per 100 units)
    chainages            ch_PC = ch_PI − T ,  ch_PT = ch_PC + L

The curve is set out from PC with a theodolite by turning, from the back tangent,
the deflection angle to a peg at arc distance l:

    δ(l) = (l / L)·(Δ/2)          equivalently   δ = l / (2R)  radians

The cumulative deflection to the far tangent point is exactly Δ/2 — the classic
field check the engine verifies. Every returned ``steps[]`` and the setting-out
schedule reproduce each number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.surveying.circular_curve import CircularCurveInput

VERSION = "0.1.0"

# Degree of curve, arc definition: the central angle (degrees) subtended by a
# 100-unit arc — D = (100/R)·(180/π) = 5729.5779.../R.
_DEG_CURVE_CONST = 100.0 * 180.0 / math.pi


def _dms(angle_deg: float) -> str:
    """Format a decimal degree as d°mm′ss″ for the setting-out schedule."""
    sign = "-" if angle_deg < 0 else ""
    a = abs(angle_deg)
    d = int(a)
    m_full = (a - d) * 60.0
    m = int(m_full)
    s = round((m_full - m) * 60.0)
    if s == 60:  # carry rounding
        s = 0
        m += 1
    if m == 60:
        m = 0
        d += 1
    return f"{sign}{d}°{m:02d}′{s:02d}″"


def run(model: CircularCurveInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    u = model.length_unit
    delta = model.deflection_angle
    R = model.radius
    ch_pi = model.pi_station
    interval = model.peg_interval

    # H13 — radius, chainages and peg interval in the units the exam gave
    # them, converted explicitly to the module's canonical m.
    lengths_alt = model.lengths_unit == "mm"
    if lengths_alt:
        model = model.model_copy(update={
            "radius": R / 1000.0,
            "pi_station": ch_pi / 1000.0,
            "peg_interval": interval / 1000.0,
            "length_unit": "m",
        })
        u = "m"
        steps.append(
            {
                "label": "Curve lengths in metres",
                "expression": r"L = L_{mm} / 1000",
                "substituted": (
                    f"R = {R:g} mm ÷ 1000 = {R / 1000.0:g} m; "
                    f"PI chainage = {ch_pi:g} mm ÷ 1000 = {ch_pi / 1000.0:g} m; "
                    f"peg interval = {interval:g} mm ÷ 1000 = {interval / 1000.0:g} m"
                ),
                "value": round(R / 1000.0, 3),
                "unit": "m",
                "formula_id": "unit-length-mm-m",
                "citation": standard_citation,
                "note": "The exam states the curve in mm; the setting-out works in m — the conversion is shown, not assumed.",
            }
        )
        R, ch_pi, interval = model.radius, model.pi_station, model.peg_interval

    half = delta / 2.0
    half_rad = math.radians(half)
    delta_rad = math.radians(delta)

    # 1. Tangent length T = R·tan(Δ/2).
    T = R * math.tan(half_rad)
    steps.append(
        {
            "label": "Tangent length",
            "expression": r"T = R\,\tan\dfrac{\Delta}{2}",
            "substituted": f"T = {R:g}·tan({half:g}°) = {T:.4f} {u}",
            "value": round(T, 4),
            "unit": u,
            "formula_id": "curve_tangent",
            "citation": standard_citation,
        }
    )

    # 2. Arc (curve) length L = R·Δ_rad.
    L = R * delta_rad
    steps.append(
        {
            "label": "Arc (curve) length",
            "expression": r"L = R\,\Delta_{\text{rad}} = \dfrac{\pi R\,\Delta}{180}",
            "substituted": f"L = {R:g}·{delta:g}°·π/180 = {L:.4f} {u}",
            "value": round(L, 4),
            "unit": u,
            "formula_id": "curve_arc_length",
            "citation": standard_citation,
        }
    )

    # 3. Long chord C = 2R·sin(Δ/2).
    C = 2.0 * R * math.sin(half_rad)
    steps.append(
        {
            "label": "Long chord",
            "expression": r"C = 2R\,\sin\dfrac{\Delta}{2}",
            "substituted": f"C = 2·{R:g}·sin({half:g}°) = {C:.4f} {u}",
            "value": round(C, 4),
            "unit": u,
            "formula_id": "curve_long_chord",
            "citation": standard_citation,
        }
    )

    # 4. External distance E = R·(sec(Δ/2) − 1).
    E = R * (1.0 / math.cos(half_rad) - 1.0)
    steps.append(
        {
            "label": "External distance (PI to mid-curve)",
            "expression": r"E = R\left(\sec\dfrac{\Delta}{2} - 1\right)",
            "substituted": f"E = {R:g}·(sec({half:g}°) − 1) = {E:.4f} {u}",
            "value": round(E, 4),
            "unit": u,
            "formula_id": "curve_external",
            "citation": standard_citation,
        }
    )

    # 5. Mid-ordinate M = R·(1 − cos(Δ/2)).
    M = R * (1.0 - math.cos(half_rad))
    steps.append(
        {
            "label": "Mid-ordinate (long chord to mid-curve)",
            "expression": r"M = R\left(1 - \cos\dfrac{\Delta}{2}\right)",
            "substituted": f"M = {R:g}·(1 − cos({half:g}°)) = {M:.4f} {u}",
            "value": round(M, 4),
            "unit": u,
            "formula_id": "curve_mid_ordinate",
            "citation": standard_citation,
        }
    )

    # 6. Degree of curve (arc definition), per 100 units of arc.
    D = _DEG_CURVE_CONST / R
    steps.append(
        {
            "label": "Degree of curve (arc definition, per 100 units)",
            "expression": r"D = \dfrac{5729.578}{R}",
            "substituted": f"D = 5729.578 / {R:g} = {D:.4f}° per 100 {u}",
            "value": round(D, 4),
            "unit": "deg",
            "formula_id": "curve_degree",
            "citation": standard_citation,
        }
    )

    # 7. Tangent-point chainages PC = PI − T, PT = PC + L.
    ch_pc = ch_pi - T
    ch_pt = ch_pc + L
    ch_mc = ch_pc + L / 2.0
    steps.append(
        {
            "label": "Chainages of the tangent points",
            "expression": r"\text{ch}_{PC} = \text{ch}_{PI} - T,\quad \text{ch}_{PT} = \text{ch}_{PC} + L",
            "substituted": (
                f"ch_PC = {ch_pi:g} − {T:.4f} = {ch_pc:.4f} {u};  "
                f"ch_PT = {ch_pc:.4f} + {L:.4f} = {ch_pt:.4f} {u}"
            ),
            "value": round(ch_pt, 4),
            "unit": u,
            "formula_id": "curve_chainages",
            "citation": standard_citation,
        }
    )

    # 8. Setting-out schedule — deflection angle to a peg at each whole chainage
    #    between PC and PT: δ(l) = (l/L)·(Δ/2), l = arc from PC. The cumulative
    #    deflection to PT is exactly Δ/2.
    alpha_pc = math.pi / 2.0 + half_rad  # polar angle of PC in the plan frame

    def _peg(station: float, kind: str) -> dict:
        arc = station - ch_pc
        defl = (arc / L) * half if L > 0 else 0.0  # degrees
        chord_from_pc = 2.0 * R * math.sin(math.radians(defl))
        ang = alpha_pc - arc / R  # polar angle along the arc toward PT
        return {
            "station": round(station, 4),
            "arc": round(arc, 4),
            "deflection": round(defl, 6),
            "deflection_dms": _dms(defl),
            "chord": round(chord_from_pc, 4),
            "x": round(R * math.cos(ang), 4),
            "y": round(R * math.sin(ang), 4),
            "kind": kind,
        }

    pegs: list[dict] = [_peg(ch_pc, "pc")]
    # First whole-chainage multiple of the interval strictly after PC, then step.
    k = math.floor(ch_pc / interval + 1e-9) + 1
    station = k * interval
    while station < ch_pt - 1e-9:
        pegs.append(_peg(station, "peg"))
        station += interval
    pegs.append(_peg(ch_pt, "pt"))

    first_interior = next((p for p in pegs if p["kind"] == "peg"), None)
    demo = (
        f"first peg at ch {first_interior['station']:g}: "
        f"δ = ({first_interior['arc']:g}/{L:.3f})·{half:g}° = {first_interior['deflection_dms']}; "
        if first_interior
        else ""
    )
    steps.append(
        {
            "label": "Setting-out deflection angles (Rankine's method)",
            "expression": r"\delta_i = \dfrac{l_i}{L}\cdot\dfrac{\Delta}{2}",
            "substituted": (
                f"pegs at every {interval:g} {u} of chainage from PC; "
                + demo
                + f"cumulative deflection to PT = {half:g}° (field check)"
            ),
            "value": round(half, 4),
            "unit": "deg",
            "formula_id": "curve_deflection",
            "citation": standard_citation,
            "note": (
                f"{len(pegs)} pegs in total (PC, {len(pegs) - 2} interior, PT) — "
                f"the deflection grows linearly with arc distance from PC"
                if first_interior else
                "no whole-chainage peg falls inside this short curve — only PC and PT are set out, "
                "and the deflection still closes on Δ/2 at PT"
            ),
        }
    )

    # ── Self-checks ───────────────────────────────────────────────────────────
    checks.assert_true(
        "deflection_valid", 0.0 < delta < 180.0, "the deflection angle must be between 0° and 180°"
    )
    checks.assert_true("pc_non_negative", ch_pc >= -1e-9, "the curve must start at a non-negative chainage (PC ≥ 0)")
    checks.assert_true("chord_within_arc", C <= L + 1e-9, "the long chord cannot exceed the arc length")
    checks.assert_true(
        "mid_ordinate_identity",
        abs(M - E * math.cos(half_rad)) < 1e-6 * max(1.0, R),
        "mid-ordinate and external distance must satisfy M = E·cos(Δ/2)",
    )
    checks.assert_true(
        "deflection_closes",
        abs(pegs[-1]["deflection"] - half) < 1e-6,
        "the cumulative setting-out deflection must close on Δ/2 at PT",
    )

    results = [
        {"key": "tangent", "symbol": "T", "value": round(T, 3), "unit": u, "classification": "result"},
        {"key": "curve_length", "symbol": "L", "value": round(L, 3), "unit": u, "classification": "result"},
        {"key": "long_chord", "symbol": "C", "value": round(C, 3), "unit": u, "classification": "result"},
        {"key": "external", "symbol": "E", "value": round(E, 3), "unit": u, "classification": "result"},
        {"key": "mid_ordinate", "symbol": "M", "value": round(M, 3), "unit": u, "classification": "result"},
        {"key": "degree_of_curve", "symbol": "D", "value": round(D, 4), "unit": "deg", "classification": "result"},
        {"key": "pc_station", "symbol": "ch_PC", "value": round(ch_pc, 3), "unit": u, "classification": "result"},
        {"key": "pt_station", "symbol": "ch_PT", "value": round(ch_pt, 3), "unit": u, "classification": "result"},
    ]

    parameters = [
        {"symbol": "\\Delta", "name": "Deflection angle", "value": f"{delta:g}", "unit": "deg", "role": "given"},
        {"symbol": "R", "name": "Curve radius", "value": f"{R:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "\\text{ch}_{PI}", "name": "PI chainage", "value": f"{ch_pi:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "i", "name": "Peg interval", "value": f"{interval:g}", "unit": u, "role": "derived" if lengths_alt else "given"},
        {"symbol": "\\Delta/2", "name": "Half deflection angle", "value": f"{half:g}", "unit": "deg", "role": "derived"},
        {"symbol": "\\text{ch}_{MC}", "name": "Mid-curve chainage", "value": f"{ch_mc:.3f}", "unit": u, "role": "derived"},
    ]

    # Plan-view plot: local frame with the curve bulging up (+y), symmetric about
    # the y-axis. Center O at the origin; PC left, PT right; PI above the
    # mid-curve point MC. Everything is derived here so the renderer draws — never
    # computes — the arc, tangents, long chord, radii and setting-out pegs.
    pc_x, pc_y = R * math.cos(alpha_pc), R * math.sin(alpha_pc)
    pt_x, pt_y = R * math.cos(math.pi / 2.0 - half_rad), R * math.sin(math.pi / 2.0 - half_rad)
    pi_y = R / math.cos(half_rad)
    chord_mid_y = R * math.cos(half_rad)
    n_arc = 48
    arc_pts = []
    for j in range(n_arc + 1):
        a = alpha_pc - (delta_rad) * (j / n_arc)
        arc_pts.append({"x": round(R * math.cos(a), 4), "y": round(R * math.sin(a), 4)})
    plot = {
        "kind": "circular_curve",
        "format": "svg",
        "storage_path": None,
        "length_unit": u,
        "radius": round(R, 4),
        "deflection_angle": round(delta, 4),
        "center": {"x": 0.0, "y": 0.0},
        "pc": {"x": round(pc_x, 4), "y": round(pc_y, 4), "station": round(ch_pc, 4)},
        "pt": {"x": round(pt_x, 4), "y": round(pt_y, 4), "station": round(ch_pt, 4)},
        "pi": {"x": 0.0, "y": round(pi_y, 4), "station": round(ch_pi, 4)},
        "mc": {"x": 0.0, "y": round(R, 4), "station": round(ch_mc, 4)},
        "chord_mid": {"x": 0.0, "y": round(chord_mid_y, 4)},
        "arc": arc_pts,
        "pegs": pegs,
        "external": round(E, 4),
        "mid_ordinate": round(M, 4),
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "A simple circular curve of constant radius R, tangent to both straights at the tangent points PC and PT.",
            "The deflection angle Δ is the angle between the two straights (0 < Δ < 180°); the curve turns through the same Δ.",
            "Chainage runs continuously along the alignment through the arc: ch_PT = ch_PC + arc length L.",
            "Radius, chainages and offsets share one length unit; degree of curve uses the arc definition (per 100 units).",
        ],
        "limitations": [
            "A simple (single-radius) curve only — no transition (spiral) or compound/reverse curves.",
            "Setting-out deflection angles assume the theodolite occupies PC and sights the back tangent; long chords between distant pegs may need sub-chording in the field.",
            "Superelevation and minimum-radius design checks (from design speed and side friction) are a separate calculation, not covered here.",
        ],
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="svy.circular_curve",
            module_version=VERSION,
            formula_id="curve_deflection",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="svy.circular_curve",
        version=VERSION,
        domain="surveying",
        schema=CircularCurveInput,
        fn=run,
        output_keys=[
            "tangent",
            "curve_length",
            "long_chord",
            "external",
            "mid_ordinate",
            "degree_of_curve",
            "pc_station",
            "pt_station",
        ],
        formula_ids=[
            "curve_tangent",
            "curve_arc_length",
            "curve_long_chord",
            "curve_external",
            "curve_mid_ordinate",
            "curve_degree",
            "curve_chainages",
            "curve_deflection",
        ],
    )
)
