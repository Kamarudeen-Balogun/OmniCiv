"""Input schema for ``env.do_sag`` — the Streeter–Phelps dissolved-oxygen sag
model (Davis & Cornwell, *Introduction to Environmental Engineering*).

Downstream of a waste discharge a river's dissolved oxygen (DO) first falls, as
microbial breakdown of the organic load (biochemical oxygen demand, BOD)
consumes oxygen faster than the surface can reaerate it, then recovers once
reaeration overtakes the fading demand. The Streeter–Phelps model tracks the
oxygen **deficit** ``D = DO_sat − DO`` from the mixed conditions just below the
outfall:

    D(t) = kd·L0/(kr − kd)·(e^(−kd·t) − e^(−kr·t)) + D0·e^(−kr·t)

with ``L0`` the ultimate BOD and ``D0`` the initial deficit at the mix point,
``kd`` the deoxygenation-rate constant and ``kr`` the reaeration-rate constant.
The lowest DO (the "sag") occurs at the critical time ``t_c``; an optional stream
velocity maps that time to a distance downstream.

All quantities are entered in consistent units: concentrations in mg/L, rate
constants per day (base-e), and — optionally — velocity in m/s. Reaeration must
exceed deoxygenation (``kr > kd``) for the deficit to peak and recover, which is
the regime the model describes.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class DoSagInput(BaseModel):
    """Streeter–Phelps oxygen-sag inputs at the mixed point below an outfall."""

    l0: float = Field(
        description="Ultimate carbonaceous BOD L0 at the mix point (mg/L)",
        gt=0.0,
        le=1000.0,
    )
    d0: float = Field(
        default=0.0,
        description="Initial DO deficit D0 = DO_sat − DO at the mix point (mg/L)",
        ge=0.0,
        le=100.0,
    )
    kd: float = Field(
        description="Deoxygenation-rate constant kd (per day, base-e)",
        gt=0.0,
        le=10.0,
    )
    kr: float = Field(
        description="Reaeration-rate constant kr (per day, base-e)",
        gt=0.0,
        le=10.0,
    )
    do_sat: float = Field(
        description="Saturation dissolved oxygen DO_sat at the stream temperature (mg/L)",
        gt=0.0,
        le=20.0,
    )
    velocity: float | None = Field(
        default=None,
        description="Mean stream velocity u (m/s) — maps the critical time to a distance downstream; optional",
        gt=0.0,
        le=10.0,
    )

    @model_validator(mode="after")
    def _validate(self) -> "DoSagInput":
        if self.kr <= self.kd:
            raise ValueError(
                "reaeration must exceed deoxygenation (kr > kd) for a recovering "
                "oxygen sag: at kr = kd the critical-time expression divides by "
                "zero, and at kr < kd the deficit never recovers"
            )
        if self.d0 > self.do_sat:
            raise ValueError(
                "the initial deficit D0 cannot exceed the saturation DO_sat "
                "(that would make the initial dissolved oxygen negative)"
            )
        return self
