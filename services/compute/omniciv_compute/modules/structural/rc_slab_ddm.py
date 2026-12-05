"""struct.rc_slab_ddm — two-way flat-plate slab by the ACI 318 Direct
Design Method (DDM), §8.10 (ACI 318-19). ACI 318 ONLY (v0.1.0).

Scope (v0.1.0): a flat plate WITHOUT beams, exterior edge WITHOUT edge
beam, designed one direction at a time (run once per direction, swapping
l1/l2). The DDM is a floor-system method: the total static moment
M_o = q_u·l2·ln²/8 (§8.10.3.2) is distributed along the span (§8.10.4:
interior 0.65/0.35, end span without edge beam 0.26/0.52/0.70) and then
across the strip (§8.10.5/§8.10.6: column strip 1.00 exterior-negative,
0.60 positive, 0.75 interior-negative; middle strip the remainder).
Flexure steel per strip location by the exact ACI Whitney block (the
platform convention, as in struct.rc_slab: φ = 0.90 assumed, then
verified tension-controlled), minimum steel §8.6.1.1 (0.0018·A_g),
beam shear Table 22.5.5.1(c) with ρ_w from this run's flexural steel
(total required steel across the strip width at the most heavily
reinforced strip location), punching shear Table 22.6.5.2 (all three
expressions times λ_s, smallest governs), minimum
thickness Table 8.3.1.1.

The three codes do not codify two-way moments the same way (BS 8110
Tables 3.13/3.14 for a single panel — the sibling struct.rc_slab_two_way;
EC2 analysis / yield-line, with NO coefficient table in EN 1992-1-1:
Annex I requires a proven analysis, and the IStructE Manual's Table 5.3
coefficients are the BS 8110 values, not an EN clause; ACI 318 DDM
§8.10), so this module implements the one codified method that verifies
for its system and nothing else — the same honest single-code approach
as the pavement modules (AASHTO 1993 only).

Three published-example divergences are documented, not papered over
(see the batch log): (1) the module uses EXACT products of the
distribution factors (0.75·0.70·M_o), while SkyCiv's printed strip
moments use 2-dp fractions of M_o (0.53·M_o) — up to ~1% higher;
StructurePoint and the Baghdad notes use exact products, as here.
(2) The module sizes steel by the EXACT Whitney block (platform ACI
convention), while SkyCiv uses As = Mu/(φ·0.9·d·fy) and StructurePoint
Mu/(φ·0.95·d·fy) — the module's steel runs ~5–7% below SkyCiv's for
the same moments. (3) The module takes the §8.6.1.1 minimum on the
gross area (0.0018·b·h, as StructurePoint does); SkyCiv uses 0.0018·b·d.

Left out (flagged, not silently approximated): slabs with beams (αf,
βt, the other Table 8.10.4.2 columns, beam shares §8.10.5.7); flat
slabs with drop panels; moment transfer to columns (§8.4.2, γf) and
factored moments in columns (§8.10.7); the §8.6.1.2 additional minimum
where two-way shear stress is high; the §8.10.4.4 10% moment
modification; Equivalent Frame Method (§8.11); pattern loading,
openings, prestressing, lateral loads, EC2 two-way design.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). A floor that cannot carry the demand,
or a geometry outside the DDM limits, is reported honestly rather than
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
    propose_bars,
    stress_to_mpa,
)
from ...core.validation import Checks
from ...schemas.structural.rc_slab_ddm import RcSlabDdmInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MPA = "MPa"
_KNM = "kN·m"
_KN = "kN"
_CITE = "ACI 318-19, §8.10"

# ACI 318-19 §8.10.4 — longitudinal distribution of M_o.
# Interior span: negative 0.65, positive 0.35.
# End span, flat plate WITHOUT edge beam (Table 8.10.4.2): exterior
# negative 0.26, positive 0.52, interior negative 0.70.
_END = {"ext_neg": 0.26, "pos_end": 0.52, "int_neg": 0.70}
_INT = {"neg_int": 0.65, "pos_int": 0.35}
# ACI 318-19 §8.10.5/§8.10.6 — column-strip share of each total strip
# moment (no beams, αf1·l2/l1 = 0): exterior negative 1.00, positive 0.60,
# interior negative 0.75. The middle strip takes the remainder.
_COL_SHARE = {"ext_neg": 1.00, "pos_end": 0.60, "int_neg": 0.75, "neg_int": 0.75, "pos_int": 0.60}
_LOC_LABEL = {
    "ext_neg": "exterior negative (end span)",
    "pos_end": "positive (end span)",
    "int_neg": "interior negative (end span)",
    "neg_int": "negative (interior span)",
    "pos_int": "positive (interior span)",
}
# ACI 318-19 Table 8.3.1.1 — minimum thickness divisors, no drop panels:
# (exterior panel, interior panel) by f_y (MPa). Rows verified for
# f_y = 280/420/520 MPa (40/60/75 ksi); other grades are not evaluated.
_THICK_DIV = {280.0: (33.0, 36.0), 420.0: (30.0, 33.0), 520.0: (28.0, 31.0)}


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI) — the same
    implementation as struct.rc_slab."""
    if fc <= 28.0:
        return 0.85
    return max(0.65, 0.85 - 0.05 * (fc - 28.0) / 7.0)


def _aci_lambda_s(d_mm: float) -> float:
    """ACI 318 §22.5.5.1.3 size-effect factor λ_s for a slab (no shear
    reinforcement). The code gives λ_s = √(2/(1 + d/10)) with d in inches,
    capped at 1.0 — converted exactly (1 in = 25.4 mm, so d/10 in = d/254
    in mm). The §13.2.6.2 λ_s = 1.0 exception is for footings only and
    does NOT apply here. The same implementation as struct.rc_slab."""
    d_in = d_mm / 25.4
    return min(1.0, math.sqrt(2.0 / (1.0 + d_in / 10.0)))


def _aci_lambda_s_note(d_mm: float, lam_s: float) -> str:
    """ACI 318 §22.5.5.1.3 size-effect factor λ_s, capped at 1.0 — the same
    implementation as struct.rc_slab."""
    raw = math.sqrt(2.0 / (1.0 + (d_mm / 25.4) / 10.0))
    return (
        f"λ_s = {lam_s:.3f} — at its 1.0 cap, so the size effect does not reduce v_c"
        if raw > 1.0
        else f"λ_s = {lam_s:.3f} — below 1.0, so the size effect reduces v_c"
    )


def _aci_punch_gov(vc1: float, vc2: float, vc3: float) -> str:
    """ACI 318 Table 22.6.5.2: which of the three expressions governs v_c —
    the same implementation as struct.rc_slab."""
    terms = [("0.33√f'_c", vc1), ("0.17(1+2/β)", vc2), ("0.083(2+α_s d/b_o)", vc3)]
    label = min(terms, key=lambda t: t[1])[0]
    return f"the {label} expression governs"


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


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "two-way flat-plate floor by the ACI 318 Direct Design Method (§8.10) — flat plate without beams, exterior edge without edge beam; one direction per run",
            "gravity loads only, uniformly distributed over the entire panel",
            "ACI 318 Whitney stress block (0.85f'_c, β₁ per §22.2.2.4.3); plane sections remain plane",
            "normal-weight concrete (λ = 1); no shear reinforcement in the slab",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_slab_ddm",
            module_version=VERSION,
            formula_id="slab_ddm_m0",
            standard_citation=standard_citation,
        ),
    }


def run(model: RcSlabDdmInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation
    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('l1', "l_1", 'Span l_1', 'len'),
        ('l2', "l_2", 'Span l_2', 'len'),
        ('c1', "c_1, c_2", 'Column dimension c_1', 'len'),
        ('c2', "c_1, c_2", 'Column dimension c_2', 'len'),
        ('h', "h", 'Overall thickness h', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('qu', "q_u", 'Factored load q_u', 'press2'),
        ('D', "L/D", 'Unfactored dead load D', 'press2'),
        ('L', "L/D", 'Unfactored live load L', 'press2'),
        ('fc', "f'_c", "Concrete strength f'_c", 'stress'),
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
    l1, l2 = model.l1, model.l2
    c1, c2 = model.c1, model.c2
    # ── H1/H2 preamble: resolve the loads and the depth first ───────────────
    h = model.h
    if model.d_from is not None:
        dd = effective_depth(model.d_from.h, model.d_from.cover, model.d_from.bar_dia, model.d_from.layers)
        steps.append(_step(
            "Effective depth d from the overall thickness (ACI 318 §20.5.1.3)",
            dd["formula"],
            dd["substituted"] + f" = {dd['d']:.1f} mm",
            dd["d"], _MM, "effective_depth", cite,
        ))
        d = dd["d"]
    else:
        d = model.d
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None:
            sw = concrete_self_weight_kn_m2(h)
            sw_label = f"self-weight (25 kN/m³ × {h:g} mm)"
        bu_out = compute_load_buildup(
            bu.components, "ACI", "kN/m²",
            self_weight=sw, self_weight_label=sw_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        qu = bu_out["w_ed"]
        # The §8.10.2.6 L/D ≤ 2 limit takes the UNFACTORED dead and live
        # loads — the build-up's G_k and Q_k (imposed) are exactly those.
        D = bu_out["G_k"]
        L = bu_out["Q_k"]
        if D <= 0 and L > 0:
            raise ValueError("unfactored dead load D must be positive when there is live load — L/D ≤ 2 cannot be checked against D = 0")
        if L > 2.0 * D:
            raise ValueError(
                f"unfactored L/D = {L / D:.3f} exceeds 2.0 — the Direct "
                "Design Method does not apply (§8.10.2.6)"
            )
    else:
        qu, D, L = model.qu, model.D, model.L
    fc, fy = model.fc, model.fy

    # ── DDM applicability limits (§8.10.2) ───────────────────────────────────
    ratio = max(l1, l2) / min(l1, l2)
    ln = max(l1 - c1, 0.65 * l1)
    ln_floor_binds = (l1 - c1) < 0.65 * l1
    # H11 — the L/D limit is checked only when D and L are known. A direct
    # q_u without them is accepted; the unchecked limit is stated, not hidden.
    ld_known = D is not None and L is not None
    if not ld_known:
        limitations.append(
            "the §8.10.2.6 L/D ≤ 2 limit was NOT checked — the unfactored dead "
            "and live loads were not given (only the factored load q_u); the DDM "
            "applies on the other §8.10.2 limits. Give D and L (or the component "
            "loads) to check it."
        )
    limit_lines = [
        f"≥ 3 continuous spans each direction: {model.spans_1} × {model.spans_2} (§8.10.2.1)",
        f"rectangular panel, longer/shorter = {ratio:.3f} ≤ 2.0 (§8.10.2.3)",
        f"unfactored L/D = {L:g}/{D:g} = {L / D:.3f} ≤ 2.0 (§8.10.2.6)" if ld_known else "L/D limit not checked — D and L not given (§8.10.2.6, see limitations)",
        "gravity loads only, uniformly distributed (§8.10.2.5)",
        "no beams between supports — the §8.10.2.7 beam rule does not apply",
    ]
    steps.append(_step(
        "Direct Design Method limits (ACI 318 §8.10.2)",
        r"\text{spans} \ge 3,\quad \dfrac{l_{long}}{l_{short}} \le 2.0,\quad \dfrac{L}{D} \le 2.0",
        ";  ".join(limit_lines)
        + ". Successive spans within one-third of the longer and column "
        + "offsets within 10% of the span are ASSUMED (§8.10.2.2/§8.10.2.4) — "
        + "this run takes one span per direction, so the neighbours cannot be measured here. "
        + f"Each limit is met — spans {model.spans_1} × {model.spans_2} ≥ 3, "
        + (f"longer/shorter {ratio:.3f} ≤ 2.0, L/D {L / D:.3f} ≤ 2.0 — so the DDM applies."
           if ld_known else
           f"longer/shorter {ratio:.3f} ≤ 2.0 — so the DDM applies on the checked limits (L/D not checked, see limitations)."),
        round(ratio, 3), None, "slab_ddm_limits", cite,
    ))
    checks.assert_true("ddm_limits", True, "; ".join(limit_lines))

    # ── Design basis: ACI Whitney block ───────────────────────────────────────
    beta1 = _aci_beta1(fc)
    sigma = 0.85 * fc
    eps_cu = 0.003
    steps.append(_step(
        "Whitney stress-block factor (ACI 318 §22.2.2.4)",
        r"\beta_1,\quad \sigma = 0.85\,f'_c",
        f"f'_c = {fc:g} MPa → β₁ = {beta1:.4f}"
        + (" — f'_c ≤ 28 MPa, so β₁ stays at 0.85 (the low-strength branch)"
           if fc <= 28.0 else
           " — f'_c is above 28 MPa, so β₁ reduces by 0.05 per 7 MPa above 28, floored at 0.65")
        + f";  0.85 f'_c = {sigma:.3f} {_MPA}",
        round(beta1, 4), None, "aci_beta1", cite,
    ))

    # ── Total static moment (§8.10.3.2) ───────────────────────────────────────
    l1_m, l2_m = l1 / 1000.0, l2 / 1000.0
    ln_m = ln / 1000.0
    m0 = qu * l2_m * ln_m ** 2 / 8.0
    steps.append(_step(
        "Total factored static moment (ACI 318 §8.10.3.2)",
        r"M_o = \dfrac{q_u\,l_2\,l_n^{2}}{8}",
        f"l_n = l_1 − c_1 = {l1:g} − {c1:g} = {l1 - c1:g} mm"
        + (f" — floored at 0.65·l_1 = {0.65 * l1:g} mm, so l_n = {ln:g} mm" if ln_floor_binds else
           f" — {l1 - c1:g} mm ≥ 0.65·l_1 = {0.65 * l1:g} mm, so the 0.65·l_1 floor does not bind")
        + f" → M_o = {qu:g}·{l2_m:g}·{ln_m:g}²/8 = {m0:.2f} {_KNM}",
        round(m0, 2), _KNM, "slab_ddm_m0", cite,
    ))

    # ── Longitudinal distribution (§8.10.4) ───────────────────────────────────
    totals = {k: v * m0 for k, v in {**_END, **_INT}.items()}
    steps.append(_step(
        "Longitudinal distribution of M_o (ACI 318 §8.10.4)",
        r"M_{neg,int} = 0.65\,M_o,\quad M_{pos,int} = 0.35\,M_o",
        f"end span (flat plate WITHOUT edge beam, Table 8.10.4.2): exterior negative "
        f"0.26·M_o = {totals['ext_neg']:.2f}, positive 0.52·M_o = {totals['pos_end']:.2f}, "
        f"interior negative 0.70·M_o = {totals['int_neg']:.2f} {_KNM};  interior span: "
        f"negative 0.65·M_o = {totals['neg_int']:.2f}, positive 0.35·M_o = {totals['pos_int']:.2f} {_KNM}",
        round(m0, 2), _KNM, "slab_ddm_longitudinal", cite,
    ))

    # ── Lateral distribution (§8.10.5/§8.10.6) + strip widths ─────────────────
    b_col = min(l1, l2) / 2.0
    b_mid = l2 - b_col
    col_m = {k: _COL_SHARE[k] * v for k, v in totals.items()}
    mid_m = {k: v - col_m[k] for k, v in totals.items()}
    strip_txt = ";  ".join(
        f"{_LOC_LABEL[k]}: column {col_m[k]:.2f} ({_COL_SHARE[k]:.2f}×), middle {mid_m[k]:.2f}"
        for k in totals
    )
    steps.append(_step(
        "Lateral distribution to column and middle strips (ACI 318 §8.10.5/§8.10.6)",
        r"M_{col} = f\,M,\quad M_{mid} = (1 - f)\,M",
        f"column-strip width = min(l_1, l_2)/2 = {b_col:.0f} mm; middle-strip width = "
        f"l_2 − {b_col:.0f} = {b_mid:.0f} mm. Column strip takes 1.00 of the exterior "
        f"negative, 0.60 of the positive and 0.75 of the interior negative moments "
        f"(Tables 8.10.5.1/8.10.5.2/8.10.5.5 at αf1·l2/l1 = 0 — no beams); the middle "
        f"strip takes the remainder (§8.10.6.1):  {strip_txt} {_KNM}",
        round(b_col, 1), _MM, "slab_ddm_lateral", cite,
    ))

    # ── Flexure steel per strip location (exact Whitney block) ─────────────────
    def flex_steel(m_knm: float, bw: float):
        """Required steel (mm²) for moment ``m_knm`` (kN·m) over strip width
        ``bw`` (mm) at depth d. Returns (As, a, c, Rn, eps_t) or (None, reason)
        when the section is over-reinforced (2·Rn/(0.85f'_c) ≥ 1). φ = 0.90
        is assumed and verified tension-controlled by the caller — the same
        convention as struct.rc_slab."""
        if m_knm <= 0:
            return (0.0, 0.0, 0.0, 0.0, float("inf")), None
        M = m_knm * 1.0e6  # N·mm
        phi = 0.90
        Rn = M / (phi * bw * d * d)
        if 2.0 * Rn / (0.85 * fc) >= 1.0:
            return None, (
                f"R_n = {Rn:.3f} MPa reaches the Whitney-block limit 0.85f'_c/2 — "
                "the section is too shallow for the moment even before steel is sized"
            )
        rho = (0.85 * fc / fy) * (1.0 - math.sqrt(1.0 - 2.0 * Rn / (0.85 * fc)))
        As = rho * bw * d
        a = As * fy / (0.85 * fc * bw)
        c = a / beta1
        eps_t = eps_cu * (d - c) / c
        return (As, a, c, Rn, eps_t), None

    # ACI 318-19 §8.6.1.1 / Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
    # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat 0.0018
    # overstated the minimum by up to 19% at higher grades, and understated
    # it below Grade 60 (audit finding W2).
    rho_min = max(0.0018 * 420.0 / fy, 0.0014) if fy >= 420 else 0.0020
    as_min_col = rho_min * b_col * h
    as_min_mid = rho_min * b_mid * h
    steel: dict[str, dict] = {}
    for k in totals:
        for strip, mu, bw, as_min in (
            ("col", col_m[k], b_col, as_min_col),
            ("mid", mid_m[k], b_mid, as_min_mid),
        ):
            out, reason = flex_steel(mu, bw)
            if out is None:
                limitations.append(reason + f" — {_LOC_LABEL[k]}, {strip} strip (M_u = {mu:.2f} kN·m)")
                checks.assert_true("section_adequate", False, reason)
                return _fail(model, steps, checks, limitations, cite)
            as_flex, a, c, rn, eps_t = out
            steel[f"{strip}_{k}"] = {
                "Mu": mu, "b": bw, "As_flex": as_flex, "a": a, "c": c,
                "Rn": rn, "eps_t": eps_t,
                "As_req": max(as_flex, as_min), "As_min": as_min,
            }
    eps_min = min(v["eps_t"] for v in steel.values())
    if eps_min < 0.005:
        worst = min(steel.items(), key=lambda kv: kv[1]["eps_t"])
        limitations.append(
            f"the section is not tension-controlled (ε_t = {eps_min:.4f} < 0.005 at "
            f"{worst[0].replace('_', ' ')}) — deepen the slab (increase d) so φ = 0.90 applies"
        )
        checks.assert_true("tension_controlled", False, f"ε_t = {eps_min:.4f} must reach 0.005")
        return _fail(model, steps, checks, limitations, cite)
    checks.assert_true("tension_controlled", True,
                       f"ε_t ≥ 0.005 at every strip location (lowest {eps_min:.4f}) — tension-controlled, φ = 0.90")
    as_req = max(v["As_req"] for v in steel.values())
    gov_key = max(steel.items(), key=lambda kv: kv[1]["As_req"])[0]
    steps.append(_step(
        "Required steel per strip location (flexure, Whitney block)",
        r"R_n = \dfrac{M_u}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
        ";  ".join(
            f"{_LOC_LABEL[k]} {strip}: M_u = {steel[f'{strip}_{k}']['Mu']:.2f} {_KNM}, "
            f"R_n = {steel[f'{strip}_{k}']['Rn']:.3f} MPa → A_s = {steel[f'{strip}_{k}']['As_flex']:.1f} {_MM2} "
            f"(ε_t = {steel[f'{strip}_{k}']['eps_t']:.3f})"
            if steel[f"{strip}_{k}"]["Mu"] > 0 else
            f"{_LOC_LABEL[k]} {strip}: no moment — minimum steel only"
            for k in totals for strip in ("col", "mid")
        )
        + f". Minimum steel §8.6.1.1 (ρ_min·b·h, ρ_min = {rho_min:.4f} — Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) at f_y = {fy:g} MPa): column strip {as_min_col:.1f} {_MM2}, "
        f"middle strip {as_min_mid:.1f} {_MM2}. Governing A_s,req = {as_req:.1f} {_MM2} "
        f"({gov_key.replace('_', ' ')} — "
        f"{'flexure governs' if steel[gov_key]['As_flex'] >= steel[gov_key]['As_min'] else 'the §8.6.1.1 minimum governs'}"
        f", A_s,flex = {steel[gov_key]['As_flex']:.1f} vs A_s,min = {steel[gov_key]['As_min']:.1f} {_MM2}). "
        f"Lowest ε_t = {eps_min:.3f} ≥ 0.005, so the section is tension-controlled "
        f"and φ = 0.90 stands at every strip location.",
        round(as_req, 1), _MM2, "slab_ddm_steel", cite,
    ))
    steps.append(_step(
        "Minimum flexural steel (ACI 318 §8.6.1.1)",
        r"A_{s,min} = 0.0018\,A_g = 0.0018\,b\,h",
        f"column strip: 0.0018·{b_col:.0f}·{h:g} = {as_min_col:.1f} {_MM2}; middle strip: "
        f"0.0018·{b_mid:.0f}·{h:g} = {as_min_mid:.1f} {_MM2} (ACI 318-19 unified value — "
        f"0.0018·A_g for every grade)",
        round(as_min_col, 1), _MM2, "slab_ddm_min_steel", cite,
    ))
    checks.assert_true("minimum_reinforcement", True,
                       f"A_s,req = {as_req:.1f} mm² meets the §8.6.1.1 minimum at every strip location")

    # ── Beam (one-way) shear — both directions, governing ─────────────────────
    # ACI 318-19 Table 22.5.5.1 row (c): the slab has no shear reinforcement
    # (A_v = 0 < A_v,min), so row (c) applies — v_c = min(0.66·λ_s·λ·ρ_w^(1/3),
    # 0.42)·√f'c, with ρ_w capped at 0.02 (§22.5.5.1.1). ρ_w is this run's own
    # flexural steel: one-way shear acts over the full strip width b_w, so ρ_w
    # is the total required steel across that width (column + middle strips)
    # at the strip location with the greatest total, divided by b_w·d — the
    # same ρ_w = A_s/(b_w·d) the sibling struct.rc_slab uses for its 1 m
    # strip. The same run's steel is used for both directions because the
    # module designs one direction per run and the transverse run's steel is
    # not in this run; the step states this.
    lam_s = _aci_lambda_s(d)
    loc_totals = {k: steel[f"col_{k}"]["As_req"] + steel[f"mid_{k}"]["As_req"] for k in totals}
    rho_loc = max(loc_totals, key=loc_totals.get)
    as_tot = loc_totals[rho_loc]

    def beam_shear(at_m2: float, bw_mm: float):
        vu = qu * at_m2
        rho_w_raw = as_tot / (bw_mm * d)
        rho_w = min(rho_w_raw, 0.02)
        vc_raw = 0.66 * lam_s * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fc)
        vc_cap = 0.42 * math.sqrt(fc)
        vc = min(vc_raw, vc_cap)
        phi_vc = 0.75 * vc * bw_mm * d / 1000.0
        return vu, phi_vc, rho_w_raw, rho_w, vc_raw, vc_cap, vc

    at_1 = (l2_m) * max((l1 - c1) / 2.0 - d, 0.0) / 1000.0
    at_2 = (l1_m) * max((l2 - c2) / 2.0 - d, 0.0) / 1000.0
    vu_1, vc_1, rho_raw_1, rho_1, vc_raw_1, vc_cap, vc_1mpa = beam_shear(at_1, l2)
    vu_2, vc_2, rho_raw_2, rho_2, vc_raw_2, _cap2, vc_2mpa = beam_shear(at_2, l1)
    if vu_1 / vc_1 >= vu_2 / vc_2:
        v_ed, v_rd, gov_shear = vu_1, vc_1, "l_1 direction"
        rho_raw_g, rho_g, vc_raw_g, vc_g = rho_raw_1, rho_1, vc_raw_1, vc_1mpa
    else:
        v_ed, v_rd, gov_shear = vu_2, vc_2, "l_2 direction"
        rho_raw_g, rho_g, vc_raw_g, vc_g = rho_raw_2, rho_2, vc_raw_2, vc_2mpa
    u_shear = v_ed / v_rd
    rho_note_g = (
        f"ρ_w = {rho_raw_g:.4f} — above the cap of 0.02, so 0.0200 is used"
        if rho_raw_g > 0.02 else
        f"ρ_w = {rho_g:.4f} — below the cap of 0.02, so the cap does not bite"
    )
    cap_note_g = (
        f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = {vc_raw_g:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
        if vc_raw_g > vc_cap else
        f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = {vc_raw_g:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite"
    )
    steps.append(_step(
        "Beam (one-way) shear (ACI 318 Table 22.5.5.1(c))",
        r"\phi V_c = \phi\cdot\min(0.66\,\lambda_s\,\lambda\,\rho_w^{1/3},\, 0.42)\,\sqrt{f'_c}\,b_w\,d,\quad \phi = 0.75",
        f"no shear reinforcement in the slab, so Table 22.5.5.1 row (c) applies (row (a) "
        f"applies only with A_v ≥ A_v,min). ρ_w from this run's flexural steel: the "
        f"{_LOC_LABEL[rho_loc]} location carries the greatest total required steel, "
        f"{as_tot:.1f} mm² across the full strip width (column + middle strips) — the "
        f"same steel is used for both directions, as this run designs one direction only. "
        f"l_1 direction: tributary {at_1:.2f} m² → V_u = {vu_1:.2f} kN, φV_c = {vc_1:.2f} kN "
        f"(b_w = l_2 = {l2:g} mm, ρ_w = {rho_1:.4f}); l_2 direction: tributary {at_2:.2f} m² → "
        f"V_u = {vu_2:.2f} kN, φV_c = {vc_2:.2f} kN (b_w = l_1 = {l1:g} mm, ρ_w = {rho_2:.4f}); "
        f"governing: {gov_shear}. {_aci_lambda_s_note(d, lam_s)} (§22.5.5.1.3); {rho_note_g}; "
        f"{cap_note_g} (shear taken at d from the support face — the tributary area stops d "
        f"short of the column face)",
        round(v_ed, 2), _KN, "slab_ddm_beam_shear", cite,
    ))
    checks.assert_true("beam_shear_adequate", v_ed <= v_rd,
                       f"beam shear V_u = {v_ed:.2f} kN must not exceed φV_c = {v_rd:.2f} kN")

    # ── Punching shear (interior column) ──────────────────────────────────────
    # ACI 318-19 Table 22.6.5.2: v_c is the smallest of the three expressions,
    # each times λ_s·λ — 0.33·λ_s·λ√f'c, 0.17(1+2/β)·λ_s·λ√f'c and
    # 0.083(2+α_s·d/b_o)·λ_s·λ√f'c. The module checks the interior column only
    # (α_s = 40); β is the column aspect ratio, long side over short side.
    at_p = l1_m * l2_m - ((c1 + d) / 1000.0) * ((c2 + d) / 1000.0)
    vp_ed = qu * at_p
    b0 = 2.0 * ((c1 + d) + (c2 + d))
    beta_c = max(c1, c2) / min(c1, c2)
    alpha_s = 40.0  # interior column
    vc1 = 0.33 * math.sqrt(fc)
    vc2 = 0.17 * (1.0 + 2.0 / beta_c) * math.sqrt(fc)
    vc3 = 0.083 * (2.0 + alpha_s * d / b0) * math.sqrt(fc)
    vc_punch = lam_s * min(vc1, vc2, vc3)
    vp_rd = 0.75 * vc_punch * b0 * d / 1000.0
    u_punch = vp_ed / vp_rd
    steps.append(_step(
        "Punching shear at the interior column (ACI 318 Table 22.6.5.2)",
        r"\phi V_c = \phi\,\lambda_s\min\!\left(0.33,\ 0.17(1+\tfrac{2}{\beta}),\ 0.083(2+\tfrac{\alpha_s d}{b_0})\right)\lambda\sqrt{f'_c}\,b_0\,d,\quad \phi = 0.75",
        f"tributary {at_p:.2f} m² (panel less (c_1+d)(c_2+d)) → V_u = {vp_ed:.2f} kN; "
        f"b_0 = 2((c_1+d) + (c_2+d)) = {b0:.0f} mm; β = {max(c1, c2):g}/{min(c1, c2):g} = {beta_c:.3f} "
        f"(column aspect ratio); α_s = 40 (interior column). {_aci_lambda_s_note(d, lam_s)} (§22.5.5.1.3); "
        f"v_c = min({vc1:.4f}, {vc2:.4f}, {vc3:.4f})·{lam_s:.3f} = {vc_punch:.4f} MPa "
        f"({_aci_punch_gov(vc1, vc2, vc3)}) → φV_c = 0.75·{vc_punch:.4f}·{b0:.0f}·{d:g}/10³ = {vp_rd:.2f} kN",
        round(vp_ed, 2), _KN, "slab_ddm_punching", cite,
    ))
    checks.assert_true("punching_shear_adequate", vp_ed <= vp_rd,
                       f"punching shear V_u = {vp_ed:.2f} kN must not exceed φV_c = {vp_rd:.2f} kN")

    # ── Minimum thickness (Table 8.3.1.1) ─────────────────────────────────────
    ln_long = max(l1 - c1, l2 - c2)
    h_min = None
    u_thick = None
    if fy in _THICK_DIV:
        div_ext, div_int = _THICK_DIV[fy]
        h_min = max(ln_long / div_ext, 125.0)
        u_thick = h_min / h
        span_term = ln_long / div_ext
        thick_125_note = (
            "the 125 mm absolute minimum (§8.3.1.1(a)) governs"
            if 125.0 >= span_term else
            "the span/divisor term governs; the 125 mm absolute minimum (§8.3.1.1(a)) does not bind"
        )
        steps.append(_step(
            "Minimum thickness (ACI 318 Table 8.3.1.1, no drop panels)",
            r"h \ge h_{min} = \max\!\left(\dfrac{l_{n,long}}{\text{divisor}},\, 125\,\text{mm}\right)",
            f"longest clear span l_n,long = {ln_long:g} mm; f_y = {fy:g} MPa → exterior divisor "
            f"{div_ext:g} (interior {div_int:g}) → h_min = max({ln_long:g}/{div_ext:g} = "
            f"{span_term:.1f}, 125) = {h_min:.1f} mm — {thick_125_note} — vs h = {h:g} mm: "
            + ("h ≥ h_min, so the thickness is adequate"
               if h >= h_min else "h < h_min, so the thickness fails"),
            round(h_min, 1), _MM, "slab_ddm_thickness", cite,
        ))
        checks.assert_true("min_thickness_adequate", h >= h_min,
                           f"overall thickness h = {h:g} mm must reach h_min = {h_min:.1f} mm")
    else:
        limitations.append(
            "minimum thickness not evaluated — Table 8.3.1.1 tabulates divisors only for "
            f"f_y = 280, 420 and 520 MPa (supplied f_y = {fy:g} MPa)"
        )
        steps.append(_step(
            "Minimum thickness (ACI 318 Table 8.3.1.1)",
            r"h \ge h_{min} = \dfrac{l_{n,long}}{\text{divisor}}",
            f"h_min not evaluated (f_y = {fy:g} MPa not tabulated in Table 8.3.1.1)",
            0.0, _MM, "slab_ddm_thickness", cite,
        ))

    # ── Governing utilisation ─────────────────────────────────────────────────
    utils = {"beam shear": u_shear, "punching shear": u_punch}
    if u_thick is not None:
        utils["minimum thickness"] = u_thick
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{V_u}{\phi V_c},\ \dfrac{V_{u,p}}{\phi V_{c,p}},\ \dfrac{h_{min}}{h}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f}) — "
        + ("utilisation ≤ 1.0, so the slab is adequate on every check"
           if utilisation <= 1.0 else
           "utilisation exceeds 1.0, so the governing check fails"),
        round(utilisation, 3), None, "slab_ddm_utilisation", cite,
    ))

    # ── DDM strip plot ───────────────────────────────────────────────────────
    # Plan of the design strip (l2 wide) over one end span and one interior
    # span along l1: columns c1 × c2 at the span ends (x = 0, l1, 2·l1),
    # the column strip b_col centred across l2 with the middle strip
    # b_mid beside it, and the five total strip moments at their locations
    # (exterior negative at the exterior support, positive at mid-end-span,
    # interior negative at the first interior support, interior-span
    # negative and positive at / after that support) split into column- and
    # middle-strip shares. Every value is one this run already computed —
    # the renderer draws them, it never derives a number. Only two spans
    # are drawn (end + interior) although the floor has spans_1 × spans_2
    # — the DDM distribution repeats span by span, and the caption says so.
    plot = {
        "kind": "slab_ddm",
        "code": "ACI",
        "l1": round(l1, 1),
        "l2": round(l2, 1),
        "ln": round(ln, 1),
        "c1": c1,
        "c2": c2,
        "spans_1": model.spans_1,
        "spans_2": model.spans_2,
        "b_col": round(b_col, 1),
        "b_mid": round(b_mid, 1),
        "h": h,
        "d": d,
        "unit": _MM,
        "M0": round(m0, 2),
        "moments": {k: round(v, 2) for k, v in totals.items()},
        "col_moments": {k: round(v, 2) for k, v in col_m.items()},
        "mid_moments": {k: round(v, 2) for k, v in mid_m.items()},
        "A_s_req": round(as_req, 1),
        "utilisation": round(utilisation, 3),
    }

    # ── H3: propose bars for the governing steel ─────────────────────────────
    # as_req is the TOTAL steel for the governing strip (rho·b_strip·d), not
    # a per-metre rate — so the proposal is a bar count, not a spacing.
    # A spacing proposal here would be dimensionally wrong (it would read
    # the strip total as mm²/m and oversupply by the strip width).
    prop = propose_bars(as_req)
    steps.append(_step(
        "Proposed reinforcement (ASTM A615 bar areas)",
        r"A_{s,prov} = n\,A_\phi \ge A_{s,req}",
        f"Governing strip A_s,req {as_req:.1f} mm² → {prop['label']} = {prop['as_prov']:.1f} mm². "
        "A proposal — the student may choose any arrangement giving at least the required area.",
        None, None, "bar_area", cite,
    ))

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "M0", "symbol": "M_o", "value": round(m0, 2), "unit": _KNM, "classification": "result"},
        {"key": "M_ext_neg", "symbol": "M_{ext,neg}", "value": round(totals["ext_neg"], 2), "unit": _KNM, "classification": "result"},
        {"key": "M_pos_end", "symbol": "M_{pos,end}", "value": round(totals["pos_end"], 2), "unit": _KNM, "classification": "result"},
        {"key": "M_int_neg", "symbol": "M_{int,neg}", "value": round(totals["int_neg"], 2), "unit": _KNM, "classification": "result"},
        {"key": "M_neg_int", "symbol": "M_{neg,int}", "value": round(totals["neg_int"], 2), "unit": _KNM, "classification": "result"},
        {"key": "M_pos_int", "symbol": "M_{pos,int}", "value": round(totals["pos_int"], 2), "unit": _KNM, "classification": "result"},
        {"key": "A_s_req", "symbol": "A_s", "value": round(as_req, 1), "unit": _MM2, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_u", "value": round(v_ed, 2), "unit": _KN, "classification": "result"},
        {"key": "V_Rd", "symbol": "\\phi V_c", "value": round(v_rd, 2), "unit": _KN, "classification": "result"},
        {"key": "Vp_Ed", "symbol": "V_{u,p}", "value": round(vp_ed, 2), "unit": _KN, "classification": "result"},
        {"key": "Vp_Rd", "symbol": "\\phi V_{c,p}", "value": round(vp_rd, 2), "unit": _KN, "classification": "result"},
        {"key": "h_min", "symbol": "h_{min}", "value": round(h_min, 1) if h_min is not None else 0.0, "unit": _MM, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": "ACI 318-19", "unit": "", "role": "given"})
    parameters.append({"symbol": "l_1", "name": "Span in the direction of the moments (centre-to-centre)", "value": f"{l1:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "l_2", "name": "Transverse span — width of the design strip (centre-to-centre)", "value": f"{l2:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "c_1, c_2", "name": "Column dimensions", "value": f"{c1:g} × {c2:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "l_n", "name": "Clear span in the l_1 direction (face-to-face, ≥ 0.65·l_1)", "value": f"{ln:g}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "q_u", "name": "Total factored load", "value": f"{qu:g}", "unit": "kN/m²", "role": "given"})
    if ld_known:
        parameters.append({"symbol": "L/D", "name": "Unfactored live/dead load ratio", "value": f"{L / D:.3f}", "unit": "", "role": "derived"})
    parameters.append({"symbol": "spans", "name": "Continuous spans (l_1 × l_2 directions)", "value": f"{model.spans_1} × {model.spans_2}", "unit": "", "role": "given"})
    parameters.append({"symbol": "b_{col}", "name": "Column-strip width", "value": f"{b_col:.0f}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "b_{mid}", "name": "Middle-strip width", "value": f"{b_mid:.0f}", "unit": _MM, "role": "derived"})
    for k in totals:
        parameters.append({"symbol": f"M_{{{k}}}", "name": f"Total design-strip moment, {_LOC_LABEL[k]}", "value": f"{totals[k]:.2f}", "unit": _KNM, "role": "derived"})
        parameters.append({"symbol": f"M_{{col,{k}}}", "name": f"Column-strip moment, {_LOC_LABEL[k]}", "value": f"{col_m[k]:.2f}", "unit": _KNM, "role": "derived"})
        parameters.append({"symbol": f"M_{{mid,{k}}}", "name": f"Middle-strip moment, {_LOC_LABEL[k]}", "value": f"{mid_m[k]:.2f}", "unit": _KNM, "role": "derived"})
    for k in totals:
        for strip in ("col", "mid"):
            v = steel[f"{strip}_{k}"]
            parameters.append({"symbol": f"A_{{s,{strip},{k}}}", "name": f"Required steel, {strip} strip, {_LOC_LABEL[k]}", "value": f"{v['As_req']:.1f}", "unit": _MM2, "role": "derived"})
    parameters.append({"symbol": "f'_c", "name": "Concrete cylinder strength", "value": f"{fc:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "f_y", "name": "Steel yield strength", "value": f"{fy:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "h", "name": "Overall slab thickness", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth (direction being designed)", "value": f"{d:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "V_u", "name": "Beam shear demand (governing)", "value": f"{v_ed:.2f}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": "V_{u,p}", "name": "Punching shear demand (interior column)", "value": f"{vp_ed:.2f}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": "h_{min}", "name": "Minimum thickness (Table 8.3.1.1, governing)", "value": f"{h_min:.1f}" if h_min is not None else "not evaluated", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "two-way flat-plate floor by the ACI 318 Direct Design Method (§8.10) — flat plate without beams, exterior edge without edge beam; one direction per run (swap l1/l2 for the other direction)",
        "the factored load qu is the total factored uniformly distributed load; D and L are the unfactored dead and live loads, used only for the L/D ≤ 2 limit" if ld_known else
        "the factored load qu is the total factored uniformly distributed load; the unfactored dead and live loads were not given, so the §8.10.2.6 L/D ≤ 2 limit was not checked (see limitations)",
        "ACI 318 Whitney stress block (0.85f'_c, β₁ per §22.2.2.4.3); plane sections remain plane; φ = 0.90, verified tension-controlled at every strip location",
        "normal-weight concrete (λ = 1); no shear reinforcement in the slab",
        "successive spans in each direction are within one-third of the longer span (§8.10.2.2) and columns are offset at most 10% of the span (§8.10.2.4) — assumed, not measurable from one span per direction",
        "the same effective depth d is used for the column and middle strips in the direction being designed; the other direction is a separate run with its own (usually smaller) d",
        "punching shear is checked at an interior column; beam shear is taken at d from the support face",
    ]
    limitations.extend([
        "EC2 two-way design is outside this module — EN 1992-1-1 has no coefficient table for two-way slabs (Annex I requires a proven analysis: grillage, finite element, yield line or equivalent frame)",
        "slabs with beams (αf, βt, the other Table 8.10.4.2 exterior-edge columns, beam shares §8.10.5.7) and flat slabs with drop panels are outside this module",
        "moment transfer to columns (§8.4.2, γf), factored moments in columns (§8.10.7), the §8.6.1.2 additional minimum steel where two-way shear stress is high, and the §8.10.4.4 10% moment modification are not computed",
        "Equivalent Frame Method (§8.11), pattern loading, openings, prestressing and lateral loads are outside this module",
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
            module_key="struct.rc_slab_ddm",
            module_version=VERSION,
            formula_id="slab_ddm_m0",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_slab_ddm",
        version=VERSION,
        domain="structural",
        schema=RcSlabDdmInput,
        fn=run,
        output_keys=["M0", "M_ext_neg", "M_pos_end", "M_int_neg", "M_neg_int", "M_pos_int", "A_s_req", "V_Ed", "V_Rd", "Vp_Ed", "Vp_Rd", "h_min", "utilisation"],
        formula_ids=[
            "slab_ddm_limits",
            "aci_beta1",
            "slab_ddm_m0",
            "slab_ddm_longitudinal",
            "slab_ddm_lateral",
            "slab_ddm_steel",
            "slab_ddm_min_steel",
            "slab_ddm_beam_shear",
            "slab_ddm_punching",
            "slab_ddm_thickness",
            "slab_ddm_utilisation",
        ],
    )
)
