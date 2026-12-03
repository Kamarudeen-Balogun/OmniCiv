"""Input schema for `struct.rc_slab` — design or check of a one-way spanning
solid reinforced-concrete slab (a 1 m wide strip), plus punching shear at an
internal slab–column connection, under **any of three design codes**.

Scope (v0.1.0)
--------------
* One-way slab only, designed/checked as a 1 m wide strip. Moments and shears
  come from elastic analysis of the stated single-span support condition
  (simply supported wL²/8, one end continuous, both ends continuous wL²/12,
  cantilever wL²/2); continuous multi-span slabs whose moments come from the
  code coefficient tables (BS 8110 Table 3.12, §3.5.2.4, subject to the
  §3.5.2.3 conditions; ACI 318 Table 6.5.2; EC2 frame analysis) are outside
  this module — the coefficients are not applied here.
* Two-way slab moments by coefficient tables are OUT of scope: the three
  codes do not codify them the same way (BS 8110 Tables 3.13/3.14, EC2
  analysis / yield-line, ACI 318 Direct Design Method §8.10), so no
  two-way moment is computed. A flat slab's punching check IS included when
  a column load is supplied.
* Flexure on the 1 m strip (same stress-block logic per code as the beam
  modules), one-way shear, minimum steel, distribution / shrinkage-and-
  temperature steel, and a deflection check (span/effective-depth ratio or
  minimum thickness per code). No shear reinforcement.
* Punching (optional, internal column only): supply ``N_Ed`` + ``bc`` and
  the module checks the slab–column connection the same way the pad-footing
  module checks a footing (per-code control perimeter). Edge/corner columns
  and moment transfer at the connection are outside this module.

Code
----
* ``BS8110`` — BS 8110-1:1997 §3.5 (solid slabs supported by beams or
  walls): flexure §3.4.4.4 (K′ = 0.156), one-way shear §3.5.5.2 (v_c from
  Table 3.8), deflection §3.5.7 (Table 3.9 basic ratios modified by
  Table 3.10), punching §3.7.7 (flat slabs), minimum/distribution steel
  Table 3.25. ``fck`` is read as the cube strength ``f_cu`` and ``fyk``
  as ``f_y``.
* ``EC2`` — BS EN 1992-1-1: bending §6.1, one-way shear §6.2.2
  (v_Rd,c with C_Rd,c = 0.18/γ_c), punching §6.4 (control perimeter at 2d,
  β = 1.15 for an interior column, face limit v_Rd,max = 0.5·ν·f_cd),
  deflection §7.4.2 (Eqs 7.16a/b, K from Table 7.4N, capped at 40K),
  minimum steel §9.2.1.1, transverse steel §9.3.1.1(2) (20% of the main
  steel). ``fck`` is the concrete cylinder strength, ``fyk`` the steel
  characteristic yield.
* ``ACI`` — ACI 318 Chapter 7 (one-way slabs): flexure by the Whitney
  block (§22.2, φ = 0.90 tension-controlled), one-way shear Table 22.5.5.1
  Eq (c) (no shear reinforcement — the §13.2.6.2 λ_s = 1.0 footing
  exception does NOT apply to slabs), punching §22.6.4.1 (d/2 perimeter,
  Table 22.6.5.2), minimum flexural steel §7.6.1.1 (0.0018·A_g, the same
  ratio as the shrinkage-and-temperature steel §24.4.3.2), minimum
  thickness Table 7.3.1.1 (ℓ/20, ℓ/24, ℓ/28, ℓ/10). ``fck`` is read as
  ``f'_c`` and ``fyk`` as ``f_y``; the size factor λ_s is 1.0 for
  footings only (§13.2.6.2) and follows §22.5.5.1.3 here.

Solve for
---------
* ``design`` — DESIGN: span + design load + trial effective depth →
  required main steel per metre (governing of span/support moments),
  distribution steel, one-way shear resistance, deflection utilisation and
  the required effective depth ``d_req`` (flexure + deflection). The steel
  is the unknown; do not also supply it.
* ``check`` — CHECK: given slab + provided steel → moment capacity and
  utilisation, one-way shear, deflection and (when a column load is
  supplied) punching utilisations. The provided steel is per metre of
  strip (mm²/m).

Loads
-----
One design load ``w_Ed`` (kN/m²) is used for the whole strip — it is the
TOTAL design uniformly distributed load, including the slab's own
self-weight. Add the self-weight (25 kN/m³ × h, or the code density) to
the imposed + finishes load before running the module; the module does
not add it, because in design mode the depth is part of the answer.
``L`` is the effective span. A slab that cannot carry the demand is
reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class RcSlabInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="BS8110",
        description="Design code: BS8110 (BS 8110-1 §3.5 solid slabs), EC2 (BS EN 1992-1-1 §§6.1/6.2.2/6.4/7.4.2/9.3) or ACI (ACI 318 Ch. 7 one-way slabs)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design = required steel + required depth from span + load; check = utilisations of a given slab + provided steel",
    )
    support: Literal["simply_supported", "one_end_continuous", "both_ends_continuous", "cantilever"] = Field(
        default="simply_supported",
        description="Single-span support condition: simply_supported (wL²/8), one_end_continuous (propped cantilever), both_ends_continuous (fixed-fixed wL²/12), cantilever (wL²/2)",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    L: float = Field(description="Effective span L (mm)", gt=0, le=100000)
    w_Ed: float = Field(description="Total design uniformly distributed load w_Ed (kN/m²) — including the slab self-weight; the module does not add it", gt=0, le=10000)

    # ── Depths ────────────────────────────────────────────────────────────────
    d: float = Field(description="Effective depth d to the main-steel centroid (mm)", gt=0, le=100000)
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 Table 3.25 and ACI §7.6.1.1 minima are on the gross area and run only when h is supplied; the ACI Table 7.3.1.1 thickness check also needs h", gt=0, le=100000)

    # ── Provided steel (check mode only: per metre of strip) ──────────────────
    As_prov: Optional[float] = Field(default=None, description="Provided main steel per metre of strip (mm²/m) — check mode only", gt=0, le=100000)
    As_prov_trans: Optional[float] = Field(default=None, description="Provided transverse (distribution) steel per metre of strip (mm²/m) — check mode only; used for the punching steel ratio, defaults to the code distribution requirement", gt=0, le=100000)

    # ── Punching (optional: internal slab–column connection only) ─────────────
    N_Ed: Optional[float] = Field(default=None, description="Design column load N_Ed (kN) for the punching check — internal column only; omit to skip punching", gt=0, le=100000)
    bc: Optional[float] = Field(default=None, description="Column width b_c (mm) — required when N_Ed is supplied", gt=0, le=100000)
    hc: Optional[float] = Field(default=None, description="Column depth h_c (mm); defaults to b_c (square column)", gt=0, le=100000)

    # ── Material strengths ────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa)", gt=0, le=90)
    fyk: float = Field(description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa)", gt=0, le=1000)

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcSlabInput":
        if self.h is not None and self.h <= self.d:
            raise ValueError("overall depth h must exceed the effective depth d")

        if self.solve_for == "design":
            if self.As_prov is not None or self.As_prov_trans is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov")
        else:  # check
            if self.As_prov is None:
                raise ValueError("check (solve_for='check') requires the provided main steel As_prov (mm²/m)")

        # Punching needs a column load AND a column size, together or not at all.
        if (self.N_Ed is None) != (self.bc is None):
            raise ValueError("punching needs both a column load N_Ed and a column size bc — supply both or neither")
        if self.hc is None and self.bc is not None:
            self.hc = self.bc

        return self
