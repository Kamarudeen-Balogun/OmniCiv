"""Input schema for ``trn.signal_timing`` — Webster's optimum cycle length
and green splits for a signalised intersection, with an optional
pedestrian minimum green and Webster average delay per approach.

Webster (1958)
--------------
For each phase (approach) i, the flow ratio is y_i = q_i / s_i, where q_i
is the demand flow and s_i the saturation flow (both veh/h). With
Y = Σy_i the sum of the critical flow ratios and L the total lost time
per cycle (s):

    C_o = (1.5·L + 5) / (1 − Y)          optimum cycle length (s)

The practical cycle is C_o rounded **up** to the next 5 s (a signal
controller works in whole seconds and a 5 s step is the usual practice;
the rounding is stated, not hidden). Effective green time is split in
proportion to the flow ratios on the practical cycle:

    g_i = (y_i / Y) · (C − L)

so the greens sum to C − L exactly.

Oversaturation: when Y ≥ 1 no Webster cycle exists — the intersection
cannot clear the demand in any cycle length, and the formula divides by
zero or goes negative. That is refused (anomaly), never returned as a
meaningless number.

Pedestrian minimum green (optional): for the phase named in
``pedestrian_phase``, the minimum green is the crossing time
t_ped = crossing distance / walking speed (default walking speed
1.2 m/s — an assumption, changeable). The allocated green is checked
against it.

Webster average delay per approach (optional output, same formula):
with λ_i = g_i / C, x_i = q_i / (λ_i·s_i) the degree of saturation and
q_i in veh/s,

    d_i = C(1−λ)² / (2(1−λx)) + x² / (2q(1−x))
          − 0.65·(C/q²)^(1/3)·x^(2+5λ)     (seconds per vehicle)

Delay is defined only while x < 1; an approach with x ≥ 1 has no
finite Webster delay and is reported as such (anomaly on that check,
greens still reported).

Scope: an isolated fixed-time intersection with the critical movements
supplied as phases. Coordination, actuated control, protected/permitted
left turns, platoon arrivals and pedestrian-only phases are outside
this module — the saturation flows are supplied, not derived from lane
geometry.
"""
from __future__ import annotations

from typing import List, Optional

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class SignalPhaseInput(BaseModel):
    name: str = Field(description="Phase / approach name, e.g. 'North–South'", min_length=1, max_length=80)
    demand_flow: float = Field(description="Demand flow q (veh/h) on the critical movement of this phase", gt=0, le=100_000)
    saturation_flow: float = Field(description="Saturation flow s (veh/h) — the discharge rate at saturation on this phase", gt=0, le=100_000)


class SignalTimingInput(BaseModel):
    phases: List[SignalPhaseInput] = Field(
        description="Critical phases of the intersection (at least two); one phase per conflicting movement group",
        min_length=2,
    )
    lost_time_total: float = Field(
        description="Total lost time per cycle L (s) — start-up lost time plus clearance (all-red) over all phases",
        gt=0, le=60,
    )
    pedestrian_phase: Optional[str] = Field(
        default=None, description="Name of the phase whose green must also serve pedestrians (must match a phase name)",
    )
    pedestrian_crossing_distance: Optional[float] = Field(
        default=None, description="Pedestrian crossing distance — in the unit given by crossing_unit (default m); for the pedestrian phase", gt=0, le=200_000,
    )
    crossing_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit pedestrian_crossing_distance is given in: 'm' (default) or 'mm'. Converted explicitly in the steps, never silently assumed",
    )
    pedestrian_walk_speed: float = Field(
        default=1.2,
        description="Pedestrian walking speed (m/s). Default 1.2 m/s is an assumption — change it for elderly / school crossings.",
        gt=0, le=3,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SignalTimingInput":
        names = [p.name for p in self.phases]
        if len(set(names)) != len(names):
            raise ValueError("phase names must be unique")
        for p in self.phases:
            if p.demand_flow >= p.saturation_flow:
                raise ValueError(
                    f"phase '{p.name}': demand flow ({p.demand_flow:g} veh/h) must be below "
                    f"saturation flow ({p.saturation_flow:g} veh/h) — a single phase cannot clear more than it discharges"
                )
        if self.pedestrian_crossing_distance is not None and self.pedestrian_phase is None:
            raise ValueError("a pedestrian crossing distance needs pedestrian_phase to say which phase serves it")
        if self.pedestrian_phase is not None and self.pedestrian_phase not in names:
            raise ValueError(f"pedestrian_phase '{self.pedestrian_phase}' does not match any phase name")
        # H13 — the crossing-distance cap is 200 m in the canonical unit.
        if self.pedestrian_crossing_distance is not None and (
            self.pedestrian_crossing_distance / 1000.0 if self.crossing_unit == "mm" else self.pedestrian_crossing_distance
        ) > 200:
            raise ValueError("the pedestrian crossing distance is at most 200 m (200,000 mm)")
        return self
