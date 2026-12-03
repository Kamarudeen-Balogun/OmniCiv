"""Assumption-impact checking.

The engine states assumptions in plain English and verifies some of them
with boolean ``checks[]`` — but nothing ever re-ran the calculation with an
assumption relaxed and reported the delta. This module owns that comparison.

Ownership split (owner-approved design):

* Each ENGINE MODULE owns the per-assumption declaration: which assumption
  text (matching an entry in its own ``assumptions[]``), which existing
  check verifies it, and how to relax it — a single governing input varied
  in one direction until that check flips. A declaration never invents a
  number: every boundary comes from re-running the module itself through
  the registry, and a module whose assumptions have no computable
  relaxation reports "not quantifiable — stated, not checked", never a
  fake number.
* This module owns running the baseline + relaxation runs and returning
  the comparison. It adds comparison runs only — no golden result value
  changes, no new computation, no invented clause or standard edition.

A boundary is found by bisection: step the governing input outward
geometrically (×1.25) until the named check flips, then bisect between the
last passing and first failing run to a relative width of 1e-4. The
headline result reported at a boundary is the headline result of the last
passing run — never a value from a failing (anomaly) run, which may carry
no results at all. The bisection assumes the check is monotone in the
governing input over the searched range; the searched range is capped
(``max_factor`` / ``max_value`` / ``min_value`` on the boundary spec) and
a boundary that does not flip inside it is reported as not found, never
extrapolated.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any, Literal

_NUMBER_RE = re.compile(r"[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?")

# Relative width at which bisection stops (1e-4 is far inside the 1%
# tolerance the tests assert on boundary values).
_BISECT_REL_TOL = 1e-4
_PROBE_FACTOR = 1.25
_MAX_PROBES = 60
_MAX_BISECT = 80


def _fmt(value: float) -> str:
    """Render a number for a composed sentence: 5 significant figures,
    never scientific notation (same display rule as core.validation)."""
    text = f"{value:.5g}"
    if "e" in text:
        _, _, exp = text.partition("e")
        decimals = max(0, 4 - int(exp))
        text = f"{float(text):.{decimals}f}"
        if "." in text:
            text = text.rstrip("0").rstrip(".")
        if text in ("", "-"):
            text = "0"
    return text


def _round5(value: float) -> float:
    """Round a boundary to 5 significant figures for the response."""
    return float(f"{value:.5g}")


@dataclass(frozen=True)
class BoundarySpec:
    """One way a check can flip: vary ``param`` in ``direction`` until the
    named check (``check``, defaulting to the declaration's check) fails.

    ``label`` is the short headroom label; ``headroom_phrase`` is the
    sentence fragment for the impact line, with ``{pct}`` filled with the
    percentage change at the boundary (e.g. "steel could grow {pct}%
    before the section turns over-reinforced"). ``headline_key`` names
    the result reported at the last passing run ("" = the first result).
    ``max_factor`` caps the search at ``max_factor`` × the baseline value
    (``max_value`` / ``min_value`` cap it absolutely, e.g. a length that
    cannot exceed the span).
    """

    label: str
    param: str
    direction: Literal["up", "down"] = "up"
    unit: str = ""
    headline_key: str = ""
    check: str = ""
    headroom_phrase: str = ""
    max_factor: float = 10.0
    max_value: float | None = None
    min_value: float | None = None


@dataclass(frozen=True)
class AssumptionImpactDeclaration:
    """A module's declaration for one assumption.

    ``assumption`` must match an entry in the module's ``assumptions[]``
    exactly. ``check`` is an existing engine check name. ``when`` restricts
    the declaration to runs whose (validated) inputs match — e.g. a steel
    area relaxation only applies in analysis mode, and a bearing relaxation
    only in check mode, where the plan is fixed rather than re-sized from
    the load. ``short`` is the short name used in the impact line;
    ``holds_template`` composes the HOLDS parenthetical from the first two
    numbers in the check detail (``{actual}`` / ``{required}``).
    """

    assumption: str
    check: str
    boundaries: tuple[BoundarySpec, ...] = ()
    when: dict[str, Any] = field(default_factory=dict)
    short: str = ""
    holds_template: str = ""


def _check(out: dict, name: str) -> dict | None:
    for item in out.get("checks") or []:
        if item.get("name") == name:
            return item
    return None


def _check_passed(out: dict, name: str) -> bool | None:
    """True/False for the named check, or None when the run did not
    evaluate it (validation error, or a check the module skipped)."""
    if out.get("status") not in ("ok", "anomaly"):
        return None
    item = _check(out, name)
    return None if item is None else bool(item.get("passed"))


def _headline(out: dict, key: str) -> dict | None:
    results = out.get("results") or []
    if key:
        for row in results:
            if row.get("key") == key and isinstance(row.get("value"), (int, float)):
                return {"label": row.get("symbol") or key, "value": row["value"], "unit": row.get("unit") or ""}
    for row in results:
        if isinstance(row.get("value"), (int, float)):
            return {"label": row.get("symbol") or row.get("key") or "", "value": row["value"], "unit": row.get("unit") or ""}
    return None


def _find_boundary(module, inputs: dict, base_value: float, spec: BoundarySpec,
                   check_name: str, standard_citation: str | None,
                   baseline_out: dict | None = None) -> dict | None:
    """Bisect over ``spec.param`` from ``base_value`` until ``check_name``
    flips. Returns the boundary dict (with the last passing run's
    headline) or None when no flip is found inside the searched range."""
    if not isinstance(base_value, (int, float)) or base_value <= 0:
        return None
    base = float(base_value)
    if spec.direction == "up":
        cap = base * spec.max_factor
        if spec.max_value is not None:
            cap = min(cap, float(spec.max_value))
        if cap <= base:
            return None
        lo, lo_out = base, baseline_out
        hi = None
        value = base
        for _ in range(_MAX_PROBES):
            value = min(value * _PROBE_FACTOR, cap)
            trial = dict(inputs)
            trial[spec.param] = value
            out = module.run(trial, standard_citation)
            passed = _check_passed(out, check_name)
            if passed is None:
                return None
            if passed:
                lo, lo_out = value, out
            else:
                hi = value
                break
            if value >= cap:
                break
        if hi is None:
            return None
    else:
        floor = base / spec.max_factor
        if spec.min_value is not None:
            floor = max(floor, float(spec.min_value))
        if floor >= base:
            return None
        lo, lo_out = base, baseline_out  # here "lo" is the passing side (higher value)
        hi = None  # failing side (lower value)
        value = base
        for _ in range(_MAX_PROBES):
            value = max(value / _PROBE_FACTOR, floor)
            trial = dict(inputs)
            trial[spec.param] = value
            out = module.run(trial, standard_citation)
            passed = _check_passed(out, check_name)
            if passed is None:
                return None
            if passed:
                lo, lo_out = value, out
            else:
                hi = value
                break
            if value <= floor:
                break
        if hi is None:
            return None
        # Bisect with lo (passing, above) and hi (failing, below).
        for _ in range(_MAX_BISECT):
            if abs(lo - hi) <= _BISECT_REL_TOL * max(abs(lo), abs(hi), 1e-12):
                break
            mid = (lo + hi) / 2.0
            trial = dict(inputs)
            trial[spec.param] = mid
            out = module.run(trial, standard_citation)
            passed = _check_passed(out, check_name)
            if passed is None:
                return None
            if passed:
                lo, lo_out = mid, out
            else:
                hi = mid
        boundary = _round5(lo)
        pct = (lo - base) / base * 100.0
        return {
            "label": spec.label,
            "param": spec.param,
            "boundary": boundary,
            "unit": spec.unit,
            "pct_change": round(pct, 1),
            "headline": _headline(lo_out, spec.headline_key) if lo_out is not None else None,
        }

    # Direction "up": bisect with lo (passing, below) and hi (failing, above).
    for _ in range(_MAX_BISECT):
        if abs(hi - lo) <= _BISECT_REL_TOL * max(abs(hi), abs(lo), 1e-12):
            break
        mid = (lo + hi) / 2.0
        trial = dict(inputs)
        trial[spec.param] = mid
        out = module.run(trial, standard_citation)
        passed = _check_passed(out, check_name)
        if passed is None:
            return None
        if passed:
            lo, lo_out = mid, out
        else:
            hi = mid
    boundary = _round5(lo)
    pct = (lo - base) / base * 100.0
    return {
        "label": spec.label,
        "param": spec.param,
        "boundary": boundary,
        "unit": spec.unit,
        "pct_change": round(pct, 1),
        "headline": _headline(lo_out, spec.headline_key) if lo_out is not None else None,
    }


def _parenthetical(decl: AssumptionImpactDeclaration, detail: str) -> str:
    """Compose the HOLDS parenthetical from the check detail. With a
    template, the first two numbers in the detail fill {actual} /
    {required}; otherwise the engine's own detail is used verbatim."""
    if not decl.holds_template:
        return detail
    numbers = _NUMBER_RE.findall(detail)
    if len(numbers) < 2:
        return detail
    return decl.holds_template.format(actual=_fmt(float(numbers[0])), required=_fmt(float(numbers[1])))


def _not_quantifiable(assumption: str, detail: str, line: str) -> dict:
    return {
        "assumption": assumption,
        "check": "",
        "verdict": "not_quantifiable",
        "detail": detail,
        "headroom": [],
        "impact_line": line,
    }


def _decl_applies(decl: AssumptionImpactDeclaration, validated: dict) -> bool:
    """True when the declaration's `when` guards match and every governing
    input is present in the (validated) inputs."""
    if any(validated.get(k) != v for k, v in decl.when.items()):
        return False
    return not any(validated.get(spec.param) is None for spec in decl.boundaries)


def _evaluate_decl(module, validated: dict, baseline: dict,
                   decl: AssumptionImpactDeclaration,
                   standard_citation: str | None) -> dict:
    """Evaluate one declaration against the baseline run: "breaks" when the
    baseline itself fails the check, "holds" with bisected headroom when it
    passes, "not_quantifiable" when the check was never evaluated."""
    assumption = decl.assumption
    check_item = _check(baseline, decl.check)
    if check_item is None:
        return _not_quantifiable(
            assumption,
            f"No computable relaxation: check '{decl.check}' was not evaluated in this run.",
            f"{assumption} — stated, not checked: check '{decl.check}' was not evaluated in this run.",
        )

    name = decl.short or assumption
    detail = check_item.get("detail") or ""
    if not check_item.get("passed"):
        return {
            "assumption": assumption,
            "check": decl.check,
            "verdict": "breaks",
            "detail": detail,
            "headroom": [],
            "impact_line": (
                f"{name} — BREAKS at the stated inputs ({detail}). "
                "This calculation has no answer at these inputs."
            ),
        }

    headroom: list[dict] = []
    phrases: list[str] = []
    notes: list[str] = []
    for spec in decl.boundaries:
        boundary_check = spec.check or decl.check
        base_item = _check(baseline, boundary_check)
        if base_item is None:
            notes.append(f"check '{boundary_check}' was not evaluated in this run")
            continue
        if not base_item.get("passed"):
            notes.append(f"already beyond the {spec.label} at the stated inputs")
            continue
        found = _find_boundary(
            module, validated, validated[spec.param], spec,
            boundary_check, standard_citation, baseline,
        )
        if found is None:
            notes.append(
                f"no {spec.label} boundary found within the searched range"
            )
            continue
        headroom.append(found)
        if spec.headroom_phrase:
            phrases.append(spec.headroom_phrase.format(pct=_fmt(found["pct_change"])))
        else:
            phrases.append(
                f"{spec.param} could move {found['pct_change']}% to "
                f"{_fmt(found['boundary'])} {spec.unit} before {spec.label}"
            )

    full_detail = detail + (" " + " ".join(notes) if notes else "")
    if phrases:
        impact_line = (
            f"{name} — HOLDS ({_parenthetical(decl, detail)}). "
            f"Headroom: {', '.join(phrases)}; "
            "past that point this calculation has no answer."
        )
    else:
        impact_line = (
            f"{name} — HOLDS ({_parenthetical(decl, detail)}). "
            "No boundary was found within the searched range, so the "
            "headroom could not be quantified."
        )
    return {
        "assumption": assumption,
        "check": decl.check,
        "verdict": "holds",
        "detail": full_detail,
        "headroom": headroom,
        "impact_line": impact_line,
    }


def compute_impacts(module_key: str, inputs: dict, standard_citation: str | None = None) -> dict:
    """Run the baseline plus one relaxation bisection per declared
    boundary and return the comparison in the endpoint response shape.
    Raises ValueError for an unknown module or invalid baseline inputs."""
    from . import registry
    from .. import __version__

    module = registry.get(module_key)
    if module is None:
        raise ValueError(f"Unknown module: {module_key}")
    baseline = module.run(inputs, standard_citation)
    if baseline.get("status") not in ("ok", "anomaly"):
        raise ValueError(f"Baseline computation failed: {baseline.get('errors') or baseline.get('status')}")
    declarations = tuple(getattr(module, "assumption_impacts", ()) or ())

    response = {
        "module_key": module.key,
        "module_version": module.version,
        "engine_version": __version__,
        "status": "ok",
        "impacts": [],
    }
    if not declarations:
        return response

    # Validated inputs (defaults filled) drive the `when` guards and the
    # governing-input baseline values.
    validated = module.schema.model_validate(inputs).model_dump()

    for assumption in baseline.get("assumptions") or []:
        decl = next(
            (c for c in declarations if c.assumption == assumption and _decl_applies(c, validated)),
            None,
        )
        if decl is None:
            response["impacts"].append(_not_quantifiable(
                assumption,
                "No computable relaxation: this assumption is stated, not checked.",
                f"{assumption} — stated, not checked: no computable relaxation.",
            ))
            continue
        response["impacts"].append(
            _evaluate_decl(module, validated, baseline, decl, standard_citation)
        )

    # A baseline anomaly may return a shortened assumptions list (the
    # module's honest-failure path) that omits an assumption whose check
    # verdict still survives in the anomaly payload — e.g. an
    # over-reinforced beam fails before listing the yield assumption, yet
    # tension_steel_yields is asserted and reported. Evaluate any
    # applicable declaration not already covered above, so a breaking
    # baseline is reported as "breaks" rather than silently dropped.
    covered = {imp["assumption"] for imp in response["impacts"]}
    for decl in declarations:
        if decl.assumption in covered or not _decl_applies(decl, validated):
            continue
        response["impacts"].append(
            _evaluate_decl(module, validated, baseline, decl, standard_citation)
        )
    return response
