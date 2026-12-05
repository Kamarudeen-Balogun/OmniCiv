"""Input schema for `struct.rc_slab_two_way` — two-way spanning solid
reinforced-concrete slab by the BS 8110-1:1997 coefficient tables
(Tables 3.13/3.14 for moments, Table 3.15 for shear).

Scope (v0.1.0)
--------------
* **BS 8110 ONLY.** The three codes do not codify two-way moments the
  same way (BS 8110 Tables 3.13/3.14, EC2 analysis / yield-line, ACI 318
  Direct Design Method §8.10), so — as with the pavement modules, which
  are AASHTO 1993 only — this module implements the one codified
  coefficient method and refuses to pretend the others are the same.
* Rectangular panel supported on four sides under a uniformly
  distributed ULS load ``w_Ed``. Moments per unit width from the
  coefficients: ``m_sx = β_sx·n·l_x²`` and ``m_sy = β_sy·n·l_x²``
  (§3.5.3.4, eqs 14–15; §3.5.3.3, eqs 10–11 for simply supported
  panels), with ``l_x`` the SHORTER span and ``l_y`` the longer span.
  Coefficients are tabulated at ly/lx = 1.0, 1.1, 1.2, 1.3, 1.4, 1.5,
  1.75, 2.0 and LINEARLY INTERPOLATED between them (the accepted
  practice — Structville, "Linear Interpolation for Structural
  Engineers", interpolates Table 3.14 the same way). A ratio above 2.0
  is a one-way slab, not a two-way panel, and is refused.
* Ten edge conditions: ``simply_supported`` (Table 3.13 — corners free
  to lift, no torsion provision) plus the nine Table 3.14 panel types
  (corners prevented from lifting, provision for torsion): interior
  (four edges continuous), one short / one long edge discontinuous, two
  adjacent / two short / two long edges discontinuous, three edges
  discontinuous (one long / one short edge continuous), four edges
  discontinuous. A "—" in the table (no continuous edge in that
  direction) means NO support moment in that direction.
* Flexure steel per moment by the BS 8110 §3.4.4.4 K-method (the same
  stress block as ``struct.rc_slab``: 0.67f_cu/γ_m over 0.9x,
  f_yd = f_y/1.15, K′ = 0.1558), with the Table 3.25 minimum per
  direction when the overall depth ``h`` is supplied (Table 3.25
  tabulates f_y = 250 and 460 N/mm² only — for any other f_y the minimum
  is not evaluated, exactly as in ``struct.rc_slab``). Target edition: the
  final amended BS 8110-1:1997 (Amendment 3, 2005).
* Shear from Table 3.15 (``v_sx = β_vx·n·l_x``, ``v_sy = β_vy·n·l_x``,
  §3.5.3.7) for RESTRAINED panels only, checked against the Table 3.8
  concrete shear stress v_c — the simply-supported (Table 3.13) panel
  has no Table 3.15 row and gets no shear check.
* Deflection §3.5.7: the span/effective-depth ratio is based on the
  SHORTER span; basic ratio 20 for a simply supported panel, 26 for any
  panel with a continuous edge (Table 3.9), modified by the Table 3.10
  factor from the short-span span moment and its steel.
* The moments apply to the MIDDLE strips only (§3.5.3.5 rule 1–2:
  middle strip 3/4 of the width, each edge strip 1/8) and NO
  redistribution is made (rule 2). Edge-strip steel beyond the Table
  3.25 minimum is not computed.

Left out (flagged in code, not silently approximated)
----------------------------------------------------
* §3.5.3.6 — adjustment of support moments where adjacent panels have
  unequal conditions (fixed-end-moment distribution).
* Torsion reinforcement amounts (§3.5.3.5 rules 5–7: 3/4 of the maximum
  mid-span steel in each of four layers at a corner simply supported on
  both meeting edges, half at a corner continuous over one edge only,
  none where continuous over both) — the rules are stated, the areas
  are not computed.
* Pattern loading, holes/openings, concentrated loads, prestressing.
* EC2 two-way design (EN 1992-1-1 has no coefficient table for two-way
  slabs); the ACI 318 Direct Design Method (§8.10) lives in the sibling
  struct.rc_slab_ddm.

Loads
-----
One design load ``w_Ed`` (kN/m²) is used for the whole panel — it is the
TOTAL design uniformly distributed load, including the slab's own
self-weight. Add the self-weight to the imposed + finishes load before
running the module; the module does not add it, because in design mode
the depth is part of the answer.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth
from omniciv_compute.schemas.shared_derivations import (
    EffectiveDepthInput,
    LoadBuildup,
)

EdgeCondition = Literal[
    "simply_supported",
    "interior",
    "one_short_edge_discontinuous",
    "one_long_edge_discontinuous",
    "two_adjacent_edges_discontinuous",
    "two_short_edges_discontinuous",
    "two_long_edges_discontinuous",
    "three_edges_discontinuous_one_long_continuous",
    "three_edges_discontinuous_one_short_continuous",
    "four_edges_discontinuous",
]


class RcSlabTwoWayInput(BaseModel):
    # ── Panel ─────────────────────────────────────────────────────────────────
    edge_condition: EdgeCondition = Field(
        default="interior",
        description="Edge condition (BS 8110-1 Table 3.14 panel type; simply_supported uses Table 3.13): interior (four edges continuous), one_short_edge_discontinuous, one_long_edge_discontinuous, two_adjacent_edges_discontinuous, two_short_edges_discontinuous, two_long_edges_discontinuous, three_edges_discontinuous_one_long_continuous, three_edges_discontinuous_one_short_continuous, four_edges_discontinuous",
    )
    lx: float = Field(description="Effective span in the short direction l_x (mm) — the SHORTER span", gt=0, le=100000)
    ly: float = Field(description="Effective span in the long direction l_y (mm) — the LONGER span; ly/lx must not exceed 2.0", gt=0, le=100000)
    w_Ed: Optional[float] = Field(default=None, description="Total design uniformly distributed load w_Ed (kN/m²) — including the slab self-weight; the module does not add it. Give this OR load_buildup OR the four moments, not more than one", gt=0, le=10000)
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component loads (kN/m²) the exam gives — self-weight, finishes, partitions, imposed — combined into the design load w_Ed as the first worked steps. Give this OR w_Ed OR the four moments, not more than one")
    M_sx_sup: Optional[float] = Field(default=None, description="H11 — design support moment, short span (kN·m/m, hogging) given directly, with the other three moments: the steel is sized for these four moments instead of deriving them from the load and the Table 3.13/3.14 coefficients. Shear is then not checked (it needs the load) — stated as a limitation. Give all four moments OR w_Ed OR load_buildup, not more than one (0 is allowed — a simply supported edge has no support moment)", ge=0, le=1000000)
    M_sx_span: Optional[float] = Field(default=None, description="H11 — design span moment, short span (kN·m/m, sagging) given directly, with the other three moments (see M_sx_sup)", ge=0, le=1000000)
    M_sy_sup: Optional[float] = Field(default=None, description="H11 — design support moment, long span (kN·m/m, hogging) given directly, with the other three moments (see M_sx_sup; 0 is allowed)", ge=0, le=1000000)
    M_sy_span: Optional[float] = Field(default=None, description="H11 — design span moment, long span (kN·m/m, sagging) given directly, with the other three moments (see M_sx_sup)", ge=0, le=1000000)

    # ── Depths ────────────────────────────────────────────────────────────────
    d: Optional[float] = Field(default=None, description="Effective depth d to the short-span (outer-layer) steel (mm). Give this OR d_from, not both", gt=0, le=100000)
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the overall depth h, the cover and the bar diameter (the form exams give). Give this OR d, not both")
    dy: Optional[float] = Field(default=None, description="Effective depth d_y to the long-span (inner-layer) steel (mm) — defaults to d, or to d minus one bar diameter when d_from gives the diameter; supply it (usually d minus one bar diameter) when the long direction governs", gt=0, le=100000)
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — the BS 8110 Table 3.25 minimum steel is on the gross area and runs only when h is supplied", gt=0, le=100000)

    # ── Material strengths ────────────────────────────────────────────────────
    fcu: float = Field(description="Concrete cube strength f_cu (MPa)", gt=0, le=90)
    fy: float = Field(description="Steel yield strength f_y (MPa)", gt=0, le=1000)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcSlabTwoWayInput":
        # H11 — one demand path: a direct w_Ed, the component build-up, or
        # the four design moments given directly as a set.
        moments_given = [self.M_sx_sup, self.M_sx_span, self.M_sy_sup, self.M_sy_span]
        moments = any(m is not None for m in moments_given)
        if moments and any(m is None for m in moments_given):
            raise ValueError("the moments come as a set — give all four (M_sx_sup, M_sx_span, M_sy_sup, M_sy_span) or none")
        demand = [self.w_Ed is not None, self.load_buildup is not None, moments]
        if sum(demand) != 1:
            raise ValueError("give exactly one of the design load w_Ed, the component loads (load_buildup) or the four moments (M_sx_sup, M_sx_span, M_sy_sup, M_sy_span)")
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the two-way slab converts the factored load into moments itself — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if self.lx > self.ly:
            raise ValueError("lx is the shorter span — swap lx and ly so that lx <= ly")
        ratio = self.ly / self.lx
        if ratio > 2.0:
            raise ValueError(
                f"ly/lx = {ratio:.3f} exceeds 2.0 — the slab is one-way, not two-way; "
                "use struct.rc_slab (one-way strip) instead"
            )
        d_eff = self.d if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and self.h <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")
        if self.dy is not None and self.dy > d_eff:
            raise ValueError("the long-span depth dy (inner layer) must not exceed d (outer layer)")
        if self.dy is None:
            # Inner layer sits one bar diameter below the outer layer when the
            # diameter is known (d_from); otherwise the old default, dy = d.
            self.dy = d_eff - self.d_from.bar_dia if self.d_from is not None else d_eff
        return self
