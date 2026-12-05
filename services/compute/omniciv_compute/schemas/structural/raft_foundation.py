"""Input schema for `struct.raft_foundation` — design or check of a rigid
rectangular reinforced-concrete raft / mat foundation under a total vertical
load with biaxial moments, under **any of three design codes**, with a
linear bearing-pressure distribution and no redistribution.

Scope (v0.1.0)
--------------
* Rigid rectangular raft: the bearing pressure varies linearly over the
  plan, q(x, y) = N/A ± M_x·y/I_x ± M_y·x/I_y, with I_x = B·L³/12 and
  I_y = L·B³/12. The pressure is never redistributed over a reduced contact
  area — if q_min < 0 (the raft would lift off at one edge) the run is an
  anomaly, not a re-solved contact problem.
* Design mode sizes the rectangular plan from N_total/q_allow and the
  aspect ratio r = L/B (rounded up to the next 50 mm); moments supplied
  in design mode enlarge the plan, keeping r, until q_max ≤ q_allow and
  q_min ≥ 0 — a plan that cannot be enlarged enough is reported as an
  anomaly, not silently enlarged beyond the cap.
* Check mode verifies a given raft and provided steel (mm²/m).
* Only the edge cantilever strip (at the governing column) and that
  column's punching are checked. Interior spans between columns are NOT
  checked — that needs the column grid and a flexible analysis, which this
  module does not carry.

Code
----
* ``BS8110`` — BS 8110-1:1997 §3.11 (bases): bending at the column face
  (§3.11.2.2, §3.4.4.4), beam shear (§3.11.3.3/§3.11.3.4, Table 3.8),
  punching on the 1.5d perimeter (§3.7.7), minimum steel from Table 3.25.
  ``fck`` is read as the cube strength ``f_cu`` and ``fyk`` as ``f_y``.
  The allowable pressure itself is a geotechnical value (BS 8004 basis)
  supplied by the user — this module does not compute bearing capacity
  (see ``geotech.bearing_capacity``).
* ``EC2`` — BS EN 1992-1-1 for the RC design (bending §6.1, one-way
  shear §6.2.2, punching §6.4 with β = 1.15 for an interior column and
  the control perimeter at 2d) with the design bearing resistance supplied
  under BS EN 1997-1 §6 (spread foundations). ``fck`` is the concrete
  cylinder strength, ``fyk`` the steel characteristic yield.
* ``ACI`` — ACI 318 Chapter 13 (footings): flexure at the column face
  (§13.2.7.1), one-way shear at d from the face (§13.2.7.2,
  Table 22.5.5.1(c)), two-way (punching) shear on the d/2 perimeter
  (§22.6.4.1, Table 22.6.5.2), minimum reinforcement §13.3.3.2 /
  Table 24.4.3.2, φ = 0.90 flexure / 0.75 shear. ``fck`` is read as
  ``f'_c`` and ``fyk`` as ``f_y``; the size factor λ_s is 1.0 for footings
  (§13.2.6.2).

Solve for
---------
* ``design`` — DESIGN: total load + bearing pressure + aspect ratio →
  plan size (rectangular, rounded up to the next 50 mm) + required bottom
  steel per metre at the governing edge strip. The plan size and the steel
  are the unknowns; do not also supply them.
* ``check`` — CHECK: given raft + provided steel → bearing (q_max against
  q_allow, q_min against zero), edge-strip flexure, one-way shear,
  punching and face-shear utilisations. The provided steel is per metre
  of strip (mm²/m), the same in both directions.

Loads
-----
One total vertical load ``N_total`` is used for both the plan sizing and
the bearing distribution, against one design/allowable bearing pressure
``q_allow``. Strictly, BS 8110 sizes the plan on service loads
(1.0G_k + 1.0Q_k) against the allowable pressure and designs the RC on
ultimate loads (1.4G_k + 1.6Q_k) — if the two differ materially, run the
sizing on the service load and the RC checks on the factored load and take
the larger plan / deeper section. The raft's own self-weight is not
included in ``N_total``; add it if it is material. Settlement is not
checked — the allowable pressure is taken as given from the geotechnical
assessment.

The edge strip is the cantilever of raft beyond the governing column face:
``edge_B`` is the distance from the column face to the raft edge measured
along the B direction, ``edge_L`` the same along the L direction. The
governing column's own load ``N_col`` drives the punching and face-shear
checks (never the total load).

Lengths are in millimetres, the total load in kN, moments in kN·m,
pressures in kPa, strengths in MPa (N/mm²), edge-strip moments in
kN·m/m of strip width and edge-strip shear in kN/m of strip width. A raft
that cannot carry the demand is reported honestly rather than fabricated.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.core.derivations import effective_depth
from omniciv_compute.schemas.shared_derivations import (
    BarSpec,
    EffectiveDepthInput,
    LoadBuildup,
    RaftColumnLoad,
    UpstreamResult,
)


class RaftFoundationInput(BaseModel):
    # ── Code & mode ───────────────────────────────────────────────────────────
    code: Literal["EC2", "ACI", "BS8110"] = Field(
        default="BS8110",
        description="Design code: BS8110 (BS 8110-1 §3.11 bases), EC2 (BS EN 1992-1-1 §§6.1/6.2.2/6.4 + BS EN 1997-1 §6 bearing) or ACI (ACI 318 Ch. 13 footings)",
    )
    solve_for: Literal["design", "check"] = Field(
        default="design",
        description="design = size the rectangular plan from N_total/q_allow and the aspect ratio + required steel at the governing edge strip; check = utilisations of a given raft + provided steel",
    )

    # ── Demand ────────────────────────────────────────────────────────────────
    N_total: Optional[float] = Field(default=None, description="Total vertical load on the raft N_total (kN) — the sum of all column loads; self-weight not included. Give this OR load_buildup OR columns, not more than one — in the unit given by N_total_unit (default kN); at most 1e+06 kN in either unit", gt=0, le=1000000000)
    N_total_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_total is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    columns: list[RaftColumnLoad] | None = Field(
        default=None,
        description="H10 — the column loads with their plan positions (N, x, y from the stated datum): N_total, M_x and M_y are derived from them (N_total = ΣN, M_x = ΣN·y, M_y = ΣN·x) instead of being given. Give this OR N_total OR load_buildup, not more than one — and do not also give M_x or M_y",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component column loads (kN) the exam gives — the dead and imposed loads summed over all columns — combined into the total load N_total as the first worked steps. Give this OR N_total, not both")
    M_x: float = Field(default=0.0, description="Total moment about the plan x-axis M_x (kN·m) — bends the raft along L; default 0 (concentric); in design mode a supplied moment enlarges the plan until q_max ≤ q_allow and q_min ≥ 0. Only the magnitude matters: the maxima add, so the sign is ignored — in the unit given by M_x_unit (default kN·m); at most 1e+06 kN·m in either unit", gt=-1000000, le=1000000000)
    M_x_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_x is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    M_y: float = Field(default=0.0, description="Total moment about the plan y-axis M_y (kN·m) — bends the raft along B; default 0 (concentric); in design mode a supplied moment enlarges the plan until q_max ≤ q_allow and q_min ≥ 0. Only the magnitude matters: the maxima add, so the sign is ignored — in the unit given by M_y_unit (default kN·m); at most 1e+06 kN·m in either unit", gt=-1000000, le=1000000000)
    M_y_unit: Literal["kN·m", "N·m"] = Field(
        default="kN·m",
        description="H13 — the unit M_y is given in: 'kN·m' (default) or 'N·m' as the exam states it. Converted explicitly in the steps, never silently assumed",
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

    # ── Raft plan ─────────────────────────────────────────────────────────────
    aspect_ratio: float = Field(default=1.0, description="Aspect ratio r = L/B of the sized plan — design mode only", gt=0, le=10)
    B: Optional[float] = Field(default=None, description="Raft width B (mm) — check mode only — in the unit given by B_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    B_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit B is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    L: Optional[float] = Field(default=None, description="Raft length L (mm) — check mode only — in the unit given by L_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    L_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit L is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Governing column (punching) ───────────────────────────────────────────
    N_col: float = Field(description="Governing column load N_col (kN) — the largest single column load; drives the punching and face-shear checks — in the unit given by N_col_unit (default kN); at most 100000 kN in either unit", gt=0, le=100000000)
    N_col_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit N_col is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    bc: float = Field(description="Governing column width b_c (mm) — in the unit given by bc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    bc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit bc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    hc: Optional[float] = Field(default=None, description="Governing column depth h_c (mm); defaults to b_c (square column) — in the unit given by hc_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    hc_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit hc is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Edge strip (governing column to raft edge) ────────────────────────────
    edge_B: float = Field(description="Distance from the governing column face to the raft edge along B, edge_B (mm) — the B-direction cantilever of the edge strip — in the unit given by edge_B_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    edge_B_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit edge_B is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    edge_L: float = Field(description="Distance from the governing column face to the raft edge along L, edge_L (mm) — the L-direction cantilever of the edge strip — in the unit given by edge_L_unit (default mm); at most 100000 mm in either unit", gt=0, le=100000)
    edge_L_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit edge_L is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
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
    bars: Optional[BarSpec] = Field(default=None, description="Provided bottom steel as bars, e.g. \"T12 @ 200\" — the spacing form (per metre). Check mode: give this OR As_prov, not both")

    # ── Provided steel (check mode only: per metre of strip, both directions) ─
    As_prov: Optional[float] = Field(default=None, description="Provided bottom steel As_prov (mm²/m) — check mode only, the same per metre in both directions", gt=0, le=100000)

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
    def _well_posed(self) -> "RaftFoundationInput":
        # H13 — canonical-value caps: a value given in the alternate unit
        # must still fit the canonical bound (e.g. b at most 100 000 mm = 100 m).
        for _n, _v, _u, _dflt, _f, _cap, _un in [
            ("N_total", self.N_total, self.N_total_unit, "kN", 0.001, 1000000, "kN"),
            ("M_x", self.M_x, self.M_x_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("M_y", self.M_y, self.M_y_unit, "kN·m", 0.001, 1000000, "kN·m"),
            ("q_allow", self.q_allow, self.q_allow_unit, "kPa", 1000.0, 100000, "kPa"),
            ("B", self.B, self.B_unit, "mm", 1000.0, 100000, "mm"),
            ("L", self.L, self.L_unit, "mm", 1000.0, 100000, "mm"),
            ("N_col", self.N_col, self.N_col_unit, "kN", 0.001, 100000, "kN"),
            ("bc", self.bc, self.bc_unit, "mm", 1000.0, 100000, "mm"),
            ("hc", self.hc, self.hc_unit, "mm", 1000.0, 100000, "mm"),
            ("edge_B", self.edge_B, self.edge_B_unit, "mm", 1000.0, 100000, "mm"),
            ("edge_L", self.edge_L, self.edge_L_unit, "mm", 1000.0, 100000, "mm"),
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
        # H1/H10 — one demand path: a direct N_total, the component loads,
        # or the column list (from which N_total, M_x and M_y are derived).
        columns = self.columns is not None
        demand = [self.N_total is not None, self.load_buildup is not None, columns]
        if sum(demand) != 1:
            raise ValueError("give exactly one of the total load N_total, the component loads (load_buildup) or the column list (columns)")
        if columns:
            if "M_x" in self.model_fields_set or "M_y" in self.model_fields_set:
                raise ValueError("the moments M_x and M_y are derived from the column list — do not also give them directly")
            if len(self.columns) == 0:
                raise ValueError("the column list must not be empty")
            n_total = sum(float(c.N_kN) for c in self.columns)
            if (self.N_col * 0.001 if self.N_col_unit == "N" else self.N_col) > n_total:
                raise ValueError("the governing column load N_col cannot exceed the total load N_total")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the raft sizes itself from the factored load — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        d_eff = (self.d * 1000.0 if self.d_unit == "m" else self.d) if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and (self.h * 1000.0 if self.h_unit == "m" else self.h) <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")
        if (self.N_col * 0.001 if self.N_col_unit == "N" else self.N_col) > ((self.N_total * 0.001 if self.N_total_unit == "N" else self.N_total) if self.N_total is not None else float("inf")):
            raise ValueError("the governing column load N_col cannot exceed the total load N_total")

        if self.solve_for == "design":
            if self.B is not None or self.L is not None:
                raise ValueError("design (solve_for='design') sizes the plan — do not also supply B or L")
            if self.As_prov is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply As_prov")
            if self.bars is not None:
                raise ValueError("design (solve_for='design') computes the steel — do not also supply bars; the run proposes them")
        else:  # check
            if self.B is None:
                raise ValueError("check (solve_for='check') requires the raft width B")
            if self.L is None:
                raise ValueError("check (solve_for='check') requires the raft length L")
            if (self.As_prov is None) == (self.bars is None):
                raise ValueError("check (solve_for='check') requires the provided bottom steel As_prov OR the bar spacing (bars), not both and not neither")
            if (self.B * 1000.0 if self.B_unit == "m" else self.B) <= (self.bc * 1000.0 if self.bc_unit == "m" else self.bc) or (self.L * 1000.0 if self.L_unit == "m" else self.L) <= (self.hc * 1000.0 if self.hc_unit == "m" else self.hc):
                raise ValueError("the raft must project beyond the governing column (B > b_c and L > h_c)")

        return self
