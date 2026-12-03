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

from pydantic import BaseModel, Field


class HydrostaticPressureInput(BaseModel):
    rho: float = Field(default=1000.0, description="Fluid density ρ (kg/m³)", gt=0, le=100_000)
    g: float = Field(default=9.81, description="Gravitational acceleration (m/s²)", gt=0, le=100)
    depth: float = Field(description="Depth h (m) at which the gauge pressure is reported", gt=0, le=10_000)
    top_depth: float = Field(description="Gate top edge below the free surface (m)", ge=0, le=10_000)
    gate_height: float = Field(description="Gate height (m)", gt=0, le=10_000)
    gate_width: float = Field(description="Gate width (m)", gt=0, le=10_000)
    p_atm: float = Field(default=101.3, description="Atmospheric pressure (kPa)", gt=0, le=10_000)
