"""struct.seismic_base_shear — equivalent lateral force / base shear by
**one of two codes, never blended** (v0.1.0).

* **ASCE7** — ASCE 7-10 Ch. 11–12 equivalent lateral force procedure:
  site coefficients ``F_a``/``F_v`` (Tables 11.4-1/11.4-2, the ASCE 7-10
  values — 7-16/22 revised them), design spectrum ``S_DS``/``S_D1``,
  approximate period ``T_a = C_t·h_n^x`` (Table 12.8-2), the §12.8.2
  period cap ``T ≤ C_u·T_a`` (Table 12.8-1, C_u from the next higher
  tabulated S_D1 row — no interpolation) applied to a supplied period
  whenever h_n is given, response coefficient ``C_s`` with all its upper
  and lower bounds (Eqs. 12.8-2…12.8-6), ``V = C_s·W`` (§12.8.1), storey
  distribution (§12.8.3). A supplied period without h_n cannot be
  checked against the cap — the step says so and the run carries a
  limitation telling the user to supply h_n.
* **EC8** — BS EN 1998-1:2004 lateral force method (§4.3.3.2, Type 1
  design spectrum §3.2.2.5, recommended values): ``S_d(T_1)`` from
  ``a_g`` and the ground-type parameters of Table 3.2, ``T_1`` estimated
  as ``C_t·H^(3/4)``, ``λ`` from §4.3.3.2.2(1)P,
  ``F_b = S_d(T_1)·m·λ``, storey forces from Eq. 4.11.

The equivalent-static method only — a static sideways push standing
in for the first vibration mode. NOT a modal response spectrum
analysis, NOT a time history. Regular buildings in elevation only:
an irregular building, a site class / ground type needing a
site-specific study, or a period beyond the method's range is refused
honestly (anomaly), never forced through with a number.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce
this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import force_to_kn, seismic_r_lookup
from ...core.validation import Checks
from ...schemas.structural.seismic_base_shear import SeismicBaseShearInput

VERSION = "0.1.0"
_KN = "kN"
_G = 9.81  # m/s² — converts an acceleration in g to m/s², and a mass in tonnes to a weight in kN

# ASCE 7-10 Table 11.4-1 (F_a) — columns at S_s = 0.25 / 0.50 / 0.75 / 1.00 / 1.25,
# values clamped beyond the last column (the table's "≥ 1.25" column).
_FA_GRID = (0.25, 0.50, 0.75, 1.00, 1.25)
_FA: dict[str, tuple[float, ...]] = {
    "A": (0.8, 0.8, 0.8, 0.8, 0.8),
    "B": (1.0, 1.0, 1.0, 1.0, 1.0),
    "C": (1.2, 1.2, 1.1, 1.0, 1.0),
    "D": (1.6, 1.4, 1.2, 1.1, 1.0),
    "E": (2.5, 1.7, 1.2, 0.9, 0.9),
}
# ASCE 7-10 Table 11.4-2 (F_v) — columns at S_1 = 0.10 / 0.20 / 0.30 / 0.40 / 0.50.
_FV_GRID = (0.10, 0.20, 0.30, 0.40, 0.50)
_FV: dict[str, tuple[float, ...]] = {
    "A": (0.8, 0.8, 0.8, 0.8, 0.8),
    "B": (1.0, 1.0, 1.0, 1.0, 1.0),
    "C": (1.7, 1.6, 1.5, 1.4, 1.3),
    "D": (2.4, 2.0, 1.8, 1.6, 1.5),
    "E": (3.5, 3.2, 2.8, 2.4, 2.4),
}

# ASCE 7-10 Table 12.8-2 (SI, h_n in m): C_t, x.
_ASCE_CT: dict[str, tuple[float, float]] = {
    "steel_moment": (0.0724, 0.8),
    "concrete_moment": (0.0466, 0.9),
    "steel_braced": (0.0731, 0.75),
    "other": (0.0488, 0.75),
}

# ASCE 7 Table 12.8-1: coefficient C_u capping the period (T ≤ C_u·T_a,
# §12.8.2). The table gives no interpolation rule, so the C_u of the next
# higher tabulated S_D1 row is used — the lower, conservative C_u.
# Rows as (S_D1 threshold, C_u), ascending: S_D1 ≤ 0.1 → 1.7, 0.15 → 1.6,
# 0.2 → 1.5, 0.3 → 1.4, ≥ 0.4 → 1.4.
_CU_ROWS: tuple[tuple[float, float], ...] = ((0.1, 1.7), (0.15, 1.6), (0.2, 1.5), (0.3, 1.4), (0.4, 1.4))


def _cu(sd1: float) -> float:
    """C_u for a design S_D1 (g) — the C_u of the next higher tabulated
    Table 12.8-1 row; S_D1 above the top row takes the top row's 1.4."""
    for threshold, cu in _CU_ROWS:
        if sd1 <= threshold:
            return cu
    return 1.4

# EN 1998-1 Table 3.2, Type 1 spectrum (recommended values): S, T_B, T_C, T_D.
_EC8_TYPE1: dict[str, tuple[float, float, float, float]] = {
    "A": (1.00, 0.15, 0.4, 2.0),
    "B": (1.20, 0.15, 0.5, 2.0),
    "C": (1.15, 0.20, 0.6, 2.0),
    "D": (1.35, 0.20, 0.8, 2.0),
    "E": (1.40, 0.15, 0.5, 2.0),
}
# EN 1998-1 §4.3.3.2.2: C_t for the T_1 estimate (buildings up to 40 m).
_EC8_CT: dict[str, float] = {"steel_moment": 0.085, "concrete_moment": 0.075, "steel_braced": 0.05, "other": 0.05}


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


def _interp(grid, values, x):
    """Straight-line interpolation between tabulated columns, clamped at
    the ends (the code tables' first/last columns are '≤' / '≥' bands)."""
    if x <= grid[0]:
        return values[0]
    if x >= grid[-1]:
        return values[-1]
    for (x0, y0), (x1, y1) in zip(zip(grid, values), zip(grid[1:], values[1:])):
        if x0 <= x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return values[-1]


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "equivalent-static (lateral force) method only — a static sideways push standing in for the first vibration mode, not a full dynamic analysis",
            "regular building in elevation; one horizontal direction at a time",
            "no torsion beyond the accidental eccentricity the codes add elsewhere, no vertical component, no soil-structure interaction",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.seismic_base_shear",
            module_version=VERSION,
            formula_id="seismic_base_shear",
            standard_citation=standard_citation,
        ),
    }


def run(model: SeismicBaseShearInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # H13 — the seismic weight and the heights in the units the exam gave
    # them, converted explicitly to the module's canonical kN / m.
    if model.force_unit == "N" and model.W is not None:
        W_kn, _note = force_to_kn(model.W, "N")
        model = model.model_copy(update={"W": W_kn})
        steps.append(_step(
            "Effective seismic weight in kN",
            r"W = W_{N} / 1000",
            f"W = {_note}",
            round(W_kn, 3), _KN, "unit-weight-n-kn", cite,
            note="The exam gives the seismic weight in newtons; the calculation works in kN — the conversion is shown, not assumed.",
        ))
    if model.length_unit == "mm":
        conv = {}
        notes = []
        for f in ("hn", "height"):
            v = getattr(model, f)
            if v is not None:
                conv[f] = v / 1000.0
                notes.append(f"{f} = {v:g} mm ÷ 1000 = {v / 1000.0:g} m")
        if model.storeys is not None:
            conv["storeys"] = [s.model_copy(update={"height": s.height / 1000.0}) for s in model.storeys]
            notes.append(f"storey heights = {[s.height for s in model.storeys]} mm ÷ 1000")
        model = model.model_copy(update=conv)
        steps.append(_step(
            "Heights in metres",
            r"h_n, H, h_i = h_{mm} / 1000",
            "; ".join(notes),
            round(conv.get("hn", conv.get("height", 0.0)), 3), "m", "unit-heights-mm-m", cite,
            note="The exam drawing gives the heights in mm; the calculation works in metres — the conversion is shown, not assumed.",
        ))

    if not model.regular_in_elevation:
        steps.append(_step(
            "Method applicability — regularity",
            r"\text{equivalent-static method requires a regular building}",
            "regular_in_elevation = False — the equivalent-static method does not apply to a building "
            "irregular in elevation (ASCE 7-10 Table 12.3-2 / EN 1998-1 §4.2.3.3); "
            "a modal response spectrum analysis is required",
            0.0, None, "seismic_applicability", cite,
        ))
        limitations.append(
            "building is irregular in elevation — the equivalent-static method does not apply; "
            "use a modal response spectrum analysis"
        )
        checks.assert_true("regular_in_elevation", False, "the building must be regular in elevation")
        return _fail(model, steps, checks, limitations, cite)

    # ── Storey sums (both codes) ─────────────────────────────────────────────
    if model.code == "ASCE7" and model.W is None:
        # H10 — the seismic weight from the storey loads (their sum).
        total = sum(float(s.load) for s in model.storeys)
        steps.append(_step(
            "Effective seismic weight W from the storey loads",
            r"W = \sum w_i",
            f"W = {' + '.join(f'{float(s.load):g}' for s in model.storeys)} = {total:g} kN (the storey seismic weights, summed — ASCE 7 §12.7.2)",
            round(total, 1), "kN", "seismic_storeys", cite,
        ))
    else:
        total = float(model.W) if model.code == "ASCE7" else float(model.mass)
    total_unit = "kN" if model.code == "ASCE7" else "t"
    total_name = "W" if model.code == "ASCE7" else "m"
    if model.storeys is not None and not (model.code == "ASCE7" and model.W is None):
        ssum = sum(float(s.load) for s in model.storeys)
        if abs(ssum - total) / total > 0.01:
            steps.append(_step(
                "Storey loads against the total",
                r"\sum w_i = W",
                f"storey loads sum to {ssum:g} {total_unit} but the total {total_name} = {total:g} {total_unit} "
                f"— a {100.0 * abs(ssum - total) / total:.1f}% mismatch, over the 1% tolerance",
                round(ssum, 1), total_unit, "seismic_storeys", cite,
            ))
            limitations.append(
                f"the storey loads sum to {ssum:g} {total_unit}, not the total {total_name} = {total:g} {total_unit} "
                "— correct the storey loads or the total and re-run"
            )
            checks.assert_true("storeys_sum_to_total", False, "storey loads must sum to the total within 1%")
            return _fail(model, steps, checks, limitations, cite)

    if model.code == "ASCE7":
        # ── ASCE 7-10 ────────────────────────────────────────────────────────
        Ss, S1 = float(model.Ss), float(model.S1)
        if model.ductility is not None:
            # H9 — R from ASCE 7 Table 12.2-1 for the system + ductility.
            r_out = seismic_r_lookup(model.system, model.ductility)
            R = r_out["R"]
            steps.extend(r_out["steps"])
        else:
            R = float(model.R)
        if model.site_class == "F":
            steps.append(_step(
                "Site coefficients — out of scope",
                r"S_{MS} = F_a\,S_s,\qquad S_{M1} = F_v\,S_1",
                "site class F — ASCE 7-10 §11.4.7 requires a site-specific ground-motion study; "
                "no tabulated F_a / F_v exists for class F",
                0.0, None, "asce_site_coeff", cite,
            ))
            limitations.append(
                "site class F requires a site-specific ground-motion study (ASCE 7-10 §11.4.7) — "
                "the tabulated site coefficients do not cover it"
            )
            checks.assert_true("site_class_not_F", False, "site class F needs a site-specific study")
            return _fail(model, steps, checks, limitations, cite)
        if model.site_class == "E" and Ss >= 1.0:
            steps.append(_step(
                "Site coefficients — out of scope",
                r"S_{MS} = F_a\,S_s",
                f"site class E with S_s = {Ss:g} ≥ 1.0 — ASCE 7-10 Table 11.4-1 requires a "
                "site-specific study there; no tabulated F_a applies",
                0.0, None, "asce_site_coeff", cite,
            ))
            limitations.append(
                "site class E with S_s ≥ 1.0 requires a site-specific study (ASCE 7-10 Table 11.4-1 note) — "
                "the tabulated F_a does not apply"
            )
            checks.assert_true("site_E_high_shaking", False, "site class E with S_s ≥ 1.0 needs a site-specific study")
            return _fail(model, steps, checks, limitations, cite)

        Fa = _interp(_FA_GRID, _FA[model.site_class], Ss)
        Fv = _interp(_FV_GRID, _FV[model.site_class], S1)
        steps.append(_step(
            "Site coefficients (Tables 11.4-1 / 11.4-2, ASCE 7-10 values)",
            r"F_a(S_s),\qquad F_v(S_1)\ \text{(straight-line interpolation)}",
            f"site class {model.site_class}: S_s = {Ss:g} → F_a = {Fa:.2f};  S_1 = {S1:g} → F_v = {Fv:.2f}",
            round(Fa, 2), None, "asce_site_coeff", cite,
        ))

        SMS, SM1 = Fa * Ss, Fv * S1
        SDS, SD1 = (2.0 / 3.0) * SMS, (2.0 / 3.0) * SM1
        steps.append(_step(
            "Design spectral accelerations",
            r"S_{DS} = \tfrac{2}{3}F_a S_s,\qquad S_{D1} = \tfrac{2}{3}F_v S_1",
            f"S_DS = (2/3)·{Fa:.2f}·{Ss:g} = {SDS:.4f} g;  S_D1 = (2/3)·{Fv:.2f}·{S1:g} = {SD1:.4f} g",
            round(SDS, 4), "g", "asce_design_spectrum", cite,
        ))

        # ── Fundamental period, with the §12.8.2 cap (S16) ─────────────────
        # A supplied T is capped at C_u·T_a whenever h_n is given (T_a is
        # then computable); without h_n the cap cannot be checked and the
        # step + a limitation say so. An estimated T is T_a itself, so the
        # cap is satisfied by construction (C_u ≥ 1.4).
        t_capped = False
        if model.T is not None:
            T_supplied = float(model.T)
            if model.hn is not None:
                Ct, x = _ASCE_CT[model.system]
                T_a = Ct * float(model.hn) ** x
                C_u = _cu(SD1)
                T_cap = C_u * T_a
                t_capped = T_supplied > T_cap
                T = min(T_supplied, T_cap)
                period_sub = (
                    f"supplied T = {T_supplied:.4f} s; T_a = {Ct:g}·{float(model.hn):g}^{x:g} = {T_a:.4f} s; "
                    f"C_u = {C_u:g} (Table 12.8-1, S_D1 = {SD1:.4f} g) → cap C_u·T_a = {T_cap:.4f} s; "
                    f"T = {T_supplied:.4f} s {'>' if t_capped else '≤'} cap → "
                    f"{'the cap governs: T = ' + f'{T:.4f}' + ' s is used' if t_capped else 'the cap does not bite: T = ' + f'{T:.4f}' + ' s is used'}"
                )
                period_note = (
                    f"ASCE 7 §12.8.2 caps the period used in design at C_u·T_a — the supplied T = {T_supplied:.4f} s exceeds the cap {T_cap:.4f} s, so the capped value governs C_s and V"
                    if t_capped else
                    f"ASCE 7 §12.8.2 caps the period used in design at C_u·T_a = {T_cap:.4f} s — the supplied T = {T_supplied:.4f} s is within the cap, so it is used as given"
                )
                checks.assert_true("period_cap_ok", T <= T_cap, f"T = {T:.4f} s ≤ C_u·T_a = {T_cap:.4f} s (ASCE 7 §12.8.2)")
            else:
                T = T_supplied
                period_sub = f"T = {T:.4f} s (supplied)"
                period_note = (
                    "the ASCE 7 §12.8.2 cap T ≤ C_u·T_a could NOT be checked — T_a = C_t·h_n^x needs the "
                    "structural height h_n, which was not supplied; supply h_n to have the cap applied, "
                    "or confirm T ≤ C_u·T_a by hand (Table 12.8-1) before relying on V"
                )
                limitations.append(
                    "the §12.8.2 period cap was not checked — the period was supplied without h_n, "
                    "so T_a (and the C_u·T_a cap) could not be computed; supply h_n to have the cap applied"
                )
        else:
            Ct, x = _ASCE_CT[model.system]
            T = Ct * float(model.hn) ** x
            period_sub = f"T = {T:.4f} s (estimated (Table 12.8-2, {model.system}: C_t = {Ct:g}, x = {x:g}))"
            period_note = "estimated from Table 12.8-2 (T = T_a), so the §12.8.2 cap T ≤ C_u·T_a is satisfied by construction — C_u ≥ 1.4, so T_a never exceeds it"
        steps.append(_step(
            "Fundamental period",
            r"T_a = C_t\,h_n^x",
            period_sub,
            round(T, 4), "s", "asce_period", cite,
            note=period_note,
        ))
        checks.assert_true("period_positive", T > 0, "the period must be positive")

        R_Ie = R / float(model.Ie)
        Cs = SDS / R_Ie
        cs_governing = "S_DS/(R/I_e)"
        Cs_max = SD1 / (T * R_Ie)
        if model.TL is not None and T > float(model.TL):
            Cs_max = SD1 * float(model.TL) / (T * T * R_Ie)
            cs_max_label = f"S_D1·T_L/(T²·(R/I_e)) (T = {T:.3f} s > T_L = {float(model.TL):g} s)"
        else:
            cs_max_label = f"S_D1/(T·(R/I_e))"
        if Cs > Cs_max:
            Cs, cs_governing = Cs_max, cs_max_label
        Cs_min = max(0.044 * SDS * float(model.Ie), 0.01)
        if Cs < Cs_min:
            Cs, cs_governing = Cs_min, "max(0.044·S_DS·I_e, 0.01)"
        if S1 >= 0.6:
            Cs_s1 = 0.5 * S1 / R_Ie
            if Cs < Cs_s1:
                Cs, cs_governing = Cs_s1, "0.5·S_1/(R/I_e) (S_1 ≥ 0.6g)"
        steps.append(_step(
            "Seismic response coefficient (Eqs. 12.8-2…12.8-6)",
            r"C_s = \dfrac{S_{DS}}{R/I_e} \le \dfrac{S_{D1}}{T\,(R/I_e)},\quad C_s \ge \max(0.044\,S_{DS}I_e,\ 0.01)",
            f"S_DS/(R/I_e) = {SDS:.4f}/{R_Ie:.3f} = {SDS / R_Ie:.4f};  upper {cs_max_label} = {Cs_max:.4f};  "
            f"lower max(0.044·{SDS:.4f}·{float(model.Ie):g}, 0.01) = {Cs_min:.4f}"
            + (f";  S_1 = {S1:g} ≥ 0.6 → 0.5·S_1/(R/I_e) = {0.5 * S1 / R_Ie:.4f}" if S1 >= 0.6 else "")
            + f"  → C_s = {Cs:.4f} (governed by {cs_governing})",
            round(Cs, 4), None, "asce_cs", cite,
            note=(
                (f"T = {T:.4f} s > T_L = {float(model.TL):g} s, so the long-period upper bound S_D1·T_L/(T²·(R/I_e)) applies"
                 if model.TL is not None and T > float(model.TL) else
                 f"T = {T:.4f} s ≤ T_L = {float(model.TL):g} s, so the ordinary upper bound S_D1/(T·(R/I_e)) applies — the long-period form does not bite"
                 if model.TL is not None else
                 "no T_L supplied, so the ordinary upper bound S_D1/(T·(R/I_e)) applies")
                + (f"; S_1 = {S1:g} ≥ 0.6, so the 0.5·S_1/(R/I_e) floor is checked" if S1 >= 0.6 else
                   f"; S_1 = {S1:g} < 0.6, so the 0.5·S_1/(R/I_e) floor does not apply")
            ),
        ))
        checks.assert_true("cs_positive", Cs > 0, "C_s must be positive")

        V = Cs * total
        steps.append(_step(
            "Seismic base shear",
            r"V = C_s\,W",
            f"V = {Cs:.4f}·{total:g} = {V:.1f} {_KN}",
            round(V, 1), _KN, "seismic_base_shear", cite,
        ))
        checks.non_negative("base_shear_positive", V, "V")

        results: list[dict] = [
            {"key": "SDS", "symbol": "S_{DS}", "value": round(SDS, 4), "unit": "g", "classification": "result"},
            {"key": "SD1", "symbol": "S_{D1}", "value": round(SD1, 4), "unit": "g", "classification": "result"},
            {"key": "T", "symbol": "T", "value": round(T, 4), "unit": "s", "classification": "result"},
            {"key": "Cs", "symbol": "C_s", "value": round(Cs, 4), "unit": "", "classification": "result"},
            {"key": "V_base", "symbol": "V", "value": round(V, 1), "unit": _KN, "classification": "result"},
        ]
        parameters: list[dict] = [
            {"symbol": "code", "name": "Design code", "value": "ASCE 7-10", "unit": "", "role": "given"},
            {"symbol": "S_s", "name": "Mapped spectral acceleration (short period)", "value": f"{Ss:g}", "unit": "g", "role": "given"},
            {"symbol": "S_1", "name": "Mapped spectral acceleration (1 s)", "value": f"{S1:g}", "unit": "g", "role": "given"},
            {"symbol": "site", "name": "Site class", "value": model.site_class, "unit": "", "role": "given"},
            {"symbol": "F_a", "name": "Short-period site coefficient", "value": f"{Fa:.2f}", "unit": "", "role": "derived"},
            {"symbol": "F_v", "name": "1-second site coefficient", "value": f"{Fv:.2f}", "unit": "", "role": "derived"},
            {"symbol": "S_{DS}", "name": "Design spectral acceleration (short period)", "value": f"{SDS:.4f}", "unit": "g", "role": "derived"},
            {"symbol": "S_{D1}", "name": "Design spectral acceleration (1 s)", "value": f"{SD1:.4f}", "unit": "g", "role": "derived"},
            {"symbol": "R", "name": "Response modification factor", "value": f"{R:g}", "unit": "", "role": "derived" if model.ductility is not None else "given"},
            {"symbol": "I_e", "name": "Seismic importance factor", "value": f"{float(model.Ie):g}", "unit": "", "role": "given"},
            {"symbol": "T", "name": "Fundamental period", "value": f"{T:.4f}", "unit": "s", "role": "given" if model.T is not None and not t_capped else "derived"},
            {"symbol": "C_s", "name": "Seismic response coefficient", "value": f"{Cs:.4f}", "unit": "", "role": "derived"},
            {"symbol": "W", "name": "Effective seismic weight", "value": f"{total:g}", "unit": _KN, "role": "derived" if (model.code == "ASCE7" and (model.W is None or model.force_unit == "N")) else "given"},
            {"symbol": "V", "name": "Seismic base shear", "value": f"{V:.1f}", "unit": _KN, "role": "derived"},
        ]
        limitations.append(
            "site coefficients are the ASCE 7-10 table values — ASCE 7-16/22 revised F_a/F_v, "
            "so confirm which edition governs the project"
        )
        dist_note = "ASCE 7-10 §12.8.3"
        dist_k = 1.0 if T <= 0.5 else 2.0 if T >= 2.5 else 1.0 + (T - 0.5) / 2.0
    else:
        # ── EN 1998-1 ────────────────────────────────────────────────────────
        ag = float(model.ag)
        if model.ground_type in ("S1", "S2"):
            steps.append(_step(
                "Design spectrum — out of scope",
                r"S_d(T)",
                f"ground type {model.ground_type} — EN 1998-1 §3.1.2 requires a site-specific spectrum "
                "for special ground types; no tabulated S / T_B / T_C / T_D exists for them",
                0.0, None, "ec8_spectrum", cite,
            ))
            limitations.append(
                f"ground type {model.ground_type} needs a site-specific spectrum (EN 1998-1 §3.1.2) — "
                "the tabulated Type 1 parameters do not cover it"
            )
            checks.assert_true("ground_type_tabulated", False, "ground types S1/S2 need a site-specific spectrum")
            return _fail(model, steps, checks, limitations, cite)

        S, TB, TC, TD = _EC8_TYPE1[model.ground_type]
        steps.append(_step(
            "Ground-type parameters (Table 3.2, Type 1)",
            r"S,\ T_B,\ T_C,\ T_D",
            f"ground type {model.ground_type} (Type 1): S = {S:g}, T_B = {TB:g} s, T_C = {TC:g} s, T_D = {TD:g} s",
            round(S, 2), None, "ec8_ground", cite,
        ))

        if model.T1 is not None:
            T1, t_source = float(model.T1), "supplied"
        else:
            Ct = _EC8_CT[model.system]
            T1 = Ct * float(model.height) ** 0.75
            t_source = f"estimated (§4.3.3.2.2, {model.system}: C_t = {Ct:g})"
        if model.T1 is None and float(model.height) > 40.0:
            # Audit G3: the §4.3.3.2.2(3) estimate T_1 = C_t·H^(3/4) applies
            # to buildings up to 40 m (EN 1998-1 §4.3.3.2.2(3), expression (4.6)). Beyond
            # that the module refuses rather than silently computing —
            # supply T_1 from a modal analysis.
            steps.append(_step(
                "Fundamental period — estimate out of scope",
                r"T_1 = C_t\,H^{3/4}",
                f"the §4.3.3.2.2 estimate would give T_1 = {T1:.4f} s ({t_source}), but H = {float(model.height):g} m "
                "exceeds the 40 m scope of the formula, so no period — and no base shear — is reported",
                round(T1, 4), "s", "ec8_period", cite,
                note="EN 1998-1 §4.3.3.2.2(3) limits the T_1 = C_t·H^(3/4) estimate to buildings up to 40 m; above that, supply T_1 from a modal analysis",
            ))
            limitations.append(
                f"T_1 = C_t·H^(3/4) is limited to buildings up to 40 m (EN 1998-1 §4.3.3.2.2(3)) — "
                f"H = {float(model.height):g} m exceeds that scope, so the estimate is not used; "
                "supply T_1 from a modal analysis"
            )
            checks.assert_true(
                "period_estimate_in_scope", False,
                f"H = {float(model.height):g} m exceeds the 40 m scope of the §4.3.3.2.2(3) T_1 estimate — supply T_1 from a modal analysis",
            )
            return _fail(model, steps, checks, limitations, cite)
        steps.append(_step(
            "Fundamental period",
            r"T_1 = C_t\,H^{3/4}",
            f"T_1 = {T1:.4f} s ({t_source})" if model.T1 is None else f"T_1 = {T1:.4f} s (supplied)",
            round(T1, 4), "s", "ec8_period", cite,
            note=(f"estimated by the §4.3.3.2.2 formula, whose scope is buildings up to 40 m — H = {float(model.height):g} m is within scope"
                  if model.T1 is None else
                  "supplied T_1 is used as given — the §4.3.3.2.2 estimate (and its 40 m scope) does not apply"),
        ))

        T1_limit = min(4.0 * TC, 2.0)
        if T1 > T1_limit:
            steps.append(_step(
                "Method applicability — period",
                r"T_1 \le \min(4\,T_C,\ 2.0\,\mathrm{s})",
                f"T_1 = {T1:.4f} s exceeds min(4·T_C, 2.0 s) = {T1_limit:.3f} s — the lateral force method "
                "does not apply (§4.3.3.2.2); a modal response spectrum analysis is required",
                round(T1, 4), "s", "seismic_applicability", cite,
            ))
            limitations.append(
                f"T_1 = {T1:.4f} s exceeds min(4·T_C, 2.0 s) = {T1_limit:.3f} s — the lateral force method "
                "does not apply (EN 1998-1 §4.3.3.2.2); use a modal response spectrum analysis"
            )
            checks.assert_true("period_within_lfm", False, "T_1 must not exceed min(4·T_C, 2.0 s)")
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("period_within_lfm", True, f"T_1 = {T1:.4f} s ≤ min(4·T_C, 2.0 s) = {T1_limit:.3f} s")

        q = float(model.q)
        if T1 <= TB:
            Sd = ag * S * (2.0 / 3.0 + (T1 / TB) * (2.5 / q - 2.0 / 3.0))
            sd_branch = f"0 ≤ T_1 ≤ T_B: S_d = a_g·S·[2/3 + (T_1/T_B)·(2.5/q − 2/3)] = {ag:g}·{S:g}·[2/3 + ({T1:.4f}/{TB:g})·(2.5/{q:g} − 2/3)]"
        elif T1 <= TC:
            Sd = ag * S * 2.5 / q
            sd_branch = f"T_B ≤ T_1 ≤ T_C: S_d = a_g·S·2.5/q = {ag:g}·{S:g}·2.5/{q:g}"
        elif T1 <= TD:
            Sd = ag * S * 2.5 / q * TC / T1
            sd_branch = f"T_C ≤ T_1 ≤ T_D: S_d = a_g·S·2.5/q·(T_C/T_1) = {ag:g}·{S:g}·2.5/{q:g}·({TC:g}/{T1:.4f})"
        else:
            Sd = ag * S * 2.5 / q * TC * TD / (T1 * T1)
            sd_branch = f"T_D ≤ T_1 ≤ 4 s: S_d = a_g·S·2.5/q·(T_C·T_D/T_1²) = {ag:g}·{S:g}·2.5/{q:g}·({TC:g}·{TD:g}/{T1:.4f}²)"
        Sd_floor = 0.2 * ag
        Sd_raw = Sd
        Sd = max(Sd, Sd_floor)
        steps.append(_step(
            "Design spectral acceleration S_d(T_1) (§3.2.2.5)",
            r"S_d(T)\ \text{(Type 1 design spectrum, 5\% damping)}",
            sd_branch + f" = {Sd_raw:.4f} g;  lower bound β·a_g = 0.2·{ag:g} = {Sd_floor:.4f} g → S_d = {Sd:.4f} g",
            round(Sd, 4), "g", "ec8_spectrum", cite,
            note=(f"the spectrum value {Sd_raw:.4f} g is above the β·a_g floor of {Sd_floor:.4f} g, so the floor does not bite — S_d = {Sd:.4f} g"
                  if Sd_raw >= Sd_floor else
                  f"the spectrum value {Sd_raw:.4f} g is below the β·a_g floor of {Sd_floor:.4f} g, so the floor governs — S_d = {Sd:.4f} g"),
        ))
        checks.assert_true("sd_positive", Sd > 0, "S_d must be positive")

        lam = 0.85 if (T1 <= 2.0 * TC and model.n_storeys > 2) else 1.0
        steps.append(_step(
            "Correction factor λ (§4.3.3.2.2(1)P)",
            r"\lambda = 0.85\ \text{if } T_1 \le 2T_C \text{ and more than two storeys, else } 1.0",
            f"T_1 = {T1:.4f} s {'≤' if T1 <= 2.0 * TC else '>'} 2·T_C = {2.0 * TC:g} s; storeys = {model.n_storeys} → λ = {lam:g}",
            lam, None, "ec8_lambda", cite,
            note=(f"both conditions hold (T_1 ≤ 2·T_C and {model.n_storeys} storeys > 2), so λ = 0.85"
                  if lam == 0.85 else
                  f"λ = 0.85 needs BOTH conditions — here {'T_1 > 2·T_C' if T1 > 2.0 * TC else ''}{' and ' if T1 > 2.0 * TC and model.n_storeys <= 2 else ''}{'only ' + str(model.n_storeys) + ' storeys (≤ 2)' if model.n_storeys <= 2 else ''} fails, so λ = 1.0"),
        ))

        Fb = Sd * _G * total * lam  # Sd in g × 9.81 × mass (t) × λ → kN
        steps.append(_step(
            "Seismic base shear",
            r"F_b = S_d(T_1)\,m\,\lambda",
            f"F_b = {Sd:.4f}·9.81·{total:g}·{lam:g} = {Fb:.1f} {_KN}",
            round(Fb, 1), _KN, "seismic_base_shear", cite,
        ))
        checks.non_negative("base_shear_positive", Fb, "F_b")

        results: list[dict] = [
            {"key": "T", "symbol": "T_1", "value": round(T1, 4), "unit": "s", "classification": "result"},
            {"key": "Sd", "symbol": "S_d(T_1)", "value": round(Sd, 4), "unit": "g", "classification": "result"},
            {"key": "lambda", "symbol": r"\lambda", "value": lam, "unit": "", "classification": "result"},
            {"key": "F_b", "symbol": "F_b", "value": round(Fb, 1), "unit": _KN, "classification": "result"},
        ]
        parameters: list[dict] = [
            {"symbol": "code", "name": "Design code", "value": "BS EN 1998-1:2004", "unit": "", "role": "given"},
            {"symbol": "a_g", "name": "Design ground acceleration (incl. γ_I)", "value": f"{ag:g}", "unit": "g", "role": "given"},
            {"symbol": "ground", "name": "Ground type (Type 1)", "value": model.ground_type, "unit": "", "role": "given"},
            {"symbol": "S", "name": "Soil factor", "value": f"{S:g}", "unit": "", "role": "derived"},
            {"symbol": "T_C", "name": "Upper limit of the constant-acceleration branch", "value": f"{TC:g}", "unit": "s", "role": "derived"},
            {"symbol": "q", "name": "Behaviour factor", "value": f"{q:g}", "unit": "", "role": "given"},
            {"symbol": "T_1", "name": "Fundamental period", "value": f"{T1:.4f}", "unit": "s", "role": "given" if model.T1 is not None else "derived"},
            {"symbol": "S_d", "name": "Design spectral acceleration", "value": f"{Sd:.4f}", "unit": "g", "role": "derived"},
            {"symbol": r"\lambda", "name": "Correction factor", "value": f"{lam:g}", "unit": "", "role": "derived"},
            {"symbol": "m", "name": "Total mass", "value": f"{total:g}", "unit": "t", "role": "given"},
            {"symbol": "F_b", "name": "Seismic base shear", "value": f"{Fb:.1f}", "unit": _KN, "role": "derived"},
        ]
        limitations.append(
            "Type 1 spectrum only (recommended values) — Type 2 spectra (Table 3.3) are not implemented; "
            "confirm the National Annex that applies where you build"
        )
        V, T = Fb, T1
        dist_note = "EN 1998-1 Eq. 4.11"
        dist_k = None

    # ── Vertical distribution (both codes, when storeys are supplied) ────────
    if model.storeys is not None:
        if model.code == "ASCE7":
            denom = sum(float(s.load) * float(s.height) ** dist_k for s in model.storeys)
            forces = [V * float(s.load) * float(s.height) ** dist_k / denom for s in model.storeys]
            dist_text = ";  ".join(
                f"storey at {float(s.height):g} m: F = {V:.1f}·{float(s.load):g}·{float(s.height):g}^{dist_k:.3f}/{denom:.0f} = {f:.1f} kN"
                for s, f in zip(model.storeys, forces)
            )
            steps.append(_step(
                "Vertical distribution of the base shear (§12.8.3)",
                r"F_x = V\,\dfrac{w_x\,h_x^k}{\sum w_i\,h_i^k}",
                f"k = {dist_k:.3f} (T = {T:.4f} s);  Σ w_i·h_i^k = {denom:.0f} kN·m^k  →  {dist_text}",
                round(sum(forces), 1), _KN, "seismic_distribution", cite,
                note=(f"T = {T:.4f} s ≤ 0.5 s, so k = 1.0 (the short-period end of §12.8.3)"
                      if T <= 0.5 else
                      f"T = {T:.4f} s ≥ 2.5 s, so k = 2.0 (the long-period end of §12.8.3)"
                      if T >= 2.5 else
                      f"T = {T:.4f} s is between 0.5 s and 2.5 s, so k interpolates: k = 1 + (T − 0.5)/2 = {dist_k:.3f}"),
            ))
        else:
            denom = sum(float(s.load) * float(s.height) for s in model.storeys)
            forces = [V * float(s.load) * float(s.height) / denom for s in model.storeys]
            dist_text = ";  ".join(
                f"storey at {float(s.height):g} m: F = {V:.1f}·{float(s.load):g}·{float(s.height):g}/{denom:.0f} = {f:.1f} kN"
                for s, f in zip(model.storeys, forces)
            )
            steps.append(_step(
                "Vertical distribution of the base shear (Eq. 4.11)",
                r"F_i = F_b\,\dfrac{z_i\,m_i}{\sum z_j\,m_j}",
                f"Σ z_j·m_j = {denom:.0f} t·m  →  {dist_text}",
                round(sum(forces), 1), _KN, "seismic_distribution", cite,
            ))
        checks.assert_true(
            "distribution_sums_to_base_shear",
            math.isclose(sum(forces), V, rel_tol=1e-6),
            "the storey forces must sum to the base shear",
        )
        parameters.append({
            "symbol": "F_i",
            "name": "Storey lateral forces (lowest to highest storey)",
            "value": ", ".join(f"{f:.1f}" for f in forces),
            "unit": _KN,
            "role": "derived",
        })
    else:
        limitations.append(
            "no storey distribution shown — supply the storey weights/heights to distribute "
            f"the base shear ({dist_note})"
        )

    assumptions = [
        "equivalent-static (lateral force) method only — a static sideways push standing in for the first vibration mode, not a full dynamic analysis",
        "regular building in elevation; one horizontal direction at a time",
        "no torsion beyond the accidental eccentricity the codes add elsewhere, no vertical component, no soil-structure interaction",
    ]
    if model.code == "ASCE7":
        assumptions.append("ASCE 7-10 equivalent lateral force procedure (§12.8); the site coefficients are the ASCE 7-10 table values")
    else:
        assumptions.append("EN 1998-1 Type 1 design spectrum, 5% damping, recommended values; a_g already includes the importance factor γ_I")
    limitations.extend([
        "a modal response spectrum analysis is required where this method does not apply — irregular buildings, long periods, special ground",
    ])
    # ── Plot: the building elevation, storey forces + base shear ─────────────
    # Height is the tallest storey when storeys are supplied, else the
    # hn / height the period was estimated from. The 3D block's footprint
    # is a nominal square of side H/2 — no plan width is an input — and is
    # labelled as such. When no height is known at all (period supplied
    # directly, no storeys, no hn/height) there is no elevation to draw,
    # so the run carries no plot rather than a made-up one.
    H = None
    if model.storeys is not None:
        H = max(float(s.height) for s in model.storeys)
    elif model.code == "ASCE7" and model.hn is not None:
        H = float(model.hn)
    elif model.code != "ASCE7" and model.height is not None:
        H = float(model.height)
    if H is not None:
        storey_forces = None
        if model.storeys is not None:
            storey_forces = [
                {"height": float(s.height), "force": round(f, 1)}
                for s, f in zip(model.storeys, forces)
            ]
        plot = {
            "kind": "seismic_load",
            "H": round(H, 3),
            "V": round(V, 1),
            "T": round(T, 4),
            "code": model.code,
            "storeys": storey_forces,
            "length_unit": "m",
            "force_unit": "kN",
        }
        plots = [plot]
        limitations.append(
            "the 3D view draws the building on a nominal square footprint "
            "of side H/2 — no plan width is an input, so the footprint is "
            "a display choice, not a result"
        )
    else:
        limitations.append(
            "no elevation diagram: no building height is known — the period "
            "was supplied directly and no storey heights or hn/height were "
            "given, so there is no elevation to draw"
        )
        plots = []

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": plots,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.seismic_base_shear",
            module_version=VERSION,
            formula_id="seismic_base_shear",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.seismic_base_shear",
        version=VERSION,
        domain="structural",
        schema=SeismicBaseShearInput,
        fn=run,
        output_keys=["SDS", "SD1", "T", "Cs", "V_base", "Sd", "lambda", "F_b"],
        formula_ids=[
            "seismic_applicability",
            "seismic_storeys",
            "asce_site_coeff",
            "asce_design_spectrum",
            "asce_period",
            "asce_cs",
            "seismic_base_shear",
            "ec8_ground",
            "ec8_period",
            "ec8_spectrum",
            "ec8_lambda",
            "seismic_distribution",
        ],
    )
)
