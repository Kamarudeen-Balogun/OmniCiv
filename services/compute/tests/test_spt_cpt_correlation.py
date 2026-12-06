"""Golden test for geotech.spt_cpt_correlation (SPT corrections + CPT
interpretation).

Verifies the module: (a) is registered, (b) applies the Skempton (1986)
corrections and the Liao & Whitman (1986) overburden correction exactly
as hand-calculated, (c) recovers the Wolff (1989) friction angle
and the Skempton (1986) relative density, (d) interprets CPT soundings
(Robertson & Campanella 1983, su = (qt − σv)/Nk, Robertson 1990 Ic),
(e) REFUSES the empirical correlations outside their stated ranges
instead of extrapolating, (f) returns a Worked Calculation trace,
(g) is reproducible, (h) rejects invalid inputs.

Hand calculations
------------------
SPT golden 1 — clean corrections (N = 20, σ′_v = 100 kPa, ER = 60 %,
rod 12 m, liners, borehole 100 mm):

    CE = 60/60 = 1.00;  CR = 1.00 (rod > 10 m);  CS = 1.00;  CB = 1.00
    Cn = √(100/100) = 1.0000
    N60 = 20·1·1·1·1 = 20.00;  (N1)60 = 20.00·1.00 = 20.00
    φ′ = 27.1 + 0.3·20 − 0.00054·20² = 27.1 + 6 − 0.216 = 32.884 ≈ 32.9°
    Dr = √(20/60) = 0.5774 = 57.7 %

SPT golden 2 — every correction active (N = 25, σ′_v = 200 kPa, ER = 55 %,
rod 5 m, NO liners, borehole 150 mm):

    CE = 55/60 = 0.91667;  CR = 0.85 (rod 4–6 m);  CS = 1.20;  CB = 1.05
    Cn = √(100/200) = 0.70711
    N60 = 25·0.91667·0.85·1.20·1.05 = 24.54
    (N1)60 = 24.54·0.70711 = 17.36
    φ′ = 27.1 + 0.3·17.36 − 0.00054·17.36² = 27.1 + 5.207 − 0.163 = 32.14 ≈ 32.1°
    Dr = √(17.36/60) = 0.5378 = 53.8 %

CPT sand golden (qc = 8000 kPa, σv = 150 kPa, σ′_v = 100 kPa, fs = 80 kPa):

    qt = qc = 8000 kPa (no u2 supplied);  qt/σ′_v = 80
    φ′ = arctan[0.1 + 0.38·log10(80)] = arctan(0.8232) ≈ 39.5°
    Qt = (8000 − 150)/100 = 78.5;  Fr = 80/(8000 − 150)·100 = 1.019 %
    Ic = √((3.47 − log10 78.5)² + (log10 1.019 + 1.22)²)
       = √(1.5751² + 1.2282²) = √3.9896 ≈ 2.00 → "Sand" zone

CPT clay golden (qc = 1200 kPa, σv = 150 kPa, σ′_v = 100 kPa, Nk = 15):

    su = (1200 − 150)/15 = 1050/15 = 70.0 kPa
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core import registry

# noqa: F401 — importing the module self-registers it (the domain
# __init__ import lines land with the wiring step; the test must pass
# before and after that step).
import omniciv_compute.modules.geotechnical.spt_cpt_correlation  # noqa: F401

SPT_GOLDEN_1 = {
    "mode": "spt",
    "N": 20.0,
    "sigma_v_eff": 100.0,
    "energy_ratio": 60.0,
    "rod_length": 12.0,
    "sampler_liners": True,
    "borehole_diameter": 100.0,
}

SPT_GOLDEN_2 = {
    "mode": "spt",
    "N": 25.0,
    "sigma_v_eff": 200.0,
    "energy_ratio": 55.0,
    "rod_length": 5.0,
    "sampler_liners": False,
    "borehole_diameter": 150.0,
}

CPT_SAND = {
    "mode": "cpt",
    "qc": 8000.0,
    "sigma_v": 150.0,
    "sigma_v_eff": 100.0,
    "soil": "sand",
    "fs": 80.0,
}

CPT_CLAY = {
    "mode": "cpt",
    "qc": 1200.0,
    "sigma_v": 150.0,
    "sigma_v_eff": 100.0,
    "soil": "clay",
    "cone_factor": 15.0,
}


def _run(inputs):
    module = registry.get("geotech.spt_cpt_correlation")
    assert module is not None, "geotech.spt_cpt_correlation should be registered"
    return module.run(inputs, standard_citation="BS EN ISO 22476-3")


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_spt_golden_1_clean_corrections():
    out = _run(SPT_GOLDEN_1)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["N60"], 20.00, abs_tol=0.01)
    assert math.isclose(vals["N1_60"], 20.00, abs_tol=0.01)
    assert math.isclose(vals["phi"], 32.9, abs_tol=0.05)
    assert math.isclose(vals["Dr"], 57.7, abs_tol=0.1)
    assert out["provenance"]["module_key"] == "geotech.spt_cpt_correlation"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert len(out["steps"]) >= 6


def test_spt_golden_2_every_correction_active():
    out = _run(SPT_GOLDEN_2)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["N60"], 24.54, abs_tol=0.02)
    assert math.isclose(vals["N1_60"], 17.36, abs_tol=0.02)
    assert math.isclose(vals["phi"], 32.1, abs_tol=0.1)
    assert math.isclose(vals["Dr"], 53.8, abs_tol=0.1)


def test_spt_overburden_cap_cn_max_2():
    # σ′_v = 20 kPa → Cn_raw = √5 = 2.236, capped at 2.0: (N1)60 = 10·2 = 20.
    out = _run({**SPT_GOLDEN_1, "N": 10.0, "sigma_v_eff": 20.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["N1_60"], 20.00, abs_tol=0.01)


def test_spt_phi_refused_outside_range():
    # (N1)60 = 60: φ′ (range 4–50) is withheld, Dr (range ≤ 60) is kept,
    # the corrections are still returned, and the run is an anomaly.
    out = _run({**SPT_GOLDEN_1, "N": 60.0})
    assert out["status"] == "anomaly"
    vals = _vals(out)
    assert math.isclose(vals["N1_60"], 60.00, abs_tol=0.01)
    assert "phi" not in vals
    assert math.isclose(vals["Dr"], 100.0, abs_tol=0.1)
    assert any("Wolff" in lim for lim in out["limitations"])
    assert any(c["name"] == "phi_correlation_range" and not c["passed"] for c in out["checks"])


def test_cpt_sand_phi_and_ic():
    out = _run(CPT_SAND)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["qt"], 8000.0, abs_tol=0.1)
    assert math.isclose(vals["phi"], 39.5, abs_tol=0.1)
    assert math.isclose(vals["Ic"], 2.00, abs_tol=0.02)
    assert any("Sand" in p["name"] for p in out["parameters"] if p["symbol"] == "I_c")


def test_cpt_clay_su():
    out = _run(CPT_CLAY)
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["su"], 70.0, abs_tol=0.05)


def test_cpt_u2_corrects_qt():
    # u2 = 50 kPa, a = 0.8 → qt = 1200 + 50·0.2 = 1210; su = (1210−150)/15 = 70.67.
    out = _run({**CPT_CLAY, "u2": 50.0, "area_ratio": 0.8})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["qt"], 1210.0, abs_tol=0.1)
    assert math.isclose(vals["su"], 70.67, abs_tol=0.05)


def test_cpt_phi_refused_outside_range():
    # qt/σ′_v = 5 < 10: the Robertson & Campanella correlation is refused.
    out = _run({**CPT_SAND, "qc": 500.0, "fs": None})
    assert out["status"] == "anomaly"
    assert "phi" not in _vals(out)
    assert math.isclose(_vals(out)["qt"], 500.0, abs_tol=0.1)


def test_reproducible():
    first = _run(SPT_GOLDEN_1)
    second = _run(SPT_GOLDEN_1)
    assert first["provenance"]["input_hash"] == second["provenance"]["input_hash"]
    assert first["results"] == second["results"]


def test_validation_rejects_bad_inputs():
    module = registry.get("geotech.spt_cpt_correlation")
    # Module.run returns a validation_error envelope (it does not raise).
    assert module.run({"mode": "spt", "N": 20.0})["status"] == "validation_error"  # σ′_v missing
    assert module.run({**CPT_CLAY, "soil": None})["status"] == "validation_error"  # soil missing
    assert module.run({**CPT_CLAY, "sigma_v_eff": 200.0})["status"] == "validation_error"  # σ′_v > σv
    assert module.run({**SPT_GOLDEN_1, "N": -5.0})["status"] == "validation_error"  # negative blow count


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_spt_is_the_correction_chain():
    out = _run(SPT_GOLDEN_1)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "spt_cpt" and p["mode"] == "spt"
    assert p["N"] == 20.0 and p["N60"] == 20.0 and p["N1_60"] == 20.0
    assert p["CE"] == 1.0 and p["CR"] == 1.0 and p["CS"] == 1.0 and p["CB"] == 1.0
    assert p["Cn"] == 1.0 and p["phi"] == 32.9 and p["Dr"] == 57.7


def test_plot_cpt_sand_carries_the_sbt_point():
    out = _run(CPT_SAND)
    p = out["plots"][0]
    assert p["kind"] == "spt_cpt" and p["mode"] == "cpt" and p["soil"] == "sand"
    assert p["qt"] == 8000.0 and p["sigma_v"] == 150.0 and p["sigma_v_eff"] == 100.0
    assert p["fs"] == 80.0 and p["phi"] == 39.5
    assert p["Qt"] == 78.5 and p["Fr"] == 1.02 and p["Ic"] == 2.0
    assert p["zone"].startswith("Sand")


def test_plot_cpt_clay_carries_su_and_no_sbt_point():
    out = _run(CPT_CLAY)
    p = out["plots"][0]
    assert p["qt"] == 1200.0 and p["su"] == 70.0
    assert p["Ic"] is None and p["Qt"] is None and p["zone"] is None
