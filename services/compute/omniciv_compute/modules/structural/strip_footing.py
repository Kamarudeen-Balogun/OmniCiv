"""struct.strip_footing — design or check of a continuous reinforced-concrete
strip (wall) footing under a wall line load, analysed per 1 m run, for **any
of three design codes**.

Scope (v0.1.0): uniform line load only (no moment, no eccentricity, no
concentrated column load on the strip), uniform bearing pressure, no shear
reinforcement. Design mode sizes the strip width B from N/q (rounded up to
the next 50 mm, minimum t + 100 mm) and the required bottom steel per metre
run; check mode verifies a given width and provided steel per metre run.

No punching (two-way shear) check is made — a continuous strip under a
uniform line load has no two-way action, so there is no punching perimeter
to check. This is a scope note, not a missing check.

Code
----
* **BS 8110-1:1997 §3.11 (bases)** — width from the allowable bearing
  pressure; bending at the wall face (§3.11.2.2, §3.4.4.4, K′ = 0.156);
  beam shear across the 1 m strip (§3.11.3.3/§3.11.3.4, v_c from Table 3.8);
  minimum steel Table 3.25. fck is read as the cube strength f_cu. Target
  edition: the final amended BS 8110-1:1997 (Amendment 3, 2005).
* **EC2** (BS EN 1992-1-1) — bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c); the design bearing resistance is supplied
  under BS EN 1997-1 §6.
* **ACI 318 Ch. 13** — flexure at the wall face (§13.2.7.1), one-way shear
  at d from the face (§13.2.7.2, Table 22.5.5.1(c)), minimum steel
  §13.3.3.2 / Table 24.4.3.2, φ = 0.90 flexure / 0.75 shear; λ_s = 1.0 for
  footings (§13.2.6.2), λ = 1.0 (normalweight). fck is read as f'_c.

The allowable / design bearing pressure is a geotechnical value (BS 8004 /
BS EN 1997-1 §6 basis) supplied by the user — this module does not compute
bearing capacity (see geotech.bearing_capacity). One design load N_Ed is used
for both the width sizing and the RC design; strictly, BS 8110 sizes the plan
on service loads and designs the RC on ultimate loads — if the two differ
materially, run the sizing on the service load and the RC checks on the
factored load and take the larger width / deeper section. The footing's own
self-weight is not included in N_Ed.

A strip diagram renderer exists in v0.1.0: the run emits a ``strip_footing``
plot (cross-section of the 1 m run — wall, footing, cantilever, one-way
shear section at d from the face, uniform pressure) alongside the numbers.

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
    length_to_mm,
    parse_bar_spec,
    propose_bar_spacing,
    stress_to_mpa,
    udl_to_kn_m,
    upstream_step,
)
from ...core.validation import Checks
from ...core.assumption_impact import AssumptionImpactDeclaration, BoundarySpec
from ...schemas.structural.strip_footing import StripFootingInput

VERSION = "0.1.0"
_MM = "mm"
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
    strip (b_v = 1000 mm) — copied from struct.pad_footing (same kernel).

    * 100·A_s/(b_v·d) is capped at 3;
    * (400/d)^(1/4) is floored at 0.67 — a strip footing has no shear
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


def _fctm(fck: float) -> float:
    """EC2 mean axial tensile strength f_ctm — copied from struct.pad_footing."""
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI) — copied from
    struct.pad_footing."""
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
            "continuous wall footing analysed per 1 m run; uniform bearing pressure over the base",
            "no shear reinforcement in the footing",
            "no punching (two-way shear) check — a continuous strip under a uniform line load has no two-way action",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.strip_footing",
            module_version=VERSION,
            formula_id="strip_face_moment",
            standard_citation=standard_citation,
        ),
    }


def run(model: StripFootingInput, standard_citation: str | None = None) -> dict:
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
        ('N_Ed', "N_{Ed}", 'Design wall line load N_Ed', 'udl'),
        ('q_allow', "q_{allow}", 'Allowable bearing pressure q_allow', 'press'),
        ('B', "B", 'Strip width B', 'len'),
        ('t', "t", 'Wall thickness t', 'len'),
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
            bu.components, code, "kN/m",
            self_weight=bu.self_weight, self_weight_label=bu.self_weight_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        N = bu_out["w_ed"]  # kN/m
        if solve_for == "design":
            limitations.append(
                "the strip's own self-weight is not in N_Ed — the width is the answer, so its weight cannot be derived before sizing; add it if it is material"
            )
        elif model.B is not None and h is not None:
            sw_kn_m = 25.0 * (model.B / 1000.0) * (h / 1000.0)
            steps.append(_step(
                "Strip self-weight (25 kN/m³)",
                r"w_{sw} = \gamma_c\,B\,h",
                f"w_sw = 25 × {model.B / 1000.0:g} × {h / 1000.0:g} = {sw_kn_m:.2f} kN/m — "
                "stated for the record; it is NOT added to N_Ed, which the exam gives as the wall load",
                round(sw_kn_m, 2), "kN/m", "self_weight", cite,
            ))
    else:
        N = model.N_Ed            # kN/m
    as_prov_input = model.As_prov
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        steps.append(_step(
            "Provided steel from the bar spacing (BS 4449 Table 7 bar areas)",
            r"A_s = \dfrac{1000\,A_\phi}{s}",
            f"{spec['label']} → A_s = 1000·{bar_area(spec['dia']):g}/{spec['spacing']:g} = {spec['area_per_m']:.1f} mm²/m",
            spec["area_per_m"], _MM2M, "bars_to_area", cite,
        ))
        as_prov_input = spec["area_per_m"]
    q_allow = model.q_allow  # kPa (= kN/m²)
    t = model.t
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

    # ── Strip width ────────────────────────────────────────────────────────────
    if solve_for == "design":
        # Per 1 m run the required base area is N/q_allow m², i.e. a width of
        # N/q_allow metres.
        b_req_mm = N / q_allow * 1000.0
        b_min_mm = t + 100.0  # at least 50 mm projection past the wall each side
        B = _ceil_to(max(b_req_mm, b_min_mm), 50.0)
        steps.append(_step(
            "Required strip width",
            r"B_{req} = \dfrac{N_{Ed}}{q_{allow}}",
            f"B_req = {N:g}/{q_allow:g}·1000 = {b_req_mm:.0f} mm; "
            f"minimum {b_min_mm:.0f} mm (50 mm past the wall each side) → B = {B:.0f} mm (rounded up to the next 50 mm)"
            + (f"; B_req = {b_req_mm:.0f} mm ≥ the {b_min_mm:.0f} mm minimum, so the required width governs"
               if b_req_mm >= b_min_mm else
               f"; B_req = {b_req_mm:.0f} mm < the {b_min_mm:.0f} mm minimum, so the wall minimum governs — the strip is wider than the bearing needs"),
            round(B, 1), _MM, "strip_plan_size", cite,
        ))
    else:
        B = model.B
        steps.append(_step(
            "Provided strip width",
            r"A = B \cdot 1\,\mathrm{m}",
            f"A = {B:g}/1000·1 = {B / 1000.0:.3f} m² per metre run",
            round(B, 1), _MM, "strip_plan_size", cite,
        ))

    q_app = N / (B / 1000.0)  # kPa, per metre run
    steps.append(_step(
        "Applied bearing pressure",
        r"q = \dfrac{N_{Ed}}{B}",
        f"q = {N:g}/{B / 1000.0:.3f} = {q_app:.2f} {_KPA}  (allowable {q_allow:g} kPa → utilisation {q_app / q_allow:.3f})"
        + ("; q ≤ q_allow, so the bearing is adequate"
           if q_app <= q_allow else
           "; q exceeds q_allow, so the strip is too narrow — widen it or improve the ground"),
        round(q_app, 2), _KPA, "strip_bearing_pressure", cite,
    ))
    checks.assert_true("bearing_adequate", q_app <= q_allow,
                       f"applied pressure q = {q_app:.2f} kPa must not exceed q_allow = {q_allow:g} kPa")

    # ── Bending at the wall face, per metre run ────────────────────────────────
    # Cantilever length past the wall face, in metres; the moment per metre
    # run is q·l_c²/2 (uniform pressure on the overhang).
    lc = (B - t) / 2000.0   # m
    m_face = q_app * lc ** 2 / 2.0   # kN·m/m
    steps.append(_step(
        "Bending moment at the wall face",
        r"M = \dfrac{q\,l_c^{2}}{2},\quad l_c = \dfrac{B - t}{2}",
        f"l_c = ({B:g}−{t:g})/2 = {lc * 1000:.0f} mm → M = {q_app:.2f}·{lc:.3f}²/2 = {m_face:.3f} {_KNM_M}",
        round(m_face, 3), _KNM_M, "strip_face_moment", cite,
    ))

    def strip_steel(m_knm: float):
        """Required bottom steel per metre run for moment ``m_knm``
        (kN·m/m), on a 1000 mm strip — the same per-code flexure kernel as
        struct.pad_footing. Returns (As_per_m, x, z, k_or_rn) or, for ACI,
        ((As_per_m, x, z, Rn), eps_t)."""
        M = m_knm * 1.0e6  # N·mm per m run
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
                "a strip footing is not doubly reinforced; deepen the footing (increase d) or widen the strip"
            )
        disc = d * d - 2.0 * M / (sigma * bw)
        a0 = d - math.sqrt(disc)
        z_unc = d - a0 / 2.0
        z = min(z_unc, 0.95 * d)
        As = M / (fyd * z)
        a = As * fyd / (sigma * bw)
        x = a / beta
        return (As, x, z, K, z_unc), None

    out, extra = strip_steel(m_face)
    if out is None:
        limitations.append(extra + " — section too small for the demand")
        checks.assert_true("section_adequate", False, extra)
        return _fail(model, steps, checks, limitations, cite)
    As_flex, x_dir, z_dir, k_dir, z_unc = out

    if code == "ACI":
        eps_t = extra
        if eps_t < 0.005:
            limitations.append(
                f"the section is not tension-controlled (ε_t = {eps_t:.4f} < 0.005) — "
                "deepen the footing (increase d) so φ = 0.90 applies"
            )
            checks.assert_true("tension_controlled", False, f"ε_t = {eps_t:.4f} must reach 0.005")
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("tension_controlled", True, f"ε_t = {eps_t:.4f} ≥ 0.005 (tension-controlled, φ = 0.90)")
    else:
        xd = x_dir / d
        checks.assert_true("section_ductile", xd <= xd_lim,
                           f"x/d = {xd:.4f} must not exceed {xd_lim:g}")

    # K' only exists for the BS/EC2 branches (ACI has no xd_lim).
    k_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0) if code != "ACI" else 0.0
    if code == "ACI":
        steps.append(_step(
            "Required bottom steel (flexure, Whitney block)",
            r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
            f"R_n = {k_dir:.4f} MPa → A_s = {As_flex:.1f} {_MM2M} (z = {z_dir:.1f} mm);  "
            f"R_n = {k_dir:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; "
            f"no 0.95d cap in ACI, so z stands as calculated; ε_t = {eps_t:.4f} ≥ 0.005, so tension-controlled — φ = 0.90 stands",
            round(As_flex, 1), _MM2M, "strip_design_steel", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"K = {k_dir:.4f} (K′ = 0.1558) → A_s = {As_flex:.1f} {_MM2M} (z = {z_dir:.1f} mm, x/d = {x_dir / d:.4f});  "
            f"{_cap_note(z_unc, z_dir, d)}; {_k_note(k_dir, k_bal, code)}; x/d = {x_dir / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(As_flex, 1), _MM2M, "strip_design_steel", cite,
        ))
    else:
        steps.append(_step(
            "Required bottom steel (flexure, EC2 §6.1)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"K = {k_dir:.4f} (K′ = 0.1673) → A_s = {As_flex:.1f} {_MM2M} (z = {z_dir:.1f} mm, x/d = {x_dir / d:.4f});  "
            f"{_cap_note(z_unc, z_dir, d)}; {_k_note(k_dir, k_bal, code)}; x/d = {x_dir / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(As_flex, 1), _MM2M, "strip_design_steel", cite,
        ))

    # ── Minimum steel per metre run ────────────────────────────────────────────
    as_min = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
        steps.append(_step(
            "Minimum bottom steel (EC2 §9.2.1.1)",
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
                as_min = pct * 1000.0 * h
                steps.append(_step(
                    "Minimum bottom steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min:.1f} {_MM2M}",
                    round(as_min, 1), _MM2M, "bs8110_min_steel", cite,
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
            as_min = rate * 1000.0 * h
            steps.append(_step(
                "Minimum bottom steel (ACI 318 §13.3.3.2, Table 24.4.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → "
                f"A_s,min = {rate:.4f}·1000·{h:g} = {as_min:.1f} {_MM2M}",
                round(as_min, 1), _MM2M, "aci_min_footing_steel", cite,
            ))

    # Required steel per metre run = flexure, not less than the minimum.
    as_req = As_flex
    if as_min is not None:
        as_req = max(as_req, as_min)
        checks.assert_true("minimum_reinforcement", True, f"A_s,req = {as_req:.1f} mm²/m meets A_s,min = {as_min:.1f} mm²/m")
    steps.append(_step(
        "Required steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        _gov_sub(As_flex, as_min, as_req, "design", None, _MM2M),
        round(as_req, 1), _MM2M, "rc_min_steel", cite,
    ))

    # Provided steel per metre run (check mode) or the designed steel (design mode).
    if solve_for == "check":
        as_prov = as_prov_input
        util_steel = as_req / as_prov
        checks.assert_true(
            "steel_adequate",
            as_prov >= as_req,
            f"provided {as_prov:.1f} mm²/m must reach required {as_req:.1f} mm²/m",
        )
    else:
        as_prov = as_req
        util_steel = None
        # H3 — propose the bar spacing for the required steel.
        prop = propose_bar_spacing(as_req)
        steps.append(_step(
            "Proposed reinforcement (BS 4449 Table 7 bar areas)",
            r"A_{s,prov} = \dfrac{1000}{s}\,A_b \ge A_{s,req}",
            f"A_s,req {as_req:.1f} mm²/m → {prop['label']} = {prop['as_prov']:.1f} mm²/m. "
            "A proposal — the student may choose any arrangement giving at least the required area.",
            None, None, "bar_area", cite,
        ))

    # ── Longitudinal (distribution) steel along the strip (audit G2) ──────
    # The footing bends only across its width; along its length the steel
    # is distribution steel, per metre run:
    #   BS 8110 Table 3.25: the same percentage p on the gross area
    #   EC2 §9.3.1.1(2): at least 20% of the principal (transverse) steel
    #   ACI Table 24.4.3.2: the shrinkage & temperature minimum on the gross area
    as_long: float | None = None
    if code == "BS8110":
        if h is not None:
            pct_long = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
            if pct_long is not None:
                as_long = pct_long * 1000.0 * h
                steps.append(_step(
                    "Longitudinal (distribution) steel (BS 8110-1 Table 3.25)",
                    r"A_{s,long} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct_long * 100:.2f}% (f_y = {fyk:g}) → A_s,long = {pct_long * 100:.2f}%·1000·{h:g} = {as_long:.1f} {_MM2M}",
                    round(as_long, 1), _MM2M, "bs8110_min_steel", cite,
                    note="distribution steel along the strip — the footing bends across its width, so the length direction needs only the Table 3.25 minimum",
                ))
    elif code == "EC2":
        as_long = 0.20 * as_req
        steps.append(_step(
            "Longitudinal (distribution) steel (EC2 §9.3.1.1(2))",
            r"A_{s,long} \ge 0.20\,A_{s,principal}",
            f"A_s,long = 0.20·{as_req:.1f} = {as_long:.1f} {_MM2M} (20% of the principal transverse steel {as_req:.1f} mm²/m)",
            round(as_long, 1), _MM2M, "rc_min_steel", cite,
            note="secondary transverse reinforcement in a one-way slab must be at least 20% of the principal reinforcement (§9.3.1.1(2))",
        ))
    else:  # ACI
        if h is not None:
            rate_long = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_long = rate_long * 1000.0 * h
            steps.append(_step(
                "Longitudinal (distribution) steel (ACI 318 Table 24.4.3.2)",
                r"A_{s,long} = \rho_{min}\,b\,h",
                f"ρ_min = {rate_long:.4f} → A_s,long = {rate_long:.4f}·1000·{h:g} = {as_long:.1f} {_MM2M}",
                round(as_long, 1), _MM2M, "aci_min_footing_steel", cite,
                note="shrinkage & temperature steel along the strip — the footing bends across its width, so the length direction needs only the Table 24.4.3.2 minimum",
            ))
    if as_long is None:
        limitations.append(
            "longitudinal (distribution) steel along the strip is not evaluated — it uses the same "
            "gross-area rate as the minimum steel (BS 8110 Table 3.25 / ACI Table 24.4.3.2), which was not evaluated for the same reason; supply h (and a tabulated f_y) to enable it"
        )
    elif solve_for == "check":
        if model.As_prov_long is not None:
            checks.assert_true(
                "longitudinal_steel_adequate",
                model.As_prov_long >= as_long - 1e-9,
                f"provided longitudinal steel {model.As_prov_long:.1f} mm²/m must reach required {as_long:.1f} mm²/m",
            )
        else:
            limitations.append(
                f"longitudinal steel provided along the strip is not given — confirm A_s,long = {as_long:.1f} mm²/m is provided; supply As_prov_long to check it"
            )

    # ── One-way (beam) shear, per metre run ────────────────────────────────────
    # Critical section at d from the wall face; the shear is the pressure on
    # the overhang beyond that section, over the 1 m run.
    lv_m = lc - d / 1000.0
    if lv_m <= 0:
        V_ed, V_rd = 0.0, None
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            r"V = q\,(l_c - d)",
            f"critical section falls outside the footing (l_c − d = {lv_m * 1000:.0f} mm ≤ 0) — no one-way shear; V_Ed = 0 kN",
            0.0, _KN, "strip_oneway_shear", cite,
        ))
    else:
        V_ed = q_app * lv_m  # kN per m run
        if code == "EC2":
            k, k_note = _ec2_k_note(d)
            rho_l = min(as_prov / (1000.0 * d), 0.02)
            c_rdc = 0.18 / gc
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
            v_rdc = max(v_rdc_calc, v_min)
            V_rd = v_rdc * 1000.0 * d / 1e3
            detail = (f"{k_note}; {_ec2_rho_note(as_prov / (1000.0 * d), rho_l)}; "
                      f"{_ec2_vmin_note(v_rdc_calc, v_min)}")
        elif code == "BS8110":
            vc, rho100, depth_f, enh = _bs8110_vc(as_prov, d, fck)
            V_rd = vc * 1000.0 * d / 1e3
            v_rdc = vc
            detail = _bs_vc_detail(as_prov, 1000.0, d, fck, 0.67,
                                   "the footing has no shear reinforcement", vc)
        else:  # ACI — Table 22.5.5.1 row (c), no shear reinforcement
            # (A_v = 0 < A_v,min), so row (c) applies; λ_s = 1.0 for footings
            # (§13.2.6.2). ρ_w uses the flexure steel per metre run
            # (as_prov: provided in check mode, required in design mode).
            rho_w_raw = as_prov / (1000.0 * d)
            rho_w = min(rho_w_raw, 0.02)
            vc_calc = 0.66 * 1.0 * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
            vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
            vc = min(vc_calc, vc_cap)
            V_rd = 0.75 * vc * 1000.0 * d / 1e3
            v_rdc = 0.75 * vc
            rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                        if rho_w_raw > 0.02 else
                        f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
            cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                        if vc_calc > vc_cap else
                        f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
            detail = (f"Table 22.5.5.1 row (c) — no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies; {rho_note}; {cap_note} "
                      f"(λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c); φV_c with φ = 0.75")
        v_label = "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c"
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            (r"V_{Rd} = v_{Rd,c}\,b\,d" if code in ("EC2", "BS8110") else r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,b\,d"),
            f"l_v = l_c − d = {lc * 1000:.0f} − {d:g} = {lv_m * 1000:.0f} mm → V = {q_app:.2f}·{lv_m:.3f} = {V_ed:.1f} kN, "
            f"{v_label} = {V_rd:.1f} kN ({detail})",
            round(V_rd, 1), _KN, "strip_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))
        checks.assert_true("oneway_shear_adequate", V_ed <= V_rd,
                           f"one-way shear V = {V_ed:.1f} kN must not exceed V_Rd = {V_rd:.1f} kN")

    # ── Governing utilisation ──────────────────────────────────────────────────
    utils = {
        "bearing": q_app / q_allow,
        "one-way shear": (V_ed / V_rd) if V_rd else 0.0,
    }
    if util_steel is not None:
        utils["steel"] = util_steel
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{q}{q_{allow}},\ \dfrac{V}{V_{Rd}},\ \dfrac{A_{s,req}}{A_{s,prov}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})",
        round(utilisation, 3), None, "strip_bearing_pressure", cite,
    ))

    # ── Strip-section plot ───────────────────────────────────────────────────
    # Cross-section of the 1 m run: wall thickness t centred on the strip
    # width B, overall depth h (None when not supplied), effective depth d,
    # cantilever l_c past the wall face each side, one-way shear section at
    # d from the face (drawn only when it falls inside the footing,
    # l_v = l_c − d > 0), uniform bearing pressure q. Every value is one
    # this run already computed — the renderer draws them, it never
    # derives an engineering number. No punching perimeter: a continuous
    # strip under a uniform line load has no two-way action.
    plot = {
        "kind": "strip_footing",
        "code": code,
        "mode": solve_for,
        "B": round(B, 1),
        "t": t,
        "d": d,
        "h": h,
        "unit": _MM,
        "cantilever": round(lc * 1000.0, 1),
        "oneway_offset": d,
        "oneway_inside": lv_m > 0,
        "q_applied": round(q_app, 2),
        "M_face": round(m_face, 3),
        "A_s_req": round(as_req, 1),
        "V_Ed": round(V_ed, 1),
        "V_Rd": round(V_rd, 1) if V_rd is not None else 0.0,
        "utilisation": round(utilisation, 3),
    }

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "B_prov", "symbol": "B", "value": round(B, 1), "unit": _MM, "classification": "result"},
        {"key": "q_applied", "symbol": "q", "value": round(q_app, 2), "unit": _KPA, "classification": "result"},
        {"key": "M_face", "symbol": "M", "value": round(m_face, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "A_s_req", "symbol": "A_s", "value": round(as_req, 1), "unit": _MM2M, "classification": "result"},
        {"key": "As_long", "symbol": "A_{s,long}", "value": round(as_long, 1) if as_long is not None else 0.0, "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(V_ed, 1), "unit": _KN, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c", "value": round(V_rd, 1) if V_rd is not None else 0.0, "unit": _KN, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1 + BS EN 1997-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    parameters.append({"symbol": "N_{Ed}", "name": "Design wall line load", "value": f"{N:g}", "unit": "kN/m", "role": "given"})
    parameters.append({"symbol": "q_{allow}", "name": "Design / allowable bearing pressure", "value": f"{q_allow:g}", "unit": _KPA, "role": "derived" if model.upstream is not None else "given"})
    parameters.append({"symbol": "B", "name": "Strip width", "value": f"{B:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "t", "name": "Wall thickness", "value": f"{t:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "A_s", "name": "Required bottom steel per metre run", "value": f"{as_req:.1f}", "unit": _MM2M, "role": "derived"})
    if as_long is not None:
        parameters.append({"symbol": "A_{s,long}", "name": "Required longitudinal steel per metre run", "value": f"{as_long:.1f}", "unit": _MM2M, "role": "derived"})
    if solve_for == "check":
        parameters.append({"symbol": "A_{s,prov}", "name": "Provided bottom steel per metre run", "value": f"{as_prov:.1f}", "unit": _MM2M, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "q", "name": "Applied bearing pressure", "value": f"{q_app:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "M", "name": "Moment at the wall face", "value": f"{m_face:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "continuous wall footing analysed per 1 m run — all quantities are per metre run unless stated",
        "concentric line load only — no moment, no eccentricity, no inclined load, no concentrated column load on the strip",
        "uniform bearing pressure over the whole base (rigid footing)",
        "footing self-weight not included in N_Ed — add it if it is material",
        (
            "one design load N_Ed is used for both the width sizing and the RC design; strictly, BS 8110 sizes "
            "the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads (1.4G_k + 1.6Q_k)"
            if code == "BS8110"
            else "one design load N_Ed is used for both the width sizing and the RC design; "
            "split service and factored loads where the code requires it"
        ),
        ("EC2 rectangular concrete stress block; plane sections remain plane" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane" if code == "BS8110"
         else "ACI 318 Whitney stress block; plane sections remain plane"),
        "no shear reinforcement in the footing — shear is carried by the concrete alone",
        "no punching (two-way shear) check — a continuous strip under a uniform line load has no two-way action",
    ]
    if solve_for == "design":
        assumptions.append("design mode: strip width sized from N/q_allow and rounded up to the next 50 mm (minimum t + 100 mm)")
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
            module_key="struct.strip_footing",
            module_version=VERSION,
            formula_id="strip_face_moment" if solve_for == "design" else "strip_bearing_pressure",
            standard_citation=standard_citation,
        ),
    }


# ── Assumption-impact declarations (core/assumption_impact.py) ───────────────
# As for the pad footing: the uniform-pressure assumption is verified by
# bearing_adequate, and in check mode (fixed strip width) growing the line
# load N_Ed raises the applied pressure until it reaches the allowable — the
# boundary is N_Ed = q_allow·B. Design mode re-sizes the width from the load,
# so the declaration does not apply there. The other assumptions have no
# computable relaxation.
ASSUMPTION_IMPACTS = (
    AssumptionImpactDeclaration(
        assumption="uniform bearing pressure over the whole base (rigid footing)",
        check="bearing_adequate",
        boundaries=(
            BoundarySpec(
                label="bearing boundary",
                param="N_Ed",
                direction="up",
                unit="kN/m",
                headline_key="q_applied",
                headroom_phrase="the line load could rise {pct}% before the bearing pressure exceeds the allowable",
            ),
        ),
        when={"solve_for": "check"},
        short="Uniform bearing pressure",
        holds_template="q {actual} kPa vs {required} kPa allowed",
    ),
)

registry.register(
    registry.Module(
        key="struct.strip_footing",
        version=VERSION,
        domain="structural",
        schema=StripFootingInput,
        fn=run,
        output_keys=["B_prov", "q_applied", "M_face", "A_s_req", "As_long", "V_Ed", "V_Rd", "utilisation"],
        assumption_impacts=ASSUMPTION_IMPACTS,
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "rc_stress_block",
            "bs8110_fcd",
            "bs8110_fyd",
            "aci_beta1",
            "strip_plan_size",
            "strip_bearing_pressure",
            "strip_face_moment",
            "strip_design_steel",
            "rc_min_steel",
            "bs8110_min_steel",
            "aci_min_footing_steel",
            "strip_oneway_shear",
            "bs8110_vc",
        ],
    )
)
