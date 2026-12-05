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
* ``BS8110`` — BS 8110-1:1997 simplified stress block (uniform stress
  ``0.67·f_cu/γ_m`` over ``0.9x``, γ_m = 1.50 concrete / 1.15 steel), ductility
  limit ``x ≤ d/2`` (K′ = 0.156, §3.4.4.4). ``fck`` is read as the cube strength
  ``f_cu`` and ``fyk`` as ``f_y``; the EC2 partial factors are then ignored.
  The minimum/maximum steel checks (Table 3.25, §3.12.6) are on the gross area
  ``A_c = b·h`` and run only when the overall depth ``h`` is supplied. Target
  edition: the final amended BS 8110-1:1997 (Amendment 3, 2005).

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

from omniciv_compute.core.derivations import effective_depth, parse_bar_spec
from omniciv_compute.schemas.shared_derivations import (
    BarSpec,
    EffectiveDepthInput,
    LoadBuildup,
    SpanLoadInput,
)


class RcBeamFlexureInput(BaseModel):
    # ── Code & section configuration ──────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="EC2",
        description="Design code: EC2 (BS EN 1992-1-1, λ/η block), ACI 318 (Whitney block, φ) or BS 8110-1 (0.67f_cu/γ_m block, K′ = 0.156)",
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
    b: float = Field(description="Section width b (mm) — rectangular sections — in the unit given by b_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    b_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit b is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    d: Optional[float] = Field(default=None, description="Effective depth d to the tension-steel centroid (mm). Supply this OR d_from, not both — in the unit given by d_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    d_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the stated section — overall depth h, nominal cover and main bar diameter. Supply this OR d, not both")
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 only: the minimum/maximum steel checks (Table 3.25, §3.12.6) are on the gross area A_c = b·h and run only when h is supplied. When d_from is given and h is omitted, h is taken from d_from — in the unit given by h_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    bf: Optional[float] = Field(default=None, description="Effective flange width b_f (mm) — T/L sections — in the unit given by bf_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bf_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bf is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hf: Optional[float] = Field(default=None, description="Flange thickness h_f (mm) — T/L sections — in the unit given by hf_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hf_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hf is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    bw: Optional[float] = Field(default=None, description="Web width b_w (mm) — T/L sections — in the unit given by bw_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bw_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bw is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Reinforcement (the unknown one is optional, per solve_for) ─────────────
    As: Optional[float] = Field(default=None, description="Area of tension reinforcement A_s (mm²) — analysis mode only. Supply this OR bars, not both", gt=0, le=1000000)
    bars: Optional[BarSpec] = Field(default=None, description="Tension steel as bars, e.g. '4T20' — analysis mode only; converted to A_s (4T20 = 1,256 mm²). Supply this OR As, not both")
    propose_bars: bool = Field(default=False, description="Design mode only: propose a bar arrangement for the required steel (e.g. '4T20') — a suggestion the student can change")
    As_prime: Optional[float] = Field(default=None, description="Area of compression reinforcement A_s' (mm²) — doubly-reinforced", ge=0, le=1000000)
    d_prime: Optional[float] = Field(default=None, description="Depth d' to the compression-steel centroid (mm) — in the unit given by d_prime_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    d_prime_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d_prime is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Design demand (design mode) ────────────────────────────────────────────
    M_Ed: Optional[float] = Field(default=None, description="Design bending moment M_Ed / M_u (kN·m) — required when solving for steel. Supply this OR load_buildup OR span_load, not more than one — in the unit given by M_Ed_unit (default kN·m); at most 1e+06 kN·m in either unit", gt=0, le=1000000000)
    M_Ed_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_Ed is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component loads (kN/m) to combine into the design moment — self-weight + finishes + partitions + imposed, as the question gives them, with the span and support. Supply this OR M_Ed OR span_load, not more than one")
    span_load: Optional[SpanLoadInput] = Field(default=None, description="H8 — derive the design moment from a uniform line load instead (w, span, support — the form exams give; effect must be 'moment'). Supply this OR M_Ed OR load_buildup, not more than one")

    # ── Material strengths ─────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa) — in the unit given by fck_unit (default MPa); at most 90 MPa in either unit", gt=0, le=90000)
    fck_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fck is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    fyk: float = Field(description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa) — in the unit given by fyk_unit (default MPa); at most 1000 MPa in either unit", gt=0, le=1000000)
    fyk_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fyk is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcBeamFlexureInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("b", self.b, self.b_unit, "mm", 1000.0, 100000, "mm"),
            ("d", self.d, self.d_unit, "mm", 1000.0, 100000, "mm"),
            ("h", self.h, self.h_unit, "mm", 1000.0, 100000, "mm"),
            ("bf", self.bf, self.bf_unit, "mm", 1000.0, 100000, "mm"),
            ("hf", self.hf, self.hf_unit, "mm", 1000.0, 100000, "mm"),
            ("bw", self.bw, self.bw_unit, "mm", 1000.0, 100000, "mm"),
            ("d_prime", self.d_prime, self.d_prime_unit, "mm", 1000.0, 100000, "mm"),
            ("M_Ed", self.M_Ed, self.M_Ed_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("fck", self.fck, self.fck_unit, "MPa", 0.001, 90, "MPa"),
            ("fyk", self.fyk, self.fyk_unit, "MPa", 0.001, 1000, "MPa"),
        ]:
            if _v is not None:
                _cv = _v * _f if _u != _dflt else _v
                if _cv > _cap:
                    raise ValueError(f"{_n} is at most {_cap:g} {_un} in the canonical unit")
        # H2 — one depth path: a direct d or the derivation from h/cover/Ø.
        if (self.d is None) == (self.d_from is None):
            raise ValueError("supply exactly one of d (direct effective depth) or d_from (h + cover + bar diameter)")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(
            self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers
        )["d"]
        # 0) The overall depth, when supplied (BS 8110 min/max steel), must
        #    exceed the effective depth.
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")
        if self.d_from is not None and self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) != self.d_from.h:
            raise ValueError("h and d_from.h disagree — supply one overall depth")

        # 1) Geometry must be complete for the chosen shape.
        if self.shape in ("T", "L"):
            missing = [nm for nm, v in (("flange width bf", self.bf), ("flange thickness hf", self.hf), ("web width bw", self.bw)) if v is None]
            if missing:
                raise ValueError(f"{self.shape}-section requires " + ", ".join(missing))
            if self.hf is not None and (self.hf * 1000.0 if self.hf_unit == "m" else self.hf) >= d_eff:
                raise ValueError("flange thickness hf must be less than the effective depth d")
            if self.bf is not None and self.bw is not None and (self.bf * 1000.0 if self.bf_unit == "m" else self.bf) < (self.bw * 1000.0 if self.bw_unit == "m" else self.bw):
                raise ValueError("effective flange width bf cannot be smaller than the web width bw")

        # 2) Compression steel needs its depth; d' must sit above the tension steel.
        if self.As_prime is not None and self.As_prime > 0:
            if self.d_prime is None:
                raise ValueError("compression steel A_s' requires its depth d'")
            if self.d_prime >= d_eff:
                raise ValueError("compression-steel depth d' must be less than the effective depth d")

        # 3) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "moment":
            # H3 — one steel path: a direct A_s or the bar notation.
            if (self.As is None) == (self.bars is None):
                raise ValueError("analysis (solve_for='moment') requires exactly one of A_s (mm²) or bars ('4T20')")
            if self.bars is not None:
                spec = parse_bar_spec(self.bars.text)
                if spec["kind"] != "count":
                    raise ValueError("a beam takes bars as a count (e.g. '4T20') — bars at centres ('T12 @ 150') are for slabs")
            if self.load_buildup is not None:
                raise ValueError("analysis (solve_for='moment') takes the steel, not a load build-up")
            if self.span_load is not None:
                raise ValueError("analysis (solve_for='moment') takes the steel, not a span load")
        else:  # steel (design)
            # H1/H8 — one demand path: a direct M_Ed, the component build-up, or the span load.
            demand = [self.M_Ed is not None, self.load_buildup is not None, self.span_load is not None]
            if sum(demand) != 1:
                raise ValueError("design (solve_for='steel') requires exactly one of M_Ed (kN·m), load_buildup (component loads + span) or span_load (uniform load + span)")
            if self.load_buildup is not None:
                if self.load_buildup.effect != "moment":
                    raise ValueError("the beam design takes the design moment from the build-up — set effect 'moment'")
                if self.load_buildup.span_mm is None:
                    raise ValueError("the load build-up needs the span to convert the design load into M_Ed")
            if self.span_load is not None and self.span_load.effect != "moment":
                raise ValueError("the beam design takes the design moment from the span load — set effect 'moment'")
            if self.As is not None:
                raise ValueError("design (solve_for='steel') computes A_s — do not also supply it")
            if self.bars is not None:
                raise ValueError("design (solve_for='steel') computes A_s — do not also supply bars")
        return self
