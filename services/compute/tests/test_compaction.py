"""Golden test for geotech.compaction (Proctor).

Verifies the module: (a) is registered, (b) DERIVES bulk density and water
content from raw bench weighings (nothing is pre-computed), (c) recovers OMC /
MDD and the degree of saturation close to a hand calculation, (d) returns a
Worked Calculation trace, (e) is reproducible, (f) rejects invalid inputs.

Raw inputs (1 L mould, m₁ = 1875 g, V = 1000 cm³; moisture tins tare 20 g with
50 g dry soil each) are chosen so the reduction is checkable by hand:

    trial 1: ρ = (3845−1875)/1000 = 1.9700; w = (74−70)/(70−20)·100 = 8.00 %
    → ρd = 1.9700/1.08 = 1.8241 Mg/m³

The five derived (w, ρd) points sit on a near-symmetric parabola peaking at
w_opt ≈ 12.00 %, ρd,max ≈ 1.920 Mg/m³; e = 2.65/1.92 − 1 = 0.380, so
S = 12·2.65/(100·0.380) = 83.6 %.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

# Raw weighings: (mould+soil g, tin g, tin+wet g, tin+dry g). The mould mass and
# volume are constant (one mould, reused). Tins hold 50 g dry soil (tare 20 g),
# so w = (m_tw − m_td)/50·100 lands on 8, 10, 12, 14, 16 %.
INPUTS = {
    "mould_mass": 1875.0,
    "mould_volume": 1000.0,
    "trials": [
        {"mould_soil_mass": 3845.0, "tin_mass": 20.0, "tin_wet_mass": 74.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 3961.0, "tin_mass": 20.0, "tin_wet_mass": 75.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 4025.0, "tin_mass": 20.0, "tin_wet_mass": 76.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 4036.0, "tin_mass": 20.0, "tin_wet_mass": 77.0, "tin_dry_mass": 70.0},
        {"mould_soil_mass": 3991.0, "tin_mass": 20.0, "tin_wet_mass": 78.0, "tin_dry_mass": 70.0},
    ],
    "specific_gravity": 2.65,
    "water_density": 1.0,
}

EXPECTED_OMC = 12.00
EXPECTED_MDD = 1.920
EXPECTED_S = 83.6

# Derived water contents (%) and bulk densities (Mg/m³), checkable by hand.
EXPECTED_WATER = [8.0, 10.0, 12.0, 14.0, 16.0]
EXPECTED_BULK = [1.9700, 2.0860, 2.1500, 2.1610, 2.1160]


def _result():
    module = registry.get("geotech.compaction")
    assert module is not None, "geotech.compaction should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-4:1990, cl. 3")


def test_compaction_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["OMC"], EXPECTED_OMC, abs_tol=0.05)
    assert math.isclose(vals["MDD"], EXPECTED_MDD, abs_tol=0.003)
    assert math.isclose(vals["S_opt"], EXPECTED_S, abs_tol=0.3)
    assert out["status"] == "ok"


def test_derives_intermediates_from_raw_masses():
    """Water content and bulk density are computed by the engine, not supplied."""
    out = _result()
    pts = out["plots"][0]["points"]
    waters = [round(p["water"], 2) for p in pts]
    assert waters == EXPECTED_WATER
    # First point: ρ = 1.9700, ρd = 1.9700/1.08 = 1.8241 Mg/m³.
    assert math.isclose(pts[0]["dry_density"], 1.8241, abs_tol=0.001)
    # The derivation steps for bulk density and water content are both present.
    formula_ids = {s.get("formula_id") for s in out["steps"]}
    assert "bulk_density_mould" in formula_ids
    assert "water_content_gravimetric" in formula_ids
    # Water content is reported as a DERIVED parameter (not a given one).
    w_param = next(p for p in out["parameters"] if p["symbol"] == "w")
    assert w_param["role"] == "derived"
    # Bulk density is likewise derived from the mould weighings.
    rho_param = next(p for p in out["parameters"] if p["symbol"] == "\\rho")
    assert rho_param["role"] == "derived"
    assert rho_param["value"] == ", ".join(f"{x:.4f}" for x in EXPECTED_BULK)


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 8, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    plot = out["plots"][0]
    assert plot["kind"] == "compaction_curve"
    assert len(plot["points"]) == 5
    assert plot["fit"]["a"] < 0.0  # concave-down parabola
    assert math.isclose(plot["peak"]["omc"], EXPECTED_OMC, abs_tol=0.05)
    assert plot["zav"]["gs"] == 2.65


def test_mdd_below_zero_air_voids():
    """The fitted peak must sit below the zero-air-voids ceiling (physical)."""
    out = _result()
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["mdd_below_zav"] is True
    assert checks["curve_concave_down"] is True
    assert checks["omc_within_trials"] is True
    assert checks["water_content_positive"] is True


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("geotech.compaction")
    # Fewer than three points → validation error (min_length=3).
    bad = module.run(
        {
            "mould_mass": 1875.0,
            "trials": [
                {"mould_soil_mass": 3845.0, "tin_mass": 20.0, "tin_wet_mass": 74.0, "tin_dry_mass": 70.0},
                {"mould_soil_mass": 3961.0, "tin_mass": 20.0, "tin_wet_mass": 75.0, "tin_dry_mass": 70.0},
            ],
        }
    )
    assert bad["status"] == "validation_error"


def test_rejects_unphysical_tin_order():
    """tin + wet < tin + dry is impossible (drying only removes water)."""
    module = registry.get("geotech.compaction")
    bad = module.run(
        {
            "mould_mass": 1875.0,
            "trials": [
                {"mould_soil_mass": 3845.0, "tin_mass": 20.0, "tin_wet_mass": 68.0, "tin_dry_mass": 70.0},
                {"mould_soil_mass": 3961.0, "tin_mass": 20.0, "tin_wet_mass": 75.0, "tin_dry_mass": 70.0},
                {"mould_soil_mass": 4025.0, "tin_mass": 20.0, "tin_wet_mass": 76.0, "tin_dry_mass": 70.0},
            ],
        }
    )
    assert bad["status"] == "validation_error"
