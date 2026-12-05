"""struct.raft_foundation — design or check of a rigid rectangular
reinforced-concrete raft / mat foundation under a total vertical load with
biaxial moments, for **any of three design codes**.

Scope (v0.1.0): rigid rectangular raft, linear bearing-pressure
distribution q(x, y) = N/A ± M_x·y/I_x ± M_y·x/I_y with
I_x = B·L³/12 and I_y = L·B³/12, so the maxima add at one corner:
q_max = q_avg + 6|M_x|/(B·L²) + 6|M_y|/(L·B²) and q_min is the same sum
subtracted. The pressure is NEVER redistributed over a reduced contact
area: if q_min < 0 the raft would lift off at one edge and the run is an
anomaly. Design mode sizes the rectangular plan from N_total/q_allow and
the aspect ratio r = L/B (rounded up to the next 50 mm); moments supplied
in design mode enlarge the plan, keeping r, until q_max ≤ q_allow and
q_min ≥ 0 (audit G2 — the N-only plan used to be returned even when the
moments then failed its own bearing check). Check mode verifies
a given raft and provided steel (mm²/m).

Only the edge cantilever strip beyond the governing column face and that
column's punching are checked: the strip moment per metre at q_max
(M = q_max·edge²/2), one-way shear per metre at d from the column face
(V = q_max·(edge − d), zero when edge ≤ d), minimum steel, punching with
the net load deducted at q_max over the code's punching area
(conservative — the peak pressure is deducted over the whole punching
area), and shear at the column face. The governing column is treated as
an INTERIOR column (full perimeters, EC2 β = 1.15, ACI α_s = 40); an edge
or corner column needs reduced perimeters and is outside this module.

Code
----
* **BS 8110-1:1997 §3.11 (bases)** — bending at the column face
  (§3.11.2.2, §3.4.4.4, K′ = 0.156); beam shear (§3.11.3.3/§3.11.3.4,
  v_c from Table 3.8); punching on the 1.5d perimeter (§3.7.7,
  square-cornered perimeters); shear at the column face
  ≤ min(0.8√f_cu, 5); minimum steel Table 3.25. fck is read as the cube
  strength f_cu. Target edition: the final amended BS 8110-1:1997
  (Amendment 3, 2005).
* **EC2** (BS EN 1992-1-1) — bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c), punching §6.4 (control perimeter at 2d,
  β = 1.15 for an interior column, face limit v_Rd,max = 0.5·ν·f_cd);
  the design bearing resistance is supplied under BS EN 1997-1 §6.
* **ACI 318 Ch. 13** — flexure at the column face (§13.2.7.1), one-way
  shear at d from the face (§13.2.7.2, Table 22.5.5.1(c)), punching on
  the d/2 perimeter (§22.6.4.1, Table 22.6.5.2), minimum steel §13.3.3.2 /
  Table 24.4.3.2, φ = 0.90 flexure / 0.75 shear; λ_s = 1.0 for footings
  (§13.2.6.2), λ = 1.0 (normalweight). fck is read as f'_c.

The allowable / design bearing pressure is a geotechnical value (BS 8004 /
BS EN 1997-1 §6 basis) supplied by the user — this module does not compute
bearing capacity (see geotech.bearing_capacity). One total load N_total is
used for both the plan sizing and the RC design; strictly, BS 8110 sizes
the plan on service loads and designs the RC on ultimate loads — if the
two differ materially, run the sizing on the service load and the RC checks
on the factored load and take the larger plan / deeper section. The raft's
own self-weight is not included in N_total.

LIMITATION: interior spans between columns are NOT checked — that needs
the column grid and a flexible analysis, which this module does not carry;
only the edge cantilever strip and the governing column's punching are
checked. Settlement is not checked either.

A raft diagram renderer exists in v0.1.0: the run emits a ``raft_plan``
plot (plan of the raft with the governing column at the corner its edge
distances describe, the edge cantilevers, the one-way shear sections at d
from the face and the punching perimeter) alongside the numbers.

Deterministic, self-checking and fully transparent — the returned ``steps[]``
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). A raft that cannot carry the demand, or a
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
    moment_to_knm,
    parse_bar_spec,
    propose_bar_spacing,
    raft_resultants_from_columns,
    stress_to_mpa,
    upstream_step,
)
from ...core.validation import Checks
from ...core.assumption_impact import AssumptionImpactDeclaration, BoundarySpec
from ...schemas.structural.raft_foundation import RaftFoundationInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MM2M = "mm²/m"
_MPA = "MPa"
_KPA = "kPa"
_KN = "kN"
_KNM = "kN·m"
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



def _ceil_to(value: float, step: float) -> float:
    return math.ceil(value / step - 1e-9) * step


def _bs8110_vc(as_per_m: float, d: float, fcu: float) -> tuple[float, float, float, float]:
    """BS 8110-1 Table 3.8 design concrete shear stress v_c (N/mm²) for a 1 m
    strip (b_v = 1000 mm). Copied from struct.pad_footing (same kernel, same
    limits — do not import across modules): 100·A_s/(b_v·d) capped at 3;
    (400/d)^(1/4) floored at 0.67 (no shear reinforcement, so the 1.0 floor
    for links providing ≥ 0.4 N/mm² does not apply); for f_cu > 25 the table
    value is multiplied by (f_cu/25)^(1/3), with f_cu taken as at most 40.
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
    """EC2 mean tensile strength f_ctm (MPa). Copied from struct.pad_footing."""
    return 0.30 * fck ** (2.0 / 3.0) if fck <= 50.0 else 2.12 * math.log(1.0 + (fck + 8.0) / 10.0)


def _aci_beta1(fc: float) -> float:
    """ACI 318 §22.2.2.4.3 stress-block depth factor β₁ (SI).
    Copied from struct.pad_footing."""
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
            "rigid raft; linear bearing-pressure distribution over the whole base (no redistribution over a reduced contact area)",
            "no shear reinforcement in the raft",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.raft_foundation",
            module_version=VERSION,
            formula_id="raft_face_moment",
            standard_citation=standard_citation,
        ),
    }


def run(model: RaftFoundationInput, standard_citation: str | None = None) -> dict:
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
        ('N_total', "N_{total}", 'Total load N_total', 'force'),
        ('M_x', "M_x", 'Moment about x-axis M_x', 'moment'),
        ('M_y', "M_y", 'Moment about y-axis M_y', 'moment'),
        ('q_allow', "q_{allow}", 'Allowable bearing pressure q_allow', 'press'),
        ('B', "B", 'Raft width B', 'len'),
        ('L', "L", 'Raft length L', 'len'),
        ('N_col', "N_{col}", 'Governing column load N_col', 'force'),
        ('bc', "b_c \\times h_c", 'Governing column width b_c', 'len'),
        ('hc', "b_c \\times h_c", 'Governing column depth h_c', 'len'),
        ('edge_B', "e_B", 'Edge distance along B', 'len'),
        ('edge_L', "e_L", 'Edge distance along L', 'len'),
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
    if model.columns is not None:
        # H10 — N_total, M_x and M_y from the column list (their resultants).
        res = raft_resultants_from_columns([c.model_dump() for c in model.columns])
        steps.extend(res["steps"])
        N = res["N_total_kn"]  # kN
        Mx_raw, My_raw = res["Mx_knm"], res["My_knm"]  # kN·m, signed (datum: the plan origin the columns were given from)
    elif model.load_buildup is not None:
        bu = model.load_buildup
        bu_out = compute_load_buildup(
            bu.components, code, "kN",
            self_weight=bu.self_weight, self_weight_label=bu.self_weight_label,
            effect="none", imposed_category=bu.imposed_category,
        )
        steps.extend(bu_out["steps"])
        N = bu_out["w_ed"]  # kN
        Mx_raw, My_raw = model.M_x, model.M_y
        if solve_for == "design":
            limitations.append(
                "the raft's own self-weight is not in N_total — the plan size is the answer, so its weight cannot be derived before sizing; add it if it is material"
            )
        elif model.B is not None and model.L is not None and h is not None:
            sw_kn = 25.0 * (model.B / 1000.0) * (model.L / 1000.0) * (h / 1000.0)
            steps.append(_step(
                "Raft self-weight (25 kN/m³)",
                r"W = \gamma_c\,B\,L\,h",
                f"W = 25 × {model.B / 1000.0:g} × {model.L / 1000.0:g} × {h / 1000.0:g} = {sw_kn:.1f} kN — "
                "stated for the record; it is NOT added to N_total, which the exam gives as the sum of the column loads",
                round(sw_kn, 1), _KN, "self_weight", cite,
            ))
    else:
        N = model.N_total       # kN
        Mx_raw, My_raw = model.M_x, model.M_y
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
    Mx, My = abs(Mx_raw), abs(My_raw)  # kN·m, magnitudes only — the maxima add
    q_allow = model.q_allow  # kPa (= kN/m²)
    N_col = model.N_col     # kN, governing column
    bc, hc = model.bc, model.hc
    edge_B_m = model.edge_B / 1000.0  # m, B-direction cantilever
    edge_L_m = model.edge_L / 1000.0  # m, L-direction cantilever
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
        r = model.aspect_ratio
        a_req_m2 = N / q_allow
        b_req_mm = math.sqrt(a_req_m2 / r) * 1000.0
        l_req_mm = r * b_req_mm
        b_min_mm = bc + 100.0  # at least 50 mm projection past the column each side
        l_min_mm = hc + 100.0
        B = _ceil_to(max(b_req_mm, b_min_mm), 50.0)
        L = _ceil_to(max(l_req_mm, l_min_mm), 50.0)
        # Moments supplied in design mode enlarge the plan (audit G2): the
        # N-only plan can fail its own bearing check when moments are large,
        # so grow B and L in 50 mm steps, keeping r, until q_max ≤ q_allow
        # and q_min ≥ 0. q_max/q_min fall as the plan grows (q_avg ~ 1/s²,
        # Δq ~ 1/s³), so the loop terminates; it is capped at 400 steps.
        moments_note = ""
        if Mx or My:
            def _trial_pressures(b_mm: float, l_mm: float) -> tuple[float, float]:
                a_m2 = b_mm * l_mm / 1e6
                q_avg_t = N / a_m2
                dq_x_t = 6.0 * Mx / ((b_mm / 1000.0) * (l_mm / 1000.0) ** 2) if Mx else 0.0
                dq_y_t = 6.0 * My / ((l_mm / 1000.0) * (b_mm / 1000.0) ** 2) if My else 0.0
                return q_avg_t + dq_x_t + dq_y_t, q_avg_t - dq_x_t - dq_y_t

            b0, l0 = B, L
            q_max_t, q_min_t = _trial_pressures(B, L)
            grown = 0
            while (q_max_t > q_allow or q_min_t < 0) and grown < 400:
                B += 50.0
                L = _ceil_to(r * B, 50.0)
                q_max_t, q_min_t = _trial_pressures(B, L)
                grown += 1
            if q_max_t <= q_allow and q_min_t >= 0:
                if grown:
                    moments_note = (
                        f"; moments M_x = {Mx:g}, M_y = {My:g} kN·m supplied — the N-only plan "
                        f"{b0:.0f} × {l0:.0f} mm would give q_max = {_trial_pressures(b0, l0)[0]:.2f} kPa "
                        f"(q_min = {_trial_pressures(b0, l0)[1]:.2f} kPa), so the plan was enlarged keeping r = {r:g} "
                        f"until q_max ≤ q_allow and q_min ≥ 0"
                    )
                else:
                    moments_note = (
                        f"; moments M_x = {Mx:g}, M_y = {My:g} kN·m supplied — the N-only plan already "
                        "satisfies q_max ≤ q_allow and q_min ≥ 0, so no enlargement was needed"
                    )
            else:
                moments_note = (
                    f"; moments M_x = {Mx:g}, M_y = {My:g} kN·m supplied — the plan could not be enlarged "
                    "enough (400 steps, 20 m) to satisfy q_max ≤ q_allow and q_min ≥ 0, so the N-only plan "
                    "is returned and the run is refused as an anomaly"
                )
                B, L = b0, l0
        steps.append(_step(
            "Required plan area and rectangular plan size",
            r"A_{req} = \dfrac{N_{total}}{q_{allow}},\quad B = \sqrt{\dfrac{A_{req}}{r}},\quad L = r\,B",
            f"A_req = {N:g}/{q_allow:g} = {a_req_m2:.3f} m² → B_req = {b_req_mm:.0f} mm, L_req = {l_req_mm:.0f} mm (r = {r:g}); "
            f"minimum {b_min_mm:.0f} × {l_min_mm:.0f} mm (50 mm past the column) → B = {B:.0f} mm, L = {L:.0f} mm (rounded up to the next 50 mm)"
            + f"; B: {'the required area governs' if b_req_mm >= b_min_mm else 'the column minimum governs'} (B_req {b_req_mm:.0f} vs minimum {b_min_mm:.0f} mm)"
            + f"; L: {'the required area governs' if l_req_mm >= l_min_mm else 'the column minimum governs'} (L_req {l_req_mm:.0f} vs minimum {l_min_mm:.0f} mm)"
            + moments_note,
            round(B, 1), _MM, "raft_plan_size", cite,
        ))
    else:
        B, L = model.B, model.L
        a_prov_m2 = B * L / 1e6
        steps.append(_step(
            "Provided plan area",
            r"A = B\,L",
            f"A = {B:g}·{L:g}/10⁶ = {a_prov_m2:.4f} m²",
            round(a_prov_m2, 4), "m²", "raft_plan_size", cite,
        ))

    # ── Bearing-pressure distribution ──────────────────────────────────────────
    a_prov_m2 = B * L / 1e6
    q_avg = N / a_prov_m2  # kPa
    # Second moments of the plan (m⁴) and the corner-pressure terms (kPa).
    ix = (B / 1000.0) * (L / 1000.0) ** 3 / 12.0   # about the x-axis
    iy = (L / 1000.0) * (B / 1000.0) ** 3 / 12.0   # about the y-axis
    dq_x = 6.0 * Mx / ((B / 1000.0) * (L / 1000.0) ** 2) if Mx else 0.0
    dq_y = 6.0 * My / ((L / 1000.0) * (B / 1000.0) ** 2) if My else 0.0
    q_max = q_avg + dq_x + dq_y
    q_min = q_avg - dq_x - dq_y
    steps.append(_step(
        "Bearing-pressure distribution (rigid raft, linear pressure)",
        r"q(x, y) = \dfrac{N_{total}}{A} \pm \dfrac{M_x\,y}{I_x} \pm \dfrac{M_y\,x}{I_y},\quad I_x = \dfrac{B L^{3}}{12},\quad I_y = \dfrac{L B^{3}}{12}",
        f"A = {a_prov_m2:.4f} m²;  q_avg = {N:g}/{a_prov_m2:.4f} = {q_avg:.2f} kPa;  "
        f"I_x = {ix:.3f} m⁴, I_y = {iy:.3f} m⁴;  "
        f"Δq_x = 6·{Mx:g}/({B / 1000:g}·{L / 1000:g}²) = {dq_x:.2f} kPa, Δq_y = 6·{My:g}/({L / 1000:g}·{B / 1000:g}²) = {dq_y:.2f} kPa;  "
        f"q_max = {q_avg:.2f} + {dq_x:.2f} + {dq_y:.2f} = {q_max:.2f} kPa (allowable {q_allow:g} kPa → utilisation {q_max / q_allow:.3f});  "
        f"q_min = {q_avg:.2f} − {dq_x:.2f} − {dq_y:.2f} = {q_min:.2f} kPa"
        + ("; q_max ≤ q_allow, so the bearing is adequate"
           if q_max <= q_allow else
           "; q_max exceeds q_allow, so the raft is too small — enlarge the plan or improve the ground")
        + ("; q_min ≥ 0, so no uplift — the whole base stays in contact"
           if q_min >= 0 else
           "; q_min < 0, so the raft would lift off at one edge — the moments are too large for this plan"),
        round(q_max, 2), _KPA, "raft_bearing_distribution", cite,
        note="The pressure is linear over the whole base and is never redistributed over a reduced contact area.",
    ))
    checks.assert_true("bearing_adequate", q_max <= q_allow,
                       f"maximum pressure q_max = {q_max:.2f} kPa must not exceed q_allow = {q_allow:g} kPa")
    checks.assert_true("no_uplift", q_min >= 0,
                       f"minimum pressure q_min = {q_min:.2f} kPa must not fall below 0 — the raft would lift off at one edge")

    # ── Bending of the edge strip at the column face, per direction ────────────
    # Cantilever past the column face is the supplied edge distance; the
    # moment per metre of strip is q_max·edge²/2 (uniform peak pressure on
    # the overhang — conservative, the pressure falls away from the corner).
    m_B = q_max * edge_B_m ** 2 / 2.0   # kN·m/m, B-direction strip
    m_L = q_max * edge_L_m ** 2 / 2.0   # kN·m/m, L-direction strip
    steps.append(_step(
        "Bending moment of the edge strip at the column face",
        r"M = \dfrac{q_{max}\,e^{2}}{2}",
        f"B-direction: e = {model.edge_B:g} mm → M = {q_max:.2f}·{edge_B_m:.3f}²/2 = {m_B:.3f} {_KNM_M};  "
        f"L-direction: e = {model.edge_L:g} mm → M = {q_max:.2f}·{edge_L_m:.3f}²/2 = {m_L:.3f} {_KNM_M}",
        round(max(m_B, m_L), 3), _KNM_M, "raft_face_moment", cite,
        note="Both strips are checked at the peak pressure q_max (conservative — the pressure falls away from the loaded corner)."
        + f" Governing: {'B' if m_B >= m_L else 'L'}-direction — the larger of the two edge-strip moments.",
    ))
    m_gov = max(m_B, m_L)

    def strip_steel(m_knm: float):
        """Required bottom steel per metre of strip for moment ``m_knm``
        (kN·m/m), on a 1000 mm strip. Copied from struct.pad_footing's
        strip_steel (same kernels, same balanced limits). Returns
        (As_per_m, x, z, k_or_rn) — or (None, reason) when the section
        cannot carry the moment singly reinforced."""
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
                "a raft is not doubly reinforced here; deepen the raft (increase d) or enlarge the plan"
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
                "deepen the raft (increase d) so φ = 0.90 applies"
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
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "raft_design_steel", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Required bottom steel (flexure, BS 8110-1 §3.4.4.4)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"B: K = {dir_results['B']['k']:.4f} (K′ = 0.1558) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], k_bal, code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], k_bal, code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "raft_design_steel", cite,
        ))
    else:
        steps.append(_step(
            "Required bottom steel (flexure, EC2 §6.1)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"B: K = {dir_results['B']['k']:.4f} (K′ = 0.1673) → A_s = {dir_results['B']['As_flex']:.1f} {_MM2M} (z = {dir_results['B']['z']:.1f} mm, x/d = {dir_results['B']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['B']['z_unc'], dir_results['B']['z'], d)}; {_k_note(dir_results['B']['k'], k_bal, code)}; x/d = {dir_results['B']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"L: K = {dir_results['L']['k']:.4f} → A_s = {dir_results['L']['As_flex']:.1f} {_MM2M} (z = {dir_results['L']['z']:.1f} mm, x/d = {dir_results['L']['x'] / d:.4f});  "
            f"{_cap_note(dir_results['L']['z_unc'], dir_results['L']['z'], d)}; {_k_note(dir_results['L']['k'], k_bal, code)}; x/d = {dir_results['L']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile",
            round(max(dir_results["B"]["As_flex"], dir_results["L"]["As_flex"]), 1), _MM2M, "raft_design_steel", cite,
        ))

    # ── Minimum steel per metre ────────────────────────────────────────────────
    as_min = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
        steps.append(_step(
            "Minimum bottom steel (EC2 §9.2.1.1)",
            r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d",
            f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min:.1f} {_MM2M} each way  "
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
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min:.1f} {_MM2M} each way",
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
                f"A_s,min = {rate:.4f}·1000·{h:g} = {as_min:.1f} {_MM2M} each way",
                round(as_min, 1), _MM2M, "aci_min_footing_steel", cite,
            ))

    # Required steel per direction = flexure, not less than the minimum.
    as_req_B = dir_results["B"]["As_flex"]
    as_req_L = dir_results["L"]["As_flex"]
    if as_min is not None:
        as_req_B = max(as_req_B, as_min)
        as_req_L = max(as_req_L, as_min)
        checks.assert_true("minimum_reinforcement", True, f"A_s,req = {max(as_req_B, as_req_L):.1f} mm²/m meets A_s,min = {as_min:.1f} mm²/m")
    as_req_gov = max(as_req_B, as_req_L)
    steps.append(_step(
        "Required steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        "B-direction: " + _gov_sub(dir_results["B"]["As_flex"], as_min, as_req_B, "design", None, _MM2M)
        + ";  L-direction: " + _gov_sub(dir_results["L"]["As_flex"], as_min, as_req_L, "design", None, _MM2M),
        round(as_req_gov, 1), _MM2M, "rc_min_steel", cite,
    ))

    # Provided steel per metre (check mode) or the designed steel (design mode).
    if solve_for == "check":
        as_prov_B = as_prov_L = as_prov_input
        util_steel = max(as_req_B / as_prov_B, as_req_L / as_prov_L)
        checks.assert_true(
            "steel_adequate",
            as_prov_B >= as_req_B and as_prov_L >= as_req_L,
            f"provided {as_prov_B:.1f} mm²/m must reach required {as_req_B:.1f} / {as_req_L:.1f} mm²/m (B/L)",
        )
    else:
        as_prov_B, as_prov_L = as_req_B, as_req_L
        util_steel = None
        # H3 — propose the bar spacing for the governing required steel.
        prop = propose_bar_spacing(as_req_gov)
        steps.append(_step(
            "Proposed reinforcement (BS 4449 Table 7 bar areas)",
            r"A_{s,prov} = \dfrac{1000}{s}\,A_b \ge A_{s,req}",
            f"A_s,req {as_req_gov:.1f} mm²/m → {prop['label']} = {prop['as_prov']:.1f} mm²/m (each direction). "
            "A proposal — the student may choose any arrangement giving at least the required area.",
            None, None, "bar_area", cite,
        ))

    # ── One-way (beam) shear of the edge strip, per direction ─────────────────
    # Critical section at d from the column face; the shear per metre of strip
    # is the peak pressure on the overhang beyond that section. Zero when the
    # section falls outside the raft (edge ≤ d).
    def oneway(tag: str, edge_m: float, as_per_m: float):
        lv_m = edge_m - d / 1000.0
        if lv_m <= 0:
            return {"V": 0.0, "V_Rd": None, "v": 0.0, "v_Rd": None, "lv": lv_m, "note": "critical section falls outside the raft — no one-way shear"}
        V = q_max * lv_m  # kN/m of strip
        if code == "EC2":
            k, k_note = _ec2_k_note(d)
            rho_l = min(as_per_m / (1000.0 * d), 0.02)
            c_rdc = 0.18 / gc
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
            v_rdc = max(v_rdc_calc, v_min)
            V_Rd = v_rdc * d  # kN/m: v_Rd,c (MPa) × 1000 mm × d / 10³
            return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (1000.0 * d), "v_Rd": v_rdc, "lv": lv_m,
                    "detail": f"{k_note}; {_ec2_rho_note(as_per_m / (1000.0 * d), rho_l)}; {_ec2_vmin_note(v_rdc_calc, v_min)}"}
        if code == "BS8110":
            vc, rho100, depth_f, enh = _bs8110_vc(as_per_m, d, fck)
            V_Rd = vc * d  # kN/m
            return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (1000.0 * d), "v_Rd": vc, "lv": lv_m,
                    "detail": _bs_vc_detail(as_per_m, 1000.0, d, fck, 0.67,
                                            "the raft has no shear reinforcement", vc)}
        # ACI — Table 22.5.5.1 row (c), no shear reinforcement
        # (A_v = 0 < A_v,min), so row (c) applies; λ_s = 1.0 for footings
        # (§13.2.6.2). ρ_w uses the flexure steel for this direction
        # (as_prov: provided in check mode, required in design mode).
        rho_w_raw = as_per_m / (1000.0 * d)
        rho_w = min(rho_w_raw, 0.02)
        vc_calc = 0.66 * 1.0 * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
        vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
        vc = min(vc_calc, vc_cap)
        V_Rd = 0.75 * vc * d  # kN/m
        rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                    if rho_w_raw > 0.02 else
                    f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
        cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                    if vc_calc > vc_cap else
                    f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
        return {"V": V, "V_Rd": V_Rd, "v": V * 1e3 / (1000.0 * d), "v_Rd": 0.75 * vc, "lv": lv_m,
                "detail": f"Table 22.5.5.1 row (c) — no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies; {rho_note}; {cap_note} "
                          f"(λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c); φV_c with φ = 0.75"}

    ow_B = oneway("B", edge_B_m, as_prov_B)
    ow_L = oneway("L", edge_L_m, as_prov_L)
    ow_gov = ow_B if (ow_B["V"] / (ow_B["V_Rd"] or 1e-9)) >= (ow_L["V"] / (ow_L["V_Rd"] or 1e-9)) else ow_L
    gov_tag = "B" if ow_gov is ow_B else "L"
    if ow_gov["V_Rd"] is None:
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            r"V = q_{max}\,(e - d)",
            f"{gov_tag}-direction: {ow_gov['note']}; V_Ed = 0 kN/m",
            0.0, _KN_M, "raft_oneway_shear", cite,
        ))
    else:
        v_label = "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c"
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            (r"V_{Rd} = v_{Rd,c}\,b\,d\ \text{(per metre of strip)}" if code in ("EC2", "BS8110") else r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,b\,d\ \text{(per metre of strip)}"),
            f"B: V = {ow_B['V']:.1f} kN/m, {v_label} = {ow_B['V_Rd']:.1f} kN/m ({ow_B['detail']});  "
            f"L: V = {ow_L['V']:.1f} kN/m, {v_label} = {ow_L['V_Rd']:.1f} kN/m ({ow_L['detail']});  "
            f"governing: {gov_tag}-direction (highest utilisation)",
            round(ow_gov["V_Rd"], 1), _KN_M, "raft_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))
        checks.assert_true("oneway_shear_adequate", ow_B["V"] <= ow_B["V_Rd"] and ow_L["V"] <= ow_L["V_Rd"],
                           f"one-way shear V = {max(ow_B['V'], ow_L['V']):.1f} kN/m must not exceed V_Rd = {min(ow_B['V_Rd'], ow_L['V_Rd']):.1f} kN/m")

    # ── Punching (two-way) shear at the governing column ───────────────────────
    # Net load: the column load less the peak pressure deducted over the
    # punching area — conservative, the peak pressure is deducted over the
    # whole area although the pressure falls away from the loaded corner.
    # The governing column is treated as an interior column (full perimeters).
    if code == "EC2":
        u1 = 2.0 * (bc + hc) + 4.0 * math.pi * d          # control perimeter at 2d
        a_in_m2 = (bc + 4.0 * d) * (hc + 4.0 * d) / 1e6
        v_net = max(N_col - q_max * a_in_m2, 0.0)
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
        v_ed0 = beta_p * N_col * 1e3 / (u0 * d)
        steps.append(_step(
            "Punching shear (EC2 §6.4, control perimeter at 2d)",
            r"v_{Ed} = \dfrac{\beta\,V_{Ed}}{u_1\,d},\quad v_{Rd,c} = C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} \ge v_{min}",
            f"u₁ = 2({bc:g}+{hc:g}) + 4π·{d:g} = {u1:.0f} mm; V_Ed,net = {N_col:g} − {q_max:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v_Ed = 1.15·{v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  {k_note}; {rho_p_note}; {_ec2_vmin_note(v_punch_calc, v_min)}",
            round(v_ed, 4), _MPA, "raft_ec2_punching", cite,
        ))
        steps.append(_step(
            "Shear at the column face (EC2 §6.4.5(3))",
            r"v_{Ed,0} = \dfrac{\beta\,V_{Ed}}{u_0\,d} \le v_{Rd,max} = 0.5\,\nu\,f_{cd}",
            f"u₀ = {u0:.0f} mm; v_Ed,0 = 1.15·{N_col:g}·10³/({u0:.0f}·{d:g}) = {v_ed0:.3f} MPa vs "
            f"v_Rd,max = 0.5·{nu:.3f}·{fcd:.2f} = {v_rd_max:.3f} MPa — "
            + ("v_Ed,0 ≤ v_Rd,max, so the column face is adequate"
               if v_ed0 <= v_rd_max else "v_Ed,0 exceeds v_Rd,max, so the face check fails"),
            round(v_ed0, 3), _MPA, "raft_ec2_face", cite,
        ))
        checks.assert_true("face_shear_adequate", v_ed0 <= v_rd_max,
                           f"face shear v_Ed,0 = {v_ed0:.3f} MPa must not exceed v_Rd,max = {v_rd_max:.3f} MPa")
        v_rdc_out = v_rdc
    elif code == "BS8110":
        u1 = 2.0 * (bc + hc) + 12.0 * d                   # square-cornered perimeter at 1.5d
        a_in_m2 = (bc + 3.0 * d) * (hc + 3.0 * d) / 1e6
        v_net = max(N_col - q_max * a_in_m2, 0.0)
        v_ed = v_net * 1e3 / (u1 * d) if v_net > 0 else 0.0
        rho_p = math.sqrt(min(as_prov_B / (1000.0 * d), 0.02) * min(as_prov_L / (1000.0 * d), 0.02))
        vc, rho100, depth_f, enh = _bs8110_vc(rho_p * 1000.0 * d, d, fck)
        u0 = 2.0 * (bc + hc)
        v0 = N_col * 1e3 / (u0 * d)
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
            f"u₁ = 2({bc:g}+{hc:g}) + 12·{d:g} = {u1:.0f} mm; V_net = {N_col:g} − {q_max:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v = {v_net:.1f}·10³/({u1:.0f}·{d:g}) = {v_ed:.4f} MPa;  "
            + _bs_vc_detail(rho_p * 1000.0 * d, 1000.0, d, fck, 0.67,
                            "the raft has no shear reinforcement", vc),
            round(v_ed, 4), _MPA, "raft_bs8110_punching", cite,
            note="v_c is BS 8110-1 Table 3.8",
        ))
        steps.append(_step(
            "Shear at the column face (BS 8110-1 §3.7.7.2)",
            r"v_0 = \dfrac{N_{col}}{u_0\,d} \le \min(0.8\sqrt{f_{cu}},\, 5)",
            f"u₀ = {u0:.0f} mm; v₀ = {N_col:g}·10³/({u0:.0f}·{d:g}) = {v0:.3f} MPa vs "
            f"min(0.8√{min(fck, 40.0):g}, 5) = {v0_lim:.3f} MPa — {v0_term}"
            + ("; v₀ ≤ the limit, so the column face is adequate"
               if v0 <= v0_lim else "; v₀ exceeds the limit, so the face check fails"),
            round(v0, 3), _MPA, "raft_bs8110_face", cite,
        ))
        checks.assert_true("face_shear_adequate", v0 <= v0_lim,
                           f"face shear v_0 = {v0:.3f} MPa must not exceed {v0_lim:.3f} MPa")
        v_rdc_out = vc
    else:  # ACI — §22.6.4.1 (d/2), Table 22.6.5.2
        bo = 2.0 * (bc + hc) + 4.0 * d                    # critical perimeter at d/2
        a_in_m2 = (bc + d) * (hc + d) / 1e6
        v_net = max(N_col - q_max * a_in_m2, 0.0)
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
            f"b_o = 2({bc:g}+{hc:g}) + 4·{d:g} = {bo:.0f} mm; V_u,net = {N_col:g} − {q_max:.2f}·{a_in_m2:.2f} = {v_net:.1f} kN; "
            f"v_u = {v_u:.4f} MPa;  v_c = min({vc1:.3f}, {vc2:.3f}, {vc3:.3f}) = {vc:.4f} MPa ({_aci_punch_gov(vc1, vc2, vc3)}) → φv_c = 0.75·{vc:.4f} = {phi_vc:.4f} MPa",
            round(v_u, 4), _MPA, "raft_aci_punching", cite,
        ))
        v_ed, v_rdc_out = v_u, phi_vc

    checks.assert_true("punching_adequate", v_ed <= v_rdc_out,
                       f"punching stress v_Ed = {v_ed:.4f} MPa must not exceed v_Rd = {v_rdc_out:.4f} MPa")

    # ── Governing utilisation ──────────────────────────────────────────────────
    utils = {
        "bearing": q_max / q_allow,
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
    # highest utilisation, not an assumed perimeter. Both utilisations are
    # already in `utils` ("punching" and "face shear"); this names the
    # winner, with its distance from the face, so the result can show it
    # labelled. Ties go to 2d — the code's control perimeter.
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
        r"U = \max\!\left(\dfrac{q_{max}}{q_{allow}},\ \dfrac{V}{V_{Rd}},\ \dfrac{v_{Ed}}{v_{Rd}},\ \dfrac{A_{s,req}}{A_{s,prov}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})" + punch_note,
        round(utilisation, 3), None, "raft_bearing_distribution", cite,
    ))

    # ── Raft-plan plot ───────────────────────────────────────────────────────
    # Plan view: raft outline B×L, the governing column drawn at the corner
    # its edge distances describe (face edge_B from one edge, edge_L from
    # the adjacent edge — the loaded corner, where q_max acts), the
    # one-way shear sections at d from the face (drawn only where the
    # section falls inside the raft, edge − d > 0), and the punching
    # perimeter at the code's offset. Every dimension is a value this run
    # already computed. The punching perimeter is the full interior-column
    # perimeter the checks used — it is drawn at its computed size even
    # where it leaves the raft edge, and the caption says so. No other
    # column is drawn: the module carries no column grid (interior spans
    # are not checked).
    punch_offset = 2.0 * d if code == "EC2" else 1.5 * d if code == "BS8110" else 0.5 * d
    punch_perimeter = u1 if code in ("EC2", "BS8110") else bo
    plot = {
        "kind": "raft_plan",
        "code": code,
        "mode": solve_for,
        "B": round(B, 1),
        "L": round(L, 1),
        "bc": bc,
        "hc": hc,
        "d": d,
        "h": h,
        "unit": _MM,
        "edge_B": model.edge_B,
        "edge_L": model.edge_L,
        "oneway_offset": d,
        "oneway_inside_B": ow_B["lv"] > 0,
        "oneway_inside_L": ow_L["lv"] > 0,
        "punch_offset": punch_offset,
        "punch_perimeter": round(punch_perimeter, 1),
        "punch_corner_radius": 2.0 * d if code == "EC2" else 0.0,
        "punch_width": round(bc + 2.0 * punch_offset, 1),
        "punch_length": round(hc + 2.0 * punch_offset, 1),
        "q_avg": round(q_avg, 2),
        "q_max": round(q_max, 2),
        "q_min": round(q_min, 2),
        "M_B": round(m_B, 3),
        "M_L": round(m_L, 3),
        "A_s_req": round(as_req_gov, 1),
        "utilisation": round(utilisation, 3),
    }

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "B_prov", "symbol": "B", "value": round(B, 1), "unit": _MM, "classification": "result"},
        {"key": "L_prov", "symbol": "L", "value": round(L, 1), "unit": _MM, "classification": "result"},
        {"key": "q_avg", "symbol": "q_{avg}", "value": round(q_avg, 2), "unit": _KPA, "classification": "result"},
        {"key": "q_max", "symbol": "q_{max}", "value": round(q_max, 2), "unit": _KPA, "classification": "result"},
        {"key": "q_min", "symbol": "q_{min}", "value": round(q_min, 2), "unit": _KPA, "classification": "result"},
        {"key": "M_face", "symbol": "M", "value": round(m_gov, 3), "unit": _KNM_M, "classification": "result"},
        {"key": "A_s_req", "symbol": "A_s", "value": round(as_req_gov, 1), "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(ow_gov["V"], 1), "unit": _KN_M, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c", "value": round(ow_gov["V_Rd"], 1) if ow_gov["V_Rd"] is not None else 0.0, "unit": _KN_M, "classification": "result"},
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
    parameters.append({"symbol": "N_{total}", "name": "Total vertical load", "value": f"{N:g}", "unit": _KN, "role": "derived" if model.columns is not None or model.load_buildup is not None else "given"})
    parameters.append({"symbol": "M_x", "name": "Total moment about the x-axis", "value": f"{Mx_raw:g}", "unit": _KNM, "role": "derived" if model.columns is not None else "given"})
    parameters.append({"symbol": "M_y", "name": "Total moment about the y-axis", "value": f"{My_raw:g}", "unit": _KNM, "role": "derived" if model.columns is not None else "given"})
    parameters.append({"symbol": "q_{allow}", "name": "Design / allowable bearing pressure", "value": f"{q_allow:g}", "unit": _KPA, "role": "derived" if model.upstream is not None else "given"})
    parameters.append({"symbol": "N_{col}", "name": "Governing column load", "value": f"{N_col:g}", "unit": _KN, "role": "given"})
    if solve_for == "design":
        parameters.append({"symbol": "r", "name": "Aspect ratio L/B of the sized plan", "value": f"{model.aspect_ratio:g}", "unit": "", "role": "given"})
    parameters.append({"symbol": "B", "name": "Raft width", "value": f"{B:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "L", "name": "Raft length", "value": f"{L:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "b_c \\times h_c", "name": "Governing column size", "value": f"{bc:g} × {hc:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "e_B", "name": "Edge distance, B-direction (column face to raft edge)", "value": f"{model.edge_B:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "e_L", "name": "Edge distance, L-direction (column face to raft edge)", "value": f"{model.edge_L:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "A_s", "name": "Required bottom steel, B-direction", "value": f"{as_req_B:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_s", "name": "Required bottom steel, L-direction", "value": f"{as_req_L:.1f}", "unit": _MM2M, "role": "derived"})
    parameters.append({"symbol": "A_{s,tot}", "name": "Required total bottom steel, B-direction", "value": f"{as_req_B * L / 1000:.0f}", "unit": _MM2, "role": "derived"})
    parameters.append({"symbol": "A_{s,tot}", "name": "Required total bottom steel, L-direction", "value": f"{as_req_L * B / 1000:.0f}", "unit": _MM2, "role": "derived"})
    if solve_for == "check":
        parameters.append({"symbol": "A_{s,prov}", "name": "Provided bottom steel (per metre, both directions)", "value": f"{as_prov_input:.1f}", "unit": _MM2M, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "q_{avg}", "name": "Average bearing pressure", "value": f"{q_avg:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "q_{max}", "name": "Maximum bearing pressure", "value": f"{q_max:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "q_{min}", "name": "Minimum bearing pressure", "value": f"{q_min:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "M", "name": "Moment at the column face (governing edge strip)", "value": f"{m_gov:.3f}", "unit": _KNM_M, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "rigid raft; linear bearing-pressure distribution over the whole base — the pressure is never redistributed over a reduced contact area",
        "raft self-weight not included in N_total — add it if it is material",
        (
            "one total load N_total is used for both the plan sizing and the RC design; strictly, BS 8110 sizes "
            "the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads (1.4G_k + 1.6Q_k)"
            if code == "BS8110"
            else "one total load N_total is used for both the plan sizing and the RC design; "
            "split service and factored loads where the code requires it"
        ),
        ("EC2 rectangular concrete stress block; plane sections remain plane" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane" if code == "BS8110"
         else "ACI 318 Whitney stress block; plane sections remain plane"),
        "no shear reinforcement in the raft — shear is carried by the concrete alone",
        "the governing column is treated as an interior column (full punching perimeters"
        + (", β = 1.15" if code == "EC2" else ", α_s = 40" if code == "ACI" else "")
        + ")",
        "both edge strips are checked at the peak pressure q_max (conservative — the pressure falls away from the loaded corner)",
        "the punching net load deducts q_max over the whole punching area (conservative — the pressure falls away from the loaded corner)",
    ]
    if solve_for == "design":
        assumptions.append("design mode: the plan is sized on the axial load only (moments default 0); a supplied moment is checked on the sized plan but does not enlarge it — enlarge the plan by hand and re-run in check mode if it fails")
    limitations.extend([
        "interior spans between columns are NOT checked — that needs the column grid and a flexible analysis, which this module does not carry; only the edge cantilever strip and the governing column's punching are checked",
        "an edge or corner column needs reduced punching perimeters and is outside this module (the governing column is treated as interior)",
        "if q_min < 0 the raft would lift off at one edge; this module does NOT redistribute the pressure over a reduced contact area",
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
            module_key="struct.raft_foundation",
            module_version=VERSION,
            formula_id="raft_face_moment" if solve_for == "design" else "raft_bearing_distribution",
            standard_citation=standard_citation,
        ),
    }


# ── Assumption-impact declarations (core/assumption_impact.py) ───────────────
# The rigid-raft linear-pressure assumption is verified by bearing_adequate
# (peak pressure q_max against the allowable). In check mode the plan is
# fixed, so growing the total load N_total raises q_max until it reaches the
# allowable. Design mode re-sizes the plan from the load, so the declaration
# does not apply there. The other assumptions have no computable relaxation.
ASSUMPTION_IMPACTS = (
    AssumptionImpactDeclaration(
        assumption="rigid raft; linear bearing-pressure distribution over the whole base — the pressure is never redistributed over a reduced contact area",
        check="bearing_adequate",
        boundaries=(
            BoundarySpec(
                label="bearing boundary",
                param="N_total",
                direction="up",
                unit="kN",
                headline_key="q_max",
                headroom_phrase="the total load could rise {pct}% before the peak bearing pressure exceeds the allowable",
            ),
        ),
        when={"solve_for": "check"},
        short="Linear bearing-pressure distribution",
        holds_template="q_max {actual} kPa vs {required} kPa allowed",
    ),
)

registry.register(
    registry.Module(
        key="struct.raft_foundation",
        version=VERSION,
        domain="structural",
        schema=RaftFoundationInput,
        fn=run,
        output_keys=["B_prov", "L_prov", "q_avg", "q_max", "q_min", "M_face", "A_s_req", "V_Ed", "V_Rd", "v_Ed_punch", "v_Rd_punch", "governing_punching_perimeter", "utilisation"],
        assumption_impacts=ASSUMPTION_IMPACTS,
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "rc_stress_block",
            "bs8110_fcd",
            "bs8110_fyd",
            "aci_beta1",
            "raft_plan_size",
            "raft_bearing_distribution",
            "raft_face_moment",
            "raft_design_steel",
            "rc_min_steel",
            "bs8110_min_steel",
            "aci_min_footing_steel",
            "raft_oneway_shear",
            "bs8110_vc",
            "raft_bs8110_punching",
            "raft_ec2_punching",
            "raft_aci_punching",
            "raft_ec2_face",
            "raft_bs8110_face",
        ],
    )
)
