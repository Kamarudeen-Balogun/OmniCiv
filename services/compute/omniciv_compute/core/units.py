"""Shared unit registry (pint).

Every engineering quantity in OmniCiv carries a unit. Using one shared registry
across all modules keeps quantities comparable and makes dimensionally invalid
operations fail loudly rather than silently producing a wrong number.
See docs/GUARDRAILS.md §2 (rule 4).
"""
from __future__ import annotations

from typing import Any

import pint

ureg = pint.UnitRegistry()
Q_ = ureg.Quantity


def quantity(spec: dict[str, Any]) -> pint.Quantity:
    """Build a pint Quantity from a `{ "value": .., "unit": ".." }` pair.

    Raises a clear error if the shape is wrong, so bad input never becomes a
    unit-less number downstream.
    """
    if not isinstance(spec, dict) or "value" not in spec or "unit" not in spec:
        raise ValueError(f"Expected {{value, unit}}, got: {spec!r}")
    return Q_(float(spec["value"]), spec["unit"])


def to(spec_or_qty: Any, unit: str) -> pint.Quantity:
    """Convert a quantity (or {value,unit}) to the requested unit."""
    qty = spec_or_qty if isinstance(spec_or_qty, pint.Quantity) else quantity(spec_or_qty)
    return qty.to(unit)


def magnitude(qty: pint.Quantity, unit: str | None = None) -> float:
    """Return the numeric magnitude, optionally after converting to `unit`."""
    return float(qty.to(unit).magnitude) if unit else float(qty.magnitude)
