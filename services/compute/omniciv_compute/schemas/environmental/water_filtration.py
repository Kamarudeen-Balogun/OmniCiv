"""Input schema for ``env.water_filtration`` — rapid sand filtration sizing:
design flow and filtration rate → total filter area, area per bed (rounded
up to whole m²), the actual rate on the rounded-up beds, the rate with one
bed out of service, and the backwash water per day (plus its share of
production).

Scope (v0.1.0)
--------------
* Two modes, one module. ``solve_for="design"`` sizes the beds from the
  flow and the rate (the bed area is the ANSWER — supplying one is an
  error, use check mode instead). ``solve_for="check"`` verifies beds
  already sized: the bed area is REQUIRED and the module reports whether
  the actual rate stays under the design rate.
* The filtration rate ``v`` and the backwash rate/duration are GIVEN
  design values, not looked up: the standard design rate for rapid sand
  filtration is about 5 m/h (Ten States Standards — Recommended Standards
  for Water Works), but the rate is a design choice the engineer supplies
  and the module never invents a rate table.
* Backwash water is rate × duration × bed area × beds × backwashes per
  bed per day — one backwash per bed per day by default. The module does
  not judge the backwash share; it reports it, and the lesson is that the
  plant is sized on net, not gross, production.
* The rate with one bed out of service is reported alongside the actual
  rate: with one bed down for backwash the remaining beds carry the whole
  flow faster. When that rate exceeds the design rate it is reported as a
  limitation, not a failure — the plant runs faster during backwash, or
  carries a standby bed.
* Slow sand filtration (0.1–0.2 m/h) is the same arithmetic with a slower
  rate — no separate path is needed. Filter-media depth, head loss and
  run length are outside this module.

Inputs
------
* ``flow_m3_day`` — design flow Q (m³/day).
* ``filtration_rate`` — design filtration rate v (m/h).
* ``n_beds`` — number of filter beds.
* ``bed_area`` — area per bed A_f (m²); required in check mode, forbidden
  in design mode.
* ``backwash_rate`` — backwash rate v_bw (m/h, default 30).
* ``backwash_duration_min`` — backwash duration t_bw (minutes, default 10).
* ``backwashes_per_day`` — backwashes per bed per day (default 1).
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class WaterFiltrationInput(BaseModel):
    # ── Mode ────────────────────────────────────────────────────────────────
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design: size the beds from flow + rate (bed_area is the answer); check: verify given beds (bed_area required).",
    )

    # ── Design flow and rate ────────────────────────────────────────────────
    flow_m3_day: float = Field(
        description="Design flow Q — in the unit given by flow_unit (default m³/day); at most 1,000,000 m³/day in any unit",
        gt=0, le=86_400_000_000,
    )
    flow_unit: Literal["m3/day", "L/s", "m3/s"] = Field(
        default="m3/day",
        description="H13 — the unit flow_m3_day is given in: 'm3/day' (default), 'L/s' or 'm3/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    filtration_rate: float = Field(
        description="Design filtration rate v (m/h) — rapid sand about 5 m/h; slow sand 0.1–0.2 m/h",
        gt=0,
        le=50,
    )
    n_beds: int = Field(description="Number of filter beds n", ge=1, le=50)

    # ── Bed area (check mode only) ──────────────────────────────────────────
    bed_area: float | None = Field(
        default=None,
        description="Area per bed A_f (m²) — REQUIRED in check mode, forbidden in design mode (it is the answer there)",
        gt=0,
        le=100_000,
    )

    # ── Backwash ────────────────────────────────────────────────────────────
    backwash_rate: float = Field(
        default=30.0, description="Backwash rate v_bw (m/h)", gt=0, le=100
    )
    backwash_duration_min: float = Field(
        default=10.0, description="Backwash duration t_bw (minutes)", gt=0, le=120
    )
    backwashes_per_day: float = Field(
        default=1.0,
        description="Backwashes per bed per day (one per bed per day by default)",
        ge=0,
        le=24,
    )

    @model_validator(mode="after")
    def _bed_area_matches_mode(self) -> "WaterFiltrationInput":
        # H13 — the flow cap is 1,000,000 m³/day in the canonical unit.
        if self.flow_unit == "m3/day":
            q_m3d = self.flow_m3_day
        elif self.flow_unit == "L/s":
            q_m3d = self.flow_m3_day * 86.4
        else:
            q_m3d = self.flow_m3_day * 86400.0
        if q_m3d > 1_000_000:
            raise ValueError("the design flow is at most 1,000,000 m³/day")
        if self.solve_for == "check" and self.bed_area is None:
            raise ValueError(
                "bed_area is required in check mode — the beds being verified must be given"
            )
        if self.solve_for == "design" and self.bed_area is not None:
            raise ValueError(
                "bed_area is the answer in design mode — omit it, or use solve_for='check' to verify given beds"
            )
        return self
