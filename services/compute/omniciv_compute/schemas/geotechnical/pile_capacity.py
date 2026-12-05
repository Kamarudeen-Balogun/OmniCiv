"""Input schema for `geotech.pile_capacity` — axial compressive capacity of a
**single pile** (shaft friction + end bearing) under **any of three codes**,
with an optional **pile-cap check** reusing the pad-footing approach.

Scope (v0.1.0)
--------------
* Single pile only — no group efficiency, no block failure (see the
  deep-foundations course for the hand-worked group check). One homogeneous
  soil layer along the shaft; the base strength may differ from the shaft
  strength (``cu_base`` / the sand strength at the pile toe).
* Axial compression only — no lateral loading, no tension/uplift, no moment.
* No negative skin friction, no settlement check, no dynamic or load-test
  calibration, and no installation effect beyond what the stated method
  carries (the adhesion factor ``alpha`` is the installation's fingerprint:
  bored piles remould the clay and take a lower α than driven piles).

Soil model
----------
* ``clay`` — undrained (total stress). Shaft friction by the **α-method**,
  ``f_s = α·c_u`` (Tomlinson); end bearing ``q_b = N_c·c_u`` with the
  deep-foundation ``N_c = 9`` by default. ``c_u`` is the average along the
  shaft; ``cu_base`` is the strength at the base (defaults to ``c_u``).
* ``sand`` — drained (effective stress). Shaft friction by the **β-method**,
  ``f_s = β·σ'_v`` with the average over the pile length
  ``f_s,avg = β·γ'·L/2``; end bearing ``q_b = N_q·σ'_v(L)`` with the
  Prandtl–Reissner ``N_q`` (Meyerhof form, shared with
  ``geotech.bearing_capacity``). ``beta`` may be supplied; when omitted it
  defaults to Burland's ``β = (1 − sinφ')·tanφ'`` (``K = 1 − sinφ'``,
  ``δ = φ'``), stated in the trace. No critical-depth cap is applied to
  ``q_b`` — for piles longer than about 15–20 diameters in sand, check the
  result against a method with a limiting end-bearing pressure.

Code
----
* ``BS8004`` — BS 8004 (piles / foundations) with a global factor of safety
  (default 2.5): ``Q_all = Q_ult / FS``. The pile cap is checked to
  BS 8110-1 §3.11 (bases) with punching on the 1.5d perimeter (§3.7.7).
* ``EC7`` — BS EN 1997-1 §7 (pile foundations), **Design Approach 1,
  Combination 2 (DA1-C2, UK National Annex)**: partial factors on the
  ground strength (``γ_cu`` on ``c_u``, ``γ_φ`` on ``tanφ'`` — the M2
  set), the correlation factor ``ξ`` on the calculated resistance, then
  the total resistance factor ``γ_t`` and the model factor ``γ_Rd``
  (UK NA A.3.3.2) — giving a **design** resistance
  ``R_c;d = R_c;cal / (ξ·γ_t·γ_Rd)``, checked directly against the
  design action. Defaults:
  ``ξ = 1.55`` (UK NA Table A.NA.10, one ground-test profile, n = 1) and
  ``γ_t`` by pile type (UK NA Tables A.NA.6–8, R4, no explicit SLS
  verification: bored 2.0, driven 1.7, CFA 2.0), ``γ_Rd = 1.4`` (UK NA
  A.3.3.2, for design by calculation) — so the lumped divisor
  is 4.34 for a bored or CFA pile and 3.69 for a driven pile. The cap is
  checked to BS EN 1992-1-1 §6.4 (punching, control perimeter at 2d,
  β = 1.15). Supply ``xi`` / ``gamma_t`` / ``gamma_rd`` explicitly to
  override the defaults (more ground-test profiles lower ξ; explicit SLS
  verification lowers γ_t; γ_Rd = 1.2 only when a maintained load test
  was taken to the calculated, unfactored ultimate load);
  confirm the project values against the National Annex.
* ``ACI`` — the geotechnical capacity uses the same α/β static methods
  with a global factor of safety (ACI 318 does not prescribe a
  geotechnical pile-capacity method; the FHWA LRFD pile methods were not
  cited because their documents could not be verified for this module —
  see the module limitations). The pile cap is checked to ACI 318
  Chapter 13 (flexure at the column face, one-way shear at d, punching on
  the d/2 perimeter, φ = 0.90 flexure / 0.75 shear).

Solve for
---------
* ``capacity`` — CAPACITY of a given pile: ``Q_s``, ``Q_b``, ``Q_ult`` and
  the allowable ``Q_all`` (or EC7 ``R_c;d``). If an applied load ``Q`` is
  supplied, the utilisation (and the mobilised factor of safety, for the
  working-stress codes) is also reported. The default.
* ``pile_length`` — LENGTH for a load: the least pile length ``L`` (rounded
  up to the next 0.5 m) whose allowable capacity carries the required load
  ``Q`` at the chosen safety level, found by bisection because the shaft
  resistance grows with ``L``.

Pile cap (optional secondary result set)
----------------------------------------
Supply the cap dimensions and the pile grid and the module checks the cap
as a pad on piles: the column load is shared equally between the piles
(concentric load), the bending moment at the column face comes from the
pile reactions outside the face, one-way shear from the reactions beyond
the critical section at ``d`` from the face, and punching from the net
load after deducting the piles inside the punching perimeter. The grid is
square (``cap_n_piles`` = 1, 4, 9, 16 or 25) at spacing ``cap_spacing``,
centred on the column. The cap is always a CHECK of a given cap and its
provided steel — it is never sized by this module.

Lengths in m (pile) and mm (cap), unit weights in kN/m³, strengths and
stresses in kPa (soil) and MPa (concrete/steel), loads in kN. A pile that
cannot carry the demand is reported honestly rather than fabricated.
"""
from __future__ import annotations

import math
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth
from omniciv_compute.schemas.shared_derivations import (
    BarSpec,
    EffectiveDepthInput,
)


class PileCapacityInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["BS8004", "EC7", "ACI"] = Field(
        default="BS8004",
        description="Design code: BS8004 (BS 8004 + BS 8110-1 cap), EC7 (BS EN 1997-1 §7 + BS EN 1992-1-1 §6.4 cap) or ACI (α/β static methods with FS + ACI 318 Ch. 13 cap)",
    )
    solve_for: Literal["capacity", "pile_length"] = Field(
        default="capacity",
        description="capacity = capacity of a given pile; pile_length = least pile length (rounded up to 0.5 m) that carries a required load Q",
    )
    soil: Literal["clay", "sand"] = Field(
        default="clay",
        description="clay = undrained, α-method shaft + N_c end bearing; sand = drained, β-method shaft + N_q end bearing",
    )

    # ── Pile geometry ─────────────────────────────────────────────────────────
    D: float = Field(description="Pile diameter D — in the unit given by D_unit (default m); at most 10 m in either unit", gt=0, le=10_000)
    D_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit D is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    L: Optional[float] = Field(
        default=None,
        description="Pile length L (m) — capacity mode only; pile_length mode solves for it",
        gt=0, le=200,
    )

    # ── Applied load ──────────────────────────────────────────────────────────
    Q: Optional[float] = Field(
        default=None,
        description="Applied axial compressive load Q (kN) — required for pile_length; optional in capacity mode to report utilisation",
        gt=0, le=1e9,
    )

    # ── Clay strength (kPa) ───────────────────────────────────────────────────
    cu: float = Field(
        default=0.0,
        description="Undrained shear strength c_u, average along the shaft (kPa) — clay only",
        ge=0, le=100000,
    )
    cu_base: Optional[float] = Field(
        default=None,
        description="Undrained shear strength c_u at the pile base (kPa); defaults to cu — clay only",
        ge=0, le=100000,
    )
    alpha: Optional[float] = Field(
        default=None,
        description="Adhesion factor α for the shaft (Tomlinson); defaults to 0.7 (bored pile in stiff clay) — clay only. Driven piles take a higher α.",
        gt=0, le=1.5,
    )
    Nc: float = Field(
        default=9.0,
        description="End-bearing factor N_c (deep foundation, default 9) — clay only",
        gt=0, le=20,
    )

    # ── Sand strength ─────────────────────────────────────────────────────────
    phi: float = Field(
        default=0.0,
        description="Effective friction angle φ′ (degrees) — sand only",
        ge=0, le=50,
    )
    gamma_eff: float = Field(
        default=0.0,
        description="Effective unit weight of the soil γ′ (kN/m³) — sand only",
        ge=0, le=30,
    )
    beta: Optional[float] = Field(
        default=None,
        description="Shaft friction coefficient β = K·tanδ — sand only; when omitted, Burland's β = (1 − sinφ′)·tanφ′ is used",
        gt=0, le=2,
    )

    # ── Safety ────────────────────────────────────────────────────────────────
    FS: float = Field(
        default=2.5,
        description="Global factor of safety for the allowable capacity (BS 8004 / ACI working stress)",
        gt=1, le=10,
    )
    gamma_cu: float = Field(default=1.4, description="EC7 partial factor on undrained strength c_u", ge=1.0, le=3)
    gamma_phi: float = Field(default=1.25, description="EC7 partial factor on tanφ′", ge=1.0, le=3)
    pile_type: Literal["bored", "driven", "cfa"] = Field(
        default="bored",
        description="Pile installation type — sets the EC7 total resistance factor γ_t default (UK NA Tables A.NA.6–8, R4, no explicit SLS verification): bored 2.0, driven 1.7, CFA 2.0. Only the EC7 path uses it.",
    )
    xi: Optional[float] = Field(
        default=None,
        description="EC7 correlation factor ξ (EN 1997-1 §7.6.2.3); defaults to 1.55 — UK NA Table A.NA.10 for a single ground-test profile (n = 1). Supply the project value when more profiles were tested (ξ falls as n grows).",
        ge=1.0, le=3,
    )
    gamma_t: Optional[float] = Field(
        default=None,
        description="EC7 total resistance factor γ_t (EN 1997-1 §7.6.2.3 / Annex A); defaults by pile type (UK NA Tables A.NA.6–8, R4, DA1-C2, no explicit SLS verification): bored 2.0, driven 1.7, CFA 2.0. Supply the project value to override.",
        ge=1.0, le=3,
    )
    gamma_rd: Optional[float] = Field(
        default=None,
        description="EC7 model factor γ_Rd (UK NA A.3.3.2, for pile design by calculation); defaults to 1.4. Supply 1.2 only when a maintained load test was taken to the calculated, unfactored ultimate load. Only the EC7 path uses it.",
        ge=1.0, le=3,
    )

    # ── EC2 cap partial factors (cap check only) ──────────────────────────────
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2 cap)", gt=0, le=1)
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2 cap)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2 cap)", gt=0, le=3)

    # ── Pile cap (optional check; all-or-nothing — see the validator) ─────────
    cap_B: Optional[float] = Field(default=None, description="Pile-cap width B (mm)", gt=0, le=100000)
    cap_L: Optional[float] = Field(default=None, description="Pile-cap length L (mm); defaults to cap_B (square cap)", gt=0, le=100000)
    cap_bc: Optional[float] = Field(default=None, description="Column width b_c (mm)", gt=0, le=100000)
    cap_hc: Optional[float] = Field(default=None, description="Column depth h_c (mm); defaults to cap_bc (square column)", gt=0, le=100000)
    cap_d: Optional[float] = Field(default=None, description="Cap effective depth d to the bottom-steel centroid (mm). Give this OR cap_d_from, not both", gt=0, le=100000)
    cap_d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive the cap effective depth from the cap overall depth, the cover and the bar diameter (the form exams give). Give this OR cap_d, not both")
    cap_h: Optional[float] = Field(default=None, description="Cap overall depth h (mm) — the gross-area minimum steel runs only when h is supplied", gt=0, le=100000)
    cap_fck: Optional[float] = Field(default=None, description="Cap concrete strength: f_ck (EC2 cylinder), f′_c (ACI) or f_cu (BS 8110 cube) (MPa)", gt=0, le=90)
    cap_fyk: Optional[float] = Field(default=None, description="Cap steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa)", gt=0, le=1000)
    cap_As_prov: Optional[float] = Field(default=None, description="Cap provided bottom steel parallel to B, total over the length L (mm²). Give this OR cap_bars, not both", gt=0, le=10000000)
    cap_bars: Optional[BarSpec] = Field(default=None, description="Cap provided bottom steel as bars, e.g. \"8T16\" — the count form (total each direction). Give this OR cap_As_prov, not both")
    cap_As_prov_L: Optional[float] = Field(default=None, description="Cap provided bottom steel parallel to L, total over the width B (mm²); defaults to cap_As_prov", gt=0, le=10000000)
    cap_n_piles: Optional[int] = Field(default=None, description="Number of piles under the cap — a square grid: 1, 4, 9, 16 or 25")
    cap_spacing: Optional[float] = Field(default=None, description="Pile centre-to-centre spacing s in the square grid (mm)", gt=0, le=100000)

    @model_validator(mode="after")
    def _well_posed(self) -> "PileCapacityInput":
        # H13 — the diameter cap is 10 m in the canonical unit.
        if (self.D / 1000.0 if self.D_unit == "mm" else self.D) > 10:
            raise ValueError("the pile diameter is at most 10 m (10,000 mm)")
        # 1) Strength must be meaningful for the soil model.
        if self.soil == "clay":
            if self.cu <= 0:
                raise ValueError("clay analysis requires the undrained shear strength c_u > 0")
        else:  # sand
            if self.phi <= 0:
                raise ValueError("sand analysis requires the friction angle φ′ > 0")
            if self.gamma_eff <= 0:
                raise ValueError("sand analysis requires the effective unit weight γ′ > 0")

        # 2) The chosen question's inputs must be present.
        if self.solve_for == "capacity":
            if self.L is None:
                raise ValueError("capacity requires the pile length L")
        else:  # pile_length
            if self.Q is None:
                raise ValueError("pile_length requires the required load Q")
            if self.L is not None:
                raise ValueError("pile_length solves for the length — do not also supply L")

        # 3) Defaults that depend on other fields.
        if self.cu_base is None:
            self.cu_base = self.cu
        if self.alpha is None:
            self.alpha = 0.7

        # 3b) EC7 DA1-C2 defaults (UK National Annex): ξ = 1.55 for a
        # single ground-test profile (Table A.NA.10, n = 1); γ_t by pile
        # type (Tables A.NA.6–8, R4, no explicit SLS verification:
        # bored 2.0, driven 1.7, CFA 2.0); γ_Rd = 1.4 (A.3.3.2, for
        # design by calculation — 1.2 only with a maintained load test
        # taken to the calculated, unfactored ultimate load). An
        # explicitly supplied value always wins. Resolved here so the
        # rest of the module — and the provenance — always see the
        # numbers actually used.
        if self.xi is None:
            self.xi = 1.55
        if self.gamma_t is None:
            self.gamma_t = {"bored": 2.0, "driven": 1.7, "cfa": 2.0}[self.pile_type]
        if self.gamma_rd is None:
            self.gamma_rd = 1.4
        if not (1.0 <= self.xi <= 3.0):
            raise ValueError("EC7 correlation factor ξ must lie between 1.0 and 3.0")
        if not (1.0 <= self.gamma_t <= 3.0):
            raise ValueError("EC7 total resistance factor γ_t must lie between 1.0 and 3.0")
        if not (1.0 <= self.gamma_rd <= 3.0):
            raise ValueError("EC7 model factor γ_Rd must lie between 1.0 and 3.0")

        # 4) The cap check is all-or-nothing.
        cap_fields = (
            self.cap_B, self.cap_L, self.cap_bc, self.cap_hc, self.cap_d,
            self.cap_d_from, self.cap_h, self.cap_fck, self.cap_fyk, self.cap_As_prov,
            self.cap_bars, self.cap_As_prov_L, self.cap_n_piles, self.cap_spacing,
        )
        if any(v is not None for v in cap_fields):
            missing = []
            if self.cap_B is None:
                missing.append("cap_B")
            if self.cap_bc is None:
                missing.append("cap_bc")
            if (self.cap_d is None) == (self.cap_d_from is None):
                missing.append("cap_d OR cap_d_from")
            if self.cap_fck is None:
                missing.append("cap_fck")
            if self.cap_fyk is None:
                missing.append("cap_fyk")
            if (self.cap_As_prov is None) == (self.cap_bars is None):
                missing.append("cap_As_prov OR cap_bars")
            if self.cap_n_piles is None:
                missing.append("cap_n_piles")
            if self.cap_spacing is None:
                missing.append("cap_spacing")
            if missing:
                raise ValueError(f"pile-cap check requires {', '.join(missing)} as well (cap fields are all-or-nothing)")
            if self.Q is None:
                raise ValueError("pile-cap check requires the applied load Q (the column load on the cap)")
            if self.cap_n_piles not in (1, 4, 9, 16, 25):
                raise ValueError("cap_n_piles must be a square grid: 1, 4, 9, 16 or 25 piles")
            if self.cap_L is None:
                self.cap_L = self.cap_B
            if self.cap_hc is None:
                self.cap_hc = self.cap_bc
            if self.cap_As_prov_L is None:
                self.cap_As_prov_L = self.cap_As_prov
            cap_d_eff = self.cap_d if self.cap_d is not None else effective_depth(self.cap_d_from.h, self.cap_d_from.cover, self.cap_d_from.bar_dia, self.cap_d_from.layers)["d"]
            if self.cap_h is not None and self.cap_h <= cap_d_eff:
                raise ValueError("cap overall depth h must exceed the effective depth d")
            if self.cap_B <= self.cap_bc or self.cap_L <= self.cap_hc:
                raise ValueError("the cap must project beyond the column (cap_B > b_c and cap_L > h_c)")
            # The outermost pile must sit inside the cap plan. Flush with
            # the cap face is accepted — pile cover is not modelled here.
            k = int(round(math.sqrt(self.cap_n_piles)))
            outermost = (k - 1) / 2.0 * self.cap_spacing
            if outermost + self.D * 1000.0 / 2.0 > self.cap_B / 2.0:
                raise ValueError("the outermost pile centre plus half the pile diameter must sit inside the cap width")
            if outermost + self.D * 1000.0 / 2.0 > self.cap_L / 2.0:
                raise ValueError("the outermost pile centre plus half the pile diameter must sit inside the cap length")
        return self
