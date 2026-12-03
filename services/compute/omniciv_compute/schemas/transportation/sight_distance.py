"""Input schema for ``trn.sight_distance`` — stopping, decision and passing
sight distance on a highway (AASHTO, *A Policy on Geometric Design of
Highways and Streets* — the Green Book).

Stopping sight distance (SSD) is the distance a driver needs to see an
object, react, and stop:

    SSD = perception–reaction distance + braking distance
    metric:  SSD = 0.278·V·t + V² / (254·(f ± G))    (V km/h, SSD m)
    US:      SSD = 1.47·V·t + V² / (30·(f ± G))      (V mph, SSD ft)

where V is the design speed, t the perception–reaction time, f the
coefficient of braking friction (wet pavement) and G the grade as a
decimal, **positive uphill** (the grade helps braking uphill and hurts
it downhill, so the denominator is f + G with G signed). The constants
0.278 (= 1000/3600) and 254 (= 2·g·3.6², g = 9.81 m/s²) fold in the
unit conversions; 1.47 and 30 are the US-customary equivalents.

Assumed values, stated plainly and changeable
----------------------------------------------
* ``reaction_time`` defaults to **2.5 s** (the AASHTO design value).
* ``friction`` defaults to **0.35** (wet-pavement braking friction).
  Both are assumptions, not measurements — supply the project values
  when they are known.

Decision sight distance (DSD) is the same formula with a longer
perception–reaction time for a decision manoeuvre; it is reported only
when ``decision_time`` is supplied, because the AASHTO decision times
depend on the manoeuvre and are tabulated, not a single formula value —
no decision time is invented here.

Passing sight distance (PSD) is the AASHTO four-part overtaking
manoeuvre, reported only when **all** of its inputs are supplied:

    d1 = 0.278·t1·(V − m + a·t1/2)   initial manoeuvre (perceive, react,
                                     accelerate into the opposing lane)
    d2 = 0.278·V·t2                  distance in the opposing lane
    d3 = clearance distance (supplied, m or ft)
    d4 = 0.278·V_opp·t2              distance the opposing vehicle travels
    PSD = d1 + d2 + d3 + d4

where V is the passing vehicle's speed, m the speed differential between
the passing and overtaken vehicles, a the average acceleration, t1 the
initial-manoeuvre time, t2 the time occupying the opposing lane and
V_opp the opposing vehicle's speed. The US form uses 1.47 in place of
0.278. No phase time or clearance is assumed — the whole PSD group is
all-or-nothing.

An optional ``provided_sight_distance`` checks an existing sight
distance against the required SSD.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class SightDistanceInput(BaseModel):
    unit_system: Literal["metric", "us_customary"] = Field(
        default="metric",
        description="metric: V in km/h, distances in m (constants 0.278 and 254). us_customary: V in mph, distances in ft (constants 1.47 and 30).",
    )
    design_speed: float = Field(
        description="Design speed V (km/h if metric, mph if us_customary)",
        gt=0, le=200,
    )
    reaction_time: float = Field(
        default=2.5,
        description="Perception–reaction time t (s). Default 2.5 s is the AASHTO design value — an assumption, change it when the project value is known.",
        gt=0, le=10,
    )
    friction: float = Field(
        default=0.35,
        description="Coefficient of braking friction f (wet pavement). Default 0.35 is an assumed value — supply the project value when known.",
        gt=0, le=1.0,
    )
    grade_percent: float = Field(
        default=0.0,
        description="Grade in percent, signed: positive uphill (+ helps braking), negative downhill (− hurts braking).",
        ge=-30, le=30,
    )
    provided_sight_distance: Optional[float] = Field(
        default=None,
        description="Sight distance actually available on the road (m or ft); if given, it is checked against the required SSD.",
        gt=0, le=100_000,
    )
    # ── Decision sight distance (optional) ─────────────────────────────────
    decision_time: Optional[float] = Field(
        default=None,
        description="Perception–reaction time for a decision manoeuvre t_dec (s). DSD is reported only when this is supplied — no decision time is assumed.",
        gt=0, le=20,
    )
    # ── Passing sight distance (optional, all-or-nothing) ──────────────────
    passing_t1: Optional[float] = Field(
        default=None, description="Initial-manoeuvre time t1 (s) for PSD", gt=0, le=30,
    )
    passing_speed_diff: Optional[float] = Field(
        default=None, description="Speed differential m between passing and overtaken vehicles (km/h or mph)", gt=0, le=100,
    )
    passing_accel: Optional[float] = Field(
        default=None, description="Average acceleration a during the initial manoeuvre (km/h per s, or mph per s)", gt=0, le=20,
    )
    passing_t2: Optional[float] = Field(
        default=None, description="Time occupying the opposing lane t2 (s) for PSD", gt=0, le=60,
    )
    opposing_speed: Optional[float] = Field(
        default=None, description="Opposing vehicle's speed V_opp (km/h or mph)", gt=0, le=200,
    )
    passing_clearance: Optional[float] = Field(
        default=None, description="Clearance distance d3 between the passing vehicle and the opposing vehicle at the end of the manoeuvre (m or ft)", gt=0, le=1000,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SightDistanceInput":
        psd = [
            self.passing_t1, self.passing_speed_diff, self.passing_accel,
            self.passing_t2, self.opposing_speed, self.passing_clearance,
        ]
        given = [v for v in psd if v is not None]
        if given and len(given) != len(psd):
            raise ValueError(
                "passing sight distance needs all six passing inputs "
                "(passing_t1, passing_speed_diff, passing_accel, passing_t2, "
                "opposing_speed, passing_clearance) — no phase time or clearance is assumed"
            )
        if self.friction + self.grade_percent / 100.0 <= 0:
            raise ValueError(
                "f + grade must stay positive — on a steep downgrade the braking "
                "friction cannot overcome the grade, so no stopping distance exists"
            )
        return self
