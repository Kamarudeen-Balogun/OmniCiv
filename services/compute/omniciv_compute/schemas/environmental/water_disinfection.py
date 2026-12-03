"""Input schema for ``env.water_disinfection`` — chlorination: chlorine
demand plus the required residual → the dose D; contact time t → the CT
achieved against a GIVEN required CT; daily chlorine use M = Q × D.

Scope (v0.1.0)
--------------
* The dose is demand + residual: dosing to the demand alone leaves zero
  residual at the tap, and the residual is what keeps the water safe on
  the way there.
* CT is concentration × contact time, with C taken as the applied dose D
  — the reading used in the worked example, stated as an assumption in
  the module: the regulated C is the residual at the contact-tank outlet,
  which would give a lower CT. A design checked this way should confirm
  the outlet residual.
* The required CT is a GIVEN input, never looked up: the CT tables (USEPA
  Surface Water Treatment Rules — CT for Giardia and virus inactivation
  by temperature and pH) are regulatory tables this module does not
  reproduce. The worked value, 45 mg·min/L, is the 3-log Giardia
  requirement at 10 °C, supplied as the example's given CT_req.
* The margin (CT − CT_req) is reported honestly — the worked plant meets
  its requirement exactly, with zero margin. A negative margin fails the
  check; a zero margin passes with a limitation, never silently.
* Temperature and pH change the required CT (colder water raises it) —
  the module takes CT_req as given and does NOT adjust it. Chlorine decay
  along the distribution system is outside this module.

Inputs
------
* ``flow_m3_day`` — design flow Q (m³/day).
* ``chlorine_demand`` — chlorine demand (mg/L).
* ``residual_required`` — required free chlorine residual at the tap (mg/L).
* ``contact_time_min`` — contact time t in the clear-water tank (minutes).
* ``ct_required`` — required CT (mg·min/L), a given regulatory value.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class WaterDisinfectionInput(BaseModel):
    # ── Plant and demand ────────────────────────────────────────────────────
    flow_m3_day: float = Field(description="Design flow Q (m³/day)", gt=0, le=1_000_000)
    chlorine_demand: float = Field(
        description="Chlorine demand — what the water itself consumes (mg/L)", ge=0, le=20
    )
    residual_required: float = Field(
        description="Required free chlorine residual at the tap (mg/L) — WHO 0.2–0.5 mg/L",
        ge=0,
        le=5,
    )

    # ── Contact and requirement ─────────────────────────────────────────────
    contact_time_min: float = Field(
        description="Contact time t in the clear-water tank at peak flow (minutes)",
        gt=0,
        le=1440,
    )
    ct_required: float = Field(
        description="Required CT (mg·min/L) — a GIVEN regulatory value, e.g. 45 for 3-log Giardia at 10 °C",
        gt=0,
        le=10000,
    )
