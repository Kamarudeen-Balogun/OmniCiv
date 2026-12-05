"""Golden test for geotech.permeability (hydraulic conductivity).

Verifies the module: (a) is registered, (b) recovers k from a
constant-head test, (c) recovers k from a falling-head test, (d)
recovers the Hazen estimate, (e) REFUSES the Hazen estimate outside
its stated D10 range instead of extrapolating, (f) returns a Worked
Calculation trace, (g) is reproducible, (h) rejects invalid inputs.

Hand calculations
------------------
Constant head (V = 250 cm³, t = 60 s, L = 100 mm, A = 1000 mm²,
h = 500 mm):

    V = 250 cm³ = 250 000 mm³
    k = V·L/(A·h·t) = 250 000·100/(1000·500·60)
      = 25 000 000/30 000 000 = 0.8333 mm/s = 8.333e-4 m/s = 0.08333 cm/s

Falling head (a = 100 mm², A = 1000 mm², L = 100 mm, t = 300 s,
h1 = 800 mm, h2 = 400 mm):

    k = (a·L/(A·t))·ln(h1/h2) = (100·100/(1000·300))·ln 2
      = 0.033333·0.693147 = 0.023105 mm/s = 2.3105e-5 m/s

Hazen (D10 = 0.2 mm, C = 100):

    D10 = 0.02 cm;  k = 100·0.02² = 0.04 cm/s = 4.0e-4 m/s
"""
from __future__ import annotations

import math


from omniciv_compute.core import registry

# noqa: F401 — importing the module self-registers it (the domain
# __init__ import lines land with the wiring step; the test must pass
# before and after that step).
import omniciv_compute.modules.geotechnical.permeability  # noqa: F401

CONSTANT_HEAD = {
    "mode": "constant_head",
    "volume_cm3": 250.0,
    "time_s": 60.0,
    "length_mm": 100.0,
    "area_mm2": 1000.0,
    "head_mm": 500.0,
}

FALLING_HEAD = {
    "mode": "falling_head",
    "standpipe_area_mm2": 100.0,
    "area_mm2": 1000.0,
    "length_mm": 100.0,
    "time_s": 300.0,
    "h1_mm": 800.0,
    "h2_mm": 400.0,
}

HAZEN = {
    "mode": "hazen",
    "d10_mm": 0.2,
    "hazen_c": 100.0,
}


def _run(inputs):
    module = registry.get("geotech.permeability")
    assert module is not None, "geotech.permeability should be registered"
    return module.run(inputs, standard_citation="BS 1377-5")


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_constant_head_matches_hand_calc():
    out = _run(CONSTANT_HEAD)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["k"], 8.333e-4, rel_tol=1e-3)
    assert math.isclose(vals["k_cm_s"], 0.08333, rel_tol=1e-3)
    assert out["provenance"]["module_key"] == "geotech.permeability"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert len(out["steps"]) >= 2


def test_falling_head_matches_hand_calc():
    out = _run(FALLING_HEAD)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["k"], 2.3105e-5, rel_tol=1e-3)
    assert math.isclose(vals["k_cm_s"], 0.0023105, rel_tol=1e-3)


def test_hazen_matches_hand_calc():
    out = _run(HAZEN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["k"], 4.0e-4, rel_tol=1e-6)
    assert math.isclose(vals["k_cm_s"], 0.04, rel_tol=1e-6)
    assert any("ESTIMATE" in s.get("note", "") or "ESTIMATE" in s["substituted"] for s in out["steps"])


def test_material_bands_follow_das_2010_table_7_1():
    """Audit W7: the old bands were ~1 order out (clean gravel from 1e-3,
    everything down to 1e-5 called clean sand). The bands are now Das
    (2010) Table 7.1, typical values for saturated soils, in m/s: clean
    gravel ≥ 1e-2, coarse sand 1e-4–1e-2, fine sand 1e-5–1e-4, silty clay
    1e-7–1e-5, clay below 1e-7 (Das leaves 1e-8–1e-7 unlabelled; it falls
    under the clay band and the stated range shows it). The three goldens
    relabel: constant-head 8.333e-4 was "clean sand", now coarse sand;
    falling-head 2.3105e-5 was "clean sand", now fine sand; Hazen 4.0e-4
    was "clean sand", now coarse sand. Boundaries are probed with the
    constant-head test (k = 0.05/t m/s on the golden's geometry)."""
    for inputs, band, rng in (
        (CONSTANT_HEAD, "coarse sand", "1e-4 ≤ k < 1e-2 m/s"),
        (FALLING_HEAD, "fine sand", "1e-5 ≤ k < 1e-4 m/s"),
        (HAZEN, "coarse sand", "1e-4 ≤ k < 1e-2 m/s"),
    ):
        out = _run(inputs)
        assert out["status"] == "ok"
        step = next(s for s in out["steps"] if s["label"].startswith("Typical-material band"))
        assert band in step["substituted"] and rng in step["substituted"]
    for t, band, rng in (
        (5.0, "clean gravel", "k ≥ 1e-2 m/s"),
        (50.0, "coarse sand", "1e-4 ≤ k < 1e-2 m/s"),
        # Boundaries belong to the higher band (lower bound inclusive):
        # k = 1e-4 exactly is coarse sand, k = 1e-7 exactly is silty clay.
        (500.0, "coarse sand", "1e-4 ≤ k < 1e-2 m/s"),
        (5000.0, "fine sand", "1e-5 ≤ k < 1e-4 m/s"),
        (50000.0, "silty clay", "1e-7 ≤ k < 1e-5 m/s"),
        (500000.0, "silty clay", "1e-7 ≤ k < 1e-5 m/s"),
        (5000000.0, "clay", "k < 1e-7 m/s"),
    ):
        out = _run({**CONSTANT_HEAD, "time_s": t})
        assert out["status"] == "ok"
        step = next(s for s in out["steps"] if s["label"].startswith("Typical-material band"))
        assert band in step["substituted"] and rng in step["substituted"], (
            f"t = {t} s: expected {band} ({rng}), got {step['substituted']}"
        )


def test_hazen_refused_outside_d10_range():
    # D10 = 5.0 mm is outside the stated 0.1–3.0 mm range for clean sands.
    out = _run({**HAZEN, "d10_mm": 5.0})
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("Hazen" in lim for lim in out["limitations"])


def test_reproducible():
    first = _run(CONSTANT_HEAD)
    second = _run(CONSTANT_HEAD)
    assert first["provenance"]["input_hash"] == second["provenance"]["input_hash"]
    assert first["results"] == second["results"]


def test_validation_rejects_bad_inputs():
    module = registry.get("geotech.permeability")
    # Module.run returns a validation_error envelope (it does not raise).
    assert module.run({"mode": "constant_head", "volume_cm3": 250.0})["status"] == "validation_error"  # rest missing
    assert module.run({**FALLING_HEAD, "h2_mm": 800.0})["status"] == "validation_error"  # head must fall (h2 < h1)
    assert module.run({**CONSTANT_HEAD, "time_s": 0.0})["status"] == "validation_error"  # zero time


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_constant_head_carries_the_apparatus():
    out = _run(CONSTANT_HEAD)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "permeability_test"
    assert p["mode"] == "constant_head"
    assert p["length_mm"] == 100.0 and p["area_mm2"] == 1000.0
    assert math.isclose(p["diameter_mm"], 35.7, abs_tol=0.05)  # √(4·1000/π)
    assert p["head_mm"] == 500.0 and p["volume_cm3"] == 250.0
    assert math.isclose(p["k_ms"], 8.333e-4, rel_tol=1e-3)


def test_plot_falling_head_carries_the_standpipe():
    out = _run(FALLING_HEAD)
    p = out["plots"][0]
    assert p["kind"] == "permeability_test" and p["mode"] == "falling_head"
    assert p["h1_mm"] == 800.0 and p["h2_mm"] == 400.0
    assert math.isclose(p["standpipe_diameter_mm"], 11.3, abs_tol=0.05)  # √(4·100/π)
    assert math.isclose(p["k_ms"], 2.3105e-5, rel_tol=1e-3)


def test_plot_hazen_is_the_d10_scale_and_refused_hazen_has_none():
    out = _run(HAZEN)
    p = out["plots"][0]
    assert p["kind"] == "permeability_test" and p["mode"] == "hazen"
    assert p["d10_mm"] == 0.2 and p["hazen_c"] == 100.0
    assert math.isclose(p["k_ms"], 4.0e-4, rel_tol=1e-3)
    assert _run({**HAZEN, "d10_mm": 5.0})["plots"] == []  # refused: no results, no plot
