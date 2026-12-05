"""hyd.manning — uniform (normal) flow in a prismatic open channel by the Manning
equation (Chow, *Open-Channel Hydraulics*, 1959; Manning, 1891).

The module handles **any common prismatic section** and solves for **whichever
quantity is unknown**:

    flow area:          A                       (from the section geometry)
    wetted perimeter:   P                        "        "
    hydraulic radius:   R = A / P
    mean velocity:      V = (1/n)·R^(2/3)·S^(1/2)      (Manning)
    discharge:          Q = V·A                         (continuity)
    top width:          T                        (from the section geometry)
    Froude number:      Fr = V / √(g·A/T)               → sub- / super-critical
    specific energy:    E = y + V² / (2g)

Sections
--------
* **trapezoidal**  A = (b + z·y)·y,  P = b + 2y√(1+z²),  T = b + 2zy
  (rectangular is the special case z = 0; triangular is b = 0)
* **circular** (pipe/culvert running part-full, diameter D, depth y ≤ D)
  fill angle  θ = 2·arccos(1 − 2y/D)
  A = (D²/8)(θ − sin θ),   P = D·θ/2,   T = D·sin(θ/2) = 2√(y(D − y))

Solve-for
---------
* **Q**            forward: discharge from a known depth (the default).
* **normal_depth** the depth carrying a target Q — an implicit solve done by
  bisection on the monotone Q(y), with the iterations shown as steps.
* **slope**        S = (Q·n / (A·R^(2/3)))²         (closed form)
* **roughness**    n = A·R^(2/3)·S^(1/2) / Q         (closed form)

SI units throughout (m, m/s, m³/s). Deterministic, self-checking and fully
transparent — the returned `steps[]` are a Worked Calculation sufficient to
reproduce every number by hand (docs/GUARDRAILS.md §4). The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.validation import Checks
from ...schemas.hydraulics.manning import ManningChannelInput

VERSION = "0.2.0"
_M = "m"
_M2 = "m²"
_M3S = "m³/s"
_MS = "m/s"
_G = 9.81  # gravitational acceleration, m/s²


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


def _geometry(shape: str, b: float, z: float, D: float | None, y: float):
    """Return (A, P, T, theta) for the section at depth y. theta is None except
    for circular. rect = z 0, triangular = b 0."""
    if shape == "circular":
        # Clamp the arccos argument against float round-off at y → 0 or y → D.
        arg = max(-1.0, min(1.0, 1.0 - 2.0 * y / D))
        theta = 2.0 * math.acos(arg)  # fill (subtended) angle, radians
        area = (D * D / 8.0) * (theta - math.sin(theta))
        perim = D * theta / 2.0
        top = D * math.sin(theta / 2.0)  # = 2√(y(D−y))
        return area, perim, top, theta
    if shape == "rectangular":
        z = 0.0
    elif shape == "triangular":
        b = 0.0
    area = (b + z * y) * y
    perim = b + 2.0 * y * math.sqrt(1.0 + z * z)
    top = b + 2.0 * z * y
    return area, perim, top, None


def _q_of(shape, b, z, D, y, n, S) -> float:
    """Bare Manning discharge at depth y (no steps) — used by the root-find."""
    area, perim, _t, _th = _geometry(shape, b, z, D, y)
    if area <= 0.0 or perim <= 0.0:
        return 0.0
    R = area / perim
    V = (1.0 / n) * R ** (2.0 / 3.0) * math.sqrt(S)
    return V * area


def _froude_note(Fr: float, regime: str) -> str:
    """State the Froude comparison for the exact regime happening."""
    if regime == "critical":
        return (
            f"Fr = {Fr:.3f} ≈ 1, so the flow is critical — the boundary between "
            "subcritical and supercritical, where a disturbance travels at the flow itself"
        )
    if regime == "subcritical":
        return (
            f"Fr = {Fr:.3f} < 1, so the flow is subcritical — slow and deep; "
            "a disturbance can still travel upstream"
        )
    return (
        f"Fr = {Fr:.3f} > 1, so the flow is supercritical — fast and shallow; "
        "a disturbance cannot travel upstream"
    )


def _solve_normal_depth(shape, b, z, D, n, S, target_Q, citation):
    """Find the depth y with Q(y) = target_Q by bisection on the monotone Q(y).

    Returns (y, steps, ok, detail). For a circular pipe the discharge peaks near
    y ≈ 0.94 D and then falls, so the bracket is taken on the sub-maximal branch
    (the conventional normal depth) and a target beyond the pipe's capacity is
    reported honestly rather than solved to a wrong number.
    """
    def q(yy: float) -> float:
        return _q_of(shape, b, z, D, yy, n, S)

    if shape == "circular":
        # Locate the max-discharge depth on a coarse scan; Q is monotone on
        # [lo, y_at_max], which is where the physical normal depth lives.
        samples = [D * i / 200.0 for i in range(1, 200)]
        hi, q_hi = max(((yy, q(yy)) for yy in samples), key=lambda t: t[1])
        lo = D * 1.0e-3
    else:
        lo = 1.0e-3
        hi = 1.0
        while q(hi) < target_Q and hi < 100.0:
            hi *= 2.0
        hi = min(hi, 100.0)
        q_hi = q(hi)
    q_lo = q(lo)

    intro = _step(
        "Discharge as a function of depth",
        r"Q(y) = \dfrac{1}{n}\,A(y)\,R(y)^{2/3}\,S^{1/2}",
        f"solve Q(y) = {target_Q:g} {_M3S} for the depth y",
        None, None, "manning_normal_depth", citation,
    )

    # Reachability: a target beyond the section's capacity is honest anomaly.
    if target_Q > q_hi + 1.0e-9:
        where = (
            f"at y = {hi:.3f} m (the circular max-discharge depth)"
            if shape == "circular"
            else f"at the {hi:g} m depth cap"
        )
        cap = _step(
            "Maximum available discharge",
            r"Q_{\max} = \max_{y} Q(y)",
            f"Q_max = {q_hi:.3f} {_M3S} {where} < target {target_Q:g} {_M3S}",
            round(q_hi, 3), _M3S, "manning_normal_depth", citation,
            note=(
                "Q(y) peaks near y ≈ 0.94 D and then falls, so the bracket is taken "
                "on the sub-maximal branch — even the peak discharge cannot reach "
                "the target, so no normal depth exists"
                if shape == "circular"
                else (
                    f"even at the {hi:g} m depth cap the section cannot carry the "
                    "target, so no normal depth exists"
                )
            ),
        )
        detail = (
            f"target discharge {target_Q:g} m³/s exceeds the maximum this section can carry "
            f"({q_hi:.3f} m³/s {where}) at S = {S:g}, n = {n:g}"
        )
        return None, [intro, cap], False, detail

    steps = [
        intro,
        _step(
            "Bracket the root",
            r"Q(y_{lo}) < Q_{target} < Q(y_{hi})",
            f"Q({lo:.3f}) = {q_lo:.3f} < {target_Q:g} < Q({hi:.3f}) = {q_hi:.3f}",
            None, None, "manning_normal_depth", citation,
        ),
    ]

    iters = 0
    shown = 0
    while iters < 80 and (hi - lo) > 1.0e-5:
        mid = 0.5 * (lo + hi)
        qm = q(mid)
        iters += 1
        if shown < 4:
            steps.append(
                _step(
                    f"Bisection iteration {iters}",
                    r"y \leftarrow \tfrac{1}{2}\,(y_{lo} + y_{hi})",
                    f"y = ½({lo:.4f} + {hi:.4f}) = {mid:.4f} m → Q = {qm:.3f} "
                    + (">" if qm > target_Q else "<")
                    + f" {target_Q:g} {_M3S}",
                    None, None, "manning_normal_depth", citation,
                )
            )
            shown += 1
        if qm > target_Q:
            hi = mid
        else:
            lo = mid

    y = 0.5 * (lo + hi)
    steps.append(
        _step(
            "Normal depth (converged)",
            r"y_n : \; Q(y_n) = Q_{target}",
            f"after {iters} bisection steps, y_n = {y:.3f} m  (Q = {q(y):.3f} ≈ {target_Q:g} {_M3S})",
            round(y, 3), _M, "manning_normal_depth", citation,
        )
    )
    return y, steps, True, None


def _anomaly(detail, model, steps, standard_citation):
    """Honest failure: a valid section whose target cannot be met. No fabricated
    numbers — the reason is shown in the steps and stated as a limitation."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "steady uniform (normal) flow — the water surface is parallel to the bed",
        ],
        "limitations": [detail],
        "steps": steps,
        "plots": [],
        "checks": [{"name": "target_reachable", "passed": False, "detail": detail}],
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.manning",
            module_version=VERSION,
            formula_id="manning_normal_depth",
            standard_citation=standard_citation,
        ),
    }


def run(model: ManningChannelInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — lengths and the target discharge in the units the exam gave
    # them, converted explicitly to the module's canonical m / m³/s.
    converted: dict[str, bool] = {"b": False, "diameter": False, "y": False, "target_Q": False}
    if model.b_unit == "mm" and model.b > 0:
        b_m = model.b / 1000.0
        model = model.model_copy(update={"b": b_m})
        converted["b"] = True
        steps.append(_step(
            "Bottom width in metres",
            r"b = b_{mm} / 1000",
            f"b = {model.b * 1000:g} mm ÷ 1000 = {b_m:g} m",
            round(b_m, 3), _M, "unit-width-mm-m", standard_citation,
            note="The exam drawing gives the width in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.diameter is not None and model.diameter_unit == "mm":
        d_m = model.diameter / 1000.0
        model = model.model_copy(update={"diameter": d_m})
        converted["diameter"] = True
        steps.append(_step(
            "Pipe diameter in metres",
            r"D = D_{mm} / 1000",
            f"D = {model.diameter * 1000:g} mm ÷ 1000 = {d_m:g} m",
            round(d_m, 3), _M, "unit-diameter-mm-m", standard_citation,
            note="The exam drawing gives the diameter in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.y is not None and model.y_unit == "mm":
        y_m = model.y / 1000.0
        model = model.model_copy(update={"y": y_m})
        converted["y"] = True
        steps.append(_step(
            "Flow depth in metres",
            r"y = y_{mm} / 1000",
            f"y = {model.y * 1000:g} mm ÷ 1000 = {y_m:g} m",
            round(y_m, 3), _M, "unit-depth-mm-m", standard_citation,
            note="The exam drawing gives the depth in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.target_Q is not None and model.target_Q_unit != "m3/s":
        q_si, q_note = flow_to_m3_s(model.target_Q, model.target_Q_unit)
        model = model.model_copy(update={"target_Q": q_si})
        converted["target_Q"] = True
        steps.append(_step(
            "Target discharge in m³/s",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note}",
            round(q_si, 6), _M3S, "unit-flow-to-m3s", standard_citation,
            note="The exam states the discharge in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))

    shape = model.shape
    b = model.b
    z = model.side_slope
    D = model.diameter
    y = model.y
    n = model.n
    S = model.bed_slope
    solve_for = model.solve_for
    target_Q = model.target_Q

    # ── 0. Resolve the unknown quantity ───────────────────────────────────────
    # normal_depth is implicit (iterate); its steps precede the geometry so the
    # trace reads: find the depth, then evaluate the section at that depth.
    if solve_for == "normal_depth":
        y, nd_steps, ok, detail = _solve_normal_depth(shape, b, z, D, n, S, target_Q, standard_citation)
        if not ok:
            return _anomaly(detail, model, steps + nd_steps, standard_citation)
        steps.extend(nd_steps)

    # ── 1-2. Section geometry at the (now known) depth y ──────────────────────
    # yf: the depth as displayed in the trace — 4 significant figures so a solved
    # normal depth reads cleanly (0.6757, not 0.675727) while the math below keeps
    # full precision. Given depths (2, 0.6, …) render identically to before.
    yf = f"{y:.4g}"
    area, perim, T, theta = _geometry(shape, b, z, D, y)
    if shape == "circular":
        steps.append(_step(
            "Fill angle",
            r"\theta = 2\arccos\!\left(1 - \dfrac{2y}{D}\right)",
            f"θ = 2·arccos(1 − 2·{yf}/{D:g}) = {theta:.4f} rad",
            round(theta, 4), "rad", "manning_circular_angle", standard_citation,
        ))
        steps.append(_step(
            "Flow area",
            r"A = \dfrac{D^{2}}{8}\,(\theta - \sin\theta)",
            f"A = ({D:g}²/8)·({theta:.4f} − sin {theta:.4f}) = {area:.3f} {_M2}",
            round(area, 3), _M2, "manning_circular_area", standard_citation,
        ))
        steps.append(_step(
            "Wetted perimeter",
            r"P = \dfrac{D\,\theta}{2}",
            f"P = {D:g}·{theta:.4f}/2 = {perim:.3f} {_M}",
            round(perim, 3), _M, "manning_circular_perimeter", standard_citation,
        ))
    else:
        steps.append(_step(
            "Flow area",
            r"A = (b + z\,y)\,y",
            f"A = ({b:g} + {z:g}·{yf})·{yf} = {area:.3f} {_M2}",
            round(area, 3), _M2, "manning_area", standard_citation,
        ))
        steps.append(_step(
            "Wetted perimeter",
            r"P = b + 2\,y\sqrt{1 + z^{2}}",
            f"P = {b:g} + 2·{yf}·√(1+{z:g}²) = {perim:.3f} {_M}",
            round(perim, 3), _M, "manning_wetted_perimeter", standard_citation,
        ))
    checks.assert_true("section_has_area", area > 0.0, "flow area A must be positive")
    checks.assert_true("positive_wetted_perimeter", perim > 0.0, "wetted perimeter P must be positive")

    # ── 3. Hydraulic radius ───────────────────────────────────────────────────
    R = area / perim
    steps.append(_step(
        "Hydraulic radius",
        r"R = \dfrac{A}{P}",
        f"R = {area:.3f}/{perim:.3f} = {R:.3f} {_M}",
        round(R, 3), _M, "manning_hydraulic_radius", standard_citation,
    ))

    # ── 3b. Invert Manning for the slope or roughness, if that is the unknown ──
    if solve_for == "slope":
        S = (target_Q * n / (area * R ** (2.0 / 3.0))) ** 2
        steps.append(_step(
            "Solve for the bed slope",
            r"S = \left(\dfrac{Q\,n}{A\,R^{2/3}}\right)^{2}",
            f"S = ({target_Q:g}·{n:g}/({area:.3f}·{R:.3f}^(2/3)))² = {S:.6g} m/m",
            round(S, 6), "m/m", "manning_slope", standard_citation,
        ))
    elif solve_for == "roughness":
        n = area * R ** (2.0 / 3.0) * math.sqrt(S) / target_Q
        steps.append(_step(
            "Solve for the roughness",
            r"n = \dfrac{A\,R^{2/3}\,S^{1/2}}{Q}",
            f"n = {area:.3f}·{R:.3f}^(2/3)·√{S:g}/{target_Q:g} = {n:.4f}",
            round(n, 4), "s·m^{-1/3}", "manning_roughness", standard_citation,
        ))

    # ── 4. Mean velocity — Manning's equation (SI form, k = 1.0) ───────────────
    V = (1.0 / n) * R ** (2.0 / 3.0) * math.sqrt(S)
    steps.append(_step(
        "Mean velocity (Manning)",
        r"V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}",
        f"V = (1/{n:g})·{R:.3f}^(2/3)·√{S:g} = {V:.3f} {_MS}",
        round(V, 3), _MS, "manning_velocity", standard_citation,
    ))
    checks.non_negative("velocity_positive", V, "V")

    # ── 5. Discharge — continuity ─────────────────────────────────────────────
    Q = V * area
    q_note = None
    if solve_for in ("normal_depth", "slope", "roughness"):
        q_note = f"recovers the target discharge ({Q:.3f} ≈ {target_Q:g} m³/s)"
        checks.assert_true(
            "recovers_target_Q",
            abs(Q - target_Q) <= max(1.0e-3 * target_Q, 1.0e-3),
            f"solved flow reproduces the target Q ({Q:.3f} vs {target_Q:g} m³/s)",
        )
    steps.append(_step(
        "Discharge (continuity)",
        r"Q = V\,A",
        f"Q = {V:.3f}·{area:.3f} = {Q:.3f} {_M3S}",
        round(Q, 3), _M3S, "manning_discharge", standard_citation, note=q_note,
    ))
    checks.non_negative("positive_discharge", Q, "Q")

    # ── 6. Top (free-surface) width ───────────────────────────────────────────
    if shape == "circular":
        steps.append(_step(
            "Top (free-surface) width",
            r"T = D\,\sin(\theta/2)",
            f"T = {D:g}·sin({theta:.4f}/2) = {T:.3f} {_M}",
            round(T, 3), _M, "manning_top_width", standard_citation,
        ))
    else:
        steps.append(_step(
            "Top (free-surface) width",
            r"T = b + 2\,z\,y",
            f"T = {b:g} + 2·{z:g}·{yf} = {T:.3f} {_M}",
            round(T, 3), _M, "manning_top_width", standard_citation,
        ))

    # ── 7. Froude number → flow regime (hydraulic depth D_h = A / T) ──────────
    # Guard the near-full circular limit where the free surface closes (T → 0).
    Th = T if T > 1.0e-9 else 1.0e-9
    Dh = area / Th
    Fr = V / math.sqrt(_G * Dh)
    regime = (
        "critical"
        if abs(Fr - 1.0) < 1.0e-6
        else ("subcritical" if Fr < 1.0 else "supercritical")
    )
    if shape == "circular" and D and y >= 0.98 * D:
        limitations.append(
            "near full-bore (y ≥ 0.98 D): the free surface closes, so the top width, "
            "Froude number and specific energy of open-channel flow lose meaning — treat "
            "as pressurised pipe flow."
        )
    steps.append(_step(
        "Froude number and flow regime",
        r"Fr = \dfrac{V}{\sqrt{g\,A/T}}",
        f"Fr = {V:.3f}/√({_G:g}·{area:.3f}/{T:.3f}) = {Fr:.3f} → {regime}",
        round(Fr, 3), None, "manning_froude", standard_citation,
        note=_froude_note(Fr, regime),
    ))

    # ── 8. Specific energy (depth + velocity head) ────────────────────────────
    E = y + V * V / (2.0 * _G)
    steps.append(_step(
        "Specific energy",
        r"E = y + \dfrac{V^{2}}{2g}",
        f"E = {yf} + {V:.3f}²/(2·{_G:g}) = {E:.3f} {_M}",
        round(E, 3), _M, "manning_specific_energy", standard_citation,
    ))

    # ── Results — solved unknown first (when there is one), then the headline ──
    headline = [
        {"key": "Q", "symbol": "Q", "value": round(Q, 3), "unit": _M3S, "classification": "result"},
        {"key": "V", "symbol": "V", "value": round(V, 3), "unit": _MS, "classification": "result"},
        {"key": "R", "symbol": "R", "value": round(R, 3), "unit": _M, "classification": "result"},
        {"key": "Fr", "symbol": "Fr", "value": round(Fr, 3), "unit": "", "classification": "result"},
    ]
    solved = []
    if solve_for == "normal_depth":
        solved = [{"key": "y_n", "symbol": "y_n", "value": round(y, 3), "unit": _M, "classification": "result"}]
    elif solve_for == "slope":
        solved = [{"key": "S", "symbol": "S", "value": round(S, 6), "unit": "m/m", "classification": "result"}]
    elif solve_for == "roughness":
        solved = [{"key": "n", "symbol": "n", "value": round(n, 4), "unit": "s·m^{-1/3}", "classification": "result"}]
    results = solved + headline

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    y_role = "derived" if solve_for == "normal_depth" or converted["y"] else "given"
    n_role = "derived" if solve_for == "roughness" else "given"
    s_role = "derived" if solve_for == "slope" else "given"
    parameters = []
    if shape == "circular":
        parameters.append({"symbol": "D", "name": "Pipe diameter", "value": f"{D:g}", "unit": _M, "role": "derived" if converted["diameter"] else "given"})
        parameters.append({"symbol": "θ", "name": "Fill (subtended) angle", "value": f"{theta:.4f}", "unit": "rad", "role": "derived"})
    else:
        parameters.append({"symbol": "b", "name": "Bottom width", "value": f"{b:g}", "unit": _M, "role": "derived" if converted["b"] else "given"})
        parameters.append({"symbol": "z", "name": "Side slope (z H : 1 V)", "value": f"{z:g}", "unit": "", "role": "given"})
    parameters.append({"symbol": "y", "name": "Flow (normal) depth", "value": f"{y:g}" if y_role == "given" else f"{y:.3f}", "unit": _M, "role": y_role})
    parameters.append({"symbol": "n", "name": "Manning roughness", "value": f"{n:g}" if n_role == "given" else f"{n:.4f}", "unit": "s·m^{-1/3}", "role": n_role})
    parameters.append({"symbol": "S", "name": "Bed slope", "value": f"{S:g}" if s_role == "given" else f"{S:.6g}", "unit": "m/m", "role": s_role})
    if solve_for != "Q":
        parameters.append({"symbol": "Q*", "name": "Target discharge", "value": f"{target_Q:g}", "unit": _M3S, "role": "derived" if converted["target_Q"] else "given"})
    parameters.extend([
        {"symbol": "A", "name": "Flow area", "value": f"{area:.3f}", "unit": _M2, "role": "derived"},
        {"symbol": "P", "name": "Wetted perimeter", "value": f"{perim:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "R", "name": "Hydraulic radius", "value": f"{R:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "V", "name": "Mean velocity", "value": f"{V:.3f}", "unit": _MS, "role": "derived"},
        {"symbol": "Q", "name": "Discharge", "value": f"{Q:.3f}", "unit": _M3S, "role": "derived"},
        {"symbol": "T", "name": "Top width", "value": f"{T:.3f}", "unit": _M, "role": "derived"},
        {"symbol": "Fr", "name": "Froude number", "value": f"{Fr:.3f}", "unit": "", "role": "derived"},
        {"symbol": "E", "name": "Specific energy", "value": f"{E:.3f}", "unit": _M, "role": "derived"},
    ])

    assumptions = [
        "steady uniform (normal) flow — the water surface is parallel to the bed",
        f"prismatic {shape} channel with constant cross-section, roughness and slope",
        "Manning's n constant over the wetted perimeter (fully turbulent, rough boundary)",
        "hydrostatic pressure distribution; SI form of Manning (k = 1.0)",
    ]
    if solve_for == "normal_depth":
        assumptions.append("normal depth found by bisection on the monotone Q(y); iterations shown above")

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "channel_section",
                "format": "svg",
                "storage_path": None,
                "shape": shape,
                "b": round(b, 3),
                "y": round(y, 3),
                "side_slope": round(z, 3),
                "diameter": round(D, 3) if D else None,
                "top_width": round(T, 3),
                "area": round(area, 3),
                "wetted_perimeter": round(perim, 3),
                "hydraulic_radius": round(R, 3),
                "froude": round(Fr, 3),
                "regime": regime,
                "length_unit": _M,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.manning",
            module_version=VERSION,
            formula_id="manning_discharge",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.manning",
        version=VERSION,
        domain="hydraulics",
        schema=ManningChannelInput,
        fn=run,
        output_keys=["Q", "V", "R", "Fr"],
        formula_ids=[
            "manning_area",
            "manning_wetted_perimeter",
            "manning_circular_angle",
            "manning_circular_area",
            "manning_circular_perimeter",
            "manning_hydraulic_radius",
            "manning_velocity",
            "manning_discharge",
            "manning_top_width",
            "manning_froude",
            "manning_specific_energy",
            "manning_normal_depth",
            "manning_slope",
            "manning_roughness",
        ],
    )
)
