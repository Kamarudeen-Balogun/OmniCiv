"""Input schema for `struct.strip_footing` — design or check of a continuous
reinforced-concrete strip (wall) footing under a wall line load, analysed per
1 m run, under **any of three design codes**, with uniform bearing pressure
and no moment.

Scope (v0.1.0)
--------------
* Continuous wall footing, analysed per 1 m run: one line load ``N_Ed``
  (kN/m) on a wall of thickness ``t``. No moment, no eccentricity, no
  inclined load, no concentrated column load on the strip.
* No punching (two-way shear) check — a continuous strip under a uniform
  line load has no two-way action. This is a scope note, not a missing
  check: there is no punching perimeter to check.
* Uniform bearing pressure over the base (rigid-footing assumption).
* No shear reinforcement: shear is carried by the concrete alone.

Code
----
* ``BS8110`` — BS 8110-1:1997 §3.11 (bases): plan width from the allowable
  bearing pressure, bending at the wall face (§3.11.2.2, §3.4.4.4,
  K′ = 0.156), beam shear across the 1 m strip (§3.11.3.3/§3.11.3.4,
  v_c from Table 3.8), minimum steel from Table 3.25. ``fck`` is read as
  the cube strength ``f_cu`` and ``fyk`` as ``f_y``. The allowable pressure
  itself is a geotechnical value (BS 8004 basis) supplied by the user — this
  module does not compute bearing capacity (see ``geotech.bearing_capacity``).
* ``EC2`` — BS EN 1992-1-1 for the RC design of the strip (bending §6.1,
  one-way shear §6.2.2) with the design bearing resistance supplied under
  BS EN 1997-1 §6 (spread foundations). ``fck`` is the concrete cylinder
  strength, ``fyk`` the steel characteristic yield.
* ``ACI`` — ACI 318 Chapter 13 (footings): flexure at the wall face
  (§13.2.7.1), one-way shear at d from the face (§13.2.7.2,
  Table 22.5.5.1(c)), minimum reinforcement §13.3.3.2 / Table 24.4.3.2,
  φ = 0.90 flexure / 0.75 shear. ``fck`` is read as ``f'_c`` and ``fyk``
  as ``f_y``; the size factor λ_s is 1.0 for footings (§13.2.6.2).

Solve for
---------
* ``design`` — DESIGN: line load + bearing pressure → strip width B
  (rounded up to the next 50 mm, minimum t + 100 mm) + required bottom
  steel per metre run. The width and the steel are the unknowns; do not
  also supply them.
* ``check`` — CHECK: given strip width B + provided steel per metre run
  (``As_prov``, mm²/m) → bearing, flexure, one-way shear and steel
  utilisations.

Loads
-----
One design line load ``N_Ed`` (kN/m) is used for both the width sizing and
the RC design, against one design/allowable bearing pressure ``q_allow``.
Strictly, BS 8110 sizes the plan on service loads (1.0G_k + 1.0Q_k) against
the allowable pressure and designs the RC on ultimate loads
(1.4G_k + 1.6Q_k) — if the two differ materially, run the sizing on the
service load and the RC checks on the factored load and take the larger
width / deeper section. The footing's own self-weight is not included in
``N_Ed``; add it if it is material.

Lengths are in millimetres, the load in kN per metre run, pressures in kPa,
strengths in MPa (N/mm²), moments in kN·m per metre run. A footing that
cannot carry the demand is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth
from omniciv_compute.schemas.shared_derivations import (
    BarSpec,
    EffectiveDepthInput,
    LoadBuildup,
    UpstreamResult,
)


class StripFootingInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="BS8110",
        description="Design code: BS8110 (BS 8110-1 §3.11 bases), EC2 (BS EN 1992-1-1 §§6.1/6.2.2 + BS EN 1997-1 §6 bearing) or ACI (ACI 318 Ch. 13 footings)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design = size the strip width B + required steel per metre from the line load; check = utilisations of a given width B + provided steel per metre",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    N_Ed: Optional[float] = Field(default=None, description="Design wall line load N_Ed (kN/m) — concentric axial only, no moment. Give this OR load_buildup, not both — in the unit given by N_Ed_unit (default kN/m); at most 100000 kN/m in either unit", gt=0, le=100000000)
    N_Ed_unit: Literal["kN/m", "N/m"] = Field(
        default="kN/m",
        description="H13 — the unit N_Ed is given in: 'kN/m' (default) or 'N/m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component wall loads (kN/m) the exam gives — the dead and imposed loads per metre run — combined into the design line load N_Ed as the first worked steps. Give this OR N_Ed, not both")
    q_allow: Optional[float] = Field(default=None, description="Design / allowable bearing pressure q_allow (kPa) — geotechnical value, BS 8004 / BS EN 1997-1 §6 basis, supplied by the user. Give this OR upstream, not both — in the unit given by q_allow_unit (default kPa); at most 100000 kPa in either unit", gt=0, le=100000)
    q_allow_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit q_allow is given in: 'kPa' (default) or 'MPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the allowable bearing pressure carried forward from geotech.bearing_capacity (output_key 'q_allow', in kPa): the geotechnical design feeds this footing instead of being re-typed. Give this OR q_allow, not both",
    )

    # ── Strip width (check mode only; design mode computes it) ───────────────
    B: Optional[float] = Field(default=None, description="Strip width B (mm) — check mode only — in the unit given by B_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Wall ──────────────────────────────────────────────────────────────────
    t: float = Field(description="Wall thickness t (mm) — in the unit given by t_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    t_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit t is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Depths ────────────────────────────────────────────────────────────────
    d: Optional[float] = Field(default=None, description="Effective depth d to the bottom-steel centroid (mm). Give this OR d_from, not both — in the unit given by d_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    d_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the overall depth h, the cover and the bar diameter (the form exams give). Give this OR d, not both")
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 Table 3.25 and ACI Table 24.4.3.2 minima are on the gross area and run only when h is supplied — in the unit given by h_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    h_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit h is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Provided steel (check mode only: per metre run) ───────────────────────
    As_prov: Optional[float] = Field(default=None, description="Provided bottom steel As_prov (mm²/m) — check mode only. Give this OR bars, not both", gt=0, le=10000000)
    bars: Optional[BarSpec] = Field(default=None, description="Provided bottom steel as bars, e.g. \"T12 @ 200\" — the spacing form (per metre run). Check mode: give this OR As_prov, not both")
    As_prov_long: Optional[float] = Field(default=None, description="Provided longitudinal (distribution) steel along the strip As_prov,long (mm²/m) — check mode only, optional; when omitted the run states the required longitudinal steel without checking it", gt=0, le=10000000)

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
    def _well_posed(self) -> "StripFootingInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN/m", 0.001, 100000, "kN/m"),
            ("q_allow", self.q_allow, self.q_allow_unit, "kPa", 1000.0, 100000, "kPa"),
            ("B", self.B, self.B_unit, "mm", 1000.0, 100000, "mm"),
            ("t", self.t, self.t_unit, "mm", 1000.0, 100000, "mm"),
            ("d", self.d, self.d_unit, "mm", 1000.0, 100000, "mm"),
            ("h", self.h, self.h_unit, "mm", 1000.0, 100000, "mm"),
            ("fck", self.fck, self.fck_unit, "MPa", 0.001, 90, "MPa"),
            ("fyk", self.fyk, self.fyk_unit, "MPa", 0.001, 1000, "MPa"),
        ]:
            if _v is not None:
                _cv = _v * _f if _u != _dflt else _v
                if _cv > _cap:
                    raise ValueError(f"{_n} is at most {_cap:g} {_un} in the canonical unit")
        # H6 — one bearing-pressure path: a direct q_allow or the
        # carried-forward bearing-capacity result.
        if (self.q_allow is None) == (self.upstream is None):
            raise ValueError("give the allowable bearing pressure q_allow OR the carried-forward result (upstream), not both and not neither")
        if self.upstream is not None and self.upstream.output_key != "q_allow":
            raise ValueError(f"this module can only carry forward a bearing-capacity 'q_allow' result, not '{self.upstream.output_key}'")
        if (self.N_Ed is None) == (self.load_buildup is None):
            raise ValueError("give the design wall line load N_Ed OR the component loads (load_buildup), not both and not neither")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the strip sizes itself from the factored load — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")

        if self.solve_for == "design":
            if self.B is not None:
                raise ValueError("design (solve_for='design') sizes the strip width — do not also supply B")
            if self.As_prov is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov")
            if self.As_prov_long is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov_long")
            if self.bars is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply bars; the run proposes them")
        else:  # check
            if self.B is None:
                raise ValueError("check (solve_for='check') requires the strip width B")
            if (self.As_prov is None) == (self.bars is None):
                raise ValueError("check (solve_for='check') requires the provided bottom steel As_prov OR the bar spacing (bars), not both and not neither")
            if (self.B * 1000.0 if self.B_unit == "m" else self.B) <= (self.t * 1000.0 if self.t_unit == "m" else self.t):
                raise ValueError("the strip must project beyond the wall (B > t)")

        return self
