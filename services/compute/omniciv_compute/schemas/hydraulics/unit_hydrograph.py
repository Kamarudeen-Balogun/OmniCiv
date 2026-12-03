"""Input schema for ``hyd.unit_hydrograph`` — direct-runoff hydrograph
from a design storm by the triangular hydrograph (Chow, Maidment &
Mays, *Applied Hydrology*).

Scope (v0.1.0)
--------------
* ``rainfall_mm`` — storm rainfall P (mm); ``losses_mm`` — losses L
  (mm, infiltration + interception + depression storage taken as a
  single lump). Only the excess Pe = P − L becomes runoff, so the
  losses must be smaller than the rainfall.
* ``area_km2`` — catchment area A (km²).
* ``base_time_hr`` — hydrograph base time Tb (hr). The hydrograph is
  TRIANGULAR: its area is half the base times the height, so the peak
  is Qp = 2V/Tb and the average flow is exactly half the peak. A real
  hydrograph rises faster than it falls — the triangle is a
  simplification, stated as a limitation.
* SCS / Snyder synthetic-unit-hydrograph convolution is NOT in this
  module — no verifiable closed form is reproduced here. Flagged and
  left out.

Inputs
------
* ``rainfall_mm`` — storm rainfall P (mm).
* ``losses_mm`` — losses L (mm), as a single lump; must be smaller
  than the rainfall.
* ``area_km2`` — catchment area A (km²).
* ``base_time_hr`` — hydrograph base time Tb (hr).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class UnitHydrographInput(BaseModel):
    rainfall_mm: float = Field(description="Storm rainfall P (mm)", gt=0, le=10_000)
    losses_mm: float = Field(
        description="Losses L (mm) — infiltration + interception + depression storage, as a single lump",
        ge=0,
        le=10_000,
    )
    area_km2: float = Field(description="Catchment area A (km²)", gt=0, le=10_000)
    base_time_hr: float = Field(
        description="Hydrograph base time Tb (hr) — triangular shape assumed", gt=0, le=10_000
    )

    @model_validator(mode="after")
    def _excess_must_be_positive(self) -> "UnitHydrographInput":
        if self.losses_mm >= self.rainfall_mm:
            raise ValueError(
                "losses must be smaller than the rainfall — otherwise there is no rainfall excess and no hydrograph"
            )
        return self
