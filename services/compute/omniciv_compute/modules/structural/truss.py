"""struct.truss — planar pin-jointed (statically-determinate) truss analysis by the
method of joints, with an optional method-of-sections cross-check.

Given the joints (with coordinates and supports), the members and the joint loads,
this finds **every reaction** and **the axial force in every member** (tension +ve,
compression −ve), for **any** determinate planar truss — Pratt, Warren, Howe, K,
fan, scissor, cantilevered sign gantry, whatever the geometry.

How it works (and why every number is reproducible by hand):

1.  **Determinacy** — count members m, reaction components r and joints j. Only
    m + r = 2j (with r ≥ 3) is solved; a mechanism (m + r < 2j) or a statically
    indeterminate truss (m + r > 2j) is refused *in the schema* with an explanation,
    never guessed. Indeterminate trusses need the members' axial stiffness EA — the
    force/stiffness method, not the method of joints.
2.  **Assemble the 2j joint-equilibrium equations** (ΣF_x = 0, ΣF_y = 0 at every
    joint) in the m member forces + r reactions, and solve the square system with
    numpy. This is exact and needs no hand-picked "starting joint", so it works for
    any topology. A geometrically-unstable layout (singular system despite the count
    balancing) is detected and refused.
3.  **Reactions** are reported from global equilibrium (ΣF_x = ΣF_y = ΣM_O = 0).
4.  **Method-of-joints walkthrough** — the members are then re-derived joint by
    joint in a solvable order (each step a joint with ≤ 2 unknown members, its two
    equilibrium equations giving those forces), exactly as taught, and cross-checked
    against the simultaneous solve.
5.  **Zero-force members** are flagged, and — on request — one member is isolated by
    the **method of sections** (a cut, then ΣM about where the other two cut members
    meet) as an independent check.
6.  An independent all-joints equilibrium re-check must close for status "ok".

Sign & axis conventions: x right +, y up +; a downward load is a negative f_y.
Member force tension +ve (a member in tension pulls its two joints toward each
other). A pin gives two reaction components; a roller one, along its surface
normal (vertical by default). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.derivations import lump_udl_to_joints
from ...core.validation import Checks
from ...schemas.structural.truss import TrussInput

VERSION = "0.1.0"
_EPS = 1e-9


def _num(v: float) -> str:
    """Compact number for substituted strings (drops trailing zeros)."""
    return f"{v:g}"


def _state(force: float, tol: float) -> str:
    if force > tol:
        return "tension"
    if force < -tol:
        return "compression"
    return "zero"


def _tc(force: float, tol: float) -> str:
    s = _state(force, tol)
    return {"tension": "T", "compression": "C", "zero": "0"}[s]


def _invalid(message: str) -> dict:
    return {"status": "validation_error", "errors": [{"msg": message}]}


def run(model: TrussInput, standard_citation: str | None = None) -> dict:
    standard_citation = standard_citation or "Hibbeler — Structural Analysis"
    checks = Checks()
    steps: list[dict] = []
    Lu = model.length_unit
    Fu = model.force_unit

    joints = model.joints
    members = model.members
    jnames = [jt.name for jt in joints]
    jidx = {n: i for i, n in enumerate(jnames)}
    pos = {jt.name: (float(jt.x), float(jt.y)) for jt in joints}
    j = len(joints)
    m = len(members)

    # ── Loads aggregated per joint ──────────────────────────────────────────
    load: dict[str, list[float]] = {n: [0.0, 0.0] for n in jnames}
    for ld in model.loads:
        load[ld.joint][0] += float(ld.fx)
        load[ld.joint][1] += float(ld.fy)
    if model.distributed is not None:
        # H10 — the uniform line load lumped onto the chord joints by
        # tributary length, acting downward (gravity).
        d = model.distributed
        chord_xy = [(name, float(pos[name][0])) for name in d.chord]
        lump = lump_udl_to_joints(chord_xy, float(d.w_kn_m), d.start_m, d.end_m)
        steps.extend(lump["steps"])
        for jl in lump["joint_loads"]:
            load[jl["joint"]][1] -= float(jl["load_kn"])

    # ── Reaction unknowns: pin → (x,y); roller → one along its normal ───────
    reac: list[tuple[str, float, float, str]] = []  # (joint, nx, ny, label)
    for jt in joints:
        if jt.support == "pin":
            reac.append((jt.name, 1.0, 0.0, f"R_{jt.name}x"))
            reac.append((jt.name, 0.0, 1.0, f"R_{jt.name}y"))
        elif jt.support == "roller":
            ang = math.radians(jt.roller_normal_deg)
            nx, ny = math.cos(ang), math.sin(ang)
            nx = 0.0 if abs(nx) < 1e-12 else nx
            ny = 0.0 if abs(ny) < 1e-12 else ny
            reac.append((jt.name, nx, ny, f"R_{jt.name}"))
    r = len(reac)

    # ── Member geometry: unit vector start→end and length ───────────────────
    memgeo: list[tuple[float, float, float]] = []  # (cx, cy, L)
    for mem in members:
        (x1, y1), (x2, y2) = pos[mem.start], pos[mem.end]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy)
        memgeo.append((dx / L, dy / L, L))

    # ── 1. Determinacy ──────────────────────────────────────────────────────
    steps.append(
        {
            "label": "Statical determinacy",
            "expression": r"m + r = 2j",
            "substituted": (
                f"m + r = {m} + {r} = {m + r} = 2·{j} = 2j "
                f"(r = {r} ≥ 3 reaction components). The count permits a determinate solution; "
                "geometric stability is checked separately by the equilibrium-system rank."
            ),
            "value": m + r,
            "unit": None,
            "formula_id": "truss_determinacy",
        }
    )

    # ── 2. Member lengths & direction cosines ───────────────────────────────
    geo_txt = "; ".join(
        f"{mem.start}{mem.end}: L = {L:.3g} {Lu}, θ = {math.degrees(math.atan2(cy, cx)):.1f}°"
        for mem, (cx, cy, L) in zip(members, memgeo)
    )
    steps.append(
        {
            "label": "Member lengths and direction cosines",
            "expression": r"L=\sqrt{\Delta x^{2}+\Delta y^{2}},\quad (\cos\theta,\ \sin\theta)=\left(\tfrac{\Delta x}{L},\ \tfrac{\Delta y}{L}\right)",
            "substituted": geo_txt,
            "value": round(memgeo[0][2], 3),
            "unit": Lu,
            "formula_id": "truss_member_length",
        }
    )

    # ── 3. Assemble & solve the 2j joint-equilibrium equations ──────────────
    # Unknown vector x = [N_1 … N_m, R_1 … R_r]; row pair (2i, 2i+1) = (ΣFx, ΣFy)
    # at joint i. A member in tension pulls each of its joints toward the other.
    n_un = m + r
    A = np.zeros((2 * j, n_un))
    b = np.zeros(2 * j)
    for i, name in enumerate(jnames):
        b[2 * i] = -load[name][0]
        b[2 * i + 1] = -load[name][1]
    for k, mem in enumerate(members):
        cx, cy, _L = memgeo[k]
        i0, i1 = jidx[mem.start], jidx[mem.end]
        A[2 * i0, k] += cx
        A[2 * i0 + 1, k] += cy
        A[2 * i1, k] += -cx
        A[2 * i1 + 1, k] += -cy
    for q, (name, nx, ny, _label) in enumerate(reac):
        col = m + q
        i0 = jidx[name]
        A[2 * i0, col] += nx
        A[2 * i0 + 1, col] += ny

    if A.shape[0] != A.shape[1] or np.linalg.matrix_rank(A) < 2 * j:
        return _invalid(
            "this truss is geometrically unstable: the joint-equilibrium equations are "
            "singular (a mechanism even though m + r = 2j) — check for members meeting "
            "collinearly at an unloaded joint, parallel or concurrent reactions, or an "
            "unbraced panel"
        )
    try:
        x = np.linalg.solve(A, b)
    except np.linalg.LinAlgError:  # pragma: no cover - caught by rank test above
        return _invalid(
            "this truss is geometrically unstable (the equilibrium system could not be solved)"
        )
    Nforce = x[:m]
    Rvals = x[m:]

    scale = max(
        1.0,
        max((abs(load[n][0]) + abs(load[n][1]) for n in jnames), default=0.0),
        max((abs(float(v)) for v in Nforce), default=0.0),
        max((abs(float(v)) for v in Rvals), default=0.0),
    )
    ztol = 1e-6 * scale  # anything below this is numerically zero

    # Reactions resolved to (Fx, Fy) per support joint (for steps + plot).
    reac_by_joint: dict[str, list[float]] = {}
    for q, (name, nx, ny, _label) in enumerate(reac):
        v = float(Rvals[q])
        reac_by_joint.setdefault(name, [0.0, 0.0])
        reac_by_joint[name][0] += v * nx
        reac_by_joint[name][1] += v * ny

    # ── 4. Support reactions from global equilibrium ────────────────────────
    sumFx_app = sum(load[n][0] for n in jnames)
    sumFy_app = sum(load[n][1] for n in jnames)
    O_name = next((jt.name for jt in joints if jt.support == "pin"), None)
    if O_name is None:
        O_name = next(jt.name for jt in joints if jt.support != "free")
    ox, oy = pos[O_name]
    sumM_app = sum(
        (pos[n][0] - ox) * load[n][1] - (pos[n][1] - oy) * load[n][0] for n in jnames
    )
    react_solved = []
    for jt in joints:
        if jt.support == "free":
            continue
        fx, fy = reac_by_joint[jt.name]
        if jt.support == "pin":
            react_solved.append(f"R_{jt.name}x = {fx:.3g}, R_{jt.name}y = {fy:.3g} {Fu}")
        else:
            q = next(i for i, (nm, *_r) in enumerate(reac) if nm == jt.name)
            react_solved.append(
                f"R_{jt.name} = {float(Rvals[q]):.3g} {Fu} (along {jt.roller_normal_deg:g}°)"
            )
    first_reac_val = react_solved and reac_by_joint[
        next(jt.name for jt in joints if jt.support != "free")
    ]
    steps.append(
        {
            "label": "Support reactions (global equilibrium)",
            "expression": r"\sum F_x = 0,\qquad \sum F_y = 0,\qquad \sum M_{O} = 0",
            "substituted": (
                f"applied resultants ΣF_x = {sumFx_app:.3g}, ΣF_y = {sumFy_app:.3g} {Fu}, "
                f"ΣM about {O_name} = {sumM_app:.3g} {Fu}·{Lu}  ⇒  " + "; ".join(react_solved)
            ),
            "value": round(float(first_reac_val[1]) if first_reac_val else 0.0, 3),
            "unit": Fu,
            "formula_id": "truss_reactions",
            "citation": standard_citation,
        }
    )

    # ── 5. Method of joints — solve joint by joint in a valid order ─────────
    jmem: dict[int, list[tuple[int, float, float]]] = {i: [] for i in range(j)}
    for k, mem in enumerate(members):
        cx, cy, _L = memgeo[k]
        jmem[jidx[mem.start]].append((k, cx, cy))   # direction points AWAY from this joint
        jmem[jidx[mem.end]].append((k, -cx, -cy))
    jrx: dict[int, list[tuple[int, float, float]]] = {i: [] for i in range(j)}
    for q, (name, nx, ny, _label) in enumerate(reac):
        jrx[jidx[name]].append((q, nx, ny))

    known: dict[int, float] = {}
    processed: set[int] = set()
    walk: list[tuple[int, list[int], list[tuple[int, float, float]], float, float]] = []
    progressing = True
    while len(known) < m and progressing:
        progressing = False
        for i in range(j):
            if i in processed:
                continue
            unknown = [(k, cx, cy) for (k, cx, cy) in jmem[i] if k not in known]
            if len(unknown) > 2:
                continue
            # Residual from everything already known at this joint.
            sx, sy = load[jnames[i]][0], load[jnames[i]][1]
            for (k, cx, cy) in jmem[i]:
                if k in known:
                    sx += known[k] * cx
                    sy += known[k] * cy
            for (q, nx, ny) in jrx[i]:
                sx += float(Rvals[q]) * nx
                sy += float(Rvals[q]) * ny
            newly: list[int] = []
            if len(unknown) == 2:
                (k1, c1x, c1y), (k2, c2x, c2y) = unknown
                Mj = np.array([[c1x, c2x], [c1y, c2y]])
                if abs(np.linalg.det(Mj)) < 1e-9:
                    continue  # the two unknown members are collinear here — try another joint
                sol = np.linalg.solve(Mj, np.array([-sx, -sy]))
                known[k1], known[k2] = float(sol[0]), float(sol[1])
                newly = [k1, k2]
            elif len(unknown) == 1:
                (k1, c1x, c1y) = unknown[0]
                known[k1] = (-sx / c1x) if abs(c1x) >= abs(c1y) else (-sy / c1y)
                newly = [k1]
            processed.add(i)
            walk.append((i, newly, unknown, sx, sy))
            progressing = True
            break

    # Some determinate topologies do not admit a sequential joint walkthrough.
    # Report the simultaneous equations for any unresolved members.
    stalled = [k for k in range(m) if k not in known]
    max_walk_diff = max((abs(known[k] - float(Nforce[k])) for k in known), default=0.0)
    for k in stalled:
        known[k] = float(Nforce[k])

    if len(stalled) < m:
        checks.assert_true(
            "joints_match_matrix",
            max_walk_diff < max(1e-6, ztol * 10),
            f"{m - len(stalled)} forces independently resolved joint by joint match the simultaneous solution",
        )

    for (i, newly, unknown, sx, sy) in walk:
        name = jnames[i]
        if newly:
            solved_txt = ", ".join(
                f"F_{members[k].start}{members[k].end} = {known[k]:.3g} {Fu} ({_state(known[k], ztol)})"
                for k in newly
            )
            unk_txt = " and ".join(
                f"F_{members[k].start}{members[k].end}·({cx:+.3f}, {cy:+.3f})"
                for (k, cx, cy) in unknown
            )
            steps.append(
                {
                    "label": f"Joint {name} — resolve "
                    + ", ".join(f"{members[k].start}{members[k].end}" for k in newly),
                    "expression": r"\sum F_x=0,\quad \sum F_y=0",
                    "substituted": (
                        f"at {name}: unknown members [{unk_txt}] must balance "
                        f"({-sx:+.3g}, {-sy:+.3g}) {Fu}  ⇒  {solved_txt}"
                    ),
                    "value": round(known[newly[0]], 3),
                    "unit": Fu,
                    "formula_id": "truss_joint_equilibrium",
                }
            )
        else:
            steps.append(
                {
                    "label": f"Joint {name} — equilibrium check",
                    "expression": r"\sum F_x=0,\quad \sum F_y=0",
                    "substituted": (
                        f"at {name} all members known: residual = "
                        f"({sx:.2e}, {sy:.2e}) {Fu} → 0 (closes)"
                    ),
                    "value": round(max(abs(sx), abs(sy)), 6),
                    "unit": Fu,
                    "formula_id": "truss_joint_equilibrium",
                }
            )

    if stalled:
        equations = []
        for row in range(2 * j):
            terms = " + ".join(f"({A[row, k]:.6g}) F_{members[k].start}{members[k].end}"
                               for k in range(m) if A[row, k] != 0)
            rhs = b[row] - float(A[row, m:] @ Rvals)
            equations.append(f"{jnames[row // 2]} {'x' if row % 2 == 0 else 'y'}: {terms or '0'} = {rhs:.6g}")
        steps.append({
            "label": "Simultaneous joint equilibrium (sequential walkthrough stalled)",
            "expression": r"A\,F=b",
            "substituted": "; ".join(equations) + ". Solved together: " + ", ".join(
                f"F_{members[k].start}{members[k].end} = {known[k]:.6g} {Fu}" for k in stalled),
            "formula_id": "truss_method_joints",
            "note": "These members require a simultaneous solution; they were not independently resolved by a sequential joint walkthrough.",
        })

    # ── 6. Zero-force members ───────────────────────────────────────────────
    zfm = [k for k in range(m) if abs(float(Nforce[k])) < max(1e-6, ztol)]
    if zfm:
        names = ", ".join(f"{members[k].start}{members[k].end}" for k in zfm)
        steps.append(
            {
                "label": "Zero-force members",
                "expression": r"\text{unloaded 2-member joint} \Rightarrow \text{both zero};\ \text{unloaded joint, 2 collinear} \Rightarrow \text{3rd zero}",
                "substituted": (
                    f"F ≈ 0 in: {names}. These carry negligible axial force in this load case. "
                    "Other load cases can activate them; this analysis does not verify buckling restraint."
                ),
                "value": len(zfm),
                "unit": None,
                "formula_id": "truss_zero_force",
            }
        )
    else:
        steps.append(
            {
                "label": "Zero-force members",
                "expression": r"\text{unloaded 2-member joint} \Rightarrow \text{both zero};\ \text{unloaded joint, 2 collinear} \Rightarrow \text{3rd zero}",
                "substituted": (
                    "No zero-force members in this load case — every member carries axial force. "
                    "Other load cases can still leave members unloaded."
                ),
                "value": 0,
                "unit": None,
                "formula_id": "truss_zero_force",
            }
        )

    # ── 7. Method of sections (optional cross-check of one member) ──────────
    def _cut_members(side: set[int]) -> list[int]:
        return [
            k
            for k, mem in enumerate(members)
            if (jidx[mem.start] in side) != (jidx[mem.end] in side)
        ]

    def _find_cut(target_k: int):
        xs = sorted({p[0] for p in pos.values()})
        ys = sorted({p[1] for p in pos.values()})
        candidates = []
        for lo, hi in zip(xs, xs[1:]):
            thr = 0.5 * (lo + hi)
            candidates.append(({i for i, n in enumerate(jnames) if pos[n][0] < thr},
                               [{"x": thr, "y": min(ys)}, {"x": thr, "y": max(ys)}]))
        for lo, hi in zip(ys, ys[1:]):
            thr = 0.5 * (lo + hi)
            candidates.append(({i for i, n in enumerate(jnames) if pos[n][1] < thr},
                               [{"x": min(xs), "y": thr}, {"x": max(xs), "y": thr}]))
        found = []
        for side, line in candidates:
            if not side or len(side) == j:
                continue
            cut = _cut_members(side)
            if target_k in cut:
                found.append((side, cut, line))
        return sorted(found, key=lambda item: len(item[1]))

    def _line_intersection(p1, d1, p2, d2):
        Mx = np.array([[d1[0], -d2[0]], [d1[1], -d2[1]]])
        if abs(np.linalg.det(Mx)) < 1e-9:
            return None
        t, _s = np.linalg.solve(Mx, np.array([p2[0] - p1[0], p2[1] - p1[1]]))
        return (p1[0] + t * d1[0], p1[1] + t * d1[1])

    def _solve_section(target_k: int):
        for side, cut, line in _find_cut(target_k):
            solved = _solve_cut(target_k, side, cut)
            if solved is not None:
                solved["line"] = line
                return solved
        return None

    def _solve_cut(target_k: int, side: set[int], cut: list[int]):
        others = [k for k in cut if k != target_k]
        tmem = members[target_k]
        cxt, cyt, _Lt = memgeo[target_k]
        in_start = jidx[tmem.start] in side
        pt = pos[tmem.start] if in_start else pos[tmem.end]
        udir = (cxt, cyt) if in_start else (-cxt, -cyt)  # tension direction on the free body

        def _ext_moment(cx0, cy0):
            tot = 0.0
            for n in jnames:
                if jidx[n] in side:
                    fx, fy = load[n]
                    tot += (pos[n][0] - cx0) * fy - (pos[n][1] - cy0) * fx
                    if n in reac_by_joint:
                        rx, ry = reac_by_joint[n]
                        tot += (pos[n][0] - cx0) * ry - (pos[n][1] - cy0) * rx
            return tot

        # Preferred: 3-member cut → take moments where the other two members meet.
        if len(cut) == 3 and len(others) == 2:
            m1, m2 = others
            O = _line_intersection(
                pos[members[m1].start], (memgeo[m1][0], memgeo[m1][1]),
                pos[members[m2].start], (memgeo[m2][0], memgeo[m2][1]),
            )
            if O is not None:
                coeff = (pt[0] - O[0]) * udir[1] - (pt[1] - O[1]) * udir[0]
                if abs(coeff) > 1e-6:
                    return {"side": side, "cut": cut, "others": others, "method": "moment", "O": O, "N": -_ext_moment(*O) / coeff}
        # Fallback: other cut members parallel → resolve perpendicular to them.
        if others:
            d = (memgeo[others[0]][0], memgeo[others[0]][1])
            if all(abs(memgeo[o][0] * d[1] - memgeo[o][1] * d[0]) < 1e-6 for o in others):
                pxn, pyn = -d[1], d[0]
                fperp = 0.0
                for n in jnames:
                    if jidx[n] in side:
                        fperp += load[n][0] * pxn + load[n][1] * pyn
                        if n in reac_by_joint:
                            fperp += reac_by_joint[n][0] * pxn + reac_by_joint[n][1] * pyn
                denom = udir[0] * pxn + udir[1] * pyn
                if abs(denom) > 1e-6:
                    return {"side": side, "cut": cut, "others": others, "method": "perp", "N": -fperp / denom}
        return None

    do_sections = model.method in ("sections", "both")
    section = None
    if do_sections:
        target_k = None
        if model.section_member is not None:
            a, b = model.section_member
            target_k = next(
                (k for k, mem in enumerate(members) if frozenset((mem.start, mem.end)) == frozenset((a, b))),
                None,
            )
        if target_k is not None:
            section = _solve_section(target_k)
        if section is None and model.section_member is None:
            for k in range(m):
                s = _solve_section(k)
                if s is not None:
                    target_k, section = k, s
                    break
        if section is None:
            target = "–".join(model.section_member) if model.section_member else "any member"
            checks.assert_true("section_available", False,
                f"No supported horizontal/vertical cut could isolate {target}. Joint-equilibrium forces are available; the requested section check was not performed.")
        if section is not None:
            tmem = members[target_k]
            cut_names = ", ".join(f"{members[k].start}{members[k].end}" for k in section["cut"])
            side_names = ", ".join(sorted(jnames[i] for i in section["side"]))
            checks.assert_true(
                "sections_match_joints",
                abs(section["N"] - float(Nforce[target_k])) < max(1e-4, ztol * 10),
                "the method of sections agrees with the method of joints for the cut member",
            )
            if section["method"] == "moment":
                Ox, Oy = section["O"]
                other_names = ", ".join(f"{members[o].start}{members[o].end}" for o in section["others"])
                sub = (
                    f"cut through [{cut_names}]; free body {{{side_names}}}; "
                    f"ΣM about O = ({Ox:.3g}, {Oy:.3g}) {Lu} (where {other_names} intersect) "
                    f"⇒ F_{tmem.start}{tmem.end} = {section['N']:.3g} {Fu} ({_state(section['N'], ztol)})"
                )
            else:
                sub = (
                    f"cut through [{cut_names}]; free body {{{side_names}}}; resolve ⊥ to the "
                    f"parallel chords ⇒ F_{tmem.start}{tmem.end} = {section['N']:.3g} {Fu} "
                    f"({_state(section['N'], ztol)})"
                )
            steps.append(
                {
                    "label": f"Method of sections — member {tmem.start}{tmem.end}",
                    "expression": (r"\sum M_{O}=0" if section["method"] == "moment" else r"\sum F_{\perp}=0"),
                    "substituted": sub,
                    "value": round(section["N"], 3),
                    "unit": Fu,
                    "formula_id": "truss_method_sections",
                    "citation": standard_citation,
                }
            )

    # ── 8. Independent all-joints equilibrium re-check ──────────────────────
    max_res = 0.0
    for i, name in enumerate(jnames):
        rx, ry = load[name][0], load[name][1]
        for (k, cx, cy) in jmem[i]:
            rx += float(Nforce[k]) * cx
            ry += float(Nforce[k]) * cy
        for (q, nx, ny) in jrx[i]:
            rx += float(Rvals[q]) * nx
            ry += float(Rvals[q]) * ny
        max_res = max(max_res, math.hypot(rx, ry))
    gFx = sumFx_app + sum(v[0] for v in reac_by_joint.values())
    gFy = sumFy_app + sum(v[1] for v in reac_by_joint.values())
    gM = sumM_app + sum((pos[n][0] - ox) * v[1] - (pos[n][1] - oy) * v[0]
                        for n, v in reac_by_joint.items())
    checks.assert_true("all_joints_balanced", max_res < max(1e-6, ztol * 10), "every joint is in equilibrium (ΣF_x = ΣF_y = 0)")
    checks.assert_true("global_Fx", abs(gFx) < max(1e-6, ztol * 10), "ΣF_x = 0 for the whole truss")
    checks.assert_true("global_Fy", abs(gFy) < max(1e-6, ztol * 10), "ΣF_y = 0 for the whole truss")
    checks.assert_true("global_M", abs(gM) < max(1e-6, ztol * 10) * max(1.0, max(g[2] for g in memgeo)), "ΣM = 0 for the whole truss")
    steps.append(
        {
            "label": "Equilibrium re-check (independent)",
            "expression": r"\max_i \sqrt{(\textstyle\sum F_x)^2+(\textstyle\sum F_y)^2}\ \to\ 0",
            "substituted": f"largest residual across all {j} joints = {max_res:.2e} {Fu} (→ 0, every joint closes)",
            "value": round(max_res, 6),
            "unit": Fu,
        }
    )

    # ── 9. Results, parameters, plot ────────────────────────────────────────
    result_rows: list[dict] = []
    for jt in joints:
        if jt.support == "free":
            continue
        fx, fy = reac_by_joint[jt.name]
        if jt.support == "pin":
            result_rows.append({"key": f"R_{jt.name}x", "symbol": f"R_{jt.name}x", "value": round(fx, 3), "unit": Fu, "classification": "result"})
            result_rows.append({"key": f"R_{jt.name}y", "symbol": f"R_{jt.name}y", "value": round(fy, 3), "unit": Fu, "classification": "result"})
        else:
            q = next(i for i, (nm, *_r) in enumerate(reac) if nm == jt.name)
            result_rows.append({"key": f"R_{jt.name}", "symbol": f"R_{jt.name}", "value": round(float(Rvals[q]), 3), "unit": Fu, "classification": "result"})

    tensions = [(k, float(Nforce[k])) for k in range(m) if float(Nforce[k]) > ztol]
    compressions = [(k, float(Nforce[k])) for k in range(m) if float(Nforce[k]) < -ztol]
    if tensions:
        kt, vt = max(tensions, key=lambda t: t[1])
        result_rows.append({"key": "F_max_tension", "symbol": f"F_{members[kt].start}{members[kt].end} (max T)", "value": round(vt, 3), "unit": Fu, "classification": "result"})
    if compressions:
        kc, vc = min(compressions, key=lambda t: t[1])
        result_rows.append({"key": "F_max_compression", "symbol": f"F_{members[kc].start}{members[kc].end} (max C)", "value": round(vc, 3), "unit": Fu, "classification": "result"})
    for k, mem in enumerate(members):
        f = float(Nforce[k])
        result_rows.append(
            {"key": f"F_{mem.start}{mem.end}", "symbol": f"F_{mem.start}{mem.end}", "value": round(f, 3), "unit": Fu, "classification": "result"}
        )

    loaded = [ld for ld in model.loads if abs(ld.fx) > _EPS or abs(ld.fy) > _EPS]
    parameters = [
        {"symbol": "j", "name": "Joints", "value": str(j), "unit": None, "role": "given"},
        {"symbol": "m", "name": "Members", "value": str(m), "unit": None, "role": "given"},
        {"symbol": "r", "name": "Reaction components", "value": str(r), "unit": None, "role": "given"},
        {"symbol": "m+r−2j", "name": "Degree of static indeterminacy", "value": str(m + r - 2 * j), "unit": None, "role": "derived"},
        *[
            {"symbol": f"P_{ld.joint}", "name": f"Load at joint {ld.joint}", "value": f"({ld.fx:g}, {ld.fy:g})", "unit": Fu, "role": "given"}
            for ld in loaded
        ],
        *[
            {"symbol": row["symbol"], "name": "Support reaction", "value": f"{row['value']:g}", "unit": Fu, "role": "derived"}
            for row in result_rows
            if row["key"].startswith("R_")
        ],
    ]

    assumptions = [
        "planar pin-jointed truss: frictionless pins, straight two-force members, loads applied only at joints",
        "member self-weight neglected unless entered as equivalent joint loads",
        "tension is +ve (a member pulls its joints together); compression is −ve",
        "small displacements — geometry taken as undeformed (first-order / linear equilibrium)",
        f"statically determinate (m + r = {m + r} = 2j); member forces follow from statics alone",
    ]

    status = "ok" if checks.all_passed else "anomaly"
    for step in steps:
        step.setdefault("citation", standard_citation or "Hibbeler — Structural Analysis")
    return {
        "status": status,
        "results": result_rows,
        "parameters": parameters,
        "assumptions": assumptions,
        "steps": steps,
        "plots": [
            {
                "kind": "truss_diagram",
                "format": "svg",
                "storage_path": None,
                "length_unit": Lu,
                "force_unit": Fu,
                "joints": [
                    {"name": jt.name, "x": float(jt.x), "y": float(jt.y), "support": jt.support, "roller_normal_deg": jt.roller_normal_deg}
                    for jt in joints
                ],
                "members": [
                    {
                        "start": mem.start,
                        "end": mem.end,
                        "force": round(float(Nforce[k]), 3),
                        "state": _state(float(Nforce[k]), ztol),
                        "length": round(memgeo[k][2], 3),
                    }
                    for k, mem in enumerate(members)
                ],
                "loads": [{"joint": ld.joint, "fx": float(ld.fx), "fy": float(ld.fy)} for ld in loaded],
                "reactions": [
                    {"joint": nm, "fx": round(reac_by_joint[nm][0], 3), "fy": round(reac_by_joint[nm][1], 3)}
                    for nm in reac_by_joint
                ],
                "max_force": round(max((abs(float(v)) for v in Nforce), default=0.0), 3),
                "section": (
                    {
                        "cut": [[members[k].start, members[k].end] for k in section["cut"]],
                        "side": sorted(jnames[i] for i in section["side"]),
                        "line": section["line"],
                    }
                    if section
                    else None
                ),
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.truss",
            module_version=VERSION,
            formula_id="truss_method_joints",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="struct.truss",
        version=VERSION,
        domain="structural",
        schema=TrussInput,
        fn=run,
        output_keys=["F_max_tension", "F_max_compression", "reactions", "member_forces", "zero_force_members"],
        formula_ids=[
            "truss_determinacy",
            "truss_member_length",
            "truss_reactions",
            "truss_joint_equilibrium",
            "truss_member_projection",
            "truss_method_joints",
            "truss_method_sections",
            "truss_zero_force",
            "truss_sign_convention",
        ],
    )
)
