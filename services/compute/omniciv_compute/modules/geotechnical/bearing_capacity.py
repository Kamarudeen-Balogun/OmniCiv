"""geotech.bearing_capacity — ultimate & allowable bearing capacity of a
**shallow foundation**, for **any common footing shape**, under **Terzaghi,
Meyerhof or Eurocode 7**, in **drained or undrained** ground, answering
**whichever design question is asked**.

The bearing capacity of a strip footing is the classic three-term superposition

    q_ult = c·N_c·s_c·d_c·i_c  +  q·N_q·s_q·d_q·i_q  +  ½·γ·B·N_γ·s_γ·d_γ·i_γ

of a **cohesion** term, a **surcharge/embedment** term (q = γ·D_f, the overburden
at founding level) and a **self-weight** term, with the bearing-capacity factors
N_c, N_q, N_γ (functions of the friction angle φ) and the shape (s), depth (d) and
load-inclination (i) correction factors. The engine assembles that general
equation from first principles and reports every factor and every term with a
worked step, so any real footing — strip, square, circular or rectangular; near
the surface or deep; vertical or inclined load; with or without a water table —
reduces to a checkable hand calculation.

Method
------
* ``terzaghi`` — Terzaghi (1943). N_q = a²/(2cos²(45+φ/2)) with
  a = exp((3π/4 − φ/2)·tanφ); N_c = (N_q−1)·cotφ (5.7 at φ=0); N_γ
  interpolated from his published table (Bowles 1988) — Terzaghi's N_γ has
  no closed form, and the (N_q−1)·tan(1.4φ) expression is Meyerhof's, not
  his. Empirical shape constants for square (½γB·N_γ → 0.4γB·N_γ) and
  circular (0.3γB·N_γ); no depth / inclination factors.
* ``meyerhof`` — Meyerhof (1963). Prandtl–Reissner N_q = e^{π tanφ}·tan²(45+φ/2),
  N_c = (N_q−1)·cotφ, N_γ = (N_q−1)·tan(1.4φ); Meyerhof shape, depth and
  inclination factors. The general-purpose working-stress method.
* ``ec7`` — BS EN 1997-1 (Eurocode 7) Annex D. Same N_q, N_c; N_γ = 2(N_q−1)·tanφ;
  Annex-D shape factors; **partial factors** on the ground strength (γ_φ on tanφ′,
  γ_c on c′, γ_cu on c_u) and an optional resistance factor γ_R;v, so the result
  is a **design** bearing resistance q_Rd — not a working-stress allowable.

Drainage
--------
* ``drained`` — effective-stress c′, φ′; the full three-term sum.
* ``undrained`` — total stress, φ = 0 ⇒ N_c = 5.14 (π+2; 5.7 for Terzaghi),
  N_q = 1, N_γ = 0, so q_ult = c_u·N_c·(shape·depth) + q.

Solve for
---------
* ``capacity`` — CAPACITY of a given footing: q_ult, net q_ult (= q_ult − q) and
  the allowable q_all = q_ult/FS (or EC7 design q_Rd), plus the allowable load
  Q_all. If a working load Q is supplied, the mobilised factor of safety /
  utilisation is also reported. The default.
* ``footing_size`` — SIZE for a load: the least width B (diameter for circular,
  width at a fixed L/B for rectangular) whose allowable capacity carries the
  required load Q, found by bisection because the self-weight term grows with B.

The q_ult–B curve (with the operating point) and the three term contributions are
returned as a plot for every run. Lengths m, unit weights kN/m³, cohesion &
stresses kPa, loads kN (kN/m for a strip). Deterministic, self-checking and fully
transparent (docs/GUARDRAILS.md §4); the LLM must never reproduce this math.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.bearing_capacity import BearingCapacityInput

VERSION = "0.1.0"
_M = "m"
_KPA = "kPa"
_KN = "kN"
_KNM = "kN/m"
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
# Terzaghi's N_γ — the PUBLISHED table, not a fit (audit S9).
#
# Terzaghi's N_γ has no closed form: N_γ = ½·tanφ·(K_pγ/cos²φ − 1), and
# Terzaghi never published how he obtained K_pγ, so the factor is tabulated.
# The (N_q−1)·tan(1.4φ) expression the engine used here was Meyerhof's (1963)
# definition — correct for Meyerhof below, wrong for Terzaghi: at φ = 40° it
# gives 119.01 against the published 100.4 (+19%), overstating q_ult by
# 10–12% on wide footings at high φ; at φ = 5° it gives 0.08 against 0.5
# (−84%). Values below are Bowles, Foundation Analysis and Design (1988),
# as reproduced by geoengineer.org, IS 6403:1981 and the Bridge Engineering
# Handbook Table 8.6 (all agree). The engine interpolates linearly between
# published points — the standard textbook practice — so it reproduces the
# table exactly at every tabulated angle. One secondary transcription
# (Scribd Table 7.2) prints 35.0 at φ = 34°; Bowles 1988 and Bowles 5th ed.
# both print 36.0, which is used here.
_TERZAGHI_NGAMMA: list[tuple[float, float]] = [
    (0.0, 0.0), (5.0, 0.5), (10.0, 1.2), (12.0, 1.7), (14.0, 2.3),
    (15.0, 2.5), (16.0, 3.0), (18.0, 3.9), (20.0, 5.0), (25.0, 9.7),
    (28.0, 15.7), (30.0, 19.7), (32.0, 27.9), (34.0, 36.0), (35.0, 42.4),
    (36.0, 52.0), (38.0, 80.0), (40.0, 100.4), (42.0, 180.0),
    (44.0, 257.0), (45.0, 297.5), (46.0, 420.0), (48.0, 780.1),
    (50.0, 1153.2),
]


def _terzaghi_ngamma(phi_deg: float) -> tuple[float, str]:
    """Terzaghi's N_γ at φ, with the interpolation stated for the step text.

    Returns (N_γ, note): the note names the tabulated points used — an exact
    table point, or the two bracketing points and the linear interpolation.
    The schema caps φ at 50°, the last tabulated angle, so no extrapolation
    is ever needed."""
    if phi_deg <= 0.0:
        return 0.0, "φ = 0° is tabulated: N_γ = 0"
    for (x0, y0), (x1, y1) in zip(_TERZAGHI_NGAMMA, _TERZAGHI_NGAMMA[1:]):
        if x0 <= phi_deg <= x1:
            if phi_deg == x0:
                return y0, f"φ = {x0:g}° is a tabulated point: N_γ = {y0:g}"
            if phi_deg == x1:
                return y1, f"φ = {x1:g}° is a tabulated point: N_γ = {y1:g}"
            val = y0 + (y1 - y0) * (phi_deg - x0) / (x1 - x0)
            return val, (f"φ = {phi_deg:g}° lies between the tabulated {x0:g}° (N_γ = {y0:g}) "
                         f"and {x1:g}° (N_γ = {y1:g}): N_γ = {y0:g} + ({phi_deg:g}−{x0:g})/({x1:g}−{x0:g})·"
                         f"({y1:g}−{y0:g}) = {val:.2f} (linear interpolation between published points)")
    raise ValueError(f"φ = {phi_deg:g}° is outside Terzaghi's published table (0–50°)")


# --------------------------------------------------------------------------- #
# Bearing-capacity factors N_c, N_q, N_γ per method (φ in degrees).
# --------------------------------------------------------------------------- #
def _bearing_factors(method: str, phi_deg: float) -> tuple[float, float, float]:
    if phi_deg <= 0.0:  # undrained / φ = 0
        nc = 5.7 if method == "terzaghi" else (math.pi + 2.0)  # 5.14
        return nc, 1.0, 0.0
    phi = math.radians(phi_deg)
    t = math.tan(phi)
    if method == "terzaghi":
        a = math.exp((3.0 * math.pi / 4.0 - phi / 2.0) * t)
        nq = a * a / (2.0 * math.cos(math.pi / 4.0 + phi / 2.0) ** 2)
        nc = (nq - 1.0) / t
        ngamma, _ = _terzaghi_ngamma(phi_deg)  # published table, interpolated
        return nc, nq, ngamma
    # Meyerhof & EC7 share the Prandtl–Reissner N_q, N_c
    nq = math.exp(math.pi * t) * math.tan(math.pi / 4.0 + phi / 2.0) ** 2
    nc = (nq - 1.0) / t
    if method == "meyerhof":
        ngamma = (nq - 1.0) * math.tan(1.4 * phi)
    else:  # ec7
        ngamma = 2.0 * (nq - 1.0) * t
    return nc, nq, ngamma


def _shape_factors(method: str, shape: str, phi_deg: float, B: float, L: float,
                   nq: float, nc: float) -> tuple[float, float, float]:
    if shape == "strip":
        return 1.0, 1.0, 1.0
    phi = math.radians(phi_deg)
    bl = 1.0 if shape in ("square", "circular") else (B / L)
    if method == "terzaghi":
        if shape == "square":
            return 1.3, 1.0, 0.8          # ½·0.8 = 0.4 γB  (Terzaghi square)
        if shape == "circular":
            return 1.3, 1.0, 0.6          # ½·0.6 = 0.3 γB  (Terzaghi circular)
        return 1.0 + 0.3 * bl, 1.0, 1.0 - 0.2 * bl  # rectangular interpolation
    if method == "meyerhof":
        kp = math.tan(math.pi / 4.0 + phi / 2.0) ** 2
        sc = 1.0 + 0.2 * kp * bl
        if phi_deg >= 10.0:
            sq = sg = 1.0 + 0.1 * kp * bl
        else:
            sq = sg = 1.0
        return sc, sq, sg
    # ec7 (Annex D.4)
    if phi_deg <= 0.0:  # undrained
        return 1.0 + 0.2 * bl, 1.0, 1.0
    sq = 1.0 + bl * math.sin(phi)
    sg = 1.0 - 0.3 * bl
    sc = (sq * nq - 1.0) / (nq - 1.0)
    return sc, sq, sg


def _depth_factors(method: str, phi_deg: float, Df: float, B: float) -> tuple[float, float, float]:
    # Only Meyerhof carries depth factors here; Terzaghi (1943) and EC7 Annex D omit them.
    # Meyerhof: D_f/B ≤ 1 uses the linear form; D_f/B > 1 uses arctan(D_f/B).
    if method != "meyerhof" or Df <= 0.0:
        return 1.0, 1.0, 1.0
    phi = math.radians(phi_deg)
    rtkp = math.tan(math.pi / 4.0 + phi / 2.0)  # √Kp
    ratio = Df / B
    term = ratio if ratio <= 1.0 else math.atan(ratio)
    dc = 1.0 + 0.2 * rtkp * term
    if phi_deg >= 10.0:
        dq = dg = 1.0 + 0.1 * rtkp * term
    else:
        dq = dg = 1.0
    return dc, dq, dg


def _incl_factors(phi_deg: float, alpha_deg: float) -> tuple[float, float, float]:
    # Meyerhof inclination factors (also applied to Terzaghi/EC7 here as a documented
    # angle-based extension; a rigorous EC7 uses the H/V m-method).
    if alpha_deg <= 0.0:
        return 1.0, 1.0, 1.0
    ic = iq = (1.0 - alpha_deg / 90.0) ** 2
    if phi_deg > 0.0:
        ig = (1.0 - alpha_deg / phi_deg) ** 2 if alpha_deg < phi_deg else 0.0
    else:
        ig = 1.0
    return ic, iq, ig


def _shape_note(method: str, shape: str, phi_deg: float, B: float, L: float,
                sc: float, sq: float, sg: float) -> str:
    """Phase 1: state which shape-factor rule applied, with the numbers
    compared and the branch taken. Text only; the values come from
    _shape_factors, unchanged."""
    if shape == "strip":
        return "strip footing, so no shape correction — all shape factors are 1.0"
    bl = 1.0 if shape in ("square", "circular") else (B / L)
    if method == "terzaghi":
        if shape == "square":
            return "Terzaghi square: s_c = 1.3, s_γ = 0.8 (the ½γB term becomes 0.4γB)"
        if shape == "circular":
            return "Terzaghi circular: s_c = 1.3, s_γ = 0.6 (the ½γB term becomes 0.3γB)"
        return (f"Terzaghi rectangular: s_c = 1 + 0.3(B/L) = {sc:.3f}, "
                f"s_γ = 1 − 0.2(B/L) = {sg:.3f}")
    if method == "meyerhof":
        phi = math.radians(phi_deg)
        kp = math.tan(math.pi / 4.0 + phi / 2.0) ** 2
        base = f"Meyerhof shape factors (K_p = {kp:.3f}, B/L = {bl:.3f}): s_c = {sc:.3f}"
        if phi_deg >= 10.0:
            return base + f"; φ′ = {phi_deg:g}° ≥ 10°, so s_q = s_γ = 1 + 0.1·K_p·(B/L) = {sq:.3f}"
        return base + f"; {'φ′' if phi_deg > 0 else 'φ'} = {phi_deg:g}° < 10°, so s_q = s_γ = 1.0 — no surcharge/self-weight shape correction"
    if phi_deg <= 0.0:
        return f"EC7 Annex D, undrained: s_c = 1 + 0.2(B/L) = {sc:.3f}, s_q = s_γ = 1.0"
    return (f"EC7 Annex D shape factors: s_q = 1 + (B/L)·sinφ = {sq:.3f}, "
            f"s_γ = 1 − 0.3(B/L) = {sg:.3f}, s_c = {sc:.3f} (from s_q)")


def _water(model: BearingCapacityInput, B: float) -> tuple[float, float, str]:
    """Effective surcharge q at founding level and effective unit weight for the
    self-weight term, given the water table. Returns (q, gamma_eff, note)."""
    g = model.gamma
    Df = model.Df
    dw = model.water_table_depth
    gsat = model.gamma_sat if model.gamma_sat is not None else g
    gsub = gsat - model.gamma_w
    if dw is None or dw >= Df + B:
        return g * Df, g, "water table deep (≥ D_f + B): no effect"
    if dw <= Df:
        q = g * dw + gsub * (Df - dw)
        return q, gsub, f"water table at/above the base (d_w = {dw:g} m ≤ D_f): submerged weight γ′ = {gsub:.2f} kN/m³ below it"
    # D_f < d_w < D_f + B — water within the failure wedge: interpolate γ linearly
    q = g * Df
    gamma_eff = gsub + (dw - Df) / B * (g - gsub)
    return q, gamma_eff, f"water table {dw:g} m depth, within B below the base: γ interpolated to {gamma_eff:.2f} kN/m³"


def _area(shape: str, B: float, L: float) -> float:
    if shape == "strip":
        return B          # per metre run (m²/m)
    if shape == "square":
        return B * B
    if shape == "circular":
        return math.pi * B * B / 4.0
    return B * L          # rectangular


def _fail(model, steps, checks, limitations, cite):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "general (not local) shear failure; homogeneous soil to a depth ≳ B below the base",
            "rigid footing, uniform contact pressure; Mohr–Coulomb strength",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.bearing_capacity",
            module_version=VERSION,
            formula_id="bc_terzaghi_general",
            standard_citation=cite,
        ),
    }


def run(model: BearingCapacityInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    if model.Df_unit == "mm" and model.Df != 0:
        # H13 — the founding depth in the unit the exam drawing gave it.
        df_m = model.Df / 1000.0
        model = model.model_copy(update={"Df": df_m})
        steps.append(_step(
            "Founding depth in metres",
            r"D_f = D_{f,mm} / 1000",
            f"D_f = {model.Df * 1000:g} mm ÷ 1000 = {df_m:g} m",
            round(df_m, 3), "m", "unit-depth-mm-m", standard_citation,
            note="The drawing gives the founding depth in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    method = model.method
    shape = model.shape
    drained = model.drainage == "drained"
    cite = standard_citation

    phi_deg = model.phi if drained else 0.0
    c = model.c                                  # c′ (drained) or c_u (undrained)
    alpha = model.load_inclination_deg
    method_name = {"terzaghi": "Terzaghi (1943)", "meyerhof": "Meyerhof (1963)",
                   "ec7": "BS EN 1997-1 (Eurocode 7) Annex D"}[method]

    # ── EC7: apply partial factors to the ground strength → design strengths ────
    if method == "ec7":
        if drained:
            phi_used = math.degrees(math.atan(math.tan(math.radians(phi_deg)) / model.gamma_phi))
            c_used = c / model.gamma_c
            steps.append(_step(
                "EC7 design strengths (partial factors on the ground)",
                r"\varphi'_d=\arctan\!\Big(\dfrac{\tan\varphi'}{\gamma_\varphi}\Big),\quad c_d=\dfrac{c'}{\gamma_c}",
                f"φ′_d = arctan(tan{phi_deg:g}°/{model.gamma_phi:g}) = {phi_used:.2f}°;  c_d = {c:g}/{model.gamma_c:g} = {c_used:.2f} kPa",
                round(phi_used, 2), _DEG, "bc_ec7_partial", cite,
            ))
        else:
            phi_used = 0.0
            c_used = c / model.gamma_cu
            steps.append(_step(
                "EC7 design undrained strength (partial factor)",
                r"c_{u,d}=\dfrac{c_u}{\gamma_{cu}}",
                f"c_u,d = {c:g}/{model.gamma_cu:g} = {c_used:.2f} kPa",
                round(c_used, 2), _KPA, "bc_ec7_partial", cite,
            ))
    else:
        phi_used, c_used = phi_deg, c

    # ── Bearing-capacity factors ────────────────────────────────────────────────
    nc, nq, ngamma = _bearing_factors(method, phi_used)
    ng_note = _terzaghi_ngamma(phi_used)[1] if method == "terzaghi" and drained else ""
    steps.append(_step(
        f"Bearing-capacity factors ({method_name})",
        (r"N_q=\dfrac{a^2}{2\cos^2(45+\varphi/2)},\ N_c=(N_q-1)\cot\varphi,\ N_\gamma=\text{Terzaghi table}(\varphi)"
         if method == "terzaghi" else
         r"N_q=e^{\pi\tan\varphi}\tan^2(45+\varphi/2),\ N_c=(N_q-1)\cot\varphi,\ N_\gamma=" +
         (r"(N_q-1)\tan(1.4\varphi)" if method == "meyerhof" else r"2(N_q-1)\tan\varphi")),
        f"{'φ′' if drained else 'φ'} = {phi_used:.2f}° → N_c = {nc:.2f}, N_q = {nq:.2f}, N_γ = {ngamma:.2f}"
        + (f"; {ng_note}" if ng_note else ""),
        round(nc, 2), "", "bc_factors", cite,
        note=("undrained: φ = 0 ⇒ N_c = 5.7 (Terzaghi) / 5.14 (π+2), N_q = 1, N_γ = 0"
              if not drained else
              ("drained: φ′ > 0, so the general N_c/N_q formulas apply — no φ = 0 shortcut; "
               "N_γ is read from Terzaghi's published table (Bowles 1988), interpolated between tabulated angles"
               if method == "terzaghi" else
               "drained: φ′ > 0, so the general N_c/N_q/N_γ formulas apply — no φ = 0 shortcut")),
    ))
    checks.assert_true("Nc_positive", nc > 0, "N_c must be positive")

    # ── Solve for the size, or take the given size ──────────────────────────────
    def _capacity(B: float, L: float) -> dict:
        """All bearing quantities for a footing of width B (length L). Pure — used
        both for the answer and for the sizing bisection."""
        sc, sq, sg = _shape_factors(method, shape, phi_used, B, L, nq, nc)
        dc, dq, dg = _depth_factors(method, phi_used, model.Df, B)
        ic, iq, ig = _incl_factors(phi_used, alpha)
        q, gamma_eff, wnote = _water(model, B)
        t_c = c_used * nc * sc * dc * ic
        t_q = q * nq * sq * dq * iq
        t_g = 0.5 * gamma_eff * B * ngamma * sg * dg * ig
        q_ult = t_c + t_q + t_g
        return {
            "B": B, "L": L, "sc": sc, "sq": sq, "sg": sg, "dc": dc, "dq": dq, "dg": dg,
            "ic": ic, "iq": iq, "ig": ig, "q": q, "gamma_eff": gamma_eff, "wnote": wnote,
            "t_c": t_c, "t_q": t_q, "t_g": t_g, "q_ult": q_ult,
        }

    def _allow_pressure(q_ult: float) -> float:
        """Allowable (Terzaghi/Meyerhof: q_ult/FS) or design (EC7: q_ult/γ_R;v) bearing pressure."""
        return q_ult / (model.gamma_Rv if method == "ec7" else model.FS)

    if model.solve_for == "footing_size":
        Q = float(model.Q)
        ratio = (model.LB_ratio if model.LB_ratio is not None
                 else (model.L / model.B if (model.L and model.B) else 1.0))

        def _capacity_load(B: float) -> float:
            L = ratio * B if shape == "rectangular" else (model.L or B)
            cap = _capacity(B, L)
            return _allow_pressure(cap["q_ult"]) * _area(shape, B, L)

        lo, hi = 0.05, 0.05
        hi = 0.5
        guard = 0
        while _capacity_load(hi) < Q and guard < 200:
            hi *= 1.4
            guard += 1
            if hi > 100.0:
                break
        if _capacity_load(hi) < Q:
            limitations.append(
                f"the required load Q = {Q:g} {_KNM if shape == 'strip' else _KN} cannot be carried by a footing up to "
                f"B = {hi:.1f} m at the chosen safety level — reduce the load, deepen the footing or improve the ground"
            )
            checks.assert_true("size_found", False, "no footing width within the modelled range carries the load")
            return _fail(model, steps, checks, limitations, cite)
        for _ in range(200):
            mid = 0.5 * (lo + hi)
            if _capacity_load(mid) < Q:
                lo = mid
            else:
                hi = mid
            if (hi - lo) < 1e-5:
                break
        B = 0.5 * (lo + hi)
        L = ratio * B if shape == "rectangular" else (model.L or B)
        steps.append(_step(
            "Required footing size for the load",
            r"\text{find }B:\; q_{all}(B)\cdot A(B) = Q",
            (f"least width B whose allowable capacity carries Q = {Q:g} {_KNM if shape == 'strip' else _KN} "
             f"(bisection on q_all(B)·A(B)): B = {B:.3f} m"
             + (f", L = {L:.3f} m (L/B = {ratio:g})" if shape == "rectangular" else "")),
            round(B, 3), _M, "bc_footing_size", cite,
        ))
    else:
        B = float(model.B)
        L = float(model.L) if model.L is not None else B

    cap = _capacity(B, L)
    q_ult = cap["q_ult"]

    # Geometry / dimension echo.
    steps.append(_step(
        "Footing geometry and founding depth",
        r"B,\ L,\ D_f,\ A",
        (f"{shape}: " + (f"B = {B:.3f} m" if shape != "rectangular" else f"B×L = {B:.3f}×{L:.3f} m")
         + f";  D_f = {model.Df:g} m;  A = {_area(shape, B, L):.3f} " + ("m²/m" if shape == "strip" else "m²")),
        round(_area(shape, B, L), 3), ("m²/m" if shape == "strip" else "m²"), "bc_geometry", cite,
    ))

    # Correction factors (only the informative ones).
    fac_txt = (f"shape s_c={cap['sc']:.3f}, s_q={cap['sq']:.3f}, s_γ={cap['sg']:.3f} "
               f"({_shape_note(method, shape, phi_used, B, L, cap['sc'], cap['sq'], cap['sg'])})")
    if method == "meyerhof" and model.Df > 0:
        fac_txt += f";  depth d_c={cap['dc']:.3f}, d_q={cap['dq']:.3f}, d_γ={cap['dg']:.3f}"
        fac_txt += (f" (Meyerhof arctan form, D_f/B = {model.Df / B:.2f} > 1 — linear form would give "
                    f"d_c = {1.0 + 0.2 * math.tan(math.pi / 4.0 + math.radians(model.phi) / 2.0) * (model.Df / B):.3f})"
                    if model.Df / B > 1.0 else
                    f" (Meyerhof linear form, D_f/B = {model.Df / B:.2f} ≤ 1; above D_f/B = 1 the arctan form applies)")
    elif method == "meyerhof":
        fac_txt += ";  no depth correction (D_f = 0, so d = 1.0)"
    elif method == "terzaghi":
        fac_txt += ";  Terzaghi carries no depth factors, so d = 1.0"
    else:  # ec7
        fac_txt += ";  EC7 Annex D omits depth factors, so d = 1.0"
    if alpha > 0:
        fac_txt += f";  inclination i_c={cap['ic']:.3f}, i_q={cap['iq']:.3f}, i_γ={cap['ig']:.3f} (α={alpha:g}°"
        if phi_used > 0.0 and alpha >= phi_used:
            fac_txt += f"; α = {alpha:g}° ≥ φ′ = {phi_used:.2f}°, so i_γ = 0 — the load is steeper than the friction angle, so the self-weight term carries nothing)"
        elif phi_used <= 0.0:
            fac_txt += "; φ = 0 (undrained), so i_γ stays 1.0)"
        else:
            fac_txt += f"; i_γ = (1 − α/φ)² = {cap['ig']:.3f})"
    else:
        fac_txt += ";  vertical load (α = 0°), so no inclination reduction — all i = 1.0"
    steps.append(_step(
        "Correction factors (shape, depth, inclination)",
        r"s_{c,q,\gamma},\ d_{c,q,\gamma},\ i_{c,q,\gamma}",
        fac_txt, round(cap["sc"], 3), "", "bc_correction", cite,
    ))

    # Surcharge & water.
    steps.append(_step(
        "Surcharge at founding level (and water table)",
        r"q = \gamma\,D_f",
        f"q = {cap['q']:.2f} kPa;  effective γ for the ½γB term = {cap['gamma_eff']:.2f} kN/m³  [{cap['wnote']}]",
        round(cap["q"], 2), _KPA, "bc_surcharge", cite,
    ))

    # The three terms and the ultimate capacity.
    term_formula = {"terzaghi": "bc_terzaghi_general", "meyerhof": "bc_meyerhof_general", "ec7": "bc_ec7_general"}[method]
    steps.append(_step(
        "Ultimate bearing capacity (three-term sum)" + (" — EC7 design resistance" if method == "ec7" else ""),
        r"q_{ult}=c\,N_c s_c d_c i_c + q\,N_q s_q d_q i_q + \tfrac12\gamma B\,N_\gamma s_\gamma d_\gamma i_\gamma",
        (f"cohesion {cap['t_c']:.2f} + surcharge {cap['t_q']:.2f} + self-weight {cap['t_g']:.2f} = "
         f"{q_ult:.2f} kPa"),
        round(q_ult, 2), _KPA, term_formula, cite,
    ))
    checks.non_negative("q_ult_nonneg", q_ult, "q_ult")

    q_net = q_ult - cap["q"]
    steps.append(_step(
        "Net ultimate bearing capacity",
        r"q_{net,ult}=q_{ult}-q",
        f"q_net,ult = {q_ult:.2f} − {cap['q']:.2f} = {q_net:.2f} kPa",
        round(q_net, 2), _KPA, "bc_net", cite,
    ))

    area = _area(shape, B, L)
    load_unit = _KNM if shape == "strip" else _KN
    results: list[dict] = []

    if method == "ec7":
        q_rd = q_ult / model.gamma_Rv
        R_d = q_rd * area
        steps.append(_step(
            "EC7 design bearing resistance",
            r"q_{Rd}=q_{ult}/\gamma_{R;v},\quad R_d=q_{Rd}\,A",
            f"q_Rd = {q_ult:.2f}/{model.gamma_Rv:g} = {q_rd:.2f} kPa;  R_d = {q_rd:.2f}×{area:.3f} = {R_d:.2f} {load_unit}",
            round(q_rd, 2), _KPA, "bc_ec7_resistance", cite,
        ))
        if model.solve_for == "footing_size":
            results.append({"key": "B", "symbol": "B", "value": round(B, 3), "unit": _M, "classification": "result"})
            if shape == "rectangular":
                results.append({"key": "L", "symbol": "L", "value": round(L, 3), "unit": _M, "classification": "result"})
        results.append({"key": "q_Rd", "symbol": "q_{Rd}", "value": round(q_rd, 2), "unit": _KPA, "classification": "result"})
        results.append({"key": "R_d", "symbol": "R_d", "value": round(R_d, 2), "unit": load_unit, "classification": "result"})
        if model.Q is not None:
            v_ed = float(model.Q)
            util = (v_ed / R_d) if R_d > 0 else math.inf
            ok = util <= 1.0 + 1e-9
            steps.append(_step(
                "Verify the design action against the design resistance",
                r"V_d \le R_d \;\Leftrightarrow\; V_d/R_d \le 1",
                f"V_d/R_d = {v_ed:g}/{R_d:.2f} = {util:.3f} → {'OK (V_d ≤ R_d)' if ok else 'NOT satisfied (V_d > R_d)'}",
                round(util, 3) if math.isfinite(util) else None, "", "bc_ec7_verify", cite,
            ))
            checks.assert_true("design_resistance_ok", ok, "the design action V_d must not exceed the design resistance R_d")
            results.append({"key": "utilization", "symbol": "V_d/R_d",
                            "value": round(util, 3) if math.isfinite(util) else None, "unit": "", "classification": "result"})
    else:
        q_all = q_ult / model.FS
        q_net_all = q_net / model.FS
        Q_all = q_all * area
        steps.append(_step(
            "Allowable bearing capacity and load",
            r"q_{all}=q_{ult}/FS,\quad Q_{all}=q_{all}\,A",
            f"q_all = {q_ult:.2f}/{model.FS:g} = {q_all:.2f} kPa;  net q_all = {q_net_all:.2f} kPa;  "
            f"Q_all = {q_all:.2f}×{area:.3f} = {Q_all:.2f} {load_unit}",
            round(q_all, 2), _KPA, "bc_allowable", cite,
        ))
        checks.assert_true("FS_gt_1", model.FS > 1.0, "the factor of safety must exceed 1")
        if model.solve_for == "footing_size":
            results.append({"key": "B", "symbol": "B", "value": round(B, 3), "unit": _M, "classification": "result"})
            if shape == "rectangular":
                results.append({"key": "L", "symbol": "L", "value": round(L, 3), "unit": _M, "classification": "result"})
        results.append({"key": "q_ult", "symbol": "q_{ult}", "value": round(q_ult, 2), "unit": _KPA, "classification": "result"})
        results.append({"key": "q_net_ult", "symbol": "q_{net,ult}", "value": round(q_net, 2), "unit": _KPA, "classification": "result"})
        results.append({"key": "q_allow", "symbol": "q_{all}", "value": round(q_all, 2), "unit": _KPA, "classification": "result"})
        results.append({"key": "Q_allow", "symbol": "Q_{all}", "value": round(Q_all, 2), "unit": load_unit, "classification": "result"})
        if model.Q is not None and model.solve_for == "capacity":
            q_app = float(model.Q) / area
            fs_mob = (q_ult / q_app) if q_app > 0 else math.inf
            ok = fs_mob >= model.FS - 1e-9
            steps.append(_step(
                "Mobilised factor of safety for the working load",
                r"FS_{mob}=q_{ult}/q_{applied},\quad q_{applied}=Q/A",
                f"q_applied = {float(model.Q):g}/{area:.3f} = {q_app:.2f} kPa;  FS_mob = {q_ult:.2f}/{q_app:.2f} = {fs_mob:.2f} "
                f"→ {'OK (≥ FS)' if ok else 'BELOW the target FS'}",
                round(fs_mob, 2) if math.isfinite(fs_mob) else None, "", "bc_fs_mobilised", cite,
            ))
            checks.assert_true("fs_mobilised_ok", ok, f"the mobilised factor of safety should be ≥ the target FS = {model.FS:g}")
            results.append({"key": "FS_mob", "symbol": "FS_{mob}",
                            "value": round(fs_mob, 2) if math.isfinite(fs_mob) else None, "unit": "", "classification": "result"})

    # Bearing-capacity factors as intermediates.
    results.append({"key": "Nc", "symbol": "N_c", "value": round(nc, 2), "unit": "", "classification": "intermediate"})
    results.append({"key": "Nq", "symbol": "N_q", "value": round(nq, 2), "unit": "", "classification": "intermediate"})
    results.append({"key": "Ngamma", "symbol": "N_\\gamma", "value": round(ngamma, 2), "unit": "", "classification": "intermediate"})

    # ── Plot: q_ult versus footing width B, with the operating point + term split ─
    b_lo = max(0.25, 0.4 * B)
    b_hi = max(b_lo + 0.5, 2.0 * B)
    curve: list[dict] = []
    n_samples = 40
    for i in range(n_samples + 1):
        bb = b_lo + (b_hi - b_lo) * i / n_samples
        ll = (L / B) * bb if (shape == "rectangular" and B > 0) else (L if shape == "rectangular" else bb)
        curve.append({"B": round(bb, 3), "q_ult": round(_capacity(bb, ll)["q_ult"], 2)})
    plot = {
        "kind": "bearing_capacity",
        "format": "svg",
        "storage_path": None,
        "method": method,
        "shape": shape,
        "mode": model.solve_for,
        "B": round(B, 3),
        # Founding depth and footing length — both already solved/known in this
        # module (Df is a model input, L the solved/derived length); the web
        # tier draws the footing section and 3D block from them. No new
        # computation: these are pass-throughs of existing values.
        "Df": round(model.Df, 3),
        "L": round(L, 3),
        "curve": curve,
        "marker": {"B": round(B, 3), "q_ult": round(q_ult, 2),
                   "label": ("required B" if model.solve_for == "footing_size" else "given B")},
        "terms": {"cohesion": round(cap["t_c"], 2), "surcharge": round(cap["t_q"], 2),
                  "self_weight": round(cap["t_g"], 2)},
        "q_unit": _KPA,
        "B_unit": _M,
    }

    # ── Parameters (nomenclature) ──────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "method", "name": "Method", "value": method_name, "unit": "", "role": "given"},
        {"symbol": "shape", "name": "Footing shape", "value": shape, "unit": "", "role": "given"},
        {"symbol": "drainage", "name": "Drainage", "value": model.drainage, "unit": "", "role": "given"},
    ]
    if model.solve_for == "capacity":
        parameters.append({"symbol": "B", "name": "Footing width/diameter", "value": f"{B:g}", "unit": _M, "role": "given"})
        if shape == "rectangular":
            parameters.append({"symbol": "L", "name": "Footing length", "value": f"{L:g}", "unit": _M, "role": "given"})
    parameters.append({"symbol": "D_f", "name": "Founding depth", "value": f"{model.Df:g}", "unit": _M, "role": "given"})
    parameters.append({"symbol": r"\gamma", "name": "Unit weight", "value": f"{model.gamma:g}", "unit": _UW, "role": "given"})
    parameters.append({"symbol": ("c_u" if not drained else "c'"), "name": "Cohesion", "value": f"{c:g}", "unit": _KPA, "role": "given"})
    if drained:
        parameters.append({"symbol": r"\varphi'", "name": "Friction angle", "value": f"{model.phi:g}", "unit": _DEG, "role": "given"})
    if model.water_table_depth is not None:
        parameters.append({"symbol": "d_w", "name": "Water-table depth", "value": f"{model.water_table_depth:g}", "unit": _M, "role": "given"})
    if alpha > 0:
        parameters.append({"symbol": r"\alpha", "name": "Load inclination", "value": f"{alpha:g}", "unit": _DEG, "role": "given"})
    if model.solve_for == "footing_size":
        parameters.append({"symbol": "Q", "name": "Required load", "value": f"{model.Q:g}", "unit": load_unit, "role": "given"})
    parameters.extend([
        {"symbol": "N_c", "name": "Bearing factor N_c", "value": f"{nc:.2f}", "unit": "", "role": "derived"},
        {"symbol": "N_q", "name": "Bearing factor N_q", "value": f"{nq:.2f}", "unit": "", "role": "derived"},
        {"symbol": r"N_\gamma", "name": "Bearing factor N_γ", "value": f"{ngamma:.2f}", "unit": "", "role": "derived"},
        {"symbol": "q_{ult}", "name": "Ultimate bearing capacity", "value": f"{q_ult:.2f}", "unit": _KPA, "role": "derived"},
    ])

    # ── Assumptions & limitations ───────────────────────────────────────────────
    assumptions = [
        f"{method_name} bearing-capacity theory; general (not local) shear failure",
        "homogeneous soil for ≳ B below the base; rigid footing; uniform contact pressure",
        ("effective-stress parameters c′, φ′ (drained)" if drained else "total-stress, φ = 0 undrained analysis (c = c_u)"),
    ]
    if method == "terzaghi":
        assumptions.append("Terzaghi N_γ interpolated from his published table (Bowles 1988); no depth or inclination factors in his theory")
    if method == "ec7":
        assumptions.append("EC7 partial factors applied to the ground strength (material-factor approach); Annex D omits depth factors")
    limitations = limitations + [
        "shallow-foundation bearing capacity only (D_f ≲ B); settlement is NOT checked — the allowable pressure may be governed by settlement, not bearing",
        "concentric loading unless a load inclination α is given; eccentricity (Meyerhof effective-area B′ = B − 2e) is not applied here",
        "single soil layer; a layered or non-homogeneous profile below the footing is outside this model",
    ]
    if alpha > 0 and method != "meyerhof":
        limitations.append("inclination factors use Meyerhof's angle-based form; a rigorous EC7 check uses the H/V m-method")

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
            module_key="geotech.bearing_capacity",
            module_version=VERSION,
            formula_id=term_formula,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.bearing_capacity",
        version=VERSION,
        domain="geotechnical",
        schema=BearingCapacityInput,
        fn=run,
        output_keys=["B", "L", "q_ult", "q_net_ult", "q_allow", "Q_allow", "q_Rd", "R_d",
                     "utilization", "FS_mob", "Nc", "Nq", "Ngamma"],
        formula_ids=[
            "bc_factors",
            "bc_terzaghi_general",
            "bc_meyerhof_general",
            "bc_ec7_general",
            "bc_ec7_partial",
            "bc_correction",
            "bc_surcharge",
            "bc_net",
            "bc_allowable",
            "bc_ec7_resistance",
            "bc_footing_size",
        ],
    )
)
