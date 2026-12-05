"""struct.frame_2d — planar rigid-jointed frame analysis by the direct
stiffness (finite-element) method, solved with PyNite (MIT).

Given the joints (coordinates + supports), the members (end joints, section,
material) and the loads, this returns **every support reaction**, the **axial
force, shear and bending moment in every member** (end values plus the maxima
and where they occur), the **joint displacements**, and the **SFD / BMD /
deflection ordinates** for the plot — for any planar frame, determinate or
indeterminate. That is the point of a frame solver over the truss module:
indeterminacy is reported, never a gate.

How it works (and why every number is reproducible by hand):

1.  **Idealisation** — joints, members and supports are counted; the external
    indeterminacy ``r − 3`` and the internal ``3m + r − 3j`` are reported.
    A mechanism (fewer than three in-plane restraints, an unconnected joint,
    or a singular stiffness system) is refused with an explanation, never
    guessed.
2.  **Sections** — each member's area and second moment come either from the
    wizard's explicit inputs or from the Blueprints steel profile database
    (EN 1993, ``blue-prints`` 0.5.1, MIT). The profile's strong-axis inertia
    is the in-plane one: PyNite's ``Iz`` governs in-plane bending for beams
    and columns alike (verified by probe against slope-deflection: a column
    with ``Iz = 1e-3`` gives M_BA = 23.94 kN·m against the hand value 24.0,
    while ``Iy = 1e-3`` gives 8.56). Sections are oriented with their strong
    axis in the frame plane; out-of-plane buckling is not assessed.
3.  **Solve** — the model is assembled in a consistent (m, kN) system and
    solved by PyNite's 3D stiffness assembly, with every joint's out-of-plane
    degrees of freedom restrained (this is a planar model). No internal
    hinges in this version; self-weight is not included unless entered as
    loads.
4.  **Equilibrium** — the solved reactions are checked against the applied
    loads (ΣF_x, ΣF_y, ΣM_O) and the check must close for status "ok". The
    three equilibrium equations are rendered in the worked steps in handcalcs
    form — symbolic formula → substituted values → result — so a human can
    reproduce them by hand.
5.  **Member forces** — end axial/shear/moment per member, plus the maxima
    and their positions along each member.

Sign & axis conventions: x right +, y up +; a downward load is a negative
f_y; a counter-clockwise applied couple is a positive m_z. **Axial force is
tension +ve** (as in the truss module; PyNite reports axial compression +ve,
so its sign is flipped here). **Bending moment is sagging +ve** (positive at
midspan under a downward load, negative/hogging at rigid joints; PyNite
reports the internal moment with the opposite sign, so its sign is flipped
here too — verified against the hand values in tests/test_frame.py). Shear is
+ve when it acts upward on the member's start face. Deflection is reported
in mm, +ve upward. A pin gives two reaction components; a roller one, along
its surface normal (vertical by default); a fixed support gives two forces
and a moment. The moment diagram is always plotted on the tension side: for a
member, the local +y direction is (-cy, cx) in global coordinates, and the
tension side is the local -y side when PyNite's Mz is positive.

The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math
from functools import lru_cache
from typing import Any

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.structural.frame import FrameInput

VERSION = "0.1.0"
_EPS = 1e-9
# Conversion: the solver runs in (m, kN); E in GPa -> kN/m².
_GPA_TO_KN_M2 = 1.0e6
_NU = 0.3  # Poisson's ratio used for the default shear modulus G = E / 2(1+ν)


def _num(v: float) -> str:
    """Compact number for substituted strings (drops trailing zeros)."""
    return f"{v:g}"


def _invalid(message: str) -> dict:
    return {"status": "validation_error", "errors": [{"msg": message}]}


def _combo_val(values: dict) -> float:
    """The single load combination PyNite analyses is 'Combo 1'; read its
    value without assuming the name (version-proof)."""
    if not values:
        return 0.0
    return float(next(iter(values.values())))


# ── handcalcs equilibrium rendering ─────────────────────────────────────────
# The three global equilibrium equations are rendered as handcalcs output
# (symbolic → substituted → result), matching OmniCiv's worked-calculation
# format. handcalcs needs real source, so these live as module-level
# functions; if handcalcs ever fails, the plain f-string fallback keeps the
# step readable and the computation unaffected.
def _handcalc_fx(R_x: float, F_x: float) -> str:
    from handcalcs import handcalc

    @handcalc()
    def _eq(R_x: float, F_x: float) -> float:
        sum_fx = R_x + F_x
        return sum_fx

    _out, latex = _eq(R_x, F_x)
    return latex


def _handcalc_fy(R_y: float, F_y: float) -> str:
    from handcalcs import handcalc

    @handcalc()
    def _eq(R_y: float, F_y: float) -> float:
        sum_fy = R_y + F_y
        return sum_fy

    _out, latex = _eq(R_y, F_y)
    return latex


def _handcalc_moment(M_R: float, M_F: float) -> str:
    from handcalcs import handcalc

    @handcalc()
    def _eq(M_R: float, M_F: float) -> float:
        sum_m = M_R + M_F
        return sum_m

    _out, latex = _eq(M_R, M_F)
    return latex


# ── Blueprints steel profiles ───────────────────────────────────────────────
# Lazily imported (the database pulls in sectionproperties + a mesh solver;
# a profile lookup takes ~1–2 s the first time and is then cached).
@lru_cache(maxsize=64)
def _profile_properties(family: str, name: str) -> tuple[float, float, float]:
    """(A in m², I_strong in m⁴, I_weak in m⁴) from the Blueprints database.

    Raises ValueError with a plain message when the profile is not in the
    database — never invents section data.
    """
    try:
        from blueprints.materials.steel import SteelMaterial, SteelStrengthClass
        from blueprints.structural_sections.steel.steel_cross_sections.chs_profile import (
            CHSSteelProfile,
        )
        from blueprints.structural_sections.steel.steel_cross_sections.i_profile import (
            ISteelProfile,
        )
        from blueprints.structural_sections.steel.steel_cross_sections.rhs_profile import (
            RHSSteelProfile,
        )
        from blueprints.structural_sections.steel.steel_cross_sections.standard_profiles import (
            CHS,
            HEA,
            HEB,
            HEM,
            IPE,
            RHS,
            SHS,
        )
    except ImportError as exc:  # pragma: no cover - missing dependency
        raise ValueError("the steel profile database is not available in this engine build") from exc

    enum_cls = {"IPE": IPE, "HEA": HEA, "HEB": HEB, "HEM": HEM, "CHS": CHS, "RHS": RHS, "SHS": SHS}[family]
    factory_cls = (
        ISteelProfile
        if family in ("IPE", "HEA", "HEB", "HEM")
        else (CHSSteelProfile if family == "CHS" else RHSSteelProfile)
    )
    try:
        # Users write "IPE 300"; enum members are named IPE300. Match by
        # member name first, then by the display alias (value[0]).
        key = name.replace(" ", "").replace("-", "").upper()
        try:
            profile = enum_cls[key]
        except KeyError:
            alias = name.replace(" ", "").lower()
            profile = next(
                m
                for m in enum_cls
                if isinstance(m.value, tuple)
                and isinstance(m.value[0], str)
                and m.value[0].replace(" ", "").lower() == alias
            )
    except Exception as exc:
        known = ", ".join(sorted(m.name for m in enum_cls))
        raise ValueError(f"steel profile '{name}' is not in the {family} database (known sizes: {known})") from exc
    try:
        section = factory_cls.from_standard_profile(
            profile=profile, steel_material=SteelMaterial(SteelStrengthClass.S355)
        )
    except Exception as exc:
        raise ValueError(f"steel profile '{name}' could not be built from the database") from exc
    props = section.section_properties(geometric=True, plastic=False, warping=False)
    # Blueprints works in mm: area mm², second moments mm⁴.
    area_m2 = float(props.area) * 1e-6
    i_strong_m4 = float(props.ixx_c) * 1e-12
    i_weak_m4 = float(props.iyy_c) * 1e-12
    return area_m2, i_strong_m4, i_weak_m4


def run(model: FrameInput, standard_citation: str | None = None) -> dict:
    standard_citation = standard_citation or "Hibbeler — Structural Analysis"
    checks = Checks()
    steps: list[dict] = []
    Fu = model.force_unit
    kN = 1000.0 if Fu == "N" else 1.0  # internal kN -> reported force unit
    Mu = f"{Fu}·m"

    # H13 — coordinates and member-load positions in mm, converted
    # explicitly to the solver's canonical metres. Joint couples are in
    # force_unit·length_unit (÷1000 → force_unit·m) and UDL intensities in
    # force_unit/length_unit (×1000 → force_unit/m); the force_unit itself
    # is handled at the existing use sites (÷ kN).
    if model.length_unit == "mm":
        joints_mm = [(jt.x, jt.y) for jt in model.joints]
        model = model.model_copy(update={
            "joints": [jt.model_copy(update={"x": jt.x / 1000.0, "y": jt.y / 1000.0}) for jt in model.joints],
            "joint_loads": [ld.model_copy(update={"mz": ld.mz / 1000.0}) for ld in model.joint_loads],
            "member_udls": [
                udl.model_copy(update={
                    "w_start": udl.w_start * 1000.0,
                    "w_end": udl.w_end * 1000.0 if udl.w_end is not None else None,
                    "x_start": udl.x_start / 1000.0 if udl.x_start is not None else None,
                    "x_end": udl.x_end / 1000.0 if udl.x_end is not None else None,
                })
                for udl in model.member_udls
            ],
            "member_point_loads": [
                pl.model_copy(update={"position": pl.position / 1000.0}) for pl in model.member_point_loads
            ],
        })
        steps.append(
            {
                "label": "Coordinates in metres",
                "expression": r"x, y = x_{mm} / 1000, \quad y_{mm} / 1000",
                "substituted": (
                    f"joints {[(f'{x:g}', f'{y:g}') for x, y in joints_mm]} mm ÷ 1000 → metres; "
                    f"joint couples ÷ 1000 (force_unit·mm → force_unit·m); "
                    f"UDL intensities × 1000 (force_unit/mm → force_unit/m); "
                    f"member-load positions ÷ 1000"
                ),
                "value": round(model.joints[0].x, 3),
                "unit": "m",
                "formula_id": "unit-coords-mm-m",
                "citation": standard_citation,
                "note": "The exam drawing gives the frame in mm; the stiffness solver works in metres — the conversion is shown, not assumed.",
            }
        )

    joints = model.joints
    members = model.members
    jnames = [jt.name for jt in joints]
    jidx = {n: i for i, n in enumerate(jnames)}
    pos = {jt.name: (float(jt.x), float(jt.y)) for jt in joints}
    j = len(joints)
    m = len(members)

    # ── Member geometry + sections ──────────────────────────────────────────
    memgeo: list[tuple[float, float, float, float, float]] = []  # (cx, cy, L, angle_deg)
    sec_rows: list[dict] = []
    for mem in members:
        (x1, y1), (x2, y2) = pos[mem.start], pos[mem.end]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy)
        ang = math.degrees(math.atan2(dy, dx))
        if mem.profile_family is not None and mem.profile_name is not None:
            try:
                A, I_strong, I_weak = _profile_properties(mem.profile_family, mem.profile_name)
            except ValueError as exc:
                return _invalid(str(exc))
            E_gpa = float(mem.E) if mem.E is not None else 200.0
            source = f"Blueprints {mem.profile_family} {mem.profile_name}"
        else:
            A, I_strong, I_weak = float(mem.A), float(mem.I), float(mem.I)  # type: ignore[arg-type]
            E_gpa = float(mem.E)  # type: ignore[arg-type]
            source = "explicit input"
        G_gpa = float(mem.G) if mem.G is not None else E_gpa / (2 * (1 + _NU))
        memgeo.append((dx / L, dy / L, L, ang))
        sec_rows.append(
            {
                "start": mem.start,
                "end": mem.end,
                "E": E_gpa,
                "G": G_gpa,
                "g_supplied": mem.G is not None,
                "A": A,
                "I": I_strong,
                "Iy": I_weak,
                "L": L,
                "source": source,
            }
        )

    # ── 1. Idealisation / indeterminacy ─────────────────────────────────────
    r = sum(2 if jt.support == "pin" else (1 if jt.support == "roller" else (3 if jt.support == "fixed" else 0)) for jt in joints)
    deg_indet = 3 * m + r - 3 * j
    steps.append(
        {
            "label": "Frame idealisation",
            "expression": r"3m + r - 3j",
            "substituted": f"3×{m} + {r} − 3×{j} = {deg_indet}",
            "value": float(deg_indet),
            "unit": None,
            "formula_id": "frame_determinacy",
            "citation": standard_citation,
            "note": (
                f"{j} joints, {m} members, {r} reaction components — degree of indeterminacy "
                f"{deg_indet}. "
                + (f"3m + r − 3j = 0, so the frame is statically determinate — equilibrium alone would solve it, but the stiffness method is used anyway."
                   if deg_indet == 0 else
                   f"3m + r − 3j = {deg_indet} > 0, so the frame is indeterminate to the {deg_indet}{'st' if deg_indet == 1 else 'nd' if deg_indet == 2 else 'rd' if deg_indet == 3 else 'th'} degree — equilibrium alone cannot solve it, which is why the stiffness method is used."
                   if deg_indet > 0 else
                   f"3m + r − 3j = {deg_indet} < 0 — fewer restraints than equilibrium needs, so the frame may be a mechanism; the stiffness solve below is the test.")
                + " The stiffness method solves indeterminate frames, so this is reported, not a gate; only a mechanism is refused."
            ),
        }
    )

    # ── 2. Section properties ───────────────────────────────────────────────
    for row in sec_rows:
        steps.append(
            {
                "label": f"Section {row['start']}–{row['end']}",
                "expression": r"E,\ A,\ I",
                "substituted": (
                    f"E = {row['E']:g} GPa, A = {row['A']:g} m², I = {row['I']:g} m⁴ "
                    f"(L = {row['L']:g} m) — {row['source']}"
                ),
                "value": float(row["I"]),
                "unit": "m⁴",
                "formula_id": "frame_section",
                "citation": (
                    "Blueprints steel profile database — EN 1993 (blue-prints 0.5.1, MIT)"
                    if row["source"].startswith("Blueprints")
                    else standard_citation
                ),
                "note": (
                    "Strong-axis inertia is the in-plane one (PyNite Iz governs in-plane bending "
                    "for beams and columns alike); the section is oriented with its strong axis in "
                    "the frame plane. Out-of-plane buckling is not assessed. "
                    + (f"G = {row['G']:g} GPa was supplied."
                       if row["g_supplied"] else
                       f"G = {row['G']:g} GPa is the default G = E/2(1+ν) with ν = 0.3, not a supplied value.")
                ),
            }
        )

    # ── 3. Build the PyNite model (m, kN) ───────────────────────────────────
    # Member lookup by its two joint names (either order).
    member_index: dict[frozenset, int] = {}
    for _i, _mem in enumerate(members):
        member_index[frozenset((_mem.start, _mem.end))] = _i
    try:
        from Pynite import FEModel3D
    except ImportError as exc:  # pragma: no cover - missing dependency
        return _invalid("the frame solver (PyNite) is not available in this engine build")

    mdl = FEModel3D()
    for jt in joints:
        mdl.add_node(jt.name, float(jt.x), float(jt.y), 0.0)
    # Out-of-plane DOFs (DZ, RX, RY) are restrained at every joint: planar model.
    for jt in joints:
        if jt.support == "pin":
            mdl.def_support(jt.name, True, True, True, True, True, False)
        elif jt.support == "roller":
            ang = math.radians(jt.roller_normal_deg)
            nx, ny = math.cos(ang), math.sin(ang)
            # A roller restrains translation along its normal only (in-plane).
            mdl.def_support(jt.name, abs(nx) > 1e-9, abs(ny) > 1e-9, True, True, True, False)
        elif jt.support == "fixed":
            mdl.def_support(jt.name, True, True, True, True, True, True)
        else:
            mdl.def_support(jt.name, False, False, True, True, True, False)

    for i, row in enumerate(sec_rows):
        mem = members[i]
        mat = f"mat_{i}"
        mdl.add_material(mat, row["E"] * _GPA_TO_KN_M2, row["G"] * _GPA_TO_KN_M2, _NU, 0.0)
        sec = f"sec_{i}"
        # J = 0: torsion is restrained out of plane, so it never enters the planar solution.
        mdl.add_section(sec, row["A"], row["Iy"], row["I"], 0.0)
        mdl.add_member(f"{mem.start}{mem.end}", mem.start, mem.end, mat, sec)

    # Loads (converted to kN / kN·m internally).
    applied_fx = applied_fy = applied_mz = 0.0
    for ld in model.joint_loads:
        fx, fy, mz = float(ld.fx) / kN, float(ld.fy) / kN, float(ld.mz) / kN
        applied_fx += fx
        applied_fy += fy
        applied_mz += mz
        if abs(fx) > _EPS:
            mdl.add_node_load(ld.joint, "FX", fx)
        if abs(fy) > _EPS:
            mdl.add_node_load(ld.joint, "FY", fy)
        if abs(mz) > _EPS:
            mdl.add_node_load(ld.joint, "MZ", mz)
    for udl in model.member_udls:
        a, b = udl.member
        key = f"{a}{b}"
        _, _, L, _ = memgeo[member_index[frozenset((a, b))]]
        w1 = float(udl.w_start) / kN
        w2 = float(udl.w_end) / kN if udl.w_end is not None else w1
        x1 = float(udl.x_start) if udl.x_start is not None else 0.0
        x2 = float(udl.x_end) if udl.x_end is not None else L
        if x2 <= x1 or x2 > L + _EPS:
            return _invalid(f"distributed load on {a}–{b}: the loaded length must lie within the member (0 to {L:g} m)")
        applied_fy += (w1 + w2) / 2 * (x2 - x1) if udl.direction == "Fy" else 0.0
        applied_fx += (w1 + w2) / 2 * (x2 - x1) if udl.direction == "Fx" else 0.0
        mdl.add_member_dist_load(key, udl.direction, w1, w2, x1, x2)
    for pl in model.member_point_loads:
        a, b = pl.member
        key = f"{a}{b}"
        _, _, L, _ = memgeo[member_index[frozenset((a, b))]]
        if not (0.0 <= float(pl.position) <= L + _EPS):
            return _invalid(f"point load on {a}–{b}: position must lie on the member (0 to {L:g} m)")
        mag = float(pl.magnitude) / kN
        if pl.direction == "Fy":
            applied_fy += mag
        else:
            applied_fx += mag
        mdl.add_member_pt_load(key, pl.direction, mag, float(pl.position))

    try:
        mdl.analyze()
    except Exception as exc:
        return _invalid(
            "the frame is a mechanism or is otherwise unstable as defined: "
            f"{exc}. Add restraints or members so the frame can stand."
        )

    # ── 4. Reactions ────────────────────────────────────────────────────────
    reactions: dict[str, dict[str, float]] = {}
    for jt in joints:
        node = mdl.nodes[jt.name]
        rx = _combo_val(getattr(node, "RxnFX", {}) or {})
        ry = _combo_val(getattr(node, "RxnFY", {}) or {})
        rz = _combo_val(getattr(node, "RxnMZ", {}) or {})
        reactions[jt.name] = {"fx": rx, "fy": ry, "mz": rz}

    # ── 5. Equilibrium checks (handcalcs-rendered) ─────────────────────────
    sum_rx = sum(v["fx"] for v in reactions.values())
    sum_ry = sum(v["fy"] for v in reactions.values())
    # Moment about the origin: reactions + applied joint loads + member loads.
    # Member UDL/point-load moments are computed from their resultants below.
    def _moment_about_origin(fx: float, fy: float, x: float, y: float) -> float:
        return x * fy - y * fx

    applied_moment = 0.0
    for ld in model.joint_loads:
        x, y = pos[ld.joint]
        applied_moment += _moment_about_origin(float(ld.fx) / kN, float(ld.fy) / kN, x, y) + float(ld.mz) / kN
    for udl in model.member_udls:
        a, b = udl.member
        (x1, y1), (x2, y2) = pos[a], pos[b]
        _, _, L, _ = memgeo[member_index[frozenset((a, b))]]
        w1 = float(udl.w_start) / kN
        w2 = float(udl.w_end) / kN if udl.w_end is not None else w1
        x1l = float(udl.x_start) if udl.x_start is not None else 0.0
        x2l = float(udl.x_end) if udl.x_end is not None else L
        # Resultant of a trapezoidal load and its centroid along the member.
        length = x2l - x1l
        w_avg = (w1 + w2) / 2
        if abs(w_avg) < _EPS:
            continue
        # Centroid from the load start for a trapezoid.
        if abs(w2 - w1) < _EPS:
            xc = x1l + length / 2
        else:
            xc = x1l + length * (2 * w1 + w2) / (3 * (w1 + w2))
        cx, cy, _, _ = memgeo[member_index[frozenset((a, b))]]
        gx = x1 + cx * xc
        gy = y1 + cy * xc
        if udl.direction == "Fy":
            # The intensity is signed (negative = downward), so the
            # resultant force is w_avg * length as-is.
            applied_moment += _moment_about_origin(0.0, w_avg * length, gx, gy)
        else:
            applied_moment += _moment_about_origin(w_avg * length, 0.0, gx, gy)
    for pl in model.member_point_loads:
        a, b = pl.member
        (x1, y1), _ = pos[a], pos[b]
        cx, cy, _, _ = memgeo[member_index[frozenset((a, b))]]
        gx = x1 + cx * float(pl.position)
        gy = y1 + cy * float(pl.position)
        mag = float(pl.magnitude) / kN
        if pl.direction == "Fy":
            applied_moment += _moment_about_origin(0.0, mag, gx, gy)
        else:
            applied_moment += _moment_about_origin(mag, 0.0, gx, gy)
    reaction_moment = sum(
        _moment_about_origin(v["fx"], v["fy"], *pos[nm]) + v["mz"] for nm, v in reactions.items()
    )
    res_fx = sum_rx + applied_fx
    res_fy = sum_ry + applied_fy
    res_m = reaction_moment + applied_moment

    tol = 1e-6 * max(1.0, abs(sum_rx), abs(sum_ry), abs(applied_fx), abs(applied_fy))
    checks.assert_true("equilibrium_fx", abs(res_fx) <= tol, f"ΣF_x closes to {res_fx:g} kN (tolerance {tol:g})")
    checks.assert_true("equilibrium_fy", abs(res_fy) <= tol, f"ΣF_y closes to {res_fy:g} kN (tolerance {tol:g})")
    tol_m = 1e-6 * max(1.0, abs(reaction_moment), abs(applied_moment))
    checks.assert_true("equilibrium_moment", abs(res_m) <= tol_m, f"ΣM_O closes to {res_m:g} kN·m (tolerance {tol_m:g})")

    # handcalcs rendering of the three equilibrium equations (fallback: plain).
    # Each call renders one equation with the summed reaction and the summed
    # applied load as its two terms.
    try:
        fx_latex = _handcalc_fx(round(sum_rx, 6), round(applied_fx, 6))
    except Exception:
        # Same identifier as the handcalcs rendering (sum_fx), so the step text
        # is identical with or without the dependency.
        fx_latex = f"sum_fx = {sum_rx:g} + {applied_fx:g} = {res_fx:g} kN"
    try:
        fy_latex = _handcalc_fy(round(sum_ry, 6), round(applied_fy, 6))
    except Exception:
        fy_latex = f"sum_fy = {sum_ry:g} + {applied_fy:g} = {res_fy:g} kN"
    try:
        m_latex = _handcalc_moment(round(reaction_moment, 6), round(applied_moment, 6))
    except Exception:
        m_latex = f"sum_m = {reaction_moment:g} + {applied_moment:g} = {res_m:g} kN·m"

    steps.append(
        {
            "label": "Equilibrium — horizontal",
            "expression": r"\sum F_x = 0",
            "substituted": fx_latex,
            "value": float(res_fx),
            "unit": "kN",
            "formula_id": "frame_equilibrium",
            "citation": standard_citation,
            "note": "Reactions minus applied loads; the residual must be zero (handcalcs rendering).",
        }
    )
    steps.append(
        {
            "label": "Equilibrium — vertical",
            "expression": r"\sum F_y = 0",
            "substituted": fy_latex,
            "value": float(res_fy),
            "unit": "kN",
            "formula_id": "frame_equilibrium",
            "citation": standard_citation,
            "note": "Reactions minus applied loads; the residual must be zero (handcalcs rendering).",
        }
    )
    steps.append(
        {
            "label": "Equilibrium — moment about the origin",
            "expression": r"\sum M_O = 0",
            "substituted": m_latex,
            "value": float(res_m),
            "unit": "kN·m",
            "formula_id": "frame_equilibrium",
            "citation": standard_citation,
            "note": "Reaction moments about the origin plus applied-load moments; the residual must be zero (handcalcs rendering).",
        }
    )

    # Reactions step.
    reac_text = "; ".join(
        f"{nm}: Fx {reactions[nm]['fx']:g}, Fy {reactions[nm]['fy']:g}"
        + (f", Mz {reactions[nm]['mz']:g}" if joints[jidx[nm]].support == "fixed" else "")
        for nm in jnames
        if joints[jidx[nm]].support != "free"
    )
    steps.append(
        {
            "label": "Support reactions",
            "expression": r"\mathbf{K\,u = F}",
            "substituted": reac_text or "no supports with reactions",
            "value": float(max((abs(v['fx']) + abs(v['fy']) for v in reactions.values()), default=0.0)),
            "unit": "kN",
            "formula_id": "frame_reactions",
            "citation": standard_citation,
            "note": "Solved by the stiffness method (PyNite): the global stiffness matrix K, joint displacements u and applied loads F satisfy Ku = F; reactions follow from equilibrium at the restrained joints.",
        }
    )

    # ── 6. Member forces + arrays ───────────────────────────────────────────
    n_pts = 25
    member_results: list[dict] = []
    for i, mem in enumerate(members):
        key = f"{mem.start}{mem.end}"
        pm = mdl.members[key]
        cx, cy, L, _ = memgeo[i]
        # PyNite array helpers return (x_array, value_array). axial_array
        # returns N compression +ve, so its sign is flipped to tension +ve;
        # moment_array returns M hogging +ve, so its sign is flipped to
        # sagging +ve.
        x_arr, n_raw = pm.axial_array(n_pts)
        _, v_arr = pm.shear_array("Fy", n_pts)
        _, m_arr = pm.moment_array("Mz", n_pts)
        _, d_arr = pm.deflection_array("dy", n_pts)
        n_arr = [-float(v) for v in n_raw]
        v_list = [float(v) for v in v_arr]
        m_list = [-float(v) for v in m_arr]
        d_list = [float(v) * 1000.0 for v in d_arr]  # m -> mm
        x_list = [float(v) for v in x_arr]
        # End forces.
        n_i, n_j = n_arr[0], n_arr[-1]
        v_i, v_j = v_list[0], v_list[-1]
        m_i, m_j = m_list[0], m_list[-1]
        m_max = max(m_list)
        m_min = min(m_list)
        i_mmax = m_list.index(m_max)
        i_mmin = m_list.index(m_min)
        v_max = max(v_list, key=abs)
        i_vmax = v_list.index(v_max)
        n_max_t = max(n_arr)
        n_max_c = min(n_arr)
        d_max = max(d_list, key=abs)
        i_dmax = d_list.index(d_max)
        member_results.append(
            {
                "start": mem.start,
                "end": mem.end,
                "key": key,
                "L": L,
                "x": x_list,
                "N": [round(v, 3) for v in n_arr],
                "V": [round(v, 3) for v in v_list],
                "M": [round(v, 3) for v in m_list],
                "d": [round(v, 3) for v in d_list],
                "N_i": round(n_i, 3),
                "N_j": round(n_j, 3),
                "V_i": round(v_i, 3),
                "V_j": round(v_j, 3),
                "M_i": round(m_i, 3),
                "M_j": round(m_j, 3),
                "M_max": round(m_max, 3),
                "M_max_x": round(x_list[i_mmax], 3),
                "M_min": round(m_min, 3),
                "M_min_x": round(x_list[i_mmin], 3),
                "V_max": round(v_max, 3),
                "V_max_x": round(x_list[i_vmax], 3),
                "N_max_t": round(n_max_t, 3),
                "N_max_c": round(n_max_c, 3),
                "delta_max": round(d_max, 3),
                "delta_max_x": round(x_list[i_dmax], 3),
            }
        )
        steps.append(
            {
                "label": f"Member {mem.start}–{mem.end} end forces",
                "expression": r"N,\ V,\ M\ \text{at } i \text{ and } j",
                "substituted": (
                    f"i: N = {n_i:g}, V = {v_i:g}, M = {m_i:g} · "
                    f"j: N = {n_j:g}, V = {v_j:g}, M = {m_j:g} "
                    f"(N, V in kN; M in kN·m) — max |M| {max(abs(m_max), abs(m_min)):g} at x = "
                    f"{x_list[i_mmax] if abs(m_max) >= abs(m_min) else x_list[i_mmin]:g} m"
                ),
                "value": float(max(abs(m_max), abs(m_min))),
                "unit": "kN·m",
                "formula_id": "frame_member_forces",
                "citation": standard_citation,
                "note": "End forces from the stiffness solution; axial is tension +ve, moment sagging +ve.",
            }
        )

    # ── 7. Joint displacements ──────────────────────────────────────────────
    displacements: dict[str, dict[str, float]] = {}
    for jt in joints:
        node = mdl.nodes[jt.name]
        displacements[jt.name] = {
            "dx": _combo_val(getattr(node, "DX", {}) or {}) * 1000.0,  # m -> mm
            "dy": _combo_val(getattr(node, "DY", {}) or {}) * 1000.0,
            "rz": _combo_val(getattr(node, "RZ", {}) or {}),
        }

    # ── 8. Results rows ─────────────────────────────────────────────────────
    result_rows: list[dict] = []
    for jt in joints:
        if jt.support == "pin":
            result_rows.append({"key": f"R_{jt.name}x", "symbol": f"R_{jt.name}x", "value": round(reactions[jt.name]["fx"] * kN, 3), "unit": Fu, "classification": "result"})
            result_rows.append({"key": f"R_{jt.name}y", "symbol": f"R_{jt.name}y", "value": round(reactions[jt.name]["fy"] * kN, 3), "unit": Fu, "classification": "result"})
        elif jt.support == "roller":
            ang = math.radians(jt.roller_normal_deg)
            comp = reactions[jt.name]["fx"] * math.cos(ang) + reactions[jt.name]["fy"] * math.sin(ang)
            result_rows.append({"key": f"R_{jt.name}", "symbol": f"R_{jt.name}", "value": round(comp * kN, 3), "unit": Fu, "classification": "result"})
        elif jt.support == "fixed":
            result_rows.append({"key": f"R_{jt.name}x", "symbol": f"R_{jt.name}x", "value": round(reactions[jt.name]["fx"] * kN, 3), "unit": Fu, "classification": "result"})
            result_rows.append({"key": f"R_{jt.name}y", "symbol": f"R_{jt.name}y", "value": round(reactions[jt.name]["fy"] * kN, 3), "unit": Fu, "classification": "result"})
            result_rows.append({"key": f"M_{jt.name}", "symbol": f"M_{jt.name}", "value": round(reactions[jt.name]["mz"] * kN, 3), "unit": Mu, "classification": "result"})

    all_M = [v for mr in member_results for v in mr["M"]]
    all_V = [v for mr in member_results for v in mr["V"]]
    all_N = [v for mr in member_results for v in mr["N"]]
    all_d = [v for mr in member_results for v in mr["d"]]
    M_max = max(all_M)
    M_min = min(all_M)
    V_max = max(all_V, key=abs)
    d_max = max(all_d, key=abs)
    N_max_t = max(all_N)
    N_max_c = min(all_N)
    # Locations of the maxima.
    def _locate_m(target: float) -> tuple[str, float]:
        for mr in member_results:
            if target in mr["M"]:
                return f"{mr['start']}–{mr['end']}", mr["x"][mr["M"].index(target)]
        return ("", 0.0)

    mmax_loc, mmax_x = _locate_m(M_max) if abs(M_max) >= abs(M_min) else _locate_m(M_min)
    mmax_val = M_max if abs(M_max) >= abs(M_min) else M_min

    result_rows.append({"key": "M_max", "symbol": "M_max", "value": round(mmax_val * kN, 3), "unit": Mu, "classification": "result",
                        "description": f"largest bending moment by magnitude (sagging +ve), in member {mmax_loc} at x = {mmax_x:g} m from its start"})
    result_rows.append({"key": "V_max", "symbol": "V_max", "value": round(V_max * kN, 3), "unit": Fu, "classification": "result",
                        "description": "largest shear force by magnitude"})
    # Tension/compression extremes only exist when a member is actually in
    # tension/compression — a frame in pure compression has no tension to report.
    if N_max_t > 1e-9:
        result_rows.append({"key": "N_max_tension", "symbol": "N_max,T", "value": round(N_max_t * kN, 3), "unit": Fu, "classification": "result",
                            "description": "largest tensile axial force (tension +ve)"})
    if N_max_c < -1e-9:
        result_rows.append({"key": "N_max_compression", "symbol": "N_max,C", "value": round(N_max_c * kN, 3), "unit": Fu, "classification": "result",
                            "description": "largest compressive axial force (tension +ve, so this is negative)"})
    result_rows.append({"key": "delta_max", "symbol": "δ_max", "value": round(d_max, 3), "unit": "mm", "classification": "result",
                        "description": "largest joint/member deflection by magnitude"})
    for mr in member_results:
        result_rows.append({"key": f"N_{mr['start']}{mr['end']}", "symbol": f"N_{mr['start']}{mr['end']}", "value": round(max(mr["N"], key=abs) * kN, 3), "unit": Fu, "classification": "result",
                            "description": f"largest axial force by magnitude in member {mr['start']}–{mr['end']} (tension +ve)"})
        result_rows.append({"key": f"V_{mr['start']}{mr['end']}_max", "symbol": f"V_{mr['start']}{mr['end']},max", "value": round(mr["V_max"] * kN, 3), "unit": Fu, "classification": "result"})
        result_rows.append({"key": f"M_{mr['start']}{mr['end']}_max", "symbol": f"M_{mr['start']}{mr['end']},max", "value": round(mr["M_max"] * kN, 3), "unit": Mu, "classification": "result"})
        result_rows.append({"key": f"M_{mr['start']}{mr['end']}_min", "symbol": f"M_{mr['start']}{mr['end']},min", "value": round(mr["M_min"] * kN, 3), "unit": Mu, "classification": "result"})
        result_rows.append({"key": f"delta_{mr['start']}{mr['end']}_max", "symbol": f"δ_{mr['start']}{mr['end']},max", "value": round(mr["delta_max"], 3), "unit": "mm", "classification": "result"})

    parameters = [
        {"symbol": "j", "name": "Joints", "value": str(j), "unit": None, "role": "given"},
        {"symbol": "m", "name": "Members", "value": str(m), "unit": None, "role": "given"},
        {"symbol": "r", "name": "Reaction components", "value": str(r), "unit": None, "role": "given"},
        {"symbol": "3m+r−3j", "name": "Degree of indeterminacy", "value": str(3 * m + r - 3 * j), "unit": None, "role": "derived"},
        *[
            {"symbol": f"R_{nm}", "name": f"Reaction at {nm}", "value": f"({reactions[nm]['fx']:g}, {reactions[nm]['fy']:g})", "unit": Fu, "role": "derived"}
            for nm in jnames
            if joints[jidx[nm]].support != "free"
        ],
    ]

    assumptions = [
        "planar rigid-jointed frame: all joints rigid (no internal hinges), members prismatic, loads in the frame plane",
        "member self-weight neglected unless entered as loads",
        "small displacements — geometry taken as undeformed (first-order / linear elastic analysis)",
        "axial force tension +ve; bending moment sagging +ve; deflection in mm, +ve upward",
        "sections oriented with their strong axis in the frame plane; out-of-plane buckling is not assessed",
        f"degree of indeterminacy {3 * m + r - 3 * j} — solved by the stiffness method, so indeterminacy is not a limitation",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    for step in steps:
        step.setdefault("citation", standard_citation)

    return {
        "status": status,
        "results": result_rows,
        "parameters": parameters,
        "assumptions": assumptions,
        "steps": steps,
        "plots": [
            {
                "kind": "frame_diagram",
                "length_unit": "m",
                "force_unit": Fu,
                "joints": [
                    {
                        "name": jt.name,
                        "x": float(jt.x),
                        "y": float(jt.y),
                        "support": jt.support,
                        "roller_normal_deg": float(jt.roller_normal_deg),
                    }
                    for jt in joints
                ],
                "members": [
                    {
                        "start": mr["start"],
                        "end": mr["end"],
                        "length": round(mr["L"], 3),
                        # Local +y unit vector in global coordinates (-cy, cx):
                        # the tension side is the local -y side when Mz > 0.
                        "ny": [round(-memgeo[_i][1], 6), round(memgeo[_i][0], 6)],
                        "x": mr["x"],
                        "N": mr["N"],
                        "V": mr["V"],
                        "M": mr["M"],
                        "d": mr["d"],
                        "N_i": mr["N_i"],
                        "N_j": mr["N_j"],
                        "V_i": mr["V_i"],
                        "V_j": mr["V_j"],
                        "M_i": mr["M_i"],
                        "M_j": mr["M_j"],
                        "M_max": mr["M_max"],
                        "M_min": mr["M_min"],
                        "V_max": mr["V_max"],
                        "delta_max": mr["delta_max"],
                    }
                    for _i, mr in enumerate(member_results)
                ],
                "loads": [
                    {"joint": ld.joint, "fx": float(ld.fx), "fy": float(ld.fy), "mz": float(ld.mz)}
                    for ld in model.joint_loads
                    if abs(ld.fx) > _EPS or abs(ld.fy) > _EPS or abs(ld.mz) > _EPS
                ],
                "member_loads": [
                    {"member": udl.member, "w_start": float(udl.w_start), "w_end": float(udl.w_end) if udl.w_end is not None else float(udl.w_start),
                     "direction": udl.direction, "x_start": float(udl.x_start) if udl.x_start is not None else 0.0,
                     "x_end": float(udl.x_end) if udl.x_end is not None else None}
                    for udl in model.member_udls
                ]
                + [
                    {"member": pl.member, "magnitude": float(pl.magnitude), "position": float(pl.position), "direction": pl.direction}
                    for pl in model.member_point_loads
                ],
                "reactions": [
                    {"joint": nm, "fx": round(reactions[nm]["fx"], 3), "fy": round(reactions[nm]["fy"], 3), "mz": round(reactions[nm]["mz"], 3)}
                    for nm in reactions
                    if joints[jidx[nm]].support != "free"
                ],
                "displacements": {nm: {"dx": round(v["dx"], 3), "dy": round(v["dy"], 3), "rz": round(v["rz"], 6)} for nm, v in displacements.items()},
                "max_moment": round(mmax_val, 3),
                "max_shear": round(V_max, 3),
                "max_deflection": round(d_max, 3),
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.frame_2d",
            module_version=VERSION,
            formula_id="frame_stiffness",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.frame_2d",
        version=VERSION,
        domain="structural",
        schema=FrameInput,
        fn=run,
        output_keys=["M_max", "V_max", "N_max_tension", "N_max_compression", "delta_max", "reactions", "member_forces", "member_diagrams"],
        formula_ids=[
            "frame_determinacy",
            "frame_section",
            "frame_equilibrium",
            "frame_reactions",
            "frame_member_forces",
            "frame_max_moment",
            "frame_deflection",
            "frame_stiffness",
        ],
    )
)
