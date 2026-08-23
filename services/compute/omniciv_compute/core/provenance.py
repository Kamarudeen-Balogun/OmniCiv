"""Provenance: the trust chain attached to every computed value.

Answers "where did this number come from?" — inputs, formula, module version,
engine version, and standard citation. Combined with the Worked Calculation
(`steps[]`), it makes every result reproducible and cross-checkable.
See docs/ARCHITECTURE.md §7 and docs/DATA_MODEL.md (`provenance_records`).
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

from .. import __version__


def input_hash(inputs: dict[str, Any]) -> str:
    """Deterministic hash of inputs (canonical JSON) for reproducibility."""
    canonical = json.dumps(inputs, sort_keys=True, separators=(",", ":"), default=str)
    return "sha256:" + hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def build(
    *,
    inputs: dict[str, Any],
    module_key: str,
    module_version: str,
    formula_id: str | None = None,
    standard_citation: str | None = None,
) -> dict[str, Any]:
    return {
        "input_hash": input_hash(inputs),
        "module_key": module_key,
        "module_version": module_version,
        "engine_version": __version__,
        "formula_id": formula_id,
        "standard_citation": standard_citation,
    }
