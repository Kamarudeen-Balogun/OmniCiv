"""geotech.slope_stability — the factor of safety of a soil slope, for **any
slope configuration**, by the **infinite-slope**, **planar (Culmann) wedge** or
**circular method of slices (Fellenius & Bishop)** analysis, answering
**whichever design question is asked**.

A slope fails when the shear stress on a slip surface reaches the drained shear
strength

    τ_f = c′ + σ′·tanφ′          FS = Σ(resisting) / Σ(driving)

so the factor of safety is the ratio of the available strength to the mobilised
shear on the slip surface each method assumes. This engine forms that ratio from
first principles and reports every term as a checkable hand calculation.

Method
------
* ``infinite`` — a long slope with a slip plane parallel to the surface at depth
  ``z``. Dry, with a pore-pressure ratio ``r_u`` or with steady seepage parallel
  to the slope. Dry cohesionless: ``FS = tanφ′/tanβ``.
* ``planar`` — Culmann's single-plane wedge for a finite slope of height ``H`` and
  face angle ``β``; the trial plane through the toe that minimises FS is found by
  search, giving the critical plane angle (≈ (β+φ′)/2). Pore pressure enters
  through ``r_u`` as a force U = r_u·γ·A/cosθ on the plane, reducing the
  effective normal N' = N − U.
* ``slices`` — a circular slip analysed by vertical slices, reporting both the
  **Fellenius (ordinary)** and the **Bishop simplified** factor of safety on a
  trial circle, with a pore-pressure ratio ``r_u``.

Solve for
---------
* ``fos`` — the factor of safety of the slope as configured. Default.
* ``critical_height`` — the limiting height ``H`` (or slip depth ``z``) at which FS
  falls to ``target_fs`` (default 1.0), by bisection; infinite/planar only.

Stability
---------
FS = 1 is limiting equilibrium: the slope stands with margin above 1, is at
the point of failure at exactly 1, and has already moved below 1. The module
states this as a check (``fs_stable``) in the worked trace, judged on the
factor of safety as reported (three decimals — the value the student sees):
a slope below FS = 1 fails the check and the result reports status
``anomaly``, so a student never reads "ok" on a failing slope. A bare pass
is not a design pass: a second, advisory check (``fs_design_target``)
judges the FS against the design target — 1.5 for a permanent slope, 1.3
for temporary works (BS 6031:2009), or an explicit target when one is
given. It is advisory: a slope below its target but above FS = 1 still
stands and reports ``ok``; the check states the shortfall without
flipping the verdict. Eurocode 7 reaches the same end by partial factors
on actions, soil parameters and resistances rather than a single global FS.

Lengths m, unit weights kN/m³, cohesion kPa, thrust/force kN/m. Deterministic,
self-checking and fully transparent (docs/GUARDRAILS.md §4); the LLM must never
reproduce this math.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.slope_stability import SlopeStabilityInput

VERSION = "0.1.0"
_M = "m"
_KPA = "kPa"
_KNM = "kN/m"
_DEG = "°"


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None, advisory=False):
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
    # Advisory steps (the design-target check) are reported like any step
    # but never drive the result's status — the UI renders them distinctly
    # (an advisory callout, not the amber note every step carries), so a
    # student can tell the design note apart from the derivation at a
    # glance (polish P2, 2026-12-06).
    if advisory:
        s["advisory"] = True
    return s


def _stability_check(checks, steps, fs, cite, label="FS"):
    """Stability check (FS ≥ 1) + its worked step, in the stated-conditions style.

    The check judges the factor of safety as reported (three decimals — the
    value the student sees), so a slope at its critical height (FS = 1.000 as
    reported) passes: FS = 1 is limiting equilibrium, not failure. An
    unbounded FS (no driving shear, e.g. a level slope) is stable by
    definition. For the method of slices the design value is Bishop's FS."""
    fs_r = round(fs, 3) if math.isfinite(fs) else None
    if fs_r is None:
        substituted = f"{label} → ∞ (no driving shear) vs 1.0 — stable"
        note = ("τ = 0 on the slip surface, so there is nothing driving the slope "
                "toward failure — the factor of safety is unbounded and the slope "
                "is stable")
        detail = "the factor of safety is unbounded (no driving shear) — the slope is stable"
    elif fs_r > 1.0:
        substituted = f"{label} = {fs_r:.3f} vs 1.0 — stable with margin {fs_r - 1.0:.3f}"
        note = (f"FS stands above 1.0 with margin {fs_r - 1.0:.3f}, so the slope holds "
                "as configured. This is the limiting-equilibrium line, not a design "
                "target: design practice aims at 1.3–1.5 (BS 6031:2009), so a small "
                "margin is not a design pass.")
        detail = (f"the factor of safety {label} = {fs_r:.3f} must be at least 1.0 — "
                  "at FS = 1 the slope is at limiting equilibrium")
    elif fs_r == 1.0:
        substituted = f"{label} = {fs_r:.3f} vs 1.0 — at limiting equilibrium"
        note = ("FS = 1.000 is exactly limiting equilibrium — the slope stands, but "
                "any steeper angle, greater height or higher pore pressure tips it "
                "into failure. It passes the stability check; it is not a design "
                "pass (design practice targets 1.3–1.5, BS 6031:2009).")
        detail = (f"the factor of safety {label} = {fs_r:.3f} must be at least 1.0 — "
                  "at FS = 1 the slope is at limiting equilibrium")
    else:
        substituted = f"{label} = {fs_r:.3f} vs 1.0 — FAILS: the slope is unstable as configured"
        note = (f"FS is below 1.0: the driving shear exceeds the available strength "
                "on the critical surface, so the slope cannot stand as configured. "
                "Raise FS above 1.0 by flattening the slope (smaller β), lowering "
                "the height, draining the pore pressure (smaller r_u), or adding "
                "strength (cohesion, friction).")
        detail = (f"the factor of safety {label} = {fs_r:.3f} must be at least 1.0 — "
                  "at FS = 1 the slope is at limiting equilibrium")
    steps.append(_step(
        "Stability check — factor of safety against 1.0",
        rf"{label} \ge 1.0",
        substituted,
        fs_r, "", "ss_stability", cite,
        note=note,
    ))
    checks.assert_true("fs_stable", fs_r is None or fs_r >= 1.0, detail)


def _design_target(model):
    """Effective design target (target, basis): an explicit design_target_fs
    wins; otherwise the slope-class default from BS 6031:2009 — 1.5 for a
    permanent slope, 1.3 for temporary works."""
    if model.design_target_fs is not None:
        return model.design_target_fs, "as specified"
    if model.slope_class == "temporary":
        return 1.3, "temporary works, BS 6031:2009"
    return 1.5, "permanent slope, BS 6031:2009"


def _design_target_check(checks, steps, fs, cite, model, label="FS"):
    """Design-target check (FS ≥ target) + its worked step, advisory.

    The check is advisory: it is reported in the checks list, but it never
    drives the result's status — a slope below its design target but above
    FS = 1 still stands, so the result stays "ok" and the check says both
    things plainly (stable: yes; meets design target: no). Like the
    stability check it judges the FS as reported (three decimals — the
    value the student sees). The target is BS 6031:2009 design practice
    (1.5 permanent / 1.3 temporary, or an explicit target); Eurocode 7
    states no single global FS — it applies partial factors instead — so
    the step states the target's basis, never as a code requirement."""
    target, basis = _design_target(model)
    fs_r = round(fs, 3) if math.isfinite(fs) else None
    if fs_r is None:
        substituted = f"{label} → ∞ vs {target:g} — meets the design target"
        note = ("τ = 0 on the slip surface, so there is nothing driving the slope "
                "toward failure — the factor of safety is unbounded and clears any design target")
        detail = (f"the factor of safety is unbounded (no driving shear) — it meets the design target {target:g} ({basis})")
        passed = True
    elif fs_r >= target:
        substituted = f"{label} = {fs_r:.3f} vs {target:g} — meets the design target ({basis})"
        note = (f"FS = {fs_r:.3f} clears the design target {target:g} for a {basis} — the slope carries the design "
                "margin, not just the limiting-equilibrium line (FS ≥ 1).")
        detail = (f"the factor of safety {label} = {fs_r:.3f} meets the design target {target:g} ({basis})")
        passed = True
    elif fs_r >= 1.0:
        substituted = f"{label} = {fs_r:.3f} vs {target:g} — stable (FS ≥ 1) but below the design target ({basis})"
        note = (f"the slope stands — it passes the FS ≥ 1 stability check — but FS = {fs_r:.3f} does not carry the design "
                f"margin of {target:g} for a {basis}. Raise FS above {target:g} by flattening the slope (smaller β), lowering "
                "the height, draining the pore pressure (smaller r_u), or adding strength (cohesion, friction). "
                "Eurocode 7 takes a different route: partial factors on actions, soil parameters and resistances, with no single global FS.")
        detail = (f"the factor of safety {label} = {fs_r:.3f} is below the design target {target:g} ({basis}) — "
                  "the slope is stable (FS ≥ 1) but does not meet the design margin")
        passed = False
    else:
        substituted = f"{label} = {fs_r:.3f} vs {target:g} — below the design target (and below 1.0 — the slope has already failed)"
        note = (f"FS = {fs_r:.3f} is below the design target {target:g} for a {basis} — and below 1.0, so the slope has "
                "already failed; the stability check (FS ≥ 1) is the verdict here, not this target. "
                "Raise FS above 1.0 first (flatten the slope, lower the height, drain the pore pressure, add strength), "
                f"then above {target:g} for the design margin.")
        detail = (f"the factor of safety {label} = {fs_r:.3f} is below the design target {target:g} ({basis}) — "
                  "and below 1.0, so the slope has already failed (see fs_stable)")
        passed = False
    steps.append(_step(
        f"Design-target check — factor of safety against {target:g} ({basis})",
        rf"{label} \ge {target:g}",
        substituted,
        fs_r, "", "ss_design_target", cite,
        note=note,
        advisory=True,
    ))
    checks.assert_advisory("fs_design_target", passed, detail)


# --------------------------------------------------------------------------- #
# Pure factor-of-safety kernels (reused by the critical-height bisection).
# --------------------------------------------------------------------------- #
def _fs_infinite(model: SlopeStabilityInput, phi: float, beta: float, z: float):
    """FS of an infinite slope with a slip plane at vertical depth z."""
    cb, sb = math.cos(beta), math.sin(beta)
    tanphi = math.tan(phi)
    if model.seepage_parallel:
        g = model.gamma_sat if model.gamma_sat is not None else model.gamma
        sig_n = g * z * cb * cb
        u = model.gamma_w * z * cb * cb
        tau = g * z * sb * cb
    else:
        g = model.gamma
        sig_n = g * z * cb * cb
        u = model.r_u * g * z
        tau = g * z * sb * cb
    sig_eff = sig_n - u
    tau_f = model.c + max(0.0, sig_eff) * tanphi
    fs = (tau_f / tau) if tau > 1e-12 else math.inf
    return fs, {"gamma": g, "sigma_n": sig_n, "u": u, "sig_eff": sig_eff, "tau": tau, "tau_f": tau_f}


def _fs_planar(model: SlopeStabilityInput, phi: float, beta: float, H: float, n: int = 1200):
    """Culmann single-plane wedge: minimise FS over the trial plane angle θ∈(0,β).
    Returns (FS_min, θ_crit, curve, detail).

    Pore pressure (audit S11) enters through r_u, in the module's own
    convention (u = r_u·γ·z, pore pressure = r_u × γ × vertical depth): the
    total pore force on the plane is U = r_u·γ·A/cosθ, because integrating the
    depth over the plane gives ∫depth·ds = A/cosθ exactly (the depth varies
    linearly along the plane), and the effective normal is N' = N − U, floored
    at zero. The surcharge is surface load — it adds weight V but no pore
    pressure. The critical-height bisection reuses this kernel, so H_c
    automatically accounts for r_u too."""
    g = model.gamma
    c = model.c
    q = model.surcharge
    ru = model.r_u
    tanphi = math.tan(phi)
    si = math.sin(beta)
    cot_i = math.cos(beta) / si
    best = None
    curve: list[dict] = []
    for k in range(1, n):
        th = beta * k / n
        sth, cth = math.sin(th), math.cos(th)
        if sth <= 1e-9:
            continue
        area = 0.5 * H * H * math.sin(beta - th) / (sth * si)   # wedge triangle area
        if area <= 0.0:
            continue
        w = g * area
        b_top = H * (cth / sth - cot_i)                          # crest width = H(cotθ − cotβ)
        vload = w + q * max(0.0, b_top)
        length = H / sth                                         # failure-plane length
        n_normal = vload * cth
        t_drive = vload * sth
        pore = ru * g * area / cth                               # U = r_u·γ·A/cosθ (audit S11)
        n_eff = max(0.0, n_normal - pore)                        # effective normal on the plane
        resist = c * length + n_eff * tanphi
        fs = (resist / t_drive) if t_drive > 1e-12 else math.inf
        if math.isfinite(fs):
            curve.append({"theta_deg": round(math.degrees(th), 2), "FS": round(fs, 4)})
        if best is None or fs < best[0]:
            best = (fs, th, {"W": w, "L": length, "N": n_normal, "T": t_drive, "area": area,
                             "b_top": max(0.0, b_top), "V": vload, "U": pore, "N_eff": n_eff})
    fs_min, th_crit, detail = best
    return fs_min, th_crit, curve, detail


def _ground(x: float, H: float, beta: float) -> float:
    """Ground-surface height at x for a simple slope: horizontal at the toe
    (y=0, x≤0), a plane face rising at β, then a horizontal crest (y=H)."""
    run = H / math.tan(beta)
    if x <= 0.0:
        return 0.0
    if x >= run:
        return H
    return x * math.tan(beta)


def _fs_slices(model: SlopeStabilityInput, phi: float, beta: float, H: float):
    """Circular slip by vertical slices → (FS_fellenius, FS_bishop, slices, geom, sums)
    or None if the trial circle encloses no sliding mass."""
    cx, cy, R = float(model.circle_x), float(model.circle_y), float(model.circle_R)
    n = model.n_slices
    g, c, ru = model.gamma, model.c, model.r_u
    tanphi = math.tan(phi)

    def arc(x: float):
        d = R * R - (x - cx) ** 2
        return (cy - math.sqrt(d)) if d > 0.0 else None

    def depth(x: float):
        ya = arc(x)
        return None if ya is None else _ground(x, H, beta) - ya

    # Locate the sliding mass: the x-interval where the lower arc is below ground.
    lo, hi = cx - R, cx + R
    scan = 4000
    xa = xb = None
    for i in range(scan + 1):
        xi = lo + (hi - lo) * i / scan
        d = depth(xi)
        if d is not None and d > 1e-6:
            if xa is None:
                xa = xi
            xb = xi
    if xa is None or xb is None or xb <= xa:
        return None

    # Refine the daylight points (h → 0) by bisection for a clean span.
    def _edge(x_out: float, x_in: float) -> float:
        for _ in range(40):
            m = 0.5 * (x_out + x_in)
            d = depth(m)
            if d is not None and d > 0.0:
                x_in = m
            else:
                x_out = m
        return x_in
    xa = _edge(xa - (hi - lo) / scan, xa)
    xb = _edge(xb + (hi - lo) / scan, xb)

    b = (xb - xa) / n
    sum_driving = 0.0
    num_fell = 0.0
    slices: list[dict] = []
    for i in range(n):
        xm = xa + (i + 0.5) * b
        d = depth(xm)
        if d is None or d <= 0.0:
            continue
        alpha = math.asin(max(-1.0, min(1.0, (xm - cx) / R)))
        w = g * b * d
        length = b / math.cos(alpha)
        u = ru * g * d
        num_fell += c * length + max(0.0, w * math.cos(alpha) - u * length) * tanphi
        sum_driving += w * math.sin(alpha)
        slices.append({"x": round(xm, 3), "alpha_deg": round(math.degrees(alpha), 2),
                       "h": round(d, 3), "W": round(w, 2), "u": round(u, 2),
                       "alpha": alpha, "b": b, "u_raw": u, "W_raw": w})
    if sum_driving <= 1e-9 or not slices:
        return None

    fs_fell = num_fell / sum_driving

    # Bishop simplified: FS on both sides → fixed-point iteration.
    fs = fs_fell if fs_fell > 0.05 else 1.0
    small_m = False
    for _ in range(80):
        num = 0.0
        for s in slices:
            m_alpha = math.cos(s["alpha"]) + math.sin(s["alpha"]) * tanphi / fs
            if m_alpha < 1e-3:
                m_alpha = 1e-3
                small_m = True
            num += (c * s["b"] + (s["W_raw"] - s["u_raw"] * s["b"]) * tanphi) / m_alpha
        fs_new = num / sum_driving
        if abs(fs_new - fs) < 1e-7:
            fs = fs_new
            break
        fs = fs_new
    fs_bishop = fs

    for s in slices:  # drop internal raw fields from the public slice list
        s.pop("alpha", None)
        s.pop("u_raw", None)
        s.pop("W_raw", None)
        s.pop("b", None)
    geom = {"cx": round(cx, 3), "cy": round(cy, 3), "R": round(R, 3),
            "x_entry": round(xa, 3), "x_exit": round(xb, 3), "H": round(H, 3),
            "run": round(H / math.tan(beta), 3)}
    sums = {"driving": sum_driving, "small_m": small_m}
    return fs_fell, fs_bishop, slices, geom, sums


def _bisect_height(fn, target: float, lo: float, hi: float):
    """Find the height/depth at which fn(x) == target (fn decreasing in x)."""
    if fn(lo) < target:            # already unsafe at the smallest size
        return None
    if fn(hi) > target:            # still safe at the largest size
        return None
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        if fn(mid) > target:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _fail(model, steps, checks, limitations, cite, fid):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "limit-equilibrium slope stability; drained (effective-stress) strength τ_f = c′ + σ′·tanφ′",
            "homogeneous soil; rigid slip surface",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(), module_key="geotech.slope_stability",
            module_version=VERSION, formula_id=fid, standard_citation=cite,
        ),
    }


def run(model: SlopeStabilityInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    phi = math.radians(model.phi)
    beta = math.radians(model.slope_angle_deg)
    method = model.method
    method_name = {"infinite": "Infinite slope", "planar": "Culmann wedge",
                   "slices": "Method of slices (Fellenius & Bishop)"}[method]

    # H13 — lengths and stresses in the units the exam gave them, converted
    # explicitly to the module's canonical m / kPa before any use. One
    # shared unit field per family: the slope geometry is stated in one
    # length unit, the soil stresses in one stress unit.
    length_converted = model.length_unit == "mm"
    stress_converted = model.stress_unit == "MPa"
    if length_converted:
        updates: dict = {}
        parts = []
        for name, sym in (("H", "H"), ("z", "z"), ("circle_x", "x_c"), ("circle_y", "y_c"), ("circle_R", "R")):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v / 1000.0
                parts.append(f"{sym}: {v:g} mm ÷ 1000 = {v / 1000.0:g} m")
        model = model.model_copy(update=updates)
        steps.append(_step(
            "Slope geometry in metres",
            r"L = L_{mm} / 1000",
            "; ".join(parts),
            round(model.H, 3) if model.H is not None else round(model.z, 3), _M, "unit-length-mm-m", cite,
            note="The drawing gives the slope geometry in mm while the calculation works in metres — converted here, not assumed.",
        ))
    if stress_converted:
        updates = {}
        parts = []
        for name, sym in (("c", "c'"), ("surcharge", "q")):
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

    results: list[dict] = []
    plot: dict = {"kind": "slope_stability", "format": "svg", "storage_path": None,
                  "method": method, "mode": model.solve_for,
                  "slope_angle_deg": model.slope_angle_deg}

    # Shared Mohr–Coulomb strength note (once).
    steps.append(_step(
        "Drained shear strength (Mohr–Coulomb)",
        r"\tau_f=c'+\sigma'\tan\varphi',\qquad FS=\dfrac{\sum \text{resisting}}{\sum \text{driving}}",
        f"c′ = {model.c:g} kPa, φ′ = {model.phi:g}°"
        + (f", r_u = {model.r_u:g}" if model.r_u > 0 else "")
        + (", parallel seepage" if model.seepage_parallel and method == "infinite" else ""),
        None, "", "ss_strength", cite,
    ))

    # ── INFINITE SLOPE ───────────────────────────────────────────────────────
    if method == "infinite":
        z = float(model.z)
        fs, d = _fs_infinite(model, phi, beta, z)
        if model.r_u > 0 or model.seepage_parallel:
            steps.append(_step(
                "Pore pressure on the slip plane",
                (r"u=\gamma_w z\cos^2\beta" if model.seepage_parallel else r"u=r_u\,\gamma z"),
                (f"u = {model.gamma_w:g}·{z:g}·cos²{model.slope_angle_deg:g}° = {d['u']:.2f} kPa"
                 if model.seepage_parallel else f"u = {model.r_u:g}·{model.gamma:g}·{z:g} = {d['u']:.2f} kPa"),
                round(d["u"], 2), _KPA, "ss_porepressure", cite,
                note=("steady seepage parallel to the slope, water table at the ground surface — "
                      "fully saturated slope; a deeper water table gives a smaller u and a higher FS"
                      + (f"; r_u = {model.r_u:g} is also supplied but seepage governs, so r_u is not used"
                         if model.r_u > 0 else "")
                      if model.seepage_parallel else None),
            ))
        steps.append(_step(
            "Infinite-slope factor of safety",
            r"FS=\dfrac{c'+(\gamma z\cos^2\beta-u)\tan\varphi'}{\gamma z\sin\beta\cos\beta}",
            f"σ_n = {d['sigma_n']:.2f} kPa, τ = {d['tau']:.2f} kPa, τ_f = {d['tau_f']:.2f} kPa → FS = {fs:.3f}"
            if math.isfinite(fs) else "τ = 0 (level slope) → FS → ∞",
            round(fs, 3) if math.isfinite(fs) else None, "", "ss_infinite", cite,
            note=("dry cohesionless slope: FS = tanφ′/tanβ" if model.c == 0 and model.r_u == 0 and not model.seepage_parallel else None)
            if not math.isfinite(fs) else
            (f"σ′ = {d['sig_eff']:.2f} kPa is negative (u exceeds σ_n), so the frictional term is clamped to zero — only cohesion resists"
             if d["sig_eff"] < 0 else
             f"dry slope (r_u = 0, no seepage), so u = 0 and σ′ = σ_n = {d['sigma_n']:.2f} kPa"
             + (" — with no cohesion FS = tanφ′/tanβ" if model.c == 0 else "")
             if model.r_u == 0 and not model.seepage_parallel else
             f"u = {d['u']:.2f} kPa lowers σ′ to {d['sig_eff']:.2f} kPa, so the frictional resistance is reduced"),
        ))
        checks.assert_true("fs_positive", (not math.isfinite(fs)) or fs > 0, "the factor of safety must be positive")
        _stability_check(checks, steps, fs, cite)
        _design_target_check(checks, steps, fs, cite, model)
        results = [
            {"key": "FS", "symbol": "FS", "label": "Factor of safety",
             "value": round(fs, 3) if math.isfinite(fs) else None, "unit": "", "classification": "result"},
            {"key": "sigma_n", "symbol": r"\sigma_n", "value": round(d["sigma_n"], 2), "unit": _KPA, "classification": "intermediate"},
            {"key": "u", "symbol": "u", "value": round(d["u"], 2), "unit": _KPA, "classification": "intermediate"},
            {"key": "tau", "symbol": r"\tau", "value": round(d["tau"], 2), "unit": _KPA, "classification": "intermediate"},
            {"key": "tau_f", "symbol": r"\tau_f", "value": round(d["tau_f"], 2), "unit": _KPA, "classification": "intermediate"},
        ]
        # FS vs slope angle (operating point marked) for the plot.
        curve = []
        for a_deg in range(2, 89, 2):
            fa, _ = _fs_infinite(model, phi, math.radians(a_deg), z)
            if math.isfinite(fa) and fa < 20:
                curve.append({"angle_deg": a_deg, "FS": round(fa, 3)})
        plot.update({"fs_vs_angle": curve, "z": round(z, 3),
                     "operating": {"angle_deg": model.slope_angle_deg, "FS": round(fs, 3) if math.isfinite(fs) else None}})

    # ── PLANAR (CULMANN) ─────────────────────────────────────────────────────
    elif method == "planar":
        H = float(model.H)
        fs, th, curve, detail = _fs_planar(model, phi, beta, H)
        if detail["b_top"] > 0 and model.surcharge > 0:
            _surcharge_note = (f"surcharge q = {model.surcharge:g} kPa acts over the crest width {detail['b_top']:.2f} m, "
                               f"adding {detail['V'] - detail['W']:.2f} kN/m to the wedge weight (V = {detail['V']:.2f} kN/m)")
        elif model.surcharge > 0:
            _surcharge_note = "no crest width remains on the critical plane (b_top = 0), so the surcharge adds nothing to the wedge"
        else:
            _surcharge_note = "no surcharge on the crest, so the wedge weight is the soil alone"
        steps.append(_step(
            "Culmann wedge weight and forces on the trial plane",
            r"W=\tfrac12\gamma H^2\dfrac{\sin(\beta-\theta)}{\sin\theta\sin\beta},\quad N=V\cos\theta,\ T=V\sin\theta",
            f"critical θ = {math.degrees(th):.1f}°: W = {detail['W']:.2f} kN/m, L = {detail['L']:.2f} m, N = {detail['N']:.2f}, T = {detail['T']:.2f} kN/m",
            round(detail["W"], 2), _KNM, "ss_culmann", cite,
            note=_surcharge_note,
        ))
        if model.r_u > 0:
            steps.append(_step(
                "Pore pressure on the trial plane (r_u)",
                r"U=r_u\,\gamma\,\dfrac{A}{\cos\theta},\quad N'=N-U",
                f"U = {model.r_u:g}·{model.gamma:g}·{detail['area']:.2f}/cos{math.degrees(th):.1f}° = {detail['U']:.2f} kN/m; "
                f"N' = {detail['N']:.2f} − {detail['U']:.2f} = {detail['N_eff']:.2f} kN/m",
                round(detail["U"], 2), _KNM, "ss_porepressure", cite,
                note="pore pressure is r_u × γ × depth, integrated over the plane — ∫depth·ds = A/cosθ exactly, "
                     "so U = r_u·γ·A/cosθ; the surcharge adds weight but no pore pressure",
            ))
        steps.append(_step(
            "Factor of safety on the critical plane (minimised over θ)",
            r"FS(\theta)=\dfrac{c'L+N'\tan\varphi'}{T},\qquad \theta_{cr}\approx\tfrac{\beta+\varphi'}{2}",
            f"FS = ({model.c:g}·{detail['L']:.2f} + {detail['N_eff']:.2f}·tan{model.phi:g}°)/{detail['T']:.2f} = {fs:.3f}",
            round(fs, 3) if math.isfinite(fs) else None, "", "ss_culmann", cite,
            note=f"the reported plane is the one giving the lowest FS — θ_cr = {math.degrees(th):.1f}° "
                 f"against the (β+φ′)/2 ≈ {(model.slope_angle_deg + model.phi) / 2:.1f}° rule of thumb"
                 + (f"; N' is the effective normal after the pore-pressure force U = {detail['U']:.2f} kN/m"
                    if model.r_u > 0 else ""),
        ))
        checks.assert_true("fs_positive", (not math.isfinite(fs)) or fs > 0, "the factor of safety must be positive")
        _stability_check(checks, steps, fs, cite)
        _design_target_check(checks, steps, fs, cite, model)
        results = [
            {"key": "FS", "symbol": "FS", "label": "Factor of safety",
             "value": round(fs, 3) if math.isfinite(fs) else None, "unit": "", "classification": "result"},
            {"key": "theta_crit", "symbol": r"\theta_{cr}", "label": "Critical plane angle",
             "value": round(math.degrees(th), 1), "unit": _DEG, "classification": "result"},
            {"key": "sum_driving", "symbol": "T", "label": "Driving force on the plane",
             "value": round(detail["T"], 2), "unit": _KNM, "classification": "intermediate"},
            {"key": "sum_resisting", "symbol": "R", "label": "Resisting force on the plane",
             "value": round(detail["T"] * fs, 2) if math.isfinite(fs) else None, "unit": _KNM, "classification": "intermediate"},
        ]
        plot.update({"fs_vs_theta": curve, "theta_crit_deg": round(math.degrees(th), 2),
                     "H": round(H, 3), "run": round(H / math.tan(beta), 3),
                     "operating": {"FS": round(fs, 3) if math.isfinite(fs) else None}})

    # ── METHOD OF SLICES (CIRCULAR) ──────────────────────────────────────────
    else:
        H = float(model.H)
        out = _fs_slices(model, phi, beta, H)
        if out is None:
            limitations.append("the trial circle encloses no sliding mass above the slope (or has no net driving moment) — check the centre and radius so the arc daylights on the slope face and toe")
            checks.assert_true("valid_circle", False, "the trial circle must define a sliding mass with a net driving moment")
            return _fail(model, steps, checks, limitations, cite, "ss_bishop")
        fs_fell, fs_bishop, slices, geom, sums = out
        steps.append(_step(
            "Slice forces (weight, base angle and pore pressure)",
            r"W_i=\gamma b\,h_i,\quad \alpha_i=\arcsin\!\dfrac{x_i-x_c}{R},\quad u_i=r_u\gamma h_i",
            f"{len(slices)} slices over x∈[{geom['x_entry']:.2f}, {geom['x_exit']:.2f}] m; ΣW·sinα = {sums['driving']:.2f} kN/m",
            len(slices), "", "ss_slice_forces", cite,
        ))
        steps.append(_step(
            "Fellenius (ordinary) factor of safety",
            r"FS=\dfrac{\sum\left[c'\ell_i+(W_i\cos\alpha_i-u_i\ell_i)\tan\varphi'\right]}{\sum W_i\sin\alpha_i}",
            f"FS_Fellenius = {fs_fell:.3f}",
            round(fs_fell, 3), "", "ss_fellenius", cite,
            note="normal to the base ignores inter-slice forces — conservative",
        ))
        steps.append(_step(
            "Bishop simplified factor of safety (iterated)",
            r"FS=\dfrac{1}{\sum W_i\sin\alpha_i}\sum\dfrac{c'b_i+(W_i-u_ib_i)\tan\varphi'}{m_{\alpha,i}},\ \ m_{\alpha,i}=\cos\alpha_i+\dfrac{\sin\alpha_i\tan\varphi'}{FS}",
            f"FS_Bishop = {fs_bishop:.3f} (converged from FS_Fellenius = {fs_fell:.3f})",
            round(fs_bishop, 3), "", "ss_bishop", cite,
            note="Bishop satisfies vertical equilibrium of each slice — the standard design value"
                 + (f"; FS_Bishop = {fs_bishop:.3f} sits at/above FS_Fellenius = {fs_fell:.3f}, as usual — the inter-slice forces add resistance"
                    if fs_bishop >= fs_fell else
                    f"; FS_Bishop = {fs_bishop:.3f} sits below FS_Fellenius = {fs_fell:.3f} — unusual, check the trial circle")
                 + ("; some slices reached the small-m_α floor (steep base near the toe at low FS), so the Bishop value there is sensitive"
                    if sums["small_m"] else ""),
        ))
        if sums["small_m"]:
            limitations.append("some slices reached a small m_α (steep base near the toe at low FS); the Bishop value there is sensitive — verify with a flatter trial circle or a rigorous method")
        checks.assert_true("fs_positive", fs_bishop > 0 and fs_fell > 0, "the factor of safety must be positive")
        checks.assert_true("bishop_ge_fellenius", fs_bishop >= fs_fell - 0.15, "Bishop's FS is normally at or above the Fellenius value")
        _stability_check(checks, steps, fs_bishop, cite, label="FS_{Bishop}")
        _design_target_check(checks, steps, fs_bishop, cite, model, label="FS_{Bishop}")
        results = [
            {"key": "FS_bishop", "symbol": "FS_{Bishop}", "label": "Bishop factor of safety",
             "value": round(fs_bishop, 3), "unit": "", "classification": "result"},
            {"key": "FS_fellenius", "symbol": "FS_{Fell}", "label": "Fellenius factor of safety",
             "value": round(fs_fell, 3), "unit": "", "classification": "result"},
            {"key": "sum_driving", "symbol": r"\sum W\sin\alpha", "label": "Driving moment / R",
             "value": round(sums["driving"], 2), "unit": _KNM, "classification": "intermediate"},
        ]
        plot.update({"ground": [{"x": round(x, 2), "y": round(_ground(x, H, beta), 3)}
                                 for x in [geom["x_entry"] - 1, 0.0, geom["run"], geom["x_exit"] + 1]],
                     "circle": {"cx": geom["cx"], "cy": geom["cy"], "R": geom["R"]},
                     "slices": slices, "geom": geom,
                     "fs_fellenius": round(fs_fell, 3), "fs_bishop": round(fs_bishop, 3),
                     "H": round(H, 3)})

    # ── CRITICAL HEIGHT (infinite / planar) ──────────────────────────────────
    if model.solve_for == "critical_height":
        target = model.target_fs
        hc: float | None = None
        hc_note: str | None = None
        if model.c <= 0:
            limitations.append("for a cohesionless slope the factor of safety is independent of height — there is no finite critical height (only the slope angle matters)")
            # Say whether that height-independent FS sits above or below the target.
            _fs_given = (_fs_infinite(model, phi, beta, float(model.z))[0] if method == "infinite"
                         else _fs_planar(model, phi, beta, float(model.H))[0])
            hc_note = (f"FS = {_fs_given:.3f} at the given size and FS does not change with height for a cohesionless slope — "
                       f"the slope is unconditionally {'stable' if _fs_given > target else 'unsafe'} at this angle "
                       f"(FS {'>' if _fs_given > target else '<'} the target {target:g})")
        elif method == "infinite":
            _fn = lambda x: _fs_infinite(model, phi, beta, x)[0]
            if _fn(0.05) < target:
                hc_note = ("FS is already below the target at the smallest size tried (0.05 m), "
                           "so no critical height exists — the slope is unsafe at any height")
            elif _fn(500.0) > target:
                hc_note = ("FS is still above the target at the largest size tried (500 m), "
                           "so no critical height exists within the search range")
            else:
                hc = _bisect_height(_fn, target, 0.05, 500.0)
        else:  # planar
            _fn = lambda x: _fs_planar(model, phi, beta, x)[0]
            if _fn(0.05) < target:
                hc_note = ("FS is already below the target at the smallest size tried (0.05 m), "
                           "so no critical height exists — the slope is unsafe at any height")
            elif _fn(500.0) > target:
                hc_note = ("FS is still above the target at the largest size tried (500 m), "
                           "so no critical height exists within the search range")
            else:
                hc = _bisect_height(_fn, target, 0.05, 500.0)
        if hc is not None and hc_note is None:
            hc_note = (f"at H = {hc:.2f} m the FS falls to the target {target:g} — below this height the slope is safer, "
                       "above it less safe")
        dim_name = "critical slip depth" if method == "infinite" else "critical height"
        steps.append(_step(
            f"{dim_name.capitalize()} for FS = {target:g}",
            r"\text{find }H:\ FS(H)=FS_{target}",
            (f"{dim_name} H = {hc:.2f} m at FS = {target:g}" if hc is not None
             else "no critical height — FS does not fall to the target at any height (see note)"),
            round(hc, 2) if hc is not None else None, _M if hc is not None else "", "ss_critical_height", cite,
            note=hc_note,
        ))
        given = float(model.z) if method == "infinite" else float(model.H)
        results.insert(0, {"key": "H_c", "symbol": ("z_c" if method == "infinite" else "H_c"),
                           "label": dim_name.capitalize(),
                           "value": round(hc, 2) if hc is not None else None, "unit": _M, "classification": "result"})
        plot.update({"target_fs": target, "H_c": round(hc, 2) if hc is not None else None, "given": round(given, 2)})

    # ── Parameters (nomenclature) ────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "method", "name": "Method", "value": method_name, "unit": "", "role": "given"},
        {"symbol": r"\beta", "name": "Slope angle", "value": f"{model.slope_angle_deg:g}", "unit": _DEG, "role": "given"},
        {"symbol": r"\gamma", "name": "Unit weight", "value": f"{model.gamma:g}", "unit": "kN/m³", "role": "given"},
        {"symbol": r"\varphi'", "name": "Friction angle", "value": f"{model.phi:g}", "unit": _DEG, "role": "given"},
    ]
    if model.c > 0:
        parameters.append({"symbol": "c'", "name": "Cohesion", "value": f"{model.c:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
    if method == "infinite":
        parameters.append({"symbol": "z", "name": "Slip depth", "value": f"{model.z:g}", "unit": _M, "role": "derived" if length_converted else "given"})
    else:
        parameters.append({"symbol": "H", "name": "Slope height", "value": f"{model.H:g}", "unit": _M, "role": "derived" if length_converted else "given"})
    if model.r_u > 0:
        parameters.append({"symbol": "r_u", "name": "Pore-pressure ratio", "value": f"{model.r_u:g}", "unit": "", "role": "given"})
    if method == "slices":
        parameters.append({"symbol": "R", "name": "Circle radius", "value": f"{model.circle_R:g}", "unit": _M, "role": "derived" if length_converted else "given"})

    # Headline derived value for the nomenclature block.
    head = next((r for r in results if r["key"] in ("FS", "FS_bishop")), None)
    if head is not None and head["value"] is not None:
        parameters.append({"symbol": "FS", "name": "Factor of safety", "value": f"{head['value']:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        f"{method_name}: limit-equilibrium analysis with drained strength τ_f = c′ + σ′·tanφ′",
        "homogeneous, isotropic soil; rigid slip surface; two-dimensional (per metre run)",
        ("slip plane parallel to the surface; semi-infinite slope" if method == "infinite"
         else "single planar failure surface through the toe (Culmann)" if method == "planar"
         else "circular slip surface; vertical slices; the reported Bishop value satisfies slice vertical equilibrium"),
    ]
    limitations = limitations + [
        "single homogeneous soil; layering, tension cracks and progressive failure are not modelled",
        "static analysis — seismic inertia and rapid-drawdown pore pressures are excluded",
        ("the Fellenius value is conservative; use the Bishop value for design" if method == "slices"
         else "a specific slip geometry is assumed; the true critical surface may differ"),
    ]

    status = "ok" if checks.all_passed else "anomaly"
    fid = {"infinite": "ss_infinite", "planar": "ss_culmann", "slices": "ss_bishop"}[method]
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
            inputs=model.model_dump(), module_key="geotech.slope_stability",
            module_version=VERSION, formula_id=fid, standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.slope_stability",
        version=VERSION,
        domain="geotechnical",
        schema=SlopeStabilityInput,
        fn=run,
        output_keys=["FS", "FS_fellenius", "FS_bishop", "H_c", "theta_crit",
                     "sigma_n", "tau", "tau_f", "u", "sum_driving", "sum_resisting"],
        formula_ids=[
            "ss_strength",
            "ss_porepressure",
            "ss_infinite",
            "ss_culmann",
            "ss_slice_forces",
            "ss_fellenius",
            "ss_bishop",
            "ss_stability",
            "ss_design_target",
            "ss_critical_height",
        ],
    )
)
