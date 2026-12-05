"""Input schema for ``struct.bending_stress`` — maximum bending stress in
a rectangular section by the flexure formula (Gere & Goodno,
*Mechanics of Materials*).

Scope (v0.1.0)
--------------
* ``moment_knm`` — bending moment M (kN·m). Sagging positive, hogging
  negative (the sign carries through to σ_max: tension at the bottom
  for sagging, at the top for hogging). M = 0 is refused: an unloaded
  section has no bending stress to calculate.
* ``width_mm`` — section width b (mm); ``depth_mm`` — section depth d
  (mm). RECTANGULAR section only: I = bd³/12 and Z = bd²/6 are
  properties of the rectangle. Any other shape needs its own I and Z,
  which this module does not take.

Inputs
------
* ``moment_knm`` — bending moment M (kN·m), sagging positive, non-zero.
* ``width_mm`` — section width b (mm).
* ``depth_mm`` — section depth d (mm).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator, model_validator

from omniciv_compute.schemas.shared_derivations import SpanLoadInput


class BendingStressInput(BaseModel):
    moment_knm: float | None = Field(
        default=None,
        description="Bending moment M (kN·m) — sagging positive, hogging negative, non-zero. Give this OR span_load, not both",
        ge=-1_000_000,
        le=1_000_000,
    )
    span_load: SpanLoadInput | None = Field(
        default=None, description="H8 — derive the moment from a uniform line load instead (w, span, support — the form exams give; effect must be 'moment'). Give this OR moment_knm, not both",
    )
    width_mm: float = Field(description="Section width b (mm)", gt=0, le=1_000_000)
    depth_mm: float = Field(description="Section depth d (mm)", gt=0, le=1_000_000)

    @field_validator("moment_knm")
    @classmethod
    def _nonzero_moment(cls, v: float | None) -> float | None:
        if v == 0:
            raise ValueError("bending moment M must be non-zero — an unloaded section has no bending stress to calculate")
        return v

    @model_validator(mode="after")
    def _moment_or_span_load(self) -> "BendingStressInput":
        if (self.moment_knm is None) == (self.span_load is None):
            raise ValueError("give the bending moment moment_knm OR derive it from the span load (span_load), not both and not neither")
        if self.span_load is not None and self.span_load.effect != "moment":
            raise ValueError("bending stress needs the moment effect — span_load.effect must be 'moment'")
        return self
