"""Input schema for ``math.beam_ode`` — the beam equation: integrating to
the deflection (Kreyszig, *Advanced Engineering Mathematics*, Part A).

Scope (v0.1.0)
--------------
* ``span_m`` — span L (m) between the pin (A) and roller (B).
* ``udl_kn_m`` — full-span uniformly distributed load w (kN/m), downward
  positive. w = 0 is refused: an unloaded beam does not deflect.
* ``ei_knm2`` — flexural rigidity EI (kN·m²), ASSUMED for the worked
  example (not measured) — the lesson states this, and the module does
  not pretend otherwise. EI ≤ 0 is refused.

The closed form is for the simply-supported beam under a full-span UDL
only; any other beam stays with the general beam module
(``struct.beam_simply_supported``), which double-integrates M/EI
numerically.

Inputs
------
* ``span_m`` — span L (m).
* ``udl_kn_m`` — uniform load w (kN/m), non-zero.
* ``ei_knm2`` — flexural rigidity EI (kN·m²).
"""
from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class BeamOdeInput(BaseModel):
    span_m: float = Field(description="Span L between supports (m)", gt=0, le=1000)
    udl_kn_m: float = Field(
        description="Full-span uniformly distributed load w (kN/m), downward positive, non-zero",
        ge=-1_000_000,
        le=1_000_000,
    )
    ei_knm2: float = Field(
        description="Flexural rigidity EI (kN·m²), assumed for the worked example",
        gt=0,
        le=1_000_000_000,
    )

    @field_validator("udl_kn_m")
    @classmethod
    def _nonzero_udl(cls, v: float) -> float:
        if v == 0:
            raise ValueError("uniform load w must be non-zero — an unloaded beam does not deflect")
        return v
