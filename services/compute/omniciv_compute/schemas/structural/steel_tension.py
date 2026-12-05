"""Input schema for ``struct.steel_tension`` — design tension resistance
of a flat bar (or plate) with bolt holes, for **any of three design
codes**.

Scope (v0.1.0)
--------------
* A flat bar of width ``b`` and thickness ``t`` with ``n_holes`` holes
  of diameter ``d0`` across the section at the critical cross-section.
  Gross area A = b·t; net area A_net = (b − n·d0)·t. Staggered holes
  (the s²/4g addition) are NOT covered — one line of holes only.
* ``fy`` is the yield strength (f_y / p_y / F_y) and ``fu`` the ultimate
  tensile strength (f_u / F_u) of the bar material.

Code
----
* ``EC3`` — BS EN 1993-1-1 §6.2.3: plastic resistance of the gross
  section N_pl,Rd = A·f_y/γ_M0; ultimate resistance of the net section
  N_u,Rd = 0.9·A_net·f_u/γ_M2 (the 0.9 accounts for the stress
  concentration at the holes); design resistance N_t,Rd =
  min(N_pl,Rd, N_u,Rd). γ_M0 and γ_M2 are inputs (defaults 1.0 / 1.25,
  the recommended values). No K_e or shear-lag factor applies to the
  net area in EC3 — A_eff = A_net.
* ``BS5950`` — BS 5950-1:2000 §4.6.1 with the effective net area of
  cl 3.4.3: A_e = K_e·A_n, K_e = 1.2 for S275 and 1.1 for S355, and the
  tension capacity P_t = p_y·A_e, capped at the gross-section capacity
  p_y·A_g (both are reported, the smaller governs). K_e is tabulated
  only for S275 and S355, so f_y above 355 MPa is refused honestly.
  γ_M0 / γ_M2 are not used on this path.
* ``AISC`` — AISC 360 Ch. D (LRFD only): tensile yielding on the gross
  section φ_t·P_n = 0.90·F_y·A_g (D2); tensile rupture on the effective
  net section φ_t·P_n = 0.75·F_u·A_e (D3) with A_e = U·A_n. U is the
  shear-lag factor of Table D3.1 — 1.0 for a plate bolted through its
  full width (case 7), the default here; type the value for any other
  connection (angles, tees, channels use their own Table D3.1 cases).
  γ_M0 / γ_M2 are not used on this path.

Out of scope (stated in the assumptions, never silently computed):
block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4), staggered bolt
patterns, slip-critical / preloaded bolts, combined tension + bending,
and ASD (AISC allowable-stress design — LRFD design strengths only).
A bar in compression is NOT this module — see
``struct.column_buckling``.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class SteelTensionInput(BaseModel):
    # ── Code ────────────────────────────────────────────────────────────────
    code: Literal["EC3", "BS5950", "AISC"] = Field(
        default="EC3",
        description="Design code: EC3 (BS EN 1993-1-1 §6.2.3), BS5950 (BS 5950-1 §4.6.1 / cl 3.4.3) or AISC (AISC 360 Ch. D, LRFD)",
    )

    # ── Section ─────────────────────────────────────────────────────────────
    b: float = Field(description="Bar width b (mm) — in the unit given by length_unit (default mm)", gt=0, le=100000)
    t: float = Field(description="Bar thickness t (mm) — in the unit given by length_unit (default mm)", gt=0, le=100000)
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit b, t and d0 are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    n_holes: int = Field(
        default=0,
        description="Number of bolt holes across the section at the critical cross-section (one line of holes only — staggered patterns are out of scope)",
        ge=0,
        le=100,
    )
    d0: Optional[float] = Field(
        default=None,
        description="Bolt-hole diameter d0 (mm) — required when n_holes > 0; in the unit given by length_unit",
        gt=0,
        le=100000,
    )

    # ── Material ────────────────────────────────────────────────────────────
    fy: float = Field(description="Steel yield strength: f_y (EC3) / p_y (BS 5950) / F_y (AISC) (MPa) — in the unit given by stress_unit (default MPa); at most 1000 MPa in either unit", gt=0, le=1_000_000)
    fu: float = Field(description="Steel ultimate tensile strength: f_u (EC3/BS 5950) / F_u (AISC) (MPa) — in the unit given by stress_unit (default MPa); at most 2000 MPa in either unit", gt=0, le=2_000_000)
    stress_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fy and fu are given in: 'MPa' (default) or 'kPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    gamma_M0: float = Field(default=1.0, description="Partial factor γ_M0 (EC3 only) — cross-section resistance", gt=0, le=3)
    gamma_M2: float = Field(default=1.25, description="Partial factor γ_M2 (EC3 only) — fracture / net-section resistance", gt=0, le=3)
    shear_lag_U: float = Field(
        default=1.0,
        description="Shear-lag factor U (AISC only, Table D3.1) — 1.0 for a plate bolted through its full width (case 7); type the value for any other connection",
        gt=0,
        le=1.0,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SteelTensionInput":
        # H13 — the strength checks run on the canonical MPa values, and
        # the caps are on the canonical values too.
        fy = self.fy / 1000.0 if self.stress_unit == "kPa" else self.fy
        fu = self.fu / 1000.0 if self.stress_unit == "kPa" else self.fu
        if fy > 1000:
            raise ValueError("the yield strength is at most 1000 MPa (1,000,000 kPa)")
        if fu > 2000:
            raise ValueError("the ultimate tensile strength is at most 2000 MPa (2,000,000 kPa)")
        if self.n_holes > 0:
            if self.d0 is None:
                raise ValueError("n_holes > 0 needs the hole diameter d0 — without it there is no net area")
            if self.n_holes * self.d0 >= self.b:
                u = self.length_unit
                raise ValueError(
                    f"{self.n_holes} holes of {self.d0:g} {u} leave no net width "
                    f"in a {self.b:g} {u} bar — the net area would be zero or negative"
                )
        if fu < fy:
            raise ValueError(f"ultimate strength f_u = {fu:g} MPa must not be below the yield strength f_y = {fy:g} MPa")
        if self.code == "BS5950" and fy > 355.0:
            raise ValueError(
                "BS 5950-1 cl 3.4.3 tabulates the effective-net-area factor K_e "
                "only for S275 (1.2) and S355 (1.1) — f_y above 355 MPa is not covered"
            )
        return self
