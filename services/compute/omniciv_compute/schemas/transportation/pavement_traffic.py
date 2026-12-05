"""Input schema for ``transport.pavement_traffic`` — design traffic for a
pavement: AADT, heavy-vehicle share, directional and lane distribution,
truck factor, growth rate and design life → daily ESALs in the design lane,
growth factor and design ESALs W18 (AASHTO 1993 traffic method).

Scope (v0.1.0)
--------------
* One method only — the AASHTO 1993 Guide for Design of Pavement
  Structures traffic method (ESALs). The UK DMRB route (HD 24/06) converts
  traffic to cumulative standard axles with class wear-factor tables and a
  different growth treatment; no closed-form path could be verified from
  the standard itself, so it is NOT implemented here — the ``code`` field
  accepts ``"AASHTO"`` only and the gap is recorded in the module docstring
  and in docs/HANDOVER.md. There is no Eurocode pavement-traffic method.
* The truck factor is supplied by the user (it hides the axle-load spectrum
  and the fourth-power law); this module does not derive it from a vehicle
  classification count.
* Growth is compound at a constant rate — a planning assumption, not a
  measurement. With zero growth the growth factor equals the design life.

Inputs
------
* ``AADT`` — annual average daily traffic (vehicles/day, both directions).
* ``pct_heavy`` — heavy vehicles as a percentage of AADT (0–100). Only
  heavy vehicles damage the pavement; cars count for almost nothing.
* ``directional_distribution`` — share of traffic in the design direction
  (0–1, default 0.5: half the traffic each way).
* ``lane_distribution`` — share of the directional traffic using the design
  lane (0–1, default 0.8: two lanes each way, the outer lane carries 80%).
* ``truck_factor`` — ESALs per heavy vehicle (the mixed heavy traffic
  converted to 80 kN standard axles).
* ``growth_rate`` — traffic growth per year, in percent (e.g. 3.0).
* ``design_life`` — design life in years.
"""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import AxleLoad


class PavementTrafficInput(BaseModel):
    # ── Standard ────────────────────────────────────────────────────────────
    code: Literal["AASHTO"] = Field(
        default="AASHTO",
        description="Design standard: AASHTO 1993 Guide for Design of Pavement Structures (traffic/ESAL method). No other closed-form path is implemented (see module docstring).",
    )

    # ── Traffic ─────────────────────────────────────────────────────────────
    AADT: float = Field(description="Annual average daily traffic, both directions (vehicles/day)", gt=0, le=1000000)
    pct_heavy: float = Field(description="Heavy vehicles as a percentage of AADT (%) — only heavy vehicles damage the pavement", ge=0, le=100)
    directional_distribution: float = Field(
        default=0.5,
        description="Directional distribution DD — share of AADT travelling in the design direction (0–1; 0.5 = half each way)",
        gt=0, le=1,
    )
    lane_distribution: float = Field(
        default=0.8,
        description="Lane distribution factor LDF — share of the directional traffic using the design lane (0–1; 0.8 = two lanes each way)",
        gt=0, le=1,
    )
    truck_factor: float | None = Field(default=None, description="Truck factor TF — ESALs per heavy vehicle (80 kN standard axles). Give this OR axles, not both", gt=0, le=100)
    axles: list[AxleLoad] | None = Field(
        default=None,
        description="H9 — the truck's axle loads (single/tandem/tridem, kN): the truck factor is derived from them by the AASHTO 4th-power rule instead of being given. Give this OR truck_factor, not both. In the unit given by axle_load_unit (default kN)",
    )
    axle_load_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit the axle loads are given in: 'kN' (default) or 'N'. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "PavementTrafficInput":
        if (self.truck_factor is None) == (self.axles is None):
            raise ValueError("give the truck factor truck_factor OR the axle loads (axles), not both and not neither")
        if self.axles is not None and len(self.axles) == 0:
            raise ValueError("the axle list must not be empty")
        # H13 — the axle-load cap is 10,000 kN in the canonical unit.
        if self.axles is not None and any(
            (a.load_kn / 1000.0 if self.axle_load_unit == "N" else a.load_kn) > 10_000 for a in self.axles
        ):
            raise ValueError("each axle load is at most 10,000 kN (10,000,000 N)")
        return self

    # ── Growth and life ─────────────────────────────────────────────────────
    growth_rate: float = Field(description="Traffic growth rate r (percent per year, e.g. 3.0 for 3%)", ge=0, le=50)
    design_life: float = Field(description="Design life n (years)", gt=0, le=100)
