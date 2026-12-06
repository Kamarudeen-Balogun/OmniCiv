"""Input schema for `geotech.slope_stability` — the factor of safety of a soil
slope, for **any slope configuration**, by the **infinite-slope**, **planar
(Culmann) wedge** or **circular method of slices (Fellenius & Bishop)** analysis,
answering **whichever question is asked**.

A slope fails when the shear stress on a slip surface reaches the available shear
strength ``τ_f = c′ + σ′·tanφ′``. The factor of safety is the ratio of the
available strength to the mobilised shear,

    FS = Σ(resisting) / Σ(driving)

evaluated on the slip surface the chosen method assumes. This engine builds that
ratio from first principles for three classic surfaces and shows every term as a
checkable hand calculation.

Method
------
* ``infinite`` — a long slope with a slip plane **parallel** to the surface at a
  vertical depth ``z``. Dry, with a pore-pressure ratio ``r_u`` or with steady
  seepage parallel to the slope (water table at the surface). For a dry
  cohesionless slope this reduces to ``FS = tanφ′/tanβ``.
* ``planar`` — Culmann's single-plane wedge for a **finite** slope of height ``H``
  and face angle ``β``; the failure plane through the toe is the one that
  minimises FS (searched), giving the critical plane angle. Pore pressure
  enters through a pore-pressure ratio ``r_u`` as a force U = r_u·γ·A/cosθ on
  the plane, reducing the effective normal N' = N − U.
* ``slices`` — a **circular** slip surface analysed by vertical slices: reports
  both the **Fellenius (ordinary)** and the **Bishop simplified** factor of
  safety on a trial circle (centre + radius), with a pore-pressure ratio ``r_u``.

Solve for
---------
* ``fos`` — the factor of safety of the slope as configured. The default.
* ``critical_height`` — the limiting slope height ``H`` (or slip depth ``z`` for an
  infinite slope) at which FS falls to a target value (default 1.0), by bisection.
  Available for the infinite and planar methods (a circle is fixed geometry).

Lengths in m, unit weights in kN/m³, cohesion in kPa, angles in degrees. A slope
that is unconditionally stable (e.g. a dry cohesionless slope flatter than φ′) or
a trial circle that encloses no sliding mass is reported honestly rather than
fabricated. The factor of safety is checked against 1.0 (limiting equilibrium):
a slope below FS = 1 fails the stability check and the result reports status
``anomaly`` — a bare pass is not a design pass. The design target is a second,
advisory check (``fs_design_target``): FS ≥ 1.5 for a permanent slope, FS ≥ 1.3
for temporary works (BS 6031:2009), or an explicit target when one is given.
A slope below its target but above FS = 1 still stands and reports ``ok`` —
the check states the shortfall without flipping the verdict.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class SlopeStabilityInput(BaseModel):
    # ── Method & question ─────────────────────────────────────────────────────
    method: Literal["infinite", "planar", "slices"] = Field(
        default="infinite",
        description="Analysis: infinite (parallel slip plane) · planar (Culmann wedge) · slices (circular Fellenius & Bishop)",
    )
    solve_for: Literal["fos", "critical_height"] = Field(
        default="fos",
        description="fos = factor of safety as configured; critical_height = limiting H (or z) for a target FS (infinite/planar)",
    )

    # ── Soil strength & weight ────────────────────────────────────────────────
    gamma: float = Field(description="Bulk (moist) unit weight of the soil γ (kN/m³)", gt=0, le=30)
    c: float = Field(default=0.0, description="Effective cohesion c′ (kPa) — in the unit given by stress_unit (default kPa)", ge=0, le=100_000_000)
    phi: float = Field(default=0.0, description="Effective angle of shearing resistance φ′ (degrees)", ge=0, le=50)
    gamma_sat: Optional[float] = Field(
        default=None, description="Saturated unit weight γ_sat (kN/m³); used for seepage/submerged cases, defaults to γ", gt=0, le=30,
    )
    gamma_w: float = Field(default=9.81, description="Unit weight of water γ_w (kN/m³)", gt=0, le=15)

    # ── H13 units ───────────────────────────────────────────────────────────────
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit H, z, circle_x, circle_y and circle_R are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    stress_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit c and surcharge are given in: 'kPa' (default) or 'MPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )

    # ── Slope geometry ────────────────────────────────────────────────────────
    slope_angle_deg: float = Field(
        description="Slope inclination from horizontal β (degrees) — the failure-plane face for the planar method", gt=0, lt=90,
    )
    H: Optional[float] = Field(
        default=None, description="Slope height H (m) — in the unit given by length_unit (default m); required for the planar and slices methods", gt=0, le=500_000,
    )
    z: Optional[float] = Field(
        default=None, description="Vertical depth to the slip plane z (m) — in the unit given by length_unit (default m); required for the infinite-slope method", gt=0, le=500_000,
    )

    # ── Pore water ────────────────────────────────────────────────────────────
    r_u: float = Field(
        default=0.0, description="Pore-pressure ratio r_u = u/(γz); 0 = dry, ~0.3–0.5 typical with a water table", ge=0, le=1,
    )
    seepage_parallel: bool = Field(
        default=False, description="Infinite slope only: steady seepage parallel to the slope with the water table at the surface (uses γ_sat and γ′)",
    )

    # ── Planar (Culmann) extras ───────────────────────────────────────────────
    surcharge: float = Field(default=0.0, description="Uniform surcharge on the crest q (kPa) — planar method; in the unit given by stress_unit (default kPa)", ge=0, le=100_000_000)

    # ── Slices: trial circle ──────────────────────────────────────────────────
    circle_x: Optional[float] = Field(default=None, description="Slip-circle centre x-coordinate (m) — in the unit given by length_unit (default m); toe of the slope at the origin", le=1_000_000)
    circle_y: Optional[float] = Field(default=None, description="Slip-circle centre y-coordinate (m) — in the unit given by length_unit (default m); ground at the toe is y = 0", le=1_000_000)
    circle_R: Optional[float] = Field(default=None, description="Slip-circle radius R (m) — in the unit given by length_unit (default m)", gt=0, le=1_000_000)
    n_slices: int = Field(default=30, description="Number of vertical slices for the method of slices", ge=4, le=200)

    # ── Critical-height target ────────────────────────────────────────────────
    target_fs: float = Field(default=1.0, description="Target factor of safety when solving for the critical height", gt=0, le=10)

    # ── Design target (advisory check) ────────────────────────────────────────
    slope_class: Literal["permanent", "temporary"] = Field(
        default="permanent",
        description="Slope class for the design-target check: permanent slopes target FS ≥ 1.5, temporary works FS ≥ 1.3 (BS 6031:2009)",
    )
    design_target_fs: Optional[float] = Field(
        default=None,
        description="Explicit design-target FS, overriding the slope-class default (BS 6031:2009: 1.5 permanent / 1.3 temporary). Omit to use the class target. The design-target check is advisory: a slope below its target but above FS = 1 still stands and reports ok — it does not meet the design margin, and the check says so.",
        gt=1.0, le=3.0,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SlopeStabilityInput":
        # H13 — caps are on the canonical values: H/z at most 500 m, the
        # trial circle within 1000 m, c/surcharge at most 100,000 kPa.
        for name, cap in (("H", 500.0), ("z", 500.0)):
            v = getattr(self, name)
            if v is not None:
                canon = v / 1000.0 if self.length_unit == "mm" else v
                if canon > cap:
                    raise ValueError(f"{name} is at most {cap:g} m ({cap * 1000:g} mm)")
        for name in ("circle_x", "circle_y"):
            v = getattr(self, name)
            if v is not None:
                canon = v / 1000.0 if self.length_unit == "mm" else v
                if abs(canon) > 1000:
                    raise ValueError(f"{name} is at most 1000 m from the toe in either direction")
        if self.circle_R is not None:
            canon = self.circle_R / 1000.0 if self.length_unit == "mm" else self.circle_R
            if canon > 1000:
                raise ValueError("the slip-circle radius is at most 1000 m (1,000,000 mm)")
        for name in ("c", "surcharge"):
            v = getattr(self, name)
            canon = v * 1000.0 if self.stress_unit == "MPa" else v
            if canon > 100_000:
                raise ValueError(f"{name} is at most 100,000 kPa (100 MPa)")
        # 1) Some shear strength must exist.
        if self.phi <= 0 and self.c <= 0:
            raise ValueError("a slope needs shear strength: give φ′ > 0 and/or c′ > 0")

        # 2) The chosen method's geometry must be supplied.
        if self.method == "infinite":
            if self.z is None:
                raise ValueError("the infinite-slope method requires the slip depth z")
        else:  # planar / slices
            if self.H is None:
                raise ValueError(f"the {self.method} method requires the slope height H")
        if self.method == "slices":
            if self.circle_x is None or self.circle_y is None or self.circle_R is None:
                raise ValueError("the slices method requires a trial circle: circle_x, circle_y and circle_R")

        # 3) Solve-for constraints.
        if self.solve_for == "critical_height" and self.method == "slices":
            raise ValueError("critical_height is not defined for a fixed slip circle; use the infinite or planar method")
        return self
