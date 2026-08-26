"""Input schema for `struct.rc_beam_flexure` — ultimate moment of resistance of
a singly-reinforced rectangular reinforced-concrete section (EC2 / BS EN 1992-1-1).

A rectangular beam of width ``b`` and effective depth ``d`` (to the centroid of
the tension steel) is reinforced with a tension-steel area ``A_s``. Under the
EC2 rectangular concrete stress block the section develops a design moment of
resistance ``M_Rd``. The concrete is characterised by its cylinder strength
``f_ck`` and the steel by its yield strength ``f_yk``; the usual EC2 partial
factors (γ_c = 1.5, γ_s = 1.15, α_cc = 0.85) are exposed with those defaults so
they can be overridden for other national annexes.

Lengths are in millimetres, strengths in MPa (N/mm²). Only a singly-reinforced
section is handled: if the required neutral-axis depth exceeds the ductility
limit the result flags that compression reinforcement would be needed rather
than silently returning an over-reinforced capacity.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class RcBeamFlexureInput(BaseModel):
    b: float = Field(description="Section width b (mm)", gt=0, le=100000)
    d: float = Field(description="Effective depth d to the tension-steel centroid (mm)", gt=0, le=100000)
    As: float = Field(description="Area of tension reinforcement A_s (mm²)", gt=0, le=1000000)
    fck: float = Field(description="Characteristic concrete cylinder strength f_ck (MPa)", gt=0, le=90)
    fyk: float = Field(description="Characteristic steel yield strength f_yk (MPa)", gt=0, le=1000)

    # EC2 partial / combination factors — defaults are the recommended values.
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s", gt=0, le=3)
    alpha_cc: float = Field(
        default=0.85,
        description="Coefficient for long-term/loading effects on concrete strength α_cc",
        gt=0,
        le=1,
    )
