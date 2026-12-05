"""`svy.levelling` — differential (spirit) levelling reduction.

Reduces a full level-book run to reduced levels (RLs) by **both** standard
methods and runs every arithmetic check, from any valid sequence of staff
readings, for any number of instrument set-ups and change points.

    rise & fall              between consecutive readings of one set-up
                             diff = r_{i-1} − r_i  (>0 rise, <0 fall)
                             RL_i = RL_{i-1} + rise − fall
    height of collimation    HPC = RL + BS  (one per set-up)
                             RL_i = HPC − (IS or FS)_i

Both reductions give identical reduced levels; they differ only in the check:

    arithmetic check         ΣBS − ΣFS = last RL − first RL           (both)
    rise/fall check          ΣRise − ΣFall = last RL − first RL       (rise & fall)
    collimation check        Σ RL(reduced) = Σ HPC·nᵢ − Σ(IS + FS)     (collimation)

The collimation identity is the one that catches a mis-reduced *intermediate*
sight — the blind spot of ΣBS−ΣFS.

If the run closes on a benchmark of known RL, the **misclosure** is the computed
minus the known closing level; with adjustment the error is distributed (by
chainage when distances are given, else equally per set-up) so the last adjusted
level matches the benchmark. Deterministic and fully transparent — every reduced
level is reproduced in ``steps[]`` (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.validation import Checks
from ...core.units import Q_
from ...schemas.surveying.levelling import LevellingInput

VERSION = "0.2.0"

_TOL = 1e-6


def run(model: LevellingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    u = model.length_unit
    mm_per_unit = float(Q_(1, u).to("mm").magnitude)
    limitations = [
        "Reduction only — collimation error, curvature/refraction and staff corrections are not modelled; apply them to the readings beforehand.",
        "Arithmetic checks establish internal consistency, not the accuracy of field observations.",
        "Adjustment uses distance from the first chainage when all distances are supplied, otherwise equal weights per instrument set-up; neither is a least-squares adjustment.",
    ]
    if model.closing_rl is None:
        limitations.append("Open run: no independent closing benchmark, so field closure accuracy has not been checked.")
    elif model.permissible_mm is None:
        limitations.append("No permissible misclosure supplied: closure acceptance has not been assessed against a project tolerance.")
    st = model.stations
    n = len(st)

    # 0. Classify each station by the column(s) it fills.
    kinds: list[str] = []
    for i, s in enumerate(st):
        if i == 0:
            kinds.append("datum")
        elif i == n - 1:
            kinds.append("FS")
        elif s.intermediate is not None:
            kinds.append("IS")
        else:
            kinds.append("CP")  # change point: FS closes a set-up, BS opens the next

    datum = model.datum_rl
    sum_bs = sum(s.bs for s in st if s.bs is not None)
    sum_fs = sum(s.fs for s in st if s.fs is not None)

    # 1. Rise-and-fall reduction — compare each reading with the previous one of
    #    the same instrument set-up.
    rf_rl = [0.0] * n
    rf_rl[0] = datum
    rises = [0.0] * n
    falls = [0.0] * n
    prev = st[0].bs  # datum backsight opens set-up 1
    for i in range(1, n):
        cur = st[i].intermediate if kinds[i] == "IS" else st[i].fs
        diff = prev - cur  # type: ignore[operator]
        if diff >= 0:
            rises[i] = diff
        else:
            falls[i] = -diff
        rf_rl[i] = rf_rl[i - 1] + diff
        prev = st[i].bs if kinds[i] == "CP" else cur
    total_rise = sum(rises)
    total_fall = sum(falls)
    last_rl = rf_rl[-1]

    # 2. Height-of-collimation reduction — one HPC per set-up.
    col_rl = [0.0] * n
    col_rl[0] = datum
    hpc_used: list[float | None] = [None] * n
    hpc_opened: list[float | None] = [None] * n
    setup_of = [1] * n
    hpc = datum + st[0].bs  # type: ignore[operator]
    hpc_opened[0] = hpc
    cur_setup = 1
    for i in range(1, n):
        setup_of[i] = cur_setup
        reading = st[i].intermediate if kinds[i] == "IS" else st[i].fs
        col_rl[i] = hpc - reading  # type: ignore[operator]
        hpc_used[i] = hpc
        if kinds[i] == "CP":
            hpc = col_rl[i] + st[i].bs  # type: ignore[operator]
            hpc_opened[i] = hpc
            cur_setup += 1
    n_setups = cur_setup

    want_rf = model.method in ("rise_fall", "both")
    want_col = model.method in ("collimation", "both")

    # ---- reduction steps (method-specific) --------------------------------
    if want_rf:
        for i in range(1, n):
            cur = st[i].intermediate if kinds[i] == "IS" else st[i].fs
            rtype = "IS" if kinds[i] == "IS" else "FS"
            diff = rf_rl[i] - rf_rl[i - 1]
            mag = abs(diff)
            word = f"rise {mag:.3f}" if diff > _TOL else (f"fall {mag:.3f}" if diff < -_TOL else "no change")
            sign = "+" if diff >= 0 else "−"
            steps.append(
                {
                    "label": f"{st[i].station} — reduced level (rise & fall)",
                    "expression": r"RL_i = RL_{i-1} + \text{rise} - \text{fall}",
                    "substituted": (
                        f"{prev_label(st, kinds, i)} − {rtype} {cur:g} = {diff:+.3f} ({word}); "
                        f"RL = {rf_rl[i - 1]:.3f} {sign} {mag:.3f} = {rf_rl[i]:.3f} {u}"
                    ),
                    "value": round(rf_rl[i], 4),
                    "unit": u,
                    "formula_id": "lvl_rf",
                    "citation": standard_citation,
                }
            )

    if want_col:
        steps.append(
            {
                "label": f"{st[0].station} — plane of collimation (set-up 1)",
                "expression": r"HPC = RL + BS",
                "substituted": f"HPC = {datum:.3f} + {st[0].bs:g} = {hpc_opened[0]:.3f} {u}",
                "value": round(hpc_opened[0], 4),  # type: ignore[arg-type]
                "unit": u,
                "formula_id": "lvl_hpc",
                "citation": standard_citation,
            }
        )
        for i in range(1, n):
            reading = st[i].intermediate if kinds[i] == "IS" else st[i].fs
            rtype = "IS" if kinds[i] == "IS" else "FS"
            extra = ""
            if kinds[i] == "CP":
                extra = f"; new HPC = {col_rl[i]:.3f} + {st[i].bs:g} = {hpc_opened[i]:.3f} (set-up {setup_of[i] + 1})"
            steps.append(
                {
                    "label": f"{st[i].station} — reduced level (collimation)",
                    "expression": r"RL_i = HPC - (\text{IS or FS})",
                    "substituted": f"RL = {hpc_used[i]:.3f} − {rtype} {reading:g} = {col_rl[i]:.3f} {u}{extra}",
                    "value": round(col_rl[i], 4),
                    "unit": u,
                    "formula_id": "lvl_col",
                    "citation": standard_citation,
                }
            )

    # ---- arithmetic checks -------------------------------------------------
    lhs_arith = sum_bs - sum_fs
    rhs_arith = last_rl - datum
    steps.append(
        {
            "label": "Arithmetic check — ΣBS − ΣFS = last RL − first RL",
            "expression": r"\sum BS - \sum FS = RL_{\text{last}} - RL_{\text{first}}",
            "substituted": (
                f"ΣBS − ΣFS = {sum_bs:.3f} − {sum_fs:.3f} = {lhs_arith:+.3f} {u};  "
                f"last − first = {last_rl:.3f} − {datum:.3f} = {rhs_arith:+.3f} {u}"
            ),
            "value": round(lhs_arith, 4),
            "unit": u,
            "formula_id": "lvl_arith_check",
            "citation": standard_citation,
        }
    )
    checks.assert_true(
        "arithmetic_check",
        abs(lhs_arith - rhs_arith) < _TOL,
        "ΣBS − ΣFS must equal (last RL − first RL)",
    )

    if want_rf:
        lhs_rf = total_rise - total_fall
        steps.append(
            {
                "label": "Rise/fall check — ΣRise − ΣFall = last RL − first RL",
                "expression": r"\sum \text{Rise} - \sum \text{Fall} = RL_{\text{last}} - RL_{\text{first}}",
                "substituted": (
                    f"ΣRise − ΣFall = {total_rise:.3f} − {total_fall:.3f} = {lhs_rf:+.3f} {u};  "
                    f"last − first = {rhs_arith:+.3f} {u}"
                ),
                "value": round(lhs_rf, 4),
                "unit": u,
                "formula_id": "lvl_rf_check",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "rise_fall_check",
            abs(lhs_rf - rhs_arith) < _TOL,
            "ΣRise − ΣFall must equal (last RL − first RL)",
        )

    if want_col:
        reduced_idx = list(range(1, n))  # every point reduced from an HPC
        lhs_col = sum(col_rl[i] for i in reduced_idx)
        sum_hpc = sum(hpc_used[i] for i in reduced_idx)  # type: ignore[misc]
        sum_isfs = sum(
            (st[i].intermediate if kinds[i] == "IS" else st[i].fs) for i in reduced_idx  # type: ignore[misc]
        )
        rhs_col = sum_hpc - sum_isfs
        steps.append(
            {
                "label": "Collimation check — Σ RL(reduced) = Σ HPC·nᵢ − Σ(IS + FS)",
                "expression": r"\sum RL_{\text{reduced}} = \sum HPC\cdot n_i - \sum (IS + FS)",
                "substituted": (
                    f"Σ RL(reduced) = {lhs_col:.3f} {u};  "
                    f"Σ HPC·nᵢ − Σ(IS+FS) = {sum_hpc:.3f} − {sum_isfs:.3f} = {rhs_col:.3f} {u}"
                ),
                "value": round(lhs_col, 4),
                "unit": u,
                "formula_id": "lvl_col_check",
                "citation": standard_citation,
            }
        )
        checks.assert_true(
            "collimation_check",
            abs(lhs_col - rhs_col) < _TOL,
            "Σ RL(reduced points) must equal Σ(HPC·nᵢ) − Σ(IS + FS)",
        )

    if model.method == "both":
        max_gap = max(abs(rf_rl[i] - col_rl[i]) for i in range(n))
        checks.assert_true(
            "methods_agree",
            max_gap < _TOL,
            "rise-and-fall and collimation reductions must give identical reduced levels",
        )

    # ---- misclosure & adjustment ------------------------------------------
    misclosure: float | None = None
    within: bool | None = None
    adjusted: list[float | None] = [None] * n
    if model.closing_rl is not None:
        misclosure = last_rl - model.closing_rl
        steps.append(
            {
                "label": "Misclosure — computed minus known closing level",
                "expression": r"e = RL_{\text{computed}} - RL_{\text{known}}",
                "substituted": (
                    f"e = {last_rl:.3f} − {model.closing_rl:.3f} = {misclosure:+.3f} {u} "
                    f"({misclosure * mm_per_unit:+.1f} mm)"
                ),
                "value": round(misclosure, 4),
                "unit": u,
                "formula_id": "lvl_misclosure",
                "citation": standard_citation,
                "note": (
                    "e = 0 — the run closes exactly on the known benchmark"
                    if abs(misclosure) < _TOL else
                    f"e {'+' if misclosure > 0 else '−'}{abs(misclosure):.3f} {u}: the computed closing level sits "
                    f"{'above' if misclosure > 0 else 'below'} the known benchmark by {abs(misclosure) * mm_per_unit:.1f} mm — "
                    f"the adjustment below removes exactly this much"
                    if model.adjust and within is not False else
                    f"e {'+' if misclosure > 0 else '−'}{abs(misclosure):.3f} {u}: the computed closing level sits "
                    f"{'above' if misclosure > 0 else 'below'} the known benchmark by {abs(misclosure) * mm_per_unit:.1f} mm"
                ),
            }
        )
        if model.permissible_mm is not None:
            within = abs(misclosure) * mm_per_unit <= model.permissible_mm + 1e-7
            checks.assert_true(
                "permissible_misclosure", within,
                f"Closure {abs(misclosure) * mm_per_unit:.3f} mm; specified limit {model.permissible_mm:g} mm. "
                + ("Within tolerance." if within else "Exceeds tolerance: inspect observations and re-level; adjustment withheld."),
            )
            steps.append(
                {
                    "label": "Permissible-misclosure check",
                    "expression": r"|e| \le e_{\text{allow}}",
                    "substituted": (
                        f"|e| = {abs(misclosure) * mm_per_unit:.1f} mm vs allowable {model.permissible_mm:g} mm → "
                        f"{'within tolerance' if within else 'EXCEEDS tolerance'}"
                    ),
                    "value": 1 if within else 0,
                    "unit": "",
                    "formula_id": "lvl_permissible",
                    "citation": standard_citation,
                }
            )

    if model.adjust and within is False:
        limitations.append("Adjustment withheld because the closing error exceeds the specified tolerance. Inspect the book and benchmark, then re-level.")
    if model.adjust and misclosure is not None and within is not False:
        has_dist = all(s.distance is not None for s in st)
        origin_d = st[0].distance if has_dist else 0
        total_d = st[-1].distance - origin_d if has_dist else None
        by_distance = bool(has_dist and total_d and total_d > 0)
        if by_distance:
            for i in range(n):
                corr = -misclosure * ((st[i].distance - origin_d) / total_d)  # type: ignore[operator]
                adjusted[i] = rf_rl[i] + corr
            basis = "proportional to distance from the starting chainage"
        else:
            completed = 0
            for i in range(n):
                if st[i].fs is not None:
                    completed += 1
                corr = -misclosure * (completed / n_setups)
                adjusted[i] = rf_rl[i] + corr
            basis = f"equally over {n_setups} instrument set-ups"
        steps.append(
            {
                "label": f"Adjustment — distribute {-misclosure * mm_per_unit:+.1f} mm ({basis})",
                "expression": r"RL_i' = RL_i - e\cdot w_i,\quad w_0=0,\ w_n=1",
                "substituted": (
                    f"correction totals {-misclosure:+.3f} {u} across the run; "
                    f"adjusted last RL = {adjusted[-1]:.3f} {u} = known {model.closing_rl:.3f} {u}"  # type: ignore[union-attr]
                ),
                "value": round(adjusted[-1], 4),  # type: ignore[arg-type]
                "unit": u,
                "formula_id": "lvl_adjustment",
                "citation": standard_citation,
            }
        )
        for i in range(n):
            weight = ((st[i].distance - origin_d) / total_d) if by_distance else sum(1 for s in st[:i + 1] if s.fs is not None) / n_setups
            weight_text = f"({st[i].distance:g} - {origin_d:g}) / {total_d:g}" if by_distance else f"{sum(1 for s in st[:i + 1] if s.fs is not None)} / {n_setups}"
            steps.append({
                "label": f"{st[i].station} — adjusted reduced level",
                "expression": r"c_i=-e\,w_i,\quad RL_i'=RL_i+c_i",
                "substituted": f"w = {weight_text} = {weight:.8f}; c = -({misclosure:.8f}) × {weight:.8f} = {-misclosure * weight:.8f} {u}; RL' = {rf_rl[i]:.8f} + ({-misclosure * weight:.8f}) = {adjusted[i]:.8f} {u}",
                "value": round(adjusted[i], 4),
                "unit": u,
                "formula_id": "lvl_adjustment",
                "citation": standard_citation,
            })
        checks.assert_true(
            "adjustment_closes",
            abs(adjusted[-1] - model.closing_rl) < _TOL,  # type: ignore[operator]
            "adjusted last reduced level must equal the known closing level",
        )

    # ---- results ----------------------------------------------------------
    results = [
        {"key": "last_rl", "symbol": "RL_n", "value": round(last_rl, 4), "unit": u, "classification": "result"},
    ]
    if misclosure is not None:
        # "misclosure" as a key is shared with svy.traverse_bowditch (a horizontal
        # "linear misclosure"); ship a levelling-specific label so the result panel
        # reads correctly for both.
        results.append({"key": "misclosure", "symbol": "e", "label": "Misclosure (computed − known)", "value": round(misclosure, 4), "unit": u, "classification": "result"})
        results.append({"key": "misclosure_mm", "symbol": "e", "label": "Misclosure", "value": round(misclosure * mm_per_unit, 2), "unit": "mm", "classification": "result"})
    if adjusted[-1] is not None:
        results.append({"key": "adjusted_last_rl", "symbol": "RL_n'", "value": round(adjusted[-1], 4), "unit": u, "classification": "result"})
    results.extend(
        [
            {"key": "total_rise", "symbol": "Σrise", "value": round(total_rise, 4), "unit": u, "classification": "intermediate"},
            {"key": "total_fall", "symbol": "Σfall", "value": round(total_fall, 4), "unit": u, "classification": "intermediate"},
            {"key": "sum_bs", "symbol": "ΣBS", "value": round(sum_bs, 4), "unit": u, "classification": "intermediate"},
            {"key": "sum_fs", "symbol": "ΣFS", "value": round(sum_fs, 4), "unit": u, "classification": "intermediate"},
            {"key": "n_setups", "symbol": "S", "value": n_setups, "unit": "", "classification": "intermediate"},
        ]
    )
    if model.permissible_mm is not None and misclosure is not None:
        results.append(
            {
                "key": "within_permissible",
                "symbol": "≤tol",
                "value": 1 if within else 0,
                "unit": "",
                "classification": "result",
            }
        )

    parameters = [
        {"symbol": "\\text{method}", "name": "Reduction method", "value": model.method, "unit": "", "role": "given"},
        {"symbol": "RL_0", "name": "Datum reduced level", "value": f"{datum:g}", "unit": u, "role": "given"},
        {"symbol": "n", "name": "Number of stations", "value": f"{n}", "unit": "", "role": "given"},
        {"symbol": "S", "name": "Instrument set-ups", "value": f"{n_setups}", "unit": "", "role": "derived"},
        {"symbol": "\\sum BS", "name": "Sum of backsights", "value": f"{sum_bs:.3f}", "unit": u, "role": "derived"},
        {"symbol": "\\sum FS", "name": "Sum of foresights", "value": f"{sum_fs:.3f}", "unit": u, "role": "derived"},
    ]
    if model.closing_rl is not None:
        parameters.append({"symbol": "RL_{\\text{known}}", "name": "Known closing RL", "value": f"{model.closing_rl:g}", "unit": u, "role": "given"})

    # ---- plot: reduced-level profile along the run ------------------------
    has_dist = all(s.distance is not None for s in st)
    points = []
    for i, s in enumerate(st):
        points.append(
            {
                "x": round(s.distance, 4) if has_dist else float(i),  # type: ignore[arg-type]
                "label": s.station,
                "rl": round(rf_rl[i], 4),
                "adjusted_rl": round(adjusted[i], 4) if adjusted[i] is not None else None,
                "kind": kinds[i],
            }
        )
    plot = {
        "kind": "level_profile",
        "format": "svg",
        "storage_path": None,
        "unit": u,
        "x_label": "Chainage" if has_dist else "Station",
        "x_unit": u if has_dist else "",
        "points": points,
        "datum_rl": round(datum, 4),
        "closing_rl": round(model.closing_rl, 4) if model.closing_rl is not None else None,
        "adjusted": adjusted[-1] is not None,
    }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Differential (spirit) levelling: the line of sight is horizontal, so a staff reading is the vertical drop from the line of collimation to the point.",
            "The first station's reduced level (datum) is known — the first backsight is taken on it.",
            "Each instrument set-up runs BS → (IS…) → FS; a change point carries an FS that closes a set-up and a BS that opens the next.",
            "Rise-and-fall and height-of-collimation reduction give identical reduced levels — they differ only in the arithmetic check.",
            "All readings, reduced levels and chainages share one length unit.",
            *(["Open run: no independent closing benchmark; arithmetic agreement does not establish field accuracy."] if model.closing_rl is None else []),
            *(["No closure tolerance supplied: acceptance against a project limit has not been assessed."] if model.closing_rl is not None and model.permissible_mm is None else []),
            *(["Adjustment withheld: closure exceeds the specified tolerance. Inspect observations and benchmark identity, then re-level."] if model.adjust and within is False else []),
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="svy.levelling",
            module_version=VERSION,
            formula_id="lvl_rf",
            standard_citation=standard_citation,
        ),
    }


def prev_label(st, kinds, i: int) -> str:
    """Human label for the reading the station at ``i`` is differenced against
    (the previous reading of the same set-up)."""
    j = i - 1
    if kinds[j] == "datum" or kinds[j] == "CP":
        return f"BS {st[j].bs:g}"
    if kinds[j] == "IS":
        return f"IS {st[j].intermediate:g}"
    return f"FS {st[j].fs:g}"


registry.register(
    registry.Module(
        key="svy.levelling",
        version=VERSION,
        domain="surveying",
        schema=LevellingInput,
        fn=run,
        output_keys=[
            "last_rl",
            "misclosure",
            "misclosure_mm",
            "adjusted_last_rl",
            "total_rise",
            "total_fall",
            "sum_bs",
            "sum_fs",
            "n_setups",
            "within_permissible",
        ],
        formula_ids=[
            "lvl_rf",
            "lvl_hpc",
            "lvl_col",
            "lvl_arith_check",
            "lvl_rf_check",
            "lvl_col_check",
            "lvl_misclosure",
            "lvl_permissible",
            "lvl_adjustment",
        ],
    )
)
