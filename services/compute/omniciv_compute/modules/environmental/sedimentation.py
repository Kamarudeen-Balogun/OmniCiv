"""``env.sedimentation`` — discrete (Type I) particle settling in a sedimentation
basin (Davis & Cornwell, *Introduction to Environmental Engineering*; Reynolds &
Richards, *Unit Operations and Processes in Environmental Engineering*).

A discrete particle in still water reaches a terminal **settling velocity** where
drag balances its submerged weight. From a force balance on a sphere,

    vs = sqrt( 4·g·(ρp − ρ)·d / (3·C_D·ρ) )                    (general)

with the drag coefficient C_D a function of the particle Reynolds number
``Re_p = vs·d/ν``:

    Stokes       Re_p ≤ 1      C_D = 24/Re_p        → vs = g(ρp − ρ)d²/(18μ)   (closed form)
    transitional 1 < Re_p<1000 C_D = 24/Re_p + 3/√Re_p + 0.34  → vs implicit (iterated)
    Newton       Re_p ≥ 1000   C_D ≈ 0.4            (near-constant)

In an ideal horizontal-flow basin the **surface overflow rate** vo = Q/A is the
settling velocity of the slowest fully-removed particle: a particle is completely
removed when vs ≥ vo and otherwise removed in the fraction vs/vo. The detention
(retention) time is td = V/Q = A·H/Q.

The module handles **any particle / fluid / basin** and solves for **whichever
quantity is unknown** — removal efficiency, settling velocity, the required basin
area, or the smallest fully-removed particle. Deterministic and fully transparent:
the returned ``steps[]`` reproduce every number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s, length_to_mm
from ...core.validation import Checks
from ...schemas.environmental.sedimentation import SedimentationInput

VERSION = "0.1.0"
_G = 9.81  # gravitational acceleration, m/s²
_S_PER_DAY = 86_400.0  # s/day — settling velocity m/s ↔ surface loading m/d (= m³/m²·d)

# Regime thresholds on the particle Reynolds number Re_p = vs·d/ν.
_RE_STOKES = 1.0     # ≤ this: Stokes' law (laminar), closed form f = 24/Re
_RE_NEWTON = 1000.0  # ≥ this: Newton's regime (C_D ≈ 0.4); between = transitional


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


# ── Fluid properties (water; overridable for any fluid) ─────────────────────────

def _water_density(t_c: float) -> float:
    """Density of water, kg/m³, from temperature (°C) — standard fit, 0–100 °C."""
    return 1000.0 * (
        1.0 - (t_c + 288.9414) / (508929.2 * (t_c + 68.12963)) * (t_c - 3.9863) ** 2
    )


def _water_viscosity(t_c: float) -> float:
    """Dynamic viscosity of water, Pa·s, from temperature (°C) — Al-Shemmeri
    correlation, valid 0–100 °C (≈1.002e-3 at 20 °C, 1.307e-3 at 10 °C)."""
    return 2.414e-5 * 10.0 ** (247.8 / (t_c + 133.15))


# ── Drag law & terminal settling velocity ───────────────────────────────────────

def _drag_cd(re: float) -> float:
    """Drag coefficient spanning Stokes → transitional → Newton (Fair–Geyer–Okun /
    Davis): C_D = 24/Re + 3/√Re + 0.34 (Re → 0 gives Stokes, Re large gives ≈0.34)."""
    return 24.0 / re + 3.0 / math.sqrt(re) + 0.34


def _settling_velocity(d, rho_p, rho, mu, drag_law):
    """Terminal settling velocity of a discrete sphere of diameter ``d`` (m).

    Returns (vs, Re_p, C_D, regime, history) where ``history`` is the list of
    (iteration, vs, Re_p, C_D) for the transitional/Newton iteration (empty when the
    Stokes closed form is used). Stokes seeds the iteration and is the answer
    outright when Re_p ≤ 1."""
    nu = mu / rho
    buoy = rho_p - rho

    # Stokes closed form (always computed).
    vs_stokes = _G * buoy * d * d / (18.0 * mu)
    re_stokes = vs_stokes * d / nu

    if drag_law == "stokes" or re_stokes <= _RE_STOKES:
        cd = 24.0 / re_stokes if re_stokes > 0.0 else float("inf")
        # Honour a forced-Stokes request even outside its range; the caller flags it.
        regime = "stokes" if re_stokes <= _RE_STOKES else "stokes*"
        return vs_stokes, re_stokes, cd, regime, []

    # Auto: iterate vs = sqrt(4g(ρp−ρ)d / (3 C_D ρ)) with C_D = C_D(Re_p),
    # seeded from the Stokes estimate. Monotone, converges in a handful of steps.
    K = 4.0 * _G * buoy * d / (3.0 * rho)
    vs = vs_stokes
    history: list[tuple[int, float, float, float]] = []
    for i in range(60):
        re = vs * d / nu
        cd = _drag_cd(re)
        vs_new = math.sqrt(K / cd)
        history.append((i + 1, vs_new, vs_new * d / nu, cd))
        if abs(vs_new - vs) <= 1.0e-9 + 1.0e-9 * vs_new:
            vs = vs_new
            break
        vs = vs_new
    re = vs * d / nu
    cd = _drag_cd(re)
    regime = "newton" if re >= _RE_NEWTON else "transitional"
    return vs, re, cd, regime, history


def _regime_label(regime: str) -> str:
    return {
        "stokes": "Stokes (laminar)",
        "stokes*": "Stokes (forced — outside its Re ≤ 1 range)",
        "transitional": "transitional",
        "newton": "Newton (turbulent)",
    }.get(regime, regime)


# ── Plot: settling velocity vs particle diameter across the regimes ─────────────

def _settling_curve(rho_p, rho, mu, d_lo, d_hi, n=48):
    """vs (mm/s) vs diameter (mm) sweep on a log grid, using the auto drag law — the
    Stokes d² slope bending toward the Newton √d slope, for the design chart."""
    la, lb = math.log10(d_lo), math.log10(d_hi)
    pts = []
    for i in range(n):
        d = 10.0 ** (la + (lb - la) * i / (n - 1))  # metres
        vs, _re, _cd, _reg, _h = _settling_velocity(d, rho_p, rho, mu, "auto")
        pts.append({"d": round(d * 1000.0, 6), "vs": round(vs * 1000.0, 6)})  # mm, mm/s
    return pts


def _regime_diameters(rho_p, rho, mu):
    """Diameters where Re_p = 1 (Stokes↑ limit) and Re_p = 1000 (Newton↓ limit),
    found by bisection on the monotone Re_p(d) — the vertical band boundaries."""
    def re_of_d(d):
        vs, re, _cd, _reg, _h = _settling_velocity(d, rho_p, rho, mu, "auto")
        return re

    def d_at_re(target):
        lo, hi = 1.0e-7, 0.2  # 0.0001 mm … 200 mm
        if re_of_d(lo) > target or re_of_d(hi) < target:
            return None
        for _ in range(80):
            mid = math.sqrt(lo * hi)
            if re_of_d(mid) < target:
                lo = mid
            else:
                hi = mid
        return round(math.sqrt(lo * hi) * 1000.0, 6)  # mm

    return d_at_re(_RE_STOKES), d_at_re(_RE_NEWTON)


# ── Inverse solve: the diameter whose settling velocity equals a target vo ──────

def _solve_diameter(vo, rho_p, rho, mu, drag_law, citation):
    """Find the particle diameter d with vs(d) = vo. Stokes inverts in closed form
    (d = √(18 μ vo / (g(ρp−ρ)))); otherwise vs(d) is monotone-increasing in d and the
    root is found by bisection. Returns (d, steps, regime)."""
    nu = mu / rho
    buoy = rho_p - rho
    intro = _step(
        "Design particle sets the overflow rate",
        r"v_s(d^\*) = v_o",
        f"find the diameter d* whose settling velocity equals the overflow rate vo = {vo * _S_PER_DAY:.3f} m/d",
        None, None, "sed_critical_diameter", citation,
    )

    d_stokes = math.sqrt(18.0 * mu * vo / (_G * buoy))
    re_stokes = vo * d_stokes / nu
    if drag_law == "stokes" or re_stokes <= _RE_STOKES:
        closed = _step(
            "Invert Stokes' law for the diameter",
            r"d^\* = \sqrt{\dfrac{18\,\mu\,v_o}{g\,(\rho_p - \rho)}}",
            f"d* = √(18·{mu:.4g}·{vo:.4g}/({_G:g}·{buoy:g})) = {d_stokes * 1000.0:.4f} mm  (Re_p = {re_stokes:.3g} ≤ 1 ✓)",
            round(d_stokes * 1000.0, 4), "mm", "sed_critical_diameter", citation,
            note=(
                f"Re_p = {re_stokes:.3g} ≤ 1, so the Stokes closed form inverts directly — no bisection is needed"
                if re_stokes <= _RE_STOKES
                else f"Re_p = {re_stokes:.3g} > 1, so the Stokes inversion does not strictly apply — "
                "it is used only because Stokes was requested, and the diameter is overstated; "
                "use the auto drag law for an accurate value"
            ),
        )
        return d_stokes, [intro, closed], "stokes" if re_stokes <= _RE_STOKES else "stokes*"

    # Non-Stokes: bisection on vs(d) = vo (vs increases with d).
    def vs_of_d(d):
        return _settling_velocity(d, rho_p, rho, mu, "auto")[0]

    lo, hi = 1.0e-7, 0.2  # m
    steps = [intro, _step(
        "Bracket the diameter",
        r"v_s(d_{lo}) < v_o < v_s(d_{hi})",
        f"v_s({lo * 1000:.3g} mm) < {vo * _S_PER_DAY:.3f} < v_s({hi * 1000:.0f} mm) m/d",
        None, None, "sed_critical_diameter", citation,
    )]
    iters = shown = 0
    while iters < 100 and (hi - lo) > 1.0e-9:
        mid = math.sqrt(lo * hi)
        vm = vs_of_d(mid)
        iters += 1
        if shown < 4:
            steps.append(_step(
                f"Bisection iteration {iters}",
                r"d \leftarrow \sqrt{d_{lo}\,d_{hi}}",
                f"d = {mid * 1000:.4f} mm → v_s = {vm * _S_PER_DAY:.3f} "
                + (">" if vm > vo else "<") + f" {vo * _S_PER_DAY:.3f} m/d",
                None, None, "sed_critical_diameter", citation,
            ))
            shown += 1
        if vm > vo:
            hi = mid
        else:
            lo = mid
    d = math.sqrt(lo * hi)
    re = vo * d / nu
    steps.append(_step(
        "Critical diameter (converged)",
        r"d^\* : \; v_s(d^\*) = v_o",
        f"after {iters} bisection steps, d* = {d * 1000.0:.4f} mm  (Re_p = {re:.4g})",
        round(d * 1000.0, 4), "mm", "sed_critical_diameter", citation,
        note=(
            f"Re_p = {re:.4g} ≥ 1000, so the critical particle sits in the Newton regime — "
            "the Stokes inversion would not apply, which is why the diameter was found by bisection"
            if re >= _RE_NEWTON
            else f"1 < Re_p = {re:.4g} < 1000, so the critical particle sits in the transitional "
            "regime — the Stokes inversion would not apply, which is why the diameter was found by bisection"
        ),
    ))
    return d, steps, "newton" if re >= _RE_NEWTON else "transitional"


def _anomaly(detail, model, steps, standard_citation):
    """Honest failure: a valid input whose target cannot be met physically. No
    fabricated numbers — the reason is shown in the steps and stated as a limitation."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": ["discrete (Type I) settling of a single spherical particle in a quiescent fluid"],
        "limitations": [detail],
        "steps": steps,
        "plots": [],
        "checks": [{"name": "physically_reachable", "passed": False, "detail": detail}],
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="env.sedimentation",
            module_version=VERSION,
            formula_id="sed_settling_velocity",
            standard_citation=standard_citation,
        ),
    }


def _settling_velocity_steps(d, rho_p, rho, mu, drag_law, citation):
    """Run the settling-velocity calculation *and* build its worked steps. Returns
    (vs, re, cd, regime, steps, limitations)."""
    nu = mu / rho
    buoy = rho_p - rho
    steps: list[dict] = []
    limitations: list[str] = []

    # Stokes closed form (the seed / the answer when laminar).
    vs_stokes = _G * buoy * d * d / (18.0 * mu)
    re_stokes = vs_stokes * d / nu
    steps.append(_step(
        "Settling velocity — Stokes' law (trial)",
        r"v_s = \dfrac{g\,(\rho_p - \rho)\,d^{2}}{18\,\mu}",
        f"v_s = {_G:g}·({rho_p:g}−{rho:.1f})·({d * 1000:g}e-3)²/(18·{mu:.4g}) = {vs_stokes:.6g} m/s",
        round(vs_stokes, 8), "m/s", "sed_stokes", citation,
    ))
    steps.append(_step(
        "Particle Reynolds number (check the regime)",
        r"Re_p = \dfrac{v_s\,d}{\nu},\quad \nu = \mu/\rho",
        f"ν = {mu:.4g}/{rho:.1f} = {nu:.4g} m²/s;  Re_p = {vs_stokes:.4g}·{d * 1000:g}e-3/{nu:.4g} = {re_stokes:.4g}",
        round(re_stokes, 5), None, "sed_reynolds", citation,
    ))

    if drag_law == "stokes" or re_stokes <= _RE_STOKES:
        cd = 24.0 / re_stokes if re_stokes > 0.0 else float("inf")
        if re_stokes <= _RE_STOKES:
            regime = "stokes"
            steps.append(_step(
                "Regime: Stokes (laminar) — accept the closed form",
                r"Re_p \le 1 \Rightarrow C_D = 24/Re_p,\; v_s = \dfrac{g(\rho_p-\rho)d^2}{18\mu}",
                f"Re_p = {re_stokes:.4g} ≤ 1 ⇒ Stokes valid; v_s = {vs_stokes:.6g} m/s = {vs_stokes * 1000:.4f} mm/s",
                round(vs_stokes, 8), "m/s", "sed_stokes", citation,
                note=f"Re_p = {re_stokes:.4g} ≤ 1, so the laminar closed form applies — no iteration is needed, the Stokes seed is the answer",
            ))
        else:
            regime = "stokes*"
            limitations.append(
                f"Stokes' law was forced although Re_p = {re_stokes:.3g} > 1; outside the laminar "
                "range it overestimates the settling velocity — use the auto drag law for an accurate value."
            )
            steps.append(_step(
                "Regime: Stokes forced — outside its Re ≤ 1 range",
                r"Re_p > 1,\ \text{but Stokes requested}",
                f"Re_p = {re_stokes:.4g} > 1, so Stokes' law does not strictly apply — it is used "
                f"only because it was requested, and v_s = {vs_stokes:.6g} m/s overestimates the "
                "true settling velocity; use the auto drag law for an accurate value",
                round(vs_stokes, 8), "m/s", "sed_stokes", citation,
            ))
        return vs_stokes, re_stokes, cd, regime, steps, limitations

    # Transitional / Newton: iterate the general drag law.
    steps.append(_step(
        "Regime: not laminar — iterate the general drag law",
        r"v_s = \sqrt{\dfrac{4\,g\,(\rho_p-\rho)\,d}{3\,C_D\,\rho}},\quad C_D = \dfrac{24}{Re_p} + \dfrac{3}{\sqrt{Re_p}} + 0.34",
        f"Re_p = {re_stokes:.4g} > 1 ⇒ C_D varies with velocity; iterate from the Stokes seed",
        None, None, "sed_settling_velocity", citation,
    ))
    K = 4.0 * _G * buoy * d / (3.0 * rho)
    vs = vs_stokes
    history: list[tuple[int, float, float, float]] = []
    for i in range(60):
        re = vs * d / nu
        cd = _drag_cd(re)
        vs_new = math.sqrt(K / cd)
        history.append((i + 1, vs_new, vs_new * d / nu, cd))
        if abs(vs_new - vs) <= 1.0e-9 + 1.0e-9 * vs_new:
            vs = vs_new
            break
        vs = vs_new
    for i, vv, rr, cc in history[:4]:
        steps.append(_step(
            f"Drag iteration {i}",
            r"C_D = \tfrac{24}{Re_p} + \tfrac{3}{\sqrt{Re_p}} + 0.34,\; v_s \leftarrow \sqrt{\tfrac{4g(\rho_p-\rho)d}{3C_D\rho}}",
            f"C_D = {cc:.4f}, Re_p = {rr:.1f} → v_s = {vv:.6g} m/s",
            round(vv, 8), "m/s", "sed_drag_cd", citation,
        ))
    re = vs * d / nu
    cd = _drag_cd(re)
    regime = "newton" if re >= _RE_NEWTON else "transitional"
    steps.append(_step(
        f"Settling velocity (converged, {_regime_label(regime)})",
        r"v_s",
        f"after {len(history)} iterations, v_s = {vs:.6g} m/s = {vs * 1000:.4f} mm/s; "
        f"Re_p = {re:.1f}, C_D = {cd:.4f}",
        round(vs, 8), "m/s", "sed_settling_velocity", citation,
        note=(
            f"Re_p = {re:.1f} ≥ 1000, so the Newton regime applies — the drag coefficient "
            "has levelled off near 0.4 and the velocity grows with √d"
            if regime == "newton"
            else f"1 < Re_p = {re:.1f} < 1000, so the transitional regime applies — the drag "
            "coefficient still varies with velocity, which is why the value had to be iterated"
        ),
    ))
    if regime == "transitional":
        limitations.append(
            f"Re_p = {re:.1f} is in the transitional range (1–1000) where the drag coefficient "
            "correlation carries some uncertainty; treat the settling velocity as indicative."
        )
    return vs, re, cd, regime, steps, limitations


def run(model: SedimentationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — the particle diameter and the design flow in the units the exam
    # gave them, converted explicitly to the module's canonical mm / m³/d.
    # (A diameter or a flow that is the unknown is not converted.)
    diameter_converted = False
    flow_converted = False
    if model.diameter is not None and model.diameter_unit == "m":
        d_mm, d_note = length_to_mm(model.diameter, "m")
        model = model.model_copy(update={"diameter": d_mm})
        diameter_converted = True
        steps.append(_step(
            "Particle diameter in millimetres",
            r"d = d_{m} \times 1000",
            f"d = {d_note}",
            round(d_mm, 6), "mm", "unit-diameter-m-mm", standard_citation,
            note="The exam states the diameter in m; the calculation works in mm — the conversion is shown, not assumed.",
        ))
    if model.flow is not None and model.flow_unit != "m3/day":
        q_m3s, q_note = flow_to_m3_s(model.flow, model.flow_unit)
        q_m3d = q_m3s * 86400.0
        model = model.model_copy(update={"flow": q_m3d})
        flow_converted = True
        steps.append(_step(
            "Design flow in m³/day",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note} = {q_m3d:g} m³/d",
            round(q_m3d, 3), "m³/d", "unit-flow-to-m3day", standard_citation,
            note="The exam states the flow in L/s or m³/s; the calculation works in m³/day — the conversion is shown, not assumed.",
        ))

    solve_for = model.solve_for
    drag_law = model.drag_law

    # ── Resolve fluid properties (water from temperature unless overridden) ──────
    rho = model.fluid_density if model.fluid_density is not None else _water_density(model.temperature)
    mu = model.fluid_viscosity if model.fluid_viscosity is not None else _water_viscosity(model.temperature)
    nu = mu / rho
    rho_p = model.particle_density

    fluid_from_T = model.fluid_density is None or model.fluid_viscosity is None
    steps.append(_step(
        "Fluid properties",
        r"\rho,\ \mu \ \text{at } T;\quad \nu = \mu/\rho",
        (f"T = {model.temperature:g} °C ⇒ ρ = {rho:.2f} kg/m³, μ = {mu:.4g} Pa·s; "
         if fluid_from_T else f"ρ = {rho:.2f} kg/m³, μ = {mu:.4g} Pa·s (given); ")
        + f"ν = {nu:.4g} m²/s",
        round(rho, 3), "kg/m³", "sed_fluid_props", standard_citation,
    ))

    # Buoyancy must be positive (denser particle) — honest failure otherwise.
    if rho_p <= rho:
        return _anomaly(
            f"the particle density ρp = {rho_p:g} kg/m³ does not exceed the fluid density "
            f"ρ = {rho:.1f} kg/m³, so the particle rises rather than settles (flotation, not sedimentation)",
            model, steps, standard_citation,
        )
    checks.assert_true("particle_denser_than_fluid", rho_p > rho, "ρp must exceed ρ for the particle to settle")

    # Resolve the basin plan area (from surface_area or length×width) when needed.
    area = model.surface_area
    if area is None and model.length is not None and model.width is not None:
        area = model.length * model.width

    # ── Surface area solve — size the basin for a design particle ────────────────
    if solve_for == "area":
        d = model.diameter / 1000.0  # mm → m
        vs, re, cd, regime, vsteps, vlims = _settling_velocity_steps(d, rho_p, rho, mu, drag_law, standard_citation)
        steps.extend(vsteps)
        limitations.extend(vlims)
        Q = model.flow
        # Design so the particle is *just* completely removed: vo = vs ⇒ A = Q/vs.
        vs_m_d = vs * _S_PER_DAY
        A_req = Q / vs_m_d
        steps.append(_step(
            "Design overflow rate = settling velocity of the design particle",
            r"v_o = v_s \;\Rightarrow\; A = \dfrac{Q}{v_o}",
            f"v_o = v_s = {vs_m_d:.4f} m/d; A = {Q:g}/{vs_m_d:.4f} = {A_req:.3f} m²",
            round(A_req, 3), "m²", "sed_required_area", standard_citation,
        ))
        checks.non_negative("required_area_positive", A_req, "A")
        vo = vs  # m/s, by design
        d_mm = model.diameter
        results = [
            {"key": "surface_area", "symbol": "A", "value": round(A_req, 3), "unit": "m²", "classification": "result"},
            {"key": "vo", "symbol": "v_o", "value": round(vs_m_d, 4), "unit": "m/d", "classification": "result"},
            {"key": "vs", "symbol": "v_s", "value": round(vs * 1000.0, 4), "unit": "mm/s", "classification": "result"},
            {"key": "Re_p", "symbol": "Re_p", "value": round(re, 4), "unit": "", "classification": "intermediate"},
        ]
        detention = None
        if model.depth is not None:
            td_h = A_req * model.depth / Q * 24.0
            detention = td_h
            steps.append(_step(
                "Detention (retention) time at the design area",
                r"t_d = \dfrac{V}{Q} = \dfrac{A\,H}{Q}",
                f"t_d = {A_req:.3f}·{model.depth:g}/{Q:g} = {A_req * model.depth / Q:.4f} d = {td_h:.2f} h",
                round(td_h, 3), "h", "sed_detention_time", standard_citation,
            ))
            results.append({"key": "t_detention", "symbol": "t_d", "value": round(td_h, 3), "unit": "h", "classification": "result"})

    # ── Diameter solve — smallest fully-removed particle in a given basin ────────
    elif solve_for == "diameter":
        Q = model.flow
        vo = Q / area / _S_PER_DAY  # m/d → m/s
        steps.append(_step(
            "Surface overflow rate (surface loading)",
            r"v_o = \dfrac{Q}{A}",
            f"v_o = {Q:g}/{area:g} = {Q / area:.4f} m/d = {vo:.6g} m/s",
            round(Q / area, 4), "m/d", "sed_overflow_rate", standard_citation,
        ))
        d, dsteps, regime = _solve_diameter(vo, rho_p, rho, mu, drag_law, standard_citation)
        steps.extend(dsteps)
        # Confirm the recovered diameter settles at the overflow rate.
        vs_chk, re, cd, _reg, _h = _settling_velocity(d, rho_p, rho, mu, drag_law)
        checks.assert_true(
            "recovers_overflow_rate",
            math.isclose(vs_chk, vo, rel_tol=1e-4, abs_tol=1e-9),
            f"the critical particle settles at the overflow rate ({vs_chk * _S_PER_DAY:.3f} vs {vo * _S_PER_DAY:.3f} m/d)",
        )
        results = [
            {"key": "d_crit", "symbol": "d*", "value": round(d * 1000.0, 4), "unit": "mm", "classification": "result"},
            {"key": "vo", "symbol": "v_o", "value": round(vo * _S_PER_DAY, 4), "unit": "m/d", "classification": "result"},
            {"key": "vs", "symbol": "v_s", "value": round(vs_chk * 1000.0, 4), "unit": "mm/s", "classification": "result"},
            {"key": "Re_p", "symbol": "Re_p", "value": round(re, 4), "unit": "", "classification": "intermediate"},
        ]
        vs = vs_chk
        d_mm = d * 1000.0
        detention = None
        if model.depth is not None:
            td_h = area * model.depth / Q * 24.0
            detention = td_h
            steps.append(_step(
                "Detention (retention) time",
                r"t_d = \dfrac{A\,H}{Q}",
                f"t_d = {area:g}·{model.depth:g}/{Q:g} = {area * model.depth / Q:.4f} d = {td_h:.2f} h",
                round(td_h, 3), "h", "sed_detention_time", standard_citation,
            ))
            results.append({"key": "t_detention", "symbol": "t_d", "value": round(td_h, 3), "unit": "h", "classification": "result"})

    # ── Velocity / efficiency — forward from a given particle ────────────────────
    else:
        d = model.diameter / 1000.0  # mm → m
        vs, re, cd, regime, vsteps, vlims = _settling_velocity_steps(d, rho_p, rho, mu, drag_law, standard_citation)
        steps.extend(vsteps)
        limitations.extend(vlims)
        d_mm = model.diameter
        vs_m_d = vs * _S_PER_DAY

        if solve_for == "velocity":
            vo = None
            detention = None
            results = [
                {"key": "vs", "symbol": "v_s", "value": round(vs * 1000.0, 4), "unit": "mm/s", "classification": "result"},
                {"key": "vs_m_d", "symbol": "v_s", "value": round(vs_m_d, 4), "unit": "m/d", "classification": "result"},
                {"key": "Re_p", "symbol": "Re_p", "value": round(re, 4), "unit": "", "classification": "result"},
                {"key": "Cd", "symbol": "C_D", "value": round(cd, 4), "unit": "", "classification": "result"},
            ]
        else:  # efficiency
            Q = model.flow
            vo = Q / area / _S_PER_DAY  # m/s
            vo_m_d = Q / area
            steps.append(_step(
                "Surface overflow rate (surface loading)",
                r"v_o = \dfrac{Q}{A}",
                f"v_o = {Q:g}/{area:g} = {vo_m_d:.4f} m/d = {vo:.6g} m/s",
                round(vo_m_d, 4), "m/d", "sed_overflow_rate", standard_citation,
            ))
            ratio = vs / vo
            removal = min(ratio, 1.0) * 100.0
            fully = ratio >= 1.0
            steps.append(_step(
                "Removal efficiency (ideal horizontal-flow basin)",
                r"E = \min\!\left(\dfrac{v_s}{v_o},\,1\right)\times 100\%",
                (f"v_s/v_o = {vs_m_d:.4f}/{vo_m_d:.4f} = {ratio:.4f} ≥ 1 ⇒ completely removed, E = 100%"
                 if fully else
                 f"v_s/v_o = {vs_m_d:.4f}/{vo_m_d:.4f} = {ratio:.4f} < 1 ⇒ E = {removal:.2f}%"),
                round(removal, 2), "%", "sed_removal_efficiency", standard_citation,
                note="particles with vs ≥ vo are fully removed; slower ones are removed in the fraction vs/vo",
            ))
            checks.in_range("removal_fraction", removal, 0.0, 100.0, "removal efficiency")
            results = [
                {"key": "removal", "symbol": "E", "value": round(removal, 2), "unit": "%", "classification": "result"},
                {"key": "vs", "symbol": "v_s", "value": round(vs * 1000.0, 4), "unit": "mm/s", "classification": "result"},
                {"key": "vo", "symbol": "v_o", "value": round(vo_m_d, 4), "unit": "m/d", "classification": "result"},
                {"key": "Re_p", "symbol": "Re_p", "value": round(re, 4), "unit": "", "classification": "result"},
            ]
            detention = None
            if model.depth is not None:
                td_h = area * model.depth / Q * 24.0
                detention = td_h
                steps.append(_step(
                    "Detention (retention) time",
                    r"t_d = \dfrac{V}{Q} = \dfrac{A\,H}{Q}",
                    f"t_d = {area:g}·{model.depth:g}/{Q:g} = {area * model.depth / Q:.4f} d = {td_h:.2f} h",
                    round(td_h, 3), "h", "sed_detention_time", standard_citation,
                ))
                results.append({"key": "t_detention", "symbol": "t_d", "value": round(td_h, 3), "unit": "h", "classification": "result"})

    # ── Parameters (nomenclature) ────────────────────────────────────────────────
    parameters = []
    if solve_for == "diameter":
        parameters.append({"symbol": "d*", "name": "Critical particle diameter", "value": f"{d_mm:.4f}", "unit": "mm", "role": "derived"})
    else:
        parameters.append({"symbol": "d", "name": "Particle diameter", "value": f"{model.diameter:g}", "unit": "mm", "role": "derived" if diameter_converted else "given"})
    parameters.append({"symbol": "ρ_p", "name": "Particle density", "value": f"{rho_p:g}", "unit": "kg/m³", "role": "given"})
    if fluid_from_T:
        parameters.append({"symbol": "T", "name": "Temperature", "value": f"{model.temperature:g}", "unit": "°C", "role": "given"})
    parameters.append({"symbol": "ρ", "name": "Fluid density", "value": f"{rho:.2f}", "unit": "kg/m³", "role": "derived" if fluid_from_T else "given"})
    parameters.append({"symbol": "μ", "name": "Dynamic viscosity", "value": f"{mu:.4g}", "unit": "Pa·s", "role": "derived" if fluid_from_T else "given"})
    parameters.append({"symbol": "ν", "name": "Kinematic viscosity", "value": f"{nu:.4g}", "unit": "m²/s", "role": "derived"})
    parameters.append({"symbol": "v_s", "name": "Settling velocity", "value": f"{vs * 1000.0:.4f}", "unit": "mm/s", "role": "derived"})
    parameters.append({"symbol": "Re_p", "name": "Particle Reynolds number", "value": f"{re:.4g}", "unit": "", "role": "derived"})
    parameters.append({"symbol": "C_D", "name": "Drag coefficient", "value": f"{cd:.4g}", "unit": "", "role": "derived"})
    if solve_for != "velocity":
        Q = model.flow
        parameters.append({"symbol": "Q", "name": "Design flow", "value": f"{Q:g}", "unit": "m³/d", "role": "derived" if flow_converted else "given"})
        a_role = "derived" if solve_for == "area" else "given"
        a_val = A_req if solve_for == "area" else area
        parameters.append({"symbol": "A", "name": "Surface area", "value": f"{a_val:.3f}" if a_role == "derived" else f"{a_val:g}", "unit": "m²", "role": a_role})
        if vo is not None:
            parameters.append({"symbol": "v_o", "name": "Surface overflow rate", "value": f"{vo * _S_PER_DAY:.4f}", "unit": "m/d", "role": "derived"})
        if model.depth is not None:
            parameters.append({"symbol": "H", "name": "Basin depth", "value": f"{model.depth:g}", "unit": "m", "role": "given"})

    # ── Plot: settling velocity vs diameter across the regimes ───────────────────
    # The critical (fully-removed) diameter: known outright in the diameter solve,
    # else the particle whose vs equals the overflow rate (basin modes with a vo).
    if solve_for == "diameter":
        d_crit_m = d
    elif vo is not None:
        d_crit_m = _solve_diameter(vo, rho_p, rho, mu, "auto", None)[0]
    else:
        d_crit_m = None

    d_ref = (model.diameter / 1000.0) if model.diameter is not None else (d if solve_for == "diameter" else 1.0e-4)
    d_span_lo = min(d_ref, d_crit_m) if d_crit_m is not None else d_ref
    d_lo = max(min(d_span_lo / 8.0, 2.0e-6), 1.0e-6)
    d_hi = max(d_ref * 8.0, (d_crit_m * 8.0 if d_crit_m else 0.0), 5.0e-3)
    curve = _settling_curve(rho_p, rho, mu, d_lo, d_hi)
    d_re1, d_re1000 = _regime_diameters(rho_p, rho, mu)
    plot = {
        "kind": "sedimentation",
        "format": "svg",
        "storage_path": None,
        "mode": "velocity" if solve_for == "velocity" else "basin",
        "solve_for": solve_for,
        "curve": curve,                                    # [{d (mm), vs (mm/s)}]
        "operating": {"d": round(d_ref * 1000.0, 6), "vs": round(vs * 1000.0, 6), "regime": regime},
        "re_stokes_d": d_re1,                              # diameter (mm) where Re_p = 1
        "re_newton_d": d_re1000,                           # diameter (mm) where Re_p = 1000
        "vo": round(vo * _S_PER_DAY, 6) if vo is not None else None,   # overflow rate, m/d
        "vo_mm_s": round(vo * 1000.0, 6) if vo is not None else None,  # overflow rate in mm/s (chart axis units)
        "d_crit": round(d_crit_m * 1000.0, 6) if d_crit_m is not None else None,  # fully-removed cutoff (mm)
        "length_unit": "mm",
        "velocity_unit": "mm/s",
    }

    assumptions = [
        "discrete (Type I) settling: particles settle independently at a constant terminal velocity, without flocculating or hindering one another",
        "spherical particle of uniform density in a quiescent (still) fluid; terminal velocity reached (drag balances submerged weight)",
        "ideal horizontal-flow basin: uniform flow, no short-circuiting, no resuspension; a particle is removed once it reaches the floor",
    ]
    if drag_law == "stokes":
        assumptions.append("Stokes' law applied as requested (C_D = 24/Re_p); valid only for Re_p ≤ 1")
    else:
        assumptions.append("drag coefficient from C_D = 24/Re_p + 3/√Re_p + 0.34, spanning the Stokes, transitional and Newton regimes")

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
            module_key="env.sedimentation",
            module_version=VERSION,
            formula_id="sed_settling_velocity",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="env.sedimentation",
        version=VERSION,
        domain="environmental",
        schema=SedimentationInput,
        fn=run,
        output_keys=["removal", "vs", "vo", "Re_p", "Cd", "surface_area", "d_crit", "t_detention"],
        formula_ids=[
            "sed_fluid_props",
            "sed_stokes",
            "sed_reynolds",
            "sed_drag_cd",
            "sed_settling_velocity",
            "sed_overflow_rate",
            "sed_removal_efficiency",
            "sed_required_area",
            "sed_critical_diameter",
            "sed_detention_time",
        ],
    )
)
