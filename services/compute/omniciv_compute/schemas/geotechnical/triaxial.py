"""Input schema for `geotech.triaxial` (consolidated-undrained, CU, with pore
pressure).

RAW bench measurements only — the operator supplies what is actually read at the
bench, and the engine derives every intermediate (area correction, deviator
stress, principal stresses, effective stresses) as worked steps:

  * once per test series: the specimen's initial diameter D₀ and length L₀, and
    the proving-ring calibration C (force per division);
  * per specimen at failure: the cell (confining) pressure σ₃, the proving-ring
    reading R, the axial deformation ΔL, and the pore-water pressure u.

All quantities are plain floats in fixed units (documented per field), matching
the other raw-lab modules (geotech.direct_shear, geotech.compaction): stresses
in kPa, lengths in mm, ring reading in divisions, calibration in N/division.
"""
from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class TriaxialSpecimen(BaseModel):
    """One consolidated specimen sheared to failure, as raw readings."""

    cell_pressure: float = Field(gt=0, description="Cell / confining pressure σ₃ (total), kPa")
    ring_reading: float = Field(ge=0, description="Proving-ring reading at failure R, divisions")
    axial_deformation: float = Field(ge=0, description="Axial deformation at failure ΔL, mm")
    pore_pressure: float = Field(description="Pore-water pressure at failure u, kPa")


class TriaxialInput(BaseModel):
    initial_diameter: float = Field(gt=0, description="Initial specimen diameter D₀, mm")
    initial_length: float = Field(gt=0, description="Initial specimen length (height) L₀, mm")
    proving_ring: float = Field(gt=0, description="Proving-ring calibration C, N per division")
    specimens: list[TriaxialSpecimen] = Field(
        min_length=2,
        description="At least two specimens are required to fit a failure envelope.",
    )

    @model_validator(mode="after")
    def _axial_strain_below_unity(self) -> "TriaxialInput":
        # The right-cylinder area correction A_c = A₀/(1 − ΔL/L₀) requires the
        # axial strain to stay below 1 (the specimen cannot shorten past its
        # own length), else the corrected area is undefined/negative.
        for i, s in enumerate(self.specimens):
            if s.axial_deformation >= self.initial_length:
                raise ValueError(
                    f"specimen {i + 1}: axial deformation ΔL ({s.axial_deformation} mm) must be "
                    f"less than the initial length L₀ ({self.initial_length} mm)"
                )
        return self
