"""struct.combined_footing — design or check of a rectangular or
trapezoidal reinforced-concrete combined footing carrying TWO columns,
for **any of three design codes**.

Scope (v0.1.0): two columns (column 1 left, column 2 right), uniform
bearing pressure with the resultant at the centroid of the base, no
shear reinforcement. Design mode sizes the plan from R/q_allow and the
longitudinal + transverse steel; check mode verifies a given footing
and provided steel.

Geometry and sign convention
----------------------------
x is measured in metres from the left end of the footing. Column 1
centre is at ``a1``, column 2 at ``a1 + s``; the resultant
``R = N1 + N2`` acts at ``x̄ = N2·s/R`` from column 1, so at
``x_R = a1 + x̄`` from the left end. The footing is laid out so the
resultant coincides with the centroid of the base — that coincidence is
what makes the pressure uniform (rectangular: centroid at L/2;
trapezoidal: centroid at ``L·(2·B2 + B1)/(3·(B1 + B2))`` from the B1
end). Design mode, rectangular: ``L`` is the smallest multiple of
50 mm with the resultant at mid-length and at least 150 mm of footing
past each outer column face, ``B`` the smallest multiple of 50 mm with
``B·L ≥ R/q_allow`` (and at least 100 mm past the wider column).
Design mode, trapezoidal: ``L`` is fixed by the same 150 mm minimum
projections, and ``B1``/``B2`` are solved from the area and the
centroid-coincidence conditions, then rounded up to the next 50 mm.

Longitudinal bending (sagging positive, exactly as in
``struct.pad_footing``: the overhangs lift against the column loads, so
the moment at each column face is sagging, and the moment between the
columns is hogging — the top steel goes between the columns). With
``w(x) = q·B(x)`` the upward line load (kN/m) and the two column loads
as downward point loads, the shear and moment are

    V(x) = ∫₀ˣ w(t) dt − N1·⟨x − a1⟩⁰ − N2·⟨x − a2⟩⁰
    M(x) = ∫₀ˣ V(t) dt = ∫₀ˣ (x − t)·w(t) dt
             − N1·⟨x − a1⟩ − N2·⟨x − a2⟩

For a rectangular footing ``w`` is constant, so ``V`` is piecewise
linear and ``M`` piecewise quadratic. For a trapezoidal footing the
width varies linearly, ``B(x) = B1 + (B2 − B1)·x/L``, so with ``q``
uniform the exact closed-form polynomials are

    ∫₀ˣ w(t) dt = q·[B1·x + (B2 − B1)·x²/(2·L)]
    ∫₀ˣ (x − t)·w(t) dt = q·[B1·x²/2 + (B2 − B1)·x³/(6·L)]

(all lengths in metres, widths in metres, ``q`` in kN/m²). Equilibrium
closes exactly: ``V(L) = q·A − R = 0`` and ``M(L) = 0`` whenever the
resultant sits on the centroid, which the geometry guarantees. The
extrema are found from the candidate points — the ends, the column
centres, and the stationary points where ``V(x) = 0`` inside each
interval (one linear root per interval for rectangular, one quadratic
root per interval for trapezoidal). ``M_max_pos`` is therefore the
largest sagging moment, at a column face, and ``M_max_neg`` the largest
hogging moment, between the columns.

Longitudinal steel is sized for the governing moment on the full-width
section (width ``B`` rectangular, the local width ``B(x)`` at the
moment's location trapezoidal) with the same per-code flexure kernels
as ``struct.pad_footing``; transverse steel is sized per metre under
each column from ``M_t = q·l_c²/2`` with ``l_c = (B − b_c)/2``. One-way
(longitudinal) shear is checked at ``d`` from each column face, on the
full local width. Punching is checked at EACH column with the same
per-code perimeters as the pad footing — except that a perimeter that
runs past the end of the footing is clipped to the footing outline
(the control perimeter then runs along the footing edge), so the
perimeter and the enclosed area used are the clipped rectangle's, with
EC2's rounded corners kept only where the corner still lies inside the
footing. The governing of the two columns is reported.

Code
----
* **BS 8110-1:1997 §3.11 (bases)** — bending (§3.11.2.2, §3.4.4.4,
  K′ = 0.156); beam shear (§3.11.3.3/§3.11.3.4, v_c from Table 3.8);
  punching on the 1.5d perimeter (§3.7.7); shear at the column face
  ≤ min(0.8√f_cu, 5); minimum steel Table 3.25. fck is read as the cube
  strength f_cu. Target edition: the final amended BS 8110-1:1997
  (Amendment 3, 2005).
* **EC2** (BS EN 1992-1-1) — bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c), punching §6.4 (control perimeter at
  2d, β = 1.15 for an interior column, face limit v_Rd,max = 0.5·ν·f_cd);
  the design bearing resistance is supplied under BS EN 1997-1 §6.
* **ACI 318 Ch. 13** — flexure (§13.2.7.1), one-way shear at d from
  the face (§13.2.7.2, Table 22.5.5.1(c)), punching on the d/2
  perimeter (§22.6.4.1, Table 22.6.5.2), minimum steel §13.3.3.2 /
  Table 24.4.3.2, φ = 0.90 flexure / 0.75 shear; λ_s = 1.0 for footings
  (§13.2.6.2), λ = 1.0 (normalweight). fck is read as f'_c.

The allowable / design bearing pressure is a geotechnical value (BS
8004 / BS EN 1997-1 §6 basis) supplied by the user — this module does
not compute bearing capacity (see geotech.bearing_capacity). One design
load per column is used for both the plan sizing and the RC design;
strictly, BS 8110 sizes the plan on service loads and designs the RC
on ultimate loads — if the two differ materially, run the sizing on
the service load and the RC checks on the factored load and take the
larger plan / deeper section. The footing's own self-weight is not
included in N1/N2.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). A footing that cannot carry
the demand, or a geometry that is impossible, is reported honestly
rather than fabricated. The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import (
    bar_area,
    effective_depth,
    force_to_kn,
    length_to_mm,
    parse_bar_spec,
    propose_bar_spacing,
    propose_bars,
    stress_to_mpa,
    upstream_step,
)
from ...core.validation import Checks
from ...schemas.structural.combined_footing import CombinedFootingInput

VERSION = "0.1.0"
_MM = "mm"
_MM2 = "mm²"
_MM2M = "mm²/m"
_MPA = "MPa"
_KPA = "kPa"
_KN = "kN"
_KNM = "kN·m"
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

def _cap_note(z_unc: float, z: float, d: float, nd: int = 1) -> str:
    """Teacher-voice outcome of the 0.95d lever-arm cap check (Phase 1)."""
    cap = 0.95 * d
    if z_unc > cap + 1e-9:
        return (f"0.95d cap governs: z uncapped = {z_unc:.{nd}f} mm > 0.95d = {cap:.{nd}f} mm, "
                f"so 0.95d = {z:.{nd}f} mm is used")
    return (f"0.95d cap checked: z uncapped = {z_unc:.{nd}f} mm \u2264 0.95d = {cap:.{nd}f} mm, "
            "so the calculated lever arm stands \u2014 the cap does not bite")


def _cap_or_none(z_unc, z: float, d: float) -> str:
    """Cap outcome for a flexure dict whose moment may be zero (Phase 1)."""
    if z_unc is None:
        return "no moment here, so z is taken as the 0.95d cap value"
    return _cap_note(z_unc, z, d)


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
    limits: 100·A_s/(b_v·d) capped at 3; (400/d)^(1/4) floored at 0.67; for
    f_cu > 25 the table value is multiplied by (f_cu/25)^(1/3), f_cu ≤ 40).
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
            "uniform bearing pressure over the whole base (rigid footing); the resultant of the two column loads sits at the centroid of the base",
            "no shear reinforcement in the footing",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.combined_footing",
            module_version=VERSION,
            formula_id="comb_resultant",
            standard_citation=standard_citation,
        ),
    }


def run(model: CombinedFootingInput, standard_citation: str | None = None) -> dict:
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
    shape = model.shape
    cite = standard_citation

    # H13 — units the exam gave, converted explicitly to the module's
    # canonical mm / kN / MPa / kN·m / kPa before any use. A default unit
    # adds no step and changes nothing.
    _h13_updates: dict = {}
    _h13_converted: set[str] = set()
    _h13_parts: dict[str, list[str]] = {}
    _h13_first: dict[str, float] = {}
    for _f, _sym, _label, _kind in [
        ('N1', "N_1", 'Column 1 load N_1', 'force'),
        ('N2', "N_2", 'Column 2 load N_2', 'force'),
        ('s', "s", 'Column spacing s', 'len'),
        ('q_allow', "q_{allow}", 'Allowable bearing pressure q_allow', 'press'),
        ('B', "B", 'Footing width B', 'len'),
        ('L', "L", 'Footing length L', 'len'),
        ('B1', "B_1", 'Left-end width B_1', 'len'),
        ('B2', "B_2", 'Right-end width B_2', 'len'),
        ('bc1', "b_{c1} \\times h_{c1}", 'Column 1 width b_c1', 'len'),
        ('hc1', "b_{c1} \\times h_{c1}", 'Column 1 depth h_c1', 'len'),
        ('bc2', "b_{c2} \\times h_{c2}", 'Column 2 width b_c2', 'len'),
        ('hc2', "b_{c2} \\times h_{c2}", 'Column 2 depth h_c2', 'len'),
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
    N1, N2 = model.N1, model.N2
    s_mm = model.s
    q_allow = model.q_allow  # kPa (= kN/m²)
    bc1, hc1, bc2, hc2 = model.bc1, model.hc1, model.bc2, model.hc2
    # ── H2/H3 preamble: resolve the depth and the steel first ───────────────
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
    as_long_input = model.As_prov_long
    as_trans_input = model.As_prov_trans
    if model.bars_long is not None:
        spec = parse_bar_spec(model.bars_long.text)
        steps.append(_step(
            "Provided longitudinal steel from the bar notation (BS 4449 Table 7 bar areas)",
            r"A_s = n\,A_\phi",
            f"{spec['label']} → A_s = {spec['n']} × {bar_area(spec['dia']):g} = {spec['area']:.1f} mm²",
            spec["area"], _MM2, "bars_to_area", cite,
        ))
        as_long_input = spec["area"]
    if model.bars_trans is not None:
        spec = parse_bar_spec(model.bars_trans.text)
        steps.append(_step(
            "Provided transverse steel from the bar spacing (BS 4449 Table 7 bar areas)",
            r"A_s = \dfrac{1000\,A_\phi}{s}",
            f"{spec['label']} → A_s = 1000·{bar_area(spec['dia']):g}/{spec['spacing']:g} = {spec['area_per_m']:.1f} mm²/m",
            spec["area_per_m"], _MM2M, "bars_to_area", cite,
        ))
        as_trans_input = spec["area_per_m"]
    fck, fyk = model.fck, model.fyk

    R = N1 + N2  # kN
    xbar_mm = N2 * s_mm / R  # resultant distance from column 1 centre, mm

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

    # ── Resultant and column positions ─────────────────────────────────────────
    # a1/a2 in mm from the left end; x_R the resultant position, mm.
    if solve_for == "design" and shape == "rectangular":
        # L = smallest multiple of 50 mm with the resultant at mid-length and
        # ≥ 150 mm past each outer column face; a1 then follows from L/2 − x̄.
        L_req = max(
            2.0 * (xbar_mm + hc1 / 2.0 + 150.0),
            2.0 * ((s_mm - xbar_mm) + hc2 / 2.0 + 150.0),
        )
        L = _ceil_to(L_req, 50.0)
        a1 = L / 2.0 - xbar_mm
        a2 = a1 + s_mm
        b_bearing_mm = R / (q_allow * (L / 1000.0)) * 1000.0
        b_min_mm = max(bc1, bc2) + 100.0
        B = _ceil_to(max(b_bearing_mm, b_min_mm), 50.0)
        B1 = B2 = B
        l_side1 = 2.0 * (xbar_mm + hc1 / 2.0 + 150.0)
        l_side2 = 2.0 * ((s_mm - xbar_mm) + hc2 / 2.0 + 150.0)
        steps.append(_step(
            "Resultant of the two column loads",
            r"R = N_1 + N_2,\quad \bar{x} = \dfrac{N_2\,s}{R}",
            f"R = {N1:g} + {N2:g} = {R:g} kN;  x̄ = {N2:g}·{s_mm:g}/{R:g} = {xbar_mm:.1f} mm from column 1",
            round(R, 1), _KN, "comb_resultant", cite,
        ))
        steps.append(_step(
            "Plan size — resultant at mid-length, 150 mm past each column face",
            r"L = 2\,\max\!\left(\bar{x} + \tfrac{h_{c1}}{2} + 150,\ (s - \bar{x}) + \tfrac{h_{c2}}{2} + 150\right),\quad B = \dfrac{R}{q_{allow}\,L}",
            f"L ≥ 2·max({xbar_mm:.1f} + {hc1 / 2:.0f} + 150, {s_mm - xbar_mm:.1f} + {hc2 / 2:.0f} + 150) = {L_req:.1f} mm → L = {L:.0f} mm;  "
            f"a₁ = L/2 − x̄ = {a1:.1f} mm, a₂ = {a2:.1f} mm;  B ≥ {R:g}/({q_allow:g}·{L / 1000:.3f}) = {b_bearing_mm:.0f} mm → B = {B:.0f} mm (rounded up to the next 50 mm)"
            + f"; L: the {'column-1' if l_side1 >= l_side2 else 'column-2'} side needs the longer half-length ({max(l_side1, l_side2):.1f} mm), so it sets L"
            + (f"; B: the bearing width governs ({b_bearing_mm:.0f} mm ≥ the {b_min_mm:.0f} mm column minimum)"
               if b_bearing_mm >= b_min_mm else
               f"; B: the column minimum governs ({b_min_mm:.0f} mm > the {b_bearing_mm:.0f} mm bearing width) — the footing is wider than the bearing needs"),
            round(B, 1), _MM, "comb_plan_size", cite,
        ))
    elif solve_for == "design":  # trapezoidal design
        L = s_mm + (hc1 + hc2) / 2.0 + 300.0
        a1 = hc1 / 2.0 + 150.0
        a2 = a1 + s_mm
        xR = a1 + xbar_mm
        a_req_m2 = R / q_allow
        # B1 + B2 from the area; 2·B2 + B1 from centroid coincidence.
        sum_b_m = 2.0 * a_req_m2 / (L / 1000.0)
        comb_m = 3.0 * sum_b_m * (xR / L)
        B2_raw = (comb_m - sum_b_m) * 1000.0
        B1_raw = sum_b_m * 1000.0 - B2_raw
        B1 = _ceil_to(B1_raw, 50.0)
        B2 = _ceil_to(B2_raw, 50.0)
        B = (B1 + B2) / 2.0
        if B1_raw <= 0 or B2_raw <= 0:
            msg = (
                f"the trapezoidal widths cannot be solved: B1 = {B1_raw:.0f} mm, B2 = {B2_raw:.0f} mm — "
                "the area and centroid conditions cannot both be met with these loads and spacing"
            )
            limitations.append(msg)
            checks.assert_true("plan_solvable", False, msg)
            return _fail(model, steps, checks, limitations, cite)
        steps.append(_step(
            "Resultant of the two column loads",
            r"R = N_1 + N_2,\quad \bar{x} = \dfrac{N_2\,s}{R}",
            f"R = {N1:g} + {N2:g} = {R:g} kN;  x̄ = {N2:g}·{s_mm:g}/{R:g} = {xbar_mm:.1f} mm from column 1;  "
            f"resultant at x_R = a₁ + x̄ = {a1:.1f} + {xbar_mm:.1f} = {xR:.1f} mm from the left end",
            round(R, 1), _KN, "comb_resultant", cite,
        ))
        steps.append(_step(
            "Plan size — trapezoidal widths from area and centroid coincidence",
            r"L = s + \tfrac{h_{c1} + h_{c2}}{2} + 300,\quad A = \tfrac{L\,(B_1 + B_2)}{2} = \dfrac{R}{q_{allow}},\quad x_c = L\,\dfrac{2 B_2 + B_1}{3\,(B_1 + B_2)} = x_R",
            f"L = {s_mm:g} + {(hc1 + hc2) / 2:.0f} + 300 = {L:.0f} mm;  a₁ = {a1:.1f} mm, a₂ = {a2:.1f} mm;  "
            f"B₁ + B₂ = 2·{a_req_m2:.3f}/{L / 1000:.3f} = {sum_b_m * 1000:.0f} mm and 2B₂ + B₁ = {comb_m * 1000:.0f} mm → "
            f"B₁ = {B1_raw:.0f} mm, B₂ = {B2_raw:.0f} mm → B₁ = {B1:.0f} mm, B₂ = {B2:.0f} mm (rounded up to the next 50 mm)",
            round(B2, 1), _MM, "comb_plan_size", cite,
        ))
    elif shape == "rectangular":  # check, rectangular
        L = model.L
        B = model.B
        B1 = B2 = B
        a1 = L / 2.0 - xbar_mm
        a2 = a1 + s_mm
        steps.append(_step(
            "Resultant of the two column loads",
            r"R = N_1 + N_2,\quad \bar{x} = \dfrac{N_2\,s}{R}",
            f"R = {N1:g} + {N2:g} = {R:g} kN;  x̄ = {N2:g}·{s_mm:g}/{R:g} = {xbar_mm:.1f} mm from column 1;  "
            f"columns laid out with the resultant at mid-length, a₁ = L/2 − x̄ = {a1:.1f} mm, a₂ = {a2:.1f} mm",
            round(R, 1), _KN, "comb_resultant", cite,
        ))
        steps.append(_step(
            "Provided plan size",
            r"A = B\,L",
            f"A = {B:g}·{L:g}/10⁶ = {B * L / 1e6:.4f} m² (B = {B:.0f} mm, L = {L:.0f} mm as supplied)",
            round(B * L / 1e6, 4), "m²", "comb_plan_size", cite,
        ))
    else:  # check, trapezoidal
        L = model.L
        B1, B2 = model.B1, model.B2
        B = (B1 + B2) / 2.0
        a1 = hc1 / 2.0 + 150.0
        a2 = a1 + s_mm
        xR = a1 + xbar_mm
        xc = L * (2.0 * B2 + B1) / (3.0 * (B1 + B2))
        steps.append(_step(
            "Resultant of the two column loads",
            r"R = N_1 + N_2,\quad \bar{x} = \dfrac{N_2\,s}{R}",
            f"R = {N1:g} + {N2:g} = {R:g} kN;  x̄ = {N2:g}·{s_mm:g}/{R:g} = {xbar_mm:.1f} mm from column 1;  "
            f"resultant at x_R = a₁ + x̄ = {a1:.1f} + {xbar_mm:.1f} = {xR:.1f} mm;  centroid of the trapezoid x_c = {xc:.1f} mm",
            round(R, 1), _KN, "comb_resultant", cite,
        ))
        steps.append(_step(
            "Provided plan size",
            r"A = \dfrac{L\,(B_1 + B_2)}{2}",
            f"A = {L:g}·({B1:g} + {B2:g})/2/10⁶ = {L * (B1 + B2) / 2 / 1e6:.4f} m² (B₁ = {B1:.0f} mm, B₂ = {B2:.0f} mm, L = {L:.0f} mm as supplied)",
            round(L * (B1 + B2) / 2 / 1e6, 4), "m²", "comb_plan_size", cite,
        ))

    # ── Geometry sanity: columns must fit, resultant inside the footing ───────
    xR_mm = a1 + xbar_mm
    geom_ok = True
    if a1 - hc1 / 2.0 < 0 or a1 + s_mm + hc2 / 2.0 > L or xR_mm < 0 or xR_mm > L:
        msg = (
            f"the columns do not fit the footing (column 1 face at {a1 - hc1 / 2.0:.0f} mm, "
            f"column 2 face at {a1 + s_mm + hc2 / 2.0:.0f} mm, footing length {L:.0f} mm) — "
            f"the resultant at {xR_mm:.0f} mm falls outside the base, so no uniform-pressure "
            "solution exists; lengthen the footing"
        )
        limitations.append(msg)
        checks.assert_true("resultant_within_footing", False, msg)
        geom_ok = False
    else:
        checks.assert_true(
            "resultant_within_footing", True,
            f"resultant at {xR_mm:.0f} mm lies inside the {L:.0f} mm footing; both column faces inside the base",
        )
    if shape == "trapezoidal":
        xc_mm = L * (2.0 * B2 + B1) / (3.0 * (B1 + B2))
        if abs(xc_mm - xR_mm) > 50.0:
            msg = (
                f"the resultant at {xR_mm:.0f} mm does not coincide with the centroid of the "
                f"trapezoid at {xc_mm:.0f} mm (difference {abs(xc_mm - xR_mm):.0f} mm > 50 mm) — "
                "the bearing pressure would not be uniform, which is outside this module; "
                "re-size the end widths so the centroid meets the resultant"
            )
            limitations.append(msg)
            checks.assert_true("resultant_at_centroid", False, msg)
            geom_ok = False
        else:
            checks.assert_true(
                "resultant_at_centroid", True,
                f"resultant at {xR_mm:.0f} mm coincides with the centroid at {xc_mm:.0f} mm "
                f"(difference {abs(xc_mm - xR_mm):.1f} mm ≤ 50 mm) — uniform pressure holds",
            )
    if not geom_ok:
        return _fail(model, steps, checks, limitations, cite)

    # Local width (mm) at position x (mm from the left end); the footing must
    # be wider than the column everywhere a column stands.
    def width_at(x_mm: float) -> float:
        if shape == "rectangular":
            return B
        return B1 + (B2 - B1) * x_mm / L

    for tag, cx, bc in (("column 1", a1, bc1), ("column 2", a2, bc2)):
        if width_at(cx) <= bc:
            msg = (
                f"the footing is no wider than {tag} at its centre "
                f"(local width {width_at(cx):.0f} mm, column width {bc:g} mm) — "
                "there is no transverse cantilever to bend"
            )
            limitations.append(msg)
            checks.assert_true("footing_wider_than_column", False, msg)
            return _fail(model, steps, checks, limitations, cite)

    # End projections below the 150 mm design minimum are allowed in check
    # mode (the columns still fit) but are flagged, never silently passed.
    if solve_for == "check":
        p_left = a1 - hc1 / 2.0
        p_right = L - (a2 + hc2 / 2.0)
        if p_left < 150.0 or p_right < 150.0:
            limitations.append(
                f"end projection below the 150 mm design minimum (left {p_left:.0f} mm, "
                f"right {p_right:.0f} mm) — the footing was not laid out to the design rule, "
                "although the columns fit and the pressure is uniform"
            )

    # ── Bearing pressure ───────────────────────────────────────────────────────
    a_prov_m2 = (B * L if shape == "rectangular" else L * (B1 + B2) / 2.0) / 1e6
    q_app = R / a_prov_m2  # kPa
    steps.append(_step(
        "Applied bearing pressure",
        r"q = \dfrac{R}{A}",
        f"q = {R:g}/{a_prov_m2:.4f} = {q_app:.2f} {_KPA}  (allowable {q_allow:g} kPa → utilisation {q_app / q_allow:.3f})"
        + ("; q ≤ q_allow, so the bearing is adequate"
           if q_app <= q_allow else
           "; q exceeds q_allow, so the footing is too small — enlarge the plan or improve the ground"),
        round(q_app, 2), _KPA, "comb_bearing_pressure", cite,
    ))
    checks.assert_true("bearing_adequate", q_app <= q_allow,
                       f"applied pressure q = {q_app:.2f} kPa must not exceed q_allow = {q_allow:g} kPa")

    # ── Longitudinal shear and moment along the length ────────────────────────
    # x in metres; q in kN/m²; widths in metres. V and M are exact: piecewise
    # linear / quadratic for rectangular, polynomial (see module docstring)
    # for trapezoidal.
    L_m = L / 1000.0
    a1_m, a2_m = a1 / 1000.0, a2 / 1000.0
    B1_m, B2_m = B1 / 1000.0, B2 / 1000.0

    def width_m(x_m: float) -> float:
        return B1_m + (B2_m - B1_m) * x_m / L_m if shape == "trapezoidal" else B1_m

    def shear(x_m: float) -> float:
        if shape == "rectangular":
            v = q_app * B1_m * x_m
        else:
            v = q_app * (B1_m * x_m + (B2_m - B1_m) * x_m * x_m / (2.0 * L_m))
        if x_m >= a1_m:
            v -= N1
        if x_m >= a2_m:
            v -= N2
        return v

    def moment(x_m: float) -> float:
        if shape == "rectangular":
            m = q_app * B1_m * x_m * x_m / 2.0
        else:
            m = q_app * (B1_m * x_m * x_m / 2.0 + (B2_m - B1_m) * x_m ** 3 / (6.0 * L_m))
        if x_m > a1_m:
            m -= N1 * (x_m - a1_m)
        if x_m > a2_m:
            m -= N2 * (x_m - a2_m)
        return m

    def stationary_points() -> list[float]:
        """x (m) inside (0, L) where V(x) = 0, one root per interval."""
        pts: list[float] = []
        intervals = [(0.0, a1_m, 0.0), (a1_m, a2_m, N1), (a2_m, L_m, R)]
        for lo, hi, c in intervals:
            if shape == "rectangular":
                w = q_app * B1_m
                if w > 0:
                    root = c / w
                    if lo < root < hi:
                        pts.append(root)
            else:
                aq = q_app * (B2_m - B1_m) / (2.0 * L_m)
                bq = q_app * B1_m
                if abs(aq) < 1e-12:
                    if abs(bq) > 1e-12:
                        root = c / bq
                        if lo < root < hi:
                            pts.append(root)
                else:
                    disc = bq * bq + 4.0 * aq * c
                    if disc >= 0.0:
                        for root in ((-bq + math.sqrt(disc)) / (2.0 * aq),
                                     (-bq - math.sqrt(disc)) / (2.0 * aq)):
                            if lo < root < hi:
                                pts.append(root)
        return pts

    cand = [0.0, a1_m, a2_m, L_m] + stationary_points()
    m_vals = [(x, moment(x)) for x in cand]
    x_pos, m_pos = max(m_vals, key=lambda t: t[1])
    x_neg, m_neg = min(m_vals, key=lambda t: t[1])
    steps.append(_step(
        "Longitudinal bending moment (uniform pressure, two point loads)",
        (r"M(x) = \dfrac{w\,x^{2}}{2} - N_1\langle x - a_1\rangle - N_2\langle x - a_2\rangle,\quad w = q\,B"
         if shape == "rectangular" else
         r"M(x) = q\left[\dfrac{B_1 x^{2}}{2} + \dfrac{(B_2 - B_1)\,x^{3}}{6L}\right] - N_1\langle x - a_1\rangle - N_2\langle x - a_2\rangle"),
        f"w = {q_app:.2f}·{B1_m:.3f} = {q_app * B1_m:.1f} kN/m at the left end"
        + (f" rising to {q_app * B2_m:.1f} kN/m at the right end" if shape == "trapezoidal" else "")
        + f";  M at column 1 = {moment(a1_m):.1f} kN·m, at column 2 = {moment(a2_m):.1f} kN·m;  "
        f"M_max,pos = {m_pos:.1f} kN·m at x = {x_pos * 1000:.0f} mm"
        + (f" (column {'1' if abs(x_pos - a1_m) < 1e-9 else '2'} face)" if x_pos in (a1_m, a2_m) else "")
        + f";  M_max,neg = {m_neg:.1f} kN·m at x = {x_neg * 1000:.0f} mm (between the columns)",
        round(m_pos, 1), _KNM, "comb_long_moment", cite,
    ))

    # ── Flexure kernel (pad_footing's, generalised to any section width) ──────
    def flexure(m_knm: float, bw_mm: float):
        """Required steel for moment ``m_knm`` (kN·m, ≥ 0) on a section
        ``bw_mm`` wide. Returns (dict, None) or (None, message) when the
        section is over-balanced / too shallow — a combined footing is not
        doubly reinforced. Mirrors struct.pad_footing's strip_steel."""
        M = abs(m_knm) * 1.0e6  # N·mm
        if M <= 0.0:
            return {"As": 0.0, "x": 0.0, "z": 0.95 * d, "k": 0.0, "eps_t": None, "z_unc": None}, None
        if code == "ACI":
            phi = 0.90
            Rn = M / (phi * bw_mm * d * d)
            if 2.0 * Rn / (0.85 * fck) >= 1.0:
                return None, f"R_n = {Rn:.3f} MPa reaches the Whitney-block limit 0.85f'_c/2 — the section is too shallow for the moment even before steel is sized"
            rho = (0.85 * fck / fyk) * (1.0 - math.sqrt(1.0 - 2.0 * Rn / (0.85 * fck)))
            As = rho * bw_mm * d
            a = As * fyk / (0.85 * fck * bw_mm)
            c = a / beta1
            eps_t = eps_cu * (d - c) / c
            z = d - a / 2.0
            return {"As": As, "x": c, "z": z, "k": Rn, "eps_t": eps_t, "z_unc": z}, None
        K = M / (bw_mm * d * d * fck)
        K_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0)
        if K > K_bal:
            return None, (
                f"K = {K:.4f} exceeds the balanced limit K′ = {K_bal:.4f} "
                f"({'0.156, BS 8110-1 §3.4.4.4' if code == 'BS8110' else 'EC2 ductility limit'}) — "
                "a combined footing is not doubly reinforced; deepen the footing (increase d) or enlarge the plan"
            )
        disc = d * d - 2.0 * M / (sigma * bw_mm)
        if disc < 0.0:
            return None, f"the stress-block equation has no solution for M = {m_knm:.1f} kN·m on a {bw_mm:.0f} mm section — deepen the footing (increase d)"
        a0 = d - math.sqrt(disc)
        z_unc = d - a0 / 2.0
        z = min(z_unc, 0.95 * d)
        As = M / (fyd * z)
        a = As * fyd / (sigma * bw_mm)
        x = a / beta
        return {"As": As, "x": x, "z": z, "k": K, "eps_t": None, "z_unc": z_unc}, None

    # Longitudinal steel for each extreme, on the local width at its location.
    bw_pos = width_at(x_pos * 1000.0)
    bw_neg = width_at(x_neg * 1000.0)
    flex_pos, err_pos = flexure(m_pos, bw_pos)
    flex_neg, err_neg = flexure(m_neg, bw_neg)
    if flex_pos is None or flex_neg is None:
        msg = err_pos or err_neg
        limitations.append(msg + " — section too small for the demand")
        checks.assert_true("section_adequate", False, msg)
        return _fail(model, steps, checks, limitations, cite)
    gov_neg = abs(m_neg) >= m_pos
    flex_gov = flex_neg if gov_neg else flex_pos
    m_gov = m_neg if gov_neg else m_pos

    # One ductility / tension-control check on the governing (largest x/d)
    # moment.
    if code == "ACI":
        eps_gov = min(flex_pos["eps_t"], flex_neg["eps_t"])
        if eps_gov < 0.005:
            limitations.append(
                f"the section is not tension-controlled (ε_t = {eps_gov:.4f} < 0.005) — "
                "deepen the footing (increase d) so φ = 0.90 applies"
            )
            checks.assert_true("tension_controlled", False, f"ε_t = {eps_gov:.4f} must reach 0.005")
            return _fail(model, steps, checks, limitations, cite)
        checks.assert_true("tension_controlled", True, f"ε_t = {eps_gov:.4f} ≥ 0.005 (tension-controlled, φ = 0.90)")
    else:
        xd_gov = max(flex_pos["x"] / d, flex_neg["x"] / d)
        checks.assert_true("section_ductile", xd_gov <= xd_lim,
                           f"x/d = {xd_gov:.4f} must not exceed {xd_lim:g}")

    # K' only exists for the BS/EC2 branches (ACI has no xd_lim).
    k_bal = sigma / fck * beta * xd_lim * (1.0 - beta * xd_lim / 2.0) if code != "ACI" else 0.0
    if code == "ACI":
        steps.append(_step(
            "Required longitudinal steel (flexure, Whitney block)",
            r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
            f"sagging M = {m_pos:.1f} kN·m on b = {bw_pos:.0f} mm: R_n = {flex_pos['k']:.4f} MPa → A_s = {flex_pos['As']:.0f} mm² (z = {flex_pos['z']:.1f} mm);  "
            f"R_n = {flex_pos['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
            f"hogging M = {m_neg:.1f} kN·m on b = {bw_neg:.0f} mm: R_n = {flex_neg['k']:.4f} MPa → A_s = {flex_neg['As']:.0f} mm² (z = {flex_neg['z']:.1f} mm);  "
            f"R_n = {flex_neg['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated;  "
            f"governing: {'hogging' if gov_neg else 'sagging'} ({flex_gov['As']:.0f} mm²)"
            + (f";  ε_t = {eps_gov:.4f} ≥ 0.005, so tension-controlled — φ = 0.90 stands" if eps_gov is not None else ""),
            round(flex_gov["As"], 1), _MM2, "comb_long_steel", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Required longitudinal steel (flexure, BS 8110-1 §3.4.4.4)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"sagging M = {m_pos:.1f} kN·m on b = {bw_pos:.0f} mm: K = {flex_pos['k']:.4f} (K′ = 0.1558) → A_s = {flex_pos['As']:.0f} mm² (z = {flex_pos['z']:.1f} mm, x/d = {flex_pos['x'] / d:.4f});  "
            f"{_cap_or_none(flex_pos['z_unc'], flex_pos['z'], d)}; {_k_note(flex_pos['k'], k_bal, code)}; x/d = {flex_pos['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"hogging M = {m_neg:.1f} kN·m on b = {bw_neg:.0f} mm: K = {flex_neg['k']:.4f} → A_s = {flex_neg['As']:.0f} mm² (z = {flex_neg['z']:.1f} mm, x/d = {flex_neg['x'] / d:.4f});  "
            f"{_cap_or_none(flex_neg['z_unc'], flex_neg['z'], d)}; {_k_note(flex_neg['k'], k_bal, code)}; x/d = {flex_neg['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"governing: {'hogging' if gov_neg else 'sagging'} ({flex_gov['As']:.0f} mm²)",
            round(flex_gov["As"], 1), _MM2, "comb_long_steel", cite,
        ))
    else:
        steps.append(_step(
            "Required longitudinal steel (flexure, EC2 §6.1)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
            f"sagging M = {m_pos:.1f} kN·m on b = {bw_pos:.0f} mm: K = {flex_pos['k']:.4f} (K′ = 0.1673) → A_s = {flex_pos['As']:.0f} mm² (z = {flex_pos['z']:.1f} mm, x/d = {flex_pos['x'] / d:.4f});  "
            f"{_cap_or_none(flex_pos['z_unc'], flex_pos['z'], d)}; {_k_note(flex_pos['k'], k_bal, code)}; x/d = {flex_pos['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"hogging M = {m_neg:.1f} kN·m on b = {bw_neg:.0f} mm: K = {flex_neg['k']:.4f} → A_s = {flex_neg['As']:.0f} mm² (z = {flex_neg['z']:.1f} mm, x/d = {flex_neg['x'] / d:.4f});  "
            f"{_cap_or_none(flex_neg['z_unc'], flex_neg['z'], d)}; {_k_note(flex_neg['k'], k_bal, code)}; x/d = {flex_neg['x'] / d:.4f} ≤ {xd_lim:g}, so ductile;  "
            f"governing: {'hogging' if gov_neg else 'sagging'} ({flex_gov['As']:.0f} mm²)",
            round(flex_gov["As"], 1), _MM2, "comb_long_steel", cite,
        ))

    # ── Minimum longitudinal steel (total, on the governing section width) ───
    bw_gov = bw_neg if gov_neg else bw_pos
    as_min_long = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min_long = max(0.26 * fctm / fyk, 0.0013) * bw_gov * d
        steps.append(_step(
            "Minimum longitudinal steel (EC2 §9.2.1.1)",
            r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d",
            f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min_long:.0f} mm² on the {bw_gov:.0f} mm governing section  "
            + f"(0.26·f_ctm/f_yk = {0.26 * fctm / fyk:.5f} vs 0.0013 — the "
              f"{'first' if 0.26 * fctm / fyk >= 0.0013 else 'second'} term governs)",
            round(as_min_long, 1), _MM2, "rc_min_steel", cite,
        ))
    elif code == "BS8110":
        if h is None:
            limitations.append(
                "BS 8110 minimum longitudinal steel (Table 3.25) not evaluated — it is on the gross area "
                "A_c = b·h and the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Minimum longitudinal steel (BS 8110-1 Table 3.25)",
                r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                "A_s,min not evaluated — overall depth h not supplied",
                0.0, _MM2, "bs8110_min_steel", cite,
            ))
        else:
            pct = 0.0024 if fyk == 250 else 0.0013 if fyk == 460 else None
            if pct is None:
                limitations.append(
                    "BS 8110 minimum longitudinal steel not evaluated — Table 3.25 gives minima only for "
                    f"f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})"
                )
                steps.append(_step(
                    "Minimum longitudinal steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"A_s,min not evaluated (f_y = {fyk:g} not tabulated in Table 3.25)",
                    0.0, _MM2, "bs8110_min_steel", cite,
                ))
            else:
                as_min_long = pct * bw_gov * h
                steps.append(_step(
                    "Minimum longitudinal steel (BS 8110-1 Table 3.25)",
                    r"A_{s,min} = p\,A_c,\quad A_c = b\,h",
                    f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·{bw_gov:.0f}·{h:g} = {as_min_long:.0f} mm²",
                    round(as_min_long, 1), _MM2, "bs8110_min_steel", cite,
                ))
    else:  # ACI — §13.3.3.2 / Table 24.4.3.2
        if h is None:
            limitations.append(
                "ACI minimum longitudinal steel (§13.3.3.2 / Table 24.4.3.2) not evaluated — it is on "
                "the gross area A = b·h and the overall depth h was not supplied; supply h to enable it"
            )
            steps.append(_step(
                "Minimum longitudinal steel (ACI 318 §13.3.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                "A_s,min not evaluated — overall depth h not supplied",
                0.0, _MM2, "aci_min_footing_steel", cite,
            ))
        else:
            # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
            # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat
            # 0.0018 overstated the minimum by up to 19% at higher grades
            # (audit finding W2).
            rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_min_long = rate * bw_gov * h
            steps.append(_step(
                "Minimum longitudinal steel (ACI 318 §13.3.3.2, Table 24.4.3.2)",
                r"A_{s,min} = \rho_{min}\,b\,h",
                f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → "
                f"A_s,min = {rate:.4f}·{bw_gov:.0f}·{h:g} = {as_min_long:.0f} mm²",
                round(as_min_long, 1), _MM2, "aci_min_footing_steel", cite,
            ))

    as_long_req = flex_gov["As"]
    if as_min_long is not None:
        as_long_req = max(as_long_req, as_min_long)
        checks.assert_true("minimum_reinforcement", True, f"A_s,long,req = {as_long_req:.0f} mm² meets A_s,min = {as_min_long:.0f} mm²")
    steps.append(_step(
        "Required longitudinal steel — flexure or minimum governs",
        r"A_{s,req} = \max(A_{s,flex},\, A_{s,min})",
        _gov_sub(flex_gov["As"], as_min_long, as_long_req, solve_for,
                 model.As_prov_long if solve_for == "check" else None, _MM2),
        round(as_long_req, 1), _MM2, "rc_min_steel", cite,
    ))
    as_long_used = as_long_input if solve_for == "check" else as_long_req
    util_long = None
    if solve_for == "check":
        util_long = as_long_req / as_long_used
        checks.assert_true(
            "steel_adequate",
            as_long_used >= as_long_req,
            f"provided longitudinal steel {as_long_used:.0f} mm² must reach required {as_long_req:.0f} mm²",
        )

    # ── Transverse bending under each column, per metre ───────────────────────
    trans: list[dict] = []
    for tag, cx, bc in (("column 1", a1, bc1), ("column 2", a2, bc2)):
        b_loc = width_at(cx)
        lc_m = (b_loc - bc) / 2000.0
        m_t = q_app * lc_m ** 2 / 2.0 if lc_m > 0 else 0.0
        flex_t, err_t = flexure(m_t, 1000.0)
        if flex_t is None:
            limitations.append(err_t + " — transverse section too small for the demand")
            checks.assert_true("section_adequate", False, err_t)
            return _fail(model, steps, checks, limitations, cite)
        trans.append({"tag": tag, "lc_m": lc_m, "M_t": m_t, "flex": flex_t, "b_loc": b_loc})
    gov_t = max(trans, key=lambda t: t["flex"]["As"])
    steps.append(_step(
        "Transverse bending moment under each column",
        r"M_t = \dfrac{q\,l_c^{2}}{2},\quad l_c = \dfrac{B - b_c}{2}",
        ";  ".join(
            f"{t['tag']}: B = {t['b_loc']:.0f} mm, l_c = ({t['b_loc']:.0f}−{bc1 if t['tag'] == 'column 1' else bc2:g})/2 = {t['lc_m'] * 1000:.0f} mm → M_t = {q_app:.2f}·{t['lc_m']:.3f}²/2 = {t['M_t']:.3f} {_KNM_M}"
            for t in trans
        ) + f";  governing: {gov_t['tag']} — the larger transverse moment",
        round(gov_t["M_t"], 3), _KNM_M, "comb_trans_moment", cite,
    ))

    # Transverse steel per metre: flexure + the same per-code minimum as the
    # pad footing (per metre of strip, on the overall depth h where the code
    # puts its minimum on the gross area).
    as_min_trans = None
    if code == "EC2":
        fctm = _fctm(fck)
        as_min_trans = max(0.26 * fctm / fyk, 0.0013) * 1000.0 * d
        min_label = "Minimum transverse steel (EC2 §9.2.1.1)"
        min_sub = (f"f_ctm = {fctm:.3f} MPa → A_s,min = {as_min_trans:.1f} {_MM2M}  "
                   f"(0.26·f_ctm/f_yk = {0.26 * fctm / fyk:.5f} vs 0.0013 — the "
                   f"{'first' if 0.26 * fctm / fyk >= 0.0013 else 'second'} term governs)")
        min_fid = "rc_min_steel"
    elif code == "BS8110":
        if h is not None and fyk in (250, 460):
            pct = 0.0024 if fyk == 250 else 0.0013
            as_min_trans = pct * 1000.0 * h
            min_label = "Minimum transverse steel (BS 8110-1 Table 3.25)"
            min_sub = f"p = {pct * 100:.2f}% (f_y = {fyk:g}) → A_s,min = {pct * 100:.2f}%·1000·{h:g} = {as_min_trans:.1f} {_MM2M}"
        else:
            min_label = "Minimum transverse steel (BS 8110-1 Table 3.25)"
            min_sub = "A_s,min not evaluated — " + ("overall depth h not supplied" if h is None else f"f_y = {fyk:g} not tabulated in Table 3.25")
            if h is None:
                limitations.append("BS 8110 minimum transverse steel (Table 3.25) not evaluated — overall depth h was not supplied; supply h to enable it")
            else:
                limitations.append(f"BS 8110 minimum transverse steel not evaluated — Table 3.25 gives minima only for f_y = 250 and 460 N/mm² (supplied f_y = {fyk:g})")
        min_fid = "bs8110_min_steel"
    else:
        if h is not None:
            # ACI 318-19 Table 24.4.3.2: ρ_min = max(0.0018·420/f_y, 0.0014)
            # for f_y ≥ 420 MPa (0.0018 at Grade 60), 0.0020 below — the flat
            # 0.0018 overstated the minimum by up to 19% at higher grades
            # (audit finding W2).
            rate = max(0.0018 * 420.0 / fyk, 0.0014) if fyk >= 420 else 0.0020
            as_min_trans = rate * 1000.0 * h
            min_label = "Minimum transverse steel (ACI 318 §13.3.3.2, Table 24.4.3.2)"
            min_sub = f"ρ_min = {rate:.4f} (Table 24.4.3.2: max(0.0018·420/f_y, 0.0014) for f_y ≥ 420 MPa, 0.0020 below — at f_y = {fyk:g} MPa this is {rate:.4f}) → A_s,min = {rate:.4f}·1000·{h:g} = {as_min_trans:.1f} {_MM2M}"
        else:
            min_label = "Minimum transverse steel (ACI 318 §13.3.3.2, Table 24.4.3.2)"
            min_sub = "A_s,min not evaluated — overall depth h not supplied"
            limitations.append("ACI minimum transverse steel (§13.3.3.2 / Table 24.4.3.2) not evaluated — overall depth h was not supplied; supply h to enable it")
        min_fid = "aci_min_footing_steel"

    if code == "ACI":
        steps.append(_step(
            "Required transverse steel (flexure, Whitney block)",
            r"R_n = \dfrac{M}{\phi\,b\,d^{2}},\quad \rho = \dfrac{0.85 f'_c}{f_y}\left(1-\sqrt{1-\dfrac{2 R_n}{0.85 f'_c}}\right),\quad A_s = \rho\,b\,d",
            ";  ".join(f"{t['tag']}: R_n = {t['flex']['k']:.4f} MPa → A_s = {t['flex']['As']:.1f} {_MM2M} (z = {t['flex']['z']:.1f} mm);  "
                        f"R_n = {t['flex']['k']:.4f} < 0.85f'_c/2 = {0.425 * fck:.4f} MPa, so the Whitney block can carry it; no 0.95d cap in ACI, so z stands as calculated" for t in trans),
            round(gov_t["flex"]["As"], 1), _MM2M, "comb_trans_steel", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Required transverse steel (flexure, BS 8110-1 §3.4.4.4)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{cu}},\quad z = d\left[0.5 + \sqrt{0.25 - \dfrac{K}{0.9}}\right] \le 0.95d,\quad A_s = \dfrac{M}{f_{yd}\,z}",
            ";  ".join(f"{t['tag']}: K = {t['flex']['k']:.4f} (K′ = 0.1558) → A_s = {t['flex']['As']:.1f} {_MM2M} (z = {t['flex']['z']:.1f} mm, x/d = {t['flex']['x'] / d:.4f});  "
                        f"{_cap_or_none(t['flex']['z_unc'], t['flex']['z'], d)}; {_k_note(t['flex']['k'], k_bal, code)}; x/d = {t['flex']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile" for t in trans),
            round(gov_t["flex"]["As"], 1), _MM2M, "comb_trans_steel", cite,
        ))
    else:
        steps.append(_step(
            "Required transverse steel (flexure, EC2 §6.1)",
            r"K = \dfrac{M}{b\,d^{2}\,f_{ck}},\quad z = \min\!\left(d - \tfrac{a}{2},\, 0.95d\right),\quad A_s = \dfrac{M}{f_{yd}\,z}",
            ";  ".join(f"{t['tag']}: K = {t['flex']['k']:.4f} (K′ = 0.1673) → A_s = {t['flex']['As']:.1f} {_MM2M} (z = {t['flex']['z']:.1f} mm, x/d = {t['flex']['x'] / d:.4f});  "
                        f"{_cap_or_none(t['flex']['z_unc'], t['flex']['z'], d)}; {_k_note(t['flex']['k'], k_bal, code)}; x/d = {t['flex']['x'] / d:.4f} ≤ {xd_lim:g}, so ductile" for t in trans),
            round(gov_t["flex"]["As"], 1), _MM2M, "comb_trans_steel", cite,
        ))
    as_trans_req = gov_t["flex"]["As"]
    if as_min_trans is not None:
        as_trans_req = max(as_trans_req, as_min_trans)
    steps.append(_step(
        min_label,
        (r"A_{s,min} = \max\!\left(0.26\dfrac{f_{ctm}}{f_{yk}},\, 0.0013\right) b\,d" if code == "EC2"
         else r"A_{s,min} = p\,A_c,\quad A_c = b\,h" if code == "BS8110"
         else r"A_{s,min} = \rho_{min}\,b\,h"),
        min_sub + (("  " + _gov_sub(gov_t["flex"]["As"], as_min_trans, as_trans_req, "design", None, _MM2M)) if as_min_trans is not None else ""),
        round(as_min_trans, 1) if as_min_trans is not None else 0.0, _MM2M, min_fid, cite,
    ))
    as_trans_used = as_trans_input if solve_for == "check" else as_trans_req
    util_trans = None
    if solve_for == "check":
        util_trans = as_trans_req / as_trans_used
        checks.assert_true(
            "transverse_steel_adequate",
            as_trans_used >= as_trans_req,
            f"provided transverse steel {as_trans_used:.1f} mm²/m must reach required {as_trans_req:.1f} mm²/m",
        )
    if solve_for == "design":
        # H3 — propose bars for the longitudinal and transverse steel.
        prop_long = propose_bars(as_long_req)
        prop_trans = propose_bar_spacing(as_trans_req)
        steps.append(_step(
            "Proposed reinforcement (BS 4449 Table 7 bar areas)",
            r"A_{s,prov} = n\,A_\phi \ge A_{s,req}",
            f"longitudinal A_s,long,req {as_long_req:.1f} mm² → {prop_long['label']} = {prop_long['as_prov']:.1f} mm²; "
            f"transverse A_s,trans,req {as_trans_req:.1f} mm²/m → {prop_trans['label']} = {prop_trans['as_prov']:.1f} mm²/m. "
            "A proposal — the student may choose any arrangement giving at least the required area.",
            None, None, "bar_area", cite,
        ))

    # ── One-way (longitudinal) shear at d from each column face ───────────────
    # The critical section is at d from the FACE of the column (BS 8110-1
    # §3.7.7.2, EC2 §6.2.2, ACI 318 §13.2.7.2) — a1 ± (hc1/2 + d) and
    # a2 ± (hc2/2 + d). Sections at d from the column CENTRE overstate the
    # shear (they sit d − hc/2 closer to the load) — the old code did
    # exactly that; audit finding W1.
    as_long_per_m = as_long_used  # total mm², spread below per section width
    ow_sections: list[dict] = []
    for xs_mm in (a1 - hc1 / 2.0 - d, a1 + hc1 / 2.0 + d, a2 - hc2 / 2.0 - d, a2 + hc2 / 2.0 + d):
        if xs_mm <= 0 or xs_mm >= L:
            continue
        xs_m = xs_mm / 1000.0
        v_kN = shear(xs_m)
        bw_mm = width_at(xs_mm)
        as_pm = as_long_per_m / (bw_mm / 1000.0)  # mm² per metre of strip
        if code == "EC2":
            k, k_note = _ec2_k_note(d)
            rho_l = min(as_pm / (1000.0 * d), 0.02)
            c_rdc = 0.18 / gc
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_rdc_calc = c_rdc * k * (100.0 * rho_l * fck) ** (1.0 / 3.0)
            v_rdc = max(v_rdc_calc, v_min)
            v_rd = v_rdc * bw_mm * d / 1e3
            detail = f"{k_note}; {_ec2_rho_note(as_pm / (1000.0 * d), rho_l)}; {_ec2_vmin_note(v_rdc_calc, v_min)}"
        elif code == "BS8110":
            vc, rho100, depth_f, enh = _bs8110_vc(as_pm, d, fck)
            v_rd = vc * bw_mm * d / 1e3
            detail = _bs_vc_detail(as_pm, 1000.0, d, fck, 0.67,
                                   "the footing has no shear reinforcement", vc)
        else:  # ACI — Table 22.5.5.1 row (c), no shear reinforcement
            # (A_v = 0 < A_v,min), so row (c) applies; λ_s = 1.0 for footings
            # (§13.2.6.2). ρ_w uses the longitudinal flexure steel per metre
            # of strip at this section (as_pm: provided in check mode,
            # required in design mode).
            rho_w_raw = as_pm / (1000.0 * d)
            rho_w = min(rho_w_raw, 0.02)
            vc_calc = 0.66 * 1.0 * 1.0 * rho_w ** (1.0 / 3.0) * math.sqrt(fck)
            vc_cap = 0.42 * 1.0 * math.sqrt(fck)  # §22.5.5.1.1 upper limit
            vc = min(vc_calc, vc_cap)
            v_rd = 0.75 * vc * bw_mm * d / 1e3
            rho_note = (f"ρ_w = {rho_w_raw:.4f} — above the cap of 0.02, so 0.0200 is used"
                        if rho_w_raw > 0.02 else
                        f"ρ_w = {rho_w:.4f} — below the cap of 0.02, so the cap does not bite")
            cap_note = (f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — above the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap governs"
                        if vc_calc > vc_cap else
                        f"v_c = 0.66λ_sλρ_w^(1/3)√f'_c = 0.66·1.0·1.0·{rho_w:.4f}^(1/3)·√{fck:g} = {vc_calc:.4f} MPa — below the 0.42√f'_c cap of {vc_cap:.4f} MPa, so the cap does not bite")
            detail = (f"Table 22.5.5.1 row (c) — no shear reinforcement (A_v = 0 < A_v,min), so row (c) applies; {rho_note}; {cap_note} "
                      f"(λ_s = 1.0 for footings, ACI §13.2.6.2, so the size effect does not reduce v_c); φV_c with φ = 0.75")
        ow_sections.append({"x_mm": xs_mm, "V": v_kN, "V_Rd": v_rd, "bw": bw_mm, "detail": detail})
    if not ow_sections:
        ow_gov = {"V": 0.0, "V_Rd": None, "x_mm": None, "detail": "no critical section falls inside the footing"}
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            r"V = q\,B\,(l_c - d)",
            "every section at d from a column face falls outside the footing — no one-way shear; V_Ed = 0 kN",
            0.0, _KN, "comb_oneway_shear", cite,
        ))
    else:
        ow_gov = max(ow_sections, key=lambda o: abs(o["V"]) / o["V_Rd"])
        v_label = "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c"
        steps.append(_step(
            "One-way (beam) shear — critical section at d from the face",
            (r"V_{Rd} = v_{Rd,c}\,B\,d" if code in ("EC2", "BS8110") else r"\phi V_c = \phi\cdot 0.66\lambda_s\lambda\rho_w^{1/3}\sqrt{f'_c}\,B\,d"),
            ";  ".join(
                f"x = {o['x_mm']:.0f} mm: V = {o['V']:.1f} kN, {v_label} = {o['V_Rd']:.1f} kN ({o['detail']})"
                for o in ow_sections
            ) + f"; governing: x = {ow_gov['x_mm']:.0f} mm (highest utilisation)",
            round(ow_gov["V_Rd"], 1), _KN, "comb_oneway_shear" if code != "BS8110" else "bs8110_vc", cite,
        ))
        checks.assert_true("oneway_shear_adequate",
                           all(abs(o["V"]) <= o["V_Rd"] for o in ow_sections),
                           f"one-way shear V = {max(abs(o['V']) for o in ow_sections):.1f} kN must not exceed V_Rd = {min(o['V_Rd'] for o in ow_sections):.1f} kN")

    # ── Punching (two-way) shear at EACH column ───────────────────────────────
    # The control perimeter is the code's rectangle around the column, clipped
    # to the footing outline where it runs past an end (the perimeter then
    # runs along the footing edge). EC2 keeps its rounded corners only where
    # the corner still lies inside the footing.
    def punching(col_tag: str, n_col: float, bc: float, hc: float, cx_mm: float):
        if code == "EC2":
            off = 2.0 * d
        elif code == "BS8110":
            off = 1.5 * d
        else:
            off = 0.5 * d
        hx, hy = bc / 2.0 + off, hc / 2.0 + off
        b_loc = width_at(cx_mm)
        x0, x1 = max(0.0, cx_mm - hx), min(L, cx_mm + hx)
        y0, y1 = max(-b_loc / 2.0, -hy), min(b_loc / 2.0, hy)
        wp, lp = x1 - x0, y1 - y0
        clipped = (x0 > cx_mm - hx) or (x1 < cx_mm + hx) or (y0 > -hy) or (y1 < hy)
        a_in = wp * lp / 1e6
        v_net = max(n_col - q_app * a_in, 0.0)
        rho_long = min((as_long_used / (b_loc / 1000.0)) / (1000.0 * d), 0.02)
        rho_trans = min(as_trans_used / (1000.0 * d), 0.02)
        rho_p = math.sqrt(rho_long * rho_trans)
        if code == "EC2":
            r = off
            n_round = sum(
                1 for (px, py) in ((cx_mm - hx, -hy), (cx_mm + hx, -hy),
                                   (cx_mm - hx, hy), (cx_mm + hx, hy))
                if 0.0 < px < L and -b_loc / 2.0 < py < b_loc / 2.0
            )
            u = 2.0 * (wp + lp) - n_round * (2.0 * r - math.pi * r / 2.0)
            beta_p = 1.15
            v_ed = beta_p * v_net * 1e3 / (u * d) if v_net > 0 else 0.0
            k, k_note = _ec2_k_note(d)
            v_min = 0.035 * k ** 1.5 * math.sqrt(fck)
            v_punch_calc = 0.18 / gc * k * (100.0 * rho_p * fck) ** (1.0 / 3.0)
            v_rd = max(v_punch_calc, v_min)
            u0 = 2.0 * (bc + hc)
            nu = 0.6 * (1.0 - fck / 250.0)
            v_rd_max = 0.5 * nu * fcd
            v_ed0 = beta_p * n_col * 1e3 / (u0 * d)
            rho_long_raw = (as_long_used / (b_loc / 1000.0)) / (1000.0 * d)
            rho_trans_raw = as_trans_used / (1000.0 * d)
            rho_p_note = f"ρ_l = √(ρ_long·ρ_trans) = {rho_p:.4f}" + (
                " — the 0.02 cap bites in one or both directions"
                if rho_long_raw > 0.02 or rho_trans_raw > 0.02
                else " — below the 0.02 cap in both directions, so the cap does not bite")
            detail = (f"u₁ = {u:.0f} mm ({'clipped to the footing edge' if clipped else 'control perimeter at 2d'}); "
                      f"V_Ed,net = {n_col:g} − {q_app:.2f}·{a_in:.2f} = {v_net:.1f} kN; "
                      f"v_Ed = 1.15·{v_net:.1f}·10³/({u:.0f}·{d:g}) = {v_ed:.4f} MPa;  {k_note}; {rho_p_note}; {_ec2_vmin_note(v_punch_calc, v_min)}")
            face = {"v_ed0": v_ed0, "v_rd_max": v_rd_max, "u0": u0}
            return {"tag": col_tag, "u": u, "a_in": a_in, "v_net": v_net, "v_ed": v_ed,
                    "v_rd": v_rd, "off": off, "clipped": clipped, "detail": detail, "face": face,
                    "width": wp, "length": lp, "x0": x0, "x1": x1}
        if code == "BS8110":
            u = 2.0 * (wp + lp)
            v_ed = v_net * 1e3 / (u * d) if v_net > 0 else 0.0
            vc, rho100, depth_f, enh = _bs8110_vc(rho_p * 1000.0 * d, d, fck)
            u0 = 2.0 * (bc + hc)
            v0 = n_col * 1e3 / (u0 * d)
            v0_lim = min(0.8 * math.sqrt(min(fck, 40.0)), 5.0)
            detail = (f"u₁ = {u:.0f} mm ({'clipped to the footing edge' if clipped else 'first perimeter at 1.5d'}); "
                      f"V_net = {n_col:g} − {q_app:.2f}·{a_in:.2f} = {v_net:.1f} kN; "
                      f"v = {v_net:.1f}·10³/({u:.0f}·{d:g}) = {v_ed:.4f} MPa;  "
                      + _bs_vc_detail(rho_p * 1000.0 * d, 1000.0, d, fck, 0.67,
                                      "the footing has no shear reinforcement", vc))
            face = {"v_ed0": v0, "v_rd_max": v0_lim, "u0": u0}
            return {"tag": col_tag, "u": u, "a_in": a_in, "v_net": v_net, "v_ed": v_ed,
                    "v_rd": vc, "off": off, "clipped": clipped, "detail": detail, "face": face,
                    "width": wp, "length": lp, "x0": x0, "x1": x1}
        # ACI — §22.6.4.1 (d/2), Table 22.6.5.2
        bo = 2.0 * (wp + lp)
        v_u = v_net * 1e3 / (bo * d) if v_net > 0 else 0.0
        beta_c = max(bc, hc) / min(bc, hc)
        alpha_s = 40.0  # interior column
        vc1 = 0.33 * math.sqrt(fck)
        vc2 = 0.17 * (1.0 + 2.0 / beta_c) * math.sqrt(fck)
        vc3 = 0.083 * (2.0 + alpha_s * d / bo) * math.sqrt(fck)
        vc = min(vc1, vc2, vc3)  # λ_s = 1.0 (§13.2.6.2), λ = 1.0
        phi_vc = 0.75 * vc
        detail = (f"b_o = {bo:.0f} mm ({'clipped to the footing edge' if clipped else 'critical perimeter at d/2'}); "
                  f"V_u,net = {n_col:g} − {q_app:.2f}·{a_in:.2f} = {v_net:.1f} kN; "
                  f"v_u = {v_u:.4f} MPa;  v_c = min({vc1:.3f}, {vc2:.3f}, {vc3:.3f}) = {vc:.4f} MPa ({_aci_punch_gov(vc1, vc2, vc3)}) → φv_c = 0.75·{vc:.4f} = {phi_vc:.4f} MPa")
        return {"tag": col_tag, "u": bo, "a_in": a_in, "v_net": v_net, "v_ed": v_u,
                "v_rd": phi_vc, "off": off, "clipped": clipped, "detail": detail, "face": None,
                "width": wp, "length": lp, "x0": x0, "x1": x1}

    punch1 = punching("column 1", N1, bc1, hc1, a1)
    punch2 = punching("column 2", N2, bc2, hc2, a2)
    # The two control perimeters must not overlap: where they do, each
    # column is still checked on its own perimeter, which is approximate.
    if not (a1 + bc1 / 2.0 + punch1["off"] < a2 - bc2 / 2.0 - punch2["off"]):
        limitations.append(
            "the two columns' punching perimeters overlap — each column is checked on its own "
            "perimeter, so the punching check where the perimeters meet is approximate"
        )
    punch_gov = punch1 if (punch1["v_ed"] / punch1["v_rd"]) >= (punch2["v_ed"] / punch2["v_rd"]) else punch2
    v_ed, v_rd = punch_gov["v_ed"], punch_gov["v_rd"]
    if code == "EC2":
        steps.append(_step(
            "Punching shear (EC2 §6.4, control perimeter at 2d)",
            r"v_{Ed} = \dfrac{\beta\,V_{Ed}}{u_1\,d},\quad v_{Rd,c} = C_{Rd,c}\,k\,(100\rho_l f_{ck})^{1/3} \ge v_{min}",
            f"{punch1['tag']}: {punch1['detail']};  {punch2['tag']}: {punch2['detail']};  governing: {punch_gov['tag']} ({v_ed:.4f} / {v_rd:.4f} MPa)",
            round(v_ed, 4), _MPA, "comb_ec2_punching", cite,
        ))
    elif code == "BS8110":
        steps.append(_step(
            "Punching shear (BS 8110-1 §3.7.7, first perimeter at 1.5d)",
            r"v = \dfrac{V}{u_1\,d} \le v_c",
            f"{punch1['tag']}: {punch1['detail']};  {punch2['tag']}: {punch2['detail']};  governing: {punch_gov['tag']} ({v_ed:.4f} / {v_rd:.4f} MPa)",
            round(v_ed, 4), _MPA, "comb_bs8110_punching", cite,
            note="v_c is BS 8110-1 Table 3.8",
        ))
    else:
        steps.append(_step(
            "Punching shear (ACI 318 §22.6, critical perimeter at d/2)",
            r"v_u = \dfrac{V_u}{b_o\,d},\quad v_c = \min\!\left(0.33,\ 0.17(1+\tfrac{2}{\beta}),\ 0.083(2+\tfrac{\alpha_s d}{b_o})\right)\lambda_s\lambda\sqrt{f'_c}",
            f"{punch1['tag']}: {punch1['detail']};  {punch2['tag']}: {punch2['detail']};  governing: {punch_gov['tag']} ({v_ed:.4f} / {v_rd:.4f} MPa)",
            round(v_ed, 4), _MPA, "comb_aci_punching", cite,
        ))
    checks.assert_true("punching_adequate", punch1["v_ed"] <= punch1["v_rd"] and punch2["v_ed"] <= punch2["v_rd"],
                       f"punching stress v_Ed = {max(punch1['v_ed'], punch2['v_ed']):.4f} MPa must not exceed v_Rd = {min(punch1['v_rd'], punch2['v_rd']):.4f} MPa")

    # ── Shear at the column faces ──────────────────────────────────────────────
    face_gov = None
    if code == "EC2":
        face_gov = max((punch1, punch2), key=lambda p: p["face"]["v_ed0"] / p["face"]["v_rd_max"])
        f = face_gov["face"]
        steps.append(_step(
            "Shear at the column face (EC2 §6.4.5(3))",
            r"v_{Ed,0} = \dfrac{\beta\,V_{Ed}}{u_0\,d} \le v_{Rd,max} = 0.5\,\nu\,f_{cd}",
            f"{punch1['tag']}: u₀ = {punch1['face']['u0']:.0f} mm, v_Ed,0 = {punch1['face']['v_ed0']:.3f} MPa;  "
            f"{punch2['tag']}: u₀ = {punch2['face']['u0']:.0f} mm, v_Ed,0 = {punch2['face']['v_ed0']:.3f} MPa;  "
            f"v_Rd,max = {f['v_rd_max']:.3f} MPa;  governing: {face_gov['tag']} — "
            + (f"v_Ed,0 = {f['v_ed0']:.3f} ≤ v_Rd,max, so the column face is adequate"
               if f["v_ed0"] <= f["v_rd_max"] else
               f"v_Ed,0 = {f['v_ed0']:.3f} exceeds v_Rd,max, so the face check fails"),
            round(f["v_ed0"], 3), _MPA, "comb_ec2_face", cite,
        ))
        checks.assert_true("face_shear_adequate",
                           all(p["face"]["v_ed0"] <= p["face"]["v_rd_max"] for p in (punch1, punch2)),
                           f"face shear v_Ed,0 = {max(p['face']['v_ed0'] for p in (punch1, punch2)):.3f} MPa must not exceed v_Rd,max = {f['v_rd_max']:.3f} MPa")
    elif code == "BS8110":
        face_gov = max((punch1, punch2), key=lambda p: p["face"]["v_ed0"] / p["face"]["v_rd_max"])
        f = face_gov["face"]
        v0_t1 = 0.8 * math.sqrt(min(fck, 40.0))
        v0_term = (f"0.8√f_cu = {v0_t1:.3f} ≤ 5, so the concrete term governs"
                   if v0_t1 <= 5.0 else
                   f"0.8√f_cu = {v0_t1:.3f} > 5, so the 5 N/mm² ceiling governs")
        if fck > 40.0:
            v0_term = f"f_cu = {fck:g} above 40, so 40 is used; " + v0_term
        steps.append(_step(
            "Shear at the column face (BS 8110-1 §3.7.7.2)",
            r"v_0 = \dfrac{N}{u_0\,d} \le \min(0.8\sqrt{f_{cu}},\, 5)",
            f"{punch1['tag']}: u₀ = {punch1['face']['u0']:.0f} mm, v₀ = {punch1['face']['v_ed0']:.3f} MPa;  "
            f"{punch2['tag']}: u₀ = {punch2['face']['u0']:.0f} mm, v₀ = {punch2['face']['v_ed0']:.3f} MPa;  "
            f"limit min(0.8√{min(fck, 40.0):g}, 5) = {f['v_rd_max']:.3f} MPa — {v0_term};  governing: {face_gov['tag']} — "
            + (f"v₀ = {f['v_ed0']:.3f} ≤ the limit, so the column face is adequate"
               if f["v_ed0"] <= f["v_rd_max"] else
               f"v₀ = {f['v_ed0']:.3f} exceeds the limit, so the face check fails"),
            round(f["v_ed0"], 3), _MPA, "comb_bs8110_face", cite,
        ))
        checks.assert_true("face_shear_adequate",
                           all(p["face"]["v_ed0"] <= p["face"]["v_rd_max"] for p in (punch1, punch2)),
                           f"face shear v_0 = {max(p['face']['v_ed0'] for p in (punch1, punch2)):.3f} MPa must not exceed {f['v_rd_max']:.3f} MPa")

    if code == "ACI" and shape == "rectangular" and B != L:
        beta_rect = max(B, L) / min(B, L)
        gamma_s = 2.0 / (beta_rect + 1.0)
        limitations.append(
            f"rectangular footing (ACI 318 §13.3.3.3): in the short direction a portion γ_s = 2/(β+1) = {gamma_s:.3f} "
            "of the steel belongs in a central band of width equal to the short side — the module sizes uniform "
            "steel per metre; distribute the provided bars per §13.3.3.3"
        )

    # ── Governing utilisation ──────────────────────────────────────────────────
    # In design mode the steel is sized to the demand, so flexure has no
    # independent utilisation to report (as in struct.pad_footing); in check
    # mode the provided steel is checked against the required steel.
    utils = {
        "bearing": q_app / q_allow,
        "one-way shear": (abs(ow_gov["V"]) / ow_gov["V_Rd"]) if ow_gov["V_Rd"] else 0.0,
        "punching": (v_ed / v_rd) if v_rd else 0.0,
    }
    if face_gov is not None:
        utils["face shear"] = face_gov["face"]["v_ed0"] / face_gov["face"]["v_rd_max"]
    if util_long is not None:
        utils["longitudinal steel"] = util_long
    if util_trans is not None:
        utils["transverse steel"] = util_trans
    utilisation = max(utils.values())
    gov_name = max(utils, key=utils.get)
    steps.append(_step(
        "Governing utilisation",
        r"U = \max\!\left(\dfrac{q}{q_{allow}},\ \dfrac{V}{V_{Rd}},\ \dfrac{v_{Ed}}{v_{Rd}},\ \dfrac{A_{s,req}}{A_{s,prov}}\right)",
        ";  ".join(f"{k} {v:.3f}" for k, v in utils.items()) + f"  → governing: {gov_name} ({utilisation:.3f})",
        round(utilisation, 3), None, "comb_bearing_pressure", cite,
    ))

    # ── Combined-footing plot ────────────────────────────────────────────────
    # Plan view + longitudinal bending-moment diagram: the footing outline
    # (rectangular B, or trapezoidal B1 → B2), the two columns at a1/a2
    # with their sizes, the resultant at x_R, the sagging/hogging maxima
    # at x_pos/x_neg, each column's punching perimeter (clipped to the
    # footing outline where it runs past an end, exactly as the checks
    # used), and the moment diagram sampled from the run's own moment(x)
    # at 25 points along the length. Every value is one this run already
    # computed — the renderer draws them, it never derives a number.
    plot = {
        "kind": "combined_footing",
        "code": code,
        "shape": shape,
        "mode": solve_for,
        "B": round(B, 1),
        "L": round(L, 1),
        "B1": round(B1, 1),
        "B2": round(B2, 1),
        "d": d,
        "h": h,
        "unit": _MM,
        "a1": round(a1, 1),
        "a2": round(a2, 1),
        "x_resultant": round(xR_mm, 1),
        "columns": [
            {"cx": round(a1, 1), "bc": bc1, "hc": hc1, "N": N1,
             "punch_offset": punch1["off"], "punch_perimeter": round(punch1["u"], 1),
             "punch_corner_radius": punch1["off"] if code == "EC2" else 0.0,
             "punch_width": round(punch1["width"], 1), "punch_length": round(punch1["length"], 1),
             "punch_x0": round(punch1["x0"], 1), "punch_x1": round(punch1["x1"], 1),
             "punch_clipped": punch1["clipped"]},
            {"cx": round(a2, 1), "bc": bc2, "hc": hc2, "N": N2,
             "punch_offset": punch2["off"], "punch_perimeter": round(punch2["u"], 1),
             "punch_corner_radius": punch2["off"] if code == "EC2" else 0.0,
             "punch_width": round(punch2["width"], 1), "punch_length": round(punch2["length"], 1),
             "punch_x0": round(punch2["x0"], 1), "punch_x1": round(punch2["x1"], 1),
             "punch_clipped": punch2["clipped"]},
        ],
        "x_pos": round(x_pos * 1000.0, 1),
        "M_pos": round(m_pos, 1),
        "x_neg": round(x_neg * 1000.0, 1),
        "M_neg": round(m_neg, 1),
        "moment": [{"x": round(x * 1000.0, 1), "m": round(moment(x), 2)}
                   for x in [i * L_m / 24.0 for i in range(25)]],
        "q_applied": round(q_app, 2),
        "A_s_long_req": round(as_long_req, 1),
        "A_s_trans_req": round(as_trans_req, 1),
        "utilisation": round(utilisation, 3),
    }

    # ── Results, in output_keys order ─────────────────────────────────────────
    results: list[dict] = [
        {"key": "B_prov", "symbol": "B", "value": round(B, 1), "unit": _MM, "classification": "result"},
        {"key": "L_prov", "symbol": "L", "value": round(L, 1), "unit": _MM, "classification": "result"},
        {"key": "B1_prov", "symbol": "B_1", "value": round(B1, 1), "unit": _MM, "classification": "result"},
        {"key": "B2_prov", "symbol": "B_2", "value": round(B2, 1), "unit": _MM, "classification": "result"},
        {"key": "q_applied", "symbol": "q", "value": round(q_app, 2), "unit": _KPA, "classification": "result"},
        {"key": "M_max_pos", "symbol": "M_{max,pos}", "value": round(m_pos, 1), "unit": _KNM, "classification": "result"},
        {"key": "M_max_neg", "symbol": "M_{max,neg}", "value": round(m_neg, 1), "unit": _KNM, "classification": "result"},
        {"key": "A_s_long_req", "symbol": "A_{s,long}", "value": round(as_long_req, 1), "unit": _MM2, "classification": "result"},
        {"key": "A_s_trans_req", "symbol": "A_{s,trans}", "value": round(as_trans_req, 1), "unit": _MM2M, "classification": "result"},
        {"key": "V_Ed", "symbol": "V_{Ed}", "value": round(abs(ow_gov["V"]), 1), "unit": _KN, "classification": "result"},
        {"key": "V_Rd", "symbol": "V_{Rd}" if code in ("EC2", "BS8110") else r"\phi V_c", "value": round(ow_gov["V_Rd"], 1) if ow_gov["V_Rd"] is not None else 0.0, "unit": _KN, "classification": "result"},
        {"key": "v_Ed_punch", "symbol": "v_{Ed}", "value": round(v_ed, 4), "unit": _MPA, "classification": "result"},
        {"key": "v_Rd_punch", "symbol": "v_{Rd}", "value": round(v_rd, 4), "unit": _MPA, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
    ]

    # ── Parameters (nomenclature) ─────────────────────────────────────────────
    parameters: list[dict] = []
    parameters.append({"symbol": "code", "name": "Design code", "value": ("BS EN 1992-1-1 + BS EN 1997-1" if code == "EC2" else "BS 8110-1" if code == "BS8110" else "ACI 318"), "unit": "", "role": "given"})
    parameters.append({"symbol": "N_1", "name": "Design load, column 1 (left)", "value": f"{N1:g}", "unit": _KN, "role": "given"})
    parameters.append({"symbol": "N_2", "name": "Design load, column 2 (right)", "value": f"{N2:g}", "unit": _KN, "role": "given"})
    parameters.append({"symbol": "R", "name": "Resultant column load", "value": f"{R:g}", "unit": _KN, "role": "derived"})
    parameters.append({"symbol": "s", "name": "Column centre-to-centre spacing", "value": f"{s_mm:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "q_{allow}", "name": "Design / allowable bearing pressure", "value": f"{q_allow:g}", "unit": _KPA, "role": "derived" if model.upstream is not None else "given"})
    parameters.append({"symbol": "\\bar{x}", "name": "Resultant distance from column 1", "value": f"{xbar_mm:.1f}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "a_1", "name": "Column 1 centre from the left end", "value": f"{a1:.1f}", "unit": _MM, "role": "derived"})
    parameters.append({"symbol": "B", "name": "Footing width", "value": f"{B:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "L", "name": "Footing length", "value": f"{L:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    if shape == "trapezoidal":
        parameters.append({"symbol": "B_1", "name": "Footing width at the left end", "value": f"{B1:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
        parameters.append({"symbol": "B_2", "name": "Footing width at the right end", "value": f"{B2:.0f}", "unit": _MM, "role": "derived" if solve_for == "design" else "given"})
    parameters.append({"symbol": "b_{c1} \\times h_{c1}", "name": "Column 1 size", "value": f"{bc1:g} × {hc1:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "b_{c2} \\times h_{c2}", "name": "Column 2 size", "value": f"{bc2:g} × {hc2:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "d", "name": "Effective depth", "value": f"{d:g}", "unit": _MM, "role": "given"})
    if h is not None:
        parameters.append({"symbol": "h", "name": "Overall depth", "value": f"{h:g}", "unit": _MM, "role": "given"})
    parameters.append({"symbol": "A_{s,long}", "name": "Required total longitudinal steel (governing moment)", "value": f"{as_long_req:.1f}", "unit": _MM2, "role": "derived"})
    parameters.append({"symbol": "A_{s,trans}", "name": "Required transverse steel per metre (governing column)", "value": f"{as_trans_req:.1f}", "unit": _MM2M, "role": "derived"})
    if solve_for == "check":
        parameters.append({"symbol": "A_{s,long,prov}", "name": "Provided total longitudinal steel", "value": f"{as_long_used:.0f}", "unit": _MM2, "role": "given"})
        parameters.append({"symbol": "A_{s,trans,prov}", "name": "Provided transverse steel per metre", "value": f"{as_trans_used:.1f}", "unit": _MM2M, "role": "given"})
    parameters.append({"symbol": ("f_{ck}" if code == "EC2" else "f_{cu}" if code == "BS8110" else "f'_c"), "name": "Concrete strength", "value": f"{fck:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": ("f_{yk}" if code == "EC2" else "f_y"), "name": "Steel yield strength", "value": f"{fyk:g}", "unit": _MPA, "role": "given"})
    parameters.append({"symbol": "q", "name": "Applied bearing pressure", "value": f"{q_app:.2f}", "unit": _KPA, "role": "derived"})
    parameters.append({"symbol": "M_{max,pos}", "name": "Maximum sagging moment (at a column face)", "value": f"{m_pos:.1f}", "unit": _KNM, "role": "derived"})
    parameters.append({"symbol": "M_{max,neg}", "name": "Maximum hogging moment (between the columns)", "value": f"{m_neg:.1f}", "unit": _KNM, "role": "derived"})
    parameters.append({"symbol": "U", "name": f"Governing utilisation ({gov_name})", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"})

    assumptions = [
        "uniform bearing pressure over the whole base (rigid footing); the resultant of the two column loads sits at the centroid of the base",
        "footing self-weight not included in N1/N2 — add it if it is material",
        (
            "one design load per column is used for both the plan sizing and the RC design; strictly, BS 8110 sizes "
            "the plan on service loads (1.0G_k + 1.0Q_k) and designs the RC on ultimate loads (1.4G_k + 1.6Q_k)"
            if code == "BS8110"
            else "one design load per column is used for both the plan sizing and the RC design; "
            "split service and factored loads where the code requires it"
        ),
        ("EC2 rectangular concrete stress block; plane sections remain plane" if code == "EC2"
         else "BS 8110-1 simplified stress block (0.67f_cu/γ_m over 0.9x); plane sections remain plane" if code == "BS8110"
         else "ACI 318 Whitney stress block; plane sections remain plane"),
        "no shear reinforcement in the footing — shear is carried by the concrete alone",
        "punching perimeters are clipped to the footing outline where they run past an end; each column is checked on its own perimeter",
    ]
    if solve_for == "design":
        if shape == "rectangular":
            assumptions.append("design mode: length L set so the resultant sits at mid-length with at least 150 mm past each outer column face; width B from R/(q_allow·L), both rounded up to the next 50 mm")
        else:
            assumptions.append("design mode: length L set by 150 mm past each outer column face; end widths B1/B2 solved from the area and centroid-coincidence conditions, rounded up to the next 50 mm (residual centroid error ≤ 50 mm)")
    else:
        assumptions.append("check mode: columns taken as laid out with the resultant on the centroid of the base (rectangular: a1 = L/2 − x̄; trapezoidal: a1 = hc1/2 + 150)")
    limitations.extend([
        "no moment or eccentricity beyond the two column loads, no inclined loads, uplift or sliding — those are outside this module",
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
            module_key="struct.combined_footing",
            module_version=VERSION,
            formula_id="comb_long_moment" if solve_for == "design" else "comb_bearing_pressure",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.combined_footing",
        version=VERSION,
        domain="structural",
        schema=CombinedFootingInput,
        fn=run,
        output_keys=["B_prov", "L_prov", "B1_prov", "B2_prov", "q_applied", "M_max_pos", "M_max_neg", "A_s_long_req", "A_s_trans_req", "V_Ed", "V_Rd", "v_Ed_punch", "v_Rd_punch", "utilisation"],
        formula_ids=[
            "rc_fcd",
            "rc_fyd",
            "rc_stress_block",
            "bs8110_fcd",
            "bs8110_fyd",
            "aci_beta1",
            "comb_plan_size",
            "comb_resultant",
            "comb_bearing_pressure",
            "comb_long_moment",
            "comb_long_steel",
            "comb_trans_moment",
            "comb_trans_steel",
            "comb_oneway_shear",
            "comb_bs8110_punching",
            "comb_ec2_punching",
            "comb_aci_punching",
            "comb_ec2_face",
            "comb_bs8110_face",
            "rc_min_steel",
            "bs8110_min_steel",
            "aci_min_footing_steel",
            "bs8110_vc",
        ],
    )
)
