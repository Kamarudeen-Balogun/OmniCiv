"""Input schema for `geotech.consolidation` — one-dimensional primary
consolidation of a compressible clay layer (Terzaghi), for **any layer
configuration**, answering **whichever question is asked**: how much the layer
settles, how long that takes, how far it has gone at a given time, or the
coefficient of consolidation an oedometer test implies.

A saturated clay loaded by Δσ sheds pore water slowly; as the excess pore
pressure dissipates the effective stress rises from σ'₀ to σ'₀+Δσ and the layer
compresses.  The **magnitude** of that primary settlement follows the
one-dimensional compression law

    Sc = (H₀ / (1+e₀)) · Cc · log₁₀(σ'f / σ'₀)          (normally consolidated)

with a recompression branch (slope Cr) below the preconsolidation pressure σ'p
for an over-consolidated soil.  The **rate** follows Terzaghi's theory through
the dimensionless time factor Tv = cv·t/H_dr² and the average degree of
consolidation U(Tv).

Solve for
---------
* ``settlement`` — the primary consolidation settlement Sc (default).
* ``time``       — the time to reach a target average degree of consolidation U.
* ``degree``     — the average degree of consolidation U (and settlement so far)
                   at a given elapsed time.
* ``cv``         — the coefficient of consolidation back-calculated from an
                   oedometer log-time (t₅₀) or root-time (t₉₀) fitting point.

Method (settlement magnitude)
-----------------------------
* ``index`` — the e–log σ' compression indices Cc / Cr (default).  Handles the
  normally-consolidated, over-consolidated and load-crosses-σ'p cases.
* ``mv``    — the coefficient of volume compressibility: Sc = mv·Δσ·H₀.

Lengths in m, stresses in kPa, cv in m²/yr, time in years (oedometer time in
minutes, specimen height in mm).  A layer that is not actually loaded, or inputs
that cannot pose the chosen question, are rejected rather than guessed.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from omniciv_compute.schemas.shared_derivations import OverburdenInput


class ConsolidationInput(BaseModel):
    # ── Question & method ──────────────────────────────────────────────────────
    solve_for: Literal["settlement", "time", "degree", "cv"] = Field(
        default="settlement",
        description="settlement = magnitude Sc · time = t for a target U · degree = U at a given t · cv = back-calc from an oedometer test",
    )
    method: Literal["index", "mv"] = Field(
        default="index",
        description="Settlement magnitude from the e–log σ' indices Cc/Cr (index) or the volume-compressibility coefficient mv",
    )

    # ── Compressible layer & stress state ──────────────────────────────────────
    H0: Optional[float] = Field(
        default=None, description="Thickness of the compressible layer H₀ (m) — in the unit given by H0_unit (default m)", gt=0, le=200_000,
    )
    H0_unit: Literal["m", "mm"] = Field(
        default="m",
        description="H13 — the unit H0 is given in: 'm' (default) or 'mm' as the exam drawing states it. Converted explicitly in the steps, never silently assumed",
    )
    stress_unit: Literal["kPa", "MPa"] = Field(
        default="kPa",
        description="H13 — the unit sigma0, delta_sigma, sigma_f and sigma_p are given in: 'kPa' (default) or 'MPa' as the exam states them. Converted explicitly in the steps, never silently assumed",
    )
    e0: Optional[float] = Field(
        default=None, description="Initial (in-situ) void ratio e₀", gt=0, le=10,
    )
    sigma0: Optional[float] = Field(
        default=None, description="Initial effective vertical stress at mid-layer σ'₀ (kPa) — in the unit given by stress_unit (default kPa). Give this OR overburden, not both", gt=0, le=1_000_000_000,
    )
    overburden: OverburdenInput | None = Field(
        default=None, description="H7 — derive σ'₀ from the soil layers instead (thicknesses and unit weights, the form exams give; depth_m is the mid-layer depth). Give this OR sigma0, not both",
    )
    delta_sigma: Optional[float] = Field(
        default=None, description="Applied effective-stress increment Δσ (kPa) — in the unit given by stress_unit (default kPa); give this or σ'f", gt=0, le=1_000_000_000,
    )
    sigma_f: Optional[float] = Field(
        default=None, description="Final effective stress σ'f (kPa) — in the unit given by stress_unit (default kPa); alternative to Δσ", gt=0, le=1_000_000_000,
    )
    sigma_p: Optional[float] = Field(
        default=None,
        description="Preconsolidation pressure σ'p (kPa) — in the unit given by stress_unit (default kPa); omit or ≤ σ'₀ = normally consolidated, > σ'₀ = over-consolidated",
        gt=0, le=1_000_000_000,
    )

    # ── Compressibility: index method ──────────────────────────────────────────
    Cc: Optional[float] = Field(
        default=None, description="Compression index Cc (slope of the virgin e–log σ' line)", gt=0, le=5,
    )
    Cr: Optional[float] = Field(
        default=None,
        description="Recompression / swelling index Cr = Cs (slope below σ'p); defaults to Cc/10 for an over-consolidated soil if omitted",
        ge=0, le=5,
    )

    # ── Compressibility: mv method ─────────────────────────────────────────────
    mv: Optional[float] = Field(
        default=None,
        description="Coefficient of volume compressibility mv (m²/MN); Sc = mv·Δσ·H₀ (typical 0.05–2.0)",
        gt=0, le=100,
    )

    # ── Time rate (Terzaghi) ───────────────────────────────────────────────────
    cv: Optional[float] = Field(
        default=None, description="Coefficient of consolidation cv (m²/yr) — for time / degree", gt=0, le=100_000,
    )
    drainage: Literal["double", "single"] = Field(
        default="double",
        description="double = drained top and bottom (H_dr = H₀/2) · single = drained one face only (H_dr = H₀)",
    )
    time_t: Optional[float] = Field(
        default=None, description="Elapsed time t (yr) — for solve_for = degree", gt=0, le=100_000,
    )
    target_U: Optional[float] = Field(
        default=None, description="Target average degree of consolidation U (%) — for solve_for = time", gt=0, le=99.9,
    )

    # ── cv back-calculation from an oedometer test ─────────────────────────────
    spec_height: Optional[float] = Field(
        default=None, description="Oedometer specimen total height (mm) — in the unit given by spec_height_unit (default mm); for solve_for = cv", gt=0, le=200_000,
    )
    spec_height_unit: Literal["mm", "m"] = Field(
        default="mm",
        description="H13 — the unit spec_height is given in: 'mm' (default) or 'm' as the exam states it. Converted explicitly in the steps, never silently assumed",
    )
    spec_drainage: Literal["double", "single"] = Field(
        default="double", description="Drainage of the oedometer specimen (double for porous stones both faces)",
    )
    fit_U: Literal[50, 90] = Field(
        default=90, description="Degree of consolidation at the fitting time: 50 (Casagrande log-t₅₀) or 90 (Taylor root-t₉₀)",
    )
    fit_time: Optional[float] = Field(
        default=None, description="Time to reach fit_U in the oedometer test (min) — for solve_for = cv", gt=0, le=1_000_000,
    )

    @model_validator(mode="after")
    def _well_posed(self) -> "ConsolidationInput":
        # H13 — caps are on the canonical values: H₀ at most 200 m, the
        # stresses at most 1,000,000 kPa, the oedometer specimen at most
        # 200 mm.
        if self.H0 is not None:
            canon = self.H0 / 1000.0 if self.H0_unit == "mm" else self.H0
            if canon > 200:
                raise ValueError("the compressible layer thickness H₀ is at most 200 m (200,000 mm)")
        for name in ("sigma0", "delta_sigma", "sigma_f", "sigma_p"):
            v = getattr(self, name)
            if v is not None:
                canon = v * 1000.0 if self.stress_unit == "MPa" else v
                if canon > 1_000_000:
                    raise ValueError(f"{name} is at most 1,000,000 kPa (1000 MPa)")
        if self.spec_height is not None:
            canon = self.spec_height * 1000.0 if self.spec_height_unit == "m" else self.spec_height
            if canon > 200:
                raise ValueError("the oedometer specimen height is at most 200 mm (0.2 m)")
        need_final = self.delta_sigma is None and self.sigma_f is None
        if self.sigma0 is not None and self.overburden is not None:
            raise ValueError("give the initial effective stress σ'₀ OR derive it from the soil layers (overburden), not both")

        if self.solve_for in ("settlement", "time", "degree"):
            # time/degree only *need* settlement inputs when the user wants S too,
            # but they always need the layer thickness to form the drainage path.
            if self.H0 is None:
                raise ValueError("the compressible layer thickness H₀ is required")

        if self.solve_for == "settlement":
            if need_final:
                raise ValueError("give the loading as an increment Δσ or a final stress σ'f")
            if self.method == "index":
                if self.e0 is None or (self.sigma0 is None and self.overburden is None) or self.Cc is None:
                    raise ValueError("the index method needs e₀, σ'₀ (directly, or derived from the soil layers) and Cc")
            else:  # mv
                if self.mv is None:
                    raise ValueError("the mv method needs the coefficient of volume compressibility mv")
                if self.delta_sigma is None and self.sigma_f is None:
                    raise ValueError("the mv method needs the stress increment Δσ (or σ'f with σ'₀)")

        elif self.solve_for == "time":
            if self.cv is None:
                raise ValueError("solving for time needs the coefficient of consolidation cv")
            if self.target_U is None:
                raise ValueError("solving for time needs a target degree of consolidation U (%)")

        elif self.solve_for == "degree":
            if self.cv is None:
                raise ValueError("solving for degree needs the coefficient of consolidation cv")
            if self.time_t is None:
                raise ValueError("solving for degree needs the elapsed time t")

        elif self.solve_for == "cv":
            if self.spec_height is None or self.fit_time is None:
                raise ValueError("back-calculating cv needs the specimen height and the fitting time (t₅₀ or t₉₀)")

        # σ'p, when given for an OC calc, must sit above σ'₀ to mean anything.
        if self.sigma_p is not None and self.sigma0 is not None and self.sigma_p < self.sigma0 - 1e-9:
            # σ'p below σ'₀ is physically odd (the soil would be loaded past its
            # past maximum already); treat as normally consolidated but do not fail.
            pass
        return self
