"""Input schema for `hyd.pump_sizing` — total dynamic head (TDH), pump power
and net positive suction head (NPSH) for a pumped water line.

The pump itself is NOT modelled: no pump curve is fitted and no operating
point is found by intersecting a pump curve with the system curve (that is a
different module — the catalog's planned "Pump & system curve" entry). This
module answers the sizing question a user can state in chat: given the flow
the system must deliver, the pipe it must go through and the lift it must
climb, what head must the pump produce, what power does that take, and does
the suction side cavitate?

    velocity:        V  = Q / A ,  A = (π/4) D²                (continuity)
    friction loss:   hf = f (L/D) V² / 2g                      (Darcy–Weisbach)
                     hf = 10.67 L Q^1.852 / (C^1.852 D^4.87)   (Hazen–Williams, SI)
    minor loss:      h_minor = ΣK V² / 2g
    total head:      H  = H_static + hf + h_minor + H_residual (TDH)
    water power:     P_w = ρ g Q H
    shaft power:     P  = P_w / η
    NPSH available:  NPSHa = H_atm − H_vap + z_suction − h_f,suction

The friction kernel is REUSED from ``hyd.pipe_flow`` (``_evaluate``) — the
same Colebrook–White / Swamee–Jain / Hazen–Williams relations, not a copy —
so a head loss computed here agrees with a head loss computed there for the
same pipe and flow.

NPSH
----
NPSH available is computed from the atmospheric head (default 10.33 m of
water at sea level), the vapour-pressure head (default 0.24 m, water at
20 °C), the static suction head (positive when the source surface is ABOVE
the pump centreline — flooded suction; negative when the pump sits above
the source — suction lift) and the friction loss in the suction line
(supplied by the user, e.g. from a ``hyd.pipe_flow`` run on the suction
pipe; 0 when negligible). When ``NPSH_required`` is supplied — the pump
manufacturer's figure for the duty flow — the module checks NPSHa against
it and reports the margin; a pump whose NPSHa falls below its NPSHr is
returned as an anomaly, never silently passed. When NPSHr is not supplied
the NPSH check is not made and that is stated as a limitation.

SI units throughout (m, m/s, m³/s; roughness ε in mm; power in kW).
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from ..shared_derivations import UpstreamResult


class PumpSizingInput(BaseModel):
    # ── Law ───────────────────────────────────────────────────────────────────
    method: Literal["darcy", "hazen_williams"] = Field(
        default="darcy",
        description="darcy = Darcy–Weisbach with Colebrook–White/Swamee–Jain f (any fluid) · hazen_williams = empirical water-only law",
    )
    friction_model: Literal["colebrook", "swamee_jain"] = Field(
        default="colebrook",
        description="Turbulent friction factor for the Darcy method: Colebrook–White (iterated) or the explicit Swamee–Jain approximation",
    )

    # ── Duty ──────────────────────────────────────────────────────────────────
    Q: float = Field(
        description="Discharge the pump must deliver Q — in the unit given by Q_unit (default m³/s); at most 1,000,000 m³/s in either unit",
        gt=0, le=1_000_000_000,
    )
    Q_unit: Literal["m3/s", "L/s"] = Field(
        default="m3/s",
        description="H13 — the unit Q is given in: 'm3/s' (default) or 'L/s' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    H_static: float = Field(
        description="Static lift H_static (m): elevation of the delivery point above the source surface",
        ge=0, le=10_000,
    )
    H_residual: float = Field(
        default=0.0,
        description="Residual pressure head required at the delivery point H_residual (m of water); 0 = free discharge",
        ge=0, le=10_000,
    )

    # ── Delivery pipe ─────────────────────────────────────────────────────────
    L: float = Field(
        description="Delivery-pipe length L — in the unit given by L_unit (default m); at most 1,000,000 m in either unit",
        gt=0, le=1_000_000_000,
    )
    L_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit L is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    D: float = Field(
        description="Delivery-pipe internal diameter D — in the unit given by D_unit (default m); at most 10 m in either unit",
        gt=0, le=10_000,
    )
    D_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit D is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )

    # ── Darcy: roughness & fluid ──────────────────────────────────────────────
    roughness: float = Field(
        default=0.045,
        description="Absolute wall roughness ε (mm); default 0.045 = commercial steel. Typical: PVC/drawn 0.0015, commercial steel 0.045, galvanised 0.15, cast iron 0.26, concrete 0.3–3",
        ge=0, le=100,
    )
    nu: float = Field(
        default=1.004e-6,
        description="Kinematic viscosity ν (m²/s); water ≈ 1.31e-6 at 10 °C, 1.004e-6 at 20 °C, 0.658e-6 at 40 °C",
        gt=0, le=1e-2,
    )

    # ── Hazen–Williams ────────────────────────────────────────────────────────
    hw_C: Optional[float] = Field(
        default=None,
        description="Hazen–Williams roughness coefficient C (higher = smoother). Typical: PVC 150, new steel 120–140, cast iron 100–130, old/tuberculated 60–100",
        gt=0, le=200,
    )

    # ── Minor (local) losses ──────────────────────────────────────────────────
    minor_K: float = Field(
        default=0.0,
        description="Sum of minor-loss coefficients ΣK for fittings, entries, bends and valves on the delivery line; added as ΣK·V²/2g",
        ge=0, le=1000,
    )

    # ── Pump ──────────────────────────────────────────────────────────────────
    efficiency: float = Field(
        default=0.70,
        description="Pump efficiency η as a fraction (0–1). Default 0.70 is an ASSUMPTION — replace it with the manufacturer's efficiency at the duty flow; the shaft power scales as 1/η",
        gt=0, le=1,
    )
    rho: float = Field(
        default=1000.0,
        description="Fluid density ρ (kg/m³); water ≈ 1000",
        gt=0, le=100_000,
    )

    # ── NPSH ──────────────────────────────────────────────────────────────────
    NPSH_required: Optional[float] = Field(
        default=None,
        description="NPSH required NPSHr (m) — the pump manufacturer's figure at the duty flow. When supplied, NPSHa is checked against it; when omitted, no NPSH check is made",
        gt=0, le=100,
    )
    suction_static: float = Field(
        default=0.0,
        description="Static suction head (m): positive when the source surface is ABOVE the pump centreline (flooded suction), negative when the pump sits above the source (suction lift, e.g. −3 for a 3 m lift)",
        ge=-100, le=100,
    )
    h_f_suction: float = Field(
        default=0.0,
        description="Friction + minor loss in the suction line (m) — from a hyd.pipe_flow run on the suction pipe, or 0 when negligible. Give this OR upstream, not both",
        ge=0, le=1000,
    )
    upstream: UpstreamResult | None = Field(
        default=None,
        description="H6 — the suction-line head loss carried forward from hyd.pipe_flow (output_key 'hf', in m): it feeds the NPSHa check instead of being re-typed. Give this OR h_f_suction, not both",
    )
    p_atm_head: float = Field(
        default=10.33,
        description="Atmospheric pressure head (m of water); 10.33 m at sea level — reduce it for altitude",
        gt=0, le=20,
    )
    p_vap_head: float = Field(
        default=0.24,
        description="Vapour-pressure head of the fluid (m of water); 0.24 m for water at 20 °C",
        ge=0, le=20,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "PumpSizingInput":
        # H13 — the flow / length caps are in the canonical units.
        q_si = self.Q / 1000.0 if self.Q_unit == "L/s" else self.Q
        if q_si > 1_000_000:
            raise ValueError("the discharge is at most 1,000,000 m³/s")
        l_m = self.L / 1000.0 if self.L_unit == "mm" else self.L
        if l_m > 1_000_000:
            raise ValueError("the delivery-pipe length is at most 1,000,000 m (1,000,000,000 mm)")
        d_m = self.D / 1000.0 if self.D_unit == "mm" else self.D
        if d_m > 10:
            raise ValueError("the delivery-pipe diameter is at most 10 m (10,000 mm)")
        if self.method == "hazen_williams" and self.hw_C is None:
            raise ValueError("the Hazen–Williams method requires the roughness coefficient hw_C")
        # H6 — one suction-loss path: a direct h_f_suction or the
        # carried-forward pipe-flow result.
        if self.upstream is not None:
            if "h_f_suction" in self.model_fields_set:
                raise ValueError("give the suction loss h_f_suction OR the carried-forward result (upstream), not both")
            if self.upstream.output_key != "hf":
                raise ValueError(f"this module can only carry forward a pipe-flow 'hf' result, not '{self.upstream.output_key}'")
            if self.upstream.unit != "m":
                raise ValueError(f"the carried head loss must be in 'm', not '{self.upstream.unit}'")
        return self
