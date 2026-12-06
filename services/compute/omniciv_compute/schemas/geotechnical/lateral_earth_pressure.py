"""Input schema for `geotech.lateral_earth_pressure` — the lateral earth
pressure on a retaining structure, for **any wall/backfill configuration**,
under **Rankine or Coulomb** theory, in the **active, passive or at-rest**
state, answering **whichever question is asked**.

The lateral earth pressure of a cohesionless backfill grows linearly with depth,

    σ_h(z) = K·σ′_v(z)             P = ½·K·γ·H²   (per metre run)

where ``K`` is the earth-pressure coefficient (a function of the friction angle
``φ`` and — for the general case — the backfill slope ``β``, the wall friction
``δ`` and the wall batter ``θ``), ``σ′_v`` is the vertical effective stress and
``H`` the retained height. A uniform surcharge adds ``K·q`` over the full height,
cohesion subtracts ``2c√K`` (opening a tension crack in the active case) and a
water table adds full hydrostatic pressure below it. This engine assembles the
pressure profile from first principles, integrates it exactly for the thrust and
its line of action, and shows every term as a checkable hand calculation.

Method
------
* ``rankine`` — Rankine (1857): a smooth vertical wall; level or sloping backfill.
  ``K_a = tan²(45−φ/2)``, ``K_p = tan²(45+φ/2)`` for level ground; the sloped-
  backfill forms otherwise. The thrust acts parallel to the backfill surface.
* ``coulomb`` — Coulomb (1776): a wedge analysis carrying **wall friction δ**,
  **wall batter θ** (back-face inclination from vertical) and **backfill slope β**.
  Reduces exactly to Rankine when δ = θ = β = 0. The thrust acts at δ to the
  wall-normal.

State
-----
* ``active`` — the wall yields away from the soil (minimum thrust). Cohesion opens
  a tension crack of depth ``z_c = 2c/(γ√K_a)`` that is taken as unpressured.
* ``passive`` — the wall is pushed into the soil (maximum resistance).
* ``at_rest`` — a non-yielding wall: ``K_0 = (1−sinφ)·OCR^{sinφ}`` (Jaky), or a
  supplied ``K0_override``.

Solve for
---------
* ``thrust`` — the resultant earth thrust, its horizontal/vertical components,
  line of action and overturning moment about the base. The default.
* ``wall_stability`` — models a rectangular gravity (mass-concrete) wall of base
  width ``base_width`` and reports the factors of safety against overturning and
  sliding, the resultant eccentricity and the base bearing pressures. When the
  foundation-soil inputs (``foundation_phi``, ``foundation_c``,
  ``foundation_gamma``, ``foundation_depth``) are all supplied, it also checks
  bearing capacity by the Meyerhof general equation (FS ≥ 3.0, Das Ch. 19);
  when they are absent the bearing check is not done and the run says so —
  the foundation soil is never assumed to be the backfill.

Lengths in m, unit weights in kN/m³, cohesion & pressures in kPa, thrust in kN/m
(per metre run of wall). A configuration that cannot form a Rankine/Coulomb wedge
(e.g. a backfill steeper than φ) is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class LateralEarthPressureInput(BaseModel):
    # ── Method & configuration ────────────────────────────────────────────────
    method: Literal["rankine", "coulomb"] = Field(
        default="rankine",
        description="Earth-pressure theory: rankine (smooth wall) or coulomb (wall friction, batter & slope)",
    )
    condition: Literal["active", "passive", "at_rest"] = Field(
        default="active",
        description="Wall state: active (wall yields out), passive (wall pushed in) or at_rest (non-yielding)",
    )
    solve_for: Literal["thrust", "wall_stability"] = Field(
        default="thrust",
        description="thrust = resultant earth thrust & line of action; wall_stability = FoS of a gravity wall",
    )

    # ── Geometry & soil ─────────────────────────────────────────────────────────
    H: float = Field(description="Retained height of the wall H (m) — in the unit given by length_unit (default m); at most 100 m in either unit", gt=0, le=100_000)
    gamma: float = Field(description="Bulk (moist) unit weight of the backfill γ (kN/m³)", gt=0, le=30)
    phi: float = Field(default=0.0, description="Angle of shearing resistance φ′ (degrees)", ge=0, le=50)
    c: float = Field(default=0.0, description="Cohesion c (kPa) — in the unit given by stress_unit (default kPa); active tension crack z_c = 2c/(γ√K_a)", ge=0, le=100_000_000)

    # ── H13 units ───────────────────────────────────────────────────────────────
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit H, water_table_depth, base_width, passive_toe_depth and foundation_depth are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    stress_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit c, surcharge, base_adhesion and foundation_c are given in: 'kPa' (default) or 'MPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )

    # ── General-configuration angles (degrees) ───────────────────────────────────
    beta_deg: float = Field(
        default=0.0, description="Backfill slope above the wall, β from horizontal (degrees); must be < φ for a cohesionless active wedge", ge=0, le=45,
    )
    delta_deg: float = Field(
        default=0.0, description="Angle of wall friction δ (degrees) — Coulomb only; often (½–⅔)φ", ge=0, le=45,
    )
    wall_batter_deg: float = Field(
        default=0.0, description="Inclination of the wall back face from vertical θ (degrees) — Coulomb only; 0 = vertical", ge=-30, le=30,
    )

    # ── Surcharge & water table ───────────────────────────────────────────────────
    surcharge: float = Field(default=0.0, description="Uniform vertical surcharge on the backfill surface q (kPa) — in the unit given by stress_unit (default kPa)", ge=0, le=100_000_000)
    gamma_w: float = Field(default=9.81, description="Unit weight of water γ_w (kN/m³)", gt=0, le=15)
    water_table_depth: Optional[float] = Field(
        default=None, description="Depth of the water table below the top of the retained soil d_w (m) — in the unit given by length_unit (default m); omit if none", ge=0, le=1_000_000,
    )
    gamma_sat: Optional[float] = Field(
        default=None, description="Saturated unit weight below the water table γ_sat (kN/m³); defaults to γ", gt=0, le=30,
    )

    # ── At-rest ───────────────────────────────────────────────────────────────────
    OCR: float = Field(default=1.0, description="Over-consolidation ratio for the at-rest coefficient K_0 = (1−sinφ)·OCR^{sinφ}", ge=1.0, le=50)
    K0_override: Optional[float] = Field(default=None, description="Explicit at-rest coefficient K_0 (overrides the Jaky estimate)", gt=0, le=5)

    # ── Gravity-wall stability (solve_for = wall_stability) ───────────────────────
    base_width: Optional[float] = Field(default=None, description="Base width of the gravity wall B (m) — in the unit given by length_unit (default m)", gt=0, le=100_000)
    wall_unit_weight: float = Field(default=24.0, description="Unit weight of the wall stem/base γ_wall (kN/m³; ~24 for concrete)", gt=0, le=30)
    base_friction_deg: Optional[float] = Field(
        default=None, description="Friction angle along the wall base δ_b (degrees) for sliding; defaults to φ", ge=0, le=50,
    )
    base_adhesion: float = Field(default=0.0, description="Adhesion along the wall base c_b (kPa) for sliding resistance — in the unit given by stress_unit (default kPa)", ge=0, le=100_000_000)
    passive_toe_depth: float = Field(default=0.0, description="Depth of soil in front of the wall D_p (m) providing passive resistance to sliding — in the unit given by length_unit (default m)", ge=0, le=50_000)
    foundation_phi: Optional[float] = Field(default=None, description="Friction angle of the foundation soil φ_f (degrees) — for the bearing check; all four foundation inputs must be supplied together", ge=0, le=90)
    foundation_c: Optional[float] = Field(default=None, description="Cohesion of the foundation soil c_f (kPa) — in the unit given by stress_unit (default kPa); for the bearing check; all four foundation inputs must be supplied together", ge=0, le=100_000_000)
    foundation_gamma: Optional[float] = Field(default=None, description="Unit weight of the foundation soil γ_f (kN/m³) — for the bearing check; all four foundation inputs must be supplied together", gt=0, le=100)
    foundation_depth: Optional[float] = Field(default=None, description="Foundation (embedment) depth D_f (m) — in the unit given by length_unit (default m); depth of the wall base below the ground surface in front of the wall; for the bearing check; all four foundation inputs must be supplied together", ge=0, le=50_000)

    @model_validator(mode="after")
    def _well_posed(self) -> "LateralEarthPressureInput":
        # H13 — caps are on the canonical values: lengths at most their
        # pre-H13 maxima in m, stresses at most 100,000 kPa.
        _len_cap = {
            "H": 100.0, "water_table_depth": 1000.0, "base_width": 100.0,
            "passive_toe_depth": 50.0, "foundation_depth": 50.0,
        }
        for name, cap in _len_cap.items():
            v = getattr(self, name)
            if v is not None:
                canon = v / 1000.0 if self.length_unit == "mm" else v
                if canon > cap:
                    raise ValueError(f"{name} is at most {cap:g} m ({cap * 1000:g} mm)")
        for name in ("c", "surcharge", "base_adhesion", "foundation_c"):
            v = getattr(self, name)
            if v is not None:
                canon = v * 1000.0 if self.stress_unit == "MPa" else v
                if canon > 100_000:
                    raise ValueError(f"{name} is at most 100,000 kPa (100 MPa)")
        # 1) Strength must be meaningful for the state requested.
        if self.condition == "at_rest":
            if self.K0_override is None and self.phi <= 0:
                raise ValueError("at-rest pressure needs φ > 0 (Jaky K_0 = 1 − sinφ) or an explicit K0_override")
        else:  # active / passive
            if self.phi <= 0 and self.c <= 0:
                raise ValueError("active/passive pressure needs φ > 0 and/or c > 0")

        # 2) The chosen question's inputs must be present.
        if self.solve_for == "wall_stability" and self.base_width is None:
            raise ValueError("wall_stability requires the wall base width base_width")
        # 2b) The bearing check needs all four foundation inputs or none.
        _found = [self.foundation_phi, self.foundation_c, self.foundation_gamma, self.foundation_depth]
        if any(v is not None for v in _found) and any(v is None for v in _found):
            raise ValueError("the bearing check needs all four foundation inputs together — foundation_phi, foundation_c, foundation_gamma and foundation_depth")

        # 3) A cohesionless active/passive wedge cannot form for a backfill steeper
        #    than φ (Rankine radical goes imaginary); flag it up front.
        if self.condition in ("active", "passive") and self.beta_deg > 0 and self.c <= 0 and self.beta_deg >= self.phi:
            raise ValueError("a cohesionless backfill slope β must be less than φ to form a Rankine/Coulomb wedge")
        return self
