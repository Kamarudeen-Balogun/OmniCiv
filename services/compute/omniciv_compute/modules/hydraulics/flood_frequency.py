"""hyd.flood_frequency — design flood from a record of annual maxima by
the Gumbel distribution, fitted by the method of moments (Chow,
Maidment & Mays, *Applied Hydrology*).

Method
------
The Gumbel distribution is the standard fit for annual maxima. Its
parameters come from the record's mean and standard deviation, and the
T-year flood is the quantile at the reduced variate for T:

    β   = s · √6 / π                       (scale)
    u   = Q̄ − 0.5772 · β                   (location; 0.5772 is the
                                            Euler–Mascheroni constant)
    y_T = −ln(−ln(1 − 1/T))                (reduced variate)
    Q_T = u + β · y_T                      (T-year flood)

Rounding never happens mid-chain (docs/GUARDRAILS.md §4): β, u and y_T
are carried unrounded through the quantile and rounded only for
display, so the worked storm's Q₁₀₀ comes out at 82.6 m³/s, as the
hand calculation states.

Codes
-----
* **Chow — Applied Hydrology** — the governing textbook reference for
  the Gumbel fit by moments and the frequency-factor form. No clause,
  edition or page number is cited: this is a method-level first
  principle, not a code-specific path, so the module carries no ``code``
  field.
* Left out and flagged: Log-Pearson III (no engine module); the record
  length is used only for the short-record limitation, not for a
  confidence interval — no sampling-uncertainty arithmetic is
  reproduced here.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.validation import Checks
from ...schemas.hydraulics.flood_frequency import FloodFrequencyInput

VERSION = "0.1.0"
_M3_S = "m³/s"
_EULER_MASCHERONI = 0.5772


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


def run(model: FloodFrequencyInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the record's flows in the units the exam gave them, converted
    # explicitly to the module's canonical m³/s.
    mean_converted = False
    sd_converted = False
    if model.mean_unit != "m3/s":
        mean_si, mean_note = flow_to_m3_s(model.mean, model.mean_unit)
        model = model.model_copy(update={"mean": mean_si})
        mean_converted = True
        steps.append(_step(
            "Mean annual maximum in m³/s",
            r"\bar{Q} = \bar{Q}_{given} \times \text{conversion}",
            f"Q̄ = {mean_note}",
            round(mean_si, 6), _M3_S, "unit-flow-to-m3s", cite,
            note="The exam states the flow in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))
    if model.std_dev_unit != "m3/s":
        sd_si, sd_note = flow_to_m3_s(model.std_dev, model.std_dev_unit)
        model = model.model_copy(update={"std_dev": sd_si})
        sd_converted = True
        steps.append(_step(
            "Standard deviation in m³/s",
            r"s = s_{given} \times \text{conversion}",
            f"s = {sd_note}",
            round(sd_si, 6), _M3_S, "unit-flow-to-m3s", cite,
            note="The exam states the flow in L/s; the calculation works in m³/s — the conversion is shown, not assumed.",
        ))

    mean = model.mean
    s = model.std_dev
    T = model.return_period
    n = model.n_years

    # ── Step 1: Gumbel scale parameter ───────────────────────────────────────
    beta_raw = s * math.sqrt(6.0) / math.pi
    beta = round(beta_raw, 2)
    steps.append(_step(
        "Gumbel scale parameter",
        r"\beta = s\,\frac{\sqrt{6}}{\pi}",
        f"{s:g} × 0.7797 = {beta} {_M3_S}",
        beta, _M3_S, "gumbel-scale", cite,
        note="The scale carries the record's spread into the distribution.",
    ))
    checks.assert_true("beta_positive", beta > 0, f"Gumbel scale β = {beta} m³/s must be positive")

    # ── Step 2: Gumbel location parameter ────────────────────────────────────
    u_raw = mean - _EULER_MASCHERONI * beta_raw
    u = round(u_raw, 2)
    steps.append(_step(
        "Gumbel location parameter",
        r"u = \bar{Q} - 0.5772\,\beta",
        f"{mean:g} − 0.5772 × {beta} = {u} {_M3_S}",
        u, _M3_S, "gumbel-location", cite,
        note="0.5772 is the Euler–Mascheroni constant — the Gumbel mean sits 0.5772 scale units above its location.",
    ))

    # ── Step 3: reduced variate for T ────────────────────────────────────────
    y_raw = -math.log(-math.log(1.0 - 1.0 / T))
    y_T = round(y_raw, 2)
    steps.append(_step(
        f"Reduced variate for T = {T:g} years",
        r"y_T = -\ln\left(-\ln\left(1 - \tfrac{1}{T}\right)\right)",
        f"−ln(−ln({1.0 - 1.0 / T:.2f})) = {y_T}",
        y_T, "", "gumbel-variate", cite,
        note="The variate grows slowly with T: 2.25 for 10 years, 3.90 for 50, 4.60 for 100.",
    ))

    # ── Step 4: T-year flood ─────────────────────────────────────────────────
    # Unrounded chain (no rounding mid-chain): the substituted line shows
    # the unrounded intermediates so the arithmetic reproduces exactly.
    Q_raw = u_raw + beta_raw * y_raw
    Q_T = round(Q_raw, 1)
    steps.append(_step(
        f"{T:g}-year flood",
        r"Q_T = u + \beta\,y_T",
        f"{u_raw:.4f} + {beta_raw:.4f} × {y_raw:.4f} = {Q_T} {_M3_S}",
        Q_T, _M3_S, "gumbel-quantile", cite,
        note=f"A {T:g}-year flood has a 1-in-{T:g} chance of being equalled or exceeded in any single year — not once in {T:g} years. A 100-year flood can happen twice in a decade. "
             + (
                 f"Only {n} years of record for a {T:g}-year estimate — the result is an "
                 "extrapolation and its uncertainty is large (see the limitation)"
                 if n < 30
                 else f"{n} years of record, at or above the 30-year rule of thumb, so the "
                      "short-record limitation does not apply"
             ),
    ))
    checks.assert_true(
        "exceeds_mean",
        Q_T > mean,
        f"Q_T = {Q_T} > mean {mean:g} m³/s, as a {T:g}-year event must.",
    )

    # ── Limitations ──────────────────────────────────────────────────────────
    if n < 30:
        limitations.append(
            f"only {n} years of record for a {T:g}-year estimate — the result is an "
            "extrapolation, and its uncertainty is large; a longer record or a regional "
            "analysis would narrow it"
        )
    limitations.append(
        "annual maxima are assumed independent and identically distributed, and the Gumbel distribution is assumed to fit them"
    )

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "beta", "symbol": "\\beta", "value": beta, "unit": _M3_S, "classification": "intermediate"},
        {"key": "gumbel_location", "symbol": "u", "value": u, "unit": _M3_S, "classification": "intermediate"},
        {"key": "y_T", "symbol": "y_T", "value": y_T, "unit": "", "classification": "intermediate"},
        {"key": "Q_T", "symbol": "Q_T", "value": Q_T, "unit": _M3_S, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "\\bar{Q}", "name": "Mean annual maximum", "value": f"{mean:g}", "unit": _M3_S, "role": "derived" if mean_converted else "given"},
        {"symbol": "s", "name": "Standard deviation", "value": f"{s:g}", "unit": _M3_S, "role": "derived" if sd_converted else "given"},
        {"symbol": "n", "name": "Record length", "value": f"{n}", "unit": "years", "role": "given"},
        {"symbol": "T", "name": "Return period", "value": f"{T:g}", "unit": "years", "role": "given"},
        {"symbol": "\\beta", "name": "Gumbel scale parameter", "value": f"{beta}", "unit": _M3_S, "role": "derived"},
        {"symbol": "u", "name": "Gumbel location parameter", "value": f"{u}", "unit": _M3_S, "role": "derived"},
        {"symbol": "y_T", "name": "Reduced variate", "value": f"{y_T}", "unit": "", "role": "derived"},
        {"symbol": "Q_T", "name": f"{T:g}-year flood", "value": f"{Q_T}", "unit": _M3_S, "role": "derived"},
    ]

    assumptions = [
        "annual maxima are independent and identically distributed; the Gumbel distribution fits them",
        (
            f"{n} years of record is short for a {T:g}-year estimate — the result is an extrapolation, and its uncertainty is large"
            if n < 30
            else f"{n} years of record is at or above the 30-year rule of thumb, so the short-record warning does not apply"
        ),
    ]

    # ── Plot: the fitted Gumbel frequency curve ──────────────────────────────
    # Q(T) = u + β·y(T) at the standard return periods, plus the requested
    # T when it is not one of them — the same unrounded chain as the steps.
    _curve_T = [2.0, 5.0, 10.0, 25.0, 50.0, 100.0, 200.0, 500.0]
    if float(T) not in _curve_T:
        _curve_T.append(float(T))
    _curve = [
        {
            "T": t,
            "Q": round(u_raw + beta_raw * (-math.log(-math.log(1.0 - 1.0 / t))), 1),
        }
        for t in sorted(_curve_T)
    ]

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
                "kind": "flood_frequency",
                "format": "svg",
                "storage_path": None,
                "mean": mean,
                "std_dev": s,
                "n_years": n,
                "return_period": T,
                "beta": beta,
                "location": u,
                "y_T": y_T,
                "Q_T": Q_T,
                "curve": _curve,
                "discharge_unit": _M3_S,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="hyd.flood_frequency",
            module_version=VERSION,
            formula_id="gumbel-quantile",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="hyd.flood_frequency",
        version=VERSION,
        domain="hydraulics",
        schema=FloodFrequencyInput,
        fn=run,
        output_keys=["beta", "gumbel_location", "y_T", "Q_T"],
        formula_ids=[
            "gumbel-scale",
            "gumbel-location",
            "gumbel-variate",
            "gumbel-quantile",
        ],
    )
)
