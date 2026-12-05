"""struct.pad_footing — design or check of a concentric square/rectangular
reinforced-concrete pad footing under a square/rectangular column, for **any
of three design codes**.

Scope (v0.1.0): concentric axial load only (no moment, no eccentricity),
uniform bearing pressure, no shear reinforcement. Design mode sizes a SQUARE
pad from N/q (rounded up to the next 50 mm) and the required bottom steel per
metre each way; check mode verifies a given footing and provided steel. A
rectangular pad is sized by hand and verified in check mode.

Code
----
* **BS 8110-1:1997 §3.11 (bases)** — plan size from the allowable bearing
  pressure; bending at the column face (§3.11.2.2, §3.4.4.4, K′ = 0.156);
  beam shear across the width (§3.11.3.3/§3.11.3.4, v_c from Table 3.8);
  punching on the 1.5d perimeter (§3.7.7, square-cornered perimeters);
  shear at the column face ≤ min(0.8√f_cu, 5); bar concentration §3.11.3.2;
  minimum steel Table 3.25. fck is read as the cube strength f_cu. Target
  edition: the final amended BS 8110-1:1997 (Amendment 3, 2005).
* **EC2** (BS EN 1992-1-1) — bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c), punching §6.4 (control perimeter at 2d,
  β = 1.15 for an interior column, face limit v_Rd,max = 0.5·ν·f_cd);
  the design bearing resistance is supplied under BS EN 1997-1 §6.
* **ACI 318 Ch. 13** — flexure at the column face (§13.2.7.1), one-way shear
  at d from the face (§13.2.7.2, Table 22.5.5.1(c)), punching on the d/2
  perimeter (§22.6.4.1, Table 22.6.5.2), minimum steel §13.3.3.2 /
  Table 24.4.3.2, φ = 0.90 flexure / 0.75 shear; λ_s = 1.0 for footings
  (§13.2.6.2), λ = 1.0 (normalweight). fck is read as f'_c.

The allowable / design bearing pressure is a geotechnical value (BS 8004 /
BS EN 1997-1 §6 basis) supplied by the user — this module does not compute
bearing capacity (see geotech.bearing_capacity). One design load N_Ed is used
for both the plan sizing and the RC design; strictly, BS 8110 sizes the plan
on service loads and designs the RC on ultimate loads — if the two differ
materially, run the sizing on the service load and the RC checks on the
factored load and take the larger plan / deeper section. The footing's own
self-weight is not included in N_Ed.

The run also emits one ``footing_plan`` plot: the footing outline B×L, the
column, the bending section at the column face, the one-way shear section
at d from the face, and the punching perimeter — every dimension a value
this run already computed (plan size, column, d, the code's punching
offset). The plot also carries the overall depth ``h`` when it was
supplied (``None`` when it was not), so the 3D view can draw the block to
its true thickness instead of to the effective depth d. A run that fails
before any result exists (``_fail``) carries no plot; a run with results —
even an anomaly — carries the plan of the footing it checked.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A footing that cannot carry the demand, or a
geometry that is impossible, is reported honestly rather than fabricated.
The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    bar_area,
    compute_load_buildup,
    effective_depth,
    force_to_kn,
    length_to_mm,
    parse_bar_spec,
    propose_bars,
    stress_to_mpa,
    upstream_step,
)
from ...core.validation import Checks
from ...core.assumption_impact import AssumptionImpactDeclaration, BoundarySpec
from ...schemas.structural.pad_footing import PadFootingInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MM2M = "mm²/m"
_MPA = "MPa"
_KPA = "kPa"
_KN = "kN"
_KNM_M = "kN·m/m"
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



def _ceil_to(value: float, step: float) -> float:
    return math.ceil(value / step - 1e-9) * step


def _bs8110_vc(as_per_m: float, d: float, fcu: float) -> tuple[float, float, float, float]:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²) for a 1 m
    strip (b_v = 1000 mm), mirroring the implementation in rc_beam_shear.

    * 100·A_s/(b_v·d) is capped at 3;
    * (400/d)^(1/4) is floored at 0.67 — a pad footing has no shear
      reinforcement, so the 1.0 floor for links providing ≥ 0.4 N/mm² does
      not apply;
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


def _fctm(fck: float) -> float:
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI)."""
    if fc <= 28.0:
        return 0.85
    return max(0.65, 0.85 - 0.05 * (fc - 28.0) / 7.0)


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
            "concentric axial load only; uniform bearing pressure over the base",
            "no shear reinforcement in the footing",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.pad_footing",
            module_version=VERSION,
            formula_id="pad_face_moment",
            standard_citation=standard_citation,
        ),
    }


def run(model: PadFootingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    if model.upstream is not None:
        # H6 — the allowable bearing pressure carried forward from the
        # bearing-capacity run.
        up = model.upstream
        model = model.model_copy(update={"q_allow": float(up.value)})
        steps.append(upstream_step(up.module_key, up.output_key, float(up.value), "kPa", up.label))

    code = model.code
    solve_for = model.solve_for
    cite = standard_citation

    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('N_Ed', "N_{Ed}", 'Design column load N_Ed', 'force'),
        ('q_allow', "q_{allow}", 'Allowable bearing pressure q_allow', 'press'),
        ('B', "B", 'Footing width B', 'len'),
        ('L', "L", 'Footing length L', 'len'),
        ('bc', "b_c \\times h_c", 'Column width b_c', 'len'),
        ('hc', "b_c \\times h_c", 'Column depth h_c', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('h', "h", 'Overall depth h', 'len'),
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
    # ── H1/H2/H3 preamble: resolve the load, the depth and the steel first ───
    h = model.h
    if model.d_from is not None:
        dd = effective_depth(model.d_from.h, model.d_from.cover, model.d_from.bar_dia, model.d_from.layers)
        steps.append(_step(
            "Effective depth d from the overall depth",
            dd["formula"],
            dd["substituted"] + f" = {dd['d']:.1f} mm",
            dd["d"], _MM, "effective_depth", cite,
        ))
        d = dd["d"]
        if h is None:
            h = model.d_from.h
    else:
        d = model.d
    if model.load_buildup is not None:
        bu = model.load_buildup
        bu_out = compute_load_buildup(
            bu.components, code, "kN",
            self_weight=bu.self_weight, self_weight_label=bu.self_weight_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        N = bu_out["w_ed"]  # kN
        if solve_for == "design":
            limitations.append(
                "the footing's own self-weight is not in N_Ed — the plan size is the answer, so its weight cannot be derived before sizing; add it if it is material"
            )
        elif model.B is not None and h is not None:
            # Check mode: the plan is known, so the self-weight is derivable.
            sw_kn = 25.0 * (model.B / 1000.0) * (model.L / 1000.0) * (h / 1000.0)
            steps.append(_step(
                "Footing self-weight (25 kN/m³)",
                r"W = \gamma_c\,B\,L\,h",
                f"W = 25 × {model.B / 1000.0:g} × {model.L / 1000.0:g} × {h / 1000.0:g} = {sw_kn:.1f} kN — "
                "stated for the record; it is NOT added to N_Ed, which the exam gives as the column load",
                round(sw_kn, 1), _KN, "self_weight", cite,
            ))
    else:
        N = model.N_Ed            # kN
    as_prov_input = model.As_prov
    as_prov_l_input = model.As_prov_L
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        steps.append(_step(
            "Provided steel from the bar notation (BS 4449 Table 7 bar areas)",
            r"A_s = n\,A_\phi",
            f"{spec['label']} → A_s = {spec['n']} × {bar_area(spec['dia']):g} = {spec['area']:.1f} mm² (each direction)",
            spec["area"], _MM2, "bars_to_area", cite,
        ))
        as_prov_input = spec["area"]
        as_prov_l_input = spec["area"]
    q_allow = model.q_allow  # kPa (= kN/m²)
    bc, hc = model.bc, model.hc
    fck, fyk = model.fck, model.fyk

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
        steps.append(_step(
            "Rectangular stress-block factors (EC2 §3.1.7)",
            r"\lambda,\ \eta,\ \varepsilon_{cu}",
            f"f_ck = {fck:g} MPa → λ = {lam:.4f}, η = {eta:.4f}, ε_cu = {eps_cu:.4f}  "
            + ("(f_ck ≤ 50 MPa, so λ, η stay at their constant values and ε_cu = 0.0035)"
               if fck <= 50.0 else
               "(f_ck > 50 MPa, so λ and η reduce and ε_cu falls with strength)"),
            round(lam, 4), None, "rc_stress_block", cite,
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

    # ── Plan size ──────────────────────────────────────────────────────────────
    if solve_for == "design":
        a_req_m2 = N / q_allow
        b_req_mm = math.sqrt(a_req_m2) * 1000.0
        b_min_mm = bc + 100.0  # at least 50 mm projection past the column each side
        B = _ceil_to(max(b_req_mm, b_min_mm), 50.0)
        L = B
        steps.append(_step(
            "Required plan area and square plan size",
            r"A_{req} = \dfrac{N_{Ed}}{q_{allow}},\quad B = \sqrt{A_{req}}",
            f"A_req = {N:g}/{q_allow:g} = {a_req_m2:.3f} m² → B_req = {b_req_mm:.0f} mm; "
            f"minimum {b_min_mm:.0f} mm (50 mm past the column) → B = L = {B:.0f} mm (rounded up to the next 50 mm)"
            + (f"; B_req = {b_req_mm:.0f} mm ≥ the {b_min_mm:.0f} mm minimum, so the required area governs"
               if b_req_mm >= b_min_mm else
               f"; B_req = {b_req_mm:.0f} mm < the {b_min_mm:.0f} mm minimum, so the column minimum governs — the footing is bigger than the bearing needs"),
            round(B, 1), _MM, "pad_plan_size", cite,
        ))
    else:
        B, L = model.B, model.L
        a_prov_m2 = B * L / 1e6
        steps.append(_step(
            "Provided plan area",
            r"A = B\,L",
            f"A = {B:g}·{L:g}/10⁶ = {a_prov_m2:.4f} m²",
            round(a_prov_m2, 4), "m²", "pad_plan_size", cite,
        ))

    a_prov_m2 = B * L / 1e6
    q_app = N / a_prov_m2  # kPa
    steps.append(_step(
        "Applied bearing pressure",
        r"q = \dfrac{N_{Ed}}{A}",
        f"q = {N:g}/{a_prov_m2:.4f} = {q_app:.2f} {_KPA}  (allowable {q_allow:g} kPa → utilisation {q_app / q_allow:.3f})"
        + ("; q ≤ q_allow, so the bearing is adequate"
           if q_app <= q_allow else
           "; q exceeds q_allow, so the footing is too small — enlarge the plan or improve the ground"),
        round(q_app, 2), _KPA, "pad_bearing_pressure", cite,
    ))
    checks.assert_true("bearing_adequate", q_app <= q_allow,
                       f"applied pressure q = {q_app:.2f} kPa must not exceed q_allow = {q_allow:g} kPa")

    # ── Bending at the column face, per direction ──────────────────────────────
    # Cantilever length past the column face, in metres; the moment per metre
    # width of strip is q·l_c²/2 (uniform pressure on the overhang).
    lc_B = (B - bc) / 2000.0   # m, B-direction cantilever
    lc_L = (L - hc) / 2000.0   # m, L-direction cantilever
    m_B = q_app * lc_B ** 2 / 2.0   # kN·m/m
    m_L = q_app * lc_L ** 2 / 2.0
    steps.append(_step(
        "Bending moment at the column face",
        r"M = \dfrac{q\,l_c^{2}}{2},\quad l_c = \dfrac{B - b_c}{2}",
        f"B-direction: l_c = ({B:g}−{bc:g})/2 = {lc_B * 1000:.0f} mm → M = {q_app:.2f}·{lc_B:.3f}²/2 = {m_B:.3f} {_KNM_M};  "
        f"L-direction: l_c = ({L:g}−{hc:g})/2 = {lc_L * 1000:.0f} mm → M = {m_L:.3f} {_KNM_M}",
        round(max(m_B, m_L), 3), _KNM_M, "pad_face_moment", cite,
        note=f"governing: {'B' if m_B >= m_L else 'L'}-direction — the larger of the two face moments",
    ))
    m_gov = max(m_B, m_L)

    def strip_steel(m_knm: float):
        """Required bottom steel per metre of strip for moment ``m_knm``
        (kN·m/m), on a 1000 mm strip. Returns (As_per_m, x, z, k_or_rn)."""
        M = m_knm * 1.0e6  # N·mm per m strip
        bw = 1000.0
        if code == "ACI":
            phi = 0.90
            Rn = M / (phi * bw * d * d)
            if 2.0 * Rn / (0.85 * fck) >= 1.0:
                return None, f"R_n = {Rn:.3f} MPa reaches the Whitney-block limit 0.85f'_c/2 — the section is too shallow for the moment even before steel is sized"
            rho = (0.85 * fck / fyk) * (1.0 - math.sqrt(1.0 - 2.0 * Rn / (0.85 * fck)))
            As = rho * bw * d
            a = As * fyk / (0.85 * fck * bw)
            c = a / beta1
            eps_t = eps_cu * (d - c) / c
            z = d - a / 2.0
            return (As, c, z, Rn, z), eps_t
        K = M / (bw * d * d * fck)
        K_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
        if K > K_bal:
            return None, (
                f"K = {K:.4f} exceeds the balanced limit K′ = {K_bal:.4f} "
                f"({'0.156, BS 8110-1 §3.4.4.4' if code == 'BS8110' else 'EC2 ductility limit'}) — "
                "a pad footing is not doubly reinforced; deepen the footing (increase d) or enlarge the plan"
            )
        disc = d * d - 2.0 * M / (sigma * bw)
        a0 = d - math.sqrt(disc)
        z_unc = d - a0 / 2.0
        z = min(z_unc, 0.95 * d)
        As = M / (fyd * z)
        a = As * fyd / (sigma * bw)
        x = a / beta
        return (As, x, z, K, z_unc), None

    # Flexure steel per direction (governing direction first in the trace).
    dir_results: dict[str, dict] = {}
    for tag, m_dir in (("B", m_B), ("L", m_L)):
        out, extra = strip_steel(m_dir)
        if out is None:
            limitations.append(extra + " — section too small for the demand")
            checks.assert_true("section_adequate", False, extra)
            return _fail(model, steps, checks, limitations, cite)
        As_flex, x_dir, z_dir, k_dir, z_unc_dir = out
        dir_results[tag] = {"As_flex": As_flex, "x": x_dir, "z": z_dir, "k": k_dir, "z_unc": z_unc_dir, "M": m_dir}
        if code == "ACI":
            dir_results[tag]["eps_t"] = extra

    # One ductility / tension-control check for the governing (largest x/d)
    # direction — a single check name, not one per direction.
    if code == "ACI":
        eps_gov = min(dir_results["B"]["eps_t"], dir_results["L"]["eps_t"])
        if eps_gov < 0.005:
            limitations.append(
                f"the section is not tension-controlled (ε_t = {eps_gov:.4f} < 0.005) — "
                "deepen the footing (increase d) so φ = 0.90 applies"
            )
            checks.assert_true("tension_controlled", False, f"ε_t = {eps_gov:.4f} must reach 0.005")
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("tension_controlled", True, f"ε_t = {eps_gov:.4f} ≥ 0.005 (tension-controlled, φ = 0.90)")
    else:
        xd_gov = max(dir_results["B"]["x"] / d, dir_results["L"]["x"] / d)
        checks.assert_true("section_ductile", xd_gov <= xd_lim,
                           f"x/d = {xd_gov:.4f} must not exceed {xd_lim:g}")

    # K' only exists for the BS/EC2 branches (ACI has no xd_lim).
    k_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0) if code != "ACI" else 0.0
    if code == "ACI":
        steps.append(_step(
            "Required bottom steel (flexure, Whitney block)",
            r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
            f"B: R_n = {dir_results['B']['k']:.4f} MPa → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm);  "
            f"R_n = {dir_results['B']['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
            f"L: R_n = {dir_results['L']['k']:.4f} MPa → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm);  "
            f"R_n = {dir_results['L']['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
            f"ε_t = {eps_gov:.4f} ≥ 0.005, so tension-controlled — φ = 0.90 stands",
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pad_design_steel", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"B: K = {dir_results['B']['k']:.4f} (K′ = 0.1558) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], k_bal, code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], k_bal, code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pad_design_steel", cite,
        ))
    else:
        steps.append(_step(
            "Required bottom steel (flexure, EC2 §6.1)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"B: K = {dir_results['B']['k']:.4f} (K′ = 0.1673) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], k_bal, code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], k_bal, code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "pad_design_steel", cite,
        ))

    # ── Minimum steel per metre ────────────────────────────────────────────────
    as_min_B = as_min_L = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min_B = as_min_L = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
        steps.append(_step(
            "Minimum bottom steel (EC2 §9.2.1.1)",
            r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d",
            f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min_B:.1f} {_MM2M} each way  "
            + f"(0.26·f_ctm/f_yk = {0.26 * fctm / fyk:.5f} vs 0.0013 — the "
              f"{'first' if 0.26 * fctm / fyk >= 0.0013 else 'second'} term governs)",
            round(as_min_B, 1), _MM2M, "rc_min_steel", cite,
        ))
    elif code == "BS8110":
        if h is None:
            limitations.append(
                "BS 8110 minimum steel (Table 3.25) not evaluated — it is on the gross area "
                "A_c = b·h and the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Minimum bottom steel (BS 8110-1 Table 3.25)",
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
                    "Minimum bottom steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"A_s,min not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)",
                    0.0, _MM2M, "bs8110_min_steel", cite,
                ))
            else:
                as_min_B = as_min_L = pct * 1000.0 * h
                steps.append(_step(
                    "Minimum bottom steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min_B:.1f} {_MM2M} each way",
                    round(as_min_B, 1), _MM2M, "bs8110_min_steel", cite,
                ))
    else:  # ACI — §13.3.3.2 / Table 24.4.3.2 (shrinkage & temperature minimum)
        if h is None:
            limitations.append(
                "ACI minimum steel (§13.3.3.2 / Table 24.4.3.2) not evaluated — it is on "
                "the gross area A = b·h and the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Minimum bottom steel (ACI 318 §13.3.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                "A_s,min not evaluated — overall depth h not supplied",
                0.0, _MM2M, "aci_min_footing_steel", cite,
            ))
        else:
            # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
            # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat
            # 0.0018 overstated the minimum by up to 19% at higher grades
            # (audit finding W2).
            rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_min_B = as_min_L = rate * 1000.0 * h
            steps.append(_step(
                "Minimum bottom steel (ACI 318 §13.3.3.2, Table 24.4.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → "
                f"A_s,min = {rate:.4f}·1000·{h:g} = {as_min_B:.1f} {_MM2M} each way",
                round(as_min_B, 1), _MM2M, "aci_min_footing_steel", cite,
            ))

    # Required steel per direction = flexure, not less than the minimum.
    as_req_B = dir_results["B"]["As_flex"]
    as_req_L = dir_results["L"]["As_flex"]
    if as_min_B is not None:
        as_req_B = max(as_req_B, as_min_B)
        as_req_L = max(as_req_L, as_min_L)
        checks.assert_true("minimum_reinforcement", True, f"A_s,req = {max(as_req_B, as_req_L):.1f} mm²/m meets A_s,min = {as_min_B:.1f} mm²/m")
    as_req_gov = max(as_req_B, as_req_L)
    steps.append(_step(
        "Required steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        "B-direction: " + _gov_sub(dir_results["B"]["As_flex"], as_min_B, as_req_B, "design", None, _MM2M)
        + ";  L-direction: " + _gov_sub(dir_results["L"]["As_flex"], as_min_L, as_req_L, "design", None, _MM2M),
        round(as_req_gov, 1), _MM2M, "rc_min_steel", cite,
    ))
    if solve_for == "design":
        # H3 — propose bars for the governing required steel (total over the
        # governing width, not per metre: the A_s,req result is per metre).
        b_gov = B if as_req_B >= as_req_L else L
        prop = propose_bars(as_req_gov * b_gov / 1000.0)
        steps.append(_step(
            "Proposed reinforcement (BS 4449 Table 7 bar areas)",
            r"A_{s,prov} = n\,A_\phi \ge A_{s,req}",
            f"governing A_s,req {as_req_gov:.1f} mm²/m over {b_gov:g} mm → {as_req_gov * b_gov / 1000.0:.1f} mm² total → "
            f"{prop['label']} = {prop['as_prov']:.1f} mm². A proposal — the student may choose any arrangement giving at least the required area.",
            None, None, "bar_area", cite,
        ))

    # Provided steel per metre (check mode) or the designed steel (design mode).
    if solve_for == "check":
        # Total steel (mm²) spread over the other plan dimension (mm) gives
        # mm² per mm of strip; ×1000 → mm² per metre of strip.
        as_prov_B = as_prov_input / L * 1000.0        # bars parallel to B, spread over L
        as_prov_L = as_prov_l_input / B * 1000.0      # bars parallel to L, spread over B
        util_steel = max(as_req_B / as_prov_B, as_req_L / as_prov_L)
        checks.assert_true(
            "steel_adequate",
            as_prov_B >= as_req_B and as_prov_L >= as_req_L,
            f"provided {as_prov_B:.1f} / {as_prov_L:.1f} mm²/m (B/L) must reach required {as_req_B:.1f} / {as_req_L:.1f} mm²/m",
        )
    else:
        as_prov_B, as_prov_L = as_req_B, as_req_L
        util_steel = None

    # ── One-way (beam) shear, per direction ────────────────────────────────────
    # Critical section at d from the column face; the shear is the pressure on
    # the overhang beyond that section, over the full footing width.
    def oneway(tag: str, lc_m: float, width_mm: float, as_per_m: float):
        lv_m = lc_m - d / 1000.0
        if lv_m <= 0:
            return {"V": 0.0, "V_Rd": None, "v": 0.0, "v_Rd": None, "lv": lv_m, "note": "critical section falls outside the footing — no one-way shear"}
        V = q_app * (width_mm / 1000.0) * lv_m  # kN
        if code == "EC2":
            k, k_note = _ec2_k_note(d)
            rho_l = min(as_per_m / (1000.0 * d), 0.02)
            c_rdc = 0.18 / gc
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
            v_rdc = max(v_rdc_calc, v_min)
            V_Rd = v_rdc * width_mm * d / 1e3
            return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (width_mm * d), "v_Rd": v_rdc, "lv": lv_m,
                    "detail": f"{k_note}; {_ec2_rho_note(as_per_m / (1000.0 * d), rho_l)}; {_ec2_vmin_note(v_rdc_calc, v_min)}"}
        if code == "BS8110":
            vc, rho100, depth_f, enh = _bs8110_vc(as_per_m, d, fck)
            V_Rd = vc * width_mm * d / 1e3
            return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (width_mm * d), "v_Rd": vc, "lv": lv_m,
                    "detail": _bs_vc_detail(as_per_m, 1000.0, d, fck, 0.67,
                                            "the footing has no shear reinforcement", vc)}
        # ACI — Table 22.5.5.1 row (c), no shear reinforcement
        # (A_v = 0 < A_v,min), so row (c) applies; λ_s = 1.0 for footings
        # (§13.2.6.2). ρ_w uses the flexure steel for this direction
        # (as_prov: provided in check mode, required in design mode).
        rho_w_raw = as_per_m / (1000.0 * d)
        rho_w = min(rho_w_raw, 0.02)
        vc_calc = 0.66 * 1.0 * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
        vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
        vc = min(vc_calc, vc_cap)
        V_Rd = 0.75 * vc * width_mm * d / 1e3
        rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                    if rho_w_raw > 0.02 else
                    f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
        cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                    if vc_calc > vc_cap else
                    f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
        return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (width_mm * d), "v_Rd": 0.75 * vc, "lv": lv_m,
                "detail": f"Table 22.5.5.1 row (c) — no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies; {rho_note}; {cap_note} "
                          f"(λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c); φV_c with φ = 0.75"}

    ow_B = oneway("B", lc_B, L, as_prov_B)
    ow_L = oneway("L", lc_L, B, as_prov_L)
    ow_gov = ow_B if (ow_B["V"] / (ow_B["V_Rd"] or 1e-9)) >= (ow_L["V"] / (ow_L["V_Rd"] or 1e-9)) else ow_L
    gov_tag = "B" if ow_gov is ow_B else "L"
    if ow_gov["V_Rd"] is None:
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            r"V = q\,B\,(l_c - d)",
            f"{gov_tag}-direction: {ow_gov['note']}; V_Ed = 0 kN",
            0.0, _KN, "pad_oneway_shear", cite,
        ))
    else:
        v_label = "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c"
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            (r"V_{Rd} = v_{Rd,c}\,B\,d" if code in ("EC2", "BS8110") else r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,B\,d"),
            f"B: V = {ow_B['V']:.1f} kN, {v_label} = {ow_B['V_Rd']:.1f} kN ({ow_B['detail']});  "
            f"L: V = {ow_L['V']:.1f} kN, {v_label} = {ow_L['V_Rd']:.1f} kN ({ow_L['detail']});  "
            f"governing: {gov_tag}-direction (highest utilisation)",
            round(ow_gov["V_Rd"], 1), _KN, "pad_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))
        checks.assert_true("oneway_shear_adequate", ow_B["V"] <= ow_B["V_Rd"] and ow_L["V"] <= ow_L["V_Rd"],
                           f"one-way shear V = {max(ow_B['V'], ow_L['V']):.1f} kN must not exceed V_Rd = {min(ow_B['V_Rd'], ow_L['V_Rd']):.1f} kN")

    # ── Punching (two-way) shear ───────────────────────────────────────────────
    if code == "EC2":
        u1 = 2.0 * (bc + hc) + 4.0 * math.pi * d          # control perimeter at 2d
        a_in_m2 = (bc + 4.0 * d) * (hc + 4.0 * d) / 1e6
        v_net = max(N - q_app * a_in_m2, 0.0)
        beta_p = 1.15  # interior column, EC2 §6.4.3(6) recommended value
        v_ed = beta_p * v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
        rho_p = math.sqrt(min(as_prov_B / (1000.0 * d), 0.02) * min(as_prov_L / (1000.0 * d), 0.02))
        k, k_note = _ec2_k_note(d)
        v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
        v_punch_calc = 0.18 / gc * k * (100.0 * rho_p * fck) ** (1.0 / 3.0)
        v_rdc = max(v_punch_calc, v_min)  # 2d/a = 1 at a = 2d
        rho_b_raw = as_prov_B / (1000.0 * d)
        rho_l_raw = as_prov_L / (1000.0 * d)
        rho_p_note = f"ρ_l = √(ρ_B·ρ_L) = {rho_p:.4f}" + (
            " — the 0.02 cap bites in one or both directions"
            if rho_b_raw > 0.02 or rho_l_raw > 0.02
            else " — below the 0.02 cap in both directions, so the cap does not bite")
        u0 = 2.0 * (bc + hc)
        nu = 0.6 * (1.0 - fck / 250.0)
        v_rd_max = 0.5 * nu * fcd
        v_ed0 = beta_p * N * 1e3 / (u0 * d)
        steps.append(_step(
            "Punching shear (EC2 §6.4, control perimeter at 2d)",
            r"v_{Ed} = \dfrac{\beta\,V_{Ed}}{u_1\,d},\quad v_{Rd,c} = C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} \ge v_{min}",
            f"u₁ = 2({bc:g}+{hc:g}) + 4π·{d:g} = {u1:.0f} mm; V_Ed,net = {N:g} − {q_app:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v_Ed = 1.15·{v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  {k_note}; {rho_p_note}; {_ec2_vmin_note(v_punch_calc, v_min)}",
            round(v_ed, 4), _MPA, "pad_ec2_punching", cite,
        ))
        steps.append(_step(
            "Shear at the column face (EC2 §6.4.5(3))",
            r"v_{Ed,0} = \dfrac{\beta\,V_{Ed}}{u_0\,d} \le v_{Rd,max} = 0.5\,\nu\,f_{cd}",
            f"u₀ = {u0:.0f} mm; v_Ed,0 = 1.15·{N:g}·10³/({u0:.0f}·{d:g}) = {v_ed0:.3f} MPa vs "
            f"v_Rd,max = 0.5·{nu:.3f}·{fcd:.2f} = {v_rd_max:.3f} MPa — "
            + ("v_Ed,0 ≤ v_Rd,max, so the column face is adequate"
               if v_ed0 <= v_rd_max else "v_Ed,0 exceeds v_Rd,max, so the face check fails"),
            round(v_ed0, 3), _MPA, "pad_ec2_face", cite,
        ))
        checks.assert_true("face_shear_adequate", v_ed0 <= v_rd_max,
                           f"face shear v_Ed,0 = {v_ed0:.3f} MPa must not exceed v_Rd,max = {v_rd_max:.3f} MPa")
        v_rdc_out = v_rdc
        # Control perimeter at 2d, rounded corners of radius 2d (§6.4.2).
        punch_offset, punch_corner, punch_perimeter = 2.0 * d, 2.0 * d, u1
    elif code == "BS8110":
        u1 = 2.0 * (bc + hc) + 12.0 * d                   # square-cornered perimeter at 1.5d
        a_in_m2 = (bc + 3.0 * d) * (hc + 3.0 * d) / 1e6
        v_net = max(N - q_app * a_in_m2, 0.0)
        v_ed = v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
        rho_p = math.sqrt(min(as_prov_B / (1000.0 * d), 0.02) * min(as_prov_L / (1000.0 * d), 0.02))
        vc, rho100, depth_f, enh = _bs8110_vc(rho_p * 1000.0 * d, d, fck)
        u0 = 2.0 * (bc + hc)
        v0 = N * 1e3 / (u0 * d)
        v0_lim = min(0.8 * math.sqrt(min(fck, 40.0)), 5.0)
        v0_t1 = 0.8 * math.sqrt(min(fck, 40.0))
        v0_term = (f"0.8√f_cu = {v0_t1:.3f} ≤ 5, so the concrete term governs"
                   if v0_t1 <= 5.0 else
                   f"0.8√f_cu = {v0_t1:.3f} > 5, so the 5 N/mm² ceiling governs")
        if fck > 40.0:
            v0_term = f"f_cu = {fck:g} above 40, so 40 is used; " + v0_term
        steps.append(_step(
            "Punching shear (BS 8110-1 §3.7.7, first perimeter at 1.5d)",
            r"v = \dfrac{V}{u_1\,d} \le v_c",
            f"u₁ = 2({bc:g}+{hc:g}) + 12·{d:g} = {u1:.0f} mm; V_net = {N:g} − {q_app:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v = {v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  "
            + _bs_vc_detail(rho_p * 1000.0 * d, 1000.0, d, fck, 0.67,
                            "the footing has no shear reinforcement", vc),
            round(v_ed, 4), _MPA, "pad_bs8110_punching", cite,
            note="v_c is BS 8110-1 Table 3.8",
        ))
        steps.append(_step(
            "Shear at the column face (BS 8110-1 §3.7.7.2)",
            r"v_0 = \dfrac{N}{u_0\,d} \le \min(0.8\sqrt{f_{cu}},\, 5)",
            f"u₀ = {u0:.0f} mm; v₀ = {N:g}·10³/({u0:.0f}·{d:g}) = {v0:.3f} MPa vs "
            f"min(0.8√{min(fck, 40.0):g}, 5) = {v0_lim:.3f} MPa — {v0_term}"
            + ("; v₀ ≤ the limit, so the column face is adequate"
               if v0 <= v0_lim else "; v₀ exceeds the limit, so the face check fails"),
            round(v0, 3), _MPA, "pad_bs8110_face", cite,
        ))
        checks.assert_true("face_shear_adequate", v0 <= v0_lim,
                           f"face shear v_0 = {v0:.3f} MPa must not exceed {v0_lim:.3f} MPa")
        v_rdc_out = vc
        # First perimeter at 1.5d, square-cornered (§3.7.7).
        punch_offset, punch_corner, punch_perimeter = 1.5 * d, 0.0, u1
    else:  # ACI — §22.6.4.1 (d/2), Table 22.6.5.2
        bo = 2.0 * (bc + hc) + 4.0 * d                    # critical perimeter at d/2
        a_in_m2 = (bc + d) * (hc + d) / 1e6
        v_net = max(N - q_app * a_in_m2, 0.0)
        v_u = v_net * 1e3 / (bo * d) if v_net > 0 else 0.0
        beta_c = max(bc, hc) / min(bc, hc)
        alpha_s = 40.0  # interior column
        vc1 = 0.33 * math.sqrt(fck)
        vc2 = 0.17 * (1.0 + 2.0 / beta_c) * math.sqrt(fck)
        vc3 = 0.083 * (2.0 + alpha_s * d / bo) * math.sqrt(fck)
        vc = min(vc1, vc2, vc3)  # λ_s = 1.0 (§13.2.6.2), λ = 1.0
        phi_vc = 0.75 * vc
        steps.append(_step(
            "Punching shear (ACI 318 §22.6, critical perimeter at d/2)",
            r"v_u = \dfrac{V_u}{b_o\,d},\quad v_c = \min\!\left(0.33,\ 0.17(1+\tfrac{2}{\beta}),\ 0.083(2+\tfrac{\alpha_s d}{b_o})\right)\lambda_s\lambda\sqrt{f'_c}",
            f"b_o = 2({bc:g}+{hc:g}) + 4·{d:g} = {bo:.0f} mm; V_u,net = {N:g} − {q_app:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v_u = {v_u:.4f} MPa;  v_c = min({vc1:.3f}, {vc2:.3f}, {vc3:.3f}) = {vc:.4f} MPa ({_aci_punch_gov(vc1, vc2, vc3)}) → φv_c = 0.75·{vc:.4f} = {phi_vc:.4f} MPa",
            round(v_u, 4), _MPA, "pad_aci_punching", cite,
        ))
        v_ed, v_rdc_out = v_u, phi_vc
        # Critical perimeter at d/2, square-cornered (§22.6.4.1).
        punch_offset, punch_corner, punch_perimeter = 0.5 * d, 0.0, bo

    checks.assert_true("punching_adequate", v_ed <= v_rdc_out,
                       f"punching stress v_Ed = {v_ed:.4f} MPa must not exceed v_Rd = {v_rdc_out:.4f} MPa")

    # ── Bar concentration (BS 8110-1 §3.11.3.2) ────────────────────────────────
    if code == "BS8110":
        lim_B = 3.0 * bc / 4.0 + 9.0 * d / 4.0
        lim_L = 3.0 * hc / 4.0 + 9.0 * d / 4.0
        ok_B = lc_B * 1000.0 <= lim_B
        ok_L = lc_L * 1000.0 <= lim_L
        steps.append(_step(
            "Bar concentration (BS 8110-1 §3.11.3.2)",
            r"l_c \le \tfrac{3c}{4} + \tfrac{9d}{4}\ \text{or two-thirds of the bars within 1.5d of the column face}",
            f"B: l_c = {lc_B * 1000:.0f} mm vs the 3c/4 + 9d/4 limit = 3·{bc:g}/4 + 9·{d:g}/4 = {lim_B:.0f} mm → {'uniform bars OK' if ok_B else 'concentrate two-thirds of the bars within 1.5d of the face'};  "
            f"L: l_c = {lc_L * 1000:.0f} mm vs the 3c/4 + 9d/4 limit = 3·{hc:g}/4 + 9·{d:g}/4 = {lim_L:.0f} mm → {'uniform bars OK' if ok_L else 'concentrate two-thirds of the bars within 1.5d of the face'}",
            round(max(lc_B * 1000.0, lc_L * 1000.0), 1), _MM, "pad_bar_concentration", cite,
        ))
        checks.assert_true("bar_concentration", ok_B and ok_L,
                           "when l_c exceeds 3c/4 + 9d/4, two-thirds of the bars must sit within 1.5d of the column face (§3.11.3.2)")
    if code == "ACI" and B != L:
        beta_rect = max(B, L) / min(B, L)
        gamma_s = 2.0 / (beta_rect + 1.0)
        limitations.append(
            f"rectangular footing (ACI 318 §13.3.3.3): in the short direction a portion γ_s = 2/(β+1) = {gamma_s:.3f} "
            "of the steel belongs in a central band of width equal to the short side — the module sizes uniform "
            "steel per metre; distribute the provided bars per §13.3.3.3"
        )

    # ── Governing utilisation ──────────────────────────────────────────────────
    utils = {
        "bearing": q_app / q_allow,
        "one-way shear": (ow_gov["V"] / ow_gov["V_Rd"]) if ow_gov["V_Rd"] else 0.0,
        "punching": (v_ed / v_rdc_out) if v_rdc_out else 0.0,
    }
    if code == "EC2":
        utils["face shear"] = v_ed0 / v_rd_max
    elif code == "BS8110":
        utils["face shear"] = v0 / v0_lim
    if util_steel is not None:
        utils["steel"] = util_steel
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    # Governing punching perimeter (EC2 §6.4 only): the search over the
    # code's two control perimeters — the column face (u0, §6.4.5(3)) and
    # the control perimeter at 2d (u1, §6.4.2). The governing one is the
    # highest utilisation, not an assumed perimeter: the face check can
    # govern on a small column or a high load even though the 2d check
    # usually does. Both utilisations are already in `utils` ("punching"
    # and "face shear"); this names the winner, with its distance from
    # the face, so the result can show it labelled. Ties go to 2d — the
    # code's control perimeter.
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
        r"U = \max\!\left(\dfrac{q}{q_{allow}},\ \dfrac{V}{V_{Rd}},\ \dfrac{v_{Ed}}{v_{Rd}},\ \dfrac{A_{s,req}}{A_{s,prov}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})" + punch_note,
        round(utilisation, 3), None, "pad_bearing_pressure", cite,
    ))

    # ── Footing-plan plot ──────────────────────────────────────────────────
    # Plan view: footing outline, column, bending section at the column
    # face, one-way shear section at d from the face, punching perimeter.
    # Every dimension is a value this run already computed — the renderer
    # draws them, it never derives an engineering number. The one-way
    # section of a direction is drawn only when it falls inside the
    # footing (l_v = l_c − d > 0); a section outside the footing is
    # flagged, never drawn as if it were there. The overall depth h is
    # carried as well (None when not supplied) so the 3D view can draw
    # the block to its true thickness; the plan itself has no depth.
    # The punching rectangle (column + 2·offset each way) has the same perimeter the checks used:
    # square-cornered 2·(w + l) for BS 8110 / ACI, rounded corners of
    # radius 2d for EC2 (2·(w + l) − 8·2d + 2π·2d).
    punch_w = bc + 2.0 * punch_offset
    punch_l = hc + 2.0 * punch_offset
    plot = {
        "kind": "footing_plan",
        "code": code,
        "mode": solve_for,
        "B": B,
        "L": L,
        "bc": bc,
        "hc": hc,
        "d": d,
        "h": h,
        "unit": "mm",
        "cantilever_B": round(lc_B * 1000.0, 1),
        "cantilever_L": round(lc_L * 1000.0, 1),
        "oneway_offset": d,
        "oneway_inside_B": ow_B["lv"] > 0,
        "oneway_inside_L": ow_L["lv"] > 0,
        "punch_offset": punch_offset,
        "punch_perimeter": round(punch_perimeter, 1),
        "punch_corner_radius": punch_corner,
        "punch_width": round(punch_w, 1),
        "punch_length": round(punch_l, 1),
        "q_applied": round(q_app, 2),
        "M_face": round(m_gov, 3),
        "A_s_req": round(as_req_gov, 1),
        "utilisation": round(utilisation, 3),
    }

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "B_prov", "symbol": "B", "value": round(B, 1), "unit": _MM, "classification": "result"},
        {"key": "L_prov", "symbol": "L", "value": round(L, 1), "unit": _MM, "classification": "result"},
        {"key": "q_applied", "symbol": "q", "value": round(q_app, 2), "unit": _KPA, "classification": "result"},
        {"key": "M_face", "symbol": "M", "value": round(m_gov, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "A_s_req", "symbol": "A_s", "value": round(as_req_gov, 1), "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(ow_gov["V"], 1), "unit": _KN, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c", "value": round(ow_gov["V_Rd"], 1) if ow_gov["V_Rd"] is not None else 0.0, "unit": _KN, "classification": "result"},
        {"key": "v_Ed_punch", "symbol": "v_{Ed}", "value": round(v_ed, 4), "unit": _MPA, "classification": "result"},
        {"key": "v_Rd_punch", "symbol": "v_{Rd}", "value": round(v_rdc_out, 4), "unit": _MPA, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]
    # EC2 only: the governing punching perimeter, found by the search over
    # the face and 2d perimeters above — labelled with its distance from
    # the column face (0 at the face, 2d at the control perimeter). Other
    # codes keep their own single perimeters and get no such row.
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
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1 + BS EN 1997-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    parameters.append({"symbol": "N_{Ed}", "name": "Design column load", "value": f"{N:g}", "unit": _KN, "role": "given"})
    parameters.append({"symbol": "q_{allow}", "name": "Design / allowable bearing pressure", "value": f"{q_allow:g}", "unit": _KPA, "role": "derived" if model.upstream is not None else "given"})
    parameters.append({"symbol": "B", "name": "Footing width", "value": f"{B:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "L", "name": "Footing length", "value": f"{L:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "b_c \\times h_c", "name": "Column size", "value": f"{bc:g} × {hc:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "A_s", "name": "Required bottom steel, B-direction", "value": f"{as_req_B:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_s", "name": "Required bottom steel, L-direction", "value": f"{as_req_L:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{s,tot}", "name": "Required total bottom steel, B-direction", "value": f"{as_req_B * L / 1000:.0f}", "unit": _MM2, "role": "derived"})
    parameters.append({"symbol": "A_{s,tot}", "name": "Required total bottom steel, L-direction", "value": f"{as_req_L * B / 1000:.0f}", "unit": _MM2, "role": "derived"})
    if solve_for == "check":
        parameters.append({"symbol": "A_{s,prov}", "name": "Provided bottom steel, B-direction", "value": f"{as_prov_B:.1f}", "unit": _MM2M, "role": "given"})
        parameters.append({"symbol": "A_{s,prov}", "name": "Provided bottom steel, L-direction", "value": f"{as_prov_L:.1f}", "unit": _MM2M, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "q", "name": "Applied bearing pressure", "value": f"{q_app:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "M", "name": "Moment at the column face (governing)", "value": f"{m_gov:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "concentric axial load only — no moment, no eccentricity, no inclined load",
        "uniform bearing pressure over the whole base (rigid footing)",
        "footing self-weight not included in N_Ed — add it if it is material",
        (
            "one design load N_Ed is used for both the plan sizing and the RC design; strictly, BS 8110 sizes "
            "the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads (1.4G_k + 1.6Q_k)"
            if code == "BS8110"
            else "one design load N_Ed is used for both the plan sizing and the RC design; "
            "split service and factored loads where the code requires it"
        ),
        ("EC2 rectangular concrete stress block; plane sections remain plane" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane" if code == "BS8110"
         else "ACI 318 Whitney stress block; plane sections remain plane"),
        "no shear reinforcement in the footing — shear is carried by the concrete alone",
    ]
    if solve_for == "design":
        assumptions.append("design mode: square pad sized from N/q_allow and rounded up to the next 50 mm; for a rectangular pad, size by hand and verify in check mode")
    limitations.extend([
        "eccentric or moment loading, inclined loads, uplift and sliding are outside this module",
        "settlement is not checked — the allowable pressure is taken as given from the geotechnical assessment",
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
            module_key="struct.pad_footing",
            module_version=VERSION,
            formula_id="pad_face_moment" if solve_for == "design" else "pad_bearing_pressure",
            standard_citation=standard_citation,
        ),
    }


# ── Assumption-impact declarations (core/assumption_impact.py) ───────────────
# The uniform-pressure assumption is verified by bearing_adequate. In check
# mode the plan is fixed, so growing the column load N_Ed raises the applied
# pressure until it reaches the allowable — the boundary is N_Ed = q_allow·A.
# Design mode re-sizes the plan from the load, so the bearing check can never
# flip there and the declaration does not apply. The other assumptions
# (concentric load, self-weight, single load for sizing + RC design, stress
# block, no shear reinforcement) have no computable relaxation.
ASSUMPTION_IMPACTS = (
    AssumptionImpactDeclaration(
        assumption="uniform bearing pressure over the whole base (rigid footing)",
        check="bearing_adequate",
        boundaries=(
            BoundarySpec(
                label="bearing boundary",
                param="N_Ed",
                direction="up",
                unit="kN",
                headline_key="q_applied",
                headroom_phrase="the column load could rise {pct}% before the bearing pressure exceeds the allowable",
            ),
        ),
        when={"solve_for": "check"},
        short="Uniform bearing pressure",
        holds_template="q {actual} kPa vs {required} kPa allowed",
    ),
)

registry.register(
    registry.Module(
        key="struct.pad_footing",
        version=VERSION,
        domain="structural",
        schema=PadFootingInput,
        fn=run,
        output_keys=["B_prov", "L_prov", "q_applied", "M_face", "A_s_req", "V_Ed", "V_Rd", "v_Ed_punch", "v_Rd_punch", "governing_punching_perimeter", "utilisation"],
        assumption_impacts=ASSUMPTION_IMPACTS,
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "rc_stress_block",
            "bs8110_fcd",
            "bs8110_fyd",
            "aci_beta1",
            "pad_plan_size",
            "pad_bearing_pressure",
            "pad_face_moment",
            "pad_design_steel",
            "rc_min_steel",
            "bs8110_min_steel",
            "aci_min_footing_steel",
            "pad_oneway_shear",
            "bs8110_vc",
            "pad_ec2_punching",
            "pad_bs8110_punching",
            "pad_aci_punching",
            "pad_ec2_face",
            "pad_bs8110_face",
            "pad_bar_concentration",
        ],
    )
)
