"""Input schema for `struct.rc_slab_ddm` — two-way flat-plate slab by the
ACI 318 Direct Design Method (DDM), §8.10 (ACI 318-19; §13.6 in ACI 318-05).

Scope (v0.1.0)
--------------
* **ACI 318 ONLY, flat plate WITHOUT beams, exterior edge WITHOUT edge
  beam.** The DDM is a floor-system method, not a single-panel method: one
  run designs ONE direction of a multi-span flat-plate floor (run it once
  per direction, swapping l1/l2). The three codes do not codify two-way
  moments the same way (BS 8110 Tables 3.13/3.14 for a single panel,
  EC2 analysis / yield-line, ACI 318 DDM §8.10), so — as with the pavement
  modules, which are AASHTO 1993 only — this module implements the one
  codified method that verifies for its system and refuses to pretend the
  others are the same. The BS 8110 single-panel method lives in the sibling
  ``struct.rc_slab_two_way``; EC2 has no coefficient method at all (EN
  1992-1-1 Annex I requires a proven analysis — grillage, FE, yield line
  or equivalent frame — and the IStructE Manual's Table 5.3 coefficients
  are the BS 8110 values, not an EN clause).
* The DDM limits (§8.10.2) are CHECKED, not assumed away: at least three
  continuous spans in each direction (``spans_1``, ``spans_2`` ≥ 3);
  successive spans within one-third of the longer (stated as an assumption
  — the module takes one span per direction, so it cannot measure the
  neighbours); rectangular panels with longer/shorter ≤ 2.0
  (centre-to-centre); column offset ≤ 10% (assumed — no offset input);
  gravity loads only, uniformly distributed; unfactored L/D ≤ 2.
* Total static moment (§8.10.3.2): ``M_o = q_u·l2·ln²/8`` with ln the clear
  span face-to-face of supports, not taken less than 0.65·l1.
* Longitudinal distribution (§8.10.4): interior span — negative 0.65 M_o,
  positive 0.35 M_o; end span (flat plate WITHOUT edge beam, Table
  8.10.4.2) — exterior negative 0.26 M_o, positive 0.52 M_o, interior
  negative 0.70 M_o.
* Lateral distribution (§8.10.5/§8.10.6, no beams so αf = 0): the column
  strip takes exterior negative 1.00, positive 0.60, interior negative
  0.75 of the total strip moment; the middle strip takes the remainder.
  Column-strip width is 0.25·l1 or 0.25·l2 on each side of the column
  centreline, whichever is smaller (total min(l1, l2)/2); the middle strip
  is the rest of l2.
* Flexure steel per strip location by the exact ACI Whitney block (the
  platform convention, as in ``struct.rc_slab``: φ = 0.90 assumed, then
  verified tension-controlled, ε_t ≥ 0.005), with the ACI 318-19 §8.6.1.1
  minimum As,min = 0.0018·A_g = 0.0018·b·h per strip.
* Shear as in the published DDM examples: beam (one-way) shear with
  φVc = 0.17·φ·λ·√f′c·bw·d (Table 22.5.5.1(c), φ = 0.75) and punching
  shear with φVc = 0.33·φ·λ·√f′c·b0·d (Table 22.6.5.2, interior-column
  expression), λ = 1 (normal-weight concrete).
* Minimum thickness (Table 8.3.1.1, no drop panels): exterior
  ln_long/30, interior ln_long/33 at f_y = 420 MPa (rows verified for
  f_y = 280/420/520 MPa); the governing check is h ≥ ln_long/30, and
  never less than 5 in (125 mm) per §8.3.1.1(a).

Left out (flagged in code, not silently approximated)
----------------------------------------------------
* Slabs WITH beams (αf, βt, Table 8.10.4.2 columns other than "without
  edge beam", Table 8.10.5.7 beam shares) and flat slabs WITH drop panels
  (different Table 8.3.1.1 divisors, multiple punching perimeters).
* Moment transfer to columns (§8.4.2, γf) and factored moments in columns
  (§8.10.7); the §8.6.1.2 additional minimum steel where two-way shear
  stress is high; the §8.10.4.4 10% moment modification.
* Equivalent Frame Method (§8.11), pattern loading, openings, prestressing,
  lateral loads, EC2 two-way design.

Loads
-----
One factored load ``qu`` (kN/m²) is used for the whole floor — it is the
TOTAL factored uniformly distributed load. ``D`` and ``L`` are the
UNFACTORED dead and live loads (kN/m²) and are used only for the §8.10.2.6
limit L/D ≤ 2; they should be consistent with qu (qu ≈ 1.2·D + 1.6·L
under ACI 318 §5.3.1), but the module does not recompute qu from them.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class RcSlabDdmInput(BaseModel):
    # ── Floor geometry (one direction per run) ───────────────────────────────
    l1: float = Field(description="Span in the direction of the moments l_1, centre-to-centre of supports (mm)", gt=0, le=100000)
    l2: float = Field(description="Span transverse to the moments l_2, centre-to-centre of supports — the width of the design strip (mm)", gt=0, le=100000)
    c1: float = Field(description="Column dimension in the l_1 direction c_1 (mm)", gt=0, le=10000)
    c2: float = Field(description="Column dimension in the l_2 direction c_2 (mm)", gt=0, le=10000)
    spans_1: int = Field(default=3, description="Number of continuous spans in the l_1 direction — DDM needs at least 3 (§8.10.2.1)", ge=3, le=100)
    spans_2: int = Field(default=3, description="Number of continuous spans in the l_2 direction — DDM needs at least 3 (§8.10.2.1)", ge=3, le=100)

    # ── Loads ────────────────────────────────────────────────────────────────
    qu: float = Field(description="Total factored uniformly distributed load q_u (kN/m²)", gt=0, le=10000)
    D: float = Field(description="Unfactored dead load (kN/m²) — for the §8.10.2.6 limit L/D ≤ 2 only", ge=0, le=10000)
    L: float = Field(description="Unfactored live load (kN/m²) — for the §8.10.2.6 limit L/D ≤ 2 only", ge=0, le=10000)

    # ── Section ──────────────────────────────────────────────────────────────
    h: float = Field(description="Overall slab thickness h (mm)", gt=0, le=100000)
    d: float = Field(description="Effective depth d (mm) — the depth to the steel in the direction being designed", gt=0, le=100000)

    # ── Materials ────────────────────────────────────────────────────────────
    fc: float = Field(description="Concrete cylinder strength f'_c (MPa)", gt=0, le=70)
    fy: float = Field(description="Steel yield strength f_y (MPa)", gt=0, le=700)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcSlabDdmInput":
        if self.c1 >= self.l1:
            raise ValueError("column dimension c_1 must be smaller than the span l_1")
        if self.c2 >= self.l2:
            raise ValueError("column dimension c_2 must be smaller than the span l_2")
        ratio = max(self.l1, self.l2) / min(self.l1, self.l2)
        if ratio > 2.0:
            raise ValueError(
                f"longer/shorter span ratio = {ratio:.3f} exceeds 2.0 — the DDM "
                "needs rectangular panels with a ratio not over 2 (§8.10.2.3)"
            )
        if self.h <= self.d:
            raise ValueError("overall thickness h must exceed the effective depth d")
        if self.D <= 0 and self.L <= 0:
            raise ValueError("D and L cannot both be zero — the factored load qu must come from dead and live load")
        if self.D <= 0 and self.L > 0:
            raise ValueError("unfactored dead load D must be positive when there is live load — L/D ≤ 2 cannot be checked against D = 0")
        if self.L > 2.0 * self.D:
            raise ValueError(
                f"unfactored L/D = {self.L / self.D:.3f} exceeds 2.0 — the Direct "
                "Design Method does not apply (§8.10.2.6)"
            )
        return self
