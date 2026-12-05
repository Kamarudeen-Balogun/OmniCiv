"""Input schema for `struct.pad_footing` — design or check of a concentric
square/rectangular reinforced-concrete pad footing under a square/rectangular
column, under **any of three design codes**, with uniform bearing pressure and
no moment.

Scope (v0.1.0)
--------------
* Concentric axial load only — no moment, no eccentricity, no inclined load.
  A footing with moment or eccentricity is outside this module; the schema
  takes no moment input, so such a case cannot be silently mis-solved.
* Square pad in design mode (the plan is sized from N/q); a rectangular pad is
  sized by hand and verified in check mode.
* Uniform bearing pressure over the whole base (rigid-footing assumption).

Code
----
* ``BS8110`` — BS 8110-1:1997 §3.11 (bases): plan size from the allowable
  bearing pressure, bending at the column face (§3.11.2.2, §3.4.4.4), beam
  shear across the width (§3.11.3.3/§3.11.3.4, Table 3.8), punching on the
  1.5d perimeter (§3.7.7), minimum steel from Table 3.25. ``fck`` is read as
  the cube strength ``f_cu`` and ``fyk`` as ``f_y``. The allowable pressure
  itself is a geotechnical value (BS 8004 basis) supplied by the user — this
  module does not compute bearing capacity (see ``geotech.bearing_capacity``).
* ``EC2`` — BS EN 1992-1-1 for the RC design of the pad (bending §6.1,
  one-way shear §6.2.2, punching §6.4 with β = 1.15 for an interior column and
  the control perimeter at 2d) with the design bearing resistance supplied
  under BS EN 1997-1 §6 (spread foundations). ``fck`` is the concrete
  cylinder strength, ``fyk`` the steel characteristic yield.
* ``ACI`` — ACI 318 Chapter 13 (footings): flexure at the column face
  (§13.2.7.1), one-way shear at d from the face (§13.2.7.2, Table 22.5.5.1(c)),
  two-way (punching) shear on the d/2 perimeter (§22.6.4.1, Table 22.6.5.2),
  minimum reinforcement §13.3.3.2 / Table 24.4.3.2, φ = 0.90 flexure /
  0.75 shear. ``fck`` is read as ``f'_c`` and ``fyk`` as ``f_y``; the size
  factor λ_s is 1.0 for footings (§13.2.6.2).

Solve for
---------
* ``design`` — DESIGN: column load + bearing pressure → plan size (square,
  rounded up to the next 50 mm) + required bottom steel per metre each way.
  The plan size and the steel are the unknowns; do not also supply them.
* ``check`` — CHECK: given footing + provided steel → bearing, flexure,
  one-way shear, punching and face-shear utilisations. The provided steel is
  the total bottom steel in each direction (bars parallel to B, spread over
  the length L, and vice versa).

Loads
-----
One design load ``N_Ed`` is used for both the plan sizing and the RC design,
against one design/allowable bearing pressure ``q_allow``. Strictly, BS 8110
sizes the plan on service loads (1.0G_k + 1.0Q_k) against the allowable
pressure and designs the RC on ultimate loads (1.4G_k + 1.6Q_k) — if the two
differ materially, run the sizing on the service load and the RC checks on
the factored load and take the larger plan / deeper section. The footing's
own self-weight is not included in ``N_Ed``; add it if it is material.

Lengths are in millimetres, the load in kN, pressures in kPa, strengths in
MPa (N/mm²), moments in kN·m/m of strip width. A footing that cannot carry
the demand is reported honestly rather than fabricated.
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


class PadFootingInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="BS8110",
        description="Design code: BS8110 (BS 8110-1 §3.11 bases), EC2 (BS EN 1992-1-1 §§6.1/6.2.2/6.4 + BS EN 1997-1 §6 bearing) or ACI (ACI 318 Ch. 13 footings)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design = size the square plan + required steel from the load; check = utilisations of a given footing + provided steel",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    N_Ed: Optional[float] = Field(default=None, description="Design column load N_Ed (kN) — concentric axial only, no moment. Give this OR load_buildup, not both — in the unit given by N_Ed_unit (default kN); at most 100000 kN in either unit", gt=0, le=100000000)
    N_Ed_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_Ed is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component column loads (kN) the exam gives — the dead and imposed loads from the floors above — combined into the design load N_Ed as the first worked steps. Give this OR N_Ed, not both")
    q_allow: Optional[float] = Field(default=None, description="Design / allowable bearing pressure q_allow (kPa) — geotechnical value, BS 8004 / BS EN 1997-1 §6 basis, supplied by the user. Give this OR upstream, not both — in the unit given by q_allow_unit (default kPa); at most 100000 kPa in either unit", gt=0, le=100000)
    q_allow_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit q_allow is given in: 'kPa' (default) or 'MPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the allowable bearing pressure carried forward from geotech.bearing_capacity (output_key 'q_allow', in kPa): the geotechnical design feeds this footing instead of being re-typed. Give this OR q_allow, not both",
    )

    # ── Footing plan (check mode only; design mode computes the square plan) ──
    B: Optional[float] = Field(default=None, description="Footing width B (mm) — check mode only — in the unit given by B_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    L: Optional[float] = Field(default=None, description="Footing length L (mm) — check mode only; defaults to B (square) — in the unit given by L_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    L_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Column ────────────────────────────────────────────────────────────────
    bc: float = Field(description="Column width b_c (mm) — in the unit given by bc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hc: Optional[float] = Field(default=None, description="Column depth h_c (mm); defaults to b_c (square column) — in the unit given by hc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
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
    bars: Optional[BarSpec] = Field(default=None, description="Provided bottom steel as bars, e.g. \"8T12\" — the count form only (one total per direction). Check mode: give this OR As_prov, not both")

    # ── Provided steel (check mode only: total bottom steel per direction) ────
    As_prov: Optional[float] = Field(default=None, description="Provided bottom steel parallel to B, total over the length L (mm²) — check mode only", gt=0, le=10000000)
    As_prov_L: Optional[float] = Field(default=None, description="Provided bottom steel parallel to L, total over the width B (mm²) — check mode only; defaults to As_prov", gt=0, le=10000000)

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
    def _well_posed(self) -> "PadFootingInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("N_Ed", self.N_Ed, self.N_Ed_unit, "kN", 0.001, 100000, "kN"),
            ("q_allow", self.q_allow, self.q_allow_unit, "kPa", 1000.0, 100000, "kPa"),
            ("B", self.B, self.B_unit, "mm", 1000.0, 100000, "mm"),
            ("L", self.L, self.L_unit, "mm", 1000.0, 100000, "mm"),
            ("bc", self.bc, self.bc_unit, "mm", 1000.0, 100000, "mm"),
            ("hc", self.hc, self.hc_unit, "mm", 1000.0, 100000, "mm"),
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
        # Defaults that depend on other fields.
        if self.hc is None:
            self.hc = self.bc
            self.hc_unit = self.bc_unit
        if (self.N_Ed is None) == (self.load_buildup is None):
            raise ValueError("give the design column load N_Ed OR the component loads (load_buildup), not both and not neither")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the footing sizes itself from the factored load — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")

        if self.solve_for == "design":
            if self.B is not None or self.L is not None:
                raise ValueError("design (solve_for='design') sizes the plan — do not also supply B or L")
            if self.As_prov is not None or self.As_prov_L is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov")
            if self.bars is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply bars; the run proposes them")
        else:  # check
            if self.B is None:
                raise ValueError("check (solve_for='check') requires the footing width B")
            if self.L is None:
                self.L = self.B
            if (self.As_prov is None) == (self.bars is None):
                raise ValueError("check (solve_for='check') requires the provided bottom steel As_prov OR the bar notation (bars), not both and not neither")
            if self.As_prov_L is None:
                self.As_prov_L = self.As_prov
            if (self.B * 1000.0 if self.B_unit == "m" else self.B) <= (self.bc * 1000.0 if self.bc_unit == "m" else self.bc) or (self.L * 1000.0 if self.L_unit == "m" else self.L) <= (self.hc * 1000.0 if self.hc_unit == "m" else self.hc):
                raise ValueError("the footing must project beyond the column (B > b_c and L > h_c)")

        return self
