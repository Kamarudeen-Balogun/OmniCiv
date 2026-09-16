"""Input schema for ``trn.horizontal_curve`` — the **geometric design** of a
highway horizontal (circular) curve from the point-mass equation, for **either
unit system**, answering **whichever design question is asked** (AASHTO,
*A Policy on Geometric Design of Highways and Streets* — the Green Book).

A vehicle rounding a curve of radius ``R`` at speed ``V`` is held by the
super-elevation (banking) ``e`` and the side friction ``f`` mobilised between tyre
and road. Resolving forces on the point-mass model gives the governing relation

    e + f = V² / (g·R)        →     metric:  e + f = V² / (127·R)   (V km/h, R m)
                                    US units: e + f = V² / (15·R)    (V mph,  R ft)

where 127 = 3.6²·g and 15 = g·1.4667² collapse the units. Everything a designer
asks about a curve follows from this one equation by fixing three of {V, R, e, f}
and solving for the fourth — no iteration, every answer a closed form.

This is the DESIGN of the curve (is it safe? how sharp / how banked / how fast?),
distinct from ``svy.circular_curve``, which sets the curve out (tangent length,
chainages, deflection angles) once R and the deflection angle are fixed.

Unit system
-----------
* ``metric``       — V in km/h, R in m, lengths in m; constant 127.
* ``us_customary`` — V in mph, R in ft, lengths in ft; constant 15.

Solve for
---------
* ``min_radius``    — the sharpest (minimum) radius a design speed may use at the
  maximum super-elevation and side friction: R_min = V²/(127·(e_max+f_max)).
* ``superelevation``— the super-elevation a given radius needs at the design speed
  (friction-first closure e = V²/(127R) − f), with the alternative
  super-elevation-first closure (f = V²/(127R) − e_max) also reported.
* ``safe_speed``    — the greatest safe speed on a built curve of radius R and
  super-elevation e: V = √(127·R·(e+f_max)).
* ``side_friction`` — CHECK an existing curve: the side friction a speed demands,
  f = V²/(127R) − e, against the allowable f_max (a utilisation ≤ 1 is safe).

Side friction f_max falls with speed; if not supplied it is taken from the AASHTO
design table for the speed (linear interpolation), and can always be overridden.
An optional stopping sight distance gives the middle-ordinate clearance to a
sight obstruction, M = R[1 − cos(28.65·S/R)]; an optional lane width and relative
gradient give the super-elevation runoff length. A configuration that cannot be
resolved (e.g. a radius too sharp for the speed) is reported honestly.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class HorizontalCurveInput(BaseModel):
    # ── Unit system & question ────────────────────────────────────────────────
    unit_system: Literal["metric", "us_customary"] = Field(
        default="metric",
        description="metric: V in km/h, R in m (constant 127). us_customary: V in mph, R in ft (constant 15).",
    )
    solve_for: Literal["min_radius", "superelevation", "safe_speed", "side_friction"] = Field(
        default="min_radius",
        description="min_radius = sharpest radius for a design speed; superelevation = banking a radius needs; safe_speed = greatest safe speed on a built curve; side_friction = check the friction an existing curve demands",
    )

    # ── Kinematics / geometry ─────────────────────────────────────────────────
    design_speed: Optional[float] = Field(
        default=None,
        description="Design speed V (km/h if metric, mph if us_customary). Required for min_radius, superelevation and side_friction.",
        gt=0, le=200,
    )
    radius: Optional[float] = Field(
        default=None,
        description="Curve radius R at the centre-line (m if metric, ft if us_customary). Required for superelevation, safe_speed and side_friction.",
        gt=0, le=1_000_000,
    )
    superelevation: Optional[float] = Field(
        default=None,
        description="Actual super-elevation rate e of a built curve, as a decimal (0.06 = 6 %). Required for safe_speed and side_friction.",
        ge=-0.10, le=0.50,
    )

    # ── Design limits ─────────────────────────────────────────────────────────
    e_max: float = Field(
        default=0.07,
        description="Maximum super-elevation rate e_max as a decimal (AASHTO 0.04–0.12; 0.06–0.08 typical for highways, lower where ice/urban)",
        gt=0, le=0.12,
    )
    side_friction_max: Optional[float] = Field(
        default=None,
        description="Maximum (allowable) side-friction factor f_max. If omitted, taken from the AASHTO design table for the design speed and interpolated.",
        gt=0, le=0.50,
    )

    # ── Optional sight-distance clearance (middle ordinate) ───────────────────
    sight_distance: Optional[float] = Field(
        default=None,
        description="Required stopping (or passing) sight distance S along the curve (m or ft); if given, the lateral clearance M = R[1 − cos(28.65·S/R)] to a sight obstruction is reported.",
        gt=0, le=100_000,
    )

    # ── Optional super-elevation runoff length ────────────────────────────────
    lane_width: Optional[float] = Field(
        default=None,
        description="Width of one rotated lane w (m or ft); with a relative gradient, gives the super-elevation runoff length L_r = w·n·e/Δ.",
        gt=0, le=30,
    )
    num_lanes_rotated: float = Field(
        default=1.0,
        description="Number of lanes rotated about the axis n (runoff length only)",
        ge=0.5, le=8,
    )
    relative_gradient: Optional[float] = Field(
        default=None,
        description="Maximum relative gradient Δ between the edge and the axis of rotation, as a decimal (e.g. 0.005 = 1/200); AASHTO tabulates Δ against speed. Runoff length only.",
        gt=0, le=0.02,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "HorizontalCurveInput":
        need_speed = {"min_radius", "superelevation", "side_friction"}
        need_radius = {"superelevation", "safe_speed", "side_friction"}
        need_e = {"safe_speed", "side_friction"}

        if self.solve_for in need_speed and self.design_speed is None:
            raise ValueError(f"solve_for='{self.solve_for}' requires the design speed V")
        if self.solve_for in need_radius and self.radius is None:
            raise ValueError(f"solve_for='{self.solve_for}' requires the curve radius R")
        if self.solve_for in need_e and self.superelevation is None:
            raise ValueError(f"solve_for='{self.solve_for}' requires the built super-elevation e")

        if self.side_friction_max is not None and self.side_friction_max <= 0:
            raise ValueError("f_max must be positive")
        if self.lane_width is not None and self.relative_gradient is None:
            raise ValueError("the super-elevation runoff length needs the maximum relative gradient Δ as well as the lane width")
        return self
