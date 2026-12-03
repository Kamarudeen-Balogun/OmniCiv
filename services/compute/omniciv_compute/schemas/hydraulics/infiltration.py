"""Input schema for ``hyd.infiltration`` — losses and the Φ-index of a
storm (Chow, Maidment & Mays, *Applied Hydrology*).

Scope (v0.1.0)
--------------
* ``rainfall_mm`` — storm rainfall P (mm); ``runoff_mm`` — runoff R
  (mm, measured at the outlet); ``duration_hr`` — storm duration t
  (hr). The water balance closes: L = P − R, and the Φ-index spreads
  the losses evenly over the storm: Φ = L / t.
* The Φ-index is the blunt version of infiltration: any hour raining
  harder than Φ contributes runoff, any hour at or below it
  contributes none. Real infiltration is fastest at the start, when
  the soil is dry, and slows as the soil wets — the Φ-index ignores
  that decay, and says so as a limitation.
* Time-varying infiltration (Horton decay / Green–Ampt) is NOT in this
  module — flagged and left out.

Inputs
------
* ``rainfall_mm`` — storm rainfall P (mm).
* ``runoff_mm`` — runoff depth R (mm), measured at the outlet; must
  not exceed the rainfall.
* ``duration_hr`` — storm duration t (hr).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class InfiltrationInput(BaseModel):
    rainfall_mm: float = Field(description="Storm rainfall P (mm)", gt=0, le=10_000)
    runoff_mm: float = Field(
        description="Runoff depth R (mm), measured at the outlet", ge=0, le=10_000
    )
    duration_hr: float = Field(description="Storm duration t (hr)", gt=0, le=10_000)

    @model_validator(mode="after")
    def _runoff_within_rainfall(self) -> "InfiltrationInput":
        if self.runoff_mm > self.rainfall_mm:
            raise ValueError(
                "runoff cannot exceed the rainfall — the water balance (rainfall = runoff + losses) would not close"
            )
        return self
