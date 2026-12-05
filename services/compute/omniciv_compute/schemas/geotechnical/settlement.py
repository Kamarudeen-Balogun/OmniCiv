"""Input schema for `geotech.settlement` — settlement of a **shallow foundation**
under its contact pressure: the **immediate (elastic)** settlement that appears
as the load is applied, and the **Schmertmann** strain-influence settlement for
sands, with an optional **total** settlement when the primary consolidation
settlement (from `geotech.consolidation`) is supplied, checked against an
allowable settlement.

Why this module exists
----------------------
Bearing capacity answers whether the ground **fails in shear**; it says nothing
about how far the footing **sinks**. A footing can pass bearing with room to
spare and still settle too much — settlement, not bearing, governs the design
of most footings on compressible ground. `geotech.consolidation` covers the
**time-dependent** primary consolidation of a clay layer; this module covers
the **immediate** settlement of the footing itself, which consolidation does
not compute. The two add: S_total = S_i + S_c.

Methods
-------
* ``elastic`` — elastic (Boussinesq) theory for a uniformly loaded flexible
  area: S_i = q·B·(1−ν²)/E_s · I. The influence factor I is the closed-form
  Boussinesq corner solution (Steinbrenner), so no table is needed: the
  corner value is I = [L·ln((B+R)/L) + B·ln((L+R)/B)] / (π·B) with
  R = √(L²+B²); the centre is four quarter-rectangles; ``average`` is the
  common 0.85 × centre approximation and ``rigid`` the common 0.80 × centre
  approximation for a rigid footing — both stated as approximations, not
  code values. A circular footing uses the equal-area square.
* ``schmertmann`` — Schmertmann (1970, as modified 1978) strain-influence
  factor method for sands: S = C1·C2·Δp·Σ(I_z/E_s·Δz). The I_z triangle peaks
  at I_zp = 0.5 + 0.1·√(Δp/σ'_vp) at depth B/2 below the base (square /
  circular) or B (strip), falling to zero at 2B (square) or 4B (strip);
  rectangular footings interpolate linearly in L/B between the two, which is
  Schmertmann's own recommendation. C1 = 1 − 0.5·σ'_v0/Δp (≥ 0.5) corrects
  for embedment; C2 = 1 + 0.2·log₁₀(t/0.1) allows for creep with time. The
  I_z integral over each layer is exact for the piecewise-linear profile.

Framing standards
-----------------
Settlement is the **serviceability** check for a shallow foundation:
BS EN 1997-1 §6.4 requires a settlement analysis at the serviceability limit
state, and BS 8004:2015 (Code of practice for foundations) is the framing
standard for foundation settlement. Neither standard prescribes the elastic or
Schmertmann equations or a universal allowable settlement — those are methods
and project limits, cited as such — so no clause number is claimed for them
here. The default allowable of 25 mm is an **assumed default** (the value
commonly used for isolated footings), labelled as such: change it to the
project's limit.

Lengths in m, pressures in kPa, soil modulus E_s in MPa, settlements in mm,
time in years. A footing whose total settlement exceeds the allowable is
reported with status ``anomaly``, never silently passed.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult


class SettlementLayer(BaseModel):
    """One soil layer below the footing base (top-down), for the Schmertmann
    method: its thickness and its constrained soil modulus."""

    thickness_m: float = Field(description="Layer thickness below the base (m)", gt=0, le=200)
    E_MPa: float = Field(description="Soil modulus of the layer E_s (MPa)", gt=0, le=10_000)


class SettlementInput(BaseModel):
    # ── Method & configuration ────────────────────────────────────────────────
    method: Literal["elastic", "schmertmann"] = Field(
        default="elastic",
        description="elastic = Boussinesq elastic theory (any soil with a representative E_s) · schmertmann = Schmertmann (1970, as modified 1978) strain-influence method for sands",
    )
    shape: Literal["strip", "square", "circular", "rectangular"] = Field(
        default="square",
        description="Footing shape: strip (long, per metre run) · square (B×B) · circular (diameter B) · rectangular (B×L)",
    )
    position: Literal["centre", "corner", "average", "rigid"] = Field(
        default="centre",
        description="Where the elastic settlement is reported: centre (max) · corner · average (0.85 × centre) · rigid footing (0.80 × centre). Elastic method only.",
    )

    # ── Loading & geometry ────────────────────────────────────────────────────
    q: float | None = Field(
        default=None,
        description="Net applied contact pressure at founding level Δp (kPa) — the pressure increase the footing imposes on the soil. Give this OR q_gross_kpa, not both",
        gt=0, le=1_000_000,
    )
    q_gross_kpa: float | None = Field(
        default=None,
        description="H7 — gross contact pressure at founding level (kPa), the form exams give: the net pressure is derived as Δp = q_gross − γ·D_f (the overburden at founding level is deducted). Needs γ when D_f > 0. Give this OR q, not both",
        gt=0, le=1_000_000,
    )
    B: float = Field(
        description="Footing width, or diameter for a circular footing (m)", gt=0, le=100,
    )
    L: Optional[float] = Field(
        default=None,
        description="Footing length L (m) — required for a rectangular footing; a strip defaults to 10·B (a long strip)",
        gt=0, le=1000,
    )
    Df: float = Field(
        default=0.0,
        description="Founding depth D_f, base below ground level — in the unit given by Df_unit (default m); at most 100 m in either unit. Used for the Schmertmann overburden stresses; the elastic method ignores embedment (conservative)",
        ge=0, le=100_000,
    )
    Df_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit Df is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Soil ──────────────────────────────────────────────────────────────────
    gamma: Optional[float] = Field(
        default=None,
        description="Bulk unit weight of the soil γ (kN/m³) — required for the Schmertmann method (overburden stresses σ'_v0 and σ'_vp)",
        gt=0, le=30,
    )
    E_s: Optional[float] = Field(
        default=None,
        description="Representative soil modulus E_s (MPa) — required for the elastic method; for Schmertmann, the homogeneous modulus when no layers are given",
        gt=0, le=10_000,
    )
    nu: float = Field(
        default=0.3,
        description="Poisson's ratio ν of the soil (elastic method only; typical 0.3 for sand, 0.4–0.5 for saturated clay)",
        ge=0, lt=0.5,
    )
    layers: Optional[list[SettlementLayer]] = Field(
        default=None,
        description="Soil layers below the base, top-down (Schmertmann only): [{thickness_m, E_MPa}, …]. Omit for a homogeneous modulus E_s. If the stack is thinner than the influence depth, the deepest layer's E_s is extended to it (stated in the assumptions).",
    )

    # ── Time (Schmertmann creep) ──────────────────────────────────────────────
    t_years: float = Field(
        default=0.1,
        description="Time since loading (yr) for the Schmertmann creep factor C2 — 0.1 yr gives C2 = 1.0 (no creep allowance)",
        gt=0, le=100_000,
    )

    # ── Total settlement & the allowable ──────────────────────────────────────
    Sc_mm: Optional[float] = Field(
        default=None,
        description="Primary consolidation settlement S_c (mm) — take it from geotech.consolidation for the compressible layer below the footing; added to the immediate settlement for the total. Give this OR upstream, not both",
        ge=0, le=100_000,
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the primary consolidation settlement carried forward from geotech.consolidation (output_key 'Sc', in m or mm): it is added to the immediate settlement for the total instead of being re-typed. Give this OR Sc_mm, not both",
    )
    S_allow_mm: float = Field(
        default=25.0,
        description="Allowable total settlement (mm) — ASSUMED DEFAULT of 25 mm (the value commonly used for isolated footings), not a code clause: change it to the project's limit",
        gt=0, le=10_000,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SettlementInput":
        # H13 — the founding-depth cap is 100 m in the canonical unit.
        if (self.Df / 1000.0 if self.Df_unit == "mm" else self.Df) > 100:
            raise ValueError("the founding depth is at most 100 m (100,000 mm)")
        if (self.q is None) == (self.q_gross_kpa is None):
            raise ValueError("give the net contact pressure q OR the gross pressure q_gross_kpa, not both and not neither")
        # H6 — one consolidation-settlement path: a direct Sc_mm or the
        # carried-forward consolidation result.
        if self.upstream is not None:
            if self.Sc_mm is not None:
                raise ValueError("give the consolidation settlement Sc_mm OR the carried-forward result (upstream), not both")
            if self.upstream.output_key != "Sc":
                raise ValueError(f"this module can only carry forward a consolidation 'Sc' result, not '{self.upstream.output_key}'")
            if self.upstream.unit not in ("m", "mm"):
                raise ValueError(f"the carried consolidation settlement must be in 'm' or 'mm', not '{self.upstream.unit}'")
        if self.q_gross_kpa is not None and self.Df > 0 and self.gamma is None:
            raise ValueError("the gross pressure needs the soil unit weight γ to deduct the overburden γ·D_f — give γ (or the net pressure q directly)")
        # 1) A rectangular footing needs its length, and L is the long side.
        if self.shape == "rectangular":
            if self.L is None:
                raise ValueError("a rectangular footing requires the length L")
            if self.L < self.B:
                raise ValueError("rectangular footing length L must be ≥ width B (B is the least dimension)")
        if self.shape == "strip" and self.L is not None and self.L < self.B:
            raise ValueError("a strip footing's run length L must be ≥ width B")

        # 2) Each method needs the soil data it computes from.
        if self.method == "elastic":
            if self.E_s is None:
                raise ValueError("the elastic method needs the representative soil modulus E_s (MPa)")
        else:  # schmertmann
            if self.gamma is None:
                raise ValueError("the Schmertmann method needs the soil unit weight γ (kN/m³) for the overburden stresses")
            if self.E_s is None and not self.layers:
                raise ValueError("the Schmertmann method needs a homogeneous modulus E_s or a layer list")
            if self.layers is not None and len(self.layers) == 0:
                raise ValueError("the Schmertmann layer list must not be empty — omit it for a homogeneous modulus")
        return self
