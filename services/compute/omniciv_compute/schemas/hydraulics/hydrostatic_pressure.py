"""Input schema for ``hyd.hydrostatic_pressure`` — gauge pressure at a
depth, the total force on a vertical submerged gate, absolute pressure,
and the pressure head (White, *Fluid Mechanics*).

Scope (v0.1.0)
--------------
* ``rho`` — fluid density ρ (kg/m³, default water 1000); ``g`` —
  gravity (m/s², default 9.81); ``depth`` — the depth h (m) at which
  the gauge pressure is reported.
* ``top_depth`` — the gate's top edge below the free surface (m);
  ``gate_height`` — the gate's vertical extent (m); ``gate_width`` —
  the gate's width (m, into the page). The gate is vertical, so its
  centroid sits at ``top_depth + gate_height / 2`` and the pressure
  distribution on it is a triangle (zero at the surface, maximum at
  the bottom).
* ``p_atm`` — atmospheric pressure (kPa, default 101.3); gauge
  pressure drives the force, because the atmosphere presses on the
  gate's dry side too and the two atmospheric pushes cancel.
* The reported pressure depth ``depth`` is independent of the gate
  geometry: the hand example reports the pressure at 5 m while the
  gate's bottom edge is at 4 m.
* Left out and flagged: inclined surfaces (centre of pressure and the
  moment about a hinge — an inclined gate needs y_p, not implemented).

Inputs
------
* ``rho`` — fluid density ρ (kg/m³).
* ``g`` — gravitational acceleration (m/s²).
* ``depth`` — depth h (m) at which the gauge pressure is reported.
* ``top_depth`` — gate top edge below the free surface (m).
* ``gate_height`` — gate height (m).
* ``gate_width`` — gate width (m).
* ``p_atm`` — atmospheric pressure (kPa).
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class HydrostaticPressureInput(BaseModel):
    rho: float = Field(default=1000.0, description="Fluid density ρ (kg/m³)", gt=0, le=100_000)
    g: float = Field(default=9.81, description="Gravitational acceleration (m/s²)", gt=0, le=100)
    depth: float = Field(
        description="Depth h at which the gauge pressure is reported — in the unit given by depth_unit (default m); at most 10,000 m in either unit",
        gt=0, le=10_000_000,
    )
    depth_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit depth is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    top_depth: float = Field(
        description="Gate top edge below the free surface — in the unit given by top_depth_unit (default m); at most 10,000 m in either unit",
        ge=0, le=10_000_000,
    )
    top_depth_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit top_depth is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    gate_height: float = Field(
        description="Gate height — in the unit given by gate_height_unit (default m); at most 10,000 m in either unit",
        gt=0, le=10_000_000,
    )
    gate_height_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit gate_height is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    gate_width: float = Field(
        description="Gate width — in the unit given by gate_width_unit (default m); at most 10,000 m in either unit",
        gt=0, le=10_000_000,
    )
    gate_width_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit gate_width is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    p_atm: float = Field(
        default=101.3,
        description="Atmospheric pressure — in the unit given by p_atm_unit (default kPa); at most 10,000 kPa in either unit",
        gt=0, le=10_000_000,
    )
    p_atm_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit p_atm is given in: 'kPa' (default) or 'MPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _caps(self) -> "HydrostaticPressureInput":
        # H13 — the depth caps are 10,000 m and the pressure cap 10,000 kPa,
        # in the canonical units.
        for name, unit_name in (
            ("depth", "depth_unit"),
            ("top_depth", "top_depth_unit"),
            ("gate_height", "gate_height_unit"),
            ("gate_width", "gate_width_unit"),
        ):
            v = getattr(self, name)
            if getattr(self, unit_name) == "mm":
                v = v / 1000.0
            if v > 10_000:
                raise ValueError(f"{name} is at most 10,000 m (10,000,000 mm)")
        p_kpa = self.p_atm * 1000.0 if self.p_atm_unit == "MPa" else self.p_atm
        if p_kpa > 10_000:
            raise ValueError("the atmospheric pressure is at most 10,000 kPa (10 MPa)")
        return self
