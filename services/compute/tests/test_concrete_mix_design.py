"""Golden tests for mat.concrete_mix_design (ACI 211.1 absolute-volume).

Hand calculation — f'_c = 30 MPa, s = 4 MPa, w/c = 0.50, water 185 kg/m³,
air 2%, SG cement 3.15 / fine 2.65 / coarse 2.70, fine fraction 0.40:
* f_cr = max(30 + 1.34·4, 30 + 2.33·4 − 3.45) = max(35.36, 35.87) = 35.87 MPa
* cement C = 185 / 0.50 = 370.0 kg/m³
* V_cement = 370 / 3150 = 0.11746 m³; V_water = 0.185 m³; V_air = 0.020 m³
* V_agg = 1 − 0.11746 − 0.185 − 0.020 = 0.67754 m³
* fine: V = 0.40 × 0.67754 = 0.27102 m³ → 0.27102 × 2650 = 718.2 kg/m³
* coarse: V = 0.60 × 0.67754 = 0.40652 m³ → 0.40652 × 2700 = 1097.6 kg/m³
* total mass = 185 + 370 + 718.2 + 1097.6 = 2370.8 kg/m³;
  ratio 1 : 1.94 : 2.97 (cement : fine : coarse, by mass);
  volumes sum to 1.000 m³.
"""
from __future__ import annotations

import math

from omniciv_compute.modules.materials import concrete_mix_design  # noqa: F401  self-registers
from omniciv_compute.core import registry

GOLDEN = {
    "fck": 30.0,
    "std_dev": 4.0,
    "wc_ratio": 0.50,
    "water_kg_m3": 185.0,
    "air_pct": 2.0,
    "sg_cement": 3.15,
    "sg_fine": 2.65,
    "sg_coarse": 2.70,
    "fine_fraction": 0.40,
}


def _result(inputs, citation="ACI 211.1"):
    module = registry.get("mat.concrete_mix_design")
    assert module is not None, "mat.concrete_mix_design should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_golden_matches_hand_calc():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["f_cr"], 35.87, abs_tol=0.01)
    assert math.isclose(vals["cement_kg_m3"], 370.0, abs_tol=0.1)
    assert math.isclose(vals["water_kg_m3"], 185.0, abs_tol=0.1)
    assert math.isclose(vals["fine_kg_m3"], 718.2, abs_tol=0.5)
    assert math.isclose(vals["coarse_kg_m3"], 1097.6, abs_tol=0.5)
    assert math.isclose(vals["total_mass_kg_m3"], 2370.8, abs_tol=0.5)
    assert [r["key"] for r in out["results"]] == registry.get("mat.concrete_mix_design").output_keys
    # The yield step shows the volumes summing to exactly 1 m³.
    assert any("1" in s["substituted"] and "m³" in s["substituted"] for s in out["steps"])
    # The w/c tables are explicitly left out, not silently used.
    assert any("Tables 6.3.3" in lim for lim in out["limitations"])


def test_target_mean_is_the_larger_branch():
    # s = 10 MPa: 30 + 13.4 = 43.40 vs 30 + 23.3 − 3.45 = 49.85 → 49.85 governs.
    out = _result({**GOLDEN, "std_dev": 10.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["f_cr"], 49.85, abs_tol=0.01)


def test_no_room_for_aggregate_is_anomaly_not_a_mix():
    # Water 300 kg/m³ at w/c 0.12 with 5% air: cement 2500 kg/m³ fills
    # 0.794 m³, water 0.300 m³, air 0.050 m³ — 1.144 m³ before any aggregate.
    out = _result({**GOLDEN, "wc_ratio": 0.12, "water_kg_m3": 300.0, "air_pct": 5.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("no volume is left for aggregate" in lim for lim in out["limitations"])


def test_invalid_inputs_are_refused():
    module = registry.get("mat.concrete_mix_design")
    bad = module.run({**GOLDEN, "wc_ratio": 0.0})
    assert bad["status"] == "validation_error"
    bad2 = module.run({**GOLDEN, "fine_fraction": 1.0})
    assert bad2["status"] == "validation_error"


def test_plot_mass_and_volume_stacks():
    out = _result(GOLDEN)
    assert out["status"] == "ok"
    (plot,) = out["plots"]
    assert plot["kind"] == "mix_proportions"
    assert plot["masses"] == {"cement": 370.0, "water": 185.0, "fine": 718.2, "coarse": 1097.6}
    assert math.isclose(sum(plot["volumes"].values()), 1.0, abs_tol=0.001)
    assert math.isclose(plot["volumes"]["cement"], 0.11746, abs_tol=0.00001)
    assert math.isclose(plot["volumes"]["fine"], 0.27102, abs_tol=0.00001)
    assert math.isclose(plot["total_mass"], 2370.8, abs_tol=0.5)
    assert plot["ratio_fine"] == 1.94 and plot["ratio_coarse"] == 2.97
