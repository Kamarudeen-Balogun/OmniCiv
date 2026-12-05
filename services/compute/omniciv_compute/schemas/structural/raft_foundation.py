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
    N_total: Optional[float] = Field(default=None, description="Total vertical load on the raft N_total (kN) — the sum of all column loads; self-weight not included. Give this OR load_buildup OR columns, not more than one", gt=0, le=1000000)
    columns: list[RaftColumnLoad] | None = Field(
        default=None,
        description="H10 — the column loads with their plan positions (N, x, y from the stated datum): N_total, M_x and M_y are derived from them (N_total = ΣN, M_x = ΣN·y, M_y = ΣN·x) instead of being given. Give this OR N_total OR load_buildup, not more than one — and do not also give M_x or M_y",
    )
    load_buildup: Optional[LoadBuildup] = Field(default=None, description="Component column loads (kN) the exam gives — the dead and imposed loads summed over all columns — combined into the total load N_total as the first worked steps. Give this OR N_total, not both")
    M_x: float = Field(default=0.0, description="Total moment about the plan x-axis M_x (kN·m) — bends the raft along L; default 0 (concentric); in design mode a supplied moment enlarges the plan until q_max ≤ q_allow and q_min ≥ 0. Only the magnitude matters: the maxima add, so the sign is ignored", gt=-1000000, le=1000000)
    M_y: float = Field(default=0.0, description="Total moment about the plan y-axis M_y (kN·m) — bends the raft along B; default 0 (concentric); in design mode a supplied moment enlarges the plan until q_max ≤ q_allow and q_min ≥ 0. Only the magnitude matters: the maxima add, so the sign is ignored", gt=-1000000, le=1000000)
    q_allow: Optional[float] = Field(default=None, description="Design / allowable bearing pressure q_allow (kPa) — geotechnical value, BS 8004 / BS EN 1997-1 §6 basis, supplied by the user. Give this OR upstream, not both", gt=0, le=100000)
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the allowable bearing pressure carried forward from geotech.bearing_capacity (output_key 'q_allow', in kPa): the geotechnical design feeds this footing instead of being re-typed. Give this OR q_allow, not both",
    )

    # ── Raft plan ─────────────────────────────────────────────────────────────
    aspect_ratio: float = Field(default=1.0, description="Aspect ratio r = L/B of the sized plan — design mode only", gt=0, le=10)
    B: Optional[float] = Field(default=None, description="Raft width B (mm) — check mode only", gt=0, le=100000)
    L: Optional[float] = Field(default=None, description="Raft length L (mm) — check mode only", gt=0, le=100000)

    # ── Governing column (punching) ───────────────────────────────────────────
    N_col: float = Field(description="Governing column load N_col (kN) — the largest single column load; drives the punching and face-shear checks", gt=0, le=100000)
    bc: float = Field(description="Governing column width b_c (mm)", gt=0, le=100000)
    hc: Optional[float] = Field(default=None, description="Governing column depth h_c (mm); defaults to b_c (square column)", gt=0, le=100000)

    # ── Edge strip (governing column to raft edge) ────────────────────────────
    edge_B: float = Field(description="Distance from the governing column face to the raft edge along B, edge_B (mm) — the B-direction cantilever of the edge strip", gt=0, le=100000)
    edge_L: float = Field(description="Distance from the governing column face to the raft edge along L, edge_L (mm) — the L-direction cantilever of the edge strip", gt=0, le=100000)

    # ── Depths ────────────────────────────────────────────────────────────────
    d: Optional[float] = Field(default=None, description="Effective depth d to the bottom-steel centroid (mm). Give this OR d_from, not both", gt=0, le=100000)
    d_from: Optional[EffectiveDepthInput] = Field(default=None, description="Derive d from the overall depth h, the cover and the bar diameter (the form exams give). Give this OR d, not both")
    h: Optional[float] = Field(default=None, description="Overall depth h (mm) — BS 8110 Table 3.25 and ACI Table 24.4.3.2 minima are on the gross area and run only when h is supplied", gt=0, le=100000)
    bars: Optional[BarSpec] = Field(default=None, description="Provided bottom steel as bars, e.g. \"T12 @ 200\" — the spacing form (per metre). Check mode: give this OR As_prov, not both")

    # ── Provided steel (check mode only: per metre of strip, both directions) ─
    As_prov: Optional[float] = Field(default=None, description="Provided bottom steel As_prov (mm²/m) — check mode only, the same per metre in both directions", gt=0, le=100000)

    # ── Material strengths ────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa)", gt=0, le=90)
    fyk: float = Field(description="Steel yield: f_yk (EC2), f_y (ACI) or f_y (BS 8110) (MPa)", gt=0, le=1000)

    # ── EC2 partial / combination factors — defaults are the recommended values ─
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2)", gt=0, le=1)

    @model_validator(mode="after")
    def _well_posed(self) -> "RaftFoundationInput":
        # H6 — one bearing-pressure path: a direct q_allow or the
        # carried-forward bearing-capacity result.
        if (self.q_allow is None) == (self.upstream is None):
            raise ValueError("give the allowable bearing pressure q_allow OR the carried-forward result (upstream), not both and not neither")
        if self.upstream is not None and self.upstream.output_key != "q_allow":
            raise ValueError(f"this module can only carry forward a bearing-capacity 'q_allow' result, not '{self.upstream.output_key}'")
        # Defaults that depend on other fields.
        if self.hc is None:
            self.hc = self.bc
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
            if self.N_col > n_total:
                raise ValueError("the governing column load N_col cannot exceed the total load N_total")
        if self.load_buildup is not None and self.load_buildup.effect != "none":
            raise ValueError("the raft sizes itself from the factored load — load_buildup.effect must be 'none' (no span and no effect conversion)")
        if (self.d is None) == (self.d_from is None):
            raise ValueError("give the effective depth d OR derive it from h, cover and bar diameter (d_from), not both and not neither")
        d_eff = self.d if self.d is not None else effective_depth(self.d_from.h, self.d_from.cover, self.d_from.bar_dia, self.d_from.layers)["d"]
        if self.h is not None and self.h <= d_eff:
            raise ValueError("overall depth h must exceed the effective depth d")
        if self.N_col > (self.N_total if self.N_total is not None else float("inf")):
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
            if self.B <= self.bc or self.L <= self.hc:
                raise ValueError("the raft must project beyond the governing column (B > b_c and L > h_c)")

        return self
