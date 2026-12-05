"""struct.rc_section — RC section analysis: ONE rectangular reinforced-concrete
section, entered once, analysed for flexure + shear + axial-moment together,
with a combined utilisation verdict.

This module COMPOSES the three single-purpose modules in-process — it does not
re-derive their maths:

* ``struct.rc_beam_flexure`` (``solve_for="moment"``) → flexural capacity
  ``M_Rd``, neutral-axis depth, steel ratio;
* ``struct.rc_beam_shear`` (``solve_for="capacity"``) → shear resistance
  ``V_Rd`` (links ``Asw``/``s`` are required — without them the shear part
  cannot run in capacity mode);
* ``struct.rc_column`` (``solve_for="moment"``) → moment capacity at the
  axial load ``N_Ed`` on the short-column N–M envelope. The column module's
  own ``"check"`` mode is NOT used, so the verdict logic lives in exactly one
  place: here.

Scope (v0.1.0)
--------------
* **Rectangular sections only.** Flanged (T/L) and circular sections are NOT
  included.
* **One design code** (EC2, ACI or BS 8110) for all three parts.
* **Links required** (``Asw`` and ``s``).
* **One ``fyk``** for the longitudinal steel and the link steel.
* The column part is the **short-column N–M envelope** — slenderness and
  second-order effects are NOT included.
* Demands are **factored design values already**; the module applies no load
  factors (that is ``struct.load_combinations``' job).

Utilisations are reported only for demands > 0 (never 0/0). The governing
utilisation is the maximum of the reported ones, and the verdict is 1
(adequate) when every reported utilisation is ≤ 1 — or when no demands are
given — and 0 otherwise. If any sub-module reports an anomaly, this module
reports an anomaly and no capacities (the failing sub-module's checks are
included, prefixed by part). The frontend never computes: the combination
(utilisations, governing verdict) happens here in the engine.

Deterministic and fully transparent — the returned ``steps[]`` are the three
sub-modules' Worked Calculations concatenated, each step labelled by part.
Plot: the flexure part's section diagram (``rc_section`` — neutral axis,
stress block, internal couple) is carried through from the flexure
sub-module; the shear truss and the N–M interaction envelope are not
merged in v0.2.0 (same convention as ``struct.load_combinations`` for its
own chart — one figure per run, the section that all three parts share).
"""
from __future__ import annotations

from pydantic import ValidationError

from ...core import provenance, registry
from ...core.validation import Checks
from ...core.derivations import (
    force_to_kn,
    length_to_mm,
    moment_to_knm,
    stress_to_mpa,
)
from ...schemas.structural.rc_beam_flexure import RcBeamFlexureInput
from ...schemas.structural.rc_beam_shear import RcBeamShearInput
from ...schemas.structural.rc_column import RcColumnInput
from ...schemas.structural.rc_section import RcSectionInput
from .rc_beam_flexure import run as _run_flexure
from .rc_beam_shear import run as _run_shear
from .rc_column import run as _run_column

VERSION = "0.2.0"
_KNM = "kN·m"
_KN = "kN"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_DEG = "°"

_PARTS = (("flexure", "Flexure"), ("shear", "Shear"), ("column", "Column"))


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    # H13 — same step shape as the single-purpose modules (this module
    # otherwise only re-labels its sub-modules' steps).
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


def _vals(out: dict) -> dict:
    return {r["key"]: r["value"] for r in out.get("results", [])}


def _prefixed_steps(part_label: str, out: dict) -> list[dict]:
    steps = []
    for s in out.get("steps", []):
        steps.append({**s, "label": f"{part_label} — {s['label']}"})
    return steps


def _prefixed_checks(part: str, out: dict) -> list[dict]:
    return [
        {"name": f"{part}:{c['name']}", "passed": c["passed"], "detail": c["detail"]}
        for c in out.get("checks", [])
    ]


def _dedup(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        if item not in seen:
            seen.add(item)
            out.append(item)
    return out


def _assumptions(model: RcSectionInput) -> list[str]:
    return [
        "one rectangular section, entered once, analysed for flexure, shear and axial–moment together",
        f"single design code ({model.code}) for all three parts",
        "shear links are required in v0.1.0 (Asw and s) — without them the shear part cannot run in capacity mode",
        "one steel yield strength fyk is used for the longitudinal steel and the link steel",
        "N_Ed, M_Ed and V_Ed are factored design values already — the module applies no load factors (that is struct.load_combinations' job)",
        "the column part is the short-column N–M envelope — slenderness and second-order effects are NOT included",
        "rectangular sections only in v0.1.0 — flanged (T/L) and circular sections are not included",
    ]


def _inputs_echo(model: RcSectionInput) -> list[dict]:
    code_name = "BS EN 1992-1-1" if model.code == "EC2" else "BS 8110-1" if model.code == "BS8110" else "ACI 318"
    return [
        {"label": "Design code", "value": f"{model.code} ({code_name})"},
        {"label": "Section (b × h)", "value": f"{model.b:g} × {model.h:g} mm"},
        {"label": "Effective depth d", "value": f"{model.d:g} mm"},
        {"label": "Cover", "value": f"{model.cover:g} mm"},
        {"label": "Tension steel A_s", "value": f"{model.As:g} mm²"},
        {"label": "Compression steel A_s'", "value": f"{model.As2:g} mm²"},
        {"label": "Links A_sw @ s", "value": f"{model.Asw:g} mm² @ {model.s:g} mm"},
        {"label": "Concrete f_ck" if model.code == "EC2" else "Concrete f_cu" if model.code == "BS8110" else "Concrete f'_c", "value": f"{model.fck:g} MPa"},
        {"label": "Steel f_yk", "value": f"{model.fyk:g} MPa"},
        {"label": "Axial load N_Ed", "value": f"{model.N_Ed:g} kN"},
        {"label": "Moment demand M_Ed", "value": f"{model.M_Ed:g} kN·m"},
        {"label": "Shear demand V_Ed", "value": f"{model.V_Ed:g} kN"},
    ]


def _result(key, symbol, value, unit, classification, label=None):
    r = {"key": key, "symbol": symbol, "value": value, "unit": unit, "classification": classification}
    if label is not None:
        r["label"] = label
    return r


def _fail(model, title, summary, steps, checks, limitations, cite_prov):
    """Honest failure: no fabricated capacities. Steps and checks accumulated
    so far are preserved, with the failing part's checks prefixed."""
    return {
        "title": title,
        "summary": summary,
        "status": "anomaly",
        "inputs": _inputs_echo(model),
        "results": [],
        "parameters": [],
        "assumptions": _assumptions(model),
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "plot": None,
        "checks": checks,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_section",
            module_version=VERSION,
            formula_id="rc_moment_resistance",
            standard_citation=cite_prov,
        ),
    }


def run(model: RcSectionInput, standard_citation: str | None = None) -> dict:
    code = model.code
    cite_prov = "BS EN 1992-1-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"
    cite = standard_citation or cite_prov
    _h13_steps: list[dict] = []
    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('b', "b", 'Section width b', 'len'),
        ('h', "h", 'Overall depth h', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('cover', "cover", 'Cover to bar centroid', 'len'),
        ('s', "s", 'Link spacing s', 'len'),
        ('N_Ed', "N_{Ed}", 'Factored axial load N_Ed', 'force'),
        ('M_Ed', "M_{Ed}", 'Factored moment M_Ed', 'moment'),
        ('V_Ed', "V_{Ed}", 'Factored shear V_Ed', 'force'),
        ('fck', ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), 'Concrete strength f_ck', 'stress'),
        ('fyk', ("f_{yk}" if code == "EC2" else "f_y"), 'Steel yield f_yk', 'stress'),
    ]:
        _v = getattr(model, _f, None)
        if _v is None:
            continue
        if _f == "q_allow" and getattr(model, "upstream", None) is not None:
            continue  # carried forward (H6) — already in kPa, no unit applies
        _u = getattr(model, f"{_f}_unit")
        _cv = None
        _note = None
        if _kind == "len" and _u == "m":
            _cv, _note = length_to_mm(_v, "m")
        elif _kind == "force" and _u == "N":
            _cv, _note = force_to_kn(_v, "N")
        elif _kind == "moment" and _u == "N·m":
            _cv, _note = moment_to_knm(_v, "N·m")
        elif _kind == "stress" and _u == "kPa":
            _cv, _note = stress_to_mpa(_v, "kPa")
        elif _kind == "press" and _u == "MPa":
            _cv = _v * 1000.0
            _note = f"{_v:g} MPa × 1000 = {_cv:g} kPa"
        elif _kind == "press2" and _u == "N/m²":
            _cv = _v / 1000.0
            _note = f"{_v:g} N/m² ÷ 1000 = {_cv:g} kN/m²"
        elif _kind == "mompm" and _u == "N·m/m":
            _cv = _v / 1000.0
            _note = f"{_v:g} N·m/m ÷ 1000 = {_cv:g} kN·m/m"
        elif _kind == "udl" and _u == "N/m":
            _cv, _note = udl_to_kn_m(_v, "N/m")
        if _cv is None:
            continue
        _h13_updates[_f] = _cv
        _h13_converted.add(_sym)
        _h13_parts.setdefault(_kind, []).append(f"{_label}: {_note}")
        _h13_first.setdefault(_kind, _cv)
    if _h13_updates:
        model = model.model_copy(update=_h13_updates)
    for _kind, _meta in {
        'len': ('Lengths in millimetres', 'l = l_{m} \\times 1000', 'mm', 'unit-length-m-mm', 'The exam gives these lengths in metres; the calculation works in millimetres — converted here, not assumed.'),
        'force': ('Forces in kilonewtons', 'F = F_{N} / 1000', 'kN', 'unit-force-n-kn', 'The exam gives these forces in newtons; the calculation works in kilonewtons — converted here, not assumed.'),
        'moment': ('Moments in kilonewton-metres', 'M = M_{N\\cdot m} / 1000', 'kN·m', 'unit-moment-nm-knm', 'The exam gives these moments in newton-metres; the calculation works in kilonewton-metres — converted here, not assumed.'),
        'stress': ('Strengths in megapascals', 'f = f_{kPa} / 1000', 'MPa', 'unit-stress-kpa-mpa', 'The exam gives these strengths in kilopascals; the calculation works in megapascals — converted here, not assumed.'),
        'press': ('Pressures in kilopascals', 'q = q_{MPa} \\times 1000', 'kPa', 'unit-pressure-mpa-kpa', 'The exam gives this pressure in megapascals; the calculation works in kilopascals — converted here, not assumed.'),
        'press2': ('Pressures in kilonewtons per square metre', 'w = w_{N/m^2} / 1000', 'kN/m²', 'unit-pressure-nm2-knm2', 'The exam gives these pressures in newtons per square metre; the calculation works in kilonewtons per square metre — converted here, not assumed.'),
        'mompm': ('Moments per metre in kilonewton-metres per metre', 'm = m_{N\\cdot m/m} / 1000', 'kN·m/m', 'unit-moment-per-m-nm-knm', 'The exam gives these moments in newton-metres per metre; the calculation works in kilonewton-metres per metre — converted here, not assumed.'),
        'udl': ('Line loads in kilonewtons per metre', 'w = w_{N/m} / 1000', 'kN/m', 'unit-udl-nm-knm', 'The exam gives this line load in newtons per metre; the calculation works in kilonewtons per metre — converted here, not assumed.'),
    }.items():
        _ps = _h13_parts.get(_kind)
        if _ps:
            _label, _expr, _unit, _fid, _note = _meta
            _h13_steps.append(_step(_label, _expr, "; ".join(_ps), round(_h13_first[_kind], 3), _unit, _fid, cite, note=_note))
    title = (
        f"RC section analysis ({code}) — rectangular {model.b:g}×{model.h:g} mm"
    )

    # ── Build the three sub-module inputs from the one section ───────────────
    try:
        flex_in = RcBeamFlexureInput(
            code=code, shape="rectangular", solve_for="moment",
            b=model.b, d=model.d, h=model.h,
            As=model.As, As_prime=model.As2, d_prime=model.cover,
            fck=model.fck, fyk=model.fyk,
            gamma_c=model.gamma_c, gamma_s=model.gamma_s, alpha_cc=model.alpha_cc,
        )
        shear_in = RcBeamShearInput(
            code=code, shape="rectangular", solve_for="capacity",
            b=model.b, d=model.d,
            Asw=model.Asw, s=model.s, Asl=model.As, N_Ed=model.N_Ed,
            fck=model.fck, fyk=model.fyk,
            gamma_c=model.gamma_c, gamma_s=model.gamma_s, alpha_cc=model.alpha_cc,
        )
        col_in = RcColumnInput(
            code=code, shape="rectangular", solve_for="moment",
            b=model.b, h=model.h, cover=model.cover,
            As1=model.As, As2=model.As2, N_Ed=model.N_Ed,
            fck=model.fck, fyk=model.fyk,
            gamma_c=model.gamma_c, gamma_s=model.gamma_s, alpha_cc=model.alpha_cc,
        )
    except ValidationError as exc:
        detail = "; ".join(e["msg"] for e in exc.errors(include_context=False, include_input=False))
        checks = Checks()
        checks.assert_true("sub_module_inputs_valid", False, detail)
        return _fail(
            model, title,
            "Section analysis could not be run — the section is not valid for one of the three parts: " + detail,
            [], checks.items,
            ["the section could not be passed to one of the sub-modules: " + detail],
            cite_prov,
        )

    # ── Run the three parts in-process (no maths re-derived here) ─────────────
    flex_out = _run_flexure(flex_in, cite)
    shear_out = _run_shear(shear_in, cite)
    col_out = _run_column(col_in, cite)
    outs = {"flexure": flex_out, "shear": shear_out, "column": col_out}

    steps: list[dict] = []
    steps.extend(_h13_steps)
    for part, label in _PARTS:
        steps.extend(_prefixed_steps(label, outs[part]))
    checks_items: list[dict] = []
    for part, _label in _PARTS:
        checks_items.extend(_prefixed_checks(part, outs[part]))
    limitations = _dedup(
        [lim for part, _label in _PARTS for lim in outs[part].get("limitations", [])]
    )

    # ── Propagate a sub-module anomaly (no fabricated capacities) ─────────────
    failed = [part for part, _label in _PARTS if outs[part].get("status") != "ok"]
    if failed:
        failing = ", ".join(failed)
        first_lim = next(
            (lim for part in failed for lim in outs[part].get("limitations", [])),
            "a sub-module check failed",
        )
        return _fail(
            model, title,
            f"Section analysis could not be completed — the {failing} part reported an anomaly: {first_lim}",
            steps, checks_items, limitations, cite_prov,
        )

    # ── Merge the capacities (prefix every key so nothing collides) ───────────
    fv, sv, cv = _vals(flex_out), _vals(shear_out), _vals(col_out)
    flex_m_rd = round(fv["M_Rd"], 3)
    shear_v_rd = round(sv["V_Rd"], 3)
    col_m_rd = round(cv["M_Rd"], 3)

    results: list[dict] = []

    # Utilisations — only when the demand is > 0, otherwise omitted entirely.
    utils: dict[str, tuple[float, str]] = {}  # key -> (value, governing name)
    if model.M_Ed > 0:
        utils["util_M"] = (round(model.M_Ed / flex_m_rd, 3), "moment")
    if model.V_Ed > 0:
        utils["util_V"] = (round(model.V_Ed / shear_v_rd, 3), "shear")
    col_zero = col_m_rd <= 0
    if model.M_Ed > 0 and not col_zero:
        utils["util_NM"] = (round(model.M_Ed / col_m_rd, 3), "axial–moment")
    if model.M_Ed > 0 and col_zero:
        limitations.append(
            "column moment capacity at N_Ed is zero (pure-tension corner) — the moment demand cannot be carried, so the verdict is inadequate"
        )

    governing = max((v for v, _ in utils.values()), default=None)
    gov_name = None
    if governing is not None:
        gov_name = next(name for v, name in utils.values() if v == governing)
    verdict = 1
    if governing is not None and governing > 1:
        verdict = 0
    if col_zero and model.M_Ed > 0:
        verdict = 0

    # ── Governing (headline) results sort first ───────────────────────────────
    verdict_label = (
        "Section adequate for the stated demands (demands taken as factored design values — no load factors applied here)"
        if verdict == 1
        else "Section INADEQUATE — a demand exceeds capacity (demands taken as factored design values — no load factors applied here)"
    )
    results.append(_result("verdict", "verdict", verdict, "", "result", label=verdict_label))
    if governing is not None:
        results.append(_result("governing_utilisation", "util_{gov}", governing, "", "result"))
    results.append(_result("flex_M_Rd", "M_{Rd}", flex_m_rd, _KNM, "result"))
    results.append(_result("shear_V_Rd", "V_{Rd}", shear_v_rd, _KN, "result"))
    results.append(_result("col_M_Rd", "M_{Rd}", col_m_rd, _KNM, "result"))
    if "x" in fv:
        results.append(_result("flex_x", "x", round(fv["x"], 3), _MM, "intermediate"))
    if "x_over_d" in fv:
        results.append(_result("flex_x_d", "x/d", round(fv["x_over_d"], 3), "", "intermediate"))
    if "rho" in fv:
        # The flexure run reports rho as a percentage; the section ratio is
        # dimensionless, so convert (ρ% / 100) rather than relabelling the %.
        results.append(_result("flex_rho", r"\rho", round(fv["rho"] / 100.0, 3), "", "intermediate"))
    if "V_Rd_c" in sv:
        results.append(_result("shear_V_Rd_c", "V_{Rd,c}", round(sv["V_Rd_c"], 3), _KN, "intermediate"))
    if code == "EC2" and "theta" in sv:
        results.append(_result("shear_theta", r"\theta", round(sv["theta"], 3), _DEG, "intermediate"))
    if "N_bal" in cv:
        results.append(_result("col_N_bal", "N_{bal}", round(cv["N_bal"], 3), _KN, "intermediate"))
    if "M_bal" in cv:
        results.append(_result("col_M_bal", "M_{bal}", round(cv["M_bal"], 3), _KNM, "intermediate"))
    for key in ("util_M", "util_V", "util_NM"):
        if key in utils:
            symbol = {"util_M": "M_{Ed}/M_{Rd}", "util_V": "V_{Ed}/V_{Rd}", "util_NM": "M_{Ed}/M_{Rd}"}[key]
            results.append(_result(key, symbol, utils[key][0], "", "result"))

    # ── Checks: union of the sub-module checks, plus the combined verdict ────
    checks = Checks()
    for item in checks_items:
        checks.items.append(item)
    if governing is not None:
        detail = (
            f"governing utilisation {governing:.3f} ({gov_name}) ≤ 1"
            if verdict == 1
            else f"governing utilisation {governing:.3f} ({gov_name}) > 1 — {gov_name} demand exceeds capacity"
        )
    elif col_zero and model.M_Ed > 0:
        detail = "column moment capacity at N_Ed is zero — the moment demand cannot be carried"
    else:
        detail = "no demands given — no utilisation to check against capacity"
    checks.assert_true("demands_within_capacity", verdict == 1, detail)

    # ── Parameters (nomenclature — one entry per quantity, no triplication) ───
    parameters: list[dict] = [
        {"symbol": "code", "name": "Design code", "value": cite_prov, "unit": "", "role": "given"},
        {"symbol": "b", "name": "Section width", "value": f"{model.b:g}", "unit": _MM, "role": "given"},
        {"symbol": "h", "name": "Overall depth", "value": f"{model.h:g}", "unit": _MM, "role": "given"},
        {"symbol": "d", "name": "Effective depth", "value": f"{model.d:g}", "unit": _MM, "role": "given"},
        {"symbol": "cover", "name": "Cover to bar centroid", "value": f"{model.cover:g}", "unit": _MM, "role": "given"},
        {"symbol": "A_s", "name": "Tension reinforcement", "value": f"{model.As:g}", "unit": _MM2, "role": "given"},
        {"symbol": "A'_s", "name": "Compression reinforcement", "value": f"{model.As2:g}", "unit": _MM2, "role": "given"},
        {"symbol": "A_{sw}", "name": "Link area per set", "value": f"{model.Asw:g}", "unit": _MM2, "role": "given"},
        {"symbol": "s", "name": "Link spacing", "value": f"{model.s:g}", "unit": _MM, "role": "given"},
        {"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{model.fck:g}", "unit": _MPA, "role": "given"},
        {"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{model.fyk:g}", "unit": _MPA, "role": "given"},
        {"symbol": "N_{Ed}", "name": "Axial load", "value": f"{model.N_Ed:g}", "unit": _KN, "role": "given"},
        {"symbol": "M_{Ed}", "name": "Moment demand", "value": f"{model.M_Ed:g}", "unit": _KNM, "role": "given"},
        {"symbol": "V_{Ed}", "name": "Shear demand", "value": f"{model.V_Ed:g}", "unit": _KN, "role": "given"},
        {"symbol": "M_{Rd}", "name": "Flexural capacity", "value": f"{flex_m_rd:.3f}", "unit": _KNM, "role": "derived"},
        {"symbol": "V_{Rd}", "name": "Shear resistance", "value": f"{shear_v_rd:.3f}", "unit": _KN, "role": "derived"},
        {"symbol": "M_{Rd}", "name": "Column moment capacity at N_Ed", "value": f"{col_m_rd:.3f}", "unit": _KNM, "role": "derived"},
    ]

    if governing is not None:
        summary = (
            f"Rectangular {model.b:g}×{model.h:g} mm, {code}: flexure M_Rd {flex_m_rd:.3f} kN·m, "
            f"shear V_Rd {shear_v_rd:.3f} kN, column M_Rd at N_Ed {col_m_rd:.3f} kN·m; "
            f"governing utilisation {governing:.3f} ({gov_name}) — "
            f"{'adequate' if verdict == 1 else 'INADEQUATE'}."
        )
    else:
        summary = (
            f"Rectangular {model.b:g}×{model.h:g} mm, {code}: flexure M_Rd {flex_m_rd:.3f} kN·m, "
            f"shear V_Rd {shear_v_rd:.3f} kN, column M_Rd at N_Ed {col_m_rd:.3f} kN·m; "
            "no demands given — capacities reported only."
        )

    status = "ok" if verdict == 1 else "anomaly"
    # H13 — parameters converted from an alternate unit are "derived", not "given".
    for _p in parameters:
        if _p.get("symbol") in _h13_converted:
            _p["role"] = "derived"
    return {
        "title": title,
        "summary": summary,
        "status": status,
        "inputs": _inputs_echo(model),
        "results": results,
        "parameters": parameters,
        "assumptions": _assumptions(model),
        "limitations": limitations,
        "steps": steps,
        # The section diagram is the flexure part's own rc_section plot,
        # carried through verbatim — the section all three parts share.
        "plots": list(flex_out.get("plots", [])),
        "plot": None,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_section",
            module_version=VERSION,
            formula_id="rc_moment_resistance",
            standard_citation=cite_prov,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_section",
        version=VERSION,
        domain="structural",
        schema=RcSectionInput,
        fn=run,
        output_keys=["verdict", "governing_utilisation", "flex_M_Rd", "shear_V_Rd", "col_M_Rd", "util_M", "util_V", "util_NM"],
        formula_ids=[
            "rc_moment_resistance",
            "rcs_vrd_s",
            "bs8110_vrd",
            "aci_vn",
            "rc_col_capacity",
        ],
    )
)
