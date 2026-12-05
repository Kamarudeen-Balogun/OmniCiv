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
    b: float = Field(description="Section / web width b (mm) — used as b_w for rectangular sections", gt=0, le=100000)
    d: float = Field(description="Effective depth d to the tension-steel centroid (mm)", gt=0, le=100000)
    bw: Optional[float] = Field(default=None, description="Web width b_w (mm) — T/L flanged sections", gt=0, le=100000)

    # ── Links / stirrups (analysis mode supplies these) ────────────────────────
    Asw: Optional[float] = Field(default=None, description="Area of shear reinforcement per set A_sw / A_v (mm²) — all legs", gt=0, le=1000000)
    s: Optional[float] = Field(default=None, description="Link / stirrup spacing s along the member (mm)", gt=0, le=100000)
    theta_deg: Optional[float] = Field(default=None, description="Strut inclination θ (degrees, EC2) — 21.8°..45°; default 21.8° (cot θ = 2.5)", ge=21.8, le=45.0)

    # ── Design demand (design mode) ────────────────────────────────────────────
    V_Ed: Optional[float] = Field(default=None, description="Design shear force V_Ed / V_u (kN) — required when solving for links", gt=0, le=1000000)

    # ── Longitudinal steel & axial force (for the concrete term V_Rd,c / V_c) ──
    Asl: Optional[float] = Field(default=None, description="Area of tension longitudinal steel A_sl anchored past the section (mm²) — EC2 V_Rd,c; REQUIRED for BS 8110 (Table 3.8 v_c)", ge=0, le=1000000)
    N_Ed: float = Field(default=0.0, description="Axial force N_Ed (kN, + compression) for the concrete-term axial-stress bonus", ge=-1000000, le=1000000)

    # ── Material strengths ─────────────────────────────────────────────────────
    fck: float = Field(description="Concrete strength: f_ck (EC2 cylinder), f'_c (ACI) or f_cu (BS 8110 cube) (MPa)", gt=0, le=90)
    fyk: float = Field(description="Shear-reinforcement yield: f_ywk (EC2), f_yt (ACI) or f_yv (BS 8110, ≤ 460) (MPa)", gt=0, le=1000)

    # ── EC2 partial / combination factors — UK National Annex basis ──────────
    gamma_c: float = Field(default=1.5, description="Partial factor for concrete γ_c (EC2)", gt=0, le=3)
    gamma_s: float = Field(default=1.15, description="Partial factor for reinforcing steel γ_s (EC2)", gt=0, le=3)
    alpha_cc: float = Field(default=0.85, description="Long-term/loading coefficient α_cc (EC2 §3.1.6; UK NA 0.85 taken conservatively for all phenomena — the NA value for shear is 1.0)", gt=0, le=1)
    alpha_cw: float = Field(default=1.0, description="Coefficient α_cw for the state of stress in the compression chord (EC2)", gt=0, le=1.25)

    @model_validator(mode="after")
    def _well_posed(self) -> "RcBeamShearInput":
        # 1) Geometry must be complete for the chosen shape.
        if self.shape in ("T", "L"):
            if self.bw is None:
                raise ValueError(f"{self.shape}-section requires the web width bw")

        # 2) The inputs the chosen solve target depends on must be present.
        if self.solve_for == "capacity":
            if self.Asw is None or self.s is None:
                raise ValueError("analysis (solve_for='capacity') requires the link area A_sw and spacing s")
        else:  # links (design)
            if self.V_Ed is None:
                raise ValueError("design (solve_for='links') requires the design shear V_Ed")
            if self.Asw is not None or self.s is not None:
                raise ValueError("design (solve_for='links') computes A_sw/s — do not also supply A_sw or s")

        # 3) BS 8110 cannot compute v_c without the longitudinal tension steel.
        if self.code == "BS8110" and (self.Asl is None or self.Asl <= 0):
            raise ValueError("BS 8110 v_c (Table 3.8) needs the longitudinal tension steel A_sl — supply A_sl")
        return self
