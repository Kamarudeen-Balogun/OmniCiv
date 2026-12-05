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

Or give the components instead (``load_buildup``): self-weight + finishes
+ partitions + imposed in kN/m², and the module combines them into
G_k/Q_k, the governing code combination (w_Ed / w_SLS) and then the
moments — as the first worked steps, in classroom order (givens →
combine loads → design/check). When the components are given without an
explicit self-weight and h is known, the module adds the self-weight
itself (25 kN/m³ × h) as its own dead line. A direct w_Ed still works
exactly as before.
``L`` is the effective span. A slab that cannot carry the demand is
reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth, parse_bar_spec
from omniciv_compute.schemas.shared_derivations import (
    BarSpec,
    EffectiveDepthInput,
    LoadBuildup,
)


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
    L: float = Field(description="Effective span L (mm) — in the unit given by L_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    L_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    w_Ed: Optional[float] = Field(default=None, description="Total design uniformly distributed load w_Ed (kN/m²) — including the slab self-weight; the module does not add it. Supply this OR load_buildup OR the moments (M_span + M_sup), not more than one — in the unit given by w_Ed_unit (default kN/m²); at most 10000 kN/m² in either unit", gt=0, le=10000000)
    w_Ed_unit: Literal["kN/m²", "N/m²"] = Field(
        default="kN/m²",
        description="H13 — the unit w_Ed is given in: 'kN/m²' (default) or 'N/m²' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_span: Optional[float] = Field(default=None, description="H11 — design span moment M_span (kN·m/m, sagging) given directly, with M_sup: the steel is sized for these moments instead of deriving them from the load. One-way shear and punching are then not checked (they need the load) — stated as limitations. Supply both moments OR w_Ed OR load_buildup, not more than one (0 is allowed — a simply supported slab has no support moment) — in the unit given by M_span_unit (default kN·m/m); at most 1e+06 kN·m/m in either unit", ge=0, le=1000000000)
    M_span_unit: Literal["kN·m/m", "N·m/m"] = Field(
        default="kN·m/m",
        description="H13 — the unit M_span is given in: 'kN·m/m' (default) or 'N·m/m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_sup: Optional[float] = Field(default=None, description="H11 — design support moment M_sup (kN·m/m, hogging) given directly, with M_span (see M_span; 0 is allowed — a cantilever has no span moment) — in the unit given by M_sup_unit (default kN·m/m); at most 1e+06 kN·m/m in either unit", ge=0, le=1000000000)
    M_sup_unit: Literal["kN·m/m", "N·m/m"] = Field(
        default="kN·m/m",
        description="H13 — the unit M_sup is given in: 'kN·m/m' (default) or 'N·m/m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component loads (kN/m²) to combine into the design load — self-weight + finishes + partitions + imposed, as the question gives them. Supply this OR w_Ed, not both; the slab converts the design load into moments itself, so leave effect 'none' and span_mm unset")

    # ── Depths ────────────────────────────────────────────────────────────────
    d: Optional[float] = Field(default=None, description="Effective depth d to the main-steel centroid (mm). Supply this OR d_from, not both — in the unit given by d_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    d_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the stated section — overall depth h, nominal cover and main bar diameter. Supply this OR d, not both")
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 Table 3.25 and ACI §7.6.1.1 minima are on the gross area and run only when h is supplied; the ACI Table 7.3.1.1 thickness check also needs h. When d_from is given and h is omitted, h is taken from d_from — in the unit given by h_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Provided steel (check mode only: per metre of strip) ──────────────────
    As_prov: Optional[float] = Field(default=None, description="Provided main steel per metre of strip (mm²/m) — check mode only. Supply this OR bars, not both", gt=0, le=100000)
    bars: Optional[BarSpec] = Field(default=None, description="Provided steel as bars at centres, e.g. 'T12 @ 150' — check mode only; a slab takes bars at centres, not a count like '4T20'. Supply this OR As_prov, not both")
    propose_bars: bool = Field(default=False, description="Design mode only: propose a bar arrangement for the required steel (e.g. 'T10 @ 225') — a suggestion the student can change")
    As_prov_trans: Optional[float] = Field(default=None, description="Provided transverse (distribution) steel per metre of strip (mm²/m) — check mode only; used for the punching steel ratio, defaults to the code distribution requirement", gt=0, le=100000)

    # ── Punching (optional: internal slab–column connection only) ─────────────
    N_Ed: Optional[float] = Field(default=None, description="Design column load N_Ed (kN) for the punching check — internal column only; omit to skip punching — in the unit given by N_Ed_unit (default kN); at most 100000 kN in either unit", gt=0, le=100000000)
    N_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    bc: Optional[float] = Field(default=None, description="Column width b_c (mm) — required when N_Ed is supplied — in the unit given by bc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hc: Optional[float] = Field(default=None, description="Column depth h_c (mm); defaults to b_c (square column) — in the unit given by hc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Material strengths ────────────────────────────────────────────────────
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
    def _well_posed(self) -> "RcSlabInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("L", self.L, self.L_unit, "mm", 1000.0, 100000, "mm"),
            ("w_Ed", self.w_Ed, self.w_Ed_unit, "kN/m²", 0.001, 10000, "kN/m²"),
            ("M_span", self.M_span, self.M_span_unit, "kN·m/m", 0.001, 1000000, "kN·m/m"),
            ("M_sup", self.M_sup, self.M_sup_unit, "kN·m/m", 0.001, 1000000, "kN·m/m"),
            ("d", self.d, self.d_unit, "mm", 1000.0, 100000, "mm"),
            ("h", self.h, self.h_unit, "mm", 1000.0, 100000, "mm"),
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN", 0.001, 100000, "kN"),
            ("bc", self.bc, self.bc_unit, "mm", 1000.0, 100000, "mm"),
            ("hc", self.hc, self.hc_unit, "mm", 1000.0, 100000, "mm"),
            ("fck", self.fck, self.fck_unit, "MPa", 0.001, 90, "MPa"),
            ("fyk", self.fyk, self.fyk_unit, "MPa", 0.001, 1000, "MPa"),
        ]:
            if _v is not None:
                _cv = _v * _f if _u != _dflt else _v
                if _cv > _cap:
                    raise ValueError(f"{_n} is at most {_cap:g} {_un} in the canonical unit")
        # H1/H11 — one demand path: a direct w_Ed, the component build-up,
        # or the two design moments given directly.
        moments = self.M_span is not None or self.M_sup is not None
        if moments and (self.M_span is None or self.M_sup is None):
            raise ValueError("the moments come as a pair — give both M_span and M_sup, or neither")
        demand = [self.w_Ed is not None, self.load_buildup is not None, moments]
        if sum(demand) != 1:
            raise ValueError("supply exactly one of w_Ed (direct design load), load_buildup (component loads) or the moments M_span + M_sup (given directly)")
        if self.load_buildup is not None:
            if self.load_buildup.effect != "none":
                raise ValueError("the slab module converts the design load into moments itself — send the component loads only (effect 'none')")
            if self.load_buildup.span_mm is not None and self.load_buildup.span_mm != (self.L * 1000.0 if self.L_unit == "m" else self.L):
                raise ValueError("the load build-up span must equal the slab span L")
        # H2 — one depth path: a direct d or the derivation from h/cover/Ø.
        if (self.d is None) == (self.d_from is None):
            raise ValueError("supply exactly one of d (direct effective depth) or d_from (h + cover + bar diameter)")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(
            self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers
        )["d"]
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")
        if self.d_from is not None and self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) != self.d_from.h:
            raise ValueError("h and d_from.h disagree — supply one overall depth")

        if self.solve_for == "design":
            if self.As_prov is not None or self.As_prov_trans is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov")
            if self.bars is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply bars")
        else:  # check
            if (self.As_prov is None) == (self.bars is None):
                raise ValueError("check (solve_for='check') requires exactly one of As_prov (mm²/m) or bars ('T12 @ 150')")
            if self.bars is not None:
                spec = parse_bar_spec(self.bars.text)
                if spec["kind"] != "spacing":
                    raise ValueError("a one-way slab takes bars at centres (e.g. 'T12 @ 150') — a count like '4T20' needs a width the 1 m strip does not have")

        # Punching needs a column load AND a column size, together or not at all.
        if (self.N_Ed is None) != (self.bc is None):
            raise ValueError("punching needs both a column load N_Ed and a column size bc — supply both or neither")
        if self.hc is None and self.bc is not None:
            self.hc = self.bc
            self.hc_unit = self.bc_unit

        return self
