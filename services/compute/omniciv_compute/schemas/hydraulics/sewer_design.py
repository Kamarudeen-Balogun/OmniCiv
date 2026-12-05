"""Input schema for `hyd.sewer_design` — gravity sewer design for circular
pipes by the Manning equation (the circular-geometry kernel is REUSED from
``hyd.manning`` — ``_geometry`` and ``_solve_normal_depth`` —
so a sewer flow computed here agrees with a Manning flow computed there
for the same pipe, depth, roughness and slope).

    fill angle:    θ = 2·arccos(1 − 2y/D)
    flow area:     A = (D²/8)(θ − sin θ)
    wetted perim:  P = D·θ/2
    hyd. radius:   R = A / P
    velocity:      V = (1/n)·R^(2/3)·S^(1/2)        (Manning)
    discharge:     Q = V·A                          (continuity)

Solve-for
---------
* ``check`` — CHECK a built pipe: given diameter, roughness and slope, the
  discharge and velocity at a stated depth (default full-bore) and at full
  bore, against the self-cleansing and maximum velocities.
* ``diameter`` — DESIGN the diameter: given the design flow, roughness and
  slope, the smallest standard diameter whose full-bore capacity carries
  the design flow, with the actual flow depth at the design flow (solved by
  the Manning normal-depth bisection) and the velocity at that depth.
* ``slope`` — DESIGN the slope: given the design flow, diameter and
  roughness, the bed slope that carries the design flow at a stated design
  fill (default 0.80 D), from the closed-form Manning inversion
  S = (Q·n / (A·R^(2/3)))².

Velocity limits
---------------
The self-cleansing minimum and the maximum (default 3.0 m/s, above
which scour of the pipe wall and joints becomes a risk) are
user-settable design criteria, stated as assumptions. The minimum
depends on the sewer type, per Water UK's Sewerage Sector Guidance,
Appendix C (Design and Construction Guidance): a **foul** sewer must
reach **0.75 m/s at one-third of the design flow** (§C7.2.3(3)), and a
**surface-water** sewer must reach **1.0 m/s at pipe-full flow**
(§B6(9)). An explicit ``v_min`` overrides the type default. A velocity
below the self-cleansing minimum means solids settle in the pipe, and
a pipe that cannot carry the design flow without surcharging (y > D)
is refused: both are returned as anomalies, never silently passed.

Standard diameters (m) are the nominal sizes the design picks from:
150, 225, 300, 375, 450, 525, 600, 750, 900, 1050, 1200 mm.

SI units throughout (m, m/s, m³/s; slope dimensionless m/m).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult


class SewerDesignInput(BaseModel):
    # ── Question ──────────────────────────────────────────────────────────────
    solve_for: Literal["check", "diameter", "slope"] = Field(
        default="check",
        description="check = discharge/velocity of a given pipe at a stated depth · diameter = smallest standard diameter carrying the design flow · slope = bed slope carrying the design flow at the design fill",
    )

    # ── Flow ──────────────────────────────────────────────────────────────────
    Q_design: Optional[float] = Field(
        default=None,
        description="Design flow Q — in the unit given by Q_unit (default m³/s); at most 1,000,000 m³/s in any unit. Give this OR upstream, not both",
        gt=0, le=1e12,
    )
    Q_unit: Literal["m3/s", "L/s", "m3/day"] = Field(
        default="m3/s",
        description="H13 — the unit Q_design is given in: 'm3/s' (default), 'L/s' or 'm3/day' as the exam states it. Converted explicitly in the steps, never silently assumed. Only applies to the direct Q_design; a carried-forward Qp is already in m³/s",
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the design flow carried forward from hyd.rational_runoff (output_key 'Qp', in m³/s): the catchment peak flow feeds this sewer design instead of being re-typed. Give this OR Q_design, not both",
    )

    # ── Pipe ──────────────────────────────────────────────────────────────────
    D: Optional[float] = Field(
        default=None,
        description="Pipe internal diameter D (m) — required when checking or solving for slope; the unknown when solving for diameter",
        gt=0, le=10,
    )
    n: float = Field(
        default=0.013,
        description="Manning roughness n (s·m^(-1/3)); default 0.013 = concrete (changeable). Typical: PVC 0.009, concrete 0.013, clay 0.015",
        gt=0, le=0.2,
    )
    bed_slope: Optional[float] = Field(
        default=None,
        description="Bed slope S (m/m) — required when checking or solving for diameter; the unknown when solving for slope",
        gt=0, le=1,
    )

    # ── Depth ─────────────────────────────────────────────────────────────────
    depth_ratio: Optional[float] = Field(
        default=None,
        description="Flow depth as a fraction of the diameter y/D. Check mode: the depth the flow is evaluated at (default 1.0 = full bore). Slope mode: the design fill at the design flow (default 0.80). Unused in diameter mode (the depth is solved)",
        gt=0, le=1,
    )

    # ── Sewer type ────────────────────────────────────────────────────────────
    sewer_type: Literal["foul", "surface_water"] = Field(
        default="foul",
        description="foul = gravity foul sewer (self-cleansing 0.75 m/s at one-third design flow, Sewerage Sector Guidance App. C §C7.2.3(3)) · surface_water = surface-water sewer (self-cleansing 1.0 m/s at pipe-full flow, §B6(9))",
    )

    # ── Velocity limits (design criteria, changeable) ─────────────────────────
    v_min: Optional[float] = Field(
        default=None,
        description="Explicit self-cleansing minimum velocity (m/s); when omitted the sewer-type default applies (foul 0.75 m/s, surface water 1.0 m/s). An explicit value overrides the type default",
        gt=0, le=10,
    )
    v_max: float = Field(
        default=3.0,
        description="Maximum velocity (m/s); default 3.0 — above this, scour of the pipe wall and joints becomes a risk (changeable)",
        gt=0, le=20,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SewerDesignInput":
        # H6 — one design-flow path: a direct Q_design or the carried-forward
        # catchment peak flow.
        if self.upstream is not None:
            if self.Q_design is not None:
                raise ValueError("give the design flow Q_design OR the carried-forward result (upstream), not both")
            if self.upstream.output_key != "Qp":
                raise ValueError(f"this module can only carry forward a rational-runoff 'Qp' result, not '{self.upstream.output_key}'")
            if self.upstream.unit != "m³/s":
                raise ValueError(f"the carried design flow must be in 'm³/s', not '{self.upstream.unit}'")
        has_flow = self.Q_design is not None or self.upstream is not None
        # H13 — the flow cap is 1,000,000 m³/s in the canonical unit.
        if self.Q_design is not None:
            q_si = {"m3/s": self.Q_design, "L/s": self.Q_design / 1000.0, "m3/day": self.Q_design / 86400.0}[self.Q_unit]
            if q_si > 1_000_000:
                raise ValueError("the design flow is at most 1,000,000 m³/s")
        if self.solve_for == "check":
            if self.D is None:
                raise ValueError("checking a sewer requires the pipe diameter D")
            if self.bed_slope is None:
                raise ValueError("checking a sewer requires the bed slope bed_slope")
        elif self.solve_for == "diameter":
            if not has_flow:
                raise ValueError("solving for the diameter requires the design flow Q_design (or the carried-forward result)")
            if self.bed_slope is None:
                raise ValueError("solving for the diameter requires the bed slope bed_slope")
        elif self.solve_for == "slope":
            if not has_flow:
                raise ValueError("solving for the slope requires the design flow Q_design (or the carried-forward result)")
            if self.D is None:
                raise ValueError("solving for the slope requires the pipe diameter D")
        return self
