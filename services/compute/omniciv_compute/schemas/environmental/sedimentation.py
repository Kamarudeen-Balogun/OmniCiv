"""Input schema for ``env.sedimentation`` — discrete (Type I) particle settling in
a sedimentation basin (grit chamber, plain settling tank, primary clarifier), for
**any particle / fluid / basin configuration** and solving for **whichever quantity
is unknown**.

A discrete particle falling through still water accelerates until drag balances its
submerged weight, then falls at a constant **terminal settling velocity** ``vs``.
From a force balance on a sphere,

    vs = sqrt( 4·g·(ρp − ρ)·d / (3·C_D·ρ) )

where the drag coefficient ``C_D`` depends on the particle Reynolds number
``Re_p = vs·d/ν``. Three regimes follow:

* **Stokes** (laminar, ``Re_p ≤ 1``): ``C_D = 24/Re_p`` gives the closed form
  ``vs = g·(ρp − ρ)·d² / (18·μ)``.
* **Transitional** (``1 < Re_p < 1000``): ``C_D = 24/Re_p + 3/√Re_p + 0.34`` — vs is
  implicit (C_D depends on the velocity being solved for) and found by iteration.
* **Newton** (turbulent, ``Re_p ≥ 1000``): ``C_D → ≈ 0.4`` (near-constant).

In an ideal horizontal-flow basin the **surface overflow rate** (surface loading)
``vo = Q/A`` is the settling velocity of the slowest fully-removed particle: a
particle is completely removed when ``vs ≥ vo`` and is otherwise removed in the
fraction ``vs/vo``.

Solve-for
---------
* ``efficiency`` — the removal of a given particle in a given basin (vs, vo, %).
* ``velocity``   — the terminal settling velocity of a particle (no basin needed).
* ``area``       — the surface area / overflow rate a basin needs to *completely*
  remove a design particle (design vo = vs of that particle; A = Q/vs).
* ``diameter``   — the smallest particle a given basin fully removes (invert the
  settling law at vs = vo; Stokes closed form, else bisection).

Units: particle diameter ``diameter`` in **mm**; particle/fluid density in kg/m³;
dynamic viscosity ``fluid_viscosity`` in Pa·s; flow ``flow`` in **m³/d**; basin
``surface_area`` in m² (or ``length``×``width`` in m); ``depth`` in m. Water density
and viscosity default from ``temperature`` (°C) but may be overridden for any fluid.
Inputs that cannot pose the chosen question are rejected rather than guessed.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class SedimentationInput(BaseModel):
    # ── Question & drag law ──────────────────────────────────────────────────────
    solve_for: Literal["efficiency", "velocity", "area", "diameter"] = Field(
        default="efficiency",
        description="efficiency = removal of a given particle in a given basin · velocity = terminal settling velocity of a particle · area = surface area/overflow rate to completely remove a design particle · diameter = smallest fully-removed particle in a given basin",
    )
    drag_law: Literal["auto", "stokes"] = Field(
        default="auto",
        description="auto = classify the regime from Re_p and use Stokes / transitional / Newton drag (iterated when needed) · stokes = force Stokes' law (flagged when Re_p > 1)",
    )

    # ── Particle ─────────────────────────────────────────────────────────────────
    diameter: Optional[float] = Field(
        default=None,
        description="Particle diameter d — the unknown when solving for diameter. In the unit given by diameter_unit (default mm); at most 100 mm in either unit. Typical: silt 0.004–0.06, fine sand 0.06–0.2, grit ≈ 0.2, coarse sand 0.2–2",
        gt=0, le=100_000,
    )
    diameter_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit diameter is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    particle_density: float = Field(
        description="Particle (grain) density ρp (kg/m³); sand / grit ≈ 2650, organic floc ≈ 1010–1400",
        gt=0, le=25000,
    )

    # ── Fluid (water by default; override for any fluid) ─────────────────────────
    temperature: float = Field(
        default=20.0,
        description="Water temperature (°C) — sets the density and viscosity unless they are overridden below",
        ge=0, le=100,
    )
    fluid_density: Optional[float] = Field(
        default=None,
        description="Fluid density ρ (kg/m³); default = water at the given temperature. Set this for a non-water fluid",
        gt=0, le=25000,
    )
    fluid_viscosity: Optional[float] = Field(
        default=None,
        description="Dynamic viscosity μ (Pa·s = N·s/m²); default = water at the given temperature (≈ 1.002e-3 at 20 °C, 1.307e-3 at 10 °C)",
        gt=0, le=10.0,
    )

    # ── Basin & flow (efficiency / area / diameter) ──────────────────────────────
    flow: Optional[float] = Field(
        default=None,
        description="Design flow Q through the basin — required for efficiency / area / diameter. In the unit given by flow_unit (default m³/d); at most 1,000,000,000 m³/d in any unit",
        gt=0, le=86_400_000_000_000,
    )
    flow_unit: Literal["m3/day", "L/s", "m3/s"] = Field(
        default="m3/day",
        description="H13 — the unit flow is given in: 'm3/day' (default), 'L/s' or 'm3/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    surface_area: Optional[float] = Field(
        default=None,
        description="Plan (surface) area A of the basin (m²); the unknown when solving for area. Give this or length & width",
        gt=0, le=1e6,
    )
    length: Optional[float] = Field(
        default=None, description="Basin length (m) — with width, an alternative to surface_area", gt=0, le=10000,
    )
    width: Optional[float] = Field(
        default=None, description="Basin width (m) — with length, an alternative to surface_area", gt=0, le=10000,
    )
    depth: Optional[float] = Field(
        default=None,
        description="Basin side water depth H (m) — needed for the detention (retention) time; optional",
        gt=0, le=100,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SedimentationInput":
        # H13 — the diameter cap is 100 mm and the flow cap 1,000,000,000
        # m³/d, in the canonical units.
        if self.diameter is not None:
            d_mm = self.diameter * 1000.0 if self.diameter_unit == "m" else self.diameter
            if d_mm > 100:
                raise ValueError("the particle diameter is at most 100 mm (0.1 m)")
        if self.flow is not None:
            if self.flow_unit == "m3/day":
                q_m3d = self.flow
            elif self.flow_unit == "L/s":
                q_m3d = self.flow * 86.4
            else:
                q_m3d = self.flow * 86400.0
            if q_m3d > 1e9:
                raise ValueError("the design flow is at most 1,000,000,000 m³/d")
        # A particle is needed to compute a settling velocity (everything but the
        # diameter solve, where it is the unknown).
        if self.solve_for in ("efficiency", "velocity", "area") and self.diameter is None:
            raise ValueError(f"solving for {self.solve_for} requires the particle diameter (diameter, mm)")

        # A basin flow + surface is needed for the basin questions.
        if self.solve_for in ("efficiency", "area", "diameter") and self.flow is None:
            raise ValueError(f"solving for {self.solve_for} requires the design flow Q (flow, m³/d)")

        has_area = self.surface_area is not None or (self.length is not None and self.width is not None)
        if self.solve_for in ("efficiency", "diameter") and not has_area:
            raise ValueError(
                f"solving for {self.solve_for} requires the basin surface_area (m²) — or the length and width"
            )

        # When the fluid density is given outright we can check buoyancy here (a
        # particle lighter than the fluid floats — that is flotation, not settling).
        # For the water-default case this is resolved and reported in the engine.
        if self.fluid_density is not None and self.particle_density <= self.fluid_density:
            raise ValueError(
                "the particle must be denser than the fluid to settle (ρp > ρ); "
                "a lighter particle rises — that is flotation, not sedimentation"
            )
        return self
