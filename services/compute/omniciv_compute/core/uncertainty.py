"""Uncertainty propagation statistics — pure functions, no I/O.

The engine endpoint POST /uncertainty/{module} runs a module at its
nominal inputs plus a batch of sampled input payloads (drawn by the
caller — the web tier owns payload semantics such as the beam span →
support rule) and summarises the spread of each result. Everything here
is deterministic: same samples in, same statistics out.

Conventions (stated wherever the numbers are shown):
- mean / sd: sample standard deviation (ddof=1) over the successful runs.
- p5 / p95: 5th and 95th percentiles, linear interpolation on sorted values.
- relative_sd: sd / |mean| — null when the mean is zero.
- sensitivity: Spearman rank correlation between a sampled input and a
  result — distribution-free, robust to monotone nonlinearity, and
  explainable in one line. A constant input or result has no rank
  variance, so its correlation is 0.
"""
from __future__ import annotations

import math


def percentile(sorted_values: list[float], q: float) -> float:
    """q-th percentile (0 <= q <= 1) by linear interpolation."""
    if not sorted_values:
        raise ValueError("percentile of an empty list")
    if len(sorted_values) == 1:
        return sorted_values[0]
    pos = q * (len(sorted_values) - 1)
    lo = math.floor(pos)
    hi = math.ceil(pos)
    if lo == hi:
        return sorted_values[lo]
    frac = pos - lo
    return sorted_values[lo] * (1 - frac) + sorted_values[hi] * frac


def summarize(values: list[float]) -> dict:
    """Spread of one result across the successful sample runs."""
    if not values:
        raise ValueError("summarize of an empty list")
    n = len(values)
    mean = sum(values) / n
    if n > 1:
        var = sum((v - mean) ** 2 for v in values) / (n - 1)
        sd = math.sqrt(var)
    else:
        sd = 0.0
    ordered = sorted(values)
    return {
        "n": n,
        "mean": mean,
        "sd": sd,
        "p5": percentile(ordered, 0.05),
        "p95": percentile(ordered, 0.95),
        "min": ordered[0],
        "max": ordered[-1],
        "relative_sd": (sd / abs(mean)) if mean != 0 else None,
    }


def _ranks(values: list[float]) -> list[float]:
    """Average ranks for ties (1-based), so equal values share a rank."""
    order = sorted(range(len(values)), key=lambda i: values[i])
    ranks = [0.0] * len(values)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and values[order[j + 1]] == values[order[i]]:
            j += 1
        avg = (i + j) / 2 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = avg
        i = j + 1
    return ranks


def _pearson(xs: list[float], ys: list[float]) -> float:
    n = len(xs)
    if n < 2:
        return 0.0
    mx = sum(xs) / n
    my = sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    if sxx == 0 or syy == 0:
        return 0.0
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    return sxy / math.sqrt(sxx * syy)


def spearman(xs: list[float], ys: list[float]) -> float:
    """Spearman rank correlation — Pearson on average ranks."""
    if len(xs) != len(ys) or len(xs) < 2:
        return 0.0
    return _pearson(_ranks(xs), _ranks(ys))
