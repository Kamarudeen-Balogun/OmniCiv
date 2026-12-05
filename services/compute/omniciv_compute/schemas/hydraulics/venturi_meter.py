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

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class VenturiMeterInput(BaseModel):
    D1: float = Field(
        description="Upstream pipe diameter — in the unit given by D1_unit (default m); at most 100 m in either unit",
        gt=0, le=100_000,
    )
    D1_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit D1 is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    D2: float = Field(
        description="Throat diameter; must be smaller than D1 — in the unit given by D2_unit (default m); at most 100 m in either unit",
        gt=0, le=100_000,
    )
    D2_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit D2 is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    Q: float = Field(
        description="Discharge — in the unit given by Q_unit (default m³/s); at most 1,000,000 m³/s in either unit",
        gt=0, le=1_000_000_000,
    )
    Q_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit Q is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    rho: float = Field(default=1000.0, description="Fluid density ρ (kg/m³)", gt=0, le=100_000)
    g: float = Field(default=9.81, description="Gravitational acceleration (m/s²)", gt=0, le=100)

    @model_validator(mode="after")
    def _throat_narrower_than_pipe(self) -> "VenturiMeterInput":
        # H13 — the diameter caps are 100 m and the flow cap 1,000,000 m³/s,
        # in the canonical units; the throat comparison is canonical too.
        d1_m = self.D1 / 1000.0 if self.D1_unit == "mm" else self.D1
        if d1_m > 100:
            raise ValueError("the upstream diameter is at most 100 m (100,000 mm)")
        d2_m = self.D2 / 1000.0 if self.D2_unit == "mm" else self.D2
        if d2_m > 100:
            raise ValueError("the throat diameter is at most 100 m (100,000 mm)")
        q_si = self.Q / 1000.0 if self.Q_unit == "L/s" else self.Q
        if q_si > 1_000_000:
            raise ValueError("the discharge is at most 1,000,000 m³/s")
        if d2_m >= d1_m:
            raise ValueError(
                "the throat diameter D2 must be smaller than the upstream diameter D1 — "
                "otherwise there is no contraction and no Venturi"
            )
        return self
