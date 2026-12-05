"""Input schema for ``transport.pavement_flexible`` — AASHTO 1993 flexible
pavement design: design traffic W18, subgrade CBR, reliability, overall
standard deviation and serviceability loss → the REQUIRED structural
number SN_req (solved from the AASHTO 1993 design equation, never taken as
a given) and the PROVIDED structural number from the layer coefficients,
thicknesses and drainage coefficients.

Scope (v0.1.0)
--------------
* One method only — the AASHTO 1993 Guide for Design of Pavement
  Structures flexible-pavement equation. The UK DMRB route (HD 26/06)
  sizes flexible pavements from design charts (traffic in million
  standard axles against foundation class), not a closed-form equation;
  no verifiable closed-form path exists, so it is NOT implemented here —
  the ``code`` field accepts ``"AASHTO"`` only and the gap is recorded in
  the module docstring and in docs/HANDOVER.md. There is no Eurocode
  flexible-pavement design method.
* Subgrade modulus from CBR: M_r = 10 × CBR (MPa), the correlation the
  pavement course teaches (AASHTO 1993 also gives M_r(psi) = 1500 × CBR,
  i.e. 10.34 MPa per CBR point — within 3% of the 10 × CBR form used
  here). The equation itself works in psi, so M_r is converted
  (1 MPa = 145.038 psi).
* Three layers at most (surface / base / subbase), thicknesses in mm,
  converted to inches for the AASHTO formula. The base and subbase are
  optional (a pavement without a subbase sets D3 to nothing); the surface
  is always present.
* The AASHTO equation is solved for SN_req by bisection on SN in
  (0.01, 12). A traffic level whose required SN falls outside that range
  is reported honestly, not fabricated.

Inputs
------
* ``W18`` — design ESALs over the design life (from
  transport.pavement_traffic).
* ``CBR`` — subgrade California bearing ratio (%).
* ``reliability`` — design reliability R (%, default 90). The standard
  normal deviate Z_R is computed from R (R = 90% → Z_R = −1.282).
* ``S0`` — overall standard deviation (default 0.45; AASHTO 1993
  recommends 0.40–0.50 for flexible pavements).
* ``p0`` / ``pt`` — initial / terminal serviceability (defaults 4.2 /
  2.5); ΔPSI = p0 − pt. The equation's serviceability term uses the
  published fixed reference (4.2 − 1.5), not the design's p0/pt.
* ``a1``, ``D1_mm`` — surface layer coefficient and thickness (mm).
* ``a2``, ``D2_mm``, ``m2`` — base coefficient, thickness (mm), drainage
  coefficient (defaults a2 = 0.14, m2 = 1.0; D2 omitted = no base).
* ``a3``, ``D3_mm``, ``m3`` — subbase coefficient, thickness (mm),
  drainage coefficient (defaults a3 = 0.11, m3 = 1.0; D3 omitted =
  no subbase).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult


class PavementFlexibleInput(BaseModel):
    # ── Standard ────────────────────────────────────────────────────────────
    code: Literal["AASHTO"] = Field(
        default="AASHTO",
        description="Design standard: AASHTO 1993 Guide for Design of Pavement Structures (flexible-pavement equation). No other closed-form path is implemented (see module docstring).",
    )

    # ── Demand and subgrade ─────────────────────────────────────────────────
    W18: float | None = Field(default=None, description="Design ESALs W18 over the design life (from transport.pavement_traffic). Give this OR upstream, not both", gt=0, le=1e12)
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the design ESALs carried forward from transport.pavement_traffic (output_key 'W18'): the traffic result feeds this design instead of being re-typed. Give this OR W18, not both",
    )
    CBR: float = Field(description="Subgrade California bearing ratio CBR (%) — resilient modulus is M_r = 10 × CBR (MPa)", gt=0, le=100)

    # ── AASHTO design parameters ────────────────────────────────────────────
    reliability: float = Field(default=90.0, description="Design reliability R (%) — Z_R is the standard normal deviate for R (90% → −1.282)", gt=50, le=99.9)
    S0: float = Field(default=0.45, description="Overall standard deviation S0 (AASHTO 1993 recommends 0.40–0.50 for flexible pavements)", gt=0, le=1)
    p0: float = Field(default=4.2, description="Initial serviceability p0 (PSI)", gt=0, le=5)
    pt: float = Field(default=2.5, description="Terminal serviceability pt (PSI) — must be below p0", gt=0, le=5)

    # ── Layers (thicknesses in mm; AASHTO works in inches) ─────────────────
    a1: float = Field(description="Surface layer coefficient a1 (asphalt ≈ 0.44)", gt=0, le=1)
    D1_mm: float = Field(description="Surface thickness D1 — in the unit given by D1_unit (default mm)", gt=0, le=1_000_000)
    D1_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit D1_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    a2: float = Field(default=0.14, description="Base layer coefficient a2 (granular ≈ 0.14)", gt=0, le=1)
    D2_mm: Optional[float] = Field(default=None, description="Base thickness D2 — in the unit given by D2_unit (default mm); omit for no base", gt=0, le=1_000_000)
    D2_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit D2_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )
    m2: float = Field(default=1.0, description="Base drainage coefficient m2 (1.0 = good drainage)", gt=0, le=1.5)
    a3: float = Field(default=0.11, description="Subbase layer coefficient a3 (granular ≈ 0.11)", gt=0, le=1)
    D3_mm: Optional[float] = Field(default=None, description="Subbase thickness D3 — in the unit given by D3_unit (default mm); omit for no subbase", gt=0, le=1_000_000)
    D3_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit D3_mm is given in: 'mm' (default) or 'm'. Converted explicitly in the steps, never silently assumed",
    )

    @model_validator(mode="after")
    def _h13_caps(self) -> "PavementFlexibleInput":
        # H13 — caps are 1000 mm in the canonical unit.
        for val, unit, name in (
            (self.D1_mm, self.D1_unit, "surface thickness D1"),
            (self.D2_mm, self.D2_unit, "base thickness D2"),
            (self.D3_mm, self.D3_unit, "subbase thickness D3"),
        ):
            if val is not None and (val * 1000.0 if unit == "m" else val) > 1000:
                raise ValueError(f"the {name} is at most 1000 mm (1 m)")
        return self
    m3: float = Field(default=1.0, description="Subbase drainage coefficient m3 (1.0 = good drainage)", gt=0, le=1.5)

    @model_validator(mode="after")
    def _well_posed(self) -> "PavementFlexibleInput":
        if self.pt >= self.p0:
            raise ValueError("terminal serviceability pt must be below the initial serviceability p0 (ΔPSI must be positive)")
        # H6 — one W18 path: a direct value or the carried-forward result.
        if (self.W18 is None) == (self.upstream is None):
            raise ValueError("give the design ESALs W18 OR the carried-forward result (upstream), not both and not neither")
        if self.upstream is not None and self.upstream.output_key != "W18":
            raise ValueError(f"this module can only carry forward a 'W18' result, not '{self.upstream.output_key}'")
        return self
