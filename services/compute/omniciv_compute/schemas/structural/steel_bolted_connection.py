"""Input schema for ``struct.steel_bolted_connection`` — shear and
bearing resistance of a bolted connection (one bolt group, single or
double shear), for **any of three design codes**.

Scope (v0.1.0)
--------------
* ``n_bolts`` bolts of diameter ``d`` in holes of diameter ``d0``,
  in ``n_shear_planes`` shear planes (1 = single shear, 2 = double
  shear), joining a plate of thickness ``t`` and width ``b`` with
  ultimate strength ``fu``. Geometry: end distance ``e1`` (load
  direction), edge distance ``e2`` (across the load), pitch ``p1``
  (bolt spacing along the load). The bolts are read as two lines of
  two where ``n_bolts`` = 4 — two across the width (gauge
  p2 = b − 2·e2), two rows at pitch p1 — which is the arrangement of
  the steel-design course's worked joint (the tension lesson's section
  has two holes across).
* ``member_resistance_kn`` (optional) is the connected member's own
  design tension resistance (e.g. the N_t,Rd of ``struct.steel_tension``
  for the same bar) — when supplied, the module adds the "connection
  vs member" step and check; when omitted, the joint alone is checked.

Code
----
* ``EC3`` — BS EN 1993-1-8 §3.6 (Table 3.4): shear per bolt
  F_v,Rd = α_v·f_ub·A/γ_M2 with A = A_s (tensile stress area, threads
  in the shear plane) or the gross shank area (threads excluded) and
  α_v = 0.6 for grades 4.6 / 5.6 / 8.8, 0.5 for 4.8 / 5.8 / 6.8 /
  10.9; bearing per bolt F_b,Rd = k1·α_b·f_u·d·t/γ_M2 with k1 from the
  edge distance e2 and the gauge p2, α_b from the end distance e1 and
  the pitch p1. The group resistance is n times the smaller per-bolt
  value (equal load sharing assumed).
* ``BS5950`` — BS 5950-1:2000 §6.3: shear per bolt P_s = p_s·A_s
  (Table 30 — p_s is a typed input, defaulting to 375 N/mm² for grade
  8.8 with the threads in the shear plane, the verified Table 30
  value; any other grade / thread position must type its own Table 30
  value); bearing per bolt P_bs = k_bs·d·t·p_bs ≤
  0.5·k_bs·e1·t·p_bs (§6.3.3.3, k_bs = 1.0 for standard clearance
  holes) with p_bs from Table 32 (460 N/mm² for S275, 550 for S355,
  670 for S460 — derived from ``plate_fy``). The group is n times the smaller.
* ``AISC`` — AISC 360 Ch. J (LRFD only): shear per bolt per plane
  φR_n = 0.75·F_nv·A_b (J3.6, Table J3.2 — A325: 372 MPa threads in
  the plane, 469 MPa excluded; A490: 469 / 579 MPa; A_b = πd²/4, the
  nominal unthreaded area); bearing / tearout per bolt
  R_n = min(1.2·L_c·t·F_u, 2.4·d·t·F_u) with φ = 0.75 (J3.10,
  deformation a design consideration — the 2.4 cap, not 3.0), L_c the
  clear distance (end bolt e1 − d0/2, interior bolt p1 − d0, the
  smaller governs). The group is n times the smaller per-bolt value.

Out of scope (stated in the assumptions, never silently computed):
block shear tearing (EC3 §3.10.2 / BS 5950-1 §6.2.4), slip-critical /
preloaded (friction-grip) bolts (EC3 §3.9, BS 5950-1 §6.4), combined
shear + tension on a bolt (EC3 §3.6.3, AISC J3.7 — no tension load is
supplied), bolt tension capacity (EC3 §3.6.2), prying, and ASD (AISC
allowable-stress design — LRFD design strengths only). The plate is
checked for bearing only — its own tension resistance is the
member's, supplied as ``member_resistance_kn`` or computed by
``struct.steel_tension``.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult

_EC3_ALPHA_V = {"4.6": 0.6, "5.6": 0.6, "8.8": 0.6, "4.8": 0.5, "5.8": 0.5, "6.8": 0.5, "10.9": 0.5}


class SteelBoltedConnectionInput(BaseModel):
    # ── Code ────────────────────────────────────────────────────────────────
    code: Literal["EC3", "BS5950", "AISC"] = Field(
        default="EC3",
        description="Design code: EC3 (BS EN 1993-1-8 §3.6), BS5950 (BS 5950-1 §6.3) or AISC (AISC 360 Ch. J, LRFD)",
    )

    # ── Bolts ───────────────────────────────────────────────────────────────
    n_bolts: int = Field(description="Number of bolts in the group", ge=1, le=100)
    n_shear_planes: int = Field(
        default=1,
        description="Shear planes per bolt: 1 = single shear, 2 = double shear",
        ge=1,
        le=2,
    )
    d: float = Field(description="Bolt nominal diameter d (mm) — in the unit given by length_unit (default mm)", gt=0, le=1000)
    d0: float = Field(description="Bolt-hole diameter d0 (mm) — must exceed the bolt diameter; in the unit given by length_unit", gt=0, le=1000)
    length_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit d, d0, t, b, e1, e2 and p1 are given in: 'mm' (default) or 'm' as the exam drawing states them. Converted explicitly in the steps, never silently assumed",
    )
    A_s: Optional[float] = Field(
        default=None,
        description="Tensile stress area A_s (mm²) — required for EC3/BS5950 shear with the threads in the shear plane (245 mm² for M20)",
        gt=0,
        le=100000,
    )
    bolt_grade: str = Field(
        default="8.8",
        description="Bolt grade (EC3 α_v lookup: 4.6/5.6/8.8 → 0.6, 4.8/5.8/6.8/10.9 → 0.5; BS 5950 p_s default applies to 8.8 only)",
    )
    f_ub: Optional[float] = Field(
        default=None,
        description="Bolt ultimate tensile strength f_ub (MPa) — required for EC3/BS5950 (800 MPa for grade 8.8); not used by AISC (bolt_type rules instead). In the unit given by stress_unit (default MPa); at most 2000 MPa in either unit",
        gt=0,
        le=2_000_000,
    )
    stress_unit: Literal["MPa", "kPa"] = Field(
        default="MPa",
        description="H13 — the unit f_ub, fu, plate_fy and p_s are given in: 'MPa' (default) or 'kPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    bolt_type: Literal["A325", "A490"] = Field(
        default="A325",
        description="Bolt type (AISC only, Table J3.2) — A325 or A490",
    )
    threads_in_plane: bool = Field(
        default=True,
        description="True when the threads lie in the shear plane (weaker shear: EC3 uses A_s, AISC the lower F_nv, BS 5950 the Table 30 threads-in-plane p_s)",
    )

    # ── Plate + geometry ────────────────────────────────────────────────────
    fu: float = Field(description="Plate ultimate tensile strength f_u (MPa) — in the unit given by stress_unit (default MPa); at most 2000 MPa in either unit", gt=0, le=2_000_000)
    plate_fy: Optional[float] = Field(
        default=None,
        description="Plate yield strength f_y (MPa) — required for BS5950 (Table 32 bearing strength p_bs: 460 N/mm² S275, 550 S355, 670 S460). In the unit given by stress_unit (default MPa); at most 1000 MPa in either unit",
        gt=0,
        le=1_000_000,
    )
    t: float = Field(description="Plate thickness t (mm) — the ply checked for bearing; in the unit given by length_unit", gt=0, le=1000)
    b: float = Field(description="Plate width b (mm) — in the unit given by length_unit", gt=0, le=100000)
    e1: float = Field(description="End distance e1 (mm) — centre of the end bolt to the plate end, in the load direction; in the unit given by length_unit", gt=0, le=100000)
    e2: float = Field(description="Edge distance e2 (mm) — centre of a bolt to the plate edge, across the load; in the unit given by length_unit", gt=0, le=100000)
    p1: float = Field(description="Pitch p1 (mm) — bolt spacing along the load direction; in the unit given by length_unit", gt=0, le=100000)
    gamma_M2: float = Field(default=1.25, description="Partial factor γ_M2 (EC3 only) — connections", gt=0, le=3)
    p_s: Optional[float] = Field(
        default=None,
        description="Bolt shear strength p_s (MPa, BS 5950 Table 30) — defaults to 375 N/mm² for grade 8.8 with threads in the shear plane; type the Table 30 value for any other grade / thread position. In the unit given by stress_unit (default MPa); at most 2000 MPa in either unit",
        gt=0,
        le=2_000_000,
    )

    # ── Member (optional) ───────────────────────────────────────────────────
    member_resistance_kn: Optional[float] = Field(
        default=None,
        description="Connected member's design tension resistance (kN) — e.g. the N_t,Rd of struct.steel_tension for the same bar; when supplied the module adds the connection-vs-member check. Give this OR upstream, not both. In the unit given by force_unit (default kN); at most 1,000,000 kN in either unit",
        gt=0,
        le=1_000_000_000,
    )
    force_unit: Literal["kN", "N"] = Field(
        default="kN",
        description="H13 — the unit member_resistance_kn is given in: 'kN' (default) or 'N' as the exam states it. Converted explicitly in the steps, never silently assumed. The carried-forward upstream value is already in kN",
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the member resistance carried forward from struct.steel_tension (output_key 'N_t_Rd', in kN): the member design feeds this connection check instead of being re-typed. Give this OR member_resistance_kn, not both",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SteelBoltedConnectionInput":
        # H13 — the strength checks and caps run on the canonical MPa / kN
        # values; the BS 5950 p_s default is filled in the given unit.
        _k = 1000.0 if self.stress_unit == "kPa" else 1.0
        if self.f_ub is not None and self.f_ub / _k > 2000:
            raise ValueError("the bolt ultimate strength is at most 2000 MPa (2,000,000 kPa)")
        if self.fu / _k > 2000:
            raise ValueError("the plate ultimate strength is at most 2000 MPa (2,000,000 kPa)")
        if self.plate_fy is not None and self.plate_fy / _k > 1000:
            raise ValueError("the plate yield strength is at most 1000 MPa (1,000,000 kPa)")
        if self.p_s is not None and self.p_s / _k > 2000:
            raise ValueError("the bolt shear strength is at most 2000 MPa (2,000,000 kPa)")
        if self.member_resistance_kn is not None and (
            self.member_resistance_kn / 1000.0 if self.force_unit == "N" else self.member_resistance_kn
        ) > 1_000_000:
            raise ValueError("the member resistance is at most 1,000,000 kN (1,000,000,000 N)")
        # H6 — one member-resistance path: a direct value or the
        # carried-forward tension result.
        if self.upstream is not None:
            if self.member_resistance_kn is not None:
                raise ValueError("give the member resistance member_resistance_kn OR the carried-forward result (upstream), not both")
            if self.upstream.output_key != "N_t_Rd":
                raise ValueError(f"this module can only carry forward a steel-tension 'N_t_Rd' result, not '{self.upstream.output_key}'")
        if self.d0 <= self.d:
            raise ValueError(f"hole diameter d0 = {self.d0:g} mm must exceed the bolt diameter d = {self.d:g} mm")
        if self.e1 <= self.d0 / 2.0:
            raise ValueError(f"end distance e1 = {self.e1:g} mm must exceed half the hole diameter (d0/2 = {self.d0 / 2.0:g} mm) — the end bolt would break out of the plate end")
        if 2.0 * self.e2 >= self.b:
            raise ValueError(f"edge distances leave no gauge: 2·e2 = {2.0 * self.e2:g} mm must be less than the plate width b = {self.b:g} mm")
        if self.p1 <= self.d0:
            raise ValueError(f"pitch p1 = {self.p1:g} mm must exceed the hole diameter d0 = {self.d0:g} mm — the holes would overlap")
        if self.code in ("EC3", "BS5950"):
            if self.f_ub is None:
                raise ValueError(f"{self.code} shear needs the bolt ultimate strength f_ub — supply it (800 MPa for grade 8.8)")
            if self.threads_in_plane and self.A_s is None:
                raise ValueError(f"{self.code} shear with the threads in the shear plane needs the tensile stress area A_s — supply it (245 mm² for M20)")
        if self.code == "EC3" and self.bolt_grade not in _EC3_ALPHA_V:
            raise ValueError(
                f"EC3 Table 3.4 lists α_v only for grades 4.6, 5.6, 8.8 (0.6) and 4.8, 5.8, 6.8, 10.9 (0.5) — grade {self.bolt_grade!r} is not listed"
            )
        if self.code == "BS5950":
            if self.plate_fy is None:
                raise ValueError("BS 5950 bearing needs the plate yield strength plate_fy — Table 32 gives p_bs by grade (460 N/mm² S275, 550 S355, 670 S460)")
            if self.plate_fy / _k > 460.0:
                raise ValueError(
                    "BS 5950-1 Table 32 tabulates the bearing strength p_bs "
                    "only for S275 (460 N/mm²), S355 (550 N/mm²) and S460 (670 N/mm²) — plate_fy above 460 MPa is not covered"
                )
            if self.p_s is None:
                if self.bolt_grade == "8.8" and self.threads_in_plane:
                    self.p_s = 375.0 * _k
                else:
                    raise ValueError(
                        "BS 5950 Table 30 shear strength p_s is verified here only "
                        "for grade 8.8 with the threads in the shear plane (375 N/mm²) — "
                        "type the Table 30 p_s for this grade / thread position"
                    )
        return self
