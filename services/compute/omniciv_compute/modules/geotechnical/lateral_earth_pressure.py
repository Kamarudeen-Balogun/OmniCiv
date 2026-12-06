"""geotech.lateral_earth_pressure — lateral earth pressure on a retaining
structure, for **any wall/backfill configuration**, under **Rankine or
Coulomb** theory, in the **active, passive or at-rest** state, answering
**whichever design question is asked**.

The lateral pressure of a cohesionless backfill grows linearly with depth,

    σ_h(z) = K·σ'_v(z)              P = ½·K·γ·H²      (per metre run)

where ``K`` is the earth-pressure coefficient, ``σ'_v`` the vertical effective
stress and ``H`` the retained height. Real walls carry a surcharge, cohesion, a
water table, a sloping backfill and wall friction, so this engine builds the full
pressure profile

    σ_h(z) = clamp[ K·σ'_v(z) ∓ 2c√K , ≥0 (active) ]  +  u(z)

(the ∓2c√K term is a limiting-state term, active/passive only; at rest
σ_h = K₀·σ′_v + u, with no cohesion term)

point-by-point (surcharge folded into σ'_v, hydrostatic ``u`` below the water
table), integrates it **exactly** over the height for the resultant thrust and
its line of action, and reports every term with a worked step so any real
retaining problem reduces to a checkable hand calculation.

Method
------
* ``rankine`` — Rankine (1857): smooth vertical wall. ``K_a = tan²(45−φ/2)``,
  ``K_p = tan²(45+φ/2)`` for level backfill; the cosβ forms for a slope β. The
  resultant acts parallel to the backfill surface.
* ``coulomb`` — Coulomb (1776): wedge analysis with wall friction δ, wall batter θ
  (back-face from vertical) and slope β. Reduces exactly to Rankine at δ=θ=β=0;
  the resultant acts at δ to the wall-normal.

State
-----
* ``active`` — wall yields out (minimum thrust); cohesion opens a tension crack
  ``z_c = (2c/√K_a − q)/γ`` taken as unpressured.
* ``passive`` — wall pushed in (maximum resistance); cohesion adds ``+2c√K_p``.
* ``at_rest`` — non-yielding wall, ``K_0 = (1−sinφ)·OCR^{sinφ}`` (Jaky) or override.

Solve for
---------
* ``thrust`` — the resultant thrust P, its horizontal/vertical components, line of
  action ȳ above the base and the overturning moment about the base. Default.
* ``wall_stability`` — a rectangular gravity (mass-concrete) wall of base width B:
  factors of safety against overturning and sliding, resultant eccentricity and
  the toe/heel base bearing pressures. When the foundation-soil inputs are all
  supplied, the bearing capacity of the foundation soil is also checked by the
  Meyerhof general equation (FS ≥ 3.0, Das Ch. 19); when they are absent the
  bearing check is not done and the run says so.

Lengths m, unit weights kN/m³, cohesion & pressures kPa, thrust kN/m (per metre
run). Deterministic, self-checking and fully transparent (docs/GUARDRAILS.md §4);
the LLM must never reproduce this math.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.lateral_earth_pressure import LateralEarthPressureInput
from .bearing_capacity import (
    _bearing_factors,
    _depth_factors,
    _incl_factors,
    _shape_factors,
)

VERSION = "0.1.0"
_M = "m"
_KPA = "kPa"
_KNM = "kN/m"
_KNMM = "kN·m/m"
_DEG = "°"
_UW = "kN/m³"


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


# --------------------------------------------------------------------------- #
# Earth-pressure coefficients (φ, β, δ, θ in radians).
# --------------------------------------------------------------------------- #
def _rankine(condition: str, phi: float, beta: float) -> float | None:
    """Rankine active/passive coefficient; level (β=0) or sloping backfill.
    Returns None if a cohesionless wedge cannot form (cos²β < cos²φ)."""
    if beta <= 0.0:
        if condition == "active":
            return math.tan(math.pi / 4.0 - phi / 2.0) ** 2
        return math.tan(math.pi / 4.0 + phi / 2.0) ** 2
    cb, cp = math.cos(beta), math.cos(phi)
    disc = cb * cb - cp * cp
    if disc < 0.0:
        return None
    r = math.sqrt(disc)
    if condition == "active":
        return cb * (cb - r) / (cb + r)
    return cb * (cb + r) / (cb - r)


def _coulomb(condition: str, phi: float, delta: float, theta: float, beta: float) -> float | None:
    """Coulomb active/passive coefficient with wall friction δ, wall batter θ
    (from vertical) and backfill slope β. Reduces to Rankine at δ=θ=β=0."""
    if condition == "active":
        s = math.sin(phi + delta) * math.sin(phi - beta)
        d = math.cos(delta + theta) * math.cos(theta - beta)
        if s < 0.0 or d <= 0.0:
            return None
        root = math.sqrt(s / d)
        den = math.cos(theta) ** 2 * math.cos(delta + theta) * (1.0 + root) ** 2
        if den <= 0.0:
            return None
        return math.cos(phi - theta) ** 2 / den
    # passive
    s = math.sin(phi + delta) * math.sin(phi + beta)
    d = math.cos(delta - theta) * math.cos(theta - beta)
    if s < 0.0 or d <= 0.0:
        return None
    root = math.sqrt(s / d)
    den = math.cos(theta) ** 2 * math.cos(delta - theta) * (1.0 - root) ** 2
    if den <= 0.0:
        return None
    return math.cos(phi + theta) ** 2 / den


def _k0(model: LateralEarthPressureInput, phi: float) -> float:
    if model.K0_override is not None:
        return float(model.K0_override)
    return (1.0 - math.sin(phi)) * (model.OCR ** math.sin(phi))


def _fail(model, steps, checks, limitations, cite):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "Rankine/Coulomb limit-equilibrium earth pressure; homogeneous backfill",
            "rigid wall; plane failure surface; drained (effective-stress) analysis",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.lateral_earth_pressure",
            module_version=VERSION,
            formula_id="lep_rankine",
            standard_citation=cite,
        ),
    }


def run(model: LateralEarthPressureInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — lengths and stresses in the units the exam gave them, converted
    # explicitly to the module's canonical m / kPa. One shared unit field
    # per family: the wall geometry is stated in one length unit, the
    # soil stresses in one stress unit.
    length_converted = model.length_unit == "mm"
    stress_converted = model.stress_unit == "MPa"
    if length_converted:
        updates: dict = {"H": model.H / 1000.0}
        parts = [f"H: {model.H:g} mm ÷ 1000 = {model.H / 1000.0:g} m"]
        if model.water_table_depth is not None:
            updates["water_table_depth"] = model.water_table_depth / 1000.0
            parts.append(f"d_w: {model.water_table_depth:g} mm ÷ 1000 = {model.water_table_depth / 1000.0:g} m")
        if model.base_width is not None:
            updates["base_width"] = model.base_width / 1000.0
            parts.append(f"B: {model.base_width:g} mm ÷ 1000 = {model.base_width / 1000.0:g} m")
        if model.passive_toe_depth:
            updates["passive_toe_depth"] = model.passive_toe_depth / 1000.0
            parts.append(f"D_p: {model.passive_toe_depth:g} mm ÷ 1000 = {model.passive_toe_depth / 1000.0:g} m")
        if model.foundation_depth is not None:
            updates["foundation_depth"] = model.foundation_depth / 1000.0
            parts.append(f"D_f: {model.foundation_depth:g} mm ÷ 1000 = {model.foundation_depth / 1000.0:g} m")
        model = model.model_copy(update=updates)
        steps.append(_step(
            "Wall lengths in metres",
            r"L = L_{mm} / 1000",
            "; ".join(parts),
            round(model.H, 3), _M, "unit-length-mm-m", cite,
            note="The drawing gives the wall geometry in mm while the calculation works in metres — converted here, not assumed.",
        ))
    if stress_converted:
        updates = {}
        parts = []
        for name, sym in (("c", "c"), ("surcharge", "q"), ("base_adhesion", "c_b"), ("foundation_c", "c_f")):
            v = getattr(model, name)
            if v:
                updates[name] = v * 1000.0
                parts.append(f"{sym}: {v:g} MPa × 1000 = {v * 1000.0:g} kPa")
        if updates:
            model = model.model_copy(update=updates)
            steps.append(_step(
                "Soil stresses in kPa",
                r"\sigma = \sigma_{MPa} \times 1000",
                "; ".join(parts),
                round(model.c, 3), _KPA, "unit-stress-mpa-kpa", cite,
                note="The exam gives the soil stresses in MPa while the calculation works in kPa (1 MPa = 1000 kPa) — converted here, not assumed.",
            ))

    H = model.H
    gamma = model.gamma
    q = model.surcharge
    c = model.c
    condition = model.condition
    method = model.method
    phi = math.radians(model.phi)
    beta = math.radians(model.beta_deg)
    delta = math.radians(model.delta_deg) if method == "coulomb" else 0.0
    theta = math.radians(model.wall_batter_deg) if method == "coulomb" else 0.0
    dw = model.water_table_depth
    gsat = model.gamma_sat if model.gamma_sat is not None else gamma
    gsub = gsat - model.gamma_w
    method_name = {"rankine": "Rankine (1857)", "coulomb": "Coulomb (1776)"}[method]
    cond_name = {"active": "active", "passive": "passive", "at_rest": "at-rest"}[condition]

    # ── Earth-pressure coefficient K ────────────────────────────────────────────
    if condition == "at_rest":
        K = _k0(model, phi)
        steps.append(_step(
            "At-rest earth-pressure coefficient (Jaky)",
            r"K_0=(1-\sin\varphi)\,\mathrm{OCR}^{\sin\varphi}",
            (f"K_0 = {model.K0_override:g} (given)" if model.K0_override is not None
             else f"K_0 = (1 − sin{model.phi:g}°)·{model.OCR:g}^sin{model.phi:g}° = {K:.4f}"),
            round(K, 4), "", "lep_k0", cite,
        ))
    elif method == "rankine":
        Kc = _rankine(condition, phi, beta)
        if Kc is None:
            limitations.append(
                f"the backfill slope β = {model.beta_deg:g}° is too steep for the friction angle φ′ = {model.phi:g}° — "
                "no Rankine wedge exists (cos²β < cos²φ); reduce the slope or increase φ′"
            )
            checks.assert_true("wedge_exists", False, "a Rankine wedge requires β < φ for cohesionless soil")
            return _fail(model, steps, checks, limitations, cite)
        K = Kc
        steps.append(_step(
            f"Rankine {cond_name} coefficient",
            (r"K_a=\tan^2\!\left(45-\tfrac{\varphi}{2}\right)" if condition == "active"
             else r"K_p=\tan^2\!\left(45+\tfrac{\varphi}{2}\right)") if beta <= 0 else
            r"K=\cos\beta\,\dfrac{\cos\beta\mp\sqrt{\cos^2\beta-\cos^2\varphi}}{\cos\beta\pm\sqrt{\cos^2\beta-\cos^2\varphi}}",
            f"φ′ = {model.phi:g}°" + (f", β = {model.beta_deg:g}°" if beta > 0 else "") + f" → K_{condition[0]} = {K:.4f}",
            round(K, 4), "", "lep_rankine", cite,
        ))
    else:  # coulomb
        Kc = _coulomb(condition, phi, delta, theta, beta)
        if Kc is None:
            limitations.append(
                f"no Coulomb wedge exists for φ={model.phi:g}°, β={model.beta_deg:g}°, δ={model.delta_deg:g}°, "
                f"θ={model.wall_batter_deg:g}° — the trial geometry is inadmissible; adjust the slope or wall angles"
            )
            checks.assert_true("wedge_exists", False, "the Coulomb geometry is inadmissible")
            return _fail(model, steps, checks, limitations, cite)
        K = Kc
        steps.append(_step(
            f"Coulomb {cond_name} coefficient",
            (r"K_a=\dfrac{\cos^2(\varphi-\theta)}{\cos^2\theta\,\cos(\delta+\theta)\left[1+\sqrt{\tfrac{\sin(\varphi+\delta)\sin(\varphi-\beta)}{\cos(\delta+\theta)\cos(\theta-\beta)}}\right]^2}"
             if condition == "active" else
             r"K_p=\dfrac{\cos^2(\varphi+\theta)}{\cos^2\theta\,\cos(\delta-\theta)\left[1-\sqrt{\tfrac{\sin(\varphi+\delta)\sin(\varphi+\beta)}{\cos(\delta-\theta)\cos(\theta-\beta)}}\right]^2}"),
            f"φ={model.phi:g}°, δ={model.delta_deg:g}°, θ={model.wall_batter_deg:g}°, β={model.beta_deg:g}° → K_{condition[0]} = {K:.4f}",
            round(K, 4), "", "lep_coulomb", cite,
        ))
        if c > 0:
            limitations.append("Coulomb wedge theory is strictly cohesionless; the 2c√K cohesion term is applied here as a common Rankine-style approximation")
    checks.assert_true("K_positive", K > 0, "the earth-pressure coefficient must be positive")

    sqrtK = math.sqrt(K)
    # The ±2c√K term is a limiting-state (Mohr–Coulomb failure) term: it applies
    # to the active (−) and passive (+) states only. At rest there is no
    # limiting state and no cohesion intercept: σ_h = K₀·σ′_v (+ u).
    coh_term = -2.0 * c * sqrtK if condition == "active" else (2.0 * c * sqrtK if condition == "passive" else 0.0)

    # ── Pressure profile (surcharge folded into σ'_v; hydrostatic added) ─────────
    def sig_eff_v(z: float) -> float:
        if dw is None or z <= dw:
            return q + gamma * z
        return q + gamma * dw + gsub * (z - dw)

    def u(z: float) -> float:
        return 0.0 if (dw is None or z <= dw) else model.gamma_w * (z - dw)

    def p_eff(z: float) -> float:  # effective lateral earth pressure (active: clamped)
        p = K * sig_eff_v(z) + coh_term
        return max(0.0, p) if condition == "active" else p

    def sig_h(z: float) -> float:
        return p_eff(z) + u(z)

    # Tension-crack depth (active, cohesive): where K·σ'_v + coh_term = 0.
    z_c = None
    if condition == "active" and c > 0 and p_eff(0.0) <= 0.0:
        lo, hi = 0.0, H
        if p_eff(H) <= 0.0:
            z_c = H  # whole wall in tension (very soft/short) — no active thrust
        else:
            for _ in range(80):
                mid = 0.5 * (lo + hi)
                if K * sig_eff_v(mid) + coh_term < 0.0:
                    lo = mid
                else:
                    hi = mid
            z_c = 0.5 * (lo + hi)

    # Exact integration: the profile is piecewise-linear between breakpoints, so a
    # trapezoid per segment is exact for both the thrust and its moment.
    bps = {0.0, H}
    if dw is not None and 0.0 < dw < H:
        bps.add(dw)
    if z_c is not None and 0.0 < z_c < H:
        bps.add(z_c)
    xs = sorted(bps)

    def _integrate(fn) -> tuple[float, float]:
        """Return (∫fn dz, ∫fn·(H−z) dz) over [0,H] by exact trapezoids."""
        P = 0.0
        M = 0.0
        for a, b in zip(xs[:-1], xs[1:]):
            pa, pb = fn(a), fn(b)
            w = b - a
            area = 0.5 * (pa + pb) * w
            s = pa + pb
            zbar = a + w * (pa + 2.0 * pb) / (3.0 * s) if s > 1e-12 else 0.5 * (a + b)
            P += area
            M += area * (H - zbar)
        return P, M

    P_soil, M_soil = _integrate(p_eff)
    P_water, M_water = _integrate(u)
    P_normal = P_soil + P_water
    M_base = M_soil + M_water
    checks.non_negative("P_nonneg", P_normal, "resultant thrust P")
    y_bar = (M_base / P_normal) if P_normal > 1e-9 else H / 3.0
    sigma_base = sig_h(H)

    # ── Resultant inclination (Coulomb δ+θ; Rankine sloped β; else horizontal) ───
    if method == "coulomb":
        incl = delta + theta
    elif method == "rankine" and condition in ("active", "passive") and beta > 0:
        incl = beta
    else:
        incl = 0.0
    P_h = P_normal * math.cos(incl)
    P_v = P_normal * math.sin(incl)

    steps.append(_step(
        "Vertical effective stress and lateral pressure at the base",
        r"\sigma'_v=q+\gamma z\;(-\,\gamma_w\text{ below }d_w),\quad \sigma_h=K\sigma'_v\mp 2c\sqrt{K}+u",
        f"σ'_v(H) = {sig_eff_v(H):.2f} kPa → σ_h(base) = {sigma_base:.2f} kPa"
        + (f";  water u(base) = {u(H):.2f} kPa" if dw is not None and dw < H else
           ";  no water table within the retained height, so u = 0 throughout"),
        round(sigma_base, 2), _KPA, "lep_pressure", cite,
        note=("σ_h = K₀·σ′_v (+ u) — no cohesion term at rest (the ±2c√K term is a "
              "limiting-state term, active/passive only)" if condition == "at_rest" else
              f"cohesion term {'−' if condition == 'active' else '+'}2c√K = {coh_term:.2f} kPa "
              f"applied (limiting {cond_name} state)"),
    ))

    if z_c is not None and z_c < H:
        steps.append(_step(
            "Active tension-crack depth (unpressured zone)",
            r"z_c=\dfrac{2c/\sqrt{K_a}-q}{\gamma}",
            f"z_c = (2·{c:g}/√{K:.3f} − {q:g})/{gamma:g} = {z_c:.3f} m (pressure taken as zero above z_c)",
            round(z_c, 3), _M, "lep_cohesion", cite,
            note=("value from bisection on the water-corrected pressure profile; the closed "
                  "form (2c/√K_a − q)/γ holds only for uniform γ above z_c"),
        ))

    if z_c is not None and z_c >= H:
        steps.append(_step(
            "Active tension-crack depth (whole wall in tension)",
            r"z_c=\dfrac{2c/\sqrt{K_a}-q}{\gamma}",
            f"z_c reaches the full height H = {H:g} m — the active pressure never goes positive over the wall, so the soil contributes no thrust; only water (if any) pushes the wall",
            round(z_c, 3), _M, "lep_cohesion", cite,
            note="the cohesion is strong enough that the soil never pushes the wall; the crack depth is capped at H, not the closed-form value",
        ))

    steps.append(_step(
        "Resultant earth thrust (exact integral of the pressure profile)",
        r"P=\int_0^H \sigma_h\,dz,\qquad P=\tfrac12 K\gamma H^2\ \text{(dry cohesionless)}",
        (f"P = {P_normal:.2f} {_KNM}"
         + (f"  (soil {P_soil:.2f} + water {P_water:.2f})" if P_water > 1e-6 else "")),
        round(P_normal, 2), _KNM, "lep_thrust", cite,
    ))
    if abs(incl) > 1e-9:
        steps.append(_step(
            "Horizontal & vertical components of the thrust",
            r"P_h=P\cos\psi,\quad P_v=P\sin\psi",
            f"ψ = {math.degrees(incl):.1f}° → P_h = {P_h:.2f} {_KNM}, P_v = {P_v:.2f} {_KNM}",
            round(P_h, 2), _KNM,
            "lep_coulomb" if method == "coulomb" else "lep_rankine", cite,
            note=("Coulomb resultant acts at δ+θ to the horizontal" if method == "coulomb"
                  else "Rankine resultant acts parallel to the β backfill slope"),
        ))
    else:
        steps.append(_step(
            "Horizontal & vertical components of the thrust",
            r"P_h=P\cos\psi,\quad P_v=P\sin\psi",
            f"ψ = 0° — the thrust acts horizontally, so P_h = P = {P_h:.2f} {_KNM} and P_v = 0",
            round(P_h, 2), _KNM,
            "lep_coulomb" if method == "coulomb" else "lep_rankine", cite,
            note=("Coulomb resultant acts at δ+θ to the horizontal — both are zero here" if method == "coulomb"
                  else "Rankine resultant acts parallel to the β backfill slope — the slope is flat here"),
        ))
    steps.append(_step(
        "Line of action above the base and overturning moment",
        r"\bar y=\dfrac{\int \sigma_h (H-z)\,dz}{P},\qquad M=P_h\,\bar y",
        f"ȳ = {y_bar:.3f} m;  M_overturn = {P_h:.2f}×{y_bar:.3f} = {P_h * y_bar:.2f} {_KNMM}"
        + ("; P ≈ 0, so there is no real line of action — ȳ defaults to H/3" if P_normal <= 1e-9 else ""),
        round(y_bar, 3), _M, "lep_line_of_action", cite,
    ))

    load_unit = _KNM
    # "K" and "e" are overloaded keys across the catalog (rate of vertical
    # curvature; column load eccentricity), so this module carries its own label
    # on those two results — the web mapper prefers an engine-supplied label.
    k_label = {"active": "Active earth-pressure coefficient",
               "passive": "Passive earth-pressure coefficient",
               "at_rest": "At-rest earth-pressure coefficient"}[condition]
    results: list[dict] = [
        {"key": "K", "symbol": ("K_0" if condition == "at_rest" else ("K_a" if condition == "active" else "K_p")),
         "label": k_label, "value": round(K, 4), "unit": "", "classification": "result"},
        {"key": "P", "symbol": "P", "value": round(P_normal, 2), "unit": load_unit, "classification": "result"},
        {"key": "P_h", "symbol": "P_h", "value": round(P_h, 2), "unit": load_unit, "classification": "result"},
    ]
    if abs(incl) > 1e-9:
        results.append({"key": "P_v", "symbol": "P_v", "value": round(P_v, 2), "unit": load_unit, "classification": "result"})
    results.append({"key": "y_bar", "symbol": "\\bar y", "value": round(y_bar, 3), "unit": _M, "classification": "result"})
    results.append({"key": "M_overturn", "symbol": "M_o", "value": round(P_h * y_bar, 2), "unit": _KNMM, "classification": "result"})
    results.append({"key": "sigma_base", "symbol": "\\sigma_{h,base}", "value": round(sigma_base, 2), "unit": _KPA, "classification": "intermediate"})
    if z_c is not None and z_c < H:
        results.append({"key": "z_crack", "symbol": "z_c", "value": round(z_c, 3), "unit": _M, "classification": "intermediate"})
    if P_water > 1e-6:
        results.append({"key": "P_water", "symbol": "P_w", "value": round(P_water, 2), "unit": load_unit, "classification": "intermediate"})

    # ── Gravity-wall stability ───────────────────────────────────────────────────
    wall_out = None
    if model.solve_for == "wall_stability":
        B = float(model.base_width)
        W = model.wall_unit_weight * B * H          # weight of the rectangular block (kN/m)
        x_w = B / 2.0                               # centroid from the toe
        # Vertical load on the base: wall weight + downward vertical thrust component.
        N = W + max(0.0, P_v)
        # Overturning about the toe: horizontal thrust drives, weight + P_v resist.
        M_over = P_h * y_bar
        M_res = W * x_w + max(0.0, P_v) * B         # P_v acts near the heel (x≈B)
        fs_over = (M_res / M_over) if M_over > 1e-9 else math.inf
        # Sliding along the base.
        delta_b = math.radians(model.base_friction_deg if model.base_friction_deg is not None else model.phi)
        R_fric = N * math.tan(delta_b) + model.base_adhesion * B
        # Optional passive resistance at the toe.
        R_pass = 0.0
        if model.passive_toe_depth > 0:
            Kp_toe = _rankine("passive", phi, 0.0) or 1.0
            R_pass = 0.5 * Kp_toe * gamma * model.passive_toe_depth ** 2 + 2.0 * c * math.sqrt(Kp_toe) * model.passive_toe_depth
        fs_slide = ((R_fric + R_pass) / P_h) if P_h > 1e-9 else math.inf
        # Base bearing pressures from the resultant eccentricity.
        x_bar = (M_res - M_over) / N if N > 1e-9 else B / 2.0
        e = B / 2.0 - x_bar
        if abs(e) <= B / 6.0 + 1e-9:
            q_toe = N / B * (1.0 + 6.0 * e / B)
            q_heel = N / B * (1.0 - 6.0 * e / B)
        else:  # resultant outside the middle third — triangular bearing on width 3·x_bar
            q_toe = 2.0 * N / (3.0 * max(x_bar, 1e-6))
            q_heel = 0.0

        steps.append(_step(
            "Gravity-wall weight",
            r"W=\gamma_{wall}\,B\,H",
            f"W = {model.wall_unit_weight:g}×{B:g}×{H:g} = {W:.2f} {_KNM} at {x_w:g} m from the toe",
            round(W, 2), _KNM, "lep_wall_weight", cite,
        ))
        steps.append(_step(
            "Factor of safety against overturning about the toe",
            r"FS_{ot}=\dfrac{\sum M_{resist}}{\sum M_{overturn}}",
            f"FS_ot = {M_res:.2f}/{M_over:.2f} = {fs_over:.2f}"
            + ("; M_overturn ≈ 0, so there is nothing to overturn the wall — FS_ot is unbounded"
               if not math.isfinite(fs_over) else
               ("; FS_ot ≥ 2.0, so the wall is safe against overturning" if fs_over >= 2.0 else
                "; FS_ot < 2.0, so the wall would overturn — widen the base or add weight")),
            round(fs_over, 2) if math.isfinite(fs_over) else None, "", "lep_overturning", cite,
            note="typically require FS_ot ≥ 2.0",
        ))
        steps.append(_step(
            "Factor of safety against sliding on the base",
            r"FS_{sl}=\dfrac{N\tan\delta_b + c_bB + P_p}{P_h}",
            f"FS_sl = ({N:.2f}·tan{math.degrees(delta_b):g}°"
            + (f" + {model.base_adhesion:g}·{B:g}" if model.base_adhesion > 0 else "")
            + (f" + P_p {R_pass:.1f}" if R_pass > 0 else "")
            + f")/{P_h:.2f} = {fs_slide:.2f}"
            + ("; P_h ≈ 0, so there is nothing to slide the wall — FS_sl is unbounded"
               if not math.isfinite(fs_slide) else
               ("; FS_sl ≥ 1.5, so the wall is safe against sliding" if fs_slide >= 1.5 else
                "; FS_sl < 1.5, so the wall would slide — add base friction, adhesion or a toe key")),
            round(fs_slide, 2) if math.isfinite(fs_slide) else None, "", "lep_sliding", cite,
            note=("typically require FS_sl ≥ 1.5; δ_b = φ assumed (base friction angle not "
                  "supplied — often (⅔–1)·φ)" if model.base_friction_deg is None else
                  "typically require FS_sl ≥ 1.5"),
        ))
        steps.append(_step(
            "Resultant eccentricity and base bearing pressures",
            r"e=\tfrac{B}{2}-\dfrac{\sum M}{N},\qquad q=\dfrac{N}{B}\Big(1\pm\dfrac{6e}{B}\Big)",
            f"e = {e:.3f} m (B/6 = {B / 6.0:.3f}); q_toe = {q_toe:.2f} kPa, q_heel = {q_heel:.2f} kPa",
            round(e, 3), _M, "lep_base_pressure", cite,
            note=("resultant within the middle third (no base uplift)" if abs(e) <= B / 6.0 + 1e-9
                  else (f"resultant OUTSIDE the middle third — heel tends to lift; bearing acts on the reduced contact width 3·x̄ = {3.0 * x_bar:.3f} m, so q_toe spikes"
                        if x_bar > 0 else
                        "resultant OUTSIDE the base itself (x̄ ≤ 0) — the wall has overturned; there is no contact width left, so the bearing pressure is unbounded")),
        ))
        # ── Bearing capacity of the foundation soil (Das Ch. 19) ──────────
        # Meyerhof general equation on the effective width B′ = B − 2|e|,
        # with the load inclination α = atan(P_h/N). Only when the
        # foundation soil is supplied — the foundation is never assumed
        # to be the backfill.
        _found = [model.foundation_phi, model.foundation_c,
                  model.foundation_gamma, model.foundation_depth]
        q_ult: float | None = None
        fs_bearing: float | None = None
        if all(v is not None for v in _found):
            phi_f = float(model.foundation_phi)  # type: ignore[arg-type]
            c_f = float(model.foundation_c)  # type: ignore[arg-type]
            gamma_f = float(model.foundation_gamma)  # type: ignore[arg-type]
            d_f = float(model.foundation_depth)  # type: ignore[arg-type]
            b_prime = B - 2.0 * abs(e)
            alpha_deg = math.degrees(math.atan(P_h / N)) if N > 1e-9 else 0.0
            if b_prime > 1e-9:
                nc, nq, ng = _bearing_factors("meyerhof", phi_f)
                sc, sq, sg = _shape_factors("meyerhof", "strip", phi_f, b_prime, b_prime, nq, nc)
                dc, dq, dg = _depth_factors("meyerhof", phi_f, d_f, b_prime)
                ic, iq, ig = _incl_factors(phi_f, alpha_deg)
                q_over = gamma_f * d_f
                q_ult = (c_f * nc * sc * dc * ic
                         + q_over * nq * sq * dq * iq
                         + 0.5 * gamma_f * b_prime * ng * sg * dg * ig)
                fs_bearing = q_ult / q_toe if q_toe > 1e-9 else math.inf
                steps.append(_step(
                    "Bearing capacity of the foundation soil (Meyerhof, Das Ch. 19)",
                    r"q_{ult}=cN_cF_{cs}F_{cd}F_{ci}+qN_qF_{qs}F_{qd}F_{qi}+\tfrac{1}{2}\gamma B'N_\gamma F_{\gamma s}F_{\gamma d}F_{\gamma i},\qquad FS_{bearing}=\dfrac{q_{ult}}{q_{toe}}",
                    f"B′ = {B:g} − 2·{abs(e):.3f} = {b_prime:.3f} m; α = atan({P_h:.2f}/{N:.2f}) = {alpha_deg:.2f}°; "
                    f"N_c = {nc:.2f}, N_q = {nq:.2f}, N_γ = {ng:.2f}; depth d_c = {dc:.4f}, d_q = d_γ = {dq:.4f}; "
                    f"inclination i_c = i_q = {ic:.4f}, i_γ = {ig:.4f}; "
                    f"q_ult = {c_f:g}·{nc:.2f}·{dc:.4f}·{ic:.4f} + {q_over:.2f}·{nq:.2f}·{dq:.4f}·{iq:.4f} + 0.5·{gamma_f:g}·{b_prime:.3f}·{ng:.2f}·{dg:.4f}·{ig:.4f} = {q_ult:.2f} kPa; "
                    f"FS_bearing = {q_ult:.2f}/{q_toe:.2f} = {fs_bearing:.2f}"
                    + ("; FS_bearing ≥ 3.0, so the foundation soil carries the wall"
                       if fs_bearing >= 3.0 else
                       "; FS_bearing < 3.0, so the foundation soil is overstressed — widen the base, deepen the foundation or improve the ground"),
                    round(q_ult, 2), _KPA, "lep_bearing_capacity", cite,
                    note="strip shape factors are 1.0 (per metre run); FS ≥ 3.0 is the Das Ch. 19 convention for retaining-wall bearing",
                ))
                checks.assert_true(
                    "bearing_ok", fs_bearing >= 3.0 - 1e-9,
                    f"FS against bearing failure should be ≥ 3.0 (got {fs_bearing:.2f}; q_ult = {q_ult:.2f} kPa vs q_toe = {q_toe:.2f} kPa)",
                )
            else:
                steps.append(_step(
                    "Bearing capacity of the foundation soil (Meyerhof, Das Ch. 19)",
                    r"q_{ult}=cN_cF_{cs}F_{cd}F_{ci}+qN_qF_{qs}F_{qd}F_{qi}+\tfrac{1}{2}\gamma B'N_\gamma F_{\gamma s}F_{\gamma d}F_{\gamma i}",
                    f"the resultant is outside the base (e = {e:.3f} m, B′ = B − 2|e| ≤ 0), so there is no contact width left and no bearing capacity to check",
                    None, None, "lep_bearing_capacity", cite,
                ))
                checks.assert_true(
                    "bearing_ok", False,
                    "the resultant is outside the base — no contact width remains, so the bearing check fails",
                )
        else:
            limitations.append(
                "bearing capacity of the foundation soil is NOT checked — supply "
                "foundation_phi, foundation_c, foundation_gamma and "
                "foundation_depth to check it (FS ≥ 3.0, Das Ch. 19); the "
                "foundation soil is not assumed to be the backfill"
            )

        checks.assert_true("overturning_ok", fs_over >= 2.0 - 1e-9, "FS against overturning should be ≥ 2.0")
        checks.assert_true("sliding_ok", fs_slide >= 1.5 - 1e-9, "FS against sliding should be ≥ 1.5")
        checks.assert_true("no_base_uplift", abs(e) <= B / 6.0 + 1e-9, "the resultant should stay within the middle third to avoid base uplift")

        results.extend([
            {"key": "W", "symbol": "W", "value": round(W, 2), "unit": _KNM, "classification": "result"},
            {"key": "FS_overturning", "symbol": "FS_{ot}",
             "value": round(fs_over, 2) if math.isfinite(fs_over) else None, "unit": "", "classification": "result"},
            {"key": "FS_sliding", "symbol": "FS_{sl}",
             "value": round(fs_slide, 2) if math.isfinite(fs_slide) else None, "unit": "", "classification": "result"},
            {"key": "e", "symbol": "e", "label": "Resultant eccentricity",
             "value": round(e, 3), "unit": _M, "classification": "result"},
            {"key": "q_toe", "symbol": "q_{toe}", "value": round(q_toe, 2), "unit": _KPA, "classification": "result"},
            {"key": "q_heel", "symbol": "q_{heel}", "value": round(q_heel, 2), "unit": _KPA, "classification": "result"},
        ])
        if q_ult is not None:
            results.extend([
                {"key": "q_ult", "symbol": "q_{ult}", "value": round(q_ult, 2), "unit": _KPA, "classification": "result"},
                {"key": "FS_bearing", "symbol": "FS_{bearing}",
                 "value": round(fs_bearing, 2) if (fs_bearing is not None and math.isfinite(fs_bearing)) else None,
                 "unit": "", "classification": "result"},
            ])
        wall_out = {"B": round(B, 3), "H": round(H, 3), "W": round(W, 2),
                    "FS_overturning": round(fs_over, 2) if math.isfinite(fs_over) else None,
                    "FS_sliding": round(fs_slide, 2) if math.isfinite(fs_slide) else None,
                    "e": round(e, 3), "q_toe": round(q_toe, 2), "q_heel": round(q_heel, 2),
                    "q_ult": round(q_ult, 2) if q_ult is not None else None,
                    "FS_bearing": round(fs_bearing, 2) if (fs_bearing is not None and math.isfinite(fs_bearing)) else None}

    # ── Plot: lateral-pressure distribution with depth (+ resultant) ─────────────
    n = 40
    profile: list[dict] = []
    for i in range(n + 1):
        z = H * i / n
        profile.append({
            "z": round(z, 3),
            "earth": round(p_eff(z), 3),
            "water": round(u(z), 3),
            "total": round(sig_h(z), 3),
        })
    plot = {
        "kind": "earth_pressure",
        "format": "svg",
        "storage_path": None,
        "method": method,
        "condition": condition,
        "mode": model.solve_for,
        "H": round(H, 3),
        "profile": profile,
        "resultant": {"P": round(P_normal, 2), "P_h": round(P_h, 2), "P_v": round(P_v, 2),
                      "y_bar": round(y_bar, 3), "incl_deg": round(math.degrees(incl), 2)},
        "z_crack": round(z_c, 3) if (z_c is not None and z_c < H) else None,
        "components": {"soil": round(P_soil, 2), "water": round(P_water, 2)},
        "pressure_unit": _KPA,
        "depth_unit": _M,
        "thrust_unit": _KNM,
    }
    if wall_out is not None:
        plot["wall"] = wall_out

    # ── Parameters (nomenclature) ───────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "method", "name": "Method", "value": method_name, "unit": "", "role": "given"},
        {"symbol": "state", "name": "Wall state", "value": cond_name, "unit": "", "role": "given"},
        {"symbol": "H", "name": "Retained height", "value": f"{H:g}", "unit": _M, "role": "derived" if length_converted else "given"},
        {"symbol": r"\gamma", "name": "Unit weight", "value": f"{gamma:g}", "unit": _UW, "role": "given"},
        {"symbol": r"\varphi'", "name": "Friction angle", "value": f"{model.phi:g}", "unit": _DEG, "role": "given"},
    ]
    if c > 0:
        parameters.append({"symbol": "c", "name": "Cohesion", "value": f"{c:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
    if model.beta_deg > 0:
        parameters.append({"symbol": r"\beta", "name": "Backfill slope", "value": f"{model.beta_deg:g}", "unit": _DEG, "role": "given"})
    if method == "coulomb":
        parameters.append({"symbol": r"\delta", "name": "Wall friction", "value": f"{model.delta_deg:g}", "unit": _DEG, "role": "given"})
        if model.wall_batter_deg != 0:
            parameters.append({"symbol": r"\theta", "name": "Wall batter", "value": f"{model.wall_batter_deg:g}", "unit": _DEG, "role": "given"})
    if q > 0:
        parameters.append({"symbol": "q", "name": "Surcharge", "value": f"{q:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
    if dw is not None:
        parameters.append({"symbol": "d_w", "name": "Water-table depth", "value": f"{dw:g}", "unit": _M, "role": "derived" if length_converted else "given"})
    if model.solve_for == "wall_stability":
        parameters.append({"symbol": "B", "name": "Wall base width", "value": f"{model.base_width:g}", "unit": _M, "role": "derived" if length_converted else "given"})
        if model.foundation_phi is not None:
            parameters.append({"symbol": r"\varphi_f", "name": "Foundation friction angle", "value": f"{model.foundation_phi:g}", "unit": _DEG, "role": "given"})
            parameters.append({"symbol": "c_f", "name": "Foundation cohesion", "value": f"{model.foundation_c:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
            parameters.append({"symbol": r"\gamma_f", "name": "Foundation unit weight", "value": f"{model.foundation_gamma:g}", "unit": _UW, "role": "given"})
            parameters.append({"symbol": "D_f", "name": "Foundation depth", "value": f"{model.foundation_depth:g}", "unit": _M, "role": "derived" if length_converted else "given"})
    parameters.extend([
        {"symbol": ("K_0" if condition == "at_rest" else ("K_a" if condition == "active" else "K_p")),
         "name": "Earth-pressure coefficient", "value": f"{K:.4f}", "unit": "", "role": "derived"},
        {"symbol": "P", "name": "Resultant thrust", "value": f"{P_normal:.2f}", "unit": load_unit, "role": "derived"},
    ])

    # ── Assumptions & limitations ────────────────────────────────────────────────
    assumptions = [
        f"{method_name} {cond_name} earth pressure; rigid wall, plane failure surface",
        "homogeneous backfill; drained (effective-stress) analysis; linear pressure with depth",
        ("thrust acts parallel to the backfill slope (Rankine)" if method == "rankine" and beta > 0
         else "thrust acts at δ+θ to the wall-normal (Coulomb)" if method == "coulomb"
         else "thrust acts horizontally on a smooth vertical wall"),
    ]
    limitations = limitations + [
        "the active/passive state must be fully mobilised (sufficient wall movement); the at-rest state applies to a non-yielding wall",
        "single homogeneous backfill; a layered profile or compaction-induced pressures are outside this model",
        "seismic (Mononobe–Okabe) increments and arching are not included",
    ]
    if model.solve_for == "wall_stability":
        limitations.append("the wall is modelled as a rectangular mass-gravity block; a stemmed cantilever's geometry and the soil wedge over its heel are simplified")

    status = "ok" if checks.all_passed else "anomaly"
    formula_id = {"rankine": "lep_rankine", "coulomb": "lep_coulomb"}[method] if condition != "at_rest" else "lep_k0"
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
            module_key="geotech.lateral_earth_pressure",
            module_version=VERSION,
            formula_id=formula_id,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.lateral_earth_pressure",
        version=VERSION,
        domain="geotechnical",
        schema=LateralEarthPressureInput,
        fn=run,
        output_keys=["K", "P", "P_h", "P_v", "y_bar", "M_overturn", "sigma_base", "z_crack",
                     "P_water", "W", "FS_overturning", "FS_sliding", "e", "q_toe", "q_heel",
                     "q_ult", "FS_bearing"],
        formula_ids=[
            "lep_rankine",
            "lep_coulomb",
            "lep_k0",
            "lep_pressure",
            "lep_cohesion",
            "lep_thrust",
            "lep_line_of_action",
            "lep_wall_weight",
            "lep_overturning",
            "lep_sliding",
            "lep_base_pressure",
            "lep_bearing_capacity",
        ],
    )
)
