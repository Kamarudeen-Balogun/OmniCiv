"""Golden test for geotech.atterberg (raw-lab-data inputs).

Verifies the module: (a) is registered, (b) derives every water content from the
raw tin weighings the operator enters, (c) computes w_L / w_P / I_P and the
Casagrande classification close to a hand calculation, (d) returns a Worked
Calculation trace that starts from the balance readings, (e) is reproducible,
(f) rejects invalid inputs.

Each trial is entered as the three masses a bench actually records (empty tin,
tin + wet soil, tin + oven-dry soil). With m_c = 12 g and m_td = 32 g (so the
dry-soil mass is 20 g), the water content of each is hand-verifiable:

    w = (m_tw − m_td) / (m_td − m_c) × 100 = 5·(m_tw − 32)

giving LL waters 42/39/36/34 % at N = 15/20/28/33, which fit a flow line reading
w_L = 36.90 % at 25 blows; PL waters 22/23/21 % → w_P = 22.00 %, so I_P = 14.90 %
(above the A-line, w_L < 50 → CL), and w_n = 30.00 % → I_L = 0.54.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

INPUTS = {
    "liquid_limit_trials": [
        {"blows": 15, "tin_mass": 12, "tin_wet_mass": 40.40, "tin_dry_mass": 32},  # w = 42.00 %
        {"blows": 20, "tin_mass": 12, "tin_wet_mass": 39.80, "tin_dry_mass": 32},  # w = 39.00 %
        {"blows": 28, "tin_mass": 12, "tin_wet_mass": 39.20, "tin_dry_mass": 32},  # w = 36.00 %
        {"blows": 33, "tin_mass": 12, "tin_wet_mass": 38.80, "tin_dry_mass": 32},  # w = 34.00 %
    ],
    "plastic_limit_trials": [
        {"tin_mass": 12, "tin_wet_mass": 36.40, "tin_dry_mass": 32},  # w = 22.00 %
        {"tin_mass": 12, "tin_wet_mass": 36.60, "tin_dry_mass": 32},  # w = 23.00 %
        {"tin_mass": 12, "tin_wet_mass": 36.20, "tin_dry_mass": 32},  # w = 21.00 %
    ],
    "natural_water_specimen": {"tin_mass": 12, "tin_wet_mass": 38.00, "tin_dry_mass": 32},  # w_n = 30.00 %
}

# Hand calc from the derived waters (see module docstring):
#   w_L = 36.90 % (flow line at 25 blows);  w_P = mean(22,23,21) = 22.00 %
#   I_P = 36.90 − 22.00 = 14.90 %;  A-line 0.73(36.90−20)=12.34 → above → CL
#   I_L = (30 − 22.00)/14.90 = 0.54
EXPECTED_LL = 36.90
EXPECTED_PL = 22.00
EXPECTED_PI = 14.90
EXPECTED_LI = 0.54


def _result():
    module = registry.get("geotech.atterberg")
    assert module is not None, "geotech.atterberg should be registered"
    return module.run(INPUTS, standard_citation="BS 1377-2:1990, cl. 4 & 5")


def test_atterberg_values_match_hand_calc():
    out = _result()
    vals = {r["key"]: r["value"] for r in out["results"]}
    assert math.isclose(vals["LL"], EXPECTED_LL, abs_tol=0.05)
    assert math.isclose(vals["PL"], EXPECTED_PL, abs_tol=0.05)
    assert math.isclose(vals["PI"], EXPECTED_PI, abs_tol=0.05)
    assert math.isclose(vals["LI"], EXPECTED_LI, abs_tol=0.05)
    # USCS classification is categorical → carried as a parameter + on the plot.
    uscs = {p["symbol"]: p["value"] for p in out["parameters"]}["USCS"]
    assert uscs.startswith("CL")
    assert out["status"] == "ok"


def test_water_content_derived_from_raw_weighings():
    """The engine — not the operator — reduces the tin weighings to water content."""
    out = _result()
    # A derivation step cited to the gravimetric formula must precede the fit,
    # and its worked arithmetic must reproduce w = 42.00 % for the first trial:
    #   (40.4 − 32)/(32 − 12)·100 = 42.00.
    wc_steps = [s for s in out["steps"] if s.get("formula_id") == "water_content_gravimetric"]
    assert wc_steps, "must show a water-content derivation step"
    assert "= 42.00" in wc_steps[0]["substituted"]
    # Derived water contents are carried as derived parameters (not given).
    params = {p["symbol"]: p for p in out["parameters"]}
    assert params["w"]["role"] == "derived"
    assert params["m_{tw}"]["role"] == "given"


def test_worked_calculation_present():
    out = _result()
    assert len(out["steps"]) >= 6, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    # The plasticity chart carries both the flow curve and the (w_L, I_P) point.
    plot = out["plots"][0]
    assert plot["kind"] == "plasticity_chart"
    assert plot["classification"] == "CL"
    assert len(plot["flow"]["points"]) == 4


def test_reproducible():
    assert _result()["results"] == _result()["results"]


def test_rejects_invalid_inputs():
    module = registry.get("geotech.atterberg")
    bad = module.run({
        "liquid_limit_trials": [{"blows": 25, "tin_mass": 12, "tin_wet_mass": 40, "tin_dry_mass": 32}],
        "plastic_limit_trials": [{"tin_mass": 12, "tin_wet_mass": 36, "tin_dry_mass": 32}],
    })  # min_length=2 on LL trials → validation error
    assert bad["status"] == "validation_error"


def test_rejects_unphysical_weighings():
    module = registry.get("geotech.atterberg")
    # tin + wet < tin + dry is impossible (drying only removes water).
    bad = module.run({
        "liquid_limit_trials": [
            {"blows": 15, "tin_mass": 12, "tin_wet_mass": 30, "tin_dry_mass": 32},
            {"blows": 25, "tin_mass": 12, "tin_wet_mass": 39, "tin_dry_mass": 32},
        ],
        "plastic_limit_trials": [{"tin_mass": 12, "tin_wet_mass": 36, "tin_dry_mass": 32}],
    })
    assert bad["status"] == "validation_error"
