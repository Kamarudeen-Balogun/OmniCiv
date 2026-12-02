"""Physical sanity checks.

Beyond schema validation, results must be physically plausible. Anomalies are
*flagged*, never silently corrected (docs/GUARDRAILS.md §5). Modules accumulate
checks and return them so the UI/report can surface any that failed.
"""
from __future__ import annotations

from dataclasses import dataclass, field


def _display(value: float) -> str:
    """Render a number for a check detail: 5 significant figures.

    Display only — the stored result keeps full precision, and no rounding
    happens mid-chain (the checks only ever read the value). ``:.5g`` is the
    format the engine already uses for rendered numbers (direct_shear,
    pipe_flow); it stays readable across magnitudes, where a fixed ``:.2f``
    would print 0.00 for a small value and a long tail of zeroes for a
    large one. Scientific notation is expanded back to fixed form — a
    Reynolds-number check reads better as 422720 than as 4.2272e+05.
    """
    text = f"{value:.5g}"
    if "e" in text:
        # 5 significant figures, but never scientific notation in a detail
        # string: a Reynolds-number check reads better as 422720 than as
        # 4.2272e+05. Expand with exactly the decimals the exponent needs
        # (":f" alone defaults to 6 and would truncate small values).
        _, _, exp = text.partition("e")
        decimals = max(0, 4 - int(exp))
        text = f"{float(text):.{decimals}f}"
        if "." in text:
            text = text.rstrip("0").rstrip(".")
        if text in ("", "-"):
            text = "0"
    return text


@dataclass
class Checks:
    """Accumulator for physical-plausibility checks within a computation."""

    items: list[dict] = field(default_factory=list)

    def assert_true(self, name: str, condition: bool, detail: str) -> bool:
        self.items.append({"name": name, "passed": bool(condition), "detail": detail})
        return bool(condition)

    def non_negative(self, name: str, value: float, label: str) -> bool:
        return self.assert_true(name, value >= 0, f"{label} must be ≥ 0 (got {_display(value)})")

    def in_range(self, name: str, value: float, lo: float, hi: float, label: str) -> bool:
        return self.assert_true(
            name, lo <= value <= hi, f"{label} must be in [{lo}, {hi}] (got {_display(value)})"
        )

    @property
    def all_passed(self) -> bool:
        return all(c["passed"] for c in self.items)

    @property
    def failures(self) -> list[dict]:
        return [c for c in self.items if not c["passed"]]
