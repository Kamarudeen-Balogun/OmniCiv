"""Input schema for `struct.wind_load` — design wind pressure and total wind
force on a building face, by **one of two codes, never blended**.

Scope (v0.1.0)
--------------
* One rectangular building face: width ``B`` (the face across the wind) by
  height ``H``. The reference pressure is evaluated at the roof height
  (``q_h`` / ``q_p(z=H)``) and applied uniformly over the whole face — the
  variation of pressure with height below the roof is not modelled.
* Walls only: windward (zone D) and leeward (zone E) faces. Roof pressures,
  side-wall zones, local (``c_pe,1``) cladding pressures, parapets, canopies,
  chimneys, signs and lattice structures are outside this module.
* No dynamic response: no structural factor ``c_s c_d`` (EN 1991-1-4 §6),
  no resonant gust factor beyond the rigid-building ``G = 0.85`` (ASCE 7).
  Tall, slender or dynamically sensitive structures need the full code
  procedure, not this module.

Code
----
* ``ASCE7`` — ASCE 7-16, directional procedure for buildings (Ch. 27):
  velocity pressure ``q_z = 0.613·K_z·K_zt·K_d·K_e·V²`` (§26.10.2,
  N/m² with ``V`` in m/s), ``K_z = 2.01·(z/z_g)^(2/α)`` for ``z ≥ z_min``
  (Table 26.10-1), design pressure ``p = q·G·C_p − q_i·(GC_pi)``
  (§27.3.1). The directionality factor ``K_d`` sits inside ``q_z`` in
  ASCE 7-16 — ASCE 7-22 moved it into the pressure equation, so the two
  editions must not be mixed. ``K_d = 0.85`` for buildings (Table 26.6-1),
  ``G = 0.85`` for a rigid building (§26.11.5), ``GC_pi = ±0.18`` for an
  enclosed building (Table 26.13-1).
* ``EC1`` — BS EN 1991-1-4:2005, recommended procedure: basic velocity
  pressure ``q_b = ½·ρ·v_b²`` (§4.5, ρ = 1.25 kg/m³), terrain factor
  ``k_r = 0.19·(z_0/0.05)^0.07`` and roughness factor
  ``c_r(z) = k_r·ln(z/z_0)`` (§4.3.2, floored at ``z_min``), mean wind
  ``v_m(z) = c_r(z)·c_o(z)·v_b`` (§4.3.1), turbulence intensity
  ``I_v(z) = k_I/(c_o(z)·ln(z/z_0))`` with ``k_I = 1.0`` (§4.4),
  peak velocity pressure ``q_p(z) = [1 + 7·I_v(z)]·½·ρ·v_m(z)²``
  (§4.5, ``z ≤ z_max = 200 m``), external pressure ``w_e = q_p·c_pe``
  (§5.2). The wall coefficients are the ``c_pe,10`` values of Table 7.1
  (zones D windward / E leeward), interpolated linearly in ``h/d``.

The two codes take different inputs (ASCE exposure category vs Eurocode
terrain category; ASCE gust/directionality factors vs Eurocode roughness
and turbulence), so each code path has its own inputs and its own steps.
Nothing is shared between them except the face area ``A = B·H`` and the
final force ``F = (p_windward − p_leeward)·A``. Each face is checked
with the internal pressure that governs that face (ASCE: GC_pi = −0.18
windward, +0.18 leeward; Eurocode: c_pi = −0.3 windward, +0.2 leeward),
because the pressure equation is applied surface by surface — so the
total force carries the worst internal pressure on both faces at once,
which is conservative against the single internal pressure a real
building has at any one instant. The external-only force is reported
alongside it so the two can be compared.

Units: speeds in m/s, lengths in m, pressures in kPa, forces in kN.
A face the code cannot handle (ASCE height above the gradient height,
Eurocode height above 200 m) is reported honestly as an anomaly, never
as a number.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class WindLoadInput(BaseModel):
    # ── Code ────────────────────────────────────────────────────────────────
    code: Literal["ASCE7", "EC1"] = Field(
        default="ASCE7",
        description="Design code: ASCE7 (ASCE 7-16 Ch. 27 directional procedure) or EC1 (BS EN 1991-1-4:2005 recommended procedure)",
    )

    # ── Building face (both codes) ──────────────────────────────────────────
    wind_speed: float = Field(
        description="Basic wind speed V (ASCE 7-16, 3-second gust) or basic wind velocity v_b (EN 1991-1-4, 10-minute mean) (m/s) — from the wind map / National Annex for the site",
        gt=0,
        le=120,
    )
    height: float = Field(
        description="Building (roof) height H (m) — the reference height at which q_h / q_p(z) is evaluated, and the face height. In the unit given by length_unit (default m); at most 300 m in either unit",
        gt=0,
        le=300_000,
    )
    width: float = Field(
        description="Face width B across the wind (m) — the loaded face area is A = B·H. In the unit given by length_unit (default m); at most 1000 m in either unit",
        gt=0,
        le=1_000_000,
    )
    length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit height and width are given in: 'm' (default) or 'mm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed. The wind speed stays in m/s",
    )

    # ── ASCE 7-16 ───────────────────────────────────────────────────────────
    exposure: Literal["B", "C", "D"] = Field(
        default="C",
        description="ASCE 7-16 exposure category (Table 26.10-1): B urban/suburban, C open terrain, D flat unobstructed coastal",
    )
    Kzt: float = Field(
        default=1.0,
        description="ASCE 7-16 topographic factor K_zt (§26.8) — 1.0 on flat ground",
        gt=0,
        le=5,
    )
    Ke: float = Field(
        default=1.0,
        description="ASCE 7-16 ground elevation factor K_e (§26.9) — 1.0 at sea level",
        gt=0,
        le=1.2,
    )
    Kd: float = Field(
        default=0.85,
        description="ASCE 7-16 wind directionality factor K_d (Table 26.6-1) — 0.85 for buildings",
        gt=0,
        le=1.0,
    )
    G: float = Field(
        default=0.85,
        description="ASCE 7-16 gust-effect factor G (§26.11.5) — 0.85 for a rigid building",
        gt=0,
        le=2.0,
    )
    Cp_windward: float = Field(
        default=0.8,
        description="ASCE 7-16 external pressure coefficient, windward wall C_p (Table 27.3-1) — +0.8",
        ge=-2.0,
        le=2.0,
    )
    Cp_leeward: float = Field(
        default=-0.5,
        description="ASCE 7-16 external pressure coefficient, leeward wall C_p (Table 27.3-1) — −0.5 for L/B ≤ 1, −0.3 for L/B = 2, −0.2 for L/B ≥ 4",
        ge=-2.0,
        le=2.0,
    )
    GCpi: float = Field(
        default=0.18,
        description="ASCE 7-16 internal pressure coefficient magnitude |GC_pi| (Table 26.13-1) — 0.18 for an enclosed building; applied −0.18 on the windward face and +0.18 on the leeward face for the governing net pressures",
        ge=0,
        le=1.0,
    )

    # ── EN 1991-1-4 ─────────────────────────────────────────────────────────
    terrain: Literal["0", "I", "II", "III", "IV"] = Field(
        default="II",
        description="EN 1991-1-4 terrain category (Table 4.1): 0 open sea, I flat no obstacles, II low vegetation, III suburban/village, IV urban",
    )
    c0: float = Field(
        default=1.0,
        description="EN 1991-1-4 orography factor c_o(z) (§4.3.3) — 1.0 on flat ground",
        gt=0,
        le=5,
    )
    h_over_d: float = Field(
        default=1.0,
        description="EN 1991-1-4 building slenderness h/d (Table 7.1) — sets the wall pressure coefficients c_pe,10 for zones D (windward) and E (leeward) by linear interpolation",
        gt=0,
        le=50,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "WindLoadInput":
        # H13 — the caps are on the canonical metre values.
        if self.length_unit == "mm":
            if self.height / 1000.0 > 300:
                raise ValueError("the building height is at most 300 m (300,000 mm)")
            if self.width / 1000.0 > 1000:
                raise ValueError("the face width is at most 1000 m (1,000,000 mm)")
        return self
