"""Input schema for `struct.combined_footing` — design or check of a
rectangular or trapezoidal reinforced-concrete combined footing carrying
TWO columns, under **any of three design codes**, with uniform bearing
pressure (the resultant at the centroid of the base) and no moment beyond
the two column loads.

Scope (v0.1.0)
--------------
* One rectangular footing carrying two columns (column 1 on the left,
  column 2 on the right, centre-to-centre spacing ``s``), uniform bearing
  pressure over the whole base (rigid-footing assumption). The resultant
  ``R = N1 + N2`` acts at ``x̄ = N2·s/R`` from the centre of column 1, and
  the footing is laid out so that the resultant coincides with the
  centroid of the base — that coincidence is what makes the pressure
  uniform. A footing whose columns sit anywhere else has non-uniform
  pressure and is outside this module; the schema takes no eccentricity
  or moment input, so such a case cannot be silently mis-solved.
* Rectangular shape in design mode: the length ``L`` is chosen so the
  resultant sits at mid-length, with at least 150 mm of footing past the
  outer face of each column:

      L = ceil50( max( 2·(x̄ + hc1/2 + 150), 2·((s − x̄) + hc2/2 + 150) ) )
      a1 = L/2 − x̄          (column 1 centre from the left end)
      B  = ceil50( max( R / (q_allow·L), max(bc1, bc2) + 100 ) )

  where ``ceil50`` rounds up to the next 50 mm, ``a1`` is the distance
  from the left end to the centre of column 1, ``bc`` is a column's
  width across the footing (B-direction) and ``hc`` its depth along the
  footing (L-direction). The two terms in the ``max`` are the two ends:
  the left end needs ``a1 ≥ hc1/2 + 150`` and the right end needs
  ``L − (a1 + s) ≥ hc2/2 + 150`` once the resultant is at mid-length.
* Trapezoidal shape in design mode: the length is fixed by the same
  150 mm minimum projection past each outer column face,

      L = s + (hc1 + hc2)/2 + 300,   a1 = hc1/2 + 150,

  and the end widths ``B1`` (under column 1) and ``B2`` (under column 2)
  are solved from the two conditions that make the pressure uniform —
  the area ``A = L·(B1 + B2)/2 = R/q_allow`` and centroid coincidence
  ``x_c = L·(2·B2 + B1)/(3·(B1 + B2)) = a1 + x̄`` — then each rounded up
  to the next 50 mm. Rounding moves the centroid by a few millimetres;
  the run checks the residual ``|x_c − (a1 + x̄)| ≤ 50 mm`` and fails
  honestly if it ever exceeds that.
* Check mode verifies a given footing and provided steel. The columns
  are taken as laid out the way design mode lays them out (rectangular:
  ``a1 = L/2 − x̄``; trapezoidal: ``a1 = hc1/2 + 150``), so a supplied
  plan whose resultant does not sit on its centroid — or whose columns
  do not fit inside it — is an anomaly, not a silent re-solve.

Code
----
* ``BS8110`` — BS 8110-1:1997 §3.11 (bases): bending (§3.11.2.2,
  §3.4.4.4), beam shear (§3.11.3.3/§3.11.3.4, Table 3.8), punching on
  the 1.5d perimeter (§3.7.7), minimum steel from Table 3.25. ``fck``
  is read as the cube strength ``f_cu`` and ``fyk`` as ``f_y``.
* ``EC2`` — BS EN 1992-1-1 for the RC design (bending §6.1, one-way
  shear §6.2.2, punching §6.4 with β = 1.15 for an interior column and
  the control perimeter at 2d) with the design bearing resistance
  supplied under BS EN 1997-1 §6. ``fck`` is the concrete cylinder
  strength, ``fyk`` the steel characteristic yield.
* ``ACI`` — ACI 318 Chapter 13 (footings): flexure (§13.2.7.1),
  one-way shear at d from the face (§13.2.7.2, Table 22.5.5.1(c)),
  two-way (punching) shear on the d/2 perimeter (§22.6.4.1,
  Table 22.6.5.2), minimum reinforcement §13.3.3.2 / Table 24.4.3.2,
  φ = 0.90 flexure / 0.75 shear. ``fck`` is read as ``f'_c`` and
  ``fyk`` as ``f_y``; the size factor λ_s is 1.0 for footings
  (§13.2.6.2).

Loads
-----
One design load per column (``N1``, ``N2``) is used for both the plan
sizing and the RC design, against one design/allowable bearing pressure
``q_allow``. Strictly, BS 8110 sizes the plan on service loads and
designs the RC on ultimate loads — if the two differ materially, run
the sizing on the service load and the RC checks on the factored load
and take the larger plan / deeper section. The footing's own
self-weight is not included in ``N1``/``N2``; add it if it is material.

Lengths are in millimetres, loads in kN, pressures in kPa, strengths in
MPa (N/mm²), longitudinal moments in kN·m (total, on the full-width
section), transverse moments in kN·m/m of strip width. A footing that
cannot carry the demand is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth
from omniciv_compute.schemas.shared_derivations import BarSpec, EffectiveDepthInput, UpstreamResult


class CombinedFootingInput(BaseModel):
    # ── Code, mode & shape ────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="BS8110",
        description="Design code: BS8110 (BS 8110-1 §3.11 bases), EC2 (BS EN 1992-1-1 §§6.1/6.2.2/6.4 + BS EN 1997-1 §6 bearing) or ACI (ACI 318 Ch. 13 footings)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design = size the plan + required steel from the loads; check = utilisations of a given footing + provided steel",
    )
    shape: Literal["rectangular", "trapezoidal"] = Field(
        default="rectangular",
        description="rectangular = constant width B along L; trapezoidal = width varying linearly from B1 (left end, under column 1) to B2 (right end, under column 2)",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    N1: float = Field(description="Design load of column 1, the left-hand column (kN) — in the unit given by N1_unit (default kN); at most 100000 kN in either unit", gt=0, le=100000000)
    N1_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N1 is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    N2: float = Field(description="Design load of column 2, the right-hand column (kN) — in the unit given by N2_unit (default kN); at most 100000 kN in either unit", gt=0, le=100000000)
    N2_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N2 is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    s: float = Field(description="Centre-to-centre spacing of the two columns (mm) — in the unit given by s_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    s_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit s is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    q_allow: Optional[float] = Field(default=None, description="Design / allowable bearing pressure q_allow (kPa) — geotechnical value, BS 8004 / BS EN 1997-1 §6 basis, supplied by the user. Give this OR upstream, not both — in the unit given by q_allow_unit (default kPa); at most 100000 kPa in either unit", gt=0, le=100000)
    q_allow_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit q_allow is given in: 'kPa' (default) or 'MPa' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the allowable bearing pressure carried forward from geotech.bearing_capacity (output_key 'q_allow', in kPa): the geotechnical design feeds this footing instead of being re-typed. Give this OR q_allow, not both",
    )

    # ── Footing plan (check mode only; design mode computes the plan) ────────
    B: Optional[float] = Field(default=None, description="Footing width B (mm) — rectangular check mode only — in the unit given by B_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    L: Optional[float] = Field(default=None, description="Footing length L (mm) — check mode only — in the unit given by L_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    L_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    B1: Optional[float] = Field(default=None, description="Footing width at the left end, under column 1 (mm) — trapezoidal check mode only — in the unit given by B1_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B1_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B1 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    B2: Optional[float] = Field(default=None, description="Footing width at the right end, under column 2 (mm) — trapezoidal check mode only — in the unit given by B2_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B2_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B2 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Columns ───────────────────────────────────────────────────────────────
    bc1: float = Field(description="Column 1 width b_c1 across the footing, B-direction (mm) — in the unit given by bc1_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bc1_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bc1 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hc1: Optional[float] = Field(default=None, description="Column 1 depth h_c1 along the footing, L-direction (mm); defaults to b_c1 (square column) — in the unit given by hc1_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hc1_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hc1 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    bc2: Optional[float] = Field(default=None, description="Column 2 width b_c2 across the footing, B-direction (mm); defaults to b_c1 — in the unit given by bc2_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bc2_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bc2 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hc2: Optional[float] = Field(default=None, description="Column 2 depth h_c2 along the footing, L-direction (mm); defaults to b_c2 (square column) — in the unit given by hc2_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hc2_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hc2 is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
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
    bars_long: Optional[BarSpec] = Field(default=None, description="Provided total longitudinal steel as bars, e.g. \"6T20\" — the count form. Check mode: give this OR As_prov_long, not both")
    bars_trans: Optional[BarSpec] = Field(default=None, description="Provided transverse steel as bars, e.g. \"T12 @ 150\" — the spacing form (per metre). Check mode: give this OR As_prov_trans, not both")

    # ── Provided steel (check mode only) ──────────────────────────────────────
    As_prov_long: Optional[float] = Field(default=None, description="Provided total longitudinal steel at the maximum-moment section (mm²) — check mode only", gt=0, le=10000000)
    As_prov_trans: Optional[float] = Field(default=None, description="Provided transverse steel per metre under the governing column (mm²/m) — check mode only", gt=0, le=10000000)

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
    def _well_posed(self) -> "CombinedFootingInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("N1", self.N1, self.N1_unit, "kN", 0.001, 100000, "kN"),
            ("N2", self.N2, self.N2_unit, "kN", 0.001, 100000, "kN"),
            ("s", self.s, self.s_unit, "mm", 1000.0, 100000, "mm"),
            ("q_allow", self.q_allow, self.q_allow_unit, "kPa", 1000.0, 100000, "kPa"),
            ("B", self.B, self.B_unit, "mm", 1000.0, 100000, "mm"),
            ("L", self.L, self.L_unit, "mm", 1000.0, 100000, "mm"),
            ("B1", self.B1, self.B1_unit, "mm", 1000.0, 100000, "mm"),
            ("B2", self.B2, self.B2_unit, "mm", 1000.0, 100000, "mm"),
            ("bc1", self.bc1, self.bc1_unit, "mm", 1000.0, 100000, "mm"),
            ("hc1", self.hc1, self.hc1_unit, "mm", 1000.0, 100000, "mm"),
            ("bc2", self.bc2, self.bc2_unit, "mm", 1000.0, 100000, "mm"),
            ("hc2", self.hc2, self.hc2_unit, "mm", 1000.0, 100000, "mm"),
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
        if self.hc1 is None:
            self.hc1 = self.bc1
            self.hc1_unit = self.bc1_unit
        if self.bc2 is None:
            self.bc2 = self.bc1
            self.bc2_unit = self.bc1_unit
        if self.hc2 is None:
            self.hc2 = self.bc2
            self.hc2_unit = self.bc2_unit
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")

        if self.solve_for == "design":
            if self.B is not None or self.L is not None or self.B1 is not None or self.B2 is not None:
                raise ValueError("design (solve_for='design') sizes the plan — do not also supply B, L, B1 or B2")
            if self.As_prov_long is not None or self.As_prov_trans is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov_long or As_prov_trans")
            if self.bars_long is not None or self.bars_trans is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply bars; the run proposes them")
        else:  # check
            if self.L is None:
                raise ValueError("check (solve_for='check') requires the footing length L")
            if self.shape == "rectangular":
                if self.B is None:
                    raise ValueError("check (solve_for='check') on a rectangular footing requires the footing width B")
                if self.B1 is not None or self.B2 is not None:
                    raise ValueError("rectangular check takes B, not B1/B2")
            else:  # trapezoidal check
                if self.B is not None:
                    raise ValueError("trapezoidal check takes B1/B2, not B")
                if self.B1 is None or self.B2 is None:
                    raise ValueError("check (solve_for='check') on a trapezoidal footing requires both end widths B1 and B2")
            if (self.As_prov_long is None) == (self.bars_long is None):
                raise ValueError("check (solve_for='check') requires the provided longitudinal steel As_prov_long OR the bar notation (bars_long), not both and not neither")
            if (self.As_prov_trans is None) == (self.bars_trans is None):
                raise ValueError("check (solve_for='check') requires the provided transverse steel As_prov_trans OR the bar spacing (bars_trans), not both and not neither")

        return self
