"""Self-check details show rounded values (display only).

DEFECT 4 (post-deploy live verification 2026-12-02, build 39ef4b67): the
engine self-checks printed the raw float — "φV_n must be ≥ 0 (got
226.7454952105767)". The stored numeric result keeps full precision; only
the human-readable detail string is rounded, at the point it is built
(core/validation.py), never mid-chain.
"""
from __future__ import annotations

from omniciv_compute.core.validation import Checks


def test_non_negative_rounds_the_reported_value() -> None:
    checks = Checks()
    checks.non_negative("resistance_positive", 226.7454952105767, "φV_n")
    (item,) = checks.items
    assert item["passed"] is True
    assert item["detail"] == "φV_n must be ≥ 0 (got 226.75)"
    assert "226.7454952105767" not in item["detail"]


def test_non_negative_still_flags_a_negative_value() -> None:
    checks = Checks()
    checks.non_negative("resistance_positive", -0.123456789, "V_Rd")
    (item,) = checks.items
    assert item["passed"] is False
    assert item["detail"] == "V_Rd must be ≥ 0 (got -0.12346)"


def test_in_range_rounds_the_reported_value_not_the_bounds() -> None:
    checks = Checks()
    checks.in_range("phi_prime_range", 24.2664128227426, 0.0, 90.0, "φ′")
    (item,) = checks.items
    assert item["passed"] is True
    assert item["detail"] == "φ′ must be in [0.0, 90.0] (got 24.266)"
    assert "24.2664128227426" not in item["detail"]


def test_rounding_adapts_to_magnitude() -> None:
    # A fixed 2 dp would print 0.00 here and a long zero tail for a large
    # value; 5 significant figures keeps both readable, and scientific
    # notation is expanded back to fixed form (Re = 422724 is a real
    # pipe-flow value, and "got 4.2272e+05" would read worse than 422720).
    checks = Checks()
    checks.non_negative("tiny_positive", 0.000123456789, "x")
    checks.non_negative("large_positive", 422724.123456, "Re")
    checks.non_negative("exact_zero", 0.0, "z")
    checks.non_negative("very_tiny_positive", 0.0000123456789, "y")
    details = [c["detail"] for c in checks.items]
    assert details[0] == "x must be ≥ 0 (got 0.00012346)"
    assert details[1] == "Re must be ≥ 0 (got 422720)"
    assert details[2] == "z must be ≥ 0 (got 0)"
    assert details[3] == "y must be ≥ 0 (got 0.000012346)"
    assert all("e+" not in d and "e-" not in d for d in details)


def test_assert_true_detail_passes_through_verbatim() -> None:
    # Only the two builders format a value; a hand-written detail is never
    # rewritten.
    checks = Checks()
    checks.assert_true("custom", True, "designed φV_n = 226.75 kN ≥ demand V_u = 400 kN")
    assert checks.items[0]["detail"] == "designed φV_n = 226.75 kN ≥ demand V_u = 400 kN"
