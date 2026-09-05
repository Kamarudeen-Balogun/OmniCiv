"""Input schema for `struct.rc_beam_flexure` — flexure of a reinforced-concrete
beam section, for **any common section**, **either design code**, solving for
**whichever quantity is unknown**.

Sections
--------
* ``rectangular`` — width ``b`` and effective depth ``d`` (today's default).
* ``T`` / ``L`` (flanged) — an effective flange of width ``bf`` and thickness
  ``hf`` sitting on a web of width ``bw`` (``b`` is ignored for flanged shapes;
  the web width is ``bw``). T and L differ only in how ``bf`` is derived and how
  they are drawn — the flexural mechanics are identical for a given ``bf``.

Reinforcement
-------------
Tension steel ``As`` at depth ``d``; optional compression steel ``As_prime`` at
depth ``d_prime`` (a *doubly-reinforced* section). In design mode the required
compression steel is computed automatically when the section would otherwise be
over-reinforced.

Code
----
* ``EC2`` — BS EN 1992-1-1 rectangular stress block (λ, η factors), design
  strengths ``f_cd = α_cc·f_ck/γ_c`` and ``f_yd = f_yk/γ_s``. ``fck`` is the
  concrete cylinder strength, ``fyk`` the steel characteristic yield.
* ``ACI`` — ACI 318 Whitney stress block (``a = β₁·c``, stress ``0.85·f'_c``)
  with the strength-reduction factor ``φ``. ``fck`` is read as ``f'_c`` and
  ``fyk`` as ``f_y``; the EC2 partial factors are then ignored.

Solve for
---------
* ``moment`` — ANALYSIS: given the steel, return the design moment capacity
  ``M_Rd`` (EC2) / ``φ·M_n`` (ACI), neutral-axis depth, lever arm and the
  ductility / minimum-steel checks. This is the default and today's behaviour.
* ``steel`` — DESIGN: given a design moment ``M_Ed`` (``M_u`` for ACI), return
  the required tension steel ``A_s`` (and compression steel ``A_s'`` when the
  section must be doubly-reinforced).

Lengths are in millimetres, strengths in MPa (N/mm²), moments in kN·m. The
quantity being solved for is optional; the rest are required for the chosen mode.
A section that cannot carry the demand (even doubly-reinforced), or a geometry
that is physically impossible, is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator


class RcBeamFlexureInput(BaseModel):
    # ── Code & section configuration ──────────────────────────────────────────
    code: Literal["EC2", "ACI"] = Field(
        default="EC2",
        description="Design code: EC2 (BS EN 1992-1-1, λ/η block) or ACI 318 (Whitney block, φ)",
    )
    shape: Literal["rectangular", "T", "L"] = Field(
        default="rectangular",
        description="Section shape: rectangular, or T/L flanged (uses bf, hf, bw)",
    )
    solve_for: Literal["moment", "steel"] = Field(
        default="moment",
        description="moment = analysis (steel → capacity); steel = design (moment → required steel)",
    )

    # ── Geometry ──────────────────────────────────────────────────────────────
    b: float = Field(description="Section width b (mm) — rectangular sections", gt=0, le=100000)
    d: float = Field(description="Effective depth d to the tension-steel centroid (mm)", gt=0, le=100000)
    bf: Optional[float] = Field(default=None, description="Effective flange width b_f (mm) — T/L sections", gt=0, le=100000)
    hf: Optional[float] = Field(default=None, description="Flange thickness h_f (mm) — T/L sections", gt=0, le=100000)
    bw: Optional[float] = Field(default=None, description="Web width b_w (mm) — T/L sections", gt=0, le=100000)

    # ── Reinforcement (the unknown one is optional, per solve_for) ─────────────
    As: Optional[float] = Field(default=None, description="Area of tension reinforcement A_s (mm²)", gt=0, le=1000000)
    As_prime: Optional[float] = Field(default=None, description="Area of compression reinforcement A_s' (mm²) — doubly-reinforced", ge=0, le=1000000)
    d_prime: Optional[float] = Field(default=None, description="Depth d' to the compression-steel centroid (mm)", gt=0, le=100000)

    # ── Design demand (design mode) ────────────────────────────────────────────
    M_Ed: Optional[float] = Field(default=None, description="Design bending moment M_Ed / M_u (kN·m) — required when solving for steel", gt=0, le=1000000)

    # ── Material strengths ─────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder) or f'_c (ACI) (MPa)", gt=0, le=90)
    fyk: float = Field(description="Steel yield: f_yk (EC2) or f_y (ACI) (MPa)", gt=0, le=1000)

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcBeamFlexureInput":
        # 1) Geometry must be complete for the chosen shape.
        if self.shape in ("T", "L"):
            missing = [nm for nm, v in (("flange width bf", self.bf), ("flange thickness hf", self.hf), ("web width bw", self.bw)) if v is None]
            if missing:
                raise ValueError(f"{self.shape}-section requires " + ", ".join(missing))
            if self.hf is not None and self.hf >= self.d:
                raise ValueError("flange thickness hf must be less than the effective depth d")
            if self.bf is not None and self.bw is not None and self.bf < self.bw:
                raise ValueError("effective flange width bf cannot be smaller than the web width bw")

        # 2) Compression steel needs its depth; d' must sit above the tension steel.
        if self.As_prime is not None and self.As_prime > 0:
            if self.d_prime is None:
                raise ValueError("compression steel A_s' requires its depth d'")
            if self.d_prime >= self.d:
                raise ValueError("compression-steel depth d' must be less than the effective depth d")

        # 3) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "moment":
            if self.As is None:
                raise ValueError("analysis (solve_for='moment') requires the tension steel area A_s")
        else:  # steel (design)
            if self.M_Ed is None:
                raise ValueError("design (solve_for='steel') requires the design moment M_Ed")
            if self.As is not None:
                raise ValueError("design (solve_for='steel') computes A_s — do not also supply it")
        return self
