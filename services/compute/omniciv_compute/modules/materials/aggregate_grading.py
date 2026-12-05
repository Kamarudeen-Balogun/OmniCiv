"""mat.aggregate_grading — sieve analysis of an aggregate sample
(ASTM C136 / BS EN 933-1), with the fineness modulus and a check against a
user-supplied grading envelope.

From the dry mass retained on each sieve of a nested stack (plus the pan)
it builds the grading curve and the fineness modulus:

    total dry mass:     M = Σ mᵢ + m_pan
    percent passing:    Pⱼ = 100·(M − Σ_{i≤j} mᵢ) / M        (cumulative from the top)
    fineness modulus:   FM = Σ Cᵢ / 100,  Cᵢ = cumulative % retained on
                        each sieve of the standard FM series

The FM series is the doubling series 150 µm, 300 µm, 600 µm, 1.18 mm,
2.36 mm, 4.75 mm, 9.5 mm, 19.0 mm, 37.5 mm, 75 mm (and larger, doubling).
A supplied sieve within 2% of a standard size counts as that size
(38.1 mm counts as 37.5 mm). Only FM-series sieves enter the sum.

This is genuinely different from geotech.particle_size, which sieves a
SOIL: it reads D10/D30/D60 off the curve and classifies the soil
(Cu/Cc, USCS symbol, gravel/sand/fines split for a soil). An aggregate
grading is judged differently — against a specified envelope (the percent
passing at each sieve must sit between the specified minimum and maximum)
and by its fineness modulus — and a soil's Cu/Cc verdict says nothing
about whether a concrete aggregate meets its specification. The two
modules share the percent-passing arithmetic and the grading-curve plot,
and nothing else.

The envelope is user-supplied (see the schema): no standard's grading
table is baked in. For a FINE aggregate the FM is checked against the
ASTM C33 window 2.3–3.1; for a coarse aggregate no FM window is asserted
unless the user supplies fm_min / fm_max.

Deterministic, self-checking and fully transparent — the returned `steps[]`
are a Worked Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import length_to_mm
from ...core.validation import Checks
from ...schemas.materials.aggregate_grading import AggregateGradingInput, AggregateSieveReading, EnvelopeBand

VERSION = "0.1.0"
_PCT = "%"
_MM = "mm"

# Standard fineness-modulus series (mm), doubling from 150 µm.
_FM_SERIES = [0.15, 0.30, 0.60, 1.18, 2.36, 4.75, 9.5, 19.0, 37.5, 75.0]


def _fm_size(size_mm: float) -> float | None:
    """The standard FM-series size a supplied sieve counts as, or None.

    Exact match, or within 2% (so a 38.1 mm / 1½ in sieve counts as
    37.5 mm). A sieve larger than 75 mm counts as the next doubling size
    (150, 300, …) only if it matches one within 2%."""
    for std in _FM_SERIES:
        if abs(size_mm - std) / std <= 0.02:
            return std
    # Larger doubling sizes above 75 mm.
    s = 150.0
    while s <= 1200.0:
        if abs(size_mm - s) / s <= 0.02:
            return s
        s *= 2.0
    return None


def _fail(model, steps, checks, limitations, standard_citation):
    """Honest failure: no fabricated number. The reason is shown in the steps
    and stated as a limitation, with the checks accumulated so far preserved."""
    return {
        "status": "anomaly",
        "results": [],
        "parameters": [],
        "assumptions": [
            "single dry sieving run; no loss of material during sieving",
            "the grading envelope, where supplied, is the job specification quoted by the user — no standard grading table is baked into this module",
            "fineness modulus from the standard doubling sieve series (150 µm–75 mm); only sieves of that series enter the sum",
        ],
        "limitations": limitations,
        "steps": steps,
        "plots": [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.aggregate_grading",
            module_version=VERSION,
            formula_id="agg_percent_passing",
            standard_citation=standard_citation,
        ),
    }


def run(model: AggregateGradingInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    # H13 — sieve apertures in the units the exam gave them, converted
    # explicitly to the module's canonical mm (stack and envelope alike).
    sieve_alt = model.sieve_unit == "m"
    if sieve_alt:
        converted = []
        notes = []
        for s in model.sieves:
            v, note = length_to_mm(s.size_mm, "m")
            converted.append(AggregateSieveReading(size_mm=v, mass_retained_g=s.mass_retained_g))
            notes.append(note)
        _conv: dict = {"sieves": converted}
        if model.envelope is not None:
            _conv["envelope"] = [
                EnvelopeBand(size_mm=length_to_mm(b.size_mm, "m")[0],
                             min_passing_pct=b.min_passing_pct, max_passing_pct=b.max_passing_pct)
                for b in model.envelope
            ]
        model = model.model_copy(update=_conv)
        steps.append(
            {
                "label": "Sieve apertures in millimetres",
                "expression": r"d = d_{m} \times 1000",
                "substituted": "; ".join(notes),
                "value": round(converted[0].size_mm, 3),
                "unit": "mm",
                "formula_id": "unit-length-m-mm",
                "citation": standard_citation,
                "note": "The exam states the sieve apertures in m; the grading works in mm — the conversion is shown, not assumed.",
            }
        )

    # Sort the stack coarse → fine (descending aperture); the pan sits below all.
    sieves = sorted(model.sieves, key=lambda s: s.size_mm, reverse=True)
    sizes = [s.size_mm for s in sieves]
    retained = [s.mass_retained_g for s in sieves]
    pan = model.pan_mass_g

    # 1. Total dry mass = everything retained on the sieves plus the pan.
    total = float(sum(retained) + pan)
    steps.append(
        {
            "label": "Total dry mass of the sample",
            "expression": r"M = \sum m_i + m_{pan}",
            "substituted": " + ".join(f"{m:g}" for m in retained)
            + (f" + {pan:g}" if pan else "")
            + f" = {total:g} g",
            "value": round(total, 4),
            "unit": "g",
            "formula_id": "agg_total_mass",
            "citation": standard_citation,
        }
    )
    checks.assert_true("total_mass_positive", total > 0.0, "total dry mass must be > 0")
    if total <= 0.0:
        limitations.append("no material in the sample — every retained mass and the pan are zero")
        return _fail(model, steps, checks, limitations, standard_citation)

    # 2. Cumulative mass retained and percent passing at each aperture.
    cum = []
    running = 0.0
    for m in retained:
        running += m
        cum.append(running)
    passing = [100.0 * (total - c) / total for c in cum]
    cum_ret_pct = [100.0 * c / total for c in cum]
    steps.append(
        {
            "label": "Percent passing each sieve",
            "expression": r"P_j = 100\,\dfrac{M - \sum_{i \le j} m_i}{M}",
            "substituted": "; ".join(
                f"{sz:g} mm: 100·({total:g}−{c:g})/{total:g} = {p:.2f}%"
                for sz, c, p in zip(sizes, cum, passing)
            ),
            "value": None,
            "unit": None,
            "formula_id": "agg_percent_passing",
            "citation": standard_citation,
        }
    )
    checks.in_range("passing_bounded", max(passing), 0.0, 100.0, "percent passing")
    checks.assert_true(
        "passing_monotonic",
        all(passing[i] >= passing[i + 1] - 1e-9 for i in range(len(passing) - 1)),
        "percent passing must decrease as the aperture decreases",
    )

    # 3. Fineness modulus — cumulative % retained on the FM-series sieves only.
    fm_terms: list[tuple[float, float]] = []  # (standard size, cumulative % retained)
    for sz, cr in zip(sizes, cum_ret_pct):
        std = _fm_size(sz)
        if std is not None:
            fm_terms.append((std, cr))
    fm: float | None = None
    if fm_terms:
        fm = sum(cr for _, cr in fm_terms) / 100.0
        _fm_no_window = model.aggregate_type != "fine" and model.fm_min is None and model.fm_max is None
        steps.append(
            {
                "label": "Fineness modulus",
                "expression": r"FM = \dfrac{1}{100}\sum C_i",
                "substituted": (
                    " + ".join(f"{cr:.2f}" for _, cr in fm_terms)
                    + f" (cumulative % retained on "
                    + ", ".join(f"{std:g} mm" for std, _ in fm_terms)
                    + f") / 100 = {fm:.2f}"
                ),
                "value": round(fm, 2),
                "unit": "",
                "formula_id": "agg_fineness_modulus",
                "citation": standard_citation,
                "note": (
                    f"{len(fm_terms)} FM-series sieves enter the sum; any sieve outside the "
                    "standard doubling series does not count. Coarse aggregate with no "
                    "user-supplied FM limits — the FM is reported, not judged against a window."
                    if _fm_no_window
                    else f"{len(fm_terms)} FM-series sieves enter the sum; any sieve outside "
                    "the standard doubling series does not count."
                ),
            }
        )
    else:
        limitations.append(
            "fineness modulus not computed — no sieve of the standard FM series "
            "(150 µm, 300 µm, 600 µm, 1.18, 2.36, 4.75, 9.5, 19.0, 37.5, 75 mm) "
            "is in the stack"
        )
        steps.append(
            {
                "label": "Fineness modulus",
                "expression": r"FM = \dfrac{1}{100}\sum C_i",
                "substituted": "not computed — no FM-series sieve in the stack",
                "value": None,
                "unit": None,
                "formula_id": "agg_fineness_modulus",
                "citation": standard_citation,
            }
        )

    # 4. FM acceptance — ASTM C33 window for fine aggregate; user-supplied
    #    limits for coarse aggregate.
    if fm is not None:
        if model.aggregate_type == "fine":
            lo, hi, label = 2.3, 3.1, "ASTM C33 (fine aggregate: 2.3–3.1)"
            checks.assert_true(
                "fm_astm_c33",
                lo <= fm <= hi,
                f"fineness modulus FM = {fm:.2f} must lie in the ASTM C33 fine-aggregate window {lo}–{hi}",
            )
            steps.append(
                {
                    "label": "Fineness modulus against the ASTM C33 window (fine aggregate)",
                    "expression": r"2.3 \le FM \le 3.1",
                    "substituted": (
                        f"2.3 ≤ FM = {fm:.2f} ≤ 3.1 → within the window, so the fine aggregate passes"
                        if lo <= fm <= hi
                        else f"FM = {fm:.2f} lies outside 2.3–3.1 → the fine aggregate FAILS the ASTM C33 window"
                    ),
                    "value": round(fm, 2),
                    "unit": "",
                    "formula_id": "agg_fineness_modulus",
                    "citation": standard_citation,
                }
            )
        elif model.fm_min is not None or model.fm_max is not None:
            lo = model.fm_min if model.fm_min is not None else 0.0
            hi = model.fm_max if model.fm_max is not None else 10.0
            checks.assert_true(
                "fm_specified_range",
                lo <= fm <= hi,
                f"fineness modulus FM = {fm:.2f} must lie in the specified range {lo}–{hi}",
            )
            steps.append(
                {
                    "label": "Fineness modulus against the specified range",
                    "expression": r"FM_{min} \le FM \le FM_{max}",
                    "substituted": (
                        f"{lo} ≤ FM = {fm:.2f} ≤ {hi} → within the specified range, so the aggregate passes"
                        if lo <= fm <= hi
                        else f"FM = {fm:.2f} lies outside the specified {lo}–{hi} range → FAILS the specified range"
                    ),
                    "value": round(fm, 2),
                    "unit": "",
                    "formula_id": "agg_fineness_modulus",
                    "citation": standard_citation,
                }
            )

    # 5. Envelope check — each named sieve's percent passing against the
    #    user-supplied band. Envelope entries for apertures not in the stack
    #    are ignored, and said so.
    passing_by_size = {sz: p for sz, p in zip(sizes, passing)}
    envelope_margin: float | None = None
    envelope_verdict = "no envelope supplied — grading judged by FM only"
    if model.envelope:
        margins: list[float] = []
        unmatched: list[float] = []
        per_sieve: list[str] = []
        for band in model.envelope:
            match = next((sz for sz in sizes if abs(sz - band.size_mm) < 1e-9), None)
            if match is None:
                unmatched.append(band.size_mm)
                continue
            p = passing_by_size[match]
            margin = min(p - band.min_passing_pct, band.max_passing_pct - p)
            margins.append(margin)
            ok = margin >= 0
            checks.assert_true(
                f"envelope_{band.size_mm:g}mm",
                ok,
                f"percent passing at {band.size_mm:g} mm ({p:.1f}%) must lie in {band.min_passing_pct:g}–{band.max_passing_pct:g}%",
            )
            per_sieve.append(
                f"{band.size_mm:g} mm: {p:.1f}% vs {band.min_passing_pct:g}–{band.max_passing_pct:g}% → {'OK' if ok else 'OUT'}"
            )
        if margins:
            envelope_margin = min(margins)
            envelope_verdict = (
                "within the specified envelope at every checked sieve"
                if envelope_margin >= 0
                else f"outside the specified envelope (worst margin {envelope_margin:.1f} percentage points)"
            )
        if unmatched:
            limitations.append(
                "envelope bands for apertures not in the sieve stack were not checked: "
                + ", ".join(f"{s:g} mm" for s in unmatched)
            )
        steps.append(
            {
                "label": "Grading against the specified envelope",
                "expression": r"P_{min} \le P \le P_{max}\quad \text{at each specified sieve}",
                "substituted": "; ".join(per_sieve) if per_sieve else "no envelope band matched a sieve in the stack",
                "value": round(envelope_margin, 2) if envelope_margin is not None else None,
                "unit": _PCT,
                "formula_id": "agg_envelope",
                "citation": standard_citation,
                "note": (
                    f"worst margin {envelope_margin:.1f} percentage points ≥ 0, so the grading is "
                    "within the specified envelope at every checked sieve"
                    if envelope_margin is not None and envelope_margin >= 0
                    else (
                        f"worst margin {envelope_margin:.1f} percentage points < 0, so the grading is "
                        "OUTSIDE the specified envelope at the worst sieve"
                        if envelope_margin is not None
                        else "no envelope band matched a sieve in the stack, so the envelope was "
                        "not checked at all"
                    )
                )
                + (
                    f" — envelope bands for apertures not in the stack were not checked: "
                    + ", ".join(f"{s:g} mm" for s in unmatched)
                    if unmatched
                    else ""
                ),
            }
        )
        checks.assert_true(
            "envelope_within",
            envelope_margin is not None and envelope_margin >= 0,
            envelope_verdict,
        )

    # 6. Coarse / sand / fines split at the standard boundaries, for the
    #    grading-curve plot (same boundaries as the soil grading curve, so
    #    the existing renderer draws it unchanged).
    order = sorted(range(len(sizes)), key=lambda i: sizes[i])
    sizes_asc = [sizes[i] for i in order]
    passing_asc = [passing[i] for i in order]

    def passing_at(size_mm: float) -> float:
        """Percent passing at an arbitrary aperture (log-linear; clamped to
        the measured range at the ends)."""
        import numpy as np

        return float(
            np.interp(
                math.log10(size_mm),
                [math.log10(s) for s in sizes_asc],
                passing_asc,
            )
        )

    p_fines = passing_at(0.063)
    p_sg = passing_at(2.0)
    gravel = max(0.0, 100.0 - p_sg)
    sand = max(0.0, p_sg - p_fines)
    fines = max(0.0, p_fines)
    steps.append(
        {
            "label": "Coarse / sand / fines split (for the grading curve)",
            "expression": r"\text{coarse}=100-P(2),\; \text{sand}=P(2)-P(0.063),\; \text{fines}=P(0.063)",
            "substituted": (
                f"coarse = 100 − {p_sg:.1f} = {gravel:.1f}%; "
                f"sand = {p_sg:.1f} − {p_fines:.1f} = {sand:.1f}%; "
                f"fines = {fines:.1f}%"
            ),
            "value": None,
            "unit": None,
            "formula_id": "agg_fractions",
            "citation": standard_citation,
        }
    )

    results = [
        {"key": "total_mass", "symbol": "M", "value": round(total, 2), "unit": "g", "classification": "result"},
        {"key": "FM", "symbol": "FM", "value": round(fm, 2) if fm is not None else None, "unit": "", "classification": "result"},
        {
            "key": "envelope_margin",
            "symbol": "m",
            "value": round(envelope_margin, 2) if envelope_margin is not None else None,
            "unit": _PCT,
            "classification": "result",
        },
    ]

    parameters = [
        {"symbol": "type", "name": "Aggregate type", "value": model.aggregate_type, "unit": "", "role": "given"},
        {"symbol": "s", "name": "Sieve apertures (coarse→fine)", "value": ", ".join(f"{s:g}" for s in sizes), "unit": _MM, "role": "derived" if sieve_alt else "given"},
        {"symbol": "m", "name": "Mass retained (per sieve)", "value": ", ".join(f"{m:g}" for m in retained), "unit": "g", "role": "given"},
        {"symbol": "m_{pan}", "name": "Mass in pan (finer than finest sieve)", "value": f"{pan:g}", "unit": "g", "role": "given"},
        {"symbol": "M", "name": "Total dry mass", "value": f"{total:g}", "unit": "g", "role": "derived"},
        {"symbol": "P", "name": "Percent passing (per sieve, derived)", "value": ", ".join(f"{p:.1f}" for p in passing), "unit": _PCT, "role": "derived"},
        {"symbol": "C", "name": "Cumulative percent retained (per sieve, derived)", "value": ", ".join(f"{c:.1f}" for c in cum_ret_pct), "unit": _PCT, "role": "derived"},
        {"symbol": "FM", "name": "Fineness modulus", "value": f"{fm:.2f}" if fm is not None else "—", "unit": "", "role": "derived"},
        {"symbol": "envelope", "name": "Grading verdict", "value": envelope_verdict, "unit": "", "role": "derived"},
    ]

    assumptions = [
        "single dry sieving run; no loss of material during sieving",
        "the grading envelope, where supplied, is the job specification quoted by the user — no standard grading table is baked into this module",
        "fineness modulus from the standard doubling sieve series (150 µm, 300 µm, 600 µm, 1.18, 2.36, 4.75, 9.5, 19.0, 37.5, 75 mm); only sieves of that series enter the sum",
        "for a fine aggregate the FM is judged against the ASTM C33 window 2.3–3.1; for a coarse aggregate no FM window is asserted unless the user supplies one",
        "the coarse/sand/fines split is read at the 2.0 mm and 0.063 mm boundaries, for the grading curve only",
    ]
    limitations.extend(
        [
            "the fineness modulus is a single index — two different gradings can share an FM, so the envelope check (not the FM) is the acceptance test",
            "no washing / fines-content (material passing 75 µm) determination — that needs a washed sieve analysis",
        ]
    )

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "grading_curve",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _MM,
                # Ascending by size for a left→right semi-log plot.
                "points": [
                    {"size": round(float(s), 5), "passing": round(float(p), 2)}
                    for s, p in zip(sizes_asc, passing_asc)
                ],
                "d_values": {"d10": None, "d30": None, "d60": None},
                "fractions": {"gravel": round(gravel, 1), "sand": round(sand, 1), "fines": round(fines, 1)},
                "boundaries": {"fines": 0.063, "sand_gravel": 2.0},
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="mat.aggregate_grading",
            module_version=VERSION,
            formula_id="agg_fineness_modulus",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="mat.aggregate_grading",
        version=VERSION,
        domain="materials",
        schema=AggregateGradingInput,
        fn=run,
        output_keys=["total_mass", "FM", "envelope_margin"],
        formula_ids=[
            "agg_total_mass",
            "agg_percent_passing",
            "agg_fineness_modulus",
            "agg_envelope",
            "agg_fractions",
        ],
    )
)
