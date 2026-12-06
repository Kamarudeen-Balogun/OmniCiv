"""geotech.settlement — settlement of a **shallow foundation** under its contact
pressure: the **immediate (elastic)** settlement that appears as the load is
applied, and the **Schmertmann** strain-influence settlement for sands, with an
optional **total** settlement when the primary consolidation settlement (from
``geotech.consolidation``) is supplied, checked against an allowable settlement.

Why this module exists
----------------------
Bearing capacity answers whether the ground **fails in shear**; it says nothing
about how far the footing **sinks**. A footing can pass bearing with room to
spare and still settle too much — settlement, not bearing, governs the design
of most footings on compressible ground. ``geotech.consolidation`` covers the
**time-dependent** primary consolidation of a clay layer; this module covers
the **immediate** settlement of the footing itself, which consolidation does
not compute. The two add: S_total = S_i + S_c.

Methods
-------
* ``elastic`` — elastic (Boussinesq) theory for a uniformly loaded flexible
  area: S_i = q·B·(1−ν²)/E_s · I. The influence factor I is the closed-form
  Boussinesq corner solution (Steinbrenner), so no table is needed: the corner
  value is I = [L·ln((B+R)/L) + B·ln((L+R)/B)] / (π·B) with R = √(L²+B²);
  the centre is four quarter-rectangles; ``average`` is the common 0.85 ×
  centre approximation and ``rigid`` the common 0.80 × centre approximation
  for a rigid footing — both stated as approximations, not code values. A
  circular footing uses the equal-area square.
* ``schmertmann`` — Schmertmann (1970, as modified 1978) strain-influence
  factor method for sands: S = C1·C2·Δp·Σ(I_z/E_s·Δz). The 1978 profile
  starts at I_z = 0.1 at the base for a square / circular footing and 0.2 for
  a strip, rises linearly to I_zp = 0.5 + 0.1·√(Δp/σ′_vp) at depth B/2 below
  the base (square / circular) or B (strip), then falls to zero at 2B (square)
  or 4B (strip); rectangular footings interpolate linearly in L/B between the
  two, which is Schmertmann's own recommendation. (The original 1970 profile
  started at zero at the base — superseded by the 1978 modification — and
  understates settlement by 4–7%.) C1 = 1 − 0.5·σ′_v0/Δp (≥ 0.5) corrects for
  embedment; C2 = 1 + 0.2·log₁₀(t/0.1) allows for creep with time. The I_z
  integral over each layer is exact for the piecewise-linear profile.

Framing standards
-----------------
Settlement is the **serviceability** check for a shallow foundation:
BS EN 1997-1 §6.4 requires a settlement analysis at the serviceability limit
state, and BS 8004:2015 (Code of practice for foundations) is the framing
standard for foundation settlement. Neither standard prescribes the elastic or
Schmertmann equations or a universal allowable settlement — those are methods
and project limits, cited as such — so no clause number is claimed for them
here. The default allowable of 25 mm is an **assumed default** (the value
commonly used for isolated footings), labelled as such: change it to the
project's limit.

Deterministic, self-checking and fully transparent (docs/GUARDRAILS.md §4);
the LLM must never reproduce this math. A total settlement above the allowable
is reported with status ``anomaly`` — never silently passed.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.settlement import SettlementInput

VERSION = "0.1.0"
_M = "m"
_MM = "mm"
_KPA = "kPa"
_MPA = "MPa"

# The average / rigid multipliers on the flexible-centre settlement are the
# common textbook approximations (0.85 / 0.80), stated as such in the steps —
# not code values.
_AVG_FACTOR = 0.85
_RIGID_FACTOR = 0.80
# Schmertmann's C1 floor: the embedment correction never goes below 0.5.
_C1_MIN = 0.5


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
# Pure kernels.
# --------------------------------------------------------------------------- #
def _I_corner(L: float, B: float) -> float:
    """Boussinesq influence factor at the CORNER of a uniformly loaded flexible
    rectangle L × B, referred to width B (Steinbrenner closed form).

    I = [L·ln((B+R)/L) + B·ln((L+R)/B)] / (π·B),  R = √(L²+B²).
    Check: a square gives 0.561 (textbook corner value 0.56)."""
    R = math.sqrt(L * L + B * B)
    return (L * math.log((B + R) / L) + B * math.log((L + R) / B)) / (math.pi * B)


def _I_centre(L: float, B: float) -> float:
    """Boussinesq influence factor at the CENTRE: four quarter-rectangles.
    Check: a square gives 1.122 (textbook centre value 1.12)."""
    return 2.0 * _I_corner(L / 2.0, B / 2.0)


def _elastic_I(L: float, B: float, position: str) -> tuple[float, str]:
    """Influence factor and how it was obtained, for the requested position."""
    Ic = _I_centre(L, B)
    if position == "centre":
        return Ic, "centre of a flexible footing (four quarter-rectangles)"
    if position == "corner":
        return _I_corner(L, B), "corner of a flexible footing (Steinbrenner)"
    if position == "average":
        return _AVG_FACTOR * Ic, f"average of a flexible footing (0.85 × centre {Ic:.4f} — common approximation)"
    return _RIGID_FACTOR * Ic, f"rigid footing (0.80 × flexible centre {Ic:.4f} — common approximation)"


def _iz(z: float, izp: float, zp: float, zinf: float, iz0: float = 0.1) -> float:
    """Schmertmann strain-influence factor at depth z below the base.

    1978 profile: I_z = ``iz0`` at the base (0.1 square/circular, 0.2 strip,
    interpolated for rectangular), rising linearly to I_zp at z_p, then
    falling linearly to zero at z_inf. The superseded 1970 profile started
    at zero at the base (iz0 = 0) and understated settlement by 4–7%."""
    if z <= 0.0:
        return iz0
    if z <= zp:
        return iz0 + (izp - iz0) * z / zp
    if z >= zinf:
        return 0.0
    return izp * (zinf - z) / (zinf - zp)


def _iz_integral(z1: float, z2: float, izp: float, zp: float, zinf: float, iz0: float = 0.1) -> float:
    """Exact integral of the piecewise-linear I_z profile over [z1, z2]
    (trapezoid rule split at the peak — exact for linear segments)."""
    pts = sorted({z1, z2} | {p for p in (zp,) if z1 < p < z2})
    return sum(
        0.5 * (_iz(a, izp, zp, zinf, iz0) + _iz(b, izp, zp, zinf, iz0)) * (b - a)
        for a, b in zip(pts, pts[1:])
    )


def _fail(model, steps, checks, limitations, cite):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "immediate settlement of a shallow footing on a homogeneous elastic half-space (elastic method) or a sand profile (Schmertmann)",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(), module_key="geotech.settlement",
            module_version=VERSION, formula_id="set_elastic", standard_citation=cite,
        ),
    }


# --------------------------------------------------------------------------- #
def run(model: SettlementInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    results: list[dict] = []
    cite = standard_citation

    if model.Df_unit == "mm" and model.Df != 0:
        # H13 — the founding depth in the unit the exam drawing gave it.
        df_m = model.Df / 1000.0
        model = model.model_copy(update={"Df": df_m})
        steps.append({
            "label": "Founding depth in metres",
            "expression": r"D_f = D_{f,mm} / 1000",
            "substituted": f"D_f = {model.Df * 1000:g} mm ÷ 1000 = {df_m:g} m",
            "value": round(df_m, 3),
            "unit": "m",
            "formula_id": "unit-depth-mm-m",
            "note": "The drawing gives the founding depth in mm; the calculation works in metres — the conversion is shown, not assumed.",
        })

    if model.upstream is not None:
        # H6 — the consolidation settlement carried forward from the
        # consolidation run (in m — converted to mm here; in mm — as given).
        up = model.upstream
        sc_m = float(up.value)
        sc_mm = sc_m * 1000.0 if up.unit == "m" else sc_m
        model = model.model_copy(update={"Sc_mm": sc_mm})
        steps.append({
            "label": f"Carried forward from {up.label or (up.module_key + ' Sc')}",
            "expression": r"S_c = \text{upstream result}",
            "substituted": (
                f"S_c = {sc_m:g} m × 1000 = {sc_mm:.2f} mm — taken from the {up.module_key} Sc result, not re-typed"
                if up.unit == "m"
                else f"S_c = {sc_mm:g} mm — taken from the {up.module_key} Sc result, not re-typed"
            ),
            "value": round(sc_mm, 2),
            "unit": "mm",
            "formula_id": "upstream-carried-forward",
            "note": "Chaining: the result of one calculation feeds the next. If the upstream calculation changes, re-run this one — the carried value is a snapshot, not a live link.",
        })

    method = model.method
    shape = model.shape
    B = float(model.B)
    # Footing length: rectangular needs L; a strip defaults to a long run (10B);
    # square / circular use B (the equal-area square for a circular footing).
    if shape == "rectangular":
        L = float(model.L)  # type: ignore[arg-type]  # schema requires it
    elif shape == "strip":
        L = float(model.L) if model.L is not None else 10.0 * B
    else:
        L = B
    B_eff = B * math.sqrt(math.pi / 4.0) if shape == "circular" else B
    L_eff = B_eff if shape == "circular" else L
    # ── H7: net contact pressure from the gross pressure when given ──────────
    q_net_derived = model.q_gross_kpa is not None
    if q_net_derived:
        if model.Df > 0:
            q = float(model.q_gross_kpa) - float(model.gamma) * float(model.Df)  # type: ignore[arg-type]  # schema requires γ when D_f > 0
            steps.append(_step(
                "Net applied contact pressure Δp (overburden deducted)",
                r"\Delta p = q_{gross} - \gamma\,D_f",
                f"Δp = {model.q_gross_kpa:g} − {model.gamma:g} × {model.Df:g} = {q:.3f} kPa",
                round(q, 3), _KPA, "set_net_pressure", cite,
                note="The footing replaces the soil it excavates: only the pressure above the overburden at founding level loads the soil.",
            ))
        else:
            q = float(model.q_gross_kpa)
    else:
        q = float(model.q)  # net applied contact pressure Δp (kPa)
    fid = "set_elastic" if method == "elastic" else "set_schmertmann"

    # ── IMMEDIATE SETTLEMENT ─────────────────────────────────────────────────
    # Plot data, filled by the branch that runs: the soil layers below the
    # base (elastic: one homogeneous layer drawn to a display depth of 2B —
    # the elastic method names no influence depth, so the depth is a
    # display choice, stated in the figure caption) and, for Schmertmann,
    # the sampled I_z profile over the influence zone.
    plot_layers: list[dict] = []
    plot_iz: list[dict] | None = None
    plot_izp: float | None = None
    plot_zp: float | None = None
    plot_zinf: float | None = None
    plot_I: float | None = None
    if method == "elastic":
        E_kPa = float(model.E_s) * 1000.0  # type: ignore[arg-type]  # schema requires it
        nu = float(model.nu)
        I, how = _elastic_I(L_eff, B_eff, model.position)
        steps.append(_step(
            "Influence factor I (Boussinesq, Steinbrenner closed form)",
            (r"I_{corner}=\dfrac{L\ln\!\left(\frac{B+R}{L}\right)+B\ln\!\left(\frac{L+R}{B}\right)}{\pi B},"
             r"\quad R=\sqrt{L^2+B^2}"),
            f"{shape} {B_eff:.3f}×{L_eff:.3f} m → I = {I:.4f} ({how})",
            round(I, 4), "", "set_elastic_factor", cite,
            note=("circular footing uses the equal-area square side "
                  f"B_eq = B·√(π/4) = {B_eff:.3f} m" if shape == "circular" else None),
        ))
        S_i_m = q * B_eff * (1.0 - nu * nu) / E_kPa * I
        S_i_mm = S_i_m * 1000.0
        steps.append(_step(
            f"Immediate (elastic) settlement — {model.position}",
            r"S_i = \dfrac{q\,B\,(1-\nu^2)}{E_s}\,I",
            f"S_i = {q:g}·{B_eff:.3f}·(1−{nu:g}²)/{E_kPa:g}·{I:.4f} = {S_i_m:.5f} m = {S_i_mm:.2f} mm",
            round(S_i_mm, 2), _MM, "set_elastic", cite,
            note=("strip run length L = 10·B assumed (a long strip) — give L for a short strip"
                  if shape == "strip" and model.L is None else None),
        ))
        checks.assert_true("settle_positive", S_i_mm >= 0, "the immediate settlement must be ≥ 0")
        checks.assert_true("nu_range", 0.0 <= nu < 0.5, "Poisson's ratio must lie in [0, 0.5)")
        results.append({"key": "I_factor", "symbol": "I", "label": "Elastic influence factor",
                        "value": round(I, 4), "unit": "", "classification": "intermediate"})
        plot_I = round(I, 4)
        plot_layers = [{"top_m": 0.0, "bottom_m": round(2.0 * B, 3),
                        "E_MPa": float(model.E_s)}]  # type: ignore[arg-type]
    else:  # schmertmann
        gamma = float(model.gamma)  # type: ignore[arg-type]  # schema requires it
        LB = L / B
        f = min(max((LB - 1.0) / 9.0, 0.0), 1.0)  # 0 = square profile, 1 = strip profile
        zp = (B / 2.0) * (1.0 + f)
        zinf = 2.0 * B * (1.0 + f)
        iz0 = 0.1 + 0.1 * f  # 1978 profile: 0.1 at the base (square/circular), 0.2 (strip)
        s_v0 = gamma * float(model.Df)
        s_vp = gamma * (float(model.Df) + zp)
        izp = 0.5 + 0.1 * math.sqrt(q / s_vp)
        steps.append(_step(
            "Effective overburden at the base and at the I_z peak",
            r"\sigma'_{v0}=\gamma D_f,\quad \sigma'_{vp}=\gamma\,(D_f+z_p)",
            f"σ′_v0 = {gamma:g}·{model.Df:g} = {s_v0:.2f} kPa;  z_p = {zp:.3f} m → σ′_vp = {gamma:g}·{model.Df + zp:.3f} = {s_vp:.2f} kPa",
            round(s_vp, 2), _KPA, "set_schmertmann", cite,
            note=(f"L/B = {LB:.2f} interpolates the I_z profile between the square "
                  f"(peak B/2, depth 2B) and strip (peak B, depth 4B) shapes"
                  if 1.0 < LB < 10.0 else
                  "square/circular I_z profile (peak at B/2, zero at 2B)" if f == 0.0 else
                  "strip I_z profile (peak at B, zero at 4B)"),
        ))
        steps.append(_step(
            "Peak strain-influence factor (Schmertmann 1970, as modified 1978)",
            r"I_{zp} = 0.5 + 0.1\sqrt{\dfrac{\Delta p}{\sigma'_{vp}}}",
            f"I_zp = 0.5 + 0.1·√({q:g}/{s_vp:.2f}) = {izp:.4f}",
            round(izp, 4), "", "set_schmertmann", cite,
            note=(f"1978 profile: I_z starts at {iz0:.2f} at the base "
                  f"({'0.1, square/circular' if f == 0.0 else '0.2, strip' if f == 1.0 else 'interpolated between 0.1 square and 0.2 strip'}), "
                  f"rises to I_zp at z_p = {zp:.3f} m, then falls to zero at {zinf:.3f} m — "
                  "the original 1970 profile started at zero at the base and is superseded"),
        ))
        C1_raw = 1.0 - 0.5 * s_v0 / q
        C1 = max(C1_raw, _C1_MIN)
        steps.append(_step(
            "Embedment correction C1 (Schmertmann)",
            r"C_1 = 1 - 0.5\,\dfrac{\sigma'_{v0}}{\Delta p} \ge 0.5",
            f"C1 = 1 − 0.5·{s_v0:.2f}/{q:g} = {C1_raw:.3f}"
            + (f" → {C1:.3f} (Schmertmann floor of 0.5)" if C1 != C1_raw else
               " — above the 0.5 floor, so the calculated value stands and the floor does not bite"),
            round(C1, 3), "", "set_schmertmann_C1", cite,
        ))
        t = float(model.t_years)
        C2 = 1.0 + 0.2 * math.log10(t / 0.1) if t > 0.1 else 1.0
        steps.append(_step(
            "Creep factor C2 (Schmertmann, modified 1978)",
            r"C_2 = 1 + 0.2\log_{10}\!\left(\dfrac{t}{0.1}\right)",
            f"t = {t:g} yr → C2 = {C2:.3f}"
            + (" (t ≤ 0.1 yr: no creep allowance)" if t <= 0.1 else
               f" (t > 0.1 yr, so the log creep formula applies: C2 = 1 + 0.2·log₁₀({t:g}/0.1))"),
            round(C2, 3), "", "set_schmertmann_C2", cite,
        ))
        # Layer stack: homogeneous E_s, or the given layers (deepest extended to
        # the influence depth when the stack is thinner — stated, not silent).
        if model.layers:
            stack = [(float(ly.thickness_m), float(ly.E_MPa)) for ly in model.layers]
        else:
            stack = [(zinf, float(model.E_s))]  # type: ignore[arg-type]
        total_thick = sum(th for th, _ in stack)
        extended = total_thick < zinf - 1e-9
        if extended:
            stack = stack + [(zinf - total_thick, stack[-1][1])]
        sum_term = 0.0
        z = 0.0
        for thick, E_layer in stack:
            integ = _iz_integral(z, z + thick, izp, zp, zinf, iz0)
            sum_term += integ / (E_layer * 1000.0)
            steps.append(_step(
                f"Strain-influence integral, layer {z:.2f}–{z + thick:.2f} m (E_s = {E_layer:g} MPa)",
                r"\int I_z\,dz\ /\ E_s",
                f"∫I_z dz = {integ:.4f} m → {integ:.4f}/{E_layer * 1000:g} = {integ / (E_layer * 1000.0):.6f} m/kPa",
                round(integ / (E_layer * 1000.0), 6), "m/kPa", "set_schmertmann_layers", cite,
            ))
            z += thick
        if sum_term <= 0:
            limitations.append("the strain-influence integral is not positive — check the layer stack and the influence depth")
            checks.assert_true("integral_positive", False, "Σ(I_z/E_s·Δz) must be positive")
            return _fail(model, steps, checks, limitations, cite)
        _lz = 0.0
        plot_layers = []
        for _thick, _E_layer in stack:
            plot_layers.append({"top_m": round(_lz, 3), "bottom_m": round(_lz + _thick, 3),
                                "E_MPa": _E_layer})
            _lz += _thick
        plot_izp = round(izp, 4)
        plot_zp = round(zp, 3)
        plot_zinf = round(zinf, 3)
        plot_iz = [{"z_m": round(zinf * i / 12.0, 3),
                    "iz": round(_iz(zinf * i / 12.0, izp, zp, zinf, iz0), 4)}
                   for i in range(13)]
        S_i_m = C1 * C2 * q * sum_term
        S_i_mm = S_i_m * 1000.0
        steps.append(_step(
            "Immediate settlement (Schmertmann)",
            r"S_i = C_1\,C_2\,\Delta p\,\sum\dfrac{I_z}{E_s}\,\Delta z",
            f"S_i = {C1:.3f}·{C2:.3f}·{q:g}·{sum_term:.6f} = {S_i_m:.5f} m = {S_i_mm:.2f} mm",
            round(S_i_mm, 2), _MM, "set_schmertmann", cite,
            note=("deepest layer's E_s extended from "
                  f"{total_thick:.2f} m to the influence depth {zinf:.2f} m" if extended else None),
        ))
        checks.assert_true("settle_positive", S_i_mm >= 0, "the immediate settlement must be ≥ 0")
        results.append({"key": "I_zp", "symbol": "I_{zp}", "label": "Peak strain-influence factor",
                        "value": round(izp, 4), "unit": "", "classification": "intermediate"})
        results.append({"key": "C1", "symbol": "C_1", "label": "Embedment correction",
                        "value": round(C1, 3), "unit": "", "classification": "intermediate"})
        results.append({"key": "C2", "symbol": "C_2", "label": "Creep factor",
                        "value": round(C2, 3), "unit": "", "classification": "intermediate"})
        results.append({"key": "z_inf_m", "symbol": "z_{inf}", "label": "Depth of the strain-influence zone",
                        "value": round(zinf, 3), "unit": _M, "classification": "intermediate"})
        results.append({"key": "sum_Iz_E_dz", "symbol": r"\sum I_z/E_s\,\Delta z",
                        "label": "Strain-influence sum over the layers",
                        "value": round(sum_term, 6), "unit": "m/kPa", "classification": "intermediate"})

    # ── TOTAL SETTLEMENT (immediate + supplied consolidation) ─────────────────
    S_c_mm = float(model.Sc_mm) if model.Sc_mm is not None else 0.0
    S_total_mm = S_i_mm + S_c_mm
    if model.Sc_mm is not None:
        steps.append(_step(
            "Total settlement (immediate + primary consolidation)",
            r"S = S_i + S_c",
            f"S = {S_i_mm:.2f} + {S_c_mm:.2f} = {S_total_mm:.2f} mm  (S_c from geotech.consolidation)",
            round(S_total_mm, 2), _MM, "set_total", cite,
        ))
    else:
        steps.append(_step(
            "Total settlement (immediate only — no consolidation supplied)",
            r"S = S_i",
            f"S = {S_i_mm:.2f} mm (no S_c supplied: add the geotech.consolidation settlement for the total)",
            round(S_total_mm, 2), _MM, "set_total", cite,
        ))

    # ── CHECK AGAINST THE ALLOWABLE ────────────────────────────────────────────
    S_allow = float(model.S_allow_mm)
    util = S_total_mm / S_allow
    ok = util <= 1.0 + 1e-9
    steps.append(_step(
        "Check the total settlement against the allowable",
        r"U = \dfrac{S}{S_{allow}} \le 1",
        f"U = {S_total_mm:.2f}/{S_allow:g} = {util:.3f} → "
        f"{'OK (within the allowable)' if ok else 'EXCEEDS the allowable — widen the footing, deepen it, improve the ground or pre-load it'}",
        round(util, 3), "", "set_allowable", cite,
        note="the allowable is the assumed default of 25 mm unless the project sets its own limit",
    ))
    checks.assert_true(
        "settlement_within_allowable", ok,
        f"the total settlement {S_total_mm:.2f} mm must not exceed the allowable {S_allow:g} mm",
    )

    results = (
        [{"key": "S_i_mm", "symbol": "S_i", "label": "Immediate settlement",
          "value": round(S_i_mm, 2), "unit": _MM, "classification": "result"}]
        + ([{"key": "S_c_mm", "symbol": "S_c", "label": "Primary consolidation settlement (supplied)",
             "value": round(S_c_mm, 2), "unit": _MM, "classification": "result"}]
           if model.Sc_mm is not None else [])
        + [{"key": "S_total_mm", "symbol": "S", "label": "Total settlement",
            "value": round(S_total_mm, 2), "unit": _MM, "classification": "result"},
           {"key": "utilisation", "symbol": "U", "label": "Settlement utilisation (S / S_allow)",
            "value": round(util, 3), "unit": "", "classification": "result"}]
        + results
    )

    # ── Parameters (nomenclature) ──────────────────────────────────────────────
    parameters: list[dict] = [
        {"symbol": "method", "name": "Method", "value": "Elastic (Boussinesq)" if method == "elastic" else "Schmertmann (1970, as modified 1978)", "unit": "", "role": "given"},
        {"symbol": "shape", "name": "Footing shape", "value": shape, "unit": "", "role": "given"},
        {"symbol": "q", "name": "Net applied contact pressure Δp", "value": f"{q:g}", "unit": _KPA, "role": "derived" if q_net_derived else "given"},
        {"symbol": "B", "name": "Footing width/diameter", "value": f"{B:g}", "unit": _M, "role": "given"},
        {"symbol": "L", "name": "Footing length", "value": f"{L:g}", "unit": _M, "role": "given"},
        {"symbol": "D_f", "name": "Founding depth", "value": f"{model.Df:g}", "unit": _M, "role": "given"},
    ]
    if method == "elastic":
        parameters.append({"symbol": "E_s", "name": "Soil modulus", "value": f"{model.E_s:g}", "unit": _MPA, "role": "given"})
        parameters.append({"symbol": r"\nu", "name": "Poisson's ratio", "value": f"{model.nu:g}", "unit": "", "role": "given"})
    else:
        parameters.append({"symbol": r"\gamma", "name": "Unit weight", "value": f"{model.gamma:g}", "unit": "kN/m³", "role": "given"})
        if model.layers:
            parameters.append({"symbol": "layers", "name": "Soil layers below the base",
                               "value": "; ".join(f"{th:g} m @ {e:g} MPa" for th, e in
                                                  [(float(ly.thickness_m), float(ly.E_MPa)) for ly in model.layers]),
                               "unit": "", "role": "given"})
        else:
            parameters.append({"symbol": "E_s", "name": "Soil modulus (homogeneous)", "value": f"{model.E_s:g}", "unit": _MPA, "role": "given"})
        parameters.append({"symbol": "t", "name": "Time since loading", "value": f"{model.t_years:g}", "unit": "yr", "role": "given"})
    if model.Sc_mm is not None:
        parameters.append({"symbol": "S_c", "name": "Primary consolidation settlement (supplied)", "value": f"{S_c_mm:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "S_{allow}", "name": "Allowable total settlement (assumed default — change it)", "value": f"{S_allow:g}", "unit": _MM, "role": "given"})
    parameters.extend([
        {"symbol": "S_i", "name": "Immediate settlement", "value": f"{S_i_mm:.2f}", "unit": _MM, "role": "derived"},
        {"symbol": "S", "name": "Total settlement", "value": f"{S_total_mm:.2f}", "unit": _MM, "role": "derived"},
        {"symbol": "U", "name": "Settlement utilisation", "value": f"{util:.3f}", "unit": "", "role": "derived"},
    ])

    # ── Assumptions & limitations ───────────────────────────────────────────────
    assumptions = [
        ("elastic half-space, uniform contact pressure under a flexible footing; "
         "the soil modulus E_s is a single representative value for the stressed zone"
         if method == "elastic" else
         "Schmertmann (1970, as modified 1978) strain-influence method for sands: the I_z profile (0.1 at the base for a square footing, 0.2 for a strip), C1 embedment and C2 creep corrections"),
        "one footing, concentric vertical load only — no moment, no eccentricity, no inclined load",
        ("the elastic method ignores embedment, so for D_f > 0 the result is conservative (an upper bound)"
         if method == "elastic" else
         "the water table is not modelled — γ is the effective unit weight where the water table matters"),
    ]
    if method == "elastic" and model.position in ("average", "rigid"):
        assumptions.append(
            "average / rigid settlements use the common 0.85 / 0.80 multipliers on the flexible-centre value — approximations, not code values")
    if method == "elastic" and shape == "circular":
        assumptions.append("a circular footing is analysed as the equal-area square")
    if method == "schmertmann" and extended:
        assumptions.append(
            f"the layer stack ({total_thick:.2f} m) is thinner than the influence depth ({zinf:.2f} m) — the deepest layer's E_s is extended to it")
    limitations = limitations + [
        "immediate settlement only, unless a consolidation settlement S_c is supplied — secondary (creep) compression of clay is not included",
        "differential settlement between footings is not computed — this is one footing; angular distortion needs two settlements and their spacing",
        "a layered or non-homogeneous profile below the footing is approximated by one representative E_s (elastic) or the given layer stack (Schmertmann)",
        "the allowable settlement is an assumed default of 25 mm unless the project sets its own limit — it is not a code clause",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        # The settlement figure: the footing at its founding depth over
        # the layered profile (with the Schmertmann I_z triangle where
        # the method has one), plus the settlement totals against the
        # allowable. The steps carry every number the figure shows.
        "plots": [{
            "kind": "settlement_profile",
            "method": method,
            "shape": shape,
            "B": B,
            "L": L,
            "Df": float(model.Df),
            "q": q,
            "position": model.position if method == "elastic" else None,
            "I_factor": plot_I,
            "S_i_mm": round(S_i_mm, 2),
            "S_c_mm": round(S_c_mm, 2) if model.Sc_mm is not None else None,
            "S_total_mm": round(S_total_mm, 2),
            "S_allow_mm": S_allow,
            "utilisation": round(util, 3),
            "layers": plot_layers,
            "iz_points": plot_iz,
            "izp": plot_izp,
            "zp_m": plot_zp,
            "zinf_m": plot_zinf,
        }],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.settlement",
            module_version=VERSION,
            formula_id=fid,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.settlement",
        version=VERSION,
        domain="geotechnical",
        schema=SettlementInput,
        fn=run,
        output_keys=["S_i_mm", "S_c_mm", "S_total_mm", "utilisation",
                     "I_factor", "I_zp", "C1", "C2", "z_inf_m", "sum_Iz_E_dz"],
        formula_ids=[
            "set_elastic",
            "set_elastic_factor",
            "set_schmertmann",
            "set_schmertmann_C1",
            "set_schmertmann_C2",
            "set_schmertmann_layers",
            "set_total",
            "set_allowable",
        ],
    )
)
