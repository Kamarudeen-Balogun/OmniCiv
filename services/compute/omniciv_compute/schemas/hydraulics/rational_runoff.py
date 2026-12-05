"""Input schema for ``hyd.rational_runoff`` — peak runoff from a small
catchment by the rational method, with the time of concentration by
Kirpich's formula (Chow, Maidment & Mays, *Applied Hydrology*).

Scope (v0.1.0)
--------------
* ``area_km2`` — catchment area A (km²). The rational method is
  reasonable only for small catchments (under ~5 km²) with uniform
  rainfall at constant intensity over the whole catchment; a larger
  catchment is reported as a limitation, not refused — the arithmetic
  still runs, but the lesson is that a hydrograph method is the honest
  tool there.
* ``runoff_coefficient`` — runoff coefficient C (0, 1]: the fraction of
  rainfall that becomes runoff, chosen from tables by land use, soil
  and slope. It carries the largest uncertainty in the calculation.
* ``flow_path_m`` — longest flow path L (m); ``slope`` — catchment
  slope S as a fraction (m/m). Together they give the time of
  concentration by Kirpich: Tc = 0.01947 · L^0.77 · S^−0.385 (minutes,
  L in metres).
* ``intensity_mm_hr`` — design rainfall intensity i (mm/hr). This is a
  GIVEN input, read from the local IDF (intensity–duration–frequency)
  curves at a duration equal to Tc for the chosen return period. The
  module never invents an IDF equation or a rainfall table — no IDF
  lookup is reproduced here.

Inputs
------
* ``area_km2`` — catchment area A (km²).
* ``runoff_coefficient`` — runoff coefficient C, (0, 1].
* ``flow_path_m`` — longest flow path L (m).
* ``slope`` — catchment slope S (fraction, m/m).
* ``intensity_mm_hr`` — design rainfall intensity i (mm/hr), read from
  the local IDF curves at duration Tc.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import IdfCoefficients


class RationalRunoffInput(BaseModel):
    area_km2: float = Field(description="Catchment area A (km²)", gt=0, le=10_000)
    runoff_coefficient: float = Field(
        description="Runoff coefficient C — fraction of rainfall that becomes runoff (0, 1]",
        gt=0,
        le=1,
    )
    flow_path_m: float = Field(
        description="Longest flow path L (m)", gt=0, le=1_000_000
    )
    slope: float = Field(
        description="Catchment slope S as a fraction (m/m)", gt=0, le=1
    )
    intensity_mm_hr: float | None = Field(
        default=None,
        description="Design rainfall intensity i (mm/hr) — GIVEN, read from the local IDF curves at duration Tc. Give this OR idf, not both",
        gt=0,
        le=1000,
    )
    idf: IdfCoefficients | None = Field(
        default=None,
        description="H9 — local IDF coefficients (a, b, c) and the storm duration (= Tc): the design intensity is derived as I = a/(t+b)^c instead of being read off the curves. Give this OR intensity_mm_hr, not both",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "RationalRunoffInput":
        if (self.intensity_mm_hr is None) == (self.idf is None):
            raise ValueError("give the design intensity intensity_mm_hr OR the IDF coefficients (idf), not both and not neither")
        return self
