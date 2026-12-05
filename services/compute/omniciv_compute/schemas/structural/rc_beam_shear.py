"""Input schema for `struct.rc_beam_shear` — shear of a reinforced-concrete beam
section, for **any common section**, **either design code**, solving for
**whichever quantity is unknown**.

Sections
--------
Shear is carried by the *web*, so only the web width governs:
* ``rectangular`` — width ``b`` is the web width ``b_w`` (today's default).
* ``T`` / ``L`` (flanged) — the web width ``bw`` carries the shear; the flange is
  ignored for the shear-strut check.

Code
----
* ``EC2`` — BS EN 1992-1-1 §6.2 variable-strut-inclination method. The concrete
  web acts as inclined compression struts at angle θ (21.8°–45°, i.e. cot θ from
  2.5 to 1.0) tied by the shear links. Two limits: the link tie ``V_Rd,s`` and
  the strut crushing limit ``V_Rd,max``. For members without designed links the
  concrete-alone resistance ``V_Rd,c`` applies.
* ``ACI`` — ACI 318 §22.5: ``V_n = V_c + V_s`` with the concrete term
  ``V_c = 0.17 λ √f'_c b_w d`` and the stirrup term ``V_s = A_v f_yt d / s``,
  reduced by ``φ = 0.75``. ``fck`` is read as ``f'_c`` and ``fyk`` as ``f_yt``.
* ``BS8110`` — BS 8110-1:1997 §3.4.5: design shear stress ``v = V/(b_v d)``,
  concrete stress ``v_c`` from Table 3.8 (needs the longitudinal tension steel
  ``A_sl``), link rules from Table 3.7 (minimum links ``0.4·b_v/(0.95·f_yv)``,
  designed links ``b_v·(v − v_c)/(0.95·f_yv)``), ``v ≤ min(0.8·f_cu, 5)``,
  ``f_yv ≤ 460`` (§3.4.5.1). ``fck`` is read as the cube strength ``f_cu`` and
  ``fyk`` as ``f_yv``; the EC2 factors are then ignored.

Solve for
---------
* ``capacity`` — ANALYSIS: given the links (``A_sw``/``s``, and θ for EC2),
  return the shear resistance ``V_Rd`` (EC2: min of the tie and the strut limit;
  ACI: ``φV_n``). This is the default.
* ``links`` — DESIGN: given a design shear ``V_Ed`` (``V_u`` for ACI), return the
  required link intensity ``A_sw/s`` (with the governing strut angle for EC2),
  and the minimum-link and section-adequacy checks.

Lengths are in millimetres, strengths in MPa (N/mm²), shears in kN, link areas in
mm² and spacings in mm (so ``A_sw/s`` is in mm²/mm). The quantity being solved
for is optional; the rest are required for the chosen mode. A section too small
to carry the demand without crushing the web is reported honestly, never faked.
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
    UpstreamResult,
)


class RcBeamShearInput(BaseModel):
    # ── Code & section configuration ──────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="EC2",
        description="Design code: EC2 (BS EN 1992-1-1 variable strut), ACI 318 (V_c + V_s) or BS 8110-1 §3.4.5 (v_c + links, Table 3.7/3.8)",
    )
    shape: Literal["rectangular", "T", "L"] = Field(
        default="rectangular",
        description="Section shape: rectangular (b is the web), or T/L flanged (web bw carries shear)",
    )
    solve_for: Literal["capacity", "links"] = Field(
        default="capacity",
        description="capacity = analysis (links → V_Rd); links = design (V_Ed → required A_sw/s)",
    )

    # ── Geometry ──────────────────────────────────────────────────────────────
    b: float = Field(description="Section / web width b (mm) — used as b_w for rectangular sections — in the unit given by b_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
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
    bw: Optional[float] = Field(default=None, description="Web width b_w (mm) — T/L flanged sections — in the unit given by bw_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bw_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bw is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Links / stirrups (analysis mode supplies these) ────────────────────────
    Asw: Optional[float] = Field(default=None, description="Area of shear reinforcement per set A_sw / A_v (mm²) — all legs. Supply this AND s, OR links_bars, not both", gt=0, le=1000000)
    s: Optional[float] = Field(default=None, description="Link / stirrup spacing s along the member (mm). Supply this AND Asw, OR links_bars, not both — in the unit given by s_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    s_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit s is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    links_bars: Optional[BarSpec] = Field(default=None, description="Links as bars at centres, e.g. 'T10 @ 150' — 2-leg links by default (set legs for 4-leg). Supply this OR Asw + s, not both")
    legs: int = Field(default=2, description="Legs per link set when links_bars is used (2 or 4)", ge=1, le=4)
    theta_deg: Optional[float] = Field(default=None, description="Strut inclination θ (degrees, EC2) — 21.8°..45°; default 21.8° (cot θ = 2.5)", ge=21.8, le=45.0)

    # ── Design demand (design mode) ────────────────────────────────────────────
    V_Ed: Optional[float] = Field(default=None, description="Design shear force V_Ed / V_u (kN) — required when solving for links. Supply this OR load_buildup OR span_load, not more than one — in the unit given by V_Ed_unit (default kN); at most 1e+06 kN in either unit", gt=0, le=1000000000)
    V_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit V_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component loads (kN/m) to combine into the design shear — self-weight + finishes + partitions + imposed, as the question gives them, with the span and support. Supply this OR V_Ed OR span_load, not more than one")
    span_load: Optional[SpanLoadInput] = Field(default=None, description="H8 — derive the design shear from a uniform line load instead (w, span, support — the form exams give; effect must be 'shear'). Supply this OR V_Ed OR load_buildup, not more than one")
    propose_links_bars: bool = Field(default=False, description="Design mode only: propose link bars for the required A_sw/s (e.g. 'T10 @ 150, 2 legs') — a suggestion the student can change")

    # ── Longitudinal steel & axial force (for the concrete term V_Rd,c / V_c) ──
    Asl: Optional[float] = Field(default=None, description="Area of tension longitudinal steel A_sl anchored past the section (mm²) — EC2 V_Rd,c; REQUIRED for BS 8110 (Table 3.8 v_c). Supply this OR bars OR upstream, not more than one", ge=0, le=1000000)
    bars: Optional[BarSpec] = Field(default=None, description="Tension longitudinal steel as bars, e.g. '4T20' — converted to A_sl. Supply this OR Asl OR upstream, not more than one")
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the tension steel carried forward from struct.rc_beam_flexure (output_key 'A_s_req', in mm²): the flexure design's steel feeds this shear check instead of being re-typed. Give this OR Asl OR bars, not more than one",
    )
    N_Ed: float = Field(default=0.0, description="Axial force N_Ed (kN, + compression) for the concrete-term axial-stress bonus — in the unit given by N_Ed_unit (default kN); at most 1e+06 kN in either unit", ge=-1000000, le=1000000000)
    N_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Material strengths ─────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa) — in the unit given by fck_unit (default MPa); at most 90 MPa in either unit", gt=0, le=90000)
    fck_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fck is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    fyk: float = Field(description="Shear-reinforcement yield: f_ywk (EC2), f_yt (ACI) or f_yv (BS 8110, ≤ 460) (MPa) — in the unit given by fyk_unit (default MPa); at most 1000 MPa in either unit", gt=0, le=1000000)
    fyk_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit fyk is given in: 'MPa' (default) or 'kPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── EC2 partial / combination factors — UK National Annex basis ──────────
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2 §3.1.6; UK NA 0.85 taken conservatively for all phenomena — the NA value for shear is 1.0)", gt=0, le=1)
    alpha_cw: float = Field(default=1.0, description="Coefficient α_cw for the state of stress in the compression chord (EC2)", gt=0, le=1.25)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcBeamShearInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("b", self.b, self.b_unit, "mm", 1000.0, 100000, "mm"),
            ("d", self.d, self.d_unit, "mm", 1000.0, 100000, "mm"),
            ("bw", self.bw, self.bw_unit, "mm", 1000.0, 100000, "mm"),
            ("s", self.s, self.s_unit, "mm", 1000.0, 100000, "mm"),
            ("V_Ed", self.V_Ed, self.V_Ed_unit, "kN", 0.001, 1000000, "kN"),
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN", 0.001, 1000000, "kN"),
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
        # 1) Geometry must be complete for the chosen shape.
        if self.shape in ("T", "L"):
            if self.bw is None:
                raise ValueError(f"{self.shape}-section requires the web width bw")

        # H3/H6 — the longitudinal steel: a direct A_sl, the bar notation,
        # or the flexure design carried forward.
        given = [self.Asl is not None, self.bars is not None, self.upstream is not None]
        if sum(given) > 1:
            raise ValueError("supply exactly one of Asl (mm²), bars ('4T20') or upstream (the flexure A_s_req) for the longitudinal steel")
        if self.upstream is not None and self.upstream.output_key != "A_s_req":
            raise ValueError(f"this module can only carry forward a flexure 'A_s_req' result, not '{self.upstream.output_key}'")
        if self.bars is not None:
            spec = parse_bar_spec(self.bars.text)
            if spec["kind"] != "count":
                raise ValueError("longitudinal steel takes bars as a count (e.g. '4T20') — bars at centres ('T12 @ 150') are for slabs")
        # H3 — the links: a direct A_sw + s or the bar notation.
        if self.links_bars is not None:
            spec = parse_bar_spec(self.links_bars.text)
            if spec["kind"] != "spacing":
                raise ValueError("links take bars at centres (e.g. 'T10 @ 150') — a count like '4T10' does not give a spacing")

        # 2) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "capacity":
            direct = self.Asw is not None and self.s is not None
            if direct == (self.links_bars is not None):
                raise ValueError("analysis (solve_for='capacity') requires exactly one of A_sw + s or links_bars ('T10 @ 150')")
            if (self.Asw is None) != (self.s is None):
                raise ValueError("analysis (solve_for='capacity') needs both A_sw and s together")
            if self.load_buildup is not None:
                raise ValueError("analysis (solve_for='capacity') takes the links, not a load build-up")
            if self.span_load is not None:
                raise ValueError("analysis (solve_for='capacity') takes the links, not a span load")
        else:  # links (design)
            # H1/H8 — one demand path: a direct V_Ed, the component build-up, or the span load.
            demand = [self.V_Ed is not None, self.load_buildup is not None, self.span_load is not None]
            if sum(demand) != 1:
                raise ValueError("design (solve_for='links') requires exactly one of V_Ed (kN), load_buildup (component loads + span) or span_load (uniform load + span)")
            if self.load_buildup is not None:
                if self.load_buildup.effect != "shear":
                    raise ValueError("the shear design takes the design shear from the build-up — set effect 'shear'")
                if self.load_buildup.span_mm is None:
                    raise ValueError("the load build-up needs the span to convert the design load into V_Ed")
            if self.span_load is not None and self.span_load.effect != "shear":
                raise ValueError("the shear design takes the design shear from the span load — set effect 'shear'")
            if self.Asw is not None or self.s is not None or self.links_bars is not None:
                raise ValueError("design (solve_for='links') computes the links — do not also supply A_sw, s or links_bars")
            if self.Asw is not None or self.s is not None:
                raise ValueError("design (solve_for='links') computes A_sw/s — do not also supply A_sw or s")

        # 3) BS 8110 cannot compute v_c without the longitudinal tension steel.
        if self.code == "BS8110" and self.Asl is None and self.bars is None and self.upstream is None:
            raise ValueError("BS 8110 v_c (Table 3.8) needs the longitudinal tension steel A_sl — supply A_sl, bars ('4T20') or upstream (the flexure A_s_req)")
        if self.code == "BS8110" and self.Asl is not None and self.Asl <= 0 and self.bars is None:
            raise ValueError("BS 8110 v_c (Table 3.8) needs the longitudinal tension steel A_sl — supply A_sl or bars ('4T20')")
        return self
