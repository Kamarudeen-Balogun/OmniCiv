"""struct.rc_slab — design or check of a one-way spanning solid
reinforced-concrete slab (a 1 m wide strip), plus punching shear at an
internal slab–column connection, for **any of three design codes**.

Scope (v0.1.0): one-way slab only, as a 1 m strip. Moments and shears come
from elastic analysis of the stated single-span support condition
(simply supported wL²/8, one end continuous, both ends continuous wL²/12,
cantilever wL²/2); continuous multi-span slabs whose moments come from the
code coefficient tables are outside this module. Flexure (same stress-block
logic per code as the beam modules), one-way shear, minimum steel,
distribution / shrinkage-and-temperature steel, and a deflection check
(span/effective-depth ratio or minimum thickness per code). No shear
reinforcement. Punching is checked only when a column load is supplied
(internal column only — no edge/corner columns, no moment transfer).

Code
----
* **BS 8110-1:1997 §3.5 (solid slabs)** — flexure §3.4.4.4 (K′ = 0.156);
  one-way shear §3.5.5.2 (v_c from Table 3.8); deflection §3.5.7
  (Table 3.9 basic ratios modified by Table 3.10); punching §3.7.7
  (flat slabs, 1.5d perimeter); minimum/distribution steel Table 3.25.
  fck is read as the cube strength f_cu. Target edition: the final amended
  BS 8110-1:1997 (Amendment 3, 2005).
* **EC2** (BS EN 1992-1-1) — bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c), punching §6.4 (control perimeter at 2d,
  β = 1.15 for an interior column, face limit v_Rd,max = 0.5·ν·f_cd),
  deflection §7.4.2 (Eqs 7.16a/b, K from Table 7.4N, capped at 40K),
  minimum steel §9.2.1.1, transverse steel §9.3.1.1(2) (20% of the main
  steel).
* **ACI 318 Ch. 7 (one-way slabs)** — flexure by the Whitney block
  (§22.2, φ = 0.90 tension-controlled), one-way shear Table 22.5.5.1
  Eq (c) (no shear reinforcement — the §13.2.6.2 λ_s = 1.0 footing
  exception does NOT apply to slabs), punching §22.6.4.1 (d/2 perimeter,
  Table 22.6.5.2), minimum flexural steel §7.6.1.1 (0.0018·A_g, the same
  ratio as the shrinkage-and-temperature steel §24.4.3.2), minimum
  thickness Table 7.3.1.1 (ℓ/20, ℓ/24, ℓ/28, ℓ/10, adjusted by
  (0.4 + f_y/700) for f_y ≠ 420 MPa). fck is read as f'_c.

Two-way slab moments by coefficient tables are NOT computed: the three
codes do not codify them the same way (BS 8110 Tables 3.13/3.14, EC2
analysis / yield-line, ACI 318 Direct Design Method §8.10). A flat slab's
punching check IS included when a column load is supplied.

The design load w_Ed is the TOTAL design uniformly distributed load,
including the slab's own self-weight — the module does not add it, because
in design mode the depth is part of the answer.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A slab that cannot carry the demand, or a
geometry that is impossible, is reported honestly rather than fabricated.
The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    bar_area,
    compute_load_buildup,
    concrete_self_weight_kn_m2,
    effective_depth,
    force_to_kn,
    length_to_mm,
    parse_bar_spec,
    propose_bar_spacing,
    stress_to_mpa,
)
from ...core.validation import Checks
from ...schemas.structural.rc_slab import RcSlabInput

VERSION = "0.1.0"
_MM = "mm"
_MM2M = "mm²/m"
_MPA = "MPa"
_KNM_M = "kN·m/m"
_KN_M = "kN/m"
_ES = 200000.0  # modulus of elasticity of reinforcement, MPa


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



def _cap_note(z_unc: float, z: float, d: float, capped: bool = True, nd: int = 1) -> str:
    """Teacher-voice outcome of the 0.95d lever-arm cap check (Phase 1)."""
    if not capped:
        return f"no 0.95d cap applies in ACI, so z = {z:.{nd}f} mm stands as calculated"
    cap = 0.95 * d
    if z_unc > cap + 1e-9:
        return (f"0.95d cap governs: z uncapped = {z_unc:.{nd}f} mm > 0.95d = {cap:.{nd}f} mm, "
                f"so 0.95d = {z:.{nd}f} mm is used")
    return (f"0.95d cap checked: z uncapped = {z_unc:.{nd}f} mm \u2264 0.95d = {cap:.{nd}f} mm, "
            "so the calculated lever arm stands \u2014 the cap does not bite")


def _k_note(k: float, k_bal: float, code: str) -> str:
    """Teacher-voice outcome of the K vs K' singly/doubly check (Phase 1)."""
    lim = "0.156, BS 8110-1 \u00a73.4.4.4" if code == "BS8110" else "EC2 ductility limit"
    if k <= k_bal + 1e-12:
        return (f"K = {k:.4f} \u2264 K\u2032 = {k_bal:.4f} ({lim}), so singly reinforced "
                "\u2014 no compression steel needed")
    return (f"K = {k:.4f} > K\u2032 = {k_bal:.4f} ({lim}), so doubly reinforced "
            "\u2014 compression steel carries the excess moment")


def _gov_sub(as_flex: float, as_min, as_req: float, solve_for: str, as_prov, unit: str) -> str:
    """Teacher-voice outcome of flexure-vs-minimum: which steel governs (Phase 1)."""
    if as_min is None:
        base = f"no minimum steel evaluated, so flexure governs \u2014 A_s,req = {as_req:.1f} {unit}"
    elif as_flex >= as_min:
        base = (f"flexure governs: A_s,flex = {as_flex:.1f} \u2265 A_s,min = {as_min:.1f} {unit}, "
                f"so A_s,req = {as_req:.1f} {unit}")
    else:
        base = (f"minimum governs: A_s,flex = {as_flex:.1f} < A_s,min = {as_min:.1f} {unit}, "
                f"so A_s,req = {as_min:.1f} {unit}")
    if solve_for == "check" and as_prov is not None:
        base += (f"; provided A_s = {as_prov:.1f} {unit} "
                 f"{'meets' if as_prov >= as_req else 'falls short of'} the required steel")
    return base

def _bs8110_vc(as_per_m: float, d: float, fcu: float) -> tuple[float, float, float, float]:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²) for a 1 m
    strip (b_v = 1000 mm), mirroring the implementation in pad_footing.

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


def _ec2_k_note(d: float) -> tuple[float, str]:
    """EC2 §6.2.2 size factor k = 1 + √(200/d), capped at 2.0. Returns
    (k, phrase stating whether the cap bites)."""
    k_raw = 1.0 + math.sqrt(200.0 / d)
    k = min(k_raw, 2.0)
    note = (
        f"k = 1+√(200/{d:g}) = {k_raw:.3f} — above the cap of 2.0, so 2.000 is used"
        if k_raw > 2.0
        else f"k = {k:.3f} — below the cap of 2.0, so the cap does not bite"
    )
    return k, note


def _ec2_rho_note(rho_raw: float, rho: float) -> str:
    """EC2 §6.2.2 longitudinal steel ratio, capped at 0.02."""
    return (
        f"ρ_l = {rho_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
        if rho_raw > 0.02
        else f"ρ_l = {rho:.4f} — below the cap of 0.02, so the cap does not bite"
    )


def _ec2_vmin_note(calc: float, v_min: float) -> str:
    """EC2 §6.2.2: whether the calculated stress or the v_min floor governs."""
    return (
        f"calculated v_Rd,c = {calc:.4f} MPa ≥ v_min = {v_min:.4f} MPa, so the calculated value stands — the minimum does not govern"
        if calc >= v_min
        else f"calculated v_Rd,c = {calc:.4f} MPa < v_min = {v_min:.4f} MPa, so the minimum governs"
    )


def _aci_punch_gov(vc1: float, vc2: float, vc3: float) -> str:
    """ACI 318 Table 22.6.5.2: which of the three expressions governs v_c."""
    terms = [("0.33√f'_c", vc1), ("0.17(1+2/β)", vc2), ("0.083(2+α_s d/b_o)", vc3)]
    label = min(terms, key=lambda t: t[1])[0]
    return f"the {label} expression governs"


def _aci_lambda_s_note(d_mm: float, lam_s: float) -> str:
    """ACI 318 §22.5.5.1.3 size-effect factor λ_s, capped at 1.0."""
    raw = math.sqrt(2.0 / (1.0 + (d_mm / 25.4) / 10.0))
    return (
        f"λ_s = {lam_s:.3f} — at its 1.0 cap, so the size effect does not reduce v_c"
        if raw > 1.0
        else f"λ_s = {lam_s:.3f} — below 1.0, so the size effect reduces v_c"
    )


def _fctm(fck: float) -> float:
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI)."""
    if fc <= 28.0:
        return 0.85
    return max(0.65, 0.85 - 0.05 * (fc - 28.0) / 7.0)


def _aci_lambda_s(d_mm: float) -> float:
    """ACI 318 §22.5.5.1.3 size-effect factor λ_s for a slab (no shear
    reinforcement). The code gives λ_s = √(2/(1 + d/10)) with d in inches,
    capped at 1.0 — converted exactly (1 in = 25.4 mm). The §13.2.6.2
    λ_s = 1.0 exception is for footings only and does NOT apply here."""
    d_in = d_mm / 25.4
    return min(1.0, math.sqrt(2.0 / (1.0 + d_in / 10.0)))


def _aci_phi(eps_t: float, eps_ty: float) -> tuple[float, str]:
    """ACI 318 strength-reduction factor φ for a tied member, from the net
    tensile strain ε_t (0.65 compression-controlled → 0.90 tension-controlled)."""
    if eps_t >= 0.005:
        return 0.90, "tension-controlled"
    if eps_t <= eps_ty:
        return 0.65, "compression-controlled"
    return 0.65 + 0.25 * (eps_t - eps_ty) / (0.005 - eps_ty), "transition"


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            (
                "EC2 rectangular concrete stress block; plane sections remain plane"
                if model.code == "EC2"
                else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane"
                if model.code == "BS8110"
                else "ACI 318 Whitney stress block; plane sections remain plane"
            ),
            "one-way slab designed as a 1 m wide strip",
            "no shear reinforcement in the slab",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_slab",
            module_version=VERSION,
            formula_id="slab_moments",
            standard_citation=standard_citation,
        ),
    }


# Support conditions: (moment coefficient at midspan, at the support, shear
# coefficient) for a single span under a uniform load w (per metre of strip).
# All are closed-form elastic results for the stated idealisation, not code
# coefficient tables — continuous multi-span slabs use BS 8110 Table 3.12 /
# ACI 318 Table 6.5.2 / EC2 frame analysis instead (outside this module).
_SUPPORT = {
    "simply_supported": (1.0 / 8.0, 0.0, 1.0 / 2.0),
    "one_end_continuous": (9.0 / 128.0, 1.0 / 8.0, 5.0 / 8.0),
    "both_ends_continuous": (1.0 / 24.0, 1.0 / 12.0, 1.0 / 2.0),
    "cantilever": (0.0, 1.0 / 2.0, 1.0),
}
_SUPPORT_LABEL = {
    "simply_supported": "simply supported",
    "one_end_continuous": "one end continuous (propped cantilever)",
    "both_ends_continuous": "both ends continuous (fixed–fixed)",
    "cantilever": "cantilever",
}
# BS 8110-1 Table 3.9 basic span/effective-depth ratios (rectangular section)
# and the EC2 Table 7.4N K factors / ACI 318 Table 7.3.1.1 minimum-thickness
# divisors, keyed by support condition.
_BS_BASIC = {
    "simply_supported": 20.0,
    "one_end_continuous": 26.0,
    "both_ends_continuous": 26.0,
    "cantilever": 7.0,
}
_EC2_K = {
    "simply_supported": 1.0,
    "one_end_continuous": 1.3,
    "both_ends_continuous": 1.5,
    "cantilever": 0.4,
}
_ACI_DIVISOR = {
    "simply_supported": 20.0,
    "one_end_continuous": 24.0,
    "both_ends_continuous": 28.0,
    "cantilever": 10.0,
}


def run(model: RcSlabInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    solve_for = model.solve_for
    support = model.support
    cite = standard_citation

    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('L', "L", 'Effective span L', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('h', "h", 'Overall depth h', 'len'),
        ('bc', "b_c \\times h_c", 'Column width b_c', 'len'),
        ('hc', "b_c \\times h_c", 'Column depth h_c', 'len'),
        ('w_Ed', "w_{Ed}", 'Design load w_Ed', 'press2'),
        ('M_span', "M_{span}", 'Span moment M_span', 'mompm'),
        ('M_sup', "M_{sup}", 'Support moment M_sup', 'mompm'),
        ('N_Ed', "N_{Ed}", 'Column load N_Ed', 'force'),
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
            steps.append(_step(_label, _expr, "; ".join(_ps), round(_h13_first[_kind], 3), _unit, _fid, cite, note=_note))
    L_mm = model.L
    L_m = L_mm / 1000.0
    fck, fyk = model.fck, model.fyk

    # ── Classroom givens → design values (H1–H5) ─────────────────────────────
    # Resolved first, so the worked steps run in classroom order: givens →
    # combine loads → design/check. A direct value still works exactly as
    # before — the derivations only run when the givens are given instead.
    h = model.h
    if model.d_from is not None:
        dd = effective_depth(
            model.d_from.h, model.d_from.cover, model.d_from.bar_dia, model.d_from.layers
        )
        steps.append(_step(
            "Effective depth d",
            dd["formula"],
            dd["substituted"] + f" = {dd['d']:.1f} mm",
            dd["d"], _MM, "effective_depth", cite,
            note=("one layer of main steel — the centroid sits Ø/2 below the cover"
                  if model.d_from.layers == 1
                  else "two layers — the inner (second) layer governs, its centroid sits 3Ø/2 below the cover"),
        ))
        d = dd["d"]
        if h is None:
            h = model.d_from.h
    else:
        d = model.d
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None and h is not None:
            # H5 — the slab's own weight, derived from its depth (25 kN/m³).
            sw = concrete_self_weight_kn_m2(h)
            sw_label = f"self-weight (25 kN/m³ × {h:g} mm)"
        bu_out = compute_load_buildup(
            bu.components, code, "kN/m²",
            self_weight=sw, self_weight_label=sw_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        w = bu_out["w_ed"]  # kN/m² = kN/m per 1 m strip
    else:
        w = model.w_Ed
    as_prov_input = model.As_prov
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        steps.append(_step(
            "Provided steel from the bar spacing",
            r"A_s = \dfrac{1000\,A_\phi}{s}",
            f"T{spec['dia']} @ {spec['spacing']:g} → A_s = 1000·{bar_area(spec['dia']):g}/{spec['spacing']:g} = {spec['area_per_m']:.1f} {_MM2M}",
            spec["area_per_m"], _MM2M, "bars_to_area", cite,
        ))
        as_prov_input = spec["area_per_m"]

    # ── Design basis: stress-block parameters and design strengths per code ────
    if code == "EC2":
        acc, gc, gs = model.alpha_cc, model.gamma_c, model.gamma_s
        fcd = acc * fck / gc
        fyd = fyk / gs
        lam, eta = (0.8, 1.0) if fck <= 50.0 else (
            0.8 - (fck - 50.0) / 400.0, 1.0 - (fck - 50.0) / 200.0)
        eps_cu = 0.0035 if fck <= 50.0 else (2.6 + 35.0 * ((90.0 - fck) / 100.0) ** 4) / 1000.0
        sigma = eta * fcd
        beta = lam
        xd_lim = 0.45 if fck <= 50.0 else 0.35
        steps.append(_step(
            "Design compressive strength of concrete",
            r"f_{cd} = \dfrac{\alpha_{cc}\,f_{ck}}{\gamma_c}",
            f"f_cd = {acc:g}·{fck:g}/{gc:g} = {fcd:.3f} {_MPA}",
            round(fcd, 3), _MPA, "rc_fcd", cite,
        ))
        steps.append(_step(
            "Design yield strength of reinforcement",
            r"f_{yd} = \dfrac{f_{yk}}{\gamma_s}",
            f"f_yd = {fyk:g}/{gs:g} = {fyd:.3f} {_MPA}",
            round(fyd, 3), _MPA, "rc_fyd", cite,
        ))
    elif code == "BS8110":
        fcd = 0.67 * fck / 1.5
        fyd = fyk / 1.15
        sigma = fcd
        beta = 0.9
        eps_cu = 0.0035
        xd_lim = 0.5  # §3.4.4.4: x ≤ d/2 (K′ = 0.156)
        steps.append(_step(
            "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
            r"\sigma = \dfrac{0.67\,f_{cu}}{\gamma_m},\quad \gamma_m = 1.50",
            f"σ = 0.67·{fck:g}/1.50 = {fcd:.3f} {_MPA}",
            round(fcd, 3), _MPA, "bs8110_fcd", cite,
        ))
        steps.append(_step(
            "Design yield strength of reinforcement (BS 8110-1 Table 2.2)",
            r"f_{yd} = \dfrac{f_y}{\gamma_m},\quad \gamma_m = 1.15",
            f"f_yd = {fyk:g}/1.15 = {fyd:.3f} {_MPA}  (0.87 f_y)",
            round(fyd, 3), _MPA, "bs8110_fyd", cite,
        ))
    else:  # ACI 318
        beta1 = _aci_beta1(fck)
        sigma = 0.85 * fck
        beta = beta1
        fyd = fyk  # ACI uses f_y directly; φ carries the safety margin
        eps_cu = 0.003
        xd_lim = 0.375  # tension-controlled target: c/d ≤ 0.003/0.008
        fcd = sigma
        steps.append(_step(
            "Whitney stress-block factor (ACI 318 §22.2.2.4)",
            r"\beta_1,\quad \sigma = 0.85\,f'_c",
            f"f'_c = {fck:g} MPa → β₁ = {beta1:.4f};  0.85 f'_c = {sigma:.3f} {_MPA}  "
            + ("(f'_c ≤ 28 MPa, so β₁ stays at 0.85)" if fck <= 28.0 else
               "(β₁ has hit its 0.65 floor)" if beta1 <= 0.65 + 1e-9 else
               "(f'_c > 28 MPa, so β₁ reduces 0.05 per 7 MPa above 28 MPa)"),
            round(beta1, 4), None, "aci_beta1", cite,
        ))

    k_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)

    # ── Moments and shear on the 1 m strip ────────────────────────────────────
    moments_direct = model.M_span is not None
    if moments_direct:
        # H11 — the two design moments given directly: no load, so no shear
        # demand follows from them.
        m_span, m_sup = model.M_span, model.M_sup
        m_gov = max(m_span, m_sup)
        v_ed = None
        steps.append(_step(
            "Design moments M_span / M_sup (given directly)",
            r"M_{span},\ M_{sup} = \text{given}",
            f"M_span = {m_span:g} kN·m/m (sagging);  M_sup = {m_sup:g} kN·m/m (hogging);  governing M_Ed = {m_gov:g} kN·m/m",
            round(m_gov, 3), _KNM_M, "slab_moments_direct", cite,
            note="The moments the question gives, used directly for the steel. No shear demand follows from moments alone.",
        ))
        limitations.append(
            "one-way shear not checked — the design load w_Ed was not given, only the moments, so V_Ed cannot be formed; give w_Ed (or the component loads) to check it"
        )
    else:
        c_span, c_sup, c_shear = _SUPPORT[support]
        m_span = w * L_m ** 2 * c_span    # kN·m/m (sagging, midspan)
        m_sup = w * L_m ** 2 * c_sup      # kN·m/m (hogging, support)
        m_gov = max(m_span, m_sup)
        v_ed = w * L_m * c_shear          # kN/m
        steps.append(_step(
            "Design moments and shear (1 m strip, elastic analysis)",
            r"M = c\,w\,L^{2},\quad V = c_V\,w\,L",
            f"{_SUPPORT_LABEL[support]}, L = {L_m:g} m, w_Ed = {w:g} kN/m²:  "
            f"M_span = {c_span:.4f}·{w:g}·{L_m:g}² = {m_span:.3f} {_KNM_M};  "
            f"M_sup = {c_sup:.4f}·{w:g}·{L_m:g}² = {m_sup:.3f} {_KNM_M};  "
            f"V_Ed = {c_shear:.3f}·{w:g}·{L_m:g} = {v_ed:.3f} {_KN_M}",
            round(m_gov, 3), _KNM_M, "slab_moments", cite,
        ))

    def flex_steel(m_knm: float, d_try: float):
        """Required main steel per metre of strip for moment ``m_knm``
        (kN·m/m) at effective depth ``d_try``. Returns (As, x, z, k_or_Rn)
        or (None, reason) when the section is over-reinforced. For ACI the
        fourth element is R_n and the fifth is ε_t."""
        M = m_knm * 1.0e6  # N·mm per m strip
        bw = 1000.0
        if code == "ACI":
            phi = 0.90
            Rn = M / (phi * bw * d_try * d_try)
            if 2.0 * Rn / (0.85 * fck) >= 1.0:
                return None, f"R_n = {Rn:.3f} MPa reaches the Whitney-block limit 0.85f'_c/2 — the section is too shallow for the moment even before steel is sized"
            rho = (0.85 * fck / fyk) * (1.0 - math.sqrt(1.0 - 2.0 * Rn / (0.85 * fck)))
            As = rho * bw * d_try
            a = As * fyk / (0.85 * fck * bw)
            c = a / beta1
            eps_t = eps_cu * (d_try - c) / c
            z = d_try - a / 2.0
            return (As, c, z, Rn, eps_t, z), None
        K = M / (bw * d_try * d_try * fck)
        if K > k_bal:
            return None, (
                f"K = {K:.4f} exceeds the balanced limit K′ = {k_bal:.4f} "
                f"({'0.156, BS 8110-1 §3.4.4.4' if code == 'BS8110' else 'EC2 ductility limit'}) — "
                "a slab is not doubly reinforced; deepen the slab (increase d)"
            )
        disc = d_try * d_try - 2.0 * M / (sigma * bw)
        a0 = d_try - math.sqrt(disc)
        z_unc = d_try - a0 / 2.0
        z = min(z_unc, 0.95 * d_try)
        As = M / (fyd * z)
        a = As * fyd / (sigma * bw)
        x = a / beta
        return (As, x, z, K, z_unc), None

    def flex_capacity(as_per_m: float, d_try: float):
        """Moment capacity (kN·m/m) of a 1 m strip with ``as_per_m`` steel at
        depth ``d_try``. Returns (M_Rd, x, z, eps_t_or_None, phi_or_1)."""
        bw = 1000.0
        if code == "ACI":
            Fs = as_per_m * fyk
            a = Fs / (0.85 * fck * bw)
            c = a / beta1
            eps_t = eps_cu * (d_try - c) / c
            phi, _label = _aci_phi(eps_t, fyk / _ES)
            z = d_try - a / 2.0
            return phi * Fs * z / 1.0e6, c, z, eps_t, phi, z
        Fs = as_per_m * fyd
        a = Fs / (sigma * bw)
        x = a / beta
        z_unc = d_try - a / 2.0
        z = min(z_unc, 0.95 * d_try)
        return Fs * z / 1.0e6, x, z, None, 1.0, z_unc

    # Flexure steel for the span and support moments (design mode), or the
    # capacity of the provided steel (check mode).
    as_span_flex = as_sup_flex = None
    m_rd = x_gov = z_gov = eps_t_gov = phi_gov = None
    if solve_for == "design":
        span_out = sup_out = None
        if m_span > 0:
            span_out, reason = flex_steel(m_span, d)
            if span_out is None:
                limitations.append(reason + " — section too small for the demand")
                checks.assert_true("section_adequate", False, reason)
                return _fail(model, steps, checks, limitations, cite)
            as_span_flex = span_out[0]
        if m_sup > 0:
            sup_out, reason = flex_steel(m_sup, d)
            if sup_out is None:
                limitations.append(reason + " — section too small for the demand")
                checks.assert_true("section_adequate", False, reason)
                return _fail(model, steps, checks, limitations, cite)
            as_sup_flex = sup_out[0]
        gov_out = span_out if (sup_out is None or (span_out is not None and span_out[0] >= sup_out[0])) else sup_out
        as_flex_gov, x_gov, z_gov, k_gov = gov_out[0], gov_out[1], gov_out[2], gov_out[3]
        if code == "ACI":
            eps_t_gov = gov_out[4]
            if eps_t_gov < 0.005:
                limitations.append(
                    f"the section is not tension-controlled (ε_t = {eps_t_gov:.4f} < 0.005) — "
                    "deepen the slab (increase d) so φ = 0.90 applies"
                )
                checks.assert_true("tension_controlled", False, f"ε_t = {eps_t_gov:.4f} must reach 0.005")
                return _fail(model, steps, checks, limitations, cite)
            checks.assert_true("tension_controlled", True, f"ε_t = {eps_t_gov:.4f} ≥ 0.005 (tension-controlled, φ = 0.90)")
            phi_gov = 0.90
        else:
            xd_gov = x_gov / d
            checks.assert_true("section_ductile", xd_gov <= xd_lim,
                               f"x/d = {xd_gov:.4f} must not exceed {xd_lim:g}")
            phi_gov = 1.0
        if code == "ACI":
            steps.append(_step(
                "Required main steel (flexure, Whitney block)",
                r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
                (f"span: R_n = {span_out[3]:.4f} MPa → A_s = {span_out[0]:.1f} {_MM2M} (z = {span_out[2]:.1f} mm);  "
                 f"R_n = {span_out[3]:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  " if span_out is not None else "")
                + (f"support: R_n = {sup_out[3]:.4f} MPa → A_s = {sup_out[0]:.1f} {_MM2M} (z = {sup_out[2]:.1f} mm);  "
                   f"R_n = {sup_out[3]:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated" if sup_out is not None else "")
                + f"  ε_t = {eps_t_gov:.4f} ≥ 0.005, so tension-controlled — φ = 0.90 stands",
                round(as_flex_gov, 1), _MM2M, "slab_design_steel", cite,
            ))
        elif code == "BS8110":
            steps.append(_step(
                "Required main steel (flexure, BS 8110-1 §3.4.4.4)",
                r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
                (f"span: K = {span_out[3]:.4f} (K′ = 0.1558) → A_s = {span_out[0]:.1f} {_MM2M} (z = {span_out[2]:.1f} mm, x/d = {span_out[1] / d:.4f});  "
                 f"{_cap_note(span_out[-1], span_out[2], d)}; {_k_note(span_out[3], k_bal, code)}; x/d = {span_out[1] / d:.4f} ≤ {xd_lim:g}, so ductile;  " if span_out is not None else "")
                + (f"support: K = {sup_out[3]:.4f} → A_s = {sup_out[0]:.1f} {_MM2M} (z = {sup_out[2]:.1f} mm, x/d = {sup_out[1] / d:.4f});  "
                   f"{_cap_note(sup_out[-1], sup_out[2], d)}; {_k_note(sup_out[3], k_bal, code)}; x/d = {sup_out[1] / d:.4f} ≤ {xd_lim:g}, so ductile" if sup_out is not None else ""),
                round(as_flex_gov, 1), _MM2M, "slab_design_steel", cite,
            ))
        else:
            steps.append(_step(
                "Required main steel (flexure, EC2 §6.1)",
                r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
                (f"span: K = {span_out[3]:.4f} (K′ = 0.1673) → A_s = {span_out[0]:.1f} {_MM2M} (z = {span_out[2]:.1f} mm, x/d = {span_out[1] / d:.4f});  "
                 f"{_cap_note(span_out[-1], span_out[2], d)}; {_k_note(span_out[3], k_bal, code)}; x/d = {span_out[1] / d:.4f} ≤ {xd_lim:g}, so ductile;  " if span_out is not None else "")
                + (f"support: K = {sup_out[3]:.4f} → A_s = {sup_out[0]:.1f} {_MM2M} (z = {sup_out[2]:.1f} mm, x/d = {sup_out[1] / d:.4f});  "
                   f"{_cap_note(sup_out[-1], sup_out[2], d)}; {_k_note(sup_out[3], k_bal, code)}; x/d = {sup_out[1] / d:.4f} ≤ {xd_lim:g}, so ductile" if sup_out is not None else ""),
                round(as_flex_gov, 1), _MM2M, "slab_design_steel", cite,
            ))
    else:  # check — capacity of the provided steel
        as_prov = as_prov_input
        m_rd, x_gov, z_gov, eps_t_gov, phi_gov, z_unc_gov = flex_capacity(as_prov, d)
        if code == "ACI":
            if eps_t_gov < 0.004:
                limitations.append(
                    f"the section is not ductile (ε_t = {eps_t_gov:.4f} < 0.004) — "
                    "the provided steel is too heavy for the depth; deepen the slab or reduce the steel"
                )
                checks.assert_true("section_ductile", False, f"ε_t = {eps_t_gov:.4f} must reach 0.004")
                return _fail(model, steps, checks, limitations, cite)
            checks.assert_true("section_ductile", eps_t_gov >= 0.004, f"ε_t = {eps_t_gov:.4f} ≥ 0.004")
            if eps_t_gov < 0.005:
                limitations.append(
                    f"transition zone (0.004 ≤ ε_t = {eps_t_gov:.4f} < 0.005) — φ = {phi_gov:.3f} < 0.90 applies"
                )
        else:
            xd_gov = x_gov / d
            if xd_gov > xd_lim:
                limitations.append(
                    f"the section is over-reinforced (x/d = {xd_gov:.4f} > {xd_lim:g}) — "
                    "a slab is not doubly reinforced; deepen the slab (increase d)"
                )
                checks.assert_true("section_ductile", False, f"x/d = {xd_gov:.4f} must not exceed {xd_lim:g}")
                return _fail(model, steps, checks, limitations, cite)
            checks.assert_true("section_ductile", True, f"x/d = {xd_gov:.4f} ≤ {xd_lim:g}")
        # Steel the governing moment needs at this depth (for the f_s / F3
        # deflection terms and the steel utilisation).
        gov_out, reason = flex_steel(m_gov, d)
        if gov_out is None:
            limitations.append(reason + " — the provided steel cannot be compared against a section that is itself too small")
            checks.assert_true("section_adequate", False, reason)
            return _fail(model, steps, checks, limitations, cite)
        as_flex_gov = gov_out[0]
        if code == "ACI":
            steps.append(_step(
                "Moment capacity of the provided steel (Whitney block)",
                r"\phi M_n = \phi\,A_s\,f_y\left(d - \tfrac{a}{2}\right),\quad a = \dfrac{A_s f_y}{0.85 f'_c b}",
                f"A_s,prov = {as_prov:g} mm²/m → a = {x_gov * beta1:.2f} mm, c = {x_gov:.2f} mm, ε_t = {eps_t_gov:.4f} (φ = {phi_gov:.3f}), "
                f"z = {z_gov:.1f} mm → φM_n = {m_rd:.3f} {_KNM_M} vs M_Ed = {m_gov:.3f} {_KNM_M};  "
                + ("ε_t ≥ 0.005, so tension-controlled — φ = 0.90 stands" if eps_t_gov >= 0.005 else
                   f"ε_t in the transition zone (0.004 ≤ ε_t < 0.005), so φ = {phi_gov:.3f} < 0.90 applies")
                + "; no 0.95d cap in ACI, so z stands as calculated",
                round(m_rd, 3), _KNM_M, "slab_moment_capacity", cite,
            ))
        else:
            steps.append(_step(
                "Moment capacity of the provided steel",
                r"M_{Rd} = A_s\,f_{yd}\,z,\quad z = d - \tfrac{a}{2} \le 0.95d",
                f"A_s,prov = {as_prov:g} mm²/m → x = {x_gov:.2f} mm (x/d = {x_gov / d:.4f}), z = {z_gov:.1f} mm → "
                f"M_Rd = {m_rd:.3f} {_KNM_M} vs M_Ed = {m_gov:.3f} {_KNM_M};  "
                + _cap_note(z_unc_gov, z_gov, d)
                + f"; x/d = {x_gov / d:.4f} ≤ {xd_lim:g}, so ductile",
                round(m_rd, 3), _KNM_M, "slab_moment_capacity", cite,
            ))

    # ── Minimum main steel per metre ──────────────────────────────────────────
    as_min = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
        steps.append(_step(
            "Minimum main steel (EC2 §9.2.1.1, via §9.3.1.1)",
            r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d",
            f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min:.1f} {_MM2M}  "
            + f"(0.26·f_ctm/f_yk = {0.26 * fctm / fyk:.5f} vs 0.0013 — the "
              f"{'first' if 0.26 * fctm / fyk >= 0.0013 else 'second'} term governs)",
            round(as_min, 1), _MM2M, "rc_min_steel", cite,
        ))
    elif code == "BS8110":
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
            pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
            if pct is None:
                limitations.append(
                    "BS 8110 minimum steel not evaluated — Table 3.25 gives minima only for "
                    f"f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})"
                )
                steps.append(_step(
                    "Minimum main steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"A_s,min not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)",
                    0.0, _MM2M, "bs8110_min_steel", cite,
                ))
            else:
                as_min = pct * 1000.0 * h
                steps.append(_step(
                    "Minimum main steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min:.1f} {_MM2M}",
                    round(as_min, 1), _MM2M, "bs8110_min_steel", cite,
                ))
    else:  # ACI — §7.6.1.1: 0.0018·A_g (same ratio as §24.4.3.2 S&T steel)
        if h is None:
            limitations.append(
                "ACI minimum steel (§7.6.1.1 / §24.4.3.2) not evaluated — it is on "
                "the gross area A_g = b·h and the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Minimum main steel (ACI 318 §7.6.1.1)",
                r"A_{s,min} = 0.0018\,b\,h",
                "A_s,min not evaluated — overall depth h not supplied",
                0.0, _MM2M, "aci_min_slab_steel", cite,
            ))
        else:
            # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
            # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat
            # 0.0018 overstated the minimum by up to 19% at higher grades
            # (audit finding W2).
            rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_min = rate * 1000.0 * h
            steps.append(_step(
                "Minimum main steel (ACI 318 §7.6.1.1, Table 24.4.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → "
                f"A_s,min = {rate:.4f}·1000·{h:g} = {as_min:.1f} {_MM2M}",
                round(as_min, 1), _MM2M, "aci_min_slab_steel", cite,
            ))

    # ── Distribution / shrinkage-and-temperature steel per metre ──────────────
    as_dist = None
    if code == "EC2":
        # §9.3.1.1(2): transverse steel ≥ 20% of the main steel.
        as_dist = 0.20 * (as_flex_gov if solve_for == "design" else as_prov)
        steps.append(_step(
            "Transverse (distribution) steel (EC2 §9.3.1.1(2))",
            r"A_{s,trans} \ge 0.20\,A_{s,main}",
            f"A_s,trans = 0.20·{as_flex_gov if solve_for == 'design' else as_prov:.1f} = {as_dist:.1f} {_MM2M}",
            round(as_dist, 1), _MM2M, "slab_dist_steel", cite,
        ))
    elif code == "BS8110":
        if h is None:
            limitations.append(
                "BS 8110 distribution steel (Table 3.25) not evaluated — it is on the "
                "gross area A_c = b·h and the overall depth h was not supplied"
            )
            steps.append(_step(
                "Distribution steel (BS 8110-1 Table 3.25)",
                r"A_{s,dist} = p\,A_c,\quad A_c = b\,h",
                "A_s,dist not evaluated — overall depth h not supplied",
                0.0, _MM2M, "bs8110_min_steel", cite,
            ))
        else:
            pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
            if pct is None:
                limitations.append(
                    "BS 8110 distribution steel not evaluated — Table 3.25 gives minima only for "
                    f"f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})"
                )
                steps.append(_step(
                    "Distribution steel (BS 8110-1 Table 3.25)",
                    r"A_{s,dist} = p\,A_c,\quad A_c = b\,h",
                    f"A_s,dist not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)",
                    0.0, _MM2M, "bs8110_min_steel", cite,
                ))
            else:
                as_dist = pct * 1000.0 * h
                steps.append(_step(
                    "Distribution steel (BS 8110-1 Table 3.25)",
                    r"A_{s,dist} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,dist = {pct * 100:.2f}%·1000·{h:g} = {as_dist:.1f} {_MM2M}",
                    round(as_dist, 1), _MM2M, "bs8110_min_steel", cite,
                ))
    else:  # ACI — §24.4.3.2 shrinkage-and-temperature steel
        if h is None:
            limitations.append(
                "ACI shrinkage-and-temperature steel (§24.4.3.2) not evaluated — it is "
                "on the gross area A_g = b·h and the overall depth h was not supplied"
            )
            steps.append(_step(
                "Shrinkage-and-temperature steel (ACI 318 §24.4.3.2)",
                r"A_{s,S\&T} = \rho_{min}\,b\,h",
                "A_s,S&T not evaluated — overall depth h not supplied",
                0.0, _MM2M, "aci_min_slab_steel", cite,
            ))
        else:
            # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
            # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat
            # 0.0018 overstated the minimum by up to 19% at higher grades
            # (audit finding W2).
            rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_dist = rate * 1000.0 * h
            steps.append(_step(
                "Shrinkage-and-temperature steel (ACI 318 §24.4.3.2)",
                r"A_{s,S\&T} = \rho_{min}\,b\,h",
                f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → A_s,S&T = {rate:.4f}·1000·{h:g} = {as_dist:.1f} {_MM2M}",
                round(as_dist, 1), _MM2M, "aci_min_slab_steel", cite,
            ))

    # Required main steel = flexure, not less than the minimum. In design
    # mode the minimum is met by construction; in check mode the provided
    # steel is tested against it below, so assert here only for design.
    as_req = as_flex_gov
    if as_min is not None:
        as_req = max(as_req, as_min)
        if solve_for == "design":
            checks.assert_true("minimum_reinforcement", True, f"A_s,req = {as_req:.1f} mm²/m meets A_s,min = {as_min:.1f} mm²/m")
    steps.append(_step(
        "Required steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        _gov_sub(as_flex_gov, as_min, as_req, solve_for,
                 as_prov_input if solve_for == "check" else None, _MM2M),
        round(as_req, 1), _MM2M, "rc_min_steel", cite,
    ))

    # H3 — propose bars for the required steel (design mode, when asked).
    bars_proposal = None
    if solve_for == "design" and model.propose_bars:
        bars_proposal = propose_bar_spacing(as_req)
        steps.append(_step(
            "Bar proposal for the required steel (a suggestion — change it if you like)",
            r"A_s = \dfrac{1000\,A_\phi}{s}",
            f"A_s,req = {as_req:.1f} {_MM2M} → {bars_proposal['label']} gives "
            f"A_s,prov = {bars_proposal['as_prov']:.1f} {_MM2M}",
            bars_proposal["as_prov"], _MM2M, "bars_proposal", cite,
            note="Smallest-excess arrangement from T10–T20 at 25 mm spacing steps (100–300 mm); any arrangement with A_s,prov ≥ A_s,req works.",
        ))

    # Provided main steel (check mode) or the designed steel (design mode).
    if solve_for == "check":
        as_prov = as_prov_input
        util_flex = m_gov / m_rd if m_rd else float("inf")
        checks.assert_true("flexure_adequate", m_gov <= m_rd,
                           f"demand M_Ed = {m_gov:.3f} kN·m/m must not exceed capacity M_Rd = {m_rd:.3f} kN·m/m")
        if as_min is not None:
            checks.assert_true("minimum_reinforcement", as_prov >= as_min,
                               f"provided A_s = {as_prov:.1f} mm²/m must reach A_s,min = {as_min:.1f} mm²/m")
    else:
        as_prov = as_req
        util_flex = None

    # ── One-way (beam) shear on the 1 m strip ─────────────────────────────────
    v_rd = None
    if code == "EC2":
        k, k_note = _ec2_k_note(d)
        rho_l = min(as_prov / (1000.0 * d), 0.02)
        c_rdc = 0.18 / gc
        v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
        v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
        v_rdc = max(v_rdc_calc, v_min)
        v_rd = v_rdc * 1000.0 * d / 1e3
        shear_detail = (f"{k_note}; {_ec2_rho_note(as_prov / (1000.0 * d), rho_l)}; "
                        f"{_ec2_vmin_note(v_rdc_calc, v_min)}")
        shear_expr = r"V_{Rd} = v_{Rd,c}\,b\,d"
    elif code == "BS8110":
        vc, rho100, depth_f, enh = _bs8110_vc(as_prov, d, fck)
        v_rd = vc * 1000.0 * d / 1e3
        shear_detail = _bs_vc_detail(as_prov, 1000.0, d, fck, 0.67,
                                     "the slab has no shear reinforcement", vc)
        shear_expr = r"V_{Rd} = v_c\,b\,d"
    else:  # ACI — Table 22.5.5.1 Eq (c), no shear reinforcement
        rho_w_raw = as_prov / (1000.0 * d)
        rho_w = min(rho_w_raw, 0.02)
        lam_s = _aci_lambda_s(d)
        vc = 0.66 * lam_s * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
        vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
        vc_used = min(vc, vc_cap)
        v_rd = 0.75 * vc_used * 1000.0 * d / 1e3
        rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                    if rho_w_raw > 0.02 else
                    f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
        cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = {vc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                    if vc > vc_cap else
                    f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = {vc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
        shear_detail = (f"{rho_note}; {_aci_lambda_s_note(d, lam_s)} (§22.5.5.1.3); "
                        f"{cap_note}; φV_c with φ = 0.75")
        shear_expr = r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,b\,d"
    if v_ed is not None:
        steps.append(_step(
            "One-way (beam) shear — critical section at the support",
            shear_expr,
            f"V_Ed = {v_ed:.1f} kN/m;  {shear_detail} → "
            f"{'V_Rd' if code in ('EC2', 'BS8110') else 'φV_c'} = {v_rd:.1f} {_KN_M} "
            f"(shear taken at the support — conservative, no deduction for the load within d of the support)",
            round(v_rd, 1), _KN_M, "slab_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))
        checks.assert_true("oneway_shear_adequate", v_ed <= v_rd,
                           f"one-way shear V_Ed = {v_ed:.1f} kN/m must not exceed V_Rd = {v_rd:.1f} kN/m")
    else:
        # H11 — the capacity is still computed from the provided steel; only
        # the demand is missing.
        steps.append(_step(
            "One-way (beam) shear capacity — no demand to compare",
            shear_expr,
            f"{shear_detail} → "
            f"{'V_Rd' if code in ('EC2', 'BS8110') else 'φV_c'} = {v_rd:.1f} {_KN_M} "
            f"(capacity from the provided steel; the demand V_Ed needs the load w_Ed, which was not given)",
            round(v_rd, 1), _KN_M, "slab_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))

    # ── Required depth for flexure (used as the bisection floor below) ───────
    if code == "ACI":
        beta1 = _aci_beta1(fck)
        rho_tc = 0.85 * fck * 0.375 * beta1 / fyk  # tension-controlled limit ρ
        denom = 0.90 * rho_tc * fyk * 1000.0 * (1.0 - 0.59 * rho_tc * fyk / fck)
        d_req_flex = math.sqrt(m_gov * 1.0e6 / denom)
    else:
        d_req_flex = math.sqrt(m_gov * 1.0e6 / (k_bal * 1000.0 * fck))

    # ── Deflection ────────────────────────────────────────────────────────────
    # The moment that governs deflection is the sagging moment at midspan
    # (the support moment for a cantilever) — BS 8110-1 §3.4.6.5 / EC2 §7.4.2.
    m_defl = m_sup if support == "cantilever" else m_span
    as_flex_defl = as_sup_flex if support == "cantilever" else as_span_flex
    if as_flex_defl is None:
        as_flex_defl = as_flex_gov

    def flex_steel_at(d_try: float):
        """Flexure steel (mm²/m) for the deflection-governing moment at a
        trial depth, or None when the section is over-reinforced there."""
        out, _reason = flex_steel(m_defl, d_try)
        return None if out is None else out[0]

    ld_actual = L_mm / d
    ld_allow = None
    d_req_defl = None
    if code == "BS8110":
        basic = _BS_BASIC[support]

        def mf_at(d_try: float):
            as_f = flex_steel_at(d_try)
            if as_f is None:
                return None
            as_p = as_prov if solve_for == "check" else max(as_f, as_min) if as_min is not None else as_f
            f_s = (5.0 / 8.0) * fyk * as_f / as_p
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
                r"\dfrac{L}{d} \le \text{basic} \times MF,\quad MF = 0.55 + \dfrac{477 - f_s}{120\,(0.9 + M/bd^{2})} \le 2.0",
                f"basic ratio = {basic:g} ({_SUPPORT_LABEL[support]}); f_s = (5/8)·{fyk:g}·(A_s,req/A_s,prov) = {f_s:.1f} MPa; "
                f"M/bd² = {mbd2:.4f} N/mm² → MF = {mf:.4f} → allowable L/d = {ld_allow:.2f} vs actual {ld_actual:.2f}",
                round(ld_allow, 2), None, "slab_bs8110_deflection", cite,
            ))
            checks.assert_true("deflection_adequate", ld_actual <= ld_allow,
                               f"span/effective-depth L/d = {ld_actual:.2f} must not exceed {ld_allow:.2f}")
            # Required depth: bisection on g(d) = L/d − basic·MF(d). g is
            # strictly decreasing in d (L/d falls, MF rises), so the root is
            # the depth at which the ratio is exactly satisfied. A fixed-point
            # iteration oscillates here — MF is very sensitive to d through
            # both M/bd² and f_s — so bisection is the honest solver.
            def _g_bs(d_try: float) -> float:
                got_t = mf_at(d_try)
                if got_t is None:
                    return float("inf")
                return L_mm / d_try - basic * got_t[0]

            if _g_bs(d_req_flex) <= 0:
                d_req_defl = d_req_flex  # deflection does not govern
            else:
                lo, hi = d_req_flex, max(2.0 * d_req_flex, L_mm / basic)
                while _g_bs(hi) > 0 and hi < 10.0 * L_mm:
                    hi *= 2.0
                if _g_bs(hi) > 0:
                    limitations.append("required depth for deflection could not be bracketed — reported d_req is the flexure depth only")
                    d_req_defl = None
                else:
                    for _ in range(60):
                        mid = 0.5 * (lo + hi)
                        if _g_bs(mid) > 0:
                            lo = mid
                        else:
                            hi = mid
                        if hi - lo < 0.01:
                            break
                    d_req_defl = 0.5 * (lo + hi)
    elif code == "EC2":
        kk = _EC2_K[support]
        rho0 = math.sqrt(fck) * 1e-3

        def allow_at(d_try: float):
            as_f = flex_steel_at(d_try)
            if as_f is None:
                return None
            rho = as_f / (1000.0 * d_try)
            if rho <= rho0:
                n_val = kk * (11.0 + 1.5 * math.sqrt(fck) * (rho0 / rho)
                              + 3.2 * math.sqrt(fck) * (rho0 / rho - 1.0) ** 1.5)
            else:
                # Eq 7.16b with ρ′ = 0 (no compression steel): the last term
                # (1/12)·√f_ck·√(ρ′/ρ₀) vanishes.
                n_val = kk * (11.0 + 1.5 * math.sqrt(fck) * rho0 / rho)
            as_p = as_prov if solve_for == "check" else max(as_f, as_min) if as_min is not None else as_f
            f3 = min((500.0 / fyk) * (as_p / as_f), 1.5)
            return min(n_val * f3, 40.0 * kk), n_val, f3, rho

        got = allow_at(d)
        if got is None:
            limitations.append("deflection not evaluated — the section is over-reinforced at this depth")
        else:
            ld_allow, n_val, f3, rho = got
            defl_expr = (r"\dfrac{l}{d} = K\left[11 + 1.5\sqrt{f_{ck}}\dfrac{\rho_0}{\rho} + 3.2\sqrt{f_{ck}}\left(\dfrac{\rho_0}{\rho} - 1\right)^{3/2}\right] \times F_3 \le 40K"
                         if rho <= rho0 else
                         r"\dfrac{l}{d} = K\left[11 + 1.5\sqrt{f_{ck}}\dfrac{\rho_0}{\rho - \rho'}\right] \times F_3 \le 40K,\quad \rho' = 0")
            steps.append(_step(
                "Deflection — limiting span/effective-depth ratio (EC2 §7.4.2, Eqs 7.16a/b)",
                defl_expr,
                f"K = {kk:g} ({_SUPPORT_LABEL[support]}); ρ = {rho:.6f}, ρ₀ = {rho0:.6f} ({'ρ ≤ ρ₀, Eq 7.16a' if rho <= rho0 else 'ρ > ρ₀, Eq 7.16b with ρ′ = 0'}) → N = {n_val:.2f}; "
                f"F₃ = 310/σ_s = {f3:.3f} → allowable l/d = {ld_allow:.2f} vs actual {ld_actual:.2f}",
                round(ld_allow, 2), None, "slab_ec2_deflection", cite,
            ))
            checks.assert_true("deflection_adequate", ld_actual <= ld_allow,
                               f"span/effective-depth l/d = {ld_actual:.2f} must not exceed {ld_allow:.2f}")
            # Required depth: bisection on g(d) = L/d − allowable(d), strictly
            # decreasing in d (L/d falls, N·F₃ rises), so the root is the depth
            # at which the ratio is exactly satisfied.
            def _g_ec2(d_try: float) -> float:
                got_t = allow_at(d_try)
                if got_t is None:
                    return float("inf")
                return L_mm / d_try - got_t[0]

            if _g_ec2(d_req_flex) <= 0:
                d_req_defl = d_req_flex  # deflection does not govern
            else:
                lo, hi = d_req_flex, max(2.0 * d_req_flex, L_mm / (40.0 * kk))
                while _g_ec2(hi) > 0 and hi < 10.0 * L_mm:
                    hi *= 2.0
                if _g_ec2(hi) > 0:
                    limitations.append("required depth for deflection could not be bracketed — reported d_req is the flexure depth only")
                    d_req_defl = None
                else:
                    for _ in range(60):
                        mid = 0.5 * (lo + hi)
                        if _g_ec2(mid) > 0:
                            lo = mid
                        else:
                            hi = mid
                        if hi - lo < 0.01:
                            break
                    d_req_defl = 0.5 * (lo + hi)
    else:  # ACI — Table 7.3.1.1 minimum overall thickness
        divisor = _ACI_DIVISOR[support]
        fy_factor = 0.4 + fyk / 700.0
        h_min = L_mm / divisor * fy_factor
        if h is None:
            limitations.append(
                "ACI deflection (Table 7.3.1.1 minimum thickness) not evaluated — "
                "the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Deflection — minimum thickness (ACI 318 Table 7.3.1.1)",
                r"h_{min} = \dfrac{\ell}{\text{divisor}}\left(0.4 + \dfrac{f_y}{700}\right)",
                "h_min not evaluated — overall depth h not supplied",
                0.0, _MM, "slab_aci_deflection", cite,
            ))
        else:
            steps.append(_step(
                "Deflection — minimum thickness (ACI 318 Table 7.3.1.1)",
                r"h \ge h_{min} = \dfrac{\ell}{\text{divisor}}\left(0.4 + \dfrac{f_y}{700}\right)",
                f"h_min = {L_mm:g}/{divisor:g}·(0.4 + {fyk:g}/700) = {h_min:.1f} mm vs h = {h:g} mm",
                round(h_min, 1), _MM, "slab_aci_deflection", cite,
            ))
            checks.assert_true("deflection_adequate", h >= h_min,
                               f"overall depth h = {h:g} mm must reach h_min = {h_min:.1f} mm")
            d_req_defl = h_min - (h - d)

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
        round(d_req, 1), _MM, "slab_d_req", cite,
    ))

    # ── Punching (two-way) shear — internal slab–column connection only ──────
    v_ed_punch = v_rd_punch = 0.0
    v_ed0 = v_rd_max = None
    if model.N_Ed is not None and w is not None:
        N = model.N_Ed
        bc, hc = model.bc, model.hc
        # Transverse steel for the punching steel ratio: provided, else the
        # code distribution requirement computed above (0 when unevaluated).
        as_trans = model.As_prov_trans if model.As_prov_trans is not None else (as_dist or 0.0)
        rho_main = min(as_prov / (1000.0 * d), 0.02)
        rho_trans = min(as_trans / (1000.0 * d), 0.02) if as_trans > 0 else 0.0
        rho_p = math.sqrt(rho_main * rho_trans) if rho_trans > 0 else rho_main
        if code == "EC2":
            u1 = 2.0 * (bc + hc) + 4.0 * math.pi * d
            a_in_m2 = (bc + 4.0 * d) * (hc + 4.0 * d) / 1e6
            v_net = max(N - w * a_in_m2, 0.0)
            beta_p = 1.15  # interior column, EC2 §6.4.3(6) recommended value
            v_ed_punch = beta_p * v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
            k, k_note = _ec2_k_note(d)
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_punch_calc = 0.18 / gc * k * (100.0 * rho_p * fck) ** (1.0 / 3.0)
            v_rd_punch = max(v_punch_calc, v_min)
            rho_main_raw = as_prov / (1000.0 * d)
            rho_trans_raw = as_trans / (1000.0 * d) if as_trans > 0 else 0.0
            if as_trans > 0:
                rho_p_note = f"ρ_l = √(ρ_main·ρ_trans) = {rho_p:.4f}" + (
                    " — the 0.02 cap bites in one or both directions"
                    if rho_main_raw > 0.02 or rho_trans_raw > 0.02
                    else " — below the 0.02 cap in both directions, so the cap does not bite")
            else:
                rho_p_note = f"ρ_l = {rho_p:.4f} — transverse steel not supplied, so the main-steel ratio alone is used" + (
                    " (above the 0.02 cap, so 0.0200 is used)" if rho_main_raw > 0.02
                    else " (below the 0.02 cap, so the cap does not bite)")
            u0 = 2.0 * (bc + hc)
            nu = 0.6 * (1.0 - fck / 250.0)
            v_rd_max = 0.5 * nu * fcd
            v_ed0 = beta_p * N * 1e3 / (u0 * d)
            steps.append(_step(
                "Punching shear (EC2 §6.4, control perimeter at 2d)",
                r"v_{Ed} = \dfrac{\beta\,V_{Ed}}{u_1\,d},\quad v_{Rd,c} = C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} \ge v_{min}",
                f"u₁ = 2({bc:g}+{hc:g}) + 4π·{d:g} = {u1:.0f} mm; V_Ed,net = {N:g} − {w:g}·{a_in_m2:.2f} = {v_net:.1f} kN; "
                f"v_Ed = 1.15·{v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed_punch:.4f} MPa;  {k_note}; {rho_p_note}; "
                f"{_ec2_vmin_note(v_punch_calc, v_min)}",
                round(v_ed_punch, 4), _MPA, "slab_ec2_punching", cite,
            ))
            steps.append(_step(
                "Shear at the column face (EC2 §6.4.5(3))",
                r"v_{Ed,0} = \dfrac{\beta\,V_{Ed}}{u_0\,d} \le v_{Rd,max} = 0.5\,\nu\,f_{cd}",
                f"u₀ = {u0:.0f} mm; v_Ed,0 = 1.15·{N:g}·10³/({u0:.0f}·{d:g}) = {v_ed0:.3f} MPa vs "
                f"v_Rd,max = 0.5·{nu:.3f}·{fcd:.2f} = {v_rd_max:.3f} MPa — "
                + ("v_Ed,0 ≤ v_Rd,max, so the column face is adequate"
                   if v_ed0 <= v_rd_max else "v_Ed,0 exceeds v_Rd,max, so the face check fails"),
                round(v_ed0, 3), _MPA, "slab_ec2_face", cite,
            ))
            checks.assert_true("face_shear_adequate", v_ed0 <= v_rd_max,
                               f"face shear v_Ed,0 = {v_ed0:.3f} MPa must not exceed v_Rd,max = {v_rd_max:.3f} MPa")
        elif code == "BS8110":
            u1 = 2.0 * (bc + hc) + 12.0 * d
            a_in_m2 = (bc + 3.0 * d) * (hc + 3.0 * d) / 1e6
            v_net = max(N - w * a_in_m2, 0.0)
            v_ed_punch = v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
            vc, rho100, depth_f, enh = _bs8110_vc(rho_p * 1000.0 * d, d, fck)
            u0 = 2.0 * (bc + hc)
            v_ed0 = N * 1e3 / (u0 * d)
            v_rd_max = min(0.8 * math.sqrt(min(fck, 40.0)), 5.0)
            v_rd_punch = vc
            v0_t1 = 0.8 * math.sqrt(min(fck, 40.0))
            v0_term = (f"0.8√f_cu = {v0_t1:.3f} ≤ 5, so the concrete term governs"
                       if v0_t1 <= 5.0 else
                       f"0.8√f_cu = {v0_t1:.3f} > 5, so the 5 N/mm² ceiling governs")
            if fck > 40.0:
                v0_term = f"f_cu = {fck:g} above 40, so 40 is used; " + v0_term
            steps.append(_step(
                "Punching shear (BS 8110-1 §3.7.7, first perimeter at 1.5d)",
                r"v = \dfrac{V}{u_1\,d} \le v_c",
                f"u₁ = 2({bc:g}+{hc:g}) + 12·{d:g} = {u1:.0f} mm; V_net = {N:g} − {w:g}·{a_in_m2:.2f} = {v_net:.1f} kN; "
                f"v = {v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed_punch:.4f} MPa;  "
                + _bs_vc_detail(rho_p * 1000.0 * d, 1000.0, d, fck, 0.67,
                                "the slab has no shear reinforcement", vc),
                round(v_ed_punch, 4), _MPA, "slab_bs8110_punching", cite,
                note="v_c is BS 8110-1 Table 3.8",
            ))
            steps.append(_step(
                "Shear at the column face (BS 8110-1 §3.7.7.2)",
                r"v_0 = \dfrac{N}{u_0\,d} \le \min(0.8\sqrt{f_{cu}},\, 5)",
                f"u₀ = {u0:.0f} mm; v₀ = {N:g}·10³/({u0:.0f}·{d:g}) = {v_ed0:.3f} MPa vs "
                f"min(0.8√{min(fck, 40.0):g}, 5) = {v_rd_max:.3f} MPa — {v0_term}"
                + ("; v₀ ≤ the limit, so the column face is adequate"
                   if v_ed0 <= v_rd_max else "; v₀ exceeds the limit, so the face check fails"),
                round(v_ed0, 3), _MPA, "slab_bs8110_face", cite,
            ))
            checks.assert_true("face_shear_adequate", v_ed0 <= v_rd_max,
                               f"face shear v_0 = {v_ed0:.3f} MPa must not exceed {v_rd_max:.3f} MPa")
        else:  # ACI — §22.6.4.1 (d/2), Table 22.6.5.2
            bo = 2.0 * (bc + hc) + 4.0 * d
            a_in_m2 = (bc + d) * (hc + d) / 1e6
            v_net = max(N - w * a_in_m2, 0.0)
            v_ed_punch = v_net * 1e3 / (bo * d) if v_net > 0 else 0.0
            beta_c = max(bc, hc) / min(bc, hc)
            alpha_s = 40.0  # interior column
            lam_s = _aci_lambda_s(d)
            vc1 = 0.33 * math.sqrt(fck)
            vc2 = 0.17 * (1.0 + 2.0 / beta_c) * math.sqrt(fck)
            vc3 = 0.083 * (2.0 + alpha_s * d / bo) * math.sqrt(fck)
            vc = lam_s * min(vc1, vc2, vc3)
            v_rd_punch = 0.75 * vc
            steps.append(_step(
                "Punching shear (ACI 318 §22.6, critical perimeter at d/2)",
                r"v_u = \dfrac{V_u}{b_o\,d},\quad v_c = \lambda_s\min\!\left(0.33,\ 0.17(1+\tfrac{2}{\beta}),\ 0.083(2+\tfrac{\alpha_s d}{b_o})\right)\lambda\sqrt{f'_c}",
                f"b_o = 2({bc:g}+{hc:g}) + 4·{d:g} = {bo:.0f} mm; V_u,net = {N:g} − {w:g}·{a_in_m2:.2f} = {v_net:.1f} kN; "
                f"v_u = {v_ed_punch:.4f} MPa;  {_aci_lambda_s_note(d, lam_s)} (§22.5.5.1.3); "
                f"v_c = min({vc1:.3f}, {vc2:.3f}, {vc3:.3f})·{lam_s:.3f} = {vc:.4f} MPa ({_aci_punch_gov(vc1, vc2, vc3)}) → "
                f"φv_c = 0.75·{vc:.4f} = {v_rd_punch:.4f} MPa",
                round(v_ed_punch, 4), _MPA, "slab_aci_punching", cite,
            ))
        checks.assert_true("punching_adequate", v_ed_punch <= v_rd_punch,
                           f"punching stress v_Ed = {v_ed_punch:.4f} MPa must not exceed v_Rd = {v_rd_punch:.4f} MPa")
    else:
        if model.N_Ed is not None:
            limitations.append(
                "punching shear not evaluated — the column load was given but the design load w_Ed was not, so V_Ed,net cannot be formed; give w_Ed (or the component loads) to check it"
            )
            steps.append(_step(
                "Punching shear — not evaluated",
                r"v_{Ed} = \dfrac{V_{Ed}}{u_1\,d}",
                "the column load was given but the design load w_Ed was not — V_Ed,net cannot be formed",
                0.0, _MPA, "slab_bs8110_punching" if code == "BS8110" else "slab_ec2_punching" if code == "EC2" else "slab_aci_punching", cite,
            ))
        else:
            limitations.append(
                "punching shear not evaluated — no column load N_Ed supplied; supply N_Ed + b_c to check "
                "the internal slab–column connection (flat slab)"
            )
            steps.append(_step(
                "Punching shear — not evaluated",
                r"v_{Ed} = \dfrac{V_{Ed}}{u_1\,d}",
                "no column load N_Ed supplied — the slab–column connection is not checked",
                0.0, _MPA, "slab_bs8110_punching" if code == "BS8110" else "slab_ec2_punching" if code == "EC2" else "slab_aci_punching", cite,
            ))

    # ── Governing utilisation ──────────────────────────────────────────────────
    utils = {}
    if v_ed is not None:
        utils["one-way shear"] = v_ed / v_rd if v_rd else 0.0
    if ld_allow is not None:
        utils["deflection"] = ld_actual / ld_allow
    elif code == "ACI" and h is not None:
        utils["deflection"] = h_min / h
    if model.N_Ed is not None and w is not None:
        utils["punching"] = (v_ed_punch / v_rd_punch) if v_rd_punch else 0.0
        if v_ed0 is not None and v_rd_max:
            utils["face shear"] = v_ed0 / v_rd_max
    if util_flex is not None:
        utils["flexure"] = util_flex
    if solve_for == "check" and as_min is not None:
        utils["minimum steel"] = as_min / as_prov
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    # Governing punching perimeter (EC2 §6.4 only): the search over the
    # code's two control perimeters — the column face (u0, §6.4.5(3)) and
    # the control perimeter at 2d (u1, §6.4.2). The governing one is the
    # highest utilisation, not an assumed perimeter. Both utilisations are
    # already in `utils` ("punching" and "face shear"); this names the
    # winner, with its distance from the face, so the result can show it
    # labelled. Ties go to 2d — the code's control perimeter. (Only when
    # a column load was supplied: without N_Ed there is no punching check
    # and no "punching"/"face shear" entries in `utils`.)
    gov_punch: tuple[str, float] | None = None
    if code == "EC2" and "punching" in utils and "face shear" in utils:
        gov_punch = ("2d", 2.0 * d) if utils["punching"] >= utils["face shear"] else ("face", 0.0)
    punch_note = (
        f"; governing punching perimeter (EC2 §6.4): {'at 2d (u₁)' if gov_punch[0] == '2d' else 'column face (u₀)'}"
        if gov_punch is not None
        else ""
    )
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{V_{Ed}}{V_{Rd}},\ \dfrac{L/d}{(L/d)_{allow}},\ \dfrac{v_{Ed}}{v_{Rd}},\ \dfrac{M_{Ed}}{M_{Rd}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})" + punch_note,
        round(utilisation, 3), None, "slab_moments", cite,
    ))

    # ── Slab-section plot ────────────────────────────────────────────────────
    # Longitudinal section of the 1 m strip: effective span L, support
    # condition, overall depth h (None when not supplied), effective depth
    # d, span (sagging) and support (hogging) moments with the required
    # steel, shear at the support and the required depth. Every value is
    # one this run already computed — the renderer draws them, it never
    # derives an engineering number. The punching column, when supplied,
    # is carried for the caption only: its position along the span is not
    # an input, so no column is drawn.
    plot = {
        "kind": "slab_oneway",
        "code": code,
        "mode": solve_for,
        "support": support,
        "L": round(L_mm, 1),
        "w": w,
        "d": d,
        "h": h,
        "unit": _MM,
        "M_span": round(m_span, 3),
        "M_sup": round(m_sup, 3),
        "A_s_req": round(as_req, 1),
        "A_s_dist": round(as_dist, 1) if as_dist is not None else None,
        "V_Ed": round(v_ed, 1) if v_ed is not None else 0.0,
        "V_Rd": round(v_rd, 1),
        "d_req": round(d_req, 1),
        "column": ({"N": model.N_Ed, "bc": model.bc, "hc": model.hc}
                   if model.N_Ed is not None else None),
        "utilisation": round(utilisation, 3),
    }

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "M_Ed", "symbol": "M_{Ed}", "value": round(m_gov, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "A_s_req", "symbol": "A_s", "value": round(as_req, 1), "unit": _MM2M, "classification": "result"},
        {"key": "A_s_dist", "symbol": "A_{s,trans}", "value": round(as_dist, 1) if as_dist is not None else 0.0, "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(v_ed, 1) if v_ed is not None else 0.0, "unit": _KN_M, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c", "value": round(v_rd, 1), "unit": _KN_M, "classification": "result"},
        {"key": "d_req", "symbol": "d_{req}", "value": round(d_req, 1), "unit": _MM, "classification": "result"},
        {"key": "v_Ed_punch", "symbol": "v_{Ed}", "value": round(v_ed_punch, 4), "unit": _MPA, "classification": "result"},
        {"key": "v_Rd_punch", "symbol": "v_{Rd}", "value": round(v_rd_punch, 4), "unit": _MPA, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]
    # EC2 only: the governing punching perimeter, found by the search over
    # the face and 2d perimeters above — labelled with its distance from
    # the column face (0 at the face, 2d at the control perimeter). Other
    # codes keep their own single perimeters and get no such row; without
    # a column load there is no punching check at all.
    if gov_punch is not None:
        gov_punch_name, gov_punch_dist = gov_punch
        results.insert(
            len(results) - 1,
            {
                "key": "governing_punching_perimeter",
                "symbol": r"u_{gov}",
                "label": (
                    "Governing punching perimeter (EC2 §6.4) — control perimeter at 2d (u₁)"
                    if gov_punch_name == "2d"
                    else "Governing punching perimeter (EC2 §6.4) — column face (u₀)"
                ),
                "value": round(gov_punch_dist, 1),
                "unit": _MM,
                "classification": "result",
            },
        )

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    parameters.append({"symbol": "support", "name": "Support condition", "value": _SUPPORT_LABEL[support], "unit": "", "role": "given"})
    parameters.append({"symbol": "L", "name": "Effective span", "value": f"{L_mm:g}", "unit": _MM, "role": "given"})
    if w is not None:
        parameters.append({"symbol": "w_{Ed}", "name": "Total design load (incl. self-weight)", "value": f"{w:g}", "unit": "kN/m²", "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "M_{span}", "name": "Design span moment (sagging)", "value": f"{m_span:.3f}", "unit": _KNM_M, "role": "given" if moments_direct else "derived"})
    parameters.append({"symbol": "M_{sup}", "name": "Design support moment (hogging)", "value": f"{m_sup:.3f}", "unit": _KNM_M, "role": "given" if moments_direct else "derived"})
    if solve_for == "design":
        if as_span_flex is not None:
            parameters.append({"symbol": "A_s", "name": "Required bottom steel, span", "value": f"{as_span_flex:.1f}", "unit": _MM2M, "role": "derived"})
        if as_sup_flex is not None:
            parameters.append({"symbol": "A_s", "name": "Required top steel, support", "value": f"{as_sup_flex:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_s", "name": "Required main steel (governing)", "value": f"{as_req:.1f}", "unit": _MM2M, "role": "derived"})
    if bars_proposal is not None:
        parameters.append({"symbol": "A_{s,prov}", "name": "Proposed bars (suggestion)", "value": f"{bars_proposal['label']} ({bars_proposal['as_prov']:.1f} {_MM2M})", "unit": "", "role": "derived"})
    if as_dist is not None:
        parameters.append({"symbol": "A_{s,trans}", "name": "Transverse / distribution steel", "value": f"{as_dist:.1f}", "unit": _MM2M, "role": "derived"})
    if solve_for == "check":
        parameters.append({"symbol": "A_{s,prov}", "name": "Provided main steel", "value": f"{as_prov:.1f}", "unit": _MM2M, "role": "given"})
        parameters.append({"symbol": "M_{Rd}", "name": "Moment capacity of the provided steel", "value": f"{m_rd:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    if v_ed is not None:
        parameters.append({"symbol": "V_{Ed}", "name": "Design shear (per metre)", "value": f"{v_ed:.1f}", "unit": _KN_M, "role": "derived"})
    parameters.append({"symbol": "d_{req}", "name": "Required effective depth (flexure + deflection)", "value": f"{d_req:.1f}", "unit": _MM, "role": "derived"})
    if model.N_Ed is not None:
        parameters.append({"symbol": "N_{Ed}", "name": "Design column load (punching)", "value": f"{model.N_Ed:g}", "unit": "kN", "role": "given"})
        parameters.append({"symbol": "b_c \\times h_c", "name": "Column size", "value": f"{model.bc:g} × {model.hc:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "one-way slab designed as a 1 m wide strip; moments and shears from elastic analysis of the stated single-span support condition",
        ("the design moments M_span and M_sup were given directly — no design load w_Ed was supplied"
         if moments_direct
         else ("the design load w_Ed is the total design load including the slab self-weight — the module adds it from the slab depth when the component loads are given"
         if model.load_buildup is not None
         else "the design load w_Ed is the total design load including the slab self-weight — the module does not add self-weight")),
        ("EC2 rectangular concrete stress block; plane sections remain plane" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane" if code == "BS8110"
         else "ACI 318 Whitney stress block; plane sections remain plane"),
        "no shear reinforcement in the slab — shear is carried by the concrete alone",
        ("shear is checked at the support (conservative — no deduction for the load within d of the support)"
         if v_ed is not None
         else "one-way shear is not checked in this run — the load w_Ed was not given (see limitations)"),
    ]
    if solve_for == "design":
        assumptions.append("design mode: the steel is sized for the governing moment; span steel is bottom steel, support steel is top steel")
    else:
        assumptions.append("check mode: the same provided steel per metre is assumed top and bottom (span and support)")
    limitations.extend([
        "two-way slab moments by coefficient tables are outside this module — use struct.rc_slab_two_way (BS 8110 Tables 3.13/3.14) or struct.rc_slab_ddm (ACI 318 Direct Design Method §8.10); EC2 has no coefficient table (analysis / yield-line)",
        "continuous multi-span moments from code coefficient tables (BS 8110 Table 3.12 §3.5.2.4, ACI 318 Table 6.5.2) are not applied — the stated support conditions are single-span idealisations",
        "prestressing, openings, edge/corner columns for punching and moment transfer at the slab–column connection are outside this module",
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
            module_key="struct.rc_slab",
            module_version=VERSION,
            formula_id="slab_moments" if solve_for == "design" else "slab_moment_capacity",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_slab",
        version=VERSION,
        domain="structural",
        schema=RcSlabInput,
        fn=run,
        output_keys=["M_Ed", "A_s_req", "A_s_dist", "V_Ed", "V_Rd", "d_req", "v_Ed_punch", "v_Rd_punch", "governing_punching_perimeter", "utilisation"],
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "bs8110_fcd",
            "bs8110_fyd",
            "aci_beta1",
            "slab_moments",
            "slab_design_steel",
            "slab_moment_capacity",
            "load_buildup_gk",
            "load_buildup_qk",
            "load_buildup_uls",
            "load_buildup_sls",
            "effective_depth",
            "bars_to_area",
            "bars_proposal",
            "rc_min_steel",
            "bs8110_min_steel",
            "aci_min_slab_steel",
            "slab_dist_steel",
            "slab_oneway_shear",
            "bs8110_vc",
            "slab_bs8110_deflection",
            "slab_ec2_deflection",
            "slab_aci_deflection",
            "slab_ec2_punching",
            "slab_bs8110_punching",
            "slab_aci_punching",
            "slab_ec2_face",
            "slab_bs8110_face",
            "slab_d_req",
        ],
    )
)
