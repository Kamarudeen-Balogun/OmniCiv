"""hyd.pipe_flow — head loss in a pressurised (full-bore) pipe, by Darcy–Weisbach
(with the Colebrook–White or Swamee–Jain friction factor) or Hazen–Williams.

The module handles **any pipe / fluid configuration** and solves for **whichever
quantity is unknown**:

    velocity:        V  = Q / A ,  A = (π/4) D²                (continuity)
    Reynolds number: Re = V D / ν              → laminar / transitional / turbulent
    friction factor: f  = 64/Re (laminar)  |  Colebrook–White / Swamee–Jain (turbulent)
    friction loss:   hf = f (L/D) V² / 2g                      (Darcy–Weisbach)
                     hf = 10.67 L Q^1.852 / (C^1.852 D^4.87)   (Hazen–Williams, SI)
    minor loss:      h_minor = ΣK V² / 2g
    total head loss: h  = hf + h_minor

Solve-for
---------
* **head_loss**  forward: the head lost driving a known discharge / velocity down a
  known pipe (the default; Darcy still iterates for f).
* **flow**       the discharge a known available head can drive through a known pipe
  — implicit, solved by bisection on the monotone h(Q) (Hazen–Williams with no
  minor losses has a closed form, shown directly).
* **diameter**   the pipe size that keeps the head loss within a budget for a known
  discharge — implicit, bisection on the monotone-decreasing h(D) (Hazen–Williams
  with no minor losses closed form).

SI units throughout (m, m/s, m³/s; roughness ε input in mm; ν in m²/s).
Deterministic, self-checking and fully transparent — the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.validation import Checks
from ...schemas.hydraulics.pipe_flow import PipeFlowInput

VERSION = "0.1.0"
_M = "m"
_M2 = "m²"
_M3S = "m³/s"
_MS = "m/s"
_G = 9.81  # gravitational acceleration, m/s²

# Regime thresholds on the pipe Reynolds number (Re = VD/ν).
_RE_LAMINAR = 2300.0   # ≤ this: laminar (Hagen–Poiseuille, f = 64/Re)
_RE_TURBULENT = 4000.0  # ≥ this: fully turbulent; between the two = transitional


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


def _regime_note(Re: float, relation: str) -> str:
    """State the Reynolds comparison for the friction-factor relation used."""
    if Re < _RE_TURBULENT:
        return (
            f"Re = {Re:,.0f} lies in the transitional range (2300–4000), so the "
            f"{relation} relation is used anyway and the head loss is indicative — "
            "see the limitation"
        )
    return (
        f"Re = {Re:,.0f} ≥ 4000, so the flow is fully turbulent and the "
        f"{relation} relation applies"
    )


# ── Friction-factor relations ──────────────────────────────────────────────────

def _f_swamee_jain(Re: float, rel: float) -> float:
    """Explicit Swamee–Jain approximation to Colebrook–White (turbulent)."""
    return 0.25 / (math.log10(rel / 3.7 + 5.74 / Re ** 0.9)) ** 2


def _f_colebrook(Re: float, rel: float, tol: float = 1.0e-10, max_iter: int = 60):
    """Solve the implicit Colebrook–White relation

        1/√f = −2 log₁₀( ε/(3.7 D) + 2.51 / (Re √f) )

    by fixed-point iteration, seeded from Swamee–Jain. Returns (f, history) where
    history is a list of (iteration, f) for the trace."""
    f = _f_swamee_jain(Re, rel)
    history: list[tuple[int, float]] = []
    for i in range(max_iter):
        rhs = -2.0 * math.log10(rel / 3.7 + 2.51 / (Re * math.sqrt(f)))
        f_new = 1.0 / (rhs * rhs)
        history.append((i + 1, f_new))
        if abs(f_new - f) < tol:
            f = f_new
            break
        f = f_new
    return f, history


def _evaluate(method, L, D, Q, eps_m, nu, C, minor_K, fmodel) -> dict:
    """Bare hydraulics at a given (D, Q) — no steps. Used by the forward trace and
    by the flow / diameter root-finds."""
    A = math.pi / 4.0 * D * D
    V = Q / A
    Re = V * D / nu
    if method == "hazen_williams":
        hf = 10.67 * L * Q ** 1.852 / (C ** 1.852 * D ** 4.87)
        f = None
        regime = "turbulent"  # Hazen–Williams presumes fully turbulent water flow
    else:
        rel = eps_m / D
        if Re < _RE_LAMINAR:
            f = 64.0 / Re
            regime = "laminar"
        else:
            f = _f_swamee_jain(Re, rel) if fmodel == "swamee_jain" else _f_colebrook(Re, rel)[0]
            regime = "transitional" if Re < _RE_TURBULENT else "turbulent"
        hf = f * (L / D) * V * V / (2.0 * _G)
    h_minor = minor_K * V * V / (2.0 * _G)
    return {"A": A, "V": V, "Re": Re, "f": f, "regime": regime,
            "hf": hf, "h_minor": h_minor, "h_total": hf + h_minor}


# ── Implicit solves (bisection on the monotone head-loss functions) ─────────────

def _solve_flow(method, L, D, eps_m, nu, C, minor_K, fmodel, target_h, citation):
    """Find Q with h(Q) = target_h by bisection on the monotone-increasing h(Q).
    Returns (Q, steps, ok, detail)."""
    def h(QQ: float) -> float:
        return _evaluate(method, L, D, QQ, eps_m, nu, C, minor_K, fmodel)["h_total"]

    intro = _step(
        "Available head sets the discharge",
        r"h(Q) = h_f(Q) + \textstyle\sum K\,\dfrac{V^2}{2g}",
        f"solve h(Q) = {target_h:g} {_M} for the discharge Q",
        None, None, "pipe_solve_flow", citation,
    )

    # Hazen–Williams with no minor losses inverts in closed form.
    if method == "hazen_williams" and minor_K == 0.0:
        Q = (target_h * C ** 1.852 * D ** 4.87 / (10.67 * L)) ** (1.0 / 1.852)
        closed = _step(
            "Invert Hazen–Williams for the discharge",
            r"Q = \left(\dfrac{h_f\,C^{1.852}\,D^{4.87}}{10.67\,L}\right)^{1/1.852}",
            f"Q = ({target_h:g}·{C:g}^1.852·{D:g}^4.87/(10.67·{L:g}))^(1/1.852) = {Q:.4f} {_M3S}",
            round(Q, 4), _M3S, "pipe_solve_flow", citation,
        )
        return Q, [intro, closed], True, None

    lo, hi = 1.0e-9, 1.0e-3
    while h(hi) < target_h and hi < 1.0e6:
        hi *= 2.0
    if h(hi) < target_h - 1.0e-9:
        detail = (
            f"available head {target_h:g} m would require a discharge beyond {hi:g} m³/s "
            f"through this pipe — check the inputs"
        )
        return None, [intro, _step(
            "Target not reachable",
            r"h(Q) \le h_{avail}",
            f"h(Q) reaches only {h(hi):.3f} m at Q = {hi:g} m³/s, below the available "
            f"{target_h:g} m — the head would drive a discharge beyond the search cap; check the inputs",
            None, None, "pipe_solve_flow", citation,
        )], False, detail

    steps = [
        intro,
        _step(
            "Bracket the root",
            r"h(Q_{lo}) < h_{avail} < h(Q_{hi})",
            f"h({lo:.2g}) = {h(lo):.3f} < {target_h:g} < h({hi:g}) = {h(hi):.3f} {_M}",
            None, None, "pipe_solve_flow", citation,
        ),
    ]
    iters = shown = 0
    while iters < 100 and (hi - lo) > 1.0e-9:
        mid = 0.5 * (lo + hi)
        hm = h(mid)
        iters += 1
        if shown < 4:
            steps.append(_step(
                f"Bisection iteration {iters}",
                r"Q \leftarrow \tfrac12 (Q_{lo} + Q_{hi})",
                f"Q = ½({lo:.5f} + {hi:.5f}) = {mid:.5f} → h = {hm:.3f} "
                + (">" if hm > target_h else "<") + f" {target_h:g} {_M}",
                None, None, "pipe_solve_flow", citation,
            ))
            shown += 1
        if hm > target_h:
            hi = mid
        else:
            lo = mid
    Q = 0.5 * (lo + hi)
    steps.append(_step(
        "Discharge (converged)",
        r"Q : \; h(Q) = h_{avail}",
        f"after {iters} bisection steps, Q = {Q:.4f} {_M3S}  (h = {h(Q):.3f} ≈ {target_h:g} {_M})",
        round(Q, 4), _M3S, "pipe_solve_flow", citation,
    ))
    return Q, steps, True, None


def _solve_diameter(method, L, Q, eps_m, nu, C, minor_K, fmodel, target_h, citation):
    """Find D with h(D) = target_h by bisection on the monotone-decreasing h(D).
    Returns (D, steps, ok, detail)."""
    def h(DD: float) -> float:
        return _evaluate(method, L, DD, Q, eps_m, nu, C, minor_K, fmodel)["h_total"]

    intro = _step(
        "Head budget sets the diameter",
        r"h(D) = h_f(D) + \textstyle\sum K\,\dfrac{V^2}{2g}",
        f"solve h(D) = {target_h:g} {_M} for the smallest adequate diameter D",
        None, None, "pipe_solve_diameter", citation,
    )

    if method == "hazen_williams" and minor_K == 0.0:
        D = (10.67 * L * Q ** 1.852 / (C ** 1.852 * target_h)) ** (1.0 / 4.87)
        if D > 10.0:
            detail = (
                f"keeping the head loss within {target_h:g} m would need a pipe wider than "
                f"10 m (D ≈ {D:.2f} m) for Q = {Q:g} m³/s — check the inputs"
            )
            return None, [intro, _step(
                "Target not reachable",
                r"D \le 10\ \mathrm{m}",
                f"D ≈ {D:.2f} m would be needed to keep the loss within {target_h:g} m — "
                "wider than the 10 m pipe cap; check the inputs",
                None, None, "pipe_solve_diameter", citation,
            )], False, detail
        closed = _step(
            "Invert Hazen–Williams for the diameter",
            r"D = \left(\dfrac{10.67\,L\,Q^{1.852}}{C^{1.852}\,h_f}\right)^{1/4.87}",
            f"D = (10.67·{L:g}·{Q:g}^1.852/({C:g}^1.852·{target_h:g}))^(1/4.87) = {D:.4f} {_M}",
            round(D, 4), _M, "pipe_solve_diameter", citation,
        )
        return D, [intro, closed], True, None

    lo, hi = 1.0e-3, 10.0  # 1 mm … 10 m (the schema's diameter cap)
    if h(hi) > target_h + 1.0e-9:
        detail = (
            f"keeping the head loss within {target_h:g} m would need a pipe wider than "
            f"10 m for Q = {Q:g} m³/s (even a 10 m pipe loses {h(hi):.3f} m) — check the inputs"
        )
        return None, [intro, _step(
            "Target not reachable",
            r"D \le 10\ \mathrm{m}",
            f"even a 10 m pipe loses {h(hi):.3f} m > {target_h:g} m for Q = {Q:g} m³/s — "
            "no pipe within the 10 m cap keeps the loss in budget; check the inputs",
            None, None, "pipe_solve_diameter", citation,
        )], False, detail

    steps = [
        intro,
        _step(
            "Bracket the root",
            r"h(D_{hi}) < h_{budget} < h(D_{lo})",
            f"h({hi:g}) = {h(hi):.3f} < {target_h:g} < h({lo:g}) = {h(lo):.1f} {_M}",
            None, None, "pipe_solve_diameter", citation,
        ),
    ]
    iters = shown = 0
    while iters < 100 and (hi - lo) > 1.0e-7:
        mid = 0.5 * (lo + hi)
        hm = h(mid)
        iters += 1
        if shown < 4:
            steps.append(_step(
                f"Bisection iteration {iters}",
                r"D \leftarrow \tfrac12 (D_{lo} + D_{hi})",
                f"D = ½({lo:.5f} + {hi:.5f}) = {mid:.5f} → h = {hm:.3f} "
                + (">" if hm > target_h else "<") + f" {target_h:g} {_M}",
                None, None, "pipe_solve_diameter", citation,
            ))
            shown += 1
        # h decreases with D: if the loss is still too big, the pipe must be wider.
        if hm > target_h:
            lo = mid
        else:
            hi = mid
    D = 0.5 * (lo + hi)
    steps.append(_step(
        "Diameter (converged)",
        r"D : \; h(D) = h_{budget}",
        f"after {iters} bisection steps, D = {D:.4f} {_M}  (h = {h(D):.3f} ≈ {target_h:g} {_M})",
        round(D, 4), _M, "pipe_solve_diameter", citation,
    ))
    return D, steps, True, None


# ── Plot data ────────────────────────────────────────────────────────────────

def _logspace(a: float, b: float, n: int) -> list[float]:
    la, lb = math.log10(a), math.log10(b)
    return [10.0 ** (la + (lb - la) * i / (n - 1)) for i in range(n)]


def _moody_curves(rel: float, fmodel: str):
    """Laminar line (64/Re) and the turbulent Colebrook curve for this relative
    roughness — the data behind a Moody chart with the operating point marked."""
    laminar = [{"Re": round(re, 1), "f": round(64.0 / re, 5)} for re in _logspace(500.0, _RE_LAMINAR, 16)]
    turbulent = []
    for re in _logspace(_RE_TURBULENT, 1.0e8, 44):
        f = _f_swamee_jain(re, rel) if fmodel == "swamee_jain" else _f_colebrook(re, rel)[0]
        turbulent.append({"Re": round(re, 1), "f": round(f, 5)})
    return laminar, turbulent


def _system_curve(method, L, D, eps_m, nu, C, minor_K, fmodel, Q_op):
    """Head loss vs discharge (the pipe system curve) around the operating point."""
    pts = []
    for i in range(41):
        QQ = Q_op * (0.05 + 1.95 * i / 40.0)
        pts.append({"Q": round(QQ, 5), "hf": round(_evaluate(method, L, D, QQ, eps_m, nu, C, minor_K, fmodel)["h_total"], 4)})
    return pts


def _anomaly(detail, model, steps, standard_citation):
    """Honest failure: a valid pipe whose target cannot be met. No fabricated
    numbers — the reason is shown in the steps and stated as a limitation."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": ["steady, incompressible, full-bore flow in a straight prismatic pipe"],
        "limitations": [detail],
        "steps": steps,
        "plots": [],
        "checks": [{"name": "target_reachable", "passed": False, "detail": detail}],
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.pipe_flow",
            module_version=VERSION,
            formula_id="pipe_darcy_weisbach",
            standard_citation=standard_citation,
        ),
    }


def run(model: PipeFlowInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — lengths, discharge and available head in the units the exam
    # gave them, converted explicitly to the module's canonical m / m³/s.
    # (A diameter or a discharge that is the unknown is not converted —
    # it is solved in m / m³/s.)
    converted: dict[str, bool] = {"L": False, "D": False, "Q": False, "hf_available": False}
    if model.L_unit == "mm":
        l_m = model.L / 1000.0
        model = model.model_copy(update={"L": l_m})
        converted["L"] = True
        steps.append(_step(
            "Pipe length in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.L * 1000:g} mm ÷ 1000 = {l_m:g} m",
            round(l_m, 3), _M, "unit-length-mm-m", standard_citation,
            note="The exam drawing gives the length in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.D is not None and model.D_unit == "mm":
        d_m = model.D / 1000.0
        model = model.model_copy(update={"D": d_m})
        converted["D"] = True
        steps.append(_step(
            "Pipe diameter in metres",
            r"D = D_{mm} / 1000",
            f"D = {model.D * 1000:g} mm ÷ 1000 = {d_m:g} m",
            round(d_m, 3), _M, "unit-diameter-mm-m", standard_citation,
            note="The exam drawing gives the diameter in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))
    if model.Q is not None and model.Q_unit != "m3/s":
        q_si, q_note = flow_to_m3_s(model.Q, model.Q_unit)
        model = model.model_copy(update={"Q": q_si})
        converted["Q"] = True
        steps.append(_step(
            "Discharge in m³/s",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note}",
            round(q_si, 6), _M3S, "unit-flow-to-m3s", standard_citation,
            note="The exam states the discharge in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))
    if model.hf_available is not None and model.hf_available_unit == "mm":
        h_m = model.hf_available / 1000.0
        model = model.model_copy(update={"hf_available": h_m})
        converted["hf_available"] = True
        steps.append(_step(
            "Available head in metres",
            r"h_f = h_{f,mm} / 1000",
            f"h_f = {model.hf_available * 1000:g} mm ÷ 1000 = {h_m:g} m",
            round(h_m, 3), _M, "unit-head-mm-m", standard_citation,
            note="The exam states the available head in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    method = model.method
    solve_for = model.solve_for
    fmodel = model.friction_model
    L = model.L
    D = model.D
    Q = model.Q
    eps_m = model.roughness / 1000.0  # mm → m
    nu = model.nu
    C = model.hw_C
    K = model.minor_K
    target_h = model.hf_available
    is_hw = method == "hazen_williams"

    # ── 0. Resolve the unknown (flow or diameter) — implicit solves shown first ─
    if solve_for == "flow":
        Q, s, ok, detail = _solve_flow(method, L, D, eps_m, nu, C, K, fmodel, target_h, standard_citation)
        if not ok:
            return _anomaly(detail, model, steps + s, standard_citation)
        steps.extend(s)
    elif solve_for == "diameter":
        D, s, ok, detail = _solve_diameter(method, L, Q, eps_m, nu, C, K, fmodel, target_h, standard_citation)
        if not ok:
            return _anomaly(detail, model, steps + s, standard_citation)
        steps.extend(s)

    # ── 1. Cross-section & mean velocity (continuity) ─────────────────────────
    area = math.pi / 4.0 * D * D
    steps.append(_step(
        "Flow area",
        r"A = \dfrac{\pi}{4}\,D^{2}",
        f"A = (π/4)·{D:.4g}² = {area:.5f} {_M2}",
        round(area, 5), _M2, "pipe_area", standard_citation,
    ))
    if model.V is not None and model.Q is None and solve_for == "head_loss":
        # velocity given directly; discharge follows from continuity
        V = model.V
        Q = V * area
        steps.append(_step(
            "Discharge from velocity (continuity)",
            r"Q = V\,A",
            f"Q = {V:g}·{area:.5f} = {Q:.5f} {_M3S}",
            round(Q, 5), _M3S, "pipe_continuity", standard_citation,
        ))
    else:
        V = Q / area
        steps.append(_step(
            "Mean velocity (continuity)",
            r"V = \dfrac{Q}{A}",
            f"V = {Q:.5g}/{area:.5f} = {V:.4f} {_MS}",
            round(V, 4), _MS, "pipe_velocity", standard_citation,
        ))
    checks.non_negative("velocity_positive", V, "V")

    # ── 2. Head loss ──────────────────────────────────────────────────────────
    Re = V * D / nu
    f = None
    if is_hw:
        hf = 10.67 * L * Q ** 1.852 / (C ** 1.852 * D ** 4.87)
        regime = "turbulent"
        steps.append(_step(
            "Head loss (Hazen–Williams)",
            r"h_f = \dfrac{10.67\,L\,Q^{1.852}}{C^{1.852}\,D^{4.87}}",
            f"h_f = 10.67·{L:g}·{Q:.4g}^1.852/({C:g}^1.852·{D:.4g}^4.87) = {hf:.4f} {_M}",
            round(hf, 4), _M, "pipe_hazen_williams", standard_citation,
            note="Hazen–Williams presumes fully turbulent water flow — no Reynolds "
                 "number is computed, so no laminar/transitional branch applies here",
        ))
        limitations.append(
            "Hazen–Williams is an empirical water-only correlation (≈10–25 °C, turbulent); "
            "for other fluids or laminar flow use the Darcy–Weisbach method."
        )
    else:
        rel = eps_m / D
        steps.append(_step(
            "Reynolds number",
            r"Re = \dfrac{V\,D}{\nu}",
            f"Re = {V:.4f}·{D:.4g}/{nu:g} = {Re:,.0f}",
            round(Re, 0), None, "pipe_reynolds", standard_citation,
        ))
        if Re < _RE_LAMINAR:
            f = 64.0 / Re
            regime = "laminar"
            steps.append(_step(
                "Friction factor (laminar, Hagen–Poiseuille)",
                r"f = \dfrac{64}{Re}",
                f"Re = {Re:,.0f} < 2300 ⇒ laminar; f = 64/{Re:,.0f} = {f:.5f}",
                round(f, 5), None, "pipe_friction_laminar", standard_citation,
            ))
        elif fmodel == "swamee_jain":
            f = _f_swamee_jain(Re, rel)
            regime = "transitional" if Re < _RE_TURBULENT else "turbulent"
            steps.append(_step(
                "Friction factor (Swamee–Jain, explicit)",
                r"f = \dfrac{0.25}{\left[\log_{10}\!\left(\dfrac{\varepsilon}{3.7 D} + \dfrac{5.74}{Re^{0.9}}\right)\right]^{2}}",
                f"f = 0.25/[log₁₀({rel:.3g}/3.7 + 5.74/{Re:,.0f}^0.9)]² = {f:.5f}",
                round(f, 5), None, "pipe_friction_swamee_jain", standard_citation,
                note=_regime_note(Re, "Swamee–Jain"),
            ))
        else:
            f, history = _f_colebrook(Re, rel)
            regime = "transitional" if Re < _RE_TURBULENT else "turbulent"
            steps.append(_step(
                "Friction factor (Colebrook–White, implicit)",
                r"\dfrac{1}{\sqrt f} = -2\log_{10}\!\left(\dfrac{\varepsilon}{3.7 D} + \dfrac{2.51}{Re\sqrt f}\right)",
                f"iterate on f for ε/D = {rel:.3g}, Re = {Re:,.0f} (seed = Swamee–Jain)",
                None, None, "pipe_friction_colebrook", standard_citation,
                note=_regime_note(Re, "Colebrook–White"),
            ))
            for i, fv in history[:4]:
                steps.append(_step(
                    f"Colebrook iteration {i}",
                    r"f \leftarrow \left[-2\log_{10}\!\left(\dfrac{\varepsilon}{3.7D} + \dfrac{2.51}{Re\sqrt f}\right)\right]^{-2}",
                    f"f = {fv:.6f}",
                    round(fv, 6), None, "pipe_friction_colebrook", standard_citation,
                ))
            steps.append(_step(
                "Friction factor (converged)",
                r"f",
                f"after {len(history)} iterations, f = {f:.5f}",
                round(f, 5), None, "pipe_friction_colebrook", standard_citation,
            ))
        if _RE_LAMINAR <= Re < _RE_TURBULENT:
            limitations.append(
                f"Re = {Re:,.0f} lies in the transitional range (2300–4000) where the friction "
                "factor is uncertain; treat the head loss as indicative."
            )
        hf = f * (L / D) * V * V / (2.0 * _G)
        steps.append(_step(
            "Head loss (Darcy–Weisbach)",
            r"h_f = f\,\dfrac{L}{D}\,\dfrac{V^{2}}{2g}",
            f"h_f = {f:.5f}·({L:g}/{D:.4g})·{V:.4f}²/(2·{_G:g}) = {hf:.4f} {_M}",
            round(hf, 4), _M, "pipe_darcy_weisbach", standard_citation,
        ))
    checks.non_negative("positive_friction_loss", hf, "hf")

    # ── 3. Minor (local) losses, if any ───────────────────────────────────────
    h_minor = K * V * V / (2.0 * _G)
    if K > 0.0:
        steps.append(_step(
            "Minor (local) losses",
            r"h_{minor} = \textstyle\sum K\,\dfrac{V^{2}}{2g}",
            f"h_minor = {K:g}·{V:.4f}²/(2·{_G:g}) = {h_minor:.4f} {_M}",
            round(h_minor, 4), _M, "pipe_minor_losses", standard_citation,
        ))
    h_total = hf + h_minor
    total_note = None
    if solve_for in ("flow", "diameter"):
        total_note = f"recovers the available head ({h_total:.3f} ≈ {target_h:g} m)"
        checks.assert_true(
            "recovers_target_head",
            abs(h_total - target_h) <= max(1.0e-3 * target_h, 1.0e-3),
            f"solved result reproduces the available head ({h_total:.3f} vs {target_h:g} m)",
        )
    k_note = (
        f"ΣK = {K:g} > 0, so the minor losses add to the friction loss"
        if K > 0.0
        else "ΣK = 0, so there are no minor losses — the total head loss is the friction loss alone"
    )
    steps.append(_step(
        "Total head loss",
        r"h = h_f + h_{minor}" if K > 0.0 else r"h = h_f",
        f"h = {hf:.4f}" + (f" + {h_minor:.4f}" if K > 0.0 else "") + f" = {h_total:.4f} {_M}",
        round(h_total, 4), _M, "pipe_total_head", standard_citation,
        note=(f"{total_note}; {k_note}" if total_note is not None else k_note),
    ))
    checks.non_negative("positive_total_head", h_total, "h")

    # ── 4. Hydraulic gradient (energy slope) ──────────────────────────────────
    S_h = h_total / L
    steps.append(_step(
        "Hydraulic gradient",
        r"S = \dfrac{h}{L}",
        f"S = {h_total:.4f}/{L:g} = {S_h:.5g} m/m",
        round(S_h, 5), "m/m", "pipe_hydraulic_gradient", standard_citation,
    ))

    # ── Results — solved unknown first (when there is one), then the headline ──
    headline = [
        {"key": "hf", "symbol": "h_f", "value": round(hf, 4), "unit": _M, "classification": "result"},
    ]
    if K > 0.0:
        headline.append({"key": "h_minor", "symbol": "h_minor", "value": round(h_minor, 4), "unit": _M, "classification": "result"})
    headline.append({"key": "h", "symbol": "h", "value": round(h_total, 4), "unit": _M, "classification": "result"})
    headline.append({"key": "V", "symbol": "V", "value": round(V, 4), "unit": _MS, "classification": "result"})
    if not is_hw:
        headline.append({"key": "Re", "symbol": "Re", "value": round(Re, 0), "unit": "", "classification": "result"})
        headline.append({"key": "f", "symbol": "f", "value": round(f, 5), "unit": "", "classification": "result"})

    solved = []
    if solve_for == "flow":
        solved = [{"key": "Q", "symbol": "Q", "value": round(Q, 4), "unit": _M3S, "classification": "result"}]
    elif solve_for == "diameter":
        solved = [{"key": "D", "symbol": "D", "value": round(D, 4), "unit": _M, "classification": "result"}]
    results = solved + headline

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    d_role = "derived" if solve_for == "diameter" or converted["D"] else "given"
    q_role = "derived" if solve_for == "flow" or converted["Q"] else ("derived" if (model.Q is None and model.V is not None) else "given")
    parameters = [
        {"symbol": "L", "name": "Pipe length", "value": f"{L:g}", "unit": _M, "role": "derived" if converted["L"] else "given"},
        {"symbol": "D", "name": "Diameter", "value": f"{D:g}" if d_role == "given" else f"{D:.4f}", "unit": _M, "role": d_role},
        {"symbol": "Q", "name": "Discharge", "value": f"{Q:g}" if q_role == "given" else f"{Q:.4f}", "unit": _M3S, "role": q_role},
        {"symbol": "A", "name": "Flow area", "value": f"{area:.5f}", "unit": _M2, "role": "derived"},
        {"symbol": "V", "name": "Mean velocity", "value": f"{V:.4f}", "unit": _MS, "role": "derived"},
    ]
    if is_hw:
        parameters.append({"symbol": "C", "name": "Hazen–Williams coefficient", "value": f"{C:g}", "unit": "", "role": "given"})
    else:
        parameters.append({"symbol": "ε", "name": "Absolute roughness", "value": f"{model.roughness:g}", "unit": "mm", "role": "given"})
        parameters.append({"symbol": "ν", "name": "Kinematic viscosity", "value": f"{nu:g}", "unit": _M2 + "/s", "role": "given"})
        parameters.append({"symbol": "ε/D", "name": "Relative roughness", "value": f"{eps_m / D:.3g}", "unit": "", "role": "derived"})
        parameters.append({"symbol": "Re", "name": "Reynolds number", "value": f"{Re:,.0f}", "unit": "", "role": "derived"})
        parameters.append({"symbol": "f", "name": "Darcy friction factor", "value": f"{f:.5f}", "unit": "", "role": "derived"})
    if K > 0.0:
        parameters.append({"symbol": "ΣK", "name": "Minor-loss coefficient", "value": f"{K:g}", "unit": "", "role": "given"})
    if solve_for in ("flow", "diameter"):
        parameters.append({"symbol": "h*", "name": "Available head", "value": f"{target_h:g}", "unit": _M, "role": "derived" if converted["hf_available"] else "given"})
    parameters.extend([
        {"symbol": "h_f", "name": "Friction head loss", "value": f"{hf:.4f}", "unit": _M, "role": "derived"},
        {"symbol": "h", "name": "Total head loss", "value": f"{h_total:.4f}", "unit": _M, "role": "derived"},
        {"symbol": "S", "name": "Hydraulic gradient", "value": f"{S_h:.5g}", "unit": "m/m", "role": "derived"},
    ])

    assumptions = [
        "steady, incompressible, full-bore (pressurised) flow in a straight prismatic pipe",
        "the pipe runs completely full — this is not open-channel flow",
    ]
    if is_hw:
        assumptions.append("Hazen–Williams: water at ordinary temperature in turbulent flow (SI constant 10.67)")
    else:
        assumptions.append(f"friction factor from the {'Swamee–Jain' if fmodel == 'swamee_jain' else 'Colebrook–White'} relation; roughness and ν constant")
    if solve_for in ("flow", "diameter"):
        assumptions.append("the unknown found by bisection on the monotone head-loss relation; iterations shown above")

    # ── Plot: Darcy → Moody chart; Hazen–Williams → system curve ──────────────
    if is_hw:
        plot = {
            "kind": "pipe_flow",
            "format": "svg",
            "storage_path": None,
            "mode": "system",
            "method": method,
            "curve": _system_curve(method, L, D, eps_m, nu, C, K, fmodel, Q),
            "operating": {"Q": round(Q, 5), "hf": round(h_total, 4)},
            "regime": regime,
            "length_unit": _M,
        }
    else:
        laminar, turbulent = _moody_curves(eps_m / D, fmodel)
        plot = {
            "kind": "pipe_flow",
            "format": "svg",
            "storage_path": None,
            "mode": "moody",
            "method": method,
            "laminar": laminar,
            "turbulent": turbulent,
            "operating": {"Re": round(Re, 0), "f": round(f, 5)},
            "rel_rough": round(eps_m / D, 6),
            "regime": regime,
            "length_unit": _M,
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
            module_key="hyd.pipe_flow",
            module_version=VERSION,
            formula_id="pipe_hazen_williams" if is_hw else "pipe_darcy_weisbach",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.pipe_flow",
        version=VERSION,
        domain="hydraulics",
        schema=PipeFlowInput,
        fn=run,
        output_keys=["hf", "h", "V", "Re", "f"],
        formula_ids=[
            "pipe_area",
            "pipe_velocity",
            "pipe_continuity",
            "pipe_reynolds",
            "pipe_friction_laminar",
            "pipe_friction_colebrook",
            "pipe_friction_swamee_jain",
            "pipe_darcy_weisbach",
            "pipe_hazen_williams",
            "pipe_minor_losses",
            "pipe_total_head",
            "pipe_hydraulic_gradient",
            "pipe_solve_flow",
            "pipe_solve_diameter",
        ],
    )
)
