"""Input schema for ``math.beam_calculus`` — beam calculus: from load to
moment to area (Stewart, *Calculus*).

Scope (v0.1.0)
--------------
* ``span_m`` — span L (m) between the pin (A) and roller (B).
* ``udl_kn_m`` — full-span uniformly distributed load w (kN/m), downward
  positive. w = 0 is refused: an unloaded beam has no moment diagram to
  integrate. A negative w (upward load) is allowed — the signs carry
  through (hogging moment, negative areas) — but the lesson teaches the
  downward case.
* ``intervals`` — number of equal intervals n for the trapezoidal and
  Simpson estimates of the area under the moment diagram. Must be even
  (Simpson's rule needs an even number of intervals) and at least 2.
  The golden uses n = 6, h = 1 m, the spacing of the hand example.

Inputs
------
* ``span_m`` — span L (m).
* ``udl_kn_m`` — uniform load w (kN/m), non-zero.
* ``intervals`` — equal intervals n for the numerical rules (even, ≥ 2).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class BeamCalculusInput(BaseModel):
    span_m: float = Field(description="Span L between supports (m)", gt=0, le=1000)
    udl_kn_m: float = Field(
        description="Full-span uniformly distributed load w (kN/m), downward positive, non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )
    intervals: int = Field(
        default=6,
        description="Equal intervals n for the trapezoidal / Simpson estimates (even, ≥ 2)",
        ge=2,
        le=200,
    )

    @field_validator("udl_kn_m")
    @classmethod
    def _nonzero_udl(cls, v: float) -> float:
        if v == 0:
            raise ValueError("uniform load w must be non-zero — an unloaded beam has no moment diagram to integrate")
        return v

    @field_validator("intervals")
    @classmethod
    def _even_intervals(cls, v: int) -> int:
        if v % 2 != 0:
            raise ValueError("intervals n must be even — Simpson's rule needs an even number of intervals")
        return v
