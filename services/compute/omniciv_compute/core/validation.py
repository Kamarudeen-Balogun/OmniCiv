"""Physical sanity checks.

Beyond schema validation, results must be physically plausible. Anomalies are
*flagged*, never silently corrected (docs/GUARDRAILS.md §5). Modules accumulate
checks and return them so the UI/report can surface any that failed.
"""
from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class Checks:
    """Accumulator for physical-plausibility checks within a computation."""

    items: list[dict] = field(default_factory=list)

    def assert_true(self, name: str, condition: bool, detail: str) -> bool:
        self.items.append({"name": name, "passed": bool(condition), "detail": detail})
        return bool(condition)

    def non_negative(self, name: str, value: float, label: str) -> bool:
        return self.assert_true(name, value >= 0, f"{label} must be ≥ 0 (got {value})")

    def in_range(self, name: str, value: float, lo: float, hi: float, label: str) -> bool:
        return self.assert_true(
            name, lo <= value <= hi, f"{label} must be in [{lo}, {hi}] (got {value})"
        )

    @property
    def all_passed(self) -> bool:
        return all(c["passed"] for c in self.items)

    @property
    def failures(self) -> list[dict]:
        return [c for c in self.items if not c["passed"]]
