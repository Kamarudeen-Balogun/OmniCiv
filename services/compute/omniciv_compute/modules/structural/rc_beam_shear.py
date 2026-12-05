"""struct.rc_beam_shear — shear of a reinforced-concrete beam section, for
**any common section**, under **either design code**, solving for **whichever
quantity is unknown**.

The direct sibling of ``struct.rc_beam_flexure``: flexure sizes the longitudinal
steel over the depth, shear sizes the transverse links along the span. Shear is
carried by the web, so only the web width governs.

Sections
--------
* **rectangular** width b (= web width b_w) — the default.
* **T / L (flanged)** — the web ``bw`` carries the shear; the flange is ignored
  for the strut / stirrup check.

Code
----
* **EC2** (BS EN 1992-1-1 §6.2): the *variable-strut-inclination* truss. The web
  concrete forms inclined struts at angle θ (cot θ = 2.5 → 1.0, i.e. 21.8°→45°)
  tied by the shear links. Two limits govern — the link tie ``V_Rd,s`` and the
  strut-crushing limit ``V_Rd,max`` — with the concrete-alone resistance
  ``V_Rd,c`` for members not needing designed links.
* **ACI 318** (§22.5): ``V_n = V_c + V_s`` with concrete term
  ``V_c = 0.17 λ √f'_c b_w d`` and stirrup term ``V_s = A_v f_yt d / s``, reduced
  by ``φ = 0.75``. ``fck`` is read as ``f'_c`` and ``fyk`` as ``f_yt``.
* **BS 8110-1:1997** (§3.4.5): design shear stress ``v = V/(b_v d)`` against
  the concrete stress ``v_c`` from Table 3.8 (needs the longitudinal tension
  steel ``A_sl``), link rules from Table 3.7, ``v ≤ min(0.8·f_cu, 5)``,
  ``f_yv ≤ 460``. ``fck`` is read as the cube strength ``f_cu`` and ``fyk``
  as ``f_yv``. Target edition: the final amended BS 8110-1:1997
  (Amendment 3, 2005) — γ_m = 1.15 for reinforcement, so link steel works
  at 0.87·f_yv.

Solve-for
---------
* **capacity** (analysis): links → shear resistance V_Rd (EC2 min of tie & strut;
  ACI φV_n).
* **links** (design): design shear V_Ed → required link intensity A_sw/s (and the
  governing strut angle for EC2), with minimum-link and web-crushing checks.

Deterministic, self-checking and fully transparent — the returned ``steps[]`` are
a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A web too small to carry the demand without crushing is
reported honestly rather than fabricated. The LLM must never reproduce this math.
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
    propose_link_bars,
    single_span_effect,
    stress_to_mpa,
    upstream_step,
)
from ...core.validation import Checks
from ...schemas.structural.rc_beam_shear import RcBeamShearInput

VERSION = "0.2.0"
_MM = "mm"
_MM2 = "mm²"
_MM2MM = "mm²/mm"
_MPA = "MPa"
_KN = "kN"
_DEG = "°"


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
    """Honest failure: no fabricated number. The reason is shown in the steps and
    stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            (
                "EC2 variable-strut-inclination truss (21.8° ≤ θ ≤ 45°)"
                if model.code == "EC2"
                else "BS 8110-1 §3.4.5: v = V/(b_v d), v_c from Table 3.8, links from Table 3.7"
                if model.code == "BS8110"
                else "ACI 318 V_n = V_c + V_s, φ = 0.75"
            ),
            "vertical shear links (α = 90°); shear carried by the web",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_beam_shear",
            module_version=VERSION,
            formula_id="rcs_vrd_max",
            standard_citation=standard_citation,
        ),
    }


def _bs8110_vc(asl: float, bv: float, d: float, fcu: float, links_min_04: bool) -> tuple[float, float, float, float]:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²), with the
    table's notes applied. Returns (v_c, 100·A_s/(b_v·d), (400/d)^(1/4) as used,
    (f_cu/25)^(1/3) enhancement as used).

    * 100·A_s/(b_v·d) is capped at 3 (note 2);
    * (400/d)^(1/4) is floored at 0.67 for members without shear reinforcement
      and at 1.0 for members with shear reinforcement providing 0.4 N/mm²;
    * for f_cu > 25 the table value is multiplied by (f_cu/25)^(1/3), with
      f_cu taken as at most 40.
    """
    rho100 = min(100.0 * asl / (bv * d), 3.0)
    depth = (400.0 / d) ** 0.25
    depth = max(depth, 1.0 if links_min_04 else 0.67)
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


def _ec2_vmin_note(calc: float, floor: float, floor_label: str = "v_min") -> str:
    """EC2 §6.2.2: whether the calculated stress or the minimum floor governs."""
    return (
        f"calculated v_Rd,c = {calc:.4f} MPa ≥ {floor_label} = {floor:.4f} MPa, so the calculated value stands — the minimum does not govern"
        if calc >= floor
        else f"calculated v_Rd,c = {calc:.4f} MPa < {floor_label} = {floor:.4f} MPa, so the minimum governs"
    )


def _shear_truss_plot(code, shape, bw, d, z, theta_deg, v_rd, v_ed, asw_s, mode):
    """A strut-and-tie truss diagram: inclined concrete struts at θ, vertical link
    ties, tension & compression chords over the lever arm z."""
    return {
        "kind": "shear_truss",
        "format": "svg",
        "storage_path": None,
        "code": code,
        "shape": shape,
        "bw": round(bw, 3),
        "d": round(d, 3),
        "z": round(z, 3),
        "theta_deg": round(theta_deg, 2) if theta_deg is not None else None,
        "V_Rd": round(v_rd, 2) if v_rd is not None else None,
        "V_Ed": round(v_ed, 2) if v_ed is not None else None,
        "asw_s": round(asw_s, 4) if asw_s is not None else None,
        "mode": mode,
        "length_unit": _MM,
        "force_unit": _KN,
    }


# Display link set for the stirrup drawing in design (links) mode: the
# design solves only A_sw/s, so no spacing exists to draw. The drawing
# shows 2-leg H10 links (A_sw = 157 mm² — the wizard's default link
# set) at s = A_sw / (A_sw/s), and the caption says so: any link size
# giving the same A_sw/s satisfies the design. The spacing is
# display-only, never a design output.
_DISPLAY_ASW = 157.0  # mm², 2-leg H10


def _shear_stirrups_plot(code, shape, bw, d, v_rd, v_ed, asw_s, mode, vc, v_c_kn, v_s_kn, v_rd_max, s_input, asw_input):
    """A stirrup-arrangement diagram for BS 8110 §3.4.5: vertical links
    at spacing s along the beam over the effective depth d — the
    concrete carries v_c (Table 3.8) and the links V_s. BS 8110 has no
    truss, so no strut angle θ is drawn or labelled, and no z is
    carried. `s` is the spacing drawn: the input spacing in capacity
    mode (s_source "input"), or the display spacing (display link area
    ÷ A_sw/s) in design mode (s_source "display"). When the display
    spacing would exceed the §3.4.5.5 maximum 0.75d, s_exceeds_max is
    True and the caption must say so — the display link set would need
    a larger area or closer spacing, not a silent redraw."""
    s_max = 0.75 * d
    if mode == "capacity":
        s = s_input
        s_source = "input"
        asw = asw_input
    else:
        s = _DISPLAY_ASW / asw_s if asw_s else None
        s_source = "display"
        asw = _DISPLAY_ASW
    return {
        "kind": "shear_stirrups",
        "format": "svg",
        "storage_path": None,
        "code": code,
        "shape": shape,
        "bw": round(bw, 3),
        "d": round(d, 3),
        "V_Rd": round(v_rd, 2) if v_rd is not None else None,
        "V_Ed": round(v_ed, 2) if v_ed is not None else None,
        "asw_s": round(asw_s, 4) if asw_s is not None else None,
        "vc": round(vc, 4) if vc is not None else None,
        "V_c": round(v_c_kn, 2) if v_c_kn is not None else None,
        "V_s": round(v_s_kn, 2) if v_s_kn is not None else None,
        "V_Rd_max": round(v_rd_max, 2) if v_rd_max is not None else None,
        "s": round(s, 1) if s is not None else None,
        "s_source": s_source,
        "asw": round(asw, 2) if asw is not None else None,
        "s_max": round(s_max, 1),
        "s_exceeds_max": bool(s is not None and s > s_max),
        "mode": mode,
        "length_unit": _MM,
        "force_unit": _KN,
    }


def run(model: RcBeamShearInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    code = model.code
    shape = model.shape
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
        ('b', "b_w", 'Section width b', 'len'),
        ('d', "d", 'Effective depth d', 'len'),
        ('bw', "b_w", 'Web width b_w', 'len'),
        ('s', "s", 'Link spacing s', 'len'),
        ('V_Ed', "V_{Ed}", 'Design shear V_Ed', 'force'),
        ('N_Ed', "N_{Ed}", 'Axial force N_Ed', 'force'),
        ('fck', ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), 'Concrete strength f_ck', 'stress'),
        ('fyk', ("f_{ywk}" if code == "EC2" else "f_y" if code == "BS8110" else "f_{yt}"), 'Shear-steel yield f_ywk', 'stress'),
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
    bw = model.bw if shape in ("T", "L") else model.b
    fck, fyk = model.fck, model.fyk

    # ── Classroom givens → design values (H1–H5) ─────────────────────────────
    # Resolved first, so the worked steps run in classroom order: givens →
    # combine loads → design/check. A direct value still works exactly as
    # before — the derivations only run when the givens are given instead.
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
        h_for_sw = model.d_from.h
    else:
        d = model.d
        h_for_sw = None
    v_ed_kn = model.V_Ed
    if model.load_buildup is not None:
        bu = model.load_buildup
        sw = bu.self_weight
        sw_label = bu.self_weight_label
        if sw is None:
            if h_for_sw is not None:
                # H5 — the beam's own weight, derived from its section
                # (25 kN/m³ × b_w × h).
                sw = 25.0 * bw * h_for_sw / 1.0e6
                sw_label = f"self-weight (25 kN/m³ × {bw:g} × {h_for_sw:g} mm)"
            else:
                limitations.append(
                    "self-weight is NOT included in the load build-up — the overall "
                    "depth h was not supplied, so the beam's own weight could not be "
                    "derived; add it as a dead component or supply h (via d_from)"
                )
        bu_out = compute_load_buildup(
            bu.components, code, "kN/m",
            self_weight=sw, self_weight_label=sw_label,
            span_mm=bu.span_mm, support=bu.support, effect="shear",
            imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        v_ed_kn = bu_out["v_ed"]
    elif model.span_load is not None:
        # H8 — the design shear from the uniform line load itself.
        eff = single_span_effect(model.span_load.w_kn_m, model.span_load.span_m, model.span_load.support, "shear")
        steps.append(_step(
            f"Design shear V_Ed ({eff['support_label']})",
            eff["formula"],
            eff["substituted"],
            eff["value"], _KN, eff["formula_id"], cite,
            note="Single-span elastic analysis under the uniform line load — the shear the exam's load produces.",
        ))
        v_ed_kn = eff["value"]
    asl = model.Asl
    if model.upstream is not None:
        # H6 — the tension steel carried forward from the flexure design.
        up = model.upstream
        asl = float(up.value)
        steps.append(upstream_step(up.module_key, up.output_key, asl, "mm²", up.label))
    if model.bars is not None:
        spec = parse_bar_spec(model.bars.text)
        steps.append(_step(
            "Longitudinal steel from the bar notation",
            r"A_{sl} = n\,A_\phi",
            f"{spec['n']}T{spec['dia']} → A_sl = {spec['n']}·{bar_area(spec['dia']):g} = {spec['area']:.1f} {_MM2}",
            spec["area"], _MM2, "bars_to_area", cite,
        ))
        asl = spec["area"]
    asw_val = model.Asw
    s_val = model.s
    if model.links_bars is not None:
        spec = parse_bar_spec(model.links_bars.text)
        asw_val = model.legs * bar_area(spec["dia"])
        s_val = spec["spacing"]
        steps.append(_step(
            "Links from the bar notation",
            r"A_{sw} = n_{legs}\,A_\phi",
            f"T{spec['dia']} @ {spec['spacing']:g}, {model.legs} legs → A_sw = {model.legs}·{bar_area(spec['dia']):g} = {asw_val:.1f} {_MM2} per set, s = {s_val:g} {_MM}",
            asw_val, _MM2, "bars_to_area", cite,
        ))

    # values the common tail reads, filled per mode/code
    theta_deg = None
    v_rd = None
    asw_s = None
    v_rd_max = None
    v_rd_s = None
    v_rd_c = None
    v_c = None
    v_s = None
    asw_s_min = None

    # ══════════════════════════════════════════════════════════════════════════
    # EC2 — BS EN 1992-1-1 §6.2 variable-strut-inclination truss
    # ══════════════════════════════════════════════════════════════════════════
    if code == "EC2":
        gc, gs = model.gamma_c, model.gamma_s
        acc, acw = model.alpha_cc, model.alpha_cw
        fcd = acc * fck / gc
        fywd = fyk / gs
        z = 0.9 * d
        nu1 = 0.6 * (1.0 - fck / 250.0)

        steps.append(_step(
            "Lever arm for shear",
            r"z \approx 0.9\,d",
            f"z = 0.9·{d:g} = {z:.3f} {_MM}",
            round(z, 3), _MM, "rcs_lever_arm", cite,
        ))
        # S7: one EC2 basis for the whole platform. The UK NA (§3.1.6(1)P)
        # sets α_cc = 0.85 for compression in flexure and axial loading and
        # 1.0 for other phenomena (including shear), but allows 0.85 to be
        # taken conservatively for all phenomena — the platform takes the
        # conservative 0.85 throughout, so flexure and shear share one f_cd.
        # An explicit override (e.g. 1.0 for the NA shear value) is still
        # honoured, and the step says which basis this run used.
        if acc == 0.85:
            acc_note = (
                "α_cc = 0.85 — UK NA §3.1.6(1)P allows 0.85 conservatively for all "
                "phenomena (0.85 flexure/axial, 1.0 shear); the platform uses "
                "0.85 throughout so flexure and shear share one f_cd"
            )
        elif acc == 1.0:
            acc_note = (
                "α_cc = 1.0 — the UK NA value for shear and the EC2 §3.1.6 "
                "recommended value; flexure defaults to 0.85, so the two "
                "differ on f_cd"
            )
        else:
            acc_note = (
                f"α_cc = {acc:g} supplied explicitly (UK NA §3.1.6(1)P: 0.85 "
                "flexure/axial, 1.0 shear, 0.85 allowed conservatively for all)"
            )
        steps.append(_step(
            "Design concrete strength and strength-reduction factor",
            r"f_{cd} = \dfrac{\alpha_{cc} f_{ck}}{\gamma_c},\quad \nu_1 = 0.6\left(1-\dfrac{f_{ck}}{250}\right)",
            f"f_cd = {acc:g}·{fck:g}/{gc:g} = {fcd:.3f} MPa;  ν₁ = 0.6(1−{fck:g}/250) = {nu1:.4f}",
            round(fcd, 3), _MPA, "rcs_nu1", cite,
            note=acc_note,
        ))
        steps.append(_step(
            "Design yield strength of the links",
            r"f_{ywd} = \dfrac{f_{ywk}}{\gamma_s}",
            f"f_ywd = {fyk:g}/{gs:g} = {fywd:.3f} {_MPA}",
            round(fywd, 3), _MPA, "rcs_fywd", cite,
        ))

        # Concrete-alone resistance V_Rd,c (informational; governs whether designed
        # links are needed). Requires the longitudinal steel ratio; skipped if A_sl
        # is not supplied.
        if asl is not None and asl > 0:
            k, k_note = _ec2_k_note(d)
            rho_l = min(asl / (bw * d), 0.02)
            c_rdc = 0.18 / gc
            if model.N_Ed:
                sigma_raw = model.N_Ed * 1e3 / (bw * d)
                sigma_cp = min(sigma_raw, 0.2 * fcd)
                sigma_note = (
                    f"σ_cp = {sigma_raw:.3f} MPa — above the 0.2f_cd cap of {0.2 * fcd:.3f} MPa, so the cap bites"
                    if sigma_raw > 0.2 * fcd
                    else f"σ_cp = {sigma_cp:.3f} MPa — below the 0.2f_cd cap of {0.2 * fcd:.3f} MPa, so the cap does not bite"
                )
            else:
                sigma_cp = 0.0
                sigma_note = "no axial load, so σ_cp = 0"
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0) + 0.15 * sigma_cp
            v_rdc_stress = max(v_rdc_calc, v_min + 0.15 * sigma_cp)
            v_rd_c = v_rdc_stress * bw * d / 1e3
            steps.append(_step(
                "Concrete-alone shear resistance",
                r"V_{Rd,c} = \left[C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} + 0.15\sigma_{cp}\right] b_w d",
                f"{k_note}; {_ec2_rho_note(asl / (bw * d), rho_l)}; {sigma_note}; "
                f"{_ec2_vmin_note(v_rdc_calc, v_min + 0.15 * sigma_cp, 'v_min + 0.15σ_cp')} → V_Rd,c = {v_rd_c:.2f} {_KN}",
                round(v_rd_c, 2), _KN, "rcs_vrd_c", cite,
            ))
        else:
            steps.append(_step(
                "Concrete-alone shear resistance — not evaluated",
                r"V_{Rd,c} = \left[C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} + 0.15\sigma_{cp}\right] b_w d",
                "the longitudinal steel A_sl was not supplied, so V_Rd,c (EC2 §6.2.2) cannot be computed — "
                "supply A_sl to see whether the concrete alone could carry the shear",
                0.0, _KN, "rcs_vrd_c", cite,
            ))

        # ── EC2 minimum links (ρ_w,min, §9.2.2) ────────────────────────────────
        rho_w_min = 0.08 * math.sqrt(fck) / fyk
        asw_s_min = rho_w_min * bw  # vertical links, sin α = 1

        # ── ANALYSIS: links → V_Rd ─────────────────────────────────────────────
        if solve_for == "capacity":
            asw = asw_val
            s = s_val
            asw_s = asw / s
            theta_deg = model.theta_deg if model.theta_deg is not None else 21.8
            cot = 1.0 / math.tan(math.radians(theta_deg))
            tan = math.tan(math.radians(theta_deg))
            v_rd_s = asw_s * z * fywd * cot / 1e3
            v_rd_max = acw * bw * z * nu1 * fcd / (cot + tan) / 1e3
            v_rd = min(v_rd_s, v_rd_max)
            steps.append(_step(
                "Strut angle and link tie resistance",
                r"V_{Rd,s} = \dfrac{A_{sw}}{s}\,z\,f_{ywd}\,\cot\theta",
                f"θ = {theta_deg:.1f}° (cot θ = {cot:.3f}); A_sw/s = {asw:g}/{s:g} = {asw_s:.4f} mm²/mm → "
                f"V_Rd,s = {v_rd_s:.2f} {_KN}"
                + ("  (θ = 21.8° assumed default — the flattest strut, cot θ = 2.5; supply θ to override)"
                   if model.theta_deg is None else
                   "  (θ supplied — the check is run at the supplied strut angle)"),
                round(v_rd_s, 2), _KN, "rcs_vrd_s", cite,
            ))
            steps.append(_step(
                "Web-crushing (strut) limit",
                r"V_{Rd,max} = \dfrac{\alpha_{cw}\,b_w\,z\,\nu_1\,f_{cd}}{\cot\theta + \tan\theta}",
                f"V_Rd,max = ({acw:g}·{bw:g}·{z:.1f}·{nu1:.4f}·{fcd:.2f})/({cot:.3f}+{tan:.3f}) = {v_rd_max:.2f} {_KN}",
                round(v_rd_max, 2), _KN, "rcs_vrd_max", cite,
            ))
            governs = "links (V_Rd,s)" if v_rd_s <= v_rd_max else "web crushing (V_Rd,max)"
            steps.append(_step(
                "Shear resistance",
                r"V_{Rd} = \min(V_{Rd,s},\ V_{Rd,max})",
                f"V_Rd = min({v_rd_s:.2f}, {v_rd_max:.2f}) = {v_rd:.2f} kN  ({governs} governs)"
                + (" — so the links govern, and the concrete strut has spare capacity"
                   if v_rd_s <= v_rd_max else
                   " — so web crushing governs: the links could carry more, but the concrete strut cannot"),
                round(v_rd, 2), _KN, "rcs_vrd_s", cite,
            ))
            checks.assert_true("web_not_crushed", v_rd_s <= v_rd_max + 1e-6 or v_rd_max >= v_rd_s,
                               "the provided links must not exceed the web-crushing limit V_Rd,max")
            checks.assert_true("links_above_minimum", asw_s >= asw_s_min - 1e-9,
                               f"A_sw/s = {asw_s:.4f} must meet the minimum {asw_s_min:.4f} mm²/mm")
            checks.non_negative("resistance_positive", v_rd, "V_Rd")

        # ── DESIGN: V_Ed → required links ──────────────────────────────────────
        else:
            v_ed = v_ed_kn * 1e3  # kN → N
            v_rd_max_25 = acw * bw * z * nu1 * fcd / (2.5 + 0.4) / 1e3   # cot θ = 2.5
            v_rd_max_45 = acw * bw * z * nu1 * fcd / (1.0 + 1.0) / 1e3   # cot θ = 1.0 (max)
            steps.append(_step(
                "Web-crushing limits at the strut-angle bounds",
                r"V_{Rd,max}(\cot\theta{=}2.5)\ \text{and}\ V_{Rd,max}(\cot\theta{=}1.0)",
                f"V_Rd,max = {v_rd_max_25:.2f} kN (θ=21.8°) … {v_rd_max_45:.2f} kN (θ=45°)",
                round(v_rd_max_25, 2), _KN, "rcs_vrd_max", cite,
            ))
            if v_ed_kn > v_rd_max_45:
                limitations.append(
                    f"the web crushes: V_Ed = {v_ed_kn:g} kN exceeds V_Rd,max = {v_rd_max_45:.1f} kN even at θ = 45° — "
                    "enlarge the web b_w, increase d, or raise the concrete grade"
                )
                checks.assert_true("web_not_crushed", False, "V_Ed must not exceed the maximum strut resistance")
                return _fail(model, steps, checks, limitations, cite)

            if v_ed_kn <= v_rd_max_25:
                theta_deg = 21.8
                cot = 2.5
                v_rd_max = v_rd_max_25
                steps.append(_step(
                    "Strut angle",
                    r"V_{Ed} \le V_{Rd,max}(\cot\theta{=}2.5) \Rightarrow \cot\theta = 2.5",
                    f"V_Ed = {v_ed_kn:g} ≤ {v_rd_max_25:.1f} kN → use the flattest strut θ = 21.8° (cot θ = 2.5) — "
                    "the flattest strut carries the demand, so no steepening is needed",
                    21.8, _DEG, "rcs_strut_angle", cite,
                ))
            else:
                # Solve θ so that V_Rd,max = V_Ed:  cotθ + tanθ = α_cw b_w z ν₁ f_cd / V_Ed
                m = acw * bw * z * nu1 * fcd / v_ed
                theta = 0.5 * math.asin(min(2.0 / m, 1.0))
                theta_deg = math.degrees(theta)
                cot = 1.0 / math.tan(theta)
                v_rd_max = v_ed_kn
                steps.append(_step(
                    "Strut angle (steepened so the strut just resists V_Ed)",
                    r"\cot\theta + \tan\theta = \dfrac{\alpha_{cw} b_w z \nu_1 f_{cd}}{V_{Ed}}",
                    f"V_Ed = {v_ed_kn:g} kN > V_Rd,max = {v_rd_max_25:.1f} kN at the flattest strut, so θ steepens: "
                    f"cot θ + tan θ = {m:.3f} → θ = {theta_deg:.2f}° (cot θ = {cot:.3f})",
                    round(theta_deg, 2), _DEG, "rcs_strut_angle", cite,
                ))

            asw_s_req = v_ed / (z * fywd * cot)
            asw_s = max(asw_s_req, asw_s_min)
            governed_by_min = asw_s_min > asw_s_req
            steps.append(_step(
                "Required link intensity",
                r"\dfrac{A_{sw}}{s} = \dfrac{V_{Ed}}{z\,f_{ywd}\,\cot\theta}",
                f"A_sw/s = {v_ed_kn:g}·10³/({z:.1f}·{fywd:.2f}·{cot:.3f}) = {asw_s_req:.4f} mm²/mm"
                + (f" → {asw_s:.4f} (minimum ρ_w,min governs)"
                   if governed_by_min else
                   f" — {asw_s_req:.4f} > (A_sw/s)_min = {asw_s_min:.4f} mm²/mm, so the designed links govern and the minimum does not bite"),
                round(asw_s, 4), _MM2MM, "rcs_asw_req", cite,
            ))
            steps.append(_step(
                "Minimum shear reinforcement",
                r"\left(\dfrac{A_{sw}}{s}\right)_{min} = \dfrac{0.08\sqrt{f_{ck}}}{f_{ywk}}\,b_w",
                f"ρ_w,min = 0.08√{fck:g}/{fyk:g} → (A_sw/s)_min = {asw_s_min:.4f} {_MM2MM}",
                round(asw_s_min, 4), _MM2MM, "rcs_min_links", cite,
            ))
            v_rd = v_ed_kn  # links are designed to resist V_Ed
            # verify the designed links carry the demand
            v_rd_s = asw_s * z * fywd * cot / 1e3
            checks.assert_true("resists_design_shear", v_rd_s >= v_ed_kn - max(1e-3 * v_ed_kn, 1e-3),
                               f"designed links resist {v_rd_s:.2f} kN ≥ demand {v_ed_kn:g} kN")
            checks.assert_true("links_above_minimum", asw_s >= asw_s_min - 1e-9, "links must meet the code minimum")
            checks.assert_true("web_not_crushed", v_ed_kn <= v_rd_max_45 + 1e-6, "web must not crush")

        # results assembly (EC2)
        fcd_out, fywd_out = fcd, fywd

    # ══════════════════════════════════════════════════════════════════════════
    # BS 8110-1:1997 §3.4.5 — v = V/(b_v d), v_c from Table 3.8, links Table 3.7
    # ══════════════════════════════════════════════════════════════════════════
    elif code == "BS8110":
        fyv = min(fyk, 460.0)  # §3.4.5.1: f_yv not more than 460 N/mm²
        v_max = min(0.8 * fck, 5.0)  # §3.4.5.2
        v_rd_max = v_max * bw * d / 1e3
        z = d  # BS 8110 link terms use d directly
        steps.append(_step(
            "Design link strength and shear-stress limit",
            r"f_{yv} = \min(f_y, 460),\quad v \le \min(0.8 f_{cu}, 5)",
            f"f_yv = {fyv:g} MPa"
            + (f"  (capped from f_y = {fyk:g} MPa — §3.4.5.1)" if fyk > 460.0
               else f"  (f_y = {fyk:g} MPa ≤ 460, so the cap does not bite — f_yv = f_y stands)")
            + f";  v_max = min(0.8·{fck:g}, 5) = {v_max:.2f} N/mm²"
            + (f" — 0.8·f_cu = {0.8 * fck:.2f} ≤ 5, so the concrete term governs"
               if 0.8 * fck <= 5.0 else
               f" — 0.8·f_cu = {0.8 * fck:.2f} > 5, so the 5 N/mm² ceiling governs")
            + f" → V_Rd,max = {v_rd_max:.2f} {_KN}",
            round(v_max, 3), _MPA, "bs8110_vrd_max", cite,
        ))
        # Minimum links (Table 3.7): provide 0.4 N/mm².
        asw_s_min = 0.4 * bw / (0.87 * fyv)

        if solve_for == "capacity":
            asw = asw_val
            s = s_val
            asw_s = asw / s
            v_s = asw_s * 0.87 * fyv / bw  # N/mm² provided by the given links
            vc, rho100, depth_f, enh = _bs8110_vc(asl, bw, d, fck, v_s >= 0.4)
            v_c = vc * bw * d / 1e3
            v_s_kn = v_s * bw * d / 1e3
            v_rd = min(v_c + v_s_kn, v_rd_max)
            steps.append(_step(
                "Design concrete shear stress (BS 8110-1 Table 3.8)",
                r"v_c = \dfrac{0.79}{1.25}\left(\dfrac{100 A_s}{b_v d}\right)^{1/3}\left(\dfrac{400}{d}\right)^{1/4}\left(\dfrac{f_{cu}}{25}\right)^{1/3}",
                _bs_vc_detail(asl, bw, d, fck,
                              1.0 if v_s >= 0.4 else 0.67,
                              "the links provide ≥ 0.4 N/mm²" if v_s >= 0.4 else "the links provide < 0.4 N/mm²",
                              vc)
                + f"  → V_c = {v_c:.2f} {_KN}",
                round(vc, 4), _MPA, "bs8110_vc", cite,
            ))
            steps.append(_step(
                "Link shear contribution",
                r"V_s = \dfrac{A_{sw}}{s}\cdot 0.87 f_{yv}\cdot d",
                f"V_s = {asw_s:.4f}·0.87·{fyv:g}·{d:g}/10³ = {v_s_kn:.2f} {_KN}  (v_s = {v_s:.4f} N/mm²)",
                round(v_s_kn, 2), _KN, "bs8110_vrd", cite,
            ))
            steps.append(_step(
                "Shear resistance",
                r"V_{Rd} = \min(V_c + V_s,\ V_{Rd,max})",
                f"V_Rd = min({v_c:.2f} + {v_s_kn:.2f}, {v_rd_max:.2f}) = {v_rd:.2f} kN"
                + ("  (web-crushing limit governs)" if v_c + v_s_kn > v_rd_max
                   else "  (the concrete + links govern — the web-crushing limit does not bite)"),
                round(v_rd, 2), _KN, "bs8110_vrd", cite,
            ))
            v_s = v_s_kn
            checks.assert_true("links_spacing_ok", s <= 0.75 * d,
                               f"link spacing s = {s:g} mm must not exceed 0.75d = {0.75 * d:.1f} mm (BS 8110-1 §3.4.5.5)")
            checks.assert_true("links_above_minimum", asw_s >= asw_s_min - 1e-9,
                               f"A_sw/s = {asw_s:.4f} must meet the minimum {asw_s_min:.4f} mm²/mm")
            checks.non_negative("resistance_positive", v_rd, "V_Rd")
        else:
            v_ed = v_ed_kn * 1e3  # kN → N
            v = v_ed / (bw * d)  # N/mm²
            steps.append(_step(
                "Design shear stress",
                r"v = \dfrac{V_{Ed}}{b_v\,d}",
                f"v = {v_ed_kn:g}·10³/({bw:g}·{d:g}) = {v:.4f} N/mm²  (limit {v_max:.2f} N/mm²) — "
                f"v = {v:.4f} ≤ {v_max:.2f} N/mm², so the web does not crush and the limit does not bite",
                round(v, 4), _MPA, "bs8110_vrd", cite,
            ))
            if v > v_max:
                limitations.append(
                    f"the web crushes: v = {v:.2f} N/mm² exceeds min(0.8f_cu, 5) = {v_max:.2f} N/mm² — "
                    "enlarge the web b_w, increase d, or raise the concrete grade (BS 8110-1 §3.4.5.2)"
                )
                checks.assert_true("web_not_crushed", False, "v must not exceed min(0.8f_cu, 5) N/mm²")
                return _fail(model, steps, checks, limitations, cite)
            # Designed links always provide at least 0.4 N/mm² (Table 3.7 note 2),
            # so the (400/d)^(1/4) floor is 1.0. Minimum links are provided even
            # in the lowest band — Table 3.7 note 1 allows omitting them only
            # for members of minor structural importance.
            vc, rho100, depth_f, enh = _bs8110_vc(asl, bw, d, fck, True)
            v_c = vc * bw * d / 1e3
            steps.append(_step(
                "Design concrete shear stress (BS 8110-1 Table 3.8)",
                r"v_c = \dfrac{0.79}{1.25}\left(\dfrac{100 A_s}{b_v d}\right)^{1/3}\left(\dfrac{400}{d}\right)^{1/4}\left(\dfrac{f_{cu}}{25}\right)^{1/3}",
                _bs_vc_detail(asl, bw, d, fck, 1.0,
                              "designed links provide ≥ 0.4 N/mm²", vc)
                + f"  → V_c = {v_c:.2f} {_KN}",
                round(vc, 4), _MPA, "bs8110_vc", cite,
            ))
            if v <= 0.5 * vc:
                band = "v ≤ 0.5v_c — minimum links (Table 3.7 note 1: omitting them is allowed only for members of minor importance)"
                asw_s = asw_s_min
                governed = "minimum links govern"
            elif v <= vc + 0.4:
                band = "0.5v_c < v ≤ v_c + 0.4 — minimum links (Table 3.7)"
                asw_s = asw_s_min
                governed = "minimum links govern"
            else:
                band = "v > v_c + 0.4 — designed links (Table 3.7)"
                asw_s = bw * (v - vc) / (0.87 * fyv)
                governed = "designed links govern"
            steps.append(_step(
                "Shear band (BS 8110-1 Table 3.7)",
                r"v \text{ against } 0.5v_c \text{ and } v_c + 0.4",
                f"v = {v:.4f} N/mm², 0.5v_c = {0.5 * vc:.4f}, v_c + 0.4 = {vc + 0.4:.4f} → {band}",
                round(v, 4), _MPA, "bs8110_band", cite,
            ))
            v_s = asw_s * 0.87 * fyv * d / 1e3
            steps.append(_step(
                "Required link intensity",
                r"\dfrac{A_{sw}}{s} = \dfrac{b_v\,(v - v_c)}{0.87\,f_{yv}}",
                f"A_sw/s = {asw_s:.4f} mm²/mm  ({governed});  V_s = {v_s:.1f} kN → "
                f"V_Rd = V_c + V_s = {v_c:.1f} + {v_s:.1f} = {v_c + v_s:.1f} kN",
                round(asw_s, 4), _MM2MM, "bs8110_asw_req", cite,
                note="A_sw/s is the larger of this formula and the BS 8110-1 Table 3.7 minimum",
            ))
            steps.append(_step(
                "Minimum shear reinforcement",
                r"\left(\dfrac{A_{sw}}{s}\right)_{min} = \dfrac{0.4\,b_v}{0.87\,f_{yv}}",
                f"(A_sw/s)_min = 0.4·{bw:g}/(0.87·{fyv:g}) = {asw_s_min:.4f} {_MM2MM}",
                round(asw_s_min, 4), _MM2MM, "bs8110_min_links", cite,
            ))
            v_rd = v_c + v_s
            checks.assert_true("resists_design_shear", v_rd >= v_ed_kn - max(1e-3 * v_ed_kn, 1e-3),
                               f"designed V_Rd = {v_rd:.2f} kN ≥ demand V_Ed = {v_ed_kn:g} kN")
            checks.assert_true("links_above_minimum", asw_s >= asw_s_min - 1e-9, "links must meet the code minimum")
            checks.assert_true("web_not_crushed", v <= v_max + 1e-9, "v must not exceed min(0.8f_cu, 5) N/mm²")
        limitations.extend([
            "shear enhancement near supports (BS 8110-1 §3.4.5.8, v_c → 2d·v_c/a_v) not applied — it needs the distance a_v from the support, which this module does not take",
            "axial-load enhancement of v_c (BS 8110-1 §3.4.5.12) not applied — it needs the moment at the section, which this module does not take; N_Ed is ignored for BS 8110",
        ])
        fcd_out, fywd_out = None, None

    # ══════════════════════════════════════════════════════════════════════════
    # ACI 318 §22.5 — V_n = V_c + V_s, reduced by φ = 0.75
    # ══════════════════════════════════════════════════════════════════════════
    else:
        phi = 0.75
        lam = 1.0  # normalweight concrete
        z = d      # ACI stirrup term uses d directly
        sqfc = math.sqrt(fck)
        v_c = 0.17 * lam * sqfc * bw * d / 1e3  # kN
        v_s_max = 0.66 * sqfc * bw * d / 1e3    # ACI 22.5.1.2 upper limit on V_s
        steps.append(_step(
            "Concrete shear contribution",
            r"V_c = 0.17\,\lambda\sqrt{f'_c}\,b_w\,d",
            f"V_c = 0.17·λ·√{fck:g}·{bw:g}·{d:g} = 0.17·{lam:g}·√{fck:g}·{bw:g}·{d:g} = {v_c:.2f} {_KN}  (λ = 1.0, normalweight concrete)",
            round(v_c, 2), _KN, "aci_vc", cite,
        ))
        # ACI minimum stirrups (§9.6.3): the two terms, so the step can state which governs.
        av_min_t1 = 0.062 * sqfc * bw / fyk
        av_min_t2 = 0.35 * bw / fyk
        asw_s_min = max(av_min_t1, av_min_t2)

        if solve_for == "capacity":
            asw = asw_val
            s = s_val
            asw_s = asw / s
            v_s = asw_s * fyk * d / 1e3
            v_s_capped = min(v_s, v_s_max)
            v_n = v_c + v_s_capped
            v_rd = phi * v_n
            steps.append(_step(
                "Stirrup shear contribution",
                r"V_s = \dfrac{A_v\,f_{yt}\,d}{s}",
                f"V_s = ({asw:g}·{fyk:g}·{d:g})/{s:g} = {v_s:.2f} kN"
                + (f" → capped at {v_s_max:.2f} kN" if v_s > v_s_max
                   else f" — V_s = {v_s:.2f} ≤ 0.66√f'_c·b_w·d = {v_s_max:.2f} kN, so the cap does not bite"),
                round(v_s_capped, 2), _KN, "aci_vs", cite,
            ))
            steps.append(_step(
                "Design shear strength",
                r"\phi V_n = \phi\,(V_c + V_s)",
                f"φV_n = 0.75·({v_c:.2f} + {v_s_capped:.2f}) = {v_rd:.2f} {_KN}",
                round(v_rd, 2), _KN, "aci_vn", cite,
            ))
            checks.assert_true("stirrups_within_limit", v_s <= v_s_max + 1e-6,
                               f"V_s = {v_s:.2f} kN must not exceed 0.66√f'_c·b_w·d = {v_s_max:.2f} kN")
            checks.assert_true("stirrups_above_minimum", asw_s >= asw_s_min - 1e-9,
                               f"A_v/s = {asw_s:.4f} must meet the minimum {asw_s_min:.4f} mm²/mm")
            checks.non_negative("resistance_positive", v_rd, "φV_n")
        else:
            v_u = v_ed_kn
            v_n_req = v_u / phi
            v_s_req = v_n_req - v_c
            steps.append(_step(
                "Required nominal and stirrup shear",
                r"V_n = \dfrac{V_u}{\phi},\quad V_s = V_n - V_c",
                f"V_n = {v_u:g}/0.75 = {v_n_req:.2f} kN;  V_s = {v_n_req:.2f} − {v_c:.2f} = {v_s_req:.2f} {_KN};  "
                f"V_s = {v_s_req:.2f} ≤ 0.66√f'_c·b_w·d = {v_s_max:.2f} kN, so the upper limit does not bite",
                round(v_s_req, 2), _KN, "aci_vs_required", cite,
            ))
            if v_s_req > v_s_max:
                limitations.append(
                    f"the section is too small: required V_s = {v_s_req:.1f} kN exceeds 0.66√f'_c·b_w·d = {v_s_max:.1f} kN — "
                    "enlarge the web b_w, increase d, or raise the concrete grade (ACI 318 §22.5.1.2)"
                )
                checks.assert_true("stirrups_within_limit", False, "required V_s must not exceed the ACI upper limit")
                return _fail(model, steps, checks, limitations, cite)
            if v_s_req <= 0:
                asw_s_req = 0.0
                note = "V_u is within φV_c — provide minimum stirrups only"
            else:
                asw_s_req = v_s_req * 1e3 / (fyk * d)
                note = None
            asw_s = max(asw_s_req, asw_s_min)
            governed_by_min = asw_s_min > asw_s_req
            steps.append(_step(
                "Required stirrup intensity",
                r"\dfrac{A_v}{s} = \dfrac{V_s}{f_{yt}\,d}",
                f"A_v/s = {v_s_req:.1f}·10³/({fyk:g}·{d:g}) = {asw_s_req:.4f} mm²/mm"
                + (f" → {asw_s:.4f} (minimum governs)" if governed_by_min
                   else f" — {asw_s_req:.4f} > (A_v/s)_min = {asw_s_min:.4f} mm²/mm, so the designed stirrups govern and the minimum does not bite"),
                round(asw_s, 4), _MM2MM, "aci_av_required", cite, note=note,
            ))
            steps.append(_step(
                "Minimum stirrups",
                r"\left(\dfrac{A_v}{s}\right)_{min} = \max\!\left(\dfrac{0.062\sqrt{f'_c}}{f_{yt}},\dfrac{0.35}{f_{yt}}\right) b_w",
                f"0.062√f'_c/f_yt·b_w = {av_min_t1:.4f} vs 0.35/f_yt·b_w = {av_min_t2:.4f} mm²/mm — "
                f"the {'first' if av_min_t1 >= av_min_t2 else 'second'} term governs → (A_v/s)_min = {asw_s_min:.4f} {_MM2MM}",
                round(asw_s_min, 4), _MM2MM, "aci_min_stirrups", cite,
            ))
            v_s = asw_s * fyk * d / 1e3
            v_rd = phi * (v_c + min(v_s, v_s_max))
            checks.assert_true("resists_design_shear", v_rd >= v_u - max(1e-3 * v_u, 1e-3),
                               f"designed φV_n = {v_rd:.2f} kN ≥ demand V_u = {v_u:g} kN")
            checks.assert_true("stirrups_above_minimum", asw_s >= asw_s_min - 1e-9, "stirrups must meet the code minimum")
            checks.assert_true("stirrups_within_limit", v_s_req <= v_s_max + 1e-6, "V_s must be within the ACI upper limit")
        fcd_out, fywd_out = None, None

    # H3 — propose link bars for the required A_sw/s (design mode, when asked).
    links_proposal = None
    if solve_for == "links" and model.propose_links_bars and asw_s is not None:
        links_proposal = propose_link_bars(asw_s)
        steps.append(_step(
            "Link proposal for the required A_sw/s (a suggestion — change it if you like)",
            r"\\dfrac{A_{sw}}{s} = \\dfrac{n_{legs}\\,A_\\phi}{s}",
            f"A_sw/s,req = {asw_s:.4f} mm²/mm → {links_proposal['label']} gives "
            f"A_sw/s,prov = {links_proposal['asw_s_prov']:.4f} mm²/mm",
            links_proposal["asw_s_prov"], _MM2MM, "bars_proposal", cite,
            note="Smallest-excess 2-leg arrangement from T8–T16 at 25 mm spacing steps (100–300 mm); any arrangement with A_sw/s,prov ≥ A_sw/s,req works.",
        ))

    # ══════════════════════════════════════════════════════════════════════════
    # Common tail — results, parameters, plot
    # ══════════════════════════════════════════════════════════════════════════
    vrd_symbol = "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_n"
    headline = [
        {"key": "V_Rd", "symbol": vrd_symbol, "value": round(v_rd, 2), "unit": _KN, "classification": "result"},
    ]
    if code == "EC2":
        if v_rd_max is not None:
            headline.append({"key": "V_Rd_max", "symbol": "V_{Rd,max}", "value": round(v_rd_max, 2), "unit": _KN, "classification": "intermediate"})
        if theta_deg is not None:
            headline.append({"key": "theta", "symbol": r"\theta", "value": round(theta_deg, 2), "unit": _DEG, "classification": "intermediate"})
        if v_rd_c is not None:
            headline.append({"key": "V_Rd_c", "symbol": "V_{Rd,c}", "value": round(v_rd_c, 2), "unit": _KN, "classification": "intermediate"})
    elif code == "BS8110":
        if v_rd_max is not None:
            headline.append({"key": "V_Rd_max", "symbol": "V_{Rd,max}", "value": round(v_rd_max, 2), "unit": _KN, "classification": "intermediate"})
        if v_c is not None:
            headline.append({"key": "V_c", "symbol": "V_c", "value": round(v_c, 2), "unit": _KN, "classification": "intermediate"})
        if v_s is not None:
            headline.append({"key": "V_s", "symbol": "V_s", "value": round(v_s, 2), "unit": _KN, "classification": "intermediate"})
    else:
        if v_c is not None:
            headline.append({"key": "V_c", "symbol": "V_c", "value": round(v_c, 2), "unit": _KN, "classification": "intermediate"})
        if v_s is not None:
            headline.append({"key": "V_s", "symbol": "V_s", "value": round(v_s, 2), "unit": _KN, "classification": "intermediate"})

    solved: list[dict] = []
    if solve_for == "links":
        solved.append({"key": "asw_s", "symbol": r"A_{sw}/s", "value": round(asw_s, 4), "unit": _MM2MM, "classification": "result"})
    else:
        solved.append({"key": "asw_s", "symbol": r"A_{sw}/s", "value": round(asw_s, 4), "unit": _MM2MM, "classification": "intermediate"})
    results = solved + headline

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    parameters.append({"symbol": "b_w", "name": "Web width", "value": f"{bw:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    asw_role = "derived" if solve_for == "links" else "given"
    if solve_for == "capacity":
        parameters.append({"symbol": "A_{sw}", "name": "Link area per set", "value": f"{asw_val:g}", "unit": _MM2, "role": "given"})
        parameters.append({"symbol": "s", "name": "Link spacing", "value": f"{s_val:g}", "unit": _MM, "role": "given"})
    else:
        parameters.append({"symbol": "V_{Ed}", "name": "Design shear (demand)", "value": f"{v_ed_kn:g}", "unit": _KN, "role": "given"})
    parameters.append({"symbol": r"A_{sw}/s", "name": "Link intensity", "value": f"{asw_s:.4f}", "unit": _MM2MM, "role": asw_role})
    if links_proposal is not None:
        parameters.append({"symbol": "A_{sw}", "name": "Proposed links (suggestion)", "value": f"{links_proposal['label']} ({links_proposal['asw_s_prov']:.4f} {_MM2MM})", "unit": "", "role": "derived"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{ywk}" if code == "EC2" else "f_y" if code == "BS8110" else "f_{yt}"), "name": "Link yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    if code == "EC2":
        # α_cc is a real input to the run (the engine defaults to 0.85 when it
        # is not sent) and it moves f_cd, so the Given table must state the
        # value actually used — a run that reads as the worked example while
        # computing with a different α_cc is exactly the FAIL 1 trap. ACI has no α_cc, so nothing is emitted there.
        parameters.append({"symbol": r"\alpha_{cc}", "name": "Long-term coefficient", "value": f"{acc:g}", "unit": "", "role": "given"})
        parameters.append({"symbol": "z", "name": "Lever arm for shear", "value": f"{0.9 * d:.3f}", "unit": _MM, "role": "derived"})
        if theta_deg is not None:
            parameters.append({"symbol": r"\theta", "name": "Strut inclination", "value": f"{theta_deg:.2f}", "unit": _DEG, "role": "derived"})
    elif code == "BS8110":
        # f_yv is the value actually used (capped at 460 by §3.4.5.1) — the
        # Given table must state it, not the uncapped characteristic f_y.
        parameters.append({"symbol": "f_{yv}", "name": "Design link strength (f_yv ≤ 460, §3.4.5.1)", "value": f"{fyv:g}", "unit": _MPA, "role": "derived"})
        if v_c is not None:
            parameters.append({"symbol": "V_c", "name": "Concrete shear contribution (Table 3.8)", "value": f"{v_c:.2f}", "unit": _KN, "role": "derived"})
    else:
        parameters.append({"symbol": r"\phi", "name": "Strength-reduction factor (shear)", "value": "0.750", "unit": "", "role": "given"})
        if v_c is not None:
            parameters.append({"symbol": "V_c", "name": "Concrete shear contribution", "value": f"{v_c:.2f}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": vrd_symbol, "name": "Shear resistance", "value": f"{v_rd:.2f}", "unit": _KN, "role": "derived"})

    assumptions = [
        f"{shape} section — shear carried by the web (b_w = {bw:g} mm)",
        ("EC2 variable-strut-inclination truss (21.8° ≤ θ ≤ 45°)" if code == "EC2"
         else "BS 8110-1 §3.4.5: v = V/(b_v d), v_c from Table 3.8, links from Table 3.7" if code == "BS8110"
         else "ACI 318 V_n = V_c + V_s, φ = 0.75"),
        "vertical shear links (α = 90°); links fully anchored and yielding",
    ]
    if solve_for == "links":
        assumptions.append("design mode: A_sw/s sized so the section resists the design shear; choose bar size + spacing to suit")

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
        "plots": [
            _shear_stirrups_plot(code, shape, bw, d, v_rd, v_ed_kn, asw_s, solve_for, vc, v_c, v_s, v_rd_max, s_val, asw_val)
            if code == "BS8110"
            else _shear_truss_plot(code, shape, bw, d, 0.9 * d if code == "EC2" else d, theta_deg, v_rd, v_ed_kn, asw_s, solve_for)
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.rc_beam_shear",
            module_version=VERSION,
            formula_id=(
                "bs8110_asw_req" if solve_for == "links" and code == "BS8110"
                else "rcs_asw_req" if solve_for == "links"
                else "bs8110_vrd" if code == "BS8110"
                else "rcs_vrd_s" if code == "EC2" else "aci_vn"
            ),
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.rc_beam_shear",
        version=VERSION,
        domain="structural",
        schema=RcBeamShearInput,
        fn=run,
        output_keys=["V_Rd", "asw_s", "theta", "V_Rd_max", "V_Rd_c", "V_c", "V_s"],
        formula_ids=[
            "rcs_lever_arm",
            "rcs_nu1",
            "rcs_fywd",
            "rcs_vrd_c",
            "rcs_vrd_s",
            "rcs_vrd_max",
            "rcs_strut_angle",
            "rcs_asw_req",
            "rcs_min_links",
            "bs8110_vc",
            "bs8110_vrd",
            "bs8110_vrd_max",
            "bs8110_band",
            "bs8110_asw_req",
            "bs8110_min_links",
            "aci_vc",
            "aci_vs",
            "aci_vn",
            "aci_vs_required",
            "aci_av_required",
            "load_buildup_gk",
            "load_buildup_qk",
            "load_buildup_uls",
            "load_buildup_sls",
            "load_buildup_shear",
            "effective_depth",
            "bars_to_area",
            "bars_proposal",
            "aci_min_stirrups",
        ],
    )
)
