"""Input schema for `geotech.spt_cpt_correlation` — SPT blow-count corrections
and CPT interpretation, for **in-situ** ground investigation.

Scope (v0.1.0)
--------------
Two modes, one module (the two planned catalog entries "SPT corrections &
correlations" and "CPT/CPTu interpretation" are the same field visit — a
borehole log and a cone sounding of the same ground):

* ``spt`` — raw SPT blow count ``N`` (blows per 300 mm) corrected to
  ``N60`` and to the overburden-normalised ``(N1)60``:
  ``(N1)60 = N · CE · CR · CS · CB · Cn``. The correction factors are the
  Skempton (1986) values, stated in the steps with their source:
  energy ``CE = ER/60``; rod length ``CR`` (0.75 below 3 m, 0.80 at
  3–4 m, 0.85 at 4–6 m, 0.95 at 6–10 m, 1.00 above 10 m); sampler
  ``CS`` (1.00 with liners, 1.20 without); borehole diameter ``CB``
  (1.00 at 65–115 mm, 1.05 at 150 mm, 1.15 at 200 mm); overburden
  ``Cn = sqrt(pa/σ′_v)`` with pa = 100 kPa (Liao & Whitman 1986), capped
  at 2.0.
* ``cpt`` — cone resistance ``qc`` (with optional pore pressure ``u2``
  and cone area ratio ``a`` giving the corrected total resistance
  ``qt = qc + u2·(1 − a)``) reduced to strength: friction angle in sand
  by Robertson & Campanella (1983), undrained shear strength in clay
  by ``su = (qc − σv)/Nk`` with the cone factor ``Nk`` supplied
  (default 15, the usual 10–20 range). With sleeve friction ``fs``
  supplied, the soil behaviour type index ``Ic`` (Robertson 1990) and
  its behaviour-type zone are also reported.

Empirical correlations are labelled EMPIRICAL in the steps, with the
named source and the stated applicable range. Outside that range the
correlation is NOT extrapolated: the measured corrections are still
returned, but the correlation result is withheld and the run reports
``anomaly`` with the reason stated.

Standards (test procedure only — the correlations themselves are
empirical, not code clauses): ``BS`` = BS EN ISO 22476-3 (SPT) /
BS EN ISO 22476-1 (CPT); ``ASTM`` = ASTM D1586 (SPT) / ASTM D5778
(CPT). The default is BS, the Nigerian-practice standard.

Stresses are in kPa, lengths in metres (SPT rod) or millimetres
(borehole diameter), qc/fs/su in kPa, angles in degrees.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.schemas.shared_derivations import OverburdenInput


class SptCptCorrelationInput(BaseModel):
    mode: Literal["spt", "cpt"] = Field(
        default="spt",
        description="spt = correct a raw SPT blow count to N60 and (N1)60 and correlate to friction angle / relative density; cpt = interpret a cone sounding (qc, optional fs/u2) as friction angle (sand) or undrained shear strength (clay), with the Robertson soil behaviour type index when fs is given",
    )
    standard: Literal["BS", "ASTM"] = Field(
        default="BS",
        description="Test standard: BS = BS EN ISO 22476-3 (SPT) / BS EN ISO 22476-1 (CPT); ASTM = ASTM D1586 (SPT) / ASTM D5778 (CPT)",
    )

    # ── SPT ─────────────────────────────────────────────────────────────────
    N: Optional[float] = Field(
        default=None,
        description="Raw SPT blow count N (blows per 300 mm of penetration) — spt mode only",
        gt=0, le=100,
    )
    sigma_v_eff: Optional[float] = Field(
        default=None,
        description="Effective vertical stress σ′_v at the test depth (kPa) — in the unit given by stress_unit (default kPa); overburden correction for SPT, normalising stress for CPT",
        gt=0, le=100_000_000,
    )
    energy_ratio: float = Field(
        default=60.0,
        description="Hammer energy ratio ER (%) — the delivered energy as a percentage of the theoretical free-fall energy; CE = ER/60",
        gt=0, le=100,
    )
    rod_length: float = Field(
        default=10.0,
        description="Drill-rod length from the anvil to the sampler (m) — in the unit given by rod_length_unit (default m); sets the Skempton (1986) rod-length correction CR",
        gt=0, le=100_000,
    )
    rod_length_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit rod_length is given in: 'm' (default) or 'mm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    sampler_liners: bool = Field(
        default=True,
        description="True when the split-spoon sampler was used with its liners in place (CS = 1.00); False without liners (CS = 1.20, Skempton 1986)",
    )
    borehole_diameter: float = Field(
        default=100.0,
        description="Borehole diameter (mm) — in the unit given by borehole_diameter_unit (default mm); sets the Skempton (1986) borehole-diameter correction CB",
        gt=0, le=300_000,
    )
    borehole_diameter_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit borehole_diameter is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    stress_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit sigma_v_eff, sigma_v, qc, fs and u2 are given in: 'kPa' (default) or 'MPa' as the exam states them. Overburden-derived stresses are already kPa. Converted explicitly in the steps, never silently assumed",
    )

    # ── CPT ─────────────────────────────────────────────────────────────────
    qc: Optional[float] = Field(
        default=None,
        description="Measured cone resistance qc (kPa) — in the unit given by stress_unit (default kPa); cpt mode only",
        gt=0, le=1_000_000_000,
    )
    sigma_v: Optional[float] = Field(
        default=None,
        description="Total vertical stress σv at the test depth (kPa) — in the unit given by stress_unit (default kPa); cpt mode only",
        gt=0, le=100_000_000,
    )
    soil: Optional[Literal["sand", "clay"]] = Field(
        default=None,
        description="Soil type at the test depth: sand → Robertson & Campanella friction angle; clay → su = (qc − σv)/Nk — cpt mode only",
    )
    cone_factor: float = Field(
        default=15.0,
        description="Cone factor Nk for the clay su correlation (usual range 10–20; default 15) — cpt mode, clay only",
        gt=0, le=100,
    )
    fs: Optional[float] = Field(
        default=None,
        description="Sleeve friction fs (kPa) — in the unit given by stress_unit (default kPa); optional; with fs the Robertson (1990) soil behaviour type index Ic and zone are reported",
        gt=0, le=100_000_000,
    )
    u2: Optional[float] = Field(
        default=None,
        description="Pore pressure measured behind the cone u2 (kPa) — in the unit given by stress_unit (default kPa); optional; with u2 the corrected total cone resistance qt = qc + u2·(1 − a) is used",
        gt=0, le=100_000_000,
    )
    area_ratio: float = Field(
        default=0.8,
        description="Cone area ratio a (dimensionless, typically 0.6–0.9) — used only when u2 is supplied",
        gt=0, le=1,
    )

    # ── Overburden (H7) ───────────────────────────────────────────────────────
    overburden: OverburdenInput | None = Field(
        default=None,
        description="H7 — derive the stresses at the test depth from the soil layers instead (thicknesses and unit weights, the form exams give; depth_m is the test depth). spt mode takes σ′_v from it; cpt mode takes σv and σ′_v. Give this OR the direct stresses, not both",
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "SptCptCorrelationInput":
        # H13 — caps are on the canonical values: rod length at most 100 m,
        # borehole diameter at most 300 mm, σ′_v/σv/fs/u2 at most 100,000 kPa,
        # qc at most 1,000,000 kPa.
        canon_rod = self.rod_length / 1000.0 if self.rod_length_unit == "mm" else self.rod_length
        if canon_rod > 100:
            raise ValueError("the drill-rod length is at most 100 m (100,000 mm)")
        canon_bore = self.borehole_diameter * 1000.0 if self.borehole_diameter_unit == "m" else self.borehole_diameter
        if canon_bore > 300:
            raise ValueError("the borehole diameter is at most 300 mm (0.3 m)")
        for name, cap in (("sigma_v_eff", 100_000), ("sigma_v", 100_000), ("fs", 100_000), ("u2", 100_000), ("qc", 1_000_000)):
            v = getattr(self, name)
            if v is not None:
                canon = v * 1000.0 if self.stress_unit == "MPa" else v
                if canon > cap:
                    raise ValueError(f"{name} is at most {cap:,} kPa")
        if self.overburden is not None and (self.sigma_v_eff is not None or self.sigma_v is not None):
            raise ValueError("give the stresses at the test depth directly OR derive them from the soil layers (overburden), not both")
        if self.mode == "spt":
            if self.N is None:
                raise ValueError("spt mode requires the raw blow count N (blows per 300 mm)")
            if self.sigma_v_eff is None and self.overburden is None:
                raise ValueError("spt mode requires the effective vertical stress σ′_v at the test depth (kPa), directly or derived from the soil layers")
            if self.qc is not None or self.sigma_v is not None:
                raise ValueError("spt mode does not take CPT inputs (qc, σv) — use mode='cpt'")
        else:  # cpt
            if self.qc is None:
                raise ValueError("cpt mode requires the cone resistance qc (kPa)")
            if self.sigma_v is None and self.overburden is None:
                raise ValueError("cpt mode requires the total vertical stress σv at the test depth (kPa), directly or derived from the soil layers")
            if self.sigma_v_eff is None and self.overburden is None:
                raise ValueError("cpt mode requires the effective vertical stress σ′_v at the test depth (kPa), directly or derived from the soil layers")
            if self.soil is None:
                raise ValueError("cpt mode requires the soil type ('sand' or 'clay') at the test depth")
            if self.sigma_v_eff is not None and self.sigma_v is not None and self.sigma_v_eff > self.sigma_v:
                raise ValueError("effective stress σ′_v cannot exceed total stress σv")
            if self.N is not None:
                raise ValueError("cpt mode does not take the SPT blow count N — use mode='spt'")
        return self
