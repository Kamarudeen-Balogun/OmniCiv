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
    """Accumulator for physical-plausibility checks within a computation.

    A check is *required* by default: a failed required check drives the
    result's status to ``anomaly``. A check can instead be *advisory*
    (``level="advisory"``): it is reported in the checks list and rendered
    wherever checks are rendered, but it never changes the status — the
    verdict stays with the required checks. Advisory is for a design-target
    judgement (e.g. a slope below its BS 6031 design target but above
    FS = 1): the slope stands, so calling the result a failure would be
    dishonest, yet the shortfall must still be stated, not hidden. Use
    ``assert_advisory`` for those; ``all_passed`` and ``failures`` only
    ever see the required checks.
    """

    items: list[dict] = field(default_factory=list)

    def assert_true(self, name: str, condition: bool, detail: str, advisory: bool = False) -> bool:
        item = {"name": name, "passed": bool(condition), "detail": detail}
        if advisory:
            item["level"] = "advisory"
        self.items.append(item)
        return bool(condition)

    def assert_advisory(self, name: str, condition: bool, detail: str) -> bool:
        """An advisory check: reported like any check, but it never drives
        the result's status. The detail must say the result stands and what
        the shortfall is, so no reader mistakes it for a pass or a failure."""
        return self.assert_true(name, condition, detail, advisory=True)

    def non_negative(self, name: str, value: float, label: str) -> bool:
        return self.assert_true(name, value >= 0, f"{label} must be ≥ 0 (got {_display(value)})")

    def in_range(self, name: str, value: float, lo: float, hi: float, label: str) -> bool:
        return self.assert_true(
            name, lo <= value <= hi, f"{label} must be in [{lo}, {hi}] (got {_display(value)})"
        )

    @property
    def all_passed(self) -> bool:
        # Advisory checks never drive the verdict: a slope below its design
        # target but above FS = 1 still stands, so the result stays "ok".
        return all(c["passed"] for c in self.items if c.get("level") != "advisory")

    @property
    def failures(self) -> list[dict]:
        return [c for c in self.items if not c["passed"] and c.get("level") != "advisory"]
