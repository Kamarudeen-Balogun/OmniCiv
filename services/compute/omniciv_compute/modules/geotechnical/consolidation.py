"""geotech.consolidation — one-dimensional primary consolidation of a saturated
clay layer (Terzaghi), for **any layer configuration**, answering **whichever
question is asked**: the settlement magnitude, the time to reach it, the degree
of consolidation reached at a given time, or the coefficient of consolidation an
oedometer test implies.

Physics
-------
A load Δσ on a saturated clay is carried at first by excess pore water; as that
water drains the effective stress climbs from σ'₀ to σ'₀+Δσ and the skeleton
compresses.  The primary settlement is the change in void ratio over the layer,

    Sc = (H₀ / (1+e₀)) · Δe ,   Δe = Cc·log₁₀(σ'f/σ'₀)            (normally consolidated)

with a flatter recompression branch (slope Cr) below the preconsolidation
pressure σ'p for an over-consolidated soil, and a two-part expression when the
load carries the stress from below σ'p to above it.  The **rate** obeys
Terzaghi's one-dimensional theory through the time factor and the average degree
of consolidation

    Tv = cv·t / H_dr² ,   U(Tv) = { 2√(Tv/π)                        Tv ≤ 0.283 (U ≤ 60%)
                                    100 − 10^((1.781 − Tv)/0.933) %  above          }

    and the inverse, Tv(U) = { π/4·U²                         U ≤ 60%
                               1.781 − 0.933·log₁₀(100 − U%)  above          }

    (U is the average degree of consolidation as a fraction; U% is the
    same quantity in percent. T₅₀ = 0.197, T₉₀ = 0.848.)

Solve for
---------
* ``settlement`` — the primary consolidation settlement Sc (default).
* ``time``       — the time to reach a target average degree of consolidation U.
* ``degree``     — the average degree of consolidation U, and the settlement so
                   far, at a given elapsed time t.
* ``cv``         — the coefficient of consolidation from an oedometer t₅₀ (log)
                   or t₉₀ (root) fitting point.

Method (settlement magnitude): ``index`` (Cc/Cr, e–log σ') or ``mv`` (Sc =
mv·Δσ·H₀).  Deterministic, self-checking, fully transparent (docs/GUARDRAILS.md
§4); the LLM must never reproduce this math.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import overburden_stress
from ...core.validation import Checks
from ...schemas.geotechnical.consolidation import ConsolidationInput

VERSION = "0.1.0"
_M = "m"
_MM = "mm"
_KPA = "kPa"
_PCT = "%"
_YR = "yr"
_CV = "m²/yr"

# Parabolic branch of Terzaghi's U(Tv) is valid to U = 60%.
_TV_U60 = math.pi / 4.0 * 0.36            # = 0.282743
# Standard nodal time factors for oedometer curve fitting.
_TV_FIT = {50: 0.197, 90: 0.848}
# 1 mm²/min expressed in m²/yr : 1e-6 m² · 525600 min/yr.
_MM2MIN_TO_M2YR = 1e-6 * 525600.0         # = 0.5256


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
def _sc_index(H0, e0, Cc, Cr, sigma0, sigma_f, sigma_p):
    """Primary settlement by the e–log σ' indices. Returns
    (Sc, delta_e, case, terms, coef) where terms lists each log-law branch."""
    coef = H0 / (1.0 + e0)
    is_oc = sigma_p is not None and sigma_p > sigma0 * (1.0 + 1e-9)
    terms: list[dict] = []
    if not is_oc:
        dlog = math.log10(sigma_f / sigma0)
        terms.append({"branch": "virgin", "C": Cc, "s_from": sigma0, "s_to": sigma_f,
                      "dlog": dlog, "de": Cc * dlog})
        case = "normally consolidated"
    elif sigma_f <= sigma_p * (1.0 + 1e-9):
        dlog = math.log10(sigma_f / sigma0)
        terms.append({"branch": "recompression", "C": Cr, "s_from": sigma0, "s_to": sigma_f,
                      "dlog": dlog, "de": Cr * dlog})
        case = "over-consolidated (recompression only)"
    else:
        d1 = math.log10(sigma_p / sigma0)
        d2 = math.log10(sigma_f / sigma_p)
        terms.append({"branch": "recompression", "C": Cr, "s_from": sigma0, "s_to": sigma_p,
                      "dlog": d1, "de": Cr * d1})
        terms.append({"branch": "virgin", "C": Cc, "s_from": sigma_p, "s_to": sigma_f,
                      "dlog": d2, "de": Cc * d2})
        case = "over-consolidated (load crosses σ'p)"
    delta_e = sum(t["de"] for t in terms)
    return coef * delta_e, delta_e, case, terms, coef


def _Tv_from_U(U: float) -> float:
    """Time factor for an average degree of consolidation U (fraction)."""
    if U <= 0.60:
        return math.pi / 4.0 * U * U
    return 1.781 - 0.933 * math.log10(100.0 * (1.0 - U))


def _U_from_Tv(Tv: float) -> float:
    """Average degree of consolidation (fraction) for a time factor Tv."""
    if Tv <= _TV_U60:
        return math.sqrt(4.0 * Tv / math.pi)
    U_pct = 100.0 - 10.0 ** ((1.781 - Tv) / 0.933)
    return max(0.0, min(0.99999, U_pct / 100.0))


def _e_log_curve(e0, Cc, Cr, sigma0, sigma_f, sigma_p, is_oc):
    """Sample the e–log σ' compression path for the figure (recompression slope
    Cr up to σ'p, then virgin slope Cc)."""
    s_lo = min(sigma0, sigma_f) / 3.0
    s_hi = max(sigma0, sigma_f) * 3.0
    sp = sigma_p if (is_oc and sigma_p is not None) else sigma0

    def e_at(s: float) -> float:
        if not is_oc:
            return e0 - Cc * math.log10(s / sigma0)
        if s <= sp:
            return e0 - Cr * math.log10(s / sigma0)
        e_p = e0 - Cr * math.log10(sp / sigma0)
        return e_p - Cc * math.log10(s / sp)

    n = 40
    pts = []
    for i in range(n + 1):
        s = s_lo * (s_hi / s_lo) ** (i / n)
        pts.append({"sigma": round(s, 3), "e": round(e_at(s), 4)})
    return pts, e_at


def _u_tv_curve(op_Tv: float):
    """Sample the U–Tv settlement-rate curve up to a little past the operating Tv."""
    hi = max(1.0, op_Tv * 1.3)
    pts = []
    n = 60
    for i in range(1, n + 1):
        tv = hi * i / n
        pts.append({"Tv": round(tv, 4), "U": round(_U_from_Tv(tv) * 100.0, 2)})
    return pts


def _fail(model, steps, checks, limitations, cite, fid):
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "Terzaghi one-dimensional consolidation of a saturated soil; vertical drainage and strain only",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(), module_key="geotech.consolidation",
            module_version=VERSION, formula_id=fid, standard_citation=cite,
        ),
    }


def _resolve_final(model):
    """Final effective stress and increment from whichever the user supplied.
    Either may be absent in the time / degree modes (the settlement magnitude is
    optional there), so return (None, None) rather than raising when neither the
    final stress σ'f nor the increment Δσ' is given."""
    if model.sigma_f is not None:
        sf = float(model.sigma_f)
        ds = sf - float(model.sigma0) if model.sigma0 is not None else None
    elif model.delta_sigma is not None:
        ds = float(model.delta_sigma)
        sf = (float(model.sigma0) + ds) if model.sigma0 is not None else None
    else:
        sf, ds = None, None
    return sf, ds


def _maybe_settlement(model):
    """Best-effort primary settlement for the time/degree modes (so they can
    also report the settlement reached). Returns (Sc, detail) or (None, None)."""
    if model.H0 is None:
        return None, None
    sf, ds = _resolve_final(model)
    if model.method == "mv":
        if model.mv is None or ds is None:
            return None, None
        Sc = model.mv * ds * model.H0 / 1000.0
        return Sc, {"mode": "mv", "sigma_f": sf, "delta_sigma": ds}
    if model.e0 is None or model.sigma0 is None or model.Cc is None or sf is None:
        return None, None
    Cr = model.Cr if model.Cr is not None else (model.Cc / 10.0)
    Sc, de, case, terms, coef = _sc_index(model.H0, model.e0, model.Cc, Cr,
                                          model.sigma0, sf, model.sigma_p)
    return Sc, {"mode": "index", "sigma_f": sf, "delta_e": de, "case": case}


def _drainage_path(H0: float, drainage: str) -> float:
    return H0 / 2.0 if drainage == "double" else H0


# --------------------------------------------------------------------------- #
def run(model: ConsolidationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    parameters: list[dict] = []
    results: list[dict] = []
    cite = standard_citation
    solve = model.solve_for
    plot: dict = {"kind": "consolidation", "format": "svg", "storage_path": None, "mode": solve}
    fid = "cons_settlement_nc"

    # H13 — the layer thickness, the stresses and the oedometer specimen
    # height in the units the exam gave them, converted explicitly to the
    # module's canonical m / kPa / mm. One shared stress unit field
    # governs all four stresses; the two lengths have their own fields
    # because their canonical units differ (m vs mm).
    h0_converted = model.H0_unit == "mm"
    stress_converted = model.stress_unit == "MPa"
    spec_converted = model.spec_height_unit == "m"
    if h0_converted and model.H0 is not None:
        h0_m = model.H0 / 1000.0
        model = model.model_copy(update={"H0": h0_m})
        steps.append(_step(
            "Layer thickness in metres",
            r"H_0 = H_{0,mm} / 1000",
            f"H₀ = {model.H0 * 1000:g} mm ÷ 1000 = {h0_m:g} m",
            round(h0_m, 3), _M, "unit-length-mm-m", cite,
            note="The exam gives the layer thickness in mm while the calculation works in metres — converted here, not assumed.",
        ))
    if stress_converted:
        updates: dict = {}
        parts = []
        for name, sym in (("sigma0", "σ'₀"), ("delta_sigma", "Δσ"), ("sigma_f", "σ'f"), ("sigma_p", "σ'p")):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v * 1000.0
                parts.append(f"{sym}: {v:g} MPa × 1000 = {v * 1000.0:g} kPa")
        if updates:
            model = model.model_copy(update=updates)
            steps.append(_step(
                "Stresses in kPa",
                r"\sigma = \sigma_{MPa} \times 1000",
                "; ".join(parts),
                round(next(getattr(model, n) for n in ("sigma0", "delta_sigma", "sigma_f", "sigma_p") if getattr(model, n) is not None), 3), _KPA, "unit-stress-mpa-kpa", cite,
                note="The exam gives the stresses in MPa while the calculation works in kPa (1 MPa = 1000 kPa) — converted here, not assumed.",
            ))
    if spec_converted and model.spec_height is not None:
        spec_mm = model.spec_height * 1000.0
        model = model.model_copy(update={"spec_height": spec_mm})
        steps.append(_step(
            "Oedometer specimen height in millimetres",
            r"H = H_m \times 1000",
            f"H = {model.spec_height / 1000:g} m × 1000 = {spec_mm:g} mm",
            round(spec_mm, 3), _MM, "unit-length-m-mm", cite,
            note="The exam gives the specimen height in m while the oedometer works in mm — converted here, not assumed.",
        ))

    # ── H7: σ'₀ from the soil layers when given ─────────────────────────────
    sigma0_derived = model.overburden is not None
    if sigma0_derived:
        ob = overburden_stress(
            [layer.model_dump() for layer in model.overburden.layers],
            model.overburden.depth_m,
            model.overburden.water_table_m,
        )
        steps.extend(ob["steps"])
        model = model.model_copy(update={"sigma0": ob["sigma_v_eff_kpa"]})

    # ── SETTLEMENT MAGNITUDE ─────────────────────────────────────────────────
    if solve == "settlement":
        sf, ds = _resolve_final(model)
        if sf is None or sf <= 0:
            limitations.append("the final effective stress is not positive — check σ'₀ and Δσ")
            checks.assert_true("valid_stress", False, "final effective stress must be positive")
            return _fail(model, steps, checks, limitations, cite, "cons_settlement_nc")

        if model.method == "mv":
            fid = "cons_settlement_mv"
            Sc = model.mv * ds * model.H0 / 1000.0
            strain = Sc / model.H0
            steps.append(_step(
                "Primary settlement from the volume-compressibility coefficient",
                r"S_c = m_v\,\Delta\sigma'\,H_0",
                f"S_c = {model.mv:g}·{ds:g}·{model.H0:g}/1000 = {Sc:.4f} m  (m_v in m²/MN, Δσ' in kPa)",
                round(Sc, 4), _M, "cons_settlement_mv", cite,
                note="mv is the secant compressibility over this stress increment",
            ))
            checks.assert_true("settle_positive", Sc >= 0, "settlement must be ≥ 0")
            checks.assert_true("strain_reasonable", strain < 0.5,
                               (f"vertical strain {strain*100:.1f}% is within the 50% sanity bound"
                                if strain < 0.5 else
                                f"vertical strain {strain*100:.1f}% is very large — verify mv and Δσ"))
            results = [
                {"key": "Sc", "symbol": "S_c", "label": "Primary consolidation settlement",
                 "value": round(Sc, 4), "unit": _M, "classification": "result"},
                {"key": "strain", "symbol": r"\varepsilon_v", "label": "Vertical strain",
                 "value": round(strain * 100.0, 2), "unit": _PCT, "classification": "result"},
                {"key": "sigma_f", "symbol": r"\sigma'_f", "label": "Final effective stress",
                 "value": round(sf, 2), "unit": _KPA, "classification": "intermediate"},
            ]
            plot.update({"mode": "layer", "H0": round(model.H0, 3), "Sc": round(Sc, 4),
                         "strain": round(strain * 100.0, 2), "sigma0": round(model.sigma0, 2) if model.sigma0 else None,
                         "sigma_f": round(sf, 2), "delta_sigma": round(ds, 2)})
            parameters = [
                {"symbol": "m_v", "name": "Volume compressibility", "value": f"{model.mv:g}", "unit": "m²/MN", "role": "given"},
                {"symbol": r"\Delta\sigma'", "name": "Stress increment", "value": f"{ds:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"},
                {"symbol": "H_0", "name": "Layer thickness", "value": f"{model.H0:g}", "unit": _M, "role": "derived" if h0_converted else "given"},
                {"symbol": "S_c", "name": "Settlement", "value": f"{Sc*1000:.0f}", "unit": _MM, "role": "derived"},
            ]
        else:  # index method
            if model.sigma0 is None or model.e0 is None or model.Cc is None:
                return _fail(model, steps, checks, ["index method needs e₀, σ'₀ and Cc"], cite, "cons_settlement_nc")
            if sf <= model.sigma0:
                limitations.append("the final stress does not exceed σ'₀ (no net loading) — no consolidation settlement")
                checks.assert_true("net_loading", False, "σ'f must exceed σ'₀ for consolidation")
                return _fail(model, steps, checks, limitations, cite, "cons_settlement_nc")
            Cr = model.Cr if model.Cr is not None else (model.Cc / 10.0)
            is_oc = model.sigma_p is not None and model.sigma_p > model.sigma0 * (1.0 + 1e-9)
            Sc, delta_e, case, terms, coef = _sc_index(model.H0, model.e0, model.Cc, Cr,
                                                       model.sigma0, sf, model.sigma_p)
            strain = Sc / model.H0
            OCR = (model.sigma_p / model.sigma0) if (model.sigma_p and model.sigma0) else 1.0
            fid = {"normally consolidated": "cons_settlement_nc",
                   "over-consolidated (recompression only)": "cons_settlement_oc",
                   "over-consolidated (load crosses σ'p)": "cons_settlement_oc_crossing"}[case]

            if is_oc:
                steps.append(_step(
                    "Over-consolidation ratio",
                    r"OCR = \dfrac{\sigma'_p}{\sigma'_0}",
                    f"OCR = {model.sigma_p:g}/{model.sigma0:g} = {OCR:.2f}"
                    + (" → load stays below σ'p (recompression only)" if len(terms) == 1
                       else " → load crosses σ'p (recompression then virgin)"),
                    round(OCR, 2), "", "cons_ocr", cite,
                ))
            # Per-branch void-ratio change.
            for t in terms:
                sym = "C_c" if t["branch"] == "virgin" else "C_r"
                steps.append(_step(
                    f"Void-ratio change on the {t['branch']} line",
                    (r"\Delta e = C_c\,\log_{10}\dfrac{\sigma'_f}{\sigma'_0}" if t["branch"] == "virgin"
                     else r"\Delta e = C_r\,\log_{10}\dfrac{\sigma'_2}{\sigma'_1}"),
                    f"Δe = {t['C']:g}·log₁₀({t['s_to']:g}/{t['s_from']:g}) = {t['C']:g}·{t['dlog']:.4f} = {t['de']:.4f}",
                    round(t["de"], 4), "", "cons_settlement_nc", cite,
                ))
            steps.append(_step(
                "Primary consolidation settlement",
                r"S_c = \dfrac{H_0}{1+e_0}\,\Delta e",
                f"S_c = {model.H0:g}/(1+{model.e0:g})·{delta_e:.4f} = {coef:.4f}·{delta_e:.4f} = {Sc:.4f} m",
                round(Sc, 4), _M, fid, cite,
                note=f"{case}; Σable e-change Δe = {delta_e:.4f}"
                + (";  C_r = C_c/10 assumed (not measured — supply the measured recompression "
                   "index for an over-consolidated soil)" if model.Cr is None else ""),
            ))
            checks.assert_true("settle_positive", Sc >= 0, "settlement must be ≥ 0")
            checks.assert_true("strain_reasonable", strain < 0.5,
                               (f"vertical strain {strain*100:.1f}% is within the 50% sanity bound"
                                if strain < 0.5 else
                                f"vertical strain {strain*100:.1f}% is very large — verify the indices"))
            if model.Cr is None and is_oc:
                limitations.append("Cr was not supplied — assumed Cc/10; provide the measured recompression index for an over-consolidated soil")
            results = [
                {"key": "Sc", "symbol": "S_c", "label": "Primary consolidation settlement",
                 "value": round(Sc, 4), "unit": _M, "classification": "result"},
                {"key": "strain", "symbol": r"\varepsilon_v", "label": "Vertical strain",
                 "value": round(strain * 100.0, 2), "unit": _PCT, "classification": "result"},
                {"key": "delta_e", "symbol": r"\Delta e", "label": "Void-ratio change",
                 "value": round(delta_e, 4), "unit": "", "classification": "intermediate"},
                {"key": "sigma_f", "symbol": r"\sigma'_f", "label": "Final effective stress",
                 "value": round(sf, 2), "unit": _KPA, "classification": "intermediate"},
            ]
            if is_oc:
                results.append({"key": "OCR", "symbol": "OCR", "label": "Over-consolidation ratio",
                                "value": round(OCR, 2), "unit": "", "classification": "intermediate"})
            curve, e_at = _e_log_curve(model.e0, model.Cc, Cr, model.sigma0, sf, model.sigma_p, is_oc)
            markers = [{"label": "σ'₀", "sigma": round(model.sigma0, 2), "e": round(e_at(model.sigma0), 4)}]
            if is_oc:
                markers.append({"label": "σ'p", "sigma": round(model.sigma_p, 2), "e": round(e_at(model.sigma_p), 4)})
            markers.append({"label": "σ'f", "sigma": round(sf, 2), "e": round(e_at(sf), 4)})
            plot.update({"mode": "settlement", "curve": curve, "markers": markers,
                         "Cc": model.Cc, "Cr": round(Cr, 4), "e0": model.e0,
                         "Sc": round(Sc, 4), "case": case})
            parameters = [
                {"symbol": "H_0", "name": "Layer thickness", "value": f"{model.H0:g}", "unit": _M, "role": "derived" if h0_converted else "given"},
                {"symbol": "e_0", "name": "Initial void ratio", "value": f"{model.e0:g}", "unit": "", "role": "given"},
                {"symbol": r"\sigma'_0", "name": "Initial effective stress", "value": f"{model.sigma0:g}", "unit": _KPA, "role": "derived" if (sigma0_derived or stress_converted) else "given"},
                {"symbol": r"\sigma'_f", "name": "Final effective stress", "value": f"{sf:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"},
                {"symbol": "C_c", "name": "Compression index", "value": f"{model.Cc:g}", "unit": "", "role": "given"},
            ]
            if is_oc:
                parameters.append({"symbol": "C_r", "name": "Recompression index", "value": f"{Cr:g}", "unit": "", "role": "given"})
                parameters.append({"symbol": r"\sigma'_p", "name": "Preconsolidation pressure", "value": f"{model.sigma_p:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
            parameters.append({"symbol": "S_c", "name": "Settlement", "value": f"{Sc*1000:.0f}", "unit": _MM, "role": "derived"})

    # ── TIME TO REACH A TARGET DEGREE ────────────────────────────────────────
    elif solve == "time":
        fid = "cons_degree_terzaghi"
        U = model.target_U / 100.0
        H_dr = _drainage_path(model.H0, model.drainage)
        Tv = _Tv_from_U(U)
        t = Tv * H_dr * H_dr / model.cv
        steps.append(_step(
            "Drainage path",
            r"H_{dr} = H_0/2\ \text{(double)}\ \ \text{or}\ \ H_0\ \text{(single)}",
            f"H_dr = {model.H0:g}{'/2' if model.drainage == 'double' else ''} = {H_dr:g} m ({model.drainage} drainage)",
            round(H_dr, 3), _M, "cons_time_factor", cite,
        ))
        steps.append(_step(
            "Time factor for the target degree of consolidation",
            (r"T_v = \dfrac{\pi}{4}U^2\ (U\le 60\%)" if U <= 0.60
             else r"T_v = 1.781 - 0.933\log_{10}(100-U\%)\ (U>60\%)"),
            f"U = {model.target_U:g}% → Tv = {Tv:.4f}"
            + (" (U ≤ 60%, so the parabolic branch Tv = πU²/4 applies)" if U <= 0.60 else
               " (U > 60%, so the log branch Tv = 1.781 − 0.933·log₁₀(100 − U%) applies)"),
            round(Tv, 4), "", "cons_degree_terzaghi", cite,
        ))
        steps.append(_step(
            "Time from the time factor",
            r"t = \dfrac{T_v\,H_{dr}^2}{c_v}",
            f"t = {Tv:.4f}·{H_dr:g}²/{model.cv:g} = {t:.3f} yr",
            round(t, 3), _YR, "cons_time_factor", cite,
        ))
        checks.assert_true("time_positive", t > 0, "the consolidation time must be positive")
        results = [
            {"key": "t_years", "symbol": "t", "label": "Time to reach U",
             "value": round(t, 3), "unit": _YR, "classification": "result"},
            {"key": "Tv", "symbol": "T_v", "label": "Time factor",
             "value": round(Tv, 4), "unit": "", "classification": "intermediate"},
            {"key": "H_dr", "symbol": "H_{dr}", "label": "Drainage path",
             "value": round(H_dr, 3), "unit": _M, "classification": "intermediate"},
            {"key": "U", "symbol": "U", "label": "Degree of consolidation",
             "value": round(model.target_U, 2), "unit": _PCT, "classification": "result"},
        ]
        Sc, det = _maybe_settlement(model)
        if Sc is not None:
            S_t = U * Sc
            steps.append(_step(
                "Settlement reached at this degree",
                r"S(t) = U\,S_c",
                f"S = {U:.3f}·{Sc:.4f} = {S_t:.4f} m  (S_c = {Sc:.4f} m)",
                round(S_t, 4), _M, "cons_degree_terzaghi", cite,
                note=f"remaining primary settlement = {Sc - S_t:.4f} m",
            ))
            results.append({"key": "S_t", "symbol": "S(t)", "label": "Settlement at time t",
                            "value": round(S_t, 4), "unit": _M, "classification": "result"})
        plot.update({"mode": "time", "curve": _u_tv_curve(Tv),
                     "operating": {"Tv": round(Tv, 4), "U": round(model.target_U, 2), "t": round(t, 3)},
                     "H_dr": round(H_dr, 3), "cv": model.cv})
        parameters = [
            {"symbol": "c_v", "name": "Coefficient of consolidation", "value": f"{model.cv:g}", "unit": _CV, "role": "given"},
            {"symbol": "H_0", "name": "Layer thickness", "value": f"{model.H0:g}", "unit": _M, "role": "derived" if h0_converted else "given"},
            {"symbol": "H_{dr}", "name": "Drainage path", "value": f"{H_dr:g}", "unit": _M, "role": "given"},
            {"symbol": "U", "name": "Target degree", "value": f"{model.target_U:g}", "unit": _PCT, "role": "given"},
            {"symbol": "t", "name": "Time", "value": f"{t:.3f}", "unit": _YR, "role": "derived"},
        ]

    # ── DEGREE OF CONSOLIDATION AT A GIVEN TIME ──────────────────────────────
    elif solve == "degree":
        fid = "cons_degree_terzaghi"
        H_dr = _drainage_path(model.H0, model.drainage)
        Tv = model.cv * model.time_t / (H_dr * H_dr)
        U = _U_from_Tv(Tv)
        steps.append(_step(
            "Drainage path",
            r"H_{dr} = H_0/2\ \text{(double)}\ \ \text{or}\ \ H_0\ \text{(single)}",
            f"H_dr = {model.H0:g}{'/2' if model.drainage == 'double' else ''} = {H_dr:g} m ({model.drainage} drainage)",
            round(H_dr, 3), _M, "cons_time_factor", cite,
        ))
        steps.append(_step(
            "Time factor at the elapsed time",
            r"T_v = \dfrac{c_v\,t}{H_{dr}^2}",
            f"Tv = {model.cv:g}·{model.time_t:g}/{H_dr:g}² = {Tv:.4f}",
            round(Tv, 4), "", "cons_time_factor", cite,
        ))
        steps.append(_step(
            "Average degree of consolidation",
            (r"U = 2\sqrt{T_v/\pi}\ (T_v\le 0.283)" if Tv <= _TV_U60
             else r"U\% = 100 - 10^{(1.781-T_v)/0.933}\ (T_v>0.283)"),
            f"Tv = {Tv:.4f} → U = {U*100:.2f}%"
            + (" (Tv ≤ 0.283, so the parabolic branch U = 2√(Tv/π) applies)" if Tv <= _TV_U60 else
               " (Tv > 0.283, so the log branch U% = 100 − 10^((1.781 − Tv)/0.933) applies)"),
            round(U * 100.0, 2), _PCT, "cons_degree_terzaghi", cite,
        ))
        checks.assert_true("degree_bounded", 0.0 < U < 1.0, "the degree of consolidation must lie in (0, 100%)")
        results = [
            {"key": "U", "symbol": "U", "label": "Average degree of consolidation",
             "value": round(U * 100.0, 2), "unit": _PCT, "classification": "result"},
            {"key": "Tv", "symbol": "T_v", "label": "Time factor",
             "value": round(Tv, 4), "unit": "", "classification": "intermediate"},
            {"key": "H_dr", "symbol": "H_{dr}", "label": "Drainage path",
             "value": round(H_dr, 3), "unit": _M, "classification": "intermediate"},
        ]
        Sc, det = _maybe_settlement(model)
        if Sc is not None:
            S_t = U * Sc
            steps.append(_step(
                "Settlement reached so far",
                r"S(t) = U\,S_c",
                f"S = {U:.4f}·{Sc:.4f} = {S_t:.4f} m  (ultimate S_c = {Sc:.4f} m)",
                round(S_t, 4), _M, "cons_degree_terzaghi", cite,
                note=f"remaining primary settlement = {Sc - S_t:.4f} m",
            ))
            results.append({"key": "S_t", "symbol": "S(t)", "label": "Settlement at time t",
                            "value": round(S_t, 4), "unit": _M, "classification": "result"})
            results.append({"key": "Sc", "symbol": "S_c", "label": "Ultimate primary settlement",
                            "value": round(Sc, 4), "unit": _M, "classification": "intermediate"})
        plot.update({"mode": "degree", "curve": _u_tv_curve(Tv),
                     "operating": {"Tv": round(Tv, 4), "U": round(U * 100.0, 2), "t": round(model.time_t, 3)},
                     "H_dr": round(H_dr, 3), "cv": model.cv})
        parameters = [
            {"symbol": "c_v", "name": "Coefficient of consolidation", "value": f"{model.cv:g}", "unit": _CV, "role": "given"},
            {"symbol": "H_0", "name": "Layer thickness", "value": f"{model.H0:g}", "unit": _M, "role": "derived" if h0_converted else "given"},
            {"symbol": "H_{dr}", "name": "Drainage path", "value": f"{H_dr:g}", "unit": _M, "role": "given"},
            {"symbol": "t", "name": "Elapsed time", "value": f"{model.time_t:g}", "unit": _YR, "role": "given"},
            {"symbol": "U", "name": "Degree", "value": f"{U*100:.1f}", "unit": _PCT, "role": "derived"},
        ]

    # ── cv FROM AN OEDOMETER FITTING POINT ───────────────────────────────────
    else:  # solve == "cv"
        fid = "cons_cv_oedometer"
        H_dr_mm = _drainage_path(model.spec_height, model.spec_drainage)
        Tv_fit = _TV_FIT[model.fit_U]
        cv_lab = Tv_fit * H_dr_mm * H_dr_mm / model.fit_time          # mm²/min
        cv = cv_lab * _MM2MIN_TO_M2YR                                  # m²/yr
        method_name = "Casagrande log-time (t₅₀)" if model.fit_U == 50 else "Taylor root-time (t₉₀)"
        steps.append(_step(
            "Specimen drainage path",
            r"H_{dr} = H/2\ \text{(double)}\ \ \text{or}\ \ H\ \text{(single)}",
            f"H_dr = {model.spec_height:g}{'/2' if model.spec_drainage == 'double' else ''} = {H_dr_mm:g} mm",
            round(H_dr_mm, 3), _MM, "cons_cv_oedometer", cite,
        ))
        steps.append(_step(
            f"Coefficient of consolidation ({method_name})",
            r"c_v = \dfrac{T_v\,H_{dr}^2}{t}",
            f"cv = {Tv_fit:g}·{H_dr_mm:g}²/{model.fit_time:g} = {cv_lab:.4f} mm²/min",
            round(cv_lab, 4), "mm²/min", "cons_cv_oedometer", cite,
            note=f"Tv = {Tv_fit:g} at U = {model.fit_U}%",
        ))
        steps.append(_step(
            "Convert to field units",
            r"1\ \text{mm}^2/\text{min} = 0.5256\ \text{m}^2/\text{yr}",
            f"cv = {cv_lab:.4f}·0.5256 = {cv:.4f} m²/yr",
            round(cv, 4), _CV, "cons_cv_oedometer", cite,
        ))
        checks.assert_true("cv_positive", cv > 0, "the coefficient of consolidation must be positive")
        results = [
            {"key": "cv", "symbol": "c_v", "label": "Coefficient of consolidation",
             "value": round(cv, 4), "unit": _CV, "classification": "result"},
            {"key": "cv_lab", "symbol": "c_{v,lab}", "label": "cv in laboratory units",
             "value": round(cv_lab, 4), "unit": "mm²/min", "classification": "result"},
            {"key": "Tv", "symbol": "T_v", "label": "Time factor at fit point",
             "value": round(Tv_fit, 4), "unit": "", "classification": "intermediate"},
            {"key": "H_dr", "symbol": "H_{dr}", "label": "Specimen drainage path",
             "value": round(H_dr_mm, 3), "unit": _MM, "classification": "intermediate"},
        ]
        plot.update({"mode": "cv", "curve": _u_tv_curve(Tv_fit),
                     "operating": {"Tv": round(Tv_fit, 4), "U": float(model.fit_U), "t": round(model.fit_time, 3)},
                     "fit_U": model.fit_U})
        parameters = [
            {"symbol": "H", "name": "Specimen height", "value": f"{model.spec_height:g}", "unit": _MM, "role": "derived" if spec_converted else "given"},
            {"symbol": f"t_{{{model.fit_U}}}", "name": "Fitting time", "value": f"{model.fit_time:g}", "unit": "min", "role": "given"},
            {"symbol": "T_v", "name": "Time factor at fit", "value": f"{Tv_fit:g}", "unit": "", "role": "given"},
            {"symbol": "c_v", "name": "Coefficient of consolidation", "value": f"{cv:.3f}", "unit": _CV, "role": "derived"},
        ]

    assumptions = [
        "Terzaghi one-dimensional consolidation: vertical drainage and vertical strain only; fully saturated soil",
        "primary consolidation only — secondary compression (creep) is separate and not included",
        ("compression follows the e–log σ' law with constant indices Cc / Cr" if solve == "settlement" and model.method == "index"
         else "settlement is linear in the increment through mv over this stress range" if solve == "settlement"
         else "uniform initial excess pore pressure; cv constant over the increment"),
    ]
    limitations = limitations + [
        "one increment, one homogeneous layer — stage layering, smear and radial (PVD) drainage need the layered/axisymmetric forms",
        "secondary (creep) settlement and immediate (elastic) settlement are reported by other checks, not here",
        ("the two-part U–Tv relation is Terzaghi's standard approximation (±~1% near U = 60%)"
         if solve in ("time", "degree", "cv") else "σ'₀ is taken at mid-layer; split a thick layer into sublayers for a varying Δσ"),
    ]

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
            inputs=model.model_dump(), module_key="geotech.consolidation",
            module_version=VERSION, formula_id=fid, standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.consolidation",
        version=VERSION,
        domain="geotechnical",
        schema=ConsolidationInput,
        fn=run,
        output_keys=["Sc", "strain", "delta_e", "sigma_f", "OCR",
                     "t_years", "Tv", "H_dr", "U", "S_t", "cv", "cv_lab"],
        formula_ids=[
            "cons_settlement_nc",
            "cons_settlement_oc",
            "cons_settlement_oc_crossing",
            "cons_settlement_mv",
            "cons_ocr",
            "cons_time_factor",
            "cons_degree_terzaghi",
            "cons_cv_oedometer",
        ],
    )
)
