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
    N_Ed: Optional[float] = Field(default=None, description="Design wall line load N_Ed (kN/m) — concentric axial only, no moment. Give this OR load_buildup, not both", gt=0, le=100000)
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component wall loads (kN/m) the exam gives — the dead and imposed loads per metre run — combined into the design line load N_Ed as the first worked steps. Give this OR N_Ed, not both")
    q_allow: Optional[float] = Field(default=None, description="Design / allowable bearing pressure q_allow (kPa) — geotechnical value, BS 8004 / BS EN 1997-1 §6 basis, supplied by the user. Give this OR upstream, not both", gt=0, le=100000)
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the allowable bearing pressure carried forward from geotech.bearing_capacity (output_key 'q_allow', in kPa): the geotechnical design feeds this footing instead of being re-typed. Give this OR q_allow, not both",
    )

    # ── Strip width (check mode only; design mode computes it) ───────────────
    B: Optional[float] = Field(default=None, description="Strip width B (mm) — check mode only", gt=0, le=100000)

    # ── Wall ──────────────────────────────────────────────────────────────────
    t: float = Field(description="Wall thickness t (mm)", gt=0, le=100000)

    # ── Depths ────────────────────────────────────────────────────────────────
    d: Optional[float] = Field(default=None, description="Effective depth d to the bottom-steel centroid (mm). Give this OR d_from, not both", gt=0, le=100000)
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the overall depth h, the cover and the bar diameter (the form exams give). Give this OR d, not both")
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 Table 3.25 and ACI Table 24.4.3.2 minima are on the gross area and run only when h is supplied", gt=0, le=100000)

    # ── Provided steel (check mode only: per metre run) ───────────────────────
    As_prov: Optional[float] = Field(default=None, description="Provided bottom steel As_prov (mm²/m) — check mode only. Give this OR bars, not both", gt=0, le=10000000)
    bars: Optional[BarSpec] = Field(default=None, description="Provided bottom steel as bars, e.g. \"T12 @ 200\" — the spacing form (per metre run). Check mode: give this OR As_prov, not both")
    As_prov_long: Optional[float] = Field(default=None, description="Provided longitudinal (distribution) steel along the strip As_prov,long (mm²/m) — check mode only, optional; when omitted the run states the required longitudinal steel without checking it", gt=0, le=10000000)

    # ── Material strengths ────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa)", gt=0, le=90)
    fyk: float = Field(description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa)", gt=0, le=1000)

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "StripFootingInput":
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
        d_eff = self.d if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and self.h <= d_eff:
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
            if self.B <= self.t:
                raise ValueError("the strip must project beyond the wall (B > t)")

        return self
