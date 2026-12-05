"""Input schema for `geotech.bearing_capacity` — the bearing capacity of a
**shallow foundation**, for **any common footing shape**, under **any of three
methods**, in **drained or undrained** ground, answering **whichever question is
asked**.

The ultimate bearing capacity of a strip footing is the classic three-term sum

    q_ult = c·N_c + q·N_q + ½·γ·B·N_γ

— a cohesion term, a surcharge (embedment) term and a self-weight term — where
``N_c``, ``N_q``, ``N_γ`` are the bearing-capacity factors (functions of the
friction angle ``φ``) and ``q = γ·D_f`` is the overburden at founding level. Real
footings are not infinite strips and loads are not always vertical, so each term
is multiplied by **shape**, **depth** and **inclination** factors. This engine
builds that general equation from first principles and shows every factor.

Method
------
* ``terzaghi`` — Terzaghi (1943): the original theory (local/general shear),
  ``N_c``, ``N_q`` from his closed form, ``N_γ`` interpolated from his
  published table (Bowles 1988), and empirical shape constants for square
  (0.4 γB) and circular (0.3 γB) footings; no depth or inclination factors.
* ``meyerhof`` — Meyerhof (1963): Prandtl–Reissner ``N_q``, ``N_c`` with
  ``N_γ = (N_q−1)·tan(1.4φ)`` and Meyerhof's shape, depth and inclination factors
  — the general-purpose working-stress method.
* ``ec7`` — BS EN 1997-1 (Eurocode 7) Annex D: analytical bearing resistance with
  ``N_γ = 2(N_q−1)·tanφ`` and Annex-D shape factors; partial factors are applied
  to the ground strength (``γ_φ`` on tanφ′, ``γ_c`` on c′, ``γ_cu`` on c_u) so the
  result is a **design** resistance q_Rd.

Drainage
--------
* ``drained`` — effective-stress parameters (c′, φ′); the full three-term sum.
* ``undrained`` — total-stress, φ = 0: ``N_c = 5.14`` (π+2; 5.7 for Terzaghi),
  ``N_q = 1``, ``N_γ = 0`` ⇒ ``q_ult = c_u·N_c·(shape/depth) + q``.

Solve for
---------
* ``capacity`` — given the footing size, report the ultimate, net-ultimate and
  allowable (or EC7 design) bearing capacity and the allowable load. The default.
* ``footing_size`` — given a required load ``Q``, find the least footing width
  ``B`` (or diameter) that carries it at the chosen factor of safety / partial
  factors, iterating because the self-weight term depends on ``B``.

A water table within the failure zone is handled (submerged unit weight below it,
a linear γ transition through the wedge). Lengths in m, unit weights in kN/m³,
cohesion & stresses in kPa, loads in kN (kN/m for a strip). A configuration that
cannot be resolved is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class BearingCapacityInput(BaseModel):
    # ── Method & configuration ────────────────────────────────────────────────
    method: Literal["terzaghi", "meyerhof", "ec7"] = Field(
        default="meyerhof",
        description="Bearing-capacity method: terzaghi (1943), meyerhof (1963) or ec7 (BS EN 1997-1 Annex D)",
    )
    shape: Literal["strip", "square", "circular", "rectangular"] = Field(
        default="strip",
        description="Footing shape: strip (per metre run), square (B×B), circular (diameter B) or rectangular (B×L)",
    )
    drainage: Literal["drained", "undrained"] = Field(
        default="drained",
        description="drained = effective stress (c′, φ′); undrained = total stress, φ=0 (c = c_u)",
    )
    solve_for: Literal["capacity", "footing_size"] = Field(
        default="capacity",
        description="capacity = bearing capacity of a given footing; footing_size = least B that carries a required load Q",
    )

    # ── Geometry (m) ──────────────────────────────────────────────────────────
    B: Optional[float] = Field(default=None, description="Footing width, or diameter for a circular footing, B (m)", gt=0, le=100)
    L: Optional[float] = Field(default=None, description="Footing length L (m) — rectangular footings", gt=0, le=1000)
    Df: float = Field(default=0.0, description="Founding depth D_f, base below ground level — in the unit given by Df_unit (default m); at most 100 m in either unit", ge=0, le=100_000)
    Df_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit Df is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Required load for the footing_size question ─────────────────────────────
    Q: Optional[float] = Field(
        default=None,
        description="Applied vertical load at founding level: total load (kN) for a finite footing, or line load (kN/m) for a strip. Required for footing_size; optional in capacity mode to report utilisation.",
        gt=0, le=1e9,
    )
    LB_ratio: Optional[float] = Field(
        default=None,
        description="Length-to-width ratio L/B held constant while sizing a rectangular footing (footing_size)",
        ge=1.0, le=100,
    )

    # ── Soil strength ───────────────────────────────────────────────────────────
    gamma: float = Field(description="Bulk (moist) unit weight of the soil γ (kN/m³)", gt=0, le=30)
    c: float = Field(default=0.0, description="Cohesion: c′ (drained) or undrained shear strength c_u (undrained) (kPa)", ge=0, le=100000)
    phi: float = Field(default=0.0, description="Angle of shearing resistance φ′ (degrees); ignored (set 0) for an undrained analysis", ge=0, le=50)

    # ── Water table (optional) ───────────────────────────────────────────────────
    gamma_w: float = Field(default=9.81, description="Unit weight of water γ_w (kN/m³)", gt=0, le=15)
    water_table_depth: Optional[float] = Field(
        default=None, description="Depth of the water table below ground level d_w (m); omit if deep / no effect", ge=0, le=1000
    )
    gamma_sat: Optional[float] = Field(
        default=None, description="Saturated unit weight below the water table γ_sat (kN/m³); defaults to γ", gt=0, le=30
    )

    # ── Safety ────────────────────────────────────────────────────────────────
    FS: float = Field(default=3.0, description="Global factor of safety for the allowable capacity (Terzaghi / Meyerhof)", gt=1, le=10)
    gamma_phi: float = Field(default=1.25, description="EC7 partial factor on tanφ′ (recommended 1.25)", ge=1.0, le=3)
    gamma_c: float = Field(default=1.25, description="EC7 partial factor on effective cohesion c′ (recommended 1.25)", ge=1.0, le=3)
    gamma_cu: float = Field(default=1.4, description="EC7 partial factor on undrained strength c_u (recommended 1.4)", ge=1.0, le=3)
    gamma_Rv: float = Field(default=1.0, description="EC7 partial resistance factor on bearing resistance γ_R;v", ge=1.0, le=3)

    # ── Load inclination (optional) ──────────────────────────────────────────────
    load_inclination_deg: float = Field(
        default=0.0, description="Inclination of the resultant load from vertical, α (degrees); 0 = vertical", ge=0, le=89
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "BearingCapacityInput":
        # H13 — the founding-depth cap is 100 m in the canonical unit.
        if (self.Df / 1000.0 if self.Df_unit == "mm" else self.Df) > 100:
            raise ValueError("the founding depth is at most 100 m (100,000 mm)")
        # 1) Strength must be meaningful for the drainage condition.
        if self.drainage == "undrained":
            if self.c <= 0:
                raise ValueError("undrained analysis requires the undrained shear strength c_u > 0")
        else:  # drained
            if self.phi <= 0 and self.c <= 0:
                raise ValueError("drained analysis requires c′ > 0 and/or φ′ > 0")

        # 2) The chosen question's inputs must be present.
        if self.solve_for == "capacity":
            if self.B is None:
                raise ValueError("capacity requires the footing width/diameter B")
            if self.shape == "rectangular" and self.L is None:
                raise ValueError("a rectangular footing requires the length L")
        else:  # footing_size
            if self.Q is None:
                raise ValueError("footing_size requires the required load Q")
            if self.shape == "rectangular" and self.LB_ratio is None and self.L is None:
                raise ValueError("sizing a rectangular footing requires an aspect ratio LB_ratio (or a fixed L)")

        # 3) A rectangular footing needs L ≥ B when both are given.
        if self.shape == "rectangular" and self.B is not None and self.L is not None and self.L < self.B:
            raise ValueError("rectangular footing length L must be ≥ width B (B is the least dimension)")
        return self
