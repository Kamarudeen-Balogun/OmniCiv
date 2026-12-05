"""Input schema for ``env.water_disinfection`` — chlorination: chlorine
demand plus the required residual → the dose D; contact time t → the CT
achieved against a required CT; daily chlorine use M = Q × D.

Scope (v0.1.0)
--------------
* The dose is demand + residual: dosing to the demand alone leaves zero
  residual at the tap, and the residual is what keeps the water safe on
  the way there.
* CT is concentration × contact time, with C taken as the RESIDUAL at the
  contact-tank outlet — the regulated definition (40 CFR 141.2) — NOT the
  applied dose D. Using the dose overstated the worked plant's CT threefold
  (45 instead of 15); audit S12 fixed this.
* The required CT comes from the USEPA CT table for 3-log Giardia by free
  chlorine (LT1ESWTR Disinfection Profiling and Benchmarking Technical
  Guidance Manual, EPA 816-R-03-004, Appendix B, Table B-1 — the same
  table as the 1991 Guidance Manual Table D-3, 40 CFR 141.74(b)(3) Tables
  1.1–1.6) when the temperature and pH are given: the module interpolates
  linearly between the table's rows (residual), columns (pH) and
  temperature tables, and scales the 3-log value by log_removal / 3 for
  other log removals. A CT_req supplied directly always wins — for any
  other organism or disinfectant, supply it from the applicable table.
  The old worked value, 45 mg·min/L, was roughly the 25 °C value, not the
  10 °C one; at 10 °C and pH 7.0 the table says 112 at 1.0 mg/L residual
  (audit S13).
* The margin (CT − CT_req) is reported honestly — the worked plant FAILS
  its requirement (CT 15 against CT_req 106, short by 91). A negative
  margin fails the check; a zero margin passes with a limitation, never
  silently.
* The lookup covers Table B-1 only: 3-log Giardia by free chlorine,
  temperature 0.5–25 °C, pH 6.0–9.0, residual ≤ 3.0 mg/L. Outside that
  range — or for any other organism or disinfectant — CT_req must be
  supplied directly. Nothing is invented: a lookup the table cannot
  answer is a validation error, not a guessed value.
* Chlorine decay along the distribution system is outside this module.

Inputs
------
* ``flow_m3_day`` — design flow Q (m³/day).
* ``chlorine_demand`` — chlorine demand (mg/L).
* ``residual_required`` — required free chlorine residual at the tap (mg/L).
* ``contact_time_min`` — contact time t in the clear-water tank (minutes).
* ``ct_required`` — required CT (mg·min/L), a given regulatory value.
  Supply this OR the lookup conditions below — never neither.
* ``temperature_c`` — water temperature (°C), for the Table B-1 lookup.
* ``ph`` — water pH, for the Table B-1 lookup.
* ``log_removal`` — log inactivation required (default 3.0 for Giardia);
  the 3-log table value scales by log_removal / 3.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class WaterDisinfectionInput(BaseModel):
    # ── Plant and demand ────────────────────────────────────────────────────
    flow_m3_day: float = Field(
        description="Design flow Q — in the unit given by flow_unit (default m³/day); at most 1,000,000 m³/day in any unit",
        gt=0, le=86_400_000_000,
    )
    flow_unit: Literal["m3/day", "L/s", "m3/s"] = Field(
        default="m3/day",
        description="H13 — the unit flow_m3_day is given in: 'm3/day' (default), 'L/s' or 'm3/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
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
    ct_required: float | None = Field(
        default=None,
        description=(
            "Required CT (mg·min/L) — a GIVEN regulatory value. Supply this, "
            "or the temperature and pH below for the Table B-1 lookup."
        ),
        gt=0,
        le=10000,
    )
    temperature_c: float | None = Field(
        default=None,
        description="Water temperature (°C) for the Table B-1 lookup (0.5–25 °C)",
        ge=0,
        le=25,
    )
    ph: float | None = Field(
        default=None,
        description="Water pH for the Table B-1 lookup (6.0–9.0)",
        ge=0,
        le=14,
    )
    log_removal: float = Field(
        default=3.0,
        description="Log inactivation required — 3.0 for 3-log Giardia (the table's own basis)",
        gt=0,
        le=3.0,
    )

    @model_validator(mode="after")
    def _requirement_source(self) -> "WaterDisinfectionInput":
        # H13 — the flow cap is 1,000,000 m³/day in the canonical unit.
        if self.flow_unit == "m3/day":
            q_m3d = self.flow_m3_day
        elif self.flow_unit == "L/s":
            q_m3d = self.flow_m3_day * 86.4
        else:
            q_m3d = self.flow_m3_day * 86400.0
        if q_m3d > 1_000_000:
            raise ValueError("the design flow is at most 1,000,000 m³/day")
        if self.ct_required is not None:
            # A given CT_req wins; the lookup conditions, if also supplied,
            # are simply not used.
            return self
        if self.temperature_c is None or self.ph is None:
            raise ValueError(
                "supply either ct_required or both temperature_c and ph "
                "so CT_req can be read from Table B-1"
            )
        if not 6.0 <= self.ph <= 9.0:
            raise ValueError(
                f"Table B-1 covers pH 6.0–9.0; pH {self.ph:g} is outside it — "
                "supply ct_required directly"
            )
        if self.temperature_c > 25:
            raise ValueError(
                "Table B-1 covers 0.5–25 °C; supply ct_required directly "
                "for a warmer water"
            )
        if self.residual_required > 3.0:
            raise ValueError(
                "Table B-1 covers residuals up to 3.0 mg/L; supply "
                "ct_required directly for a higher residual"
            )
        return self
