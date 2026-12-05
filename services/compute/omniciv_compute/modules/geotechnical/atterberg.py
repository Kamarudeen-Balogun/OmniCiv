"""geotech.atterberg — Atterberg consistency limits (BS 1377-2 / ASTM D4318).

From Casagrande-cup liquid-limit trials and thread-rolling plastic-limit trials —
each entered as the **raw tin weighings** a bench records, not a water content
reduced by hand — it derives every moisture content itself, then the liquid
limit, plastic limit and plasticity index, and finally classifies the
fine-grained soil on the Casagrande plasticity chart:

    water content:  w   = (m_tw − m_td) / (m_td − m_c) × 100   (each determination)
    flow line:      w   = m · log₁₀(N) + b     (least-squares over the LL trials)
    liquid limit:   w_L = m · log₁₀(25) + b    (water content at 25 blows)
    plastic limit:  w_P = mean(plastic-limit trials)
    plasticity idx: I_P = w_L − w_P
    A-line:         I_P = 0.73 (w_L − 20)       (clay above, silt below)

Deterministic, self-checking and fully transparent: the returned `steps[]` are a
Worked Calculation sufficient to reproduce every number by hand — starting from
the balance readings (docs/GUARDRAILS.md §4). The LLM must never reproduce this
math itself.
"""
from __future__ import annotations

import math

import numpy as np

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.geotechnical.atterberg import AtterbergInput, MoistureSpecimen

VERSION = "0.1.0"
_PCT = "%"


def _classify(ll: float, pi: float) -> tuple[str, str]:
    """USCS fine-grained symbol + plain-language name from the Casagrande chart.

    A-line I_P = 0.73(w_L − 20) separates clays (above) from silts (below); the
    4 ≤ I_P ≤ 7 band above the A-line is the CL-ML transition. w_L = 50 splits
    low- from high-plasticity.
    """
    a_line = 0.73 * (ll - 20.0)
    above_a = pi > a_line
    if ll < 50.0:
        if pi < 4.0 or not above_a:
            return "ML", "silt (low plasticity)"
        if pi <= 7.0:
            return "CL-ML", "silty clay (low-plasticity, transitional)"
        return "CL", "lean clay (low-plasticity clay)"
    return ("CH", "fat clay (high-plasticity clay)") if above_a else ("MH", "elastic silt (high plasticity)")


def _wc_term(s: MoistureSpecimen) -> str:
    """The substituted water-content expression for one moisture determination."""
    return (
        f"({s.tin_wet_mass:g}−{s.tin_dry_mass:g})/({s.tin_dry_mass:g}−{s.tin_mass:g})·100 "
        f"= {s.water_content:.2f}"
    )


def run(model: AtterbergInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []

    # 0. Derive every water content from the raw tin weighings. The operator
    #    supplies balance readings; the engine reduces each to w (%) here, before
    #    any limit is read off. Same gravimetric formula the compaction and other
    #    moisture tests share (BS 1377-2).
    blows = [t.blows for t in model.liquid_limit_trials]
    waters = [t.water_content for t in model.liquid_limit_trials]
    steps.append(
        {
            "label": "Water content of each liquid-limit trial",
            "expression": r"w = \dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\times 100",
            "substituted": "; ".join(_wc_term(t) for t in model.liquid_limit_trials) + " %",
            "value": None,
            "unit": _PCT,
            "formula_id": "water_content_gravimetric",
            "citation": standard_citation,
        }
    )
    checks.assert_true("ll_water_content_positive", all(w > 0 for w in waters), "every LL water content must be > 0")

    # 1. Flow line — least-squares fit of water content against log₁₀(blows).
    #    Cast numpy scalars to native floats so the result is JSON-serialisable
    #    and compares cleanly in tests (np.float64 is neither by default).
    log_n = np.log10(np.array(blows, dtype=float))
    slope, intercept = (float(x) for x in np.polyfit(log_n, np.array(waters), 1))
    steps.append(
        {
            "label": "Flow line (least-squares fit)",
            "expression": r"w = m\,\log_{10} N + b",
            "substituted": f"fit over {len(blows)} trials → slope m = {slope:.4f} %/decade, "
            f"intercept b = {intercept:.4f} %",
            "value": None,
            "unit": None,
            "formula_id": "atterberg_flow_line",
            "citation": standard_citation,
            "note": (f"slope m = {slope:.4f} < 0 — water content falls as blows rise, as the test requires"
                     if slope < 0 else
                     f"slope m = {slope:.4f} ≥ 0 — water content does not fall as blows rise; "
                     "the trials contradict the test, so check the weighings"),
        }
    )
    checks.assert_true("flow_line_descending", slope < 0.0, "water content must fall as blows rise (m < 0)")

    # 2. Liquid limit — water content at 25 blows on the flow line.
    ll = slope * math.log10(25.0) + intercept
    steps.append(
        {
            "label": "Liquid limit (at 25 blows)",
            "expression": r"w_L = m\,\log_{10}(25) + b",
            "substituted": f"w_L = {slope:.4f}·{math.log10(25.0):.5f} + {intercept:.4f} = {ll:.2f} %",
            "value": round(ll, 2),
            "unit": _PCT,
            "formula_id": "atterberg_flow_line",
            "citation": standard_citation,
        }
    )
    checks.in_range("liquid_limit_range", ll, 0.0, 1000.0, "w_L")

    # 3. Plastic limit — derive each thread-rolling water content, then average.
    pl_waters = [s.water_content for s in model.plastic_limit_trials]
    steps.append(
        {
            "label": "Water content of each plastic-limit trial",
            "expression": r"w_{P,i} = \dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\times 100",
            "substituted": "; ".join(_wc_term(s) for s in model.plastic_limit_trials) + " %",
            "value": None,
            "unit": _PCT,
            "formula_id": "water_content_gravimetric",
            "citation": standard_citation,
        }
    )
    checks.assert_true("pl_water_content_positive", all(w > 0 for w in pl_waters), "every PL water content must be > 0")
    pl = float(np.mean(pl_waters))
    steps.append(
        {
            "label": "Plastic limit (mean of trials)",
            "expression": r"w_P = \dfrac{1}{n}\sum w_{P,i}",
            "substituted": "w_P = mean(" + ", ".join(f"{w:.2f}" for w in pl_waters) + f") = {pl:.2f} %",
            "value": round(pl, 2),
            "unit": _PCT,
        }
    )
    checks.non_negative("plastic_limit_non_negative", pl, "w_P")

    # 4. Plasticity index.
    pi = ll - pl
    steps.append(
        {
            "label": "Plasticity index",
            "expression": r"I_P = w_L - w_P",
            "substituted": f"I_P = {ll:.2f} − {pl:.2f} = {pi:.2f} %",
            "value": round(pi, 2),
            "unit": _PCT,
            "formula_id": "plasticity_index",
            "citation": standard_citation,
        }
    )
    checks.assert_true("liquid_ge_plastic", ll >= pl, "w_L ≥ w_P (plasticity index must be ≥ 0)")

    # 5. Flow index (slope magnitude — governs sensitivity of w to blows).
    flow_index = abs(slope)

    # 6. Casagrande classification.
    a_line = 0.73 * (ll - 20.0)
    uscs, uscs_name = _classify(ll, pi)
    above_a = pi > a_line
    if ll < 50.0 and pi < 4.0:
        _class_reason = (f"I_P = {pi:.2f} % < 4 % — below the plasticity floor, so ML whatever the A-line says "
                         f"(I_P is {'above' if above_a else 'below'} the A-line at {a_line:.2f} %)")
    elif ll < 50.0 and not above_a:
        _class_reason = (f"I_P = {pi:.2f} % is below the A-line ({a_line:.2f} %), so silt — "
                         "the A-line, not the plasticity, decides it")
    elif ll < 50.0 and pi <= 7.0:
        _class_reason = (f"I_P = {pi:.2f} % lies in the 4–7 % band above the A-line — "
                         "the CL-ML transition, neither clean clay nor clean silt")
    elif ll < 50.0:
        _class_reason = f"I_P = {pi:.2f} % is above the A-line ({a_line:.2f} %) and above 7 %, so lean clay"
    else:
        _class_reason = (f"I_P = {pi:.2f} % is {'above' if above_a else 'below'} the A-line ({a_line:.2f} %) "
                         f"and w_L ≥ 50, so {'fat clay' if above_a else 'elastic silt'}")
    steps.append(
        {
            "label": "Casagrande classification",
            "expression": r"I_{P,A} = 0.73\,(w_L - 20)",
            "substituted": f"A-line I_P = 0.73·({ll:.2f} − 20) = {a_line:.2f} %  →  "
            f"I_P = {pi:.2f} % is {'above' if pi > a_line else 'below'} the A-line, "
            f"w_L {'<' if ll < 50 else '≥'} 50  →  {uscs} ({uscs_name})",
            "value": None,
            "unit": None,
            "formula_id": "casagrande_classification",
            "citation": standard_citation,
            "note": "classification applies to the fraction passing the 425 µm sieve; " + _class_reason,
        }
    )

    # 7. Liquidity index (optional — needs the in-situ natural water content,
    #    itself derived from an in-situ moisture tin).
    li: float | None = None
    natural_water: float | None = None
    if model.natural_water_specimen is not None:
        natural_water = model.natural_water_specimen.water_content
        steps.append(
            {
                "label": "Natural (in-situ) water content",
                "expression": r"w_n = \dfrac{m_{tw} - m_{td}}{m_{td} - m_c}\times 100",
                "substituted": _wc_term(model.natural_water_specimen) + " %",
                "value": round(natural_water, 2),
                "unit": _PCT,
                "formula_id": "water_content_gravimetric",
                "citation": standard_citation,
            }
        )
        checks.assert_true("natural_water_content_positive", natural_water > 0, "w_n must be > 0")
        if pi > 1e-9:
            li = (natural_water - pl) / pi
            steps.append(
                {
                    "label": "Liquidity index",
                    "expression": r"I_L = \dfrac{w_n - w_P}{I_P}",
                    "substituted": f"I_L = ({natural_water:.2f} − {pl:.2f}) / {pi:.2f} = {li:.2f}",
                    "value": round(li, 2),
                    "unit": "",
                    "formula_id": "liquidity_index",
                    "citation": standard_citation,
                }
            )
        else:
            steps.append(
                {
                    "label": "Liquidity index — NOT computed (I_P ≈ 0)",
                    "expression": r"I_L = \dfrac{w_n - w_P}{I_P}",
                    "substituted": f"I_P = {pi:.2f} % ≈ 0 (w_L ≈ w_P), so I_L = (w_n − w_P)/I_P is undefined "
                    "— no liquidity index is reported",
                    "value": None,
                    "unit": "",
                    "formula_id": "liquidity_index",
                    "citation": standard_citation,
                }
            )

    # Results stay numeric (they persist to a numeric column); the categorical
    # USCS group symbol is carried as a derived parameter + on the plot instead.
    results = [
        {"key": "LL", "symbol": "w_L", "value": round(ll, 2), "unit": _PCT, "classification": "result"},
        {"key": "PL", "symbol": "w_P", "value": round(pl, 2), "unit": _PCT, "classification": "result"},
        {"key": "PI", "symbol": "I_P", "value": round(pi, 2), "unit": _PCT, "classification": "result"},
    ]
    if li is not None:
        results.append({"key": "LI", "symbol": "I_L", "value": round(li, 2), "unit": "", "classification": "result"})

    # Parameters: the balance readings the operator entered (given) and every
    # quantity the engine derived from them (derived) — nothing pre-computed.
    ll_trials = model.liquid_limit_trials
    pl_trials = model.plastic_limit_trials

    def _col(vals: list[float]) -> str:
        return ", ".join(f"{v:g}" for v in vals)

    parameters = [
        {"symbol": "N", "name": "Blows to close the groove (per LL trial)",
         "value": _col(blows), "unit": "blows", "role": "given"},
        {"symbol": "m_c", "name": "Empty moisture tin — LL trials",
         "value": _col([t.tin_mass for t in ll_trials]), "unit": "g", "role": "given"},
        {"symbol": "m_{tw}", "name": "Tin + wet soil — LL trials",
         "value": _col([t.tin_wet_mass for t in ll_trials]), "unit": "g", "role": "given"},
        {"symbol": "m_{td}", "name": "Tin + oven-dry soil — LL trials",
         "value": _col([t.tin_dry_mass for t in ll_trials]), "unit": "g", "role": "given"},
        {"symbol": "m_c", "name": "Empty moisture tin — PL trials",
         "value": _col([s.tin_mass for s in pl_trials]), "unit": "g", "role": "given"},
        {"symbol": "m_{tw}", "name": "Tin + wet soil — PL trials",
         "value": _col([s.tin_wet_mass for s in pl_trials]), "unit": "g", "role": "given"},
        {"symbol": "m_{td}", "name": "Tin + oven-dry soil — PL trials",
         "value": _col([s.tin_dry_mass for s in pl_trials]), "unit": "g", "role": "given"},
        {"symbol": "w", "name": "Water content — LL trials (derived)",
         "value": ", ".join(f"{w:.2f}" for w in waters), "unit": _PCT, "role": "derived"},
        {"symbol": "w_{P,i}", "name": "Water content — PL trials (derived)",
         "value": ", ".join(f"{w:.2f}" for w in pl_waters), "unit": _PCT, "role": "derived"},
        {"symbol": "m", "name": "Flow-line slope (per log-cycle of blows)",
         "value": f"{slope:.3f}", "unit": _PCT, "role": "derived"},
        {"symbol": "I_F", "name": "Flow index, |m|",
         "value": f"{flow_index:.3f}", "unit": _PCT, "role": "derived"},
        {"symbol": "w_L", "name": "Liquid limit", "value": f"{ll:.2f}", "unit": _PCT, "role": "derived"},
        {"symbol": "w_P", "name": "Plastic limit", "value": f"{pl:.2f}", "unit": _PCT, "role": "derived"},
        {"symbol": "I_P", "name": "Plasticity index", "value": f"{pi:.2f}", "unit": _PCT, "role": "derived"},
        {"symbol": "USCS", "name": "Casagrande group symbol", "value": f"{uscs} — {uscs_name}", "unit": "", "role": "derived"},
    ]
    if model.natural_water_specimen is not None:
        ns = model.natural_water_specimen
        parameters.insert(7, {"symbol": "m_{c},m_{tw},m_{td}", "name": "In-situ moisture tin (empty, +wet, +dry)",
                              "value": f"{ns.tin_mass:g}, {ns.tin_wet_mass:g}, {ns.tin_dry_mass:g}", "unit": "g", "role": "given"})
        if natural_water is not None:
            parameters.insert(11, {"symbol": "w_n", "name": "Natural (in-situ) water content (derived)",
                                   "value": f"{natural_water:.2f}", "unit": _PCT, "role": "derived"})

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": [
            "Casagrande-cup liquid limit; 3 mm thread-rolling plastic limit",
            "water content by oven-drying (BS 1377-2) from the tin weighings",
            "fraction passing the 425 µm sieve",
            "linear flow line in w–log₁₀(N) space",
        ],
        "steps": steps,
        "plots": [
            {
                "kind": "plasticity_chart",
                "format": "svg",
                "storage_path": None,  # TODO: render with matplotlib in implementation
                "unit": _PCT,
                "point": {"ll": round(ll, 2), "pi": round(pi, 2)},
                "classification": uscs,
                "description": uscs_name,
                # A-line I_P = 0.73(w_L−20); U-line I_P = 0.9(w_L−8) — coefficients
                # passed so the renderer draws the reference lines itself.
                "a_line": {"slope": 0.73, "ll0": 20.0},
                "u_line": {"slope": 0.9, "ll0": 8.0},
                "flow": {
                    "points": [{"blows": b, "water": round(w, 2)} for b, w in zip(blows, waters)],
                    "fit": {"slope": slope, "intercept": intercept},
                    "ll": round(ll, 2),
                },
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.atterberg",
            module_version=VERSION,
            formula_id="atterberg_flow_line",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.atterberg",
        version=VERSION,
        domain="geotechnical",
        schema=AtterbergInput,
        fn=run,
        output_keys=["LL", "PL", "PI", "LI"],
        formula_ids=[
            "water_content_gravimetric",
            "atterberg_flow_line",
            "plasticity_index",
            "casagrande_classification",
            "liquidity_index",
        ],
    )
)
