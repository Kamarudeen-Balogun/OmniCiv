"""struct.rc_slab_two_way — two-way spanning solid reinforced-concrete
slab by the BS 8110-1:1997 coefficient tables (Tables 3.13/3.14 for
moments, Table 3.15 for shear). BS 8110 ONLY (v0.1.0).

Scope (v0.1.0): rectangular panel supported on four sides under a
uniformly distributed ULS load. Moments per unit width from the
coefficients — m_sx = β_sx·n·l_x², m_sy = β_sy·n·l_x² (§3.5.3.4, eqs
14–15; §3.5.3.3, eqs 10–11 for simply supported panels) — with l_x the
shorter span, l_y the longer span, n the total ULS load per unit area.
Coefficients are tabulated at ly/lx = 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75,
2.0 and LINEARLY INTERPOLATED between them (the accepted practice —
Structville, "Linear Interpolation for Structural Engineers", works a
Table 3.14 interpolation the same way). A ratio above 2.0 is a one-way
slab and is refused by the schema.

The three codes do not codify two-way moments the same way (BS 8110
Tables 3.13/3.14, EC2 analysis / yield-line, ACI 318 Direct Design
Method §8.10), so this module implements the one codified coefficient
method and nothing else — the same honest single-code approach as the
pavement modules (AASHTO 1993 only). EC2 two-way design is out of
scope, stated, not approximated; the ACI 318 Direct Design Method
lives in the sibling struct.rc_slab_ddm.

Flexure steel per moment by the BS 8110 §3.4.4.4 K-method (the same
stress block as struct.rc_slab: 0.67f_cu/γ_m over 0.9x, f_yd = f_y/1.15,
K′ = 0.1558), with the Table 3.25 minimum per direction when the overall
depth h is supplied. Shear from Table 3.15 for restrained panels only
(§3.5.3.7), checked against the Table 3.8 concrete shear stress v_c.
Deflection §3.5.7 by the span/effective-depth ratio on the shorter span
(basic 20 simply supported / 26 any continuous edge, Table 3.9, modified
by Table 3.10). The moments apply to the MIDDLE strips only (§3.5.3.5
rules 1–2) and NO redistribution is made (rule 2).

Two published worked examples size steel with 0.87·f_y (γ_m = 1.15,
BS 8110-1 Table 2.2); this module follows them and the platform's
struct.rc_slab convention, f_yd = f_y/1.15 — so its steel agrees with
the published areas. Target edition: the final amended BS 8110-1:1997
(Amendment 3, 2005), which restored γ_m = 1.15; the 1.05 value was the
superseded 1997 original text. The MOMENTS agree exactly with both published
examples.

Left out (flagged, not silently approximated): §3.5.3.6 unequal-adjacent-
panel adjustment; torsion reinforcement amounts (§3.5.3.5 rules 5–7 —
stated, not computed); edge-strip steel beyond the Table 3.25 minimum;
shear for simply-supported panels (Table 3.15 covers restrained panels
only); pattern loading, holes/openings, concentrated loads, moment
redistribution, prestressing, EC2/ACI two-way.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). A panel that cannot carry the demand,
or a geometry that is impossible, is reported honestly rather than
fabricated. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    compute_load_buildup,
    concrete_self_weight_kn_m2,
    effective_depth,
    length_to_mm,
    propose_bar_spacing,
    stress_to_mpa,
)
from ...core.validation import Checks
from ...schemas.structural.rc_slab_two_way import RcSlabTwoWayInput

VERSION = "0.1.0"
_MM = "mm"
_MM2M = "mm²/m"
_MPA = "MPa"
_KNM_M = "kN·m/m"
_KN_M = "kN/m"
_CITE = "BS 8110-1:1997, §3.5.3"

# ── BS 8110-1:1997 Table 3.14 — bending moment coefficients β ──────────────
# Tabulated at ly/lx = 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2.0.
# Each entry: (βsx negative at continuous edge [8] or None, βsx positive
# at mid-span [8], βsy negative [scalar] or None, βsy positive [scalar]).
# βsy is a single value for all ly/lx. None ("—" in the table) means no
# support moment in that direction — no continuous edge there.
# Verified against the standard text itself (pp. 37–38) and the IStructE
# reproduction (Table 3.12), agreeing cell for cell; the textbook Table
# 8.5 agrees at its coarser ratios (1.0/1.25/1.5/1.75/2.0).
_RATIOS = (1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2.0)
_TABLE_314 = {
    "interior": (
        [0.031, 0.037, 0.042, 0.046, 0.050, 0.053, 0.059, 0.063],
        [0.024, 0.028, 0.032, 0.035, 0.037, 0.040, 0.044, 0.048],
        0.032, 0.024,
    ),
    "one_short_edge_discontinuous": (
        [0.039, 0.044, 0.048, 0.052, 0.055, 0.058, 0.063, 0.067],
        [0.029, 0.033, 0.036, 0.039, 0.041, 0.043, 0.047, 0.050],
        0.037, 0.028,
    ),
    "one_long_edge_discontinuous": (
        [0.039, 0.049, 0.056, 0.062, 0.068, 0.073, 0.082, 0.089],
        [0.030, 0.036, 0.042, 0.047, 0.051, 0.055, 0.062, 0.067],
        0.037, 0.028,
    ),
    "two_adjacent_edges_discontinuous": (
        [0.047, 0.056, 0.063, 0.069, 0.074, 0.078, 0.087, 0.093],
        [0.036, 0.042, 0.047, 0.051, 0.055, 0.059, 0.065, 0.070],
        0.045, 0.034,
    ),
    "two_short_edges_discontinuous": (
        [0.046, 0.050, 0.054, 0.057, 0.060, 0.062, 0.067, 0.070],
        [0.034, 0.038, 0.040, 0.043, 0.045, 0.047, 0.050, 0.053],
        None, 0.034,
    ),
    "two_long_edges_discontinuous": (
        None,
        [0.034, 0.046, 0.056, 0.065, 0.072, 0.078, 0.091, 0.100],
        0.045, 0.034,
    ),
    "three_edges_discontinuous_one_long_continuous": (
        [0.057, 0.065, 0.071, 0.076, 0.081, 0.084, 0.092, 0.098],
        [0.043, 0.048, 0.053, 0.057, 0.060, 0.063, 0.069, 0.074],
        None, 0.044,
    ),
    "three_edges_discontinuous_one_short_continuous": (
        None,
        [0.042, 0.054, 0.063, 0.071, 0.078, 0.084, 0.096, 0.105],
        0.058, 0.044,
    ),
    "four_edges_discontinuous": (
        None,
        [0.055, 0.065, 0.074, 0.081, 0.087, 0.092, 0.103, 0.111],
        None, 0.056,
    ),
}
# BS 8110-1:1997 Table 3.13 — simply supported on four sides (corners free
# to lift, no torsion provision). αsx / αsy at the same eight ratios.
_TABLE_313 = (
    [0.062, 0.074, 0.084, 0.093, 0.099, 0.104, 0.113, 0.118],
    [0.062, 0.061, 0.059, 0.055, 0.051, 0.046, 0.037, 0.029],
)
# BS 8110-1:1997 Table 3.15 — shear force coefficients βv. Each entry:
# (βvx at a continuous edge [8] or None, βvx at a discontinuous edge [8]
# or None, βvy at a continuous edge [scalar] or None, βvy at a
# discontinuous edge [scalar] or None). None ("—") means that edge type
# does not exist in that direction for the panel.
_TABLE_315 = {
    "interior": (
        [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50], None, 0.33, None,
    ),
    "one_short_edge_discontinuous": (
        [0.36, 0.39, 0.42, 0.44, 0.45, 0.47, 0.50, 0.52], None, 0.36, 0.24,
    ),
    "one_long_edge_discontinuous": (
        [0.36, 0.40, 0.44, 0.47, 0.49, 0.51, 0.55, 0.59],
        [0.24, 0.27, 0.29, 0.31, 0.32, 0.34, 0.36, 0.38], 0.36, None,
    ),
    "two_adjacent_edges_discontinuous": (
        [0.40, 0.44, 0.47, 0.50, 0.52, 0.54, 0.57, 0.60],
        [0.26, 0.29, 0.31, 0.33, 0.34, 0.35, 0.38, 0.40], 0.40, 0.26,
    ),
    "two_short_edges_discontinuous": (
        [0.40, 0.43, 0.45, 0.47, 0.48, 0.49, 0.52, 0.54], None, None, 0.26,
    ),
    "two_long_edges_discontinuous": (
        None, [0.26, 0.30, 0.33, 0.36, 0.38, 0.40, 0.44, 0.47], 0.40, None,
    ),
    "three_edges_discontinuous_one_long_continuous": (
        [0.45, 0.48, 0.51, 0.53, 0.55, 0.57, 0.60, 0.63],
        [0.30, 0.32, 0.34, 0.35, 0.36, 0.37, 0.39, 0.41], None, 0.29,
    ),
    "three_edges_discontinuous_one_short_continuous": (
        None, [0.29, 0.33, 0.36, 0.38, 0.40, 0.42, 0.45, 0.48], 0.45, 0.30,
    ),
    "four_edges_discontinuous": (
        None, [0.33, 0.36, 0.39, 0.41, 0.43, 0.45, 0.48, 0.50], None, 0.33,
    ),
}
_EDGE_LABEL = {
    "simply_supported": "simply supported on four sides (Table 3.13)",
    "interior": "interior panel — four edges continuous",
    "one_short_edge_discontinuous": "one short edge discontinuous",
    "one_long_edge_discontinuous": "one long edge discontinuous",
    "two_adjacent_edges_discontinuous": "two adjacent edges discontinuous",
    "two_short_edges_discontinuous": "two short edges discontinuous",
    "two_long_edges_discontinuous": "two long edges discontinuous",
    "three_edges_discontinuous_one_long_continuous": "three edges discontinuous (one long edge continuous)",
    "three_edges_discontinuous_one_short_continuous": "three edges discontinuous (one short edge continuous)",
    "four_edges_discontinuous": "four edges discontinuous",
}


def _interp(values: list[float], ratio: float) -> float:
    """Linear interpolation between the tabulated ly/lx ratios (the
    accepted practice for these tables — Structville). Exact at a
    tabulated ratio."""
    if ratio <= _RATIOS[0]:
        return values[0]
    if ratio >= _RATIOS[-1]:
        return values[-1]
    for i in range(len(_RATIOS) - 1):
        if _RATIOS[i] <= ratio <= _RATIOS[i + 1]:
            t = (ratio - _RATIOS[i]) / (_RATIOS[i + 1] - _RATIOS[i])
            return values[i] + t * (values[i + 1] - values[i])
    return values[-1]  # unreachable; the schema caps the ratio at 2.0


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

def _cap_note(z_unc: float, z: float, d: float, nd: int = 1) -> str:
    """Teacher-voice outcome of the 0.95d lever-arm cap check (Phase 1)."""
    cap = 0.95 * d
    if z_unc > cap + 1e-9:
        return (f"0.95d cap governs: z uncapped = {z_unc:.{nd}f} mm > 0.95d = {cap:.{nd}f} mm, "
                f"so 0.95d = {z:.{nd}f} mm is used")
    return (f"0.95d cap checked: z uncapped = {z_unc:.{nd}f} mm \u2264 0.95d = {cap:.{nd}f} mm, "
            "so the calculated lever arm stands \u2014 the cap does not bite")


def _k_note(k: float, k_bal: float) -> str:
    """Teacher-voice outcome of the K vs K' singly/doubly check (Phase 1)."""
    if k <= k_bal + 1e-12:
        return (f"K = {k:.4f} \u2264 K\u2032 = {k_bal:.4f} (0.156, BS 8110-1 \u00a73.4.4.4), "
                "so singly reinforced \u2014 no compression steel needed")
    return (f"K = {k:.4f} > K\u2032 = {k_bal:.4f} (0.156, BS 8110-1 \u00a73.4.4.4), "
            "so doubly reinforced \u2014 compression steel carries the excess moment")


def _gov_dir(as_flex: float, as_min, label: str) -> str:
    """Teacher-voice outcome of flexure-vs-minimum for one direction (Phase 1)."""
    if as_min is None:
        return f"{label}: no minimum steel evaluated, so flexure governs"
    if as_flex >= as_min:
        return (f"{label}: flexure governs (A_s,flex = {as_flex:.1f} \u2265 A_s,min = {as_min:.1f} mm\u00b2/m)")
    return (f"{label}: minimum governs (A_s,flex = {as_flex:.1f} < A_s,min = {as_min:.1f} mm\u00b2/m, "
            f"so A_s,req = {as_min:.1f} mm\u00b2/m)")



def _bs8110_vc(as_per_m: float, d: float, fcu: float) -> tuple[float, float, float, float]:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²) for a
    1 m strip (b_v = 1000 mm) — the same implementation as struct.rc_slab
    (mirrored here; the pad-footing module carries the same formula).

    * 100·A_s/(b_v·d) is capped at 3;
    * (400/d)^(1/4) is floored at 0.67 — a slab has no shear reinforcement,
      so the 1.0 floor for links providing ≥ 0.4 N/mm² does not apply;
    * for f_cu > 25 the table value is multiplied by (f_cu/25)^(1/3), with
      f_cu taken as at most 40.
    Returns (v_c, 100·A_s/(b_v·d), (400/d)^(1/4) as used, (f_cu/25)^(1/3))."""
    rho100 = min(100.0 * as_per_m / (1000.0 * d), 3.0)
    depth = max((400.0 / d) ** 0.25, 0.67)
    fcu_eff = min(fcu, 40.0)
    enh = (fcu_eff / 25.0) ** (1.0 / 3.0) if fcu_eff > 25.0 else 1.0
    vc = 0.79 * rho100 ** (1.0 / 3.0) * depth / 1.25 * enh
    return vc, rho100, depth, enh


def _bs_vc_detail(as_mm2: float, bv_mm: float, d: float, fcu: float, floor: float, floor_note: str, vc: float) -> str:
    """Phase 1: state every BS 8110-1 Table 3.8 condition — the 100A_s/(b_v d)
    cap of 3, the (400/d)^(1/4) floor, and the f_cu enhancement/cap — with
    the numbers compared and the branch taken, whether it bites or not.
    Text only; the values come from _bs8110_vc, unchanged."""
    rho_raw = 100.0 * as_mm2 / (bv_mm * d)
    rho_bit = (
        f"100A_s/(b_v d) = {rho_raw:.3f} — above the Table 3.8 cap of 3, so 3.000 is used"
        if rho_raw > 3.0
        else f"100A_s/(b_v d) = {rho_raw:.3f} — below the cap of 3, so the cap does not bite"
    )
    depth_raw = (400.0 / d) ** 0.25
    depth_bit = (
        f"(400/d)^(1/4) = {depth_raw:.3f} — below the floor of {floor:g} ({floor_note}), so {floor:g} is used"
        if depth_raw < floor
        else f"(400/d)^(1/4) = {depth_raw:.3f} — above the floor of {floor:g}, so the floor does not bite"
    )
    if fcu > 40.0:
        enh = (40.0 / 25.0) ** (1.0 / 3.0)
        fcu_bit = f"f_cu = {fcu:g} — above 40, so 40 is used for Table 3.8; (f_cu/25)^(1/3) = {enh:.3f}"
    elif fcu > 25.0:
        enh = (fcu / 25.0) ** (1.0 / 3.0)
        fcu_bit = f"(f_cu/25)^(1/3) = {enh:.3f} — f_cu above 25, so the enhancement applies"
    else:
        fcu_bit = f"f_cu = {fcu:g} ≤ 25, so no enhancement — the factor is 1.0"
    return f"{rho_bit}; {depth_bit}; {fcu_bit}; v_c = {vc:.4f} MPa"


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "two-way slab designed by the BS 8110-1:1997 coefficient tables (Tables 3.13/3.14 for moments, Table 3.15 for shear); moments apply to the middle strips only and no redistribution is made",
            "the design load w_Ed is the total design load including the slab self-weight — the module does not add self-weight",
            "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
            "no shear reinforcement in the slab — shear is carried by the concrete alone",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_slab_two_way",
            module_version=VERSION,
            formula_id="slab_twoway_moments",
            standard_citation=standard_citation,
        ),
    }


def run(model: RcSlabTwoWayInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation
    edge = model.edge_condition
    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('lx', "l_x", 'Short span l_x', 'len'),
        ('ly', "l_y", 'Long span l_y', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('dy', "d_y", 'Long-span depth d_y', 'len'),
        ('h', "h", 'Overall depth h', 'len'),
        ('w_Ed', "w_{Ed}", 'Design load w_Ed', 'press2'),
        ('M_sx_sup', "m_{sx,sup}", 'Support moment, short span', 'mompm'),
        ('M_sx_span', "m_{sx,span}", 'Span moment, short span', 'mompm'),
        ('M_sy_sup', "m_{sy,sup}", 'Support moment, long span', 'mompm'),
        ('M_sy_span', "m_{sy,span}", 'Span moment, long span', 'mompm'),
        ('fcu', "f_{cu}", 'Concrete cube strength f_cu', 'stress'),
        ('fy', "f_y", 'Steel yield f_y', 'stress'),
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
            steps.append(_step(_label, _expr, "; ".join(_ps), round(_h13_first[_kind], 3), _unit, _fid, cite, note=_note))
    lx_mm, ly_mm = model.lx, model.ly
    lx_m, ly_m = lx_mm / 1000.0, ly_mm / 1000.0
    ratio = ly_mm / lx_mm
    # ── H1/H2 preamble: resolve the design load and the depths first ────────
    h = model.h
    if model.d_from is not None:
        dd = effective_depth(model.d_from.h, model.d_from.cover, model.d_from.bar_dia, model.d_from.layers)
        steps.append(_step(
            "Effective depth d from the overall depth (BS 8110-1 §3.4.4.3)",
            dd["formula"],
            dd["substituted"] + f" = {dd['d']:.1f} mm"
            + (f"; the long-span steel sits one bar diameter lower, d_y = {dd['d']:.1f} − {model.d_from.bar_dia:g} = {model.dy:.1f} mm" if model.dy is None else ""),
            dd["d"], _MM, "effective_depth", cite,
        ))
        d = dd["d"]
        if h is None:
            h = model.d_from.h
    else:
        d = model.d
    dy = model.dy  # schema defaults dy to d, or d minus one bar diameter
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None and h is not None:
            sw = concrete_self_weight_kn_m2(h)
            sw_label = f"self-weight (25 kN/m³ × {h:g} mm)"
        bu_out = compute_load_buildup(
            bu.components, "BS8110", "kN/m²",
            self_weight=sw, self_weight_label=sw_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        w = bu_out["w_ed"]
    else:
        w = model.w_Ed
    fcu, fy = model.fcu, model.fy

    # ── Design basis: BS 8110 stress block (same as struct.rc_slab) ─────────
    fcd = 0.67 * fcu / 1.5
    fyd = fy / 1.15
    sigma = fcd
    beta = 0.9
    xd_lim = 0.5  # §3.4.4.4: x ≤ d/2 (K′ = 0.156)
    k_bal = sigma / fcu * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
    steps.append(_step(
        "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
        r"\sigma = \dfrac{0.67\,f_{cu}}{\gamma_m},\quad \gamma_m = 1.50",
        f"σ = 0.67·{fcu:g}/1.50 = {fcd:.3f} {_MPA}",
        round(fcd, 3), _MPA, "bs8110_fcd", cite,
    ))
    steps.append(_step(
        "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
        r"f_{yd} = \dfrac{f_y}{\gamma_m},\quad \gamma_m = 1.15",
        f"f_yd = {fy:g}/1.15 = {fyd:.3f} {_MPA}  (0.87 f_y)",
        round(fyd, 3), _MPA, "bs8110_fyd", cite,
    ))

    moments_direct = model.M_sx_sup is not None
    if moments_direct:
        # H11 — the four design moments given directly: no coefficients, no
        # load, so no shear demand follows from them.
        m_sx_sup, m_sx_span = model.M_sx_sup, model.M_sx_span
        m_sy_sup, m_sy_span = model.M_sy_sup, model.M_sy_span
        m_gov = max(m_sx_sup, m_sx_span, m_sy_sup, m_sy_span)
        table = "given directly"
        steps.append(_step(
            "Design moments per unit width (given directly)",
            r"m_{sx,sup},\ m_{sx,span},\ m_{sy,sup},\ m_{sy,span} = \text{given}",
            f"m_sx,sup = {m_sx_sup:.3f}, m_sx,span = {m_sx_span:.3f}, "
            f"m_sy,sup = {m_sy_sup:.3f}, m_sy,span = {m_sy_span:.3f} {_KNM_M} "
            f"(middle strips only, §3.5.3.5; no redistribution) — the moments the question gives, used directly for the steel",
            round(m_gov, 3), _KNM_M, "slab_twoway_moments", cite,
            note="The Table 3.13/3.14 coefficient step is skipped — the moments were given, not derived from a load.",
        ))
        limitations.append(
            "shear not checked — the design load w_Ed was not given, only the moments, so the Table 3.15 shear demand cannot be formed; give w_Ed (or the component loads) to check it"
        )
    else:
        # ── Coefficients from the verified table ──────────────────────────────────
        if edge == "simply_supported":
            a_sx = _interp(_TABLE_313[0], ratio)
            a_sy = _interp(_TABLE_313[1], ratio)
            b_sx_neg = b_sy_neg = None
            b_sx_pos, b_sy_pos = a_sx, a_sy
            table = "Table 3.13"
            steps.append(_step(
                "Moment coefficients (BS 8110-1 Table 3.13, §3.5.3.3)",
                r"m_{sx} = \alpha_{sx}\,n\,l_x^{2},\quad m_{sy} = \alpha_{sy}\,n\,l_x^{2}",
                f"simply supported on four sides, ly/lx = {ly_mm:g}/{lx_mm:g} = {ratio:.3f} → "
                f"α_sx = {a_sx:.4f}, α_sy = {a_sy:.4f} (linearly interpolated between the tabulated ratios; "
                f"corners free to lift, no torsion provision — no support moments)",
                round(ratio, 3), None, "slab_twoway_moments", cite,
            ))
        else:
            neg, pos, sy_neg, sy_pos = _TABLE_314[edge]
            b_sx_neg = _interp(neg, ratio) if neg is not None else None
            b_sx_pos = _interp(pos, ratio)
            b_sy_neg, b_sy_pos = sy_neg, sy_pos
            table = "Table 3.14"
            neg_txt = f"β_sx,neg = {b_sx_neg:.4f}" if b_sx_neg is not None else "β_sx,neg — (no continuous edge in the short-span direction)"
            neg_y_txt = f"β_sy,neg = {b_sy_neg:.4f}" if b_sy_neg is not None else "β_sy,neg — (no continuous edge in the long-span direction)"
            steps.append(_step(
                "Moment coefficients (BS 8110-1 Table 3.14, §3.5.3.4)",
                r"m_{sx} = \beta_{sx}\,n\,l_x^{2},\quad m_{sy} = \beta_{sy}\,n\,l_x^{2}",
                f"{_EDGE_LABEL[edge]}, ly/lx = {ly_mm:g}/{lx_mm:g} = {ratio:.3f} → "
                f"{neg_txt}; β_sx,pos = {b_sx_pos:.4f}; {neg_y_txt}; β_sy,pos = {b_sy_pos:.4f} "
                f"(linearly interpolated between the tabulated ratios; corners prevented from lifting, provision for torsion)",
                round(b_sx_neg if b_sx_neg is not None else b_sx_pos, 4), None, "slab_twoway_moments", cite,
            ))

        # ── Design moments per unit width ─────────────────────────────────────────
        n_lx2 = w * lx_m ** 2
        m_sx_sup = b_sx_neg * n_lx2 if b_sx_neg is not None else 0.0
        m_sx_span = b_sx_pos * n_lx2
        m_sy_sup = b_sy_neg * n_lx2 if b_sy_neg is not None else 0.0
        m_sy_span = b_sy_pos * n_lx2
        m_gov = max(m_sx_sup, m_sx_span, m_sy_sup, m_sy_span)
        steps.append(_step(
            "Design moments per unit width (BS 8110-1 §3.5.3.4, eqs 14–15)",
            r"m_{sx} = \beta_{sx}\,n\,l_x^{2},\quad m_{sy} = \beta_{sy}\,n\,l_x^{2}",
            f"n·l_x² = {w:g}·{lx_m:g}² = {n_lx2:.3f} kN·m/m:  "
            f"m_sx,sup = {m_sx_sup:.3f}, m_sx,span = {m_sx_span:.3f}, "
            f"m_sy,sup = {m_sy_sup:.3f}, m_sy,span = {m_sy_span:.3f} {_KNM_M} "
            f"(middle strips only, §3.5.3.5; no redistribution)",
            round(m_gov, 3), _KNM_M, "slab_twoway_moments", cite,
        ))

    def flex_steel(m_knm: float, d_try: float):
        """Required main steel per metre for moment ``m_knm`` (kN·m/m) at
        effective depth ``d_try``. Returns (As, x, z, K) or (None, reason)
        when the section is over-reinforced (K > K′)."""
        M = m_knm * 1.0e6  # N·mm per m strip
        bw = 1000.0
        K = M / (bw * d_try * d_try * fcu)
        if K > k_bal:
            return None, (
                f"K = {K:.4f} exceeds the balanced limit K′ = {k_bal:.4f} "
                "(BS 8110-1 §3.4.4.4) — a slab is not doubly reinforced; "
                "deepen the slab (increase d)"
            )
        disc = d_try * d_try - 2.0 * M / (sigma * bw)
        a0 = d_try - math.sqrt(disc)
        z_unc = d_try - a0 / 2.0
        z = min(z_unc, 0.95 * d_try)
        As = M / (fyd * z)
        a = As * fyd / (sigma * bw)
        x = a / beta
        return (As, x, z, K, z_unc), None

    # Flexure steel for each of the four moments (0.0 where there is no
    # support moment — no top steel is required by flexure there).
    moments = [
        ("x-sup", m_sx_sup, d), ("x-span", m_sx_span, d),
        ("y-sup", m_sy_sup, dy), ("y-span", m_sy_span, dy),
    ]
    flex: dict[str, tuple[float, float, float, float] | None] = {}
    for name, m, d_try in moments:
        if m <= 0:
            flex[name] = (0.0, 0.0, d_try, 0.0, d_try)
            continue
        out, reason = flex_steel(m, d_try)
        if out is None:
            limitations.append(reason + f" — {name} moment {m:.3f} kN·m/m at d = {d_try:g} mm")
            checks.assert_true("section_adequate", False, reason)
            return _fail(model, steps, checks, limitations, cite)
        flex[name] = out
    as_flex_gov = max(v[0] for v in flex.values())
    # Ductility: the largest x/d over the four moments, each at its own depth.
    xd_max = max(
        flex["x-sup"][1] / d, flex["x-span"][1] / d,
        flex["y-sup"][1] / dy, flex["y-span"][1] / dy,
    )
    checks.assert_true("section_ductile", xd_max <= xd_lim,
                       f"x/d = {xd_max:.4f} must not exceed {xd_lim:g}")
    moments_by_name = {n: (mm, dd) for n, mm, dd in moments}

    def steel_txt(key: str, label: str) -> str:
        """Substituted-line fragment for one moment's steel; a zero moment
        (no continuous edge in that direction) needs no steel and shows no
        lever arm rather than a meaningless z."""
        m, d_try = moments_by_name[key]
        as_v, _x, z, k, z_unc = flex[key]
        if m <= 0:
            return f"{label}: no support moment — no top steel required by flexure, so no lever-arm or K check applies"
        return (f"{label}: K = {k:.4f} → A_s = {as_v:.1f} {_MM2M} (z = {z:.1f} mm);  "
                f"{_cap_note(z_unc, z, d_try)}; {_k_note(k, k_bal)}; "
                f"x/d = {_x / d_try:.4f} ≤ {xd_lim:g}, so ductile")
    steps.append(_step(
        "Required steel per moment (flexure, BS 8110-1 §3.4.4.4)",
        r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
        f"{steel_txt('x-sup', 'x-support')};  "
        f"{steel_txt('x-span', 'x-span')};  "
        f"{steel_txt('y-sup', 'y-support')} (d_y = {dy:g} mm);  "
        f"{steel_txt('y-span', 'y-span')} (d_y = {dy:g} mm);  "
        f"governing x/d = {xd_max:.4f} ≤ {xd_lim:g}, so ductile — singly reinforced stands",
        round(as_flex_gov, 1), _MM2M, "slab_twoway_steel", cite,
    ))

    # ── Minimum main steel per direction (BS 8110-1 Table 3.25) ──────────────
    as_min = None
    if h is None:
        limitations.append(
            "BS 8110 minimum steel (Table 3.25) not evaluated — it is on the gross area "
            "A_c = b·h and the overall depth h was not supplied; supply h to enable it"
        )
        steps.append(_step(
            "Minimum main steel (BS 8110-1 Table 3.25)",
            r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
            "A_s,min not evaluated — overall depth h not supplied",
            0.0, _MM2M, "bs8110_min_steel", cite,
        ))
    else:
        pct = 0.0024 if fy == 250 else 0.0013 if fy == 460 else None
        if pct is None:
            limitations.append(
                "BS 8110 minimum steel not evaluated — Table 3.25 gives minima only for "
                f"f_y = 250 and 460 N/mm² (supplied f_y = {fy:g})"
            )
            steps.append(_step(
                "Minimum main steel (BS 8110-1 Table 3.25)",
                r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                f"A_s,min not evaluated (f_y = {fy:g} not tabulated in Table 3.25)",
                0.0, _MM2M, "bs8110_min_steel", cite,
            ))
        else:
            as_min = pct * 1000.0 * h
            steps.append(_step(
                "Minimum main steel (BS 8110-1 Table 3.25)",
                r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                f"p = {pct * 100:.2f}% (f_y = {fy:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min:.1f} {_MM2M} (each direction)",
                round(as_min, 1), _MM2M, "bs8110_min_steel", cite,
            ))

    as_x_req = max(flex["x-sup"][0], flex["x-span"][0], as_min if as_min is not None else 0.0)
    as_y_req = max(flex["y-sup"][0], flex["y-span"][0], as_min if as_min is not None else 0.0)
    if as_min is not None:
        checks.assert_true("minimum_reinforcement", True,
                           f"A_s,req = {max(as_x_req, as_y_req):.1f} mm²/m meets A_s,min = {as_min:.1f} mm²/m")
    steps.append(_step(
        "Required steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        _gov_dir(max(flex["x-sup"][0], flex["x-span"][0]), as_min, "x-direction")
        + ";  " + _gov_dir(max(flex["y-sup"][0], flex["y-span"][0]), as_min, "y-direction"),
        round(max(as_x_req, as_y_req), 1), _MM2M, "rc_min_steel", cite,
    ))

    # ── Shear (BS 8110-1 Table 3.15, §3.5.3.7) — restrained panels only ───────
    v_ed = v_rd = 0.0
    u_shear = 0.0
    if edge == "simply_supported":
        limitations.append(
            "shear not evaluated — Table 3.15 covers restrained panels (corners "
            "held down, provision for torsion) only; a simply-supported panel "
            "with corners free to lift has no Table 3.15 row"
        )
        steps.append(_step(
            "Shear — not evaluated (BS 8110-1 Table 3.15)",
            r"V = \beta_v\,n\,l_x",
            "no shear check — Table 3.15 covers restrained panels only; the simply-supported panel (Table 3.13) has no shear coefficients",
            0.0, _KN_M, "slab_twoway_shear", cite,
        ))
    elif moments_direct:
        # H11 — the Table 3.15 shear demand needs the load w; the moments
        # alone cannot form it (limitation already stated with the moments).
        steps.append(_step(
            "Shear — not evaluated (BS 8110-1 Table 3.15)",
            r"V = \beta_v\,n\,l_x",
            "no shear check — the design load w_Ed was not given, only the moments, so the Table 3.15 shear demand cannot be formed",
            0.0, _KN_M, "slab_twoway_shear", cite,
        ))
    else:
        vx_cont, vx_disc, vy_cont, vy_disc = _TABLE_315[edge]
        vx_vals = []
        if vx_cont is not None:
            vx_vals.append(("continuous edge", _interp(vx_cont, ratio)))
        if vx_disc is not None:
            vx_vals.append(("discontinuous edge", _interp(vx_disc, ratio)))
        bvx_src, bvx = max(vx_vals, key=lambda t: t[1])
        vy_vals = []
        if vy_cont is not None:
            vy_vals.append(("continuous edge", vy_cont))
        if vy_disc is not None:
            vy_vals.append(("discontinuous edge", vy_disc))
        bvy_src, bvy = max(vy_vals, key=lambda t: t[1])
        v_sx = bvx * w * lx_m
        v_sy = bvy * w * lx_m
        vc_x, rho100_x, depth_x, enh_x = _bs8110_vc(as_x_req, d, fcu)
        vc_y, rho100_y, depth_y, enh_y = _bs8110_vc(as_y_req, dy, fcu)
        v_rd_x = vc_x * d  # kN/m (v_c MPa × 1000 mm × d mm / 1000)
        v_rd_y = vc_y * dy
        u_shear = max(v_sx / v_rd_x, v_sy / v_rd_y)
        if v_sx / v_rd_x >= v_sy / v_rd_y:
            v_ed, v_rd = v_sx, v_rd_x
            gov_dir = "x (short span)"
        else:
            v_ed, v_rd = v_sy, v_rd_y
            gov_dir = "y (long span)"
        steps.append(_step(
            "Shear (BS 8110-1 Table 3.15, §3.5.3.7)",
            r"V_{sx} = \beta_{vx}\,n\,l_x,\quad V_{sy} = \beta_{vy}\,n\,l_x,\quad V_{Rd} = v_c\,b\,d",
            f"β_vx = {bvx:.2f} (the {bvx_src} value governs), β_vy = {bvy:.2f} (the {bvy_src} value governs) → "
            f"V_sx = {v_sx:.1f} kN/m, V_sy = {v_sy:.1f} kN/m;  "
            f"x-direction: {_bs_vc_detail(as_x_req, 1000.0, d, fcu, 0.67, 'the slab has no shear reinforcement', vc_x)} → V_Rd,x = {v_rd_x:.1f} kN/m;  "
            f"y-direction: {_bs_vc_detail(as_y_req, 1000.0, dy, fcu, 0.67, 'the slab has no shear reinforcement', vc_y)} → V_Rd,y = {v_rd_y:.1f} kN/m;  "
            f"governing: {gov_dir} (shear taken at the support — conservative, no deduction for the load within d of the support)",
            round(v_ed, 1), _KN_M, "slab_twoway_shear", cite,
        ))
        checks.assert_true("shear_adequate", v_ed <= v_rd,
                           f"shear V_Ed = {v_ed:.1f} kN/m must not exceed V_Rd = {v_rd:.1f} kN/m")

    # ── Required depth for flexure ────────────────────────────────────────────
    d_req_flex = math.sqrt(m_gov * 1.0e6 / (k_bal * 1000.0 * fcu))

    # ── Deflection (§3.5.7, Tables 3.9/3.10 — ratio on the SHORTER span) ──────
    # The moment that governs deflection is the short-span span moment; the
    # basic ratio is 20 where NO edge is continuous (the simply-supported
    # panel, and the four-edges-discontinuous restrained panel, which has
    # no moment restraint anywhere) and 26 where ANY edge is continuous
    # (Table 3.9 — the standard does not tabulate two-way panels by edge
    # condition, so this mapping is the module's stated rule; it matches
    # Brooker worked example 3, which uses 26 for a two-adjacent-edges
    # panel).
    has_continuous = edge not in ("simply_supported", "four_edges_discontinuous")
    basic = 26.0 if has_continuous else 20.0
    m_defl = m_sx_span

    def flex_steel_at(d_try: float):
        """Flexure steel (mm²/m) for the deflection-governing moment at a
        trial depth, or None when the section is over-reinforced there."""
        out, _reason = flex_steel(m_defl, d_try)
        return None if out is None else out[0]

    ld_actual = lx_mm / d
    ld_allow = None
    d_req_defl = None

    def mf_at(d_try: float):
        as_f = flex_steel_at(d_try)
        if as_f is None:
            return None
        as_p = max(as_f, as_min) if as_min is not None else as_f
        f_s = (5.0 / 8.0) * fy * as_f / as_p
        mbd2 = m_defl * 1.0e6 / (1000.0 * d_try * d_try)
        return min(0.55 + (477.0 - f_s) / (120.0 * (0.9 + mbd2)), 2.0), f_s, mbd2

    got = mf_at(d)
    if got is None:
        limitations.append("deflection not evaluated — the section is over-reinforced at this depth")
    else:
        mf, f_s, mbd2 = got
        ld_allow = basic * mf
        steps.append(_step(
            "Deflection — span/effective-depth ratio (BS 8110-1 §3.5.7, Tables 3.9/3.10)",
            r"\dfrac{l_x}{d} \le \text{basic} \times MF,\quad MF = 0.55 + \dfrac{477 - f_s}{120\,(0.9 + M/bd^{2})} \le 2.0",
            f"basic ratio = {basic:g} ({'continuous edge present' if has_continuous else 'no continuous edge'}); "
            f"f_s = (5/8)·{fy:g}·(A_s,req/A_s,prov) = {f_s:.1f} MPa; "
            f"M/bd² = {mbd2:.4f} N/mm² → MF = {mf:.4f} → allowable l_x/d = {ld_allow:.2f} vs actual {ld_actual:.2f} (ratio on the shorter span, §3.5.7)",
            round(ld_allow, 2), None, "slab_twoway_deflection", cite,
        ))
        checks.assert_true("deflection_adequate", ld_actual <= ld_allow,
                           f"span/effective-depth l_x/d = {ld_actual:.2f} must not exceed {ld_allow:.2f}")

        def _g(d_try: float) -> float:
            got_t = mf_at(d_try)
            if got_t is None:
                return float("inf")
            return lx_mm / d_try - basic * got_t[0]

        if _g(d_req_flex) <= 0:
            d_req_defl = d_req_flex  # deflection does not govern
        else:
            lo, hi = d_req_flex, max(2.0 * d_req_flex, lx_mm / basic)
            while _g(hi) > 0 and hi < 10.0 * lx_mm:
                hi *= 2.0
            if _g(hi) > 0:
                limitations.append("required depth for deflection could not be bracketed — reported d_req is the flexure depth only")
                d_req_defl = None
            else:
                for _ in range(60):
                    mid = 0.5 * (lo + hi)
                    if _g(mid) > 0:
                        lo = mid
                    else:
                        hi = mid
                    if hi - lo < 0.01:
                        break
                d_req_defl = 0.5 * (lo + hi)

    # ── Required effective depth ──────────────────────────────────────────────
    d_req = d_req_flex
    if d_req_defl is not None:
        d_req = max(d_req, d_req_defl)
    steps.append(_step(
        "Required effective depth",
        r"d_{req} = \max(d_{req,flex},\, d_{req,defl})",
        f"d_req,flex = {d_req_flex:.1f} mm"
        + (f"; d_req,defl = {d_req_defl:.1f} mm" if d_req_defl is not None else "; deflection depth not evaluated")
        + f" → d_req = {d_req:.1f} mm vs d = {d:g} mm",
        round(d_req, 1), _MM, "slab_twoway_d_req", cite,
    ))

    # ── Governing utilisation ─────────────────────────────────────────────────
    utils = {}
    if edge != "simply_supported" and not moments_direct:
        utils["shear"] = u_shear
    if ld_allow is not None:
        utils["deflection"] = ld_actual / ld_allow
    k_max = max(v[3] for v in flex.values())
    utils["flexure (K/K′)"] = k_max / k_bal
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{V_{Ed}}{V_{Rd}},\ \dfrac{l_x/d}{(l_x/d)_{allow}},\ \dfrac{K}{K'}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})",
        round(utilisation, 3), None, "slab_twoway_moments", cite,
    ))

    # ── Slab-panel plot ──────────────────────────────────────────────────────
    # Plan of the panel l_x × l_y: edge condition, the four middle-strip
    # moments (support hogging at the continuous edges, span sagging at
    # midspan, in both directions — a zero support moment means no
    # continuous edge in that direction, so no support callout is drawn
    # there), the governing steel per direction, shear and required depth.
    # The middle strip is the central 3/4 of the width each way (§3.5.3.5,
    # as the assumptions state); edge strips are the outer 1/8 each side.
    # Every value is one this run already computed.
    plot = {
        "kind": "slab_twoway",
        "code": "BS8110",
        "edge": edge,
        "lx": round(lx_mm, 1),
        "ly": round(ly_mm, 1),
        "d": d,
        "dy": dy,
        "h": h,
        "unit": _MM,
        "M_sx_sup": round(m_sx_sup, 3),
        "M_sx_span": round(m_sx_span, 3),
        "M_sy_sup": round(m_sy_sup, 3),
        "M_sy_span": round(m_sy_span, 3),
        "A_sx_req": round(as_x_req, 1),
        "A_sy_req": round(as_y_req, 1),
        "V_Ed": round(v_ed, 1),
        "V_Rd": round(v_rd, 1),
        "d_req": round(d_req, 1),
        "utilisation": round(utilisation, 3),
    }

    # ── H3: propose the bar spacing for the governing steel in each direction ─
    prop_x = propose_bar_spacing(as_x_req)
    prop_y = propose_bar_spacing(as_y_req)
    steps.append(_step(
        "Proposed reinforcement (BS 4449 Table 7 bar areas)",
        r"A_{s,prov} = \dfrac{1000}{s}\,A_b \ge A_{s,req}",
        f"short direction A_sx,req {as_x_req:.1f} mm²/m → {prop_x['label']} = {prop_x['as_prov']:.1f} mm²/m; "
        f"long direction A_sy,req {as_y_req:.1f} mm²/m → {prop_y['label']} = {prop_y['as_prov']:.1f} mm²/m. "
        "A proposal — the student may choose any arrangement giving at least the required area.",
        None, None, "bar_area", cite,
    ))

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "M_sx_sup", "symbol": "m_{sx,sup}", "value": round(m_sx_sup, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "M_sx_span", "symbol": "m_{sx,span}", "value": round(m_sx_span, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "M_sy_sup", "symbol": "m_{sy,sup}", "value": round(m_sy_sup, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "M_sy_span", "symbol": "m_{sy,span}", "value": round(m_sy_span, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "A_sx_req", "symbol": "A_{sx}", "value": round(as_x_req, 1), "unit": _MM2M, "classification": "result"},
        {"key": "A_sy_req", "symbol": "A_{sy}", "value": round(as_y_req, 1), "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(v_ed, 1), "unit": _KN_M, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}", "value": round(v_rd, 1), "unit": _KN_M, "classification": "result"},
        {"key": "d_req", "symbol": "d_{req}", "value": round(d_req, 1), "unit": _MM, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": "BS 8110-1", "unit": "", "role": "given"})
    parameters.append({"symbol": "panel", "name": "Edge condition", "value": _EDGE_LABEL[edge], "unit": "", "role": "given"})
    parameters.append({"symbol": "l_x", "name": "Effective span, short direction", "value": f"{lx_mm:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "l_y", "name": "Effective span, long direction", "value": f"{ly_mm:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "l_y/l_x", "name": "Span ratio", "value": f"{ratio:.3f}", "unit": "", "role": "derived"})
    if w is not None:
        parameters.append({"symbol": "n", "name": "Total design load (incl. self-weight)", "value": f"{w:g}", "unit": "kN/m²", "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth (short-span steel)", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if dy != d:
        parameters.append({"symbol": "d_y", "name": "Effective depth (long-span steel)", "value": f"{dy:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "m_{sx,sup}", "name": "Design support moment, short span (hogging)", "value": f"{m_sx_sup:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "m_{sx,span}", "name": "Design span moment, short span (sagging)", "value": f"{m_sx_span:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "m_{sy,sup}", "name": "Design support moment, long span (hogging)", "value": f"{m_sy_sup:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "m_{sy,span}", "name": "Design span moment, long span (sagging)", "value": f"{m_sy_span:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "A_{sx,sup}", "name": "Required top steel, short span (flexure)", "value": f"{flex['x-sup'][0]:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{sx,span}", "name": "Required bottom steel, short span (flexure)", "value": f"{flex['x-span'][0]:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{sy,sup}", "name": "Required top steel, long span (flexure)", "value": f"{flex['y-sup'][0]:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{sy,span}", "name": "Required bottom steel, long span (flexure)", "value": f"{flex['y-span'][0]:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{sx}", "name": "Required steel, short direction (governing)", "value": f"{as_x_req:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{sy}", "name": "Required steel, long direction (governing)", "value": f"{as_y_req:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "f_{cu}", "name": "Concrete cube strength", "value": f"{fcu:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "f_y", "name": "Steel yield strength", "value": f"{fy:g}", "unit": _MPA, "role": "given"})
    if edge != "simply_supported" and not moments_direct:
        parameters.append({"symbol": "V_{Ed}", "name": "Design shear (per metre, governing)", "value": f"{v_ed:.1f}", "unit": _KN_M, "role": "derived"})
    parameters.append({"symbol": "d_{req}", "name": "Required effective depth (flexure + deflection)", "value": f"{d_req:.1f}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        ("the four design moments were given directly — no Table 3.13/3.14 coefficients were used"
         if moments_direct
         else f"two-way slab by the BS 8110-1:1997 coefficient tables ({table} for moments"
        + (", Table 3.15 for shear" if edge != "simply_supported" and not moments_direct else "")
        + "); coefficients linearly interpolated between the tabulated ly/lx ratios"),
        ("the design load w_Ed was not given — the moments were given directly"
         if moments_direct
         else "the design load w_Ed is the total design load including the slab self-weight — the module does not add self-weight"),
        "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane",
        "moments apply to the middle strips only (§3.5.3.5: middle strip 3/4 of the width, each edge strip 1/8) and no redistribution is made",
        "no shear reinforcement in the slab — shear is carried by the concrete alone",
        ("shear is checked at the support (conservative — no deduction for the load within d of the support)"
         if edge != "simply_supported" and not moments_direct
         else "shear is not checked in this run — the load w_Ed was not given (see limitations)"),
        "rectangular panel supported on four sides under a uniformly distributed load; "
        + ("corners free to lift, no torsion provision (Table 3.13)" if edge == "simply_supported" else "corners prevented from lifting, provision for torsion (Table 3.14)"),
        "for continuous panels, the §3.5.3.5 conditions are assumed: loads on adjacent panels approximately the same, and adjacent spans approximately the same",
    ]
    if dy == d:
        assumptions.append(
            "the long-span steel is sized at the same effective depth d as the short-span steel — "
            "in a real slab the inner-layer bars sit one bar diameter lower, so supply dy (the inner-layer depth) "
            "when the long direction governs"
        )
    limitations.extend([
        "EC2 two-way design is outside this module (EN 1992-1-1 has no coefficient table for two-way slabs); the ACI 318 Direct Design Method (§8.10) lives in the sibling struct.rc_slab_ddm",
        "§3.5.3.6 adjustment of support moments where adjacent panels have unequal conditions is not applied",
        "torsion reinforcement (§3.5.3.5 rules 5–7) is not computed — provide it at corners as the rules require (full at a corner simply supported on both meeting edges, half at a corner continuous over one edge only, none where continuous over both)",
        "edge-strip steel beyond the Table 3.25 minimum is not computed",
        "pattern loading, holes/openings, concentrated loads, prestressing and moment redistribution are outside this module",
    ])

    status = "ok" if checks.all_passed else "anomaly"
    # H13 — parameters converted from an alternate unit are "derived", not "given".
    for _p in parameters:
        if _p.get("symbol") in _h13_converted:
            _p["role"] = "derived"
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
            module_key="struct.rc_slab_two_way",
            module_version=VERSION,
            formula_id="slab_twoway_moments",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_slab_two_way",
        version=VERSION,
        domain="structural",
        schema=RcSlabTwoWayInput,
        fn=run,
        output_keys=["M_sx_sup", "M_sx_span", "M_sy_sup", "M_sy_span", "A_sx_req", "A_sy_req", "V_Ed", "V_Rd", "d_req", "utilisation"],
        formula_ids=[
            "bs8110_fcd",
            "bs8110_fyd",
            "slab_twoway_moments",
            "slab_twoway_steel",
            "bs8110_min_steel",
            "slab_twoway_shear",
            "bs8110_vc",
            "slab_twoway_deflection",
            "slab_twoway_d_req",
        ],
    )
)
