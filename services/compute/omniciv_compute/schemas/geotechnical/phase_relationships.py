"""Input schema for ``geotech.phase_relationships`` — porosity, degree of
saturation and unit weights from the mass–volume phase diagram
(Das, *Principles of Geotechnical Engineering*).

Scope (v0.1.0)
--------------
* ``void_ratio`` — void ratio e (volume of voids / volume of solids).
* ``water_content_pct`` — water content w in percent (mass of water /
  mass of solids × 100). The engine works with the fraction w/100.
* ``specific_gravity`` — specific gravity of the solids G_s.
* ``gamma_w`` — unit weight of water γ_w (kN/m³, default 9.81).

The four outputs follow from the phase diagram alone:

    n = e / (1 + e),   S_r = w·G_s / e,
    γ_d = G_s·γ_w / (1 + e),   γ = γ_d·(1 + w)

Left out and flagged: the saturated unit weight γ_sat is not a separate
output — the bulk unit weight γ at the given water content is reported
(at full saturation γ = γ_sat). The module does not check e and w
against a measured bulk density; S_r above 100% is reported as an
anomaly, because the voids cannot hold more water than their own volume.
"""
from __future__ import annotations

from pydantic import BaseModel, Field


class PhaseRelationshipsInput(BaseModel):
    void_ratio: float = Field(description="Void ratio e (volume of voids / volume of solids)", gt=0, le=10)
    water_content_pct: float = Field(description="Water content w (%) — mass of water / mass of solids × 100", ge=0, le=200)
    specific_gravity: float = Field(description="Specific gravity of the solids G_s", gt=0, le=10)
    gamma_w: float = Field(default=9.81, description="Unit weight of water γ_w (kN/m³)", gt=0, le=100)
