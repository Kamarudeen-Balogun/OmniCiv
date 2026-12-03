"""Input schema for ``hyd.venturi_meter`` — a Venturi meter: continuity
through the contraction, Bernoulli for the pressure drop, and the head
difference (White, *Fluid Mechanics*).

Scope (v0.1.0)
--------------
* ``D1`` — upstream pipe diameter (m); ``D2`` — throat diameter (m);
  the throat must be narrower than the upstream pipe (D2 < D1), or
  there is no Venturi.
* ``Q`` — discharge (m³/s); ``rho`` — fluid density ρ (kg/m³,
  default water 1000); ``g`` — gravity (m/s², default 9.81).
* The meter is horizontal and the flow is ideal (no head loss), so
  Bernoulli between the upstream section and the throat is
  p₁/ρg + V₁²/2g = p₂/ρg + V₂²/2g and the pressure drop is
  Δp = ½ρ(V₂² − V₁²). A real meter loses a little head and reads
  slightly less — the discharge coefficient is NOT in this module.
* Left out and flagged: discharge from a measured Δp (the meter used
  backwards — the forward direction is taught here); non-horizontal
  meters (no elevation term); compressible flow.

Inputs
------
* ``D1`` — upstream pipe diameter (m).
* ``D2`` — throat diameter (m); must be smaller than D1.
* ``Q`` — discharge (m³/s).
* ``rho`` — fluid density ρ (kg/m³).
* ``g`` — gravitational acceleration (m/s²).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class VenturiMeterInput(BaseModel):
    D1: float = Field(description="Upstream pipe diameter (m)", gt=0, le=100)
    D2: float = Field(description="Throat diameter (m); must be smaller than D1", gt=0, le=100)
    Q: float = Field(description="Discharge (m³/s)", gt=0, le=1_000_000)
    rho: float = Field(default=1000.0, description="Fluid density ρ (kg/m³)", gt=0, le=100_000)
    g: float = Field(default=9.81, description="Gravitational acceleration (m/s²)", gt=0, le=100)

    @model_validator(mode="after")
    def _throat_narrower_than_pipe(self) -> "VenturiMeterInput":
        if self.D2 >= self.D1:
            raise ValueError(
                "the throat diameter D2 must be smaller than the upstream diameter D1 — "
                "otherwise there is no contraction and no Venturi"
            )
        return self
