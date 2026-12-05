"""Golden test for geotech.cbr (California Bearing Ratio).

Verifies the module: (a) is registered, (b) computes CBR at 2.5 mm
and 5.0 mm against the standard loads for the test standard — BS 1377-4
13.2 kN / 20.0 kN by default, ASTM D1883 13.34 kN / 20.02 kN (audit W5:
the old code used the IS 2720 values, 13.44/20.16 kN, for both),
(c) applies the repeat rule — the 2.5 mm value governs unless a
higher 5.0 mm value is confirmed by a repeat, (d) reports the
resilient modulus Mr = 10 × CBR only for CBR ≤ 10, (e) REFUSES the
higher 5.0 mm value without a confirmed repeat (anomaly, 2.5 mm
value still returned), (f) returns a Worked Calculation trace,
(g) is reproducible, (h) rejects invalid inputs.

Hand calculations
------------------
Main golden (P2.5 = 1.0 kN, P5.0 = 1.4 kN):

    CBR_2.5 = 1.0/13.2·100 = 7.58 %
    CBR_5.0 = 1.4/20.0·100 = 7.00 %
    5.0 mm value is not higher → governing CBR = 7.58 % (fair subgrade)
    Mr = 10·7.58 = 75.8 MPa (CBR ≤ 10, so the correlation applies)

Repeat-confirmed golden (P2.5 = 3.0 kN, P5.0 = 5.0 kN):

    CBR_2.5 = 3.0/13.2·100 = 22.73 %
    CBR_5.0 = 5.0/20.0·100 = 25.00 %
    5.0 mm value is higher AND the repeat confirmed it
    → governing CBR = 25.00 % (excellent subgrade); Mr withheld (CBR > 10)
"""
from __future__ import annotations

import math


from omniciv_compute.core import registry

# noqa: F401 — importing the module self-registers it (the domain
# __init__ import lines land with the wiring step; the test must pass
# before and after that step).
import omniciv_compute.modules.geotechnical.cbr  # noqa: F401

MAIN = {
    "load_2_5": 1.0,
    "load_5_0": 1.4,
}

REPEAT_CONFIRMED = {
    "load_2_5": 3.0,
    "load_5_0": 5.0,
    "repeat_confirmed": True,
}


def _run(inputs, citation="BS 1377-4"):
    module = registry.get("geotech.cbr")
    assert module is not None, "geotech.cbr should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_main_golden_matches_hand_calc():
    out = _run(MAIN)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["CBR_2_5"], 7.58, abs_tol=0.01)
    assert math.isclose(vals["CBR_5_0"], 7.00, abs_tol=0.01)
    assert math.isclose(vals["CBR"], 7.58, abs_tol=0.01)
    assert math.isclose(vals["Mr"], 75.8, abs_tol=0.1)
    assert out["provenance"]["module_key"] == "geotech.cbr"
    assert out["provenance"]["module_version"] == "0.1.0"
    assert len(out["steps"]) >= 3


def test_astm_uses_astm_standard_loads():
    """Audit W5: ASTM D1883 standard loads are 3000 lbf = 13.34 kN at
    0.1 in and 4500 lbf = 20.02 kN at 0.2 in — NOT the IS 2720 values
    (13.44/20.16 kN) the old code used for both standards. Same loads
    as the BS main golden (1.0/1.4 kN): CBR_2.5 = 1.0/13.34·100 = 7.50 %,
    CBR_5.0 = 1.4/20.02·100 = 6.99 %, governing 7.50 %."""
    out = _run({**MAIN, "standard": "ASTM"}, citation="ASTM D1883")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["CBR_2_5"], 7.50, abs_tol=0.01)
    assert math.isclose(vals["CBR_5_0"], 6.99, abs_tol=0.01)
    assert math.isclose(vals["CBR"], 7.50, abs_tol=0.01)
    assert math.isclose(vals["Mr"], 75.0, abs_tol=0.1)
    step = next(s for s in out["steps"] if s["label"].startswith("CBR at 2.5 mm"))
    assert "13.34" in step["expression"] and "13.2" not in step["expression"]
    assert any("13.34 kN at 2.5 mm" in a for a in out["assumptions"])
    p = out["plots"][0]
    assert p["standard_points"][1] == {"penetration_mm": 2.5, "load_kN": 13.34}
    assert p["standard_points"][2] == {"penetration_mm": 5.0, "load_kN": 20.02}


def test_repeat_confirmed_5mm_governs():
    out = _run(REPEAT_CONFIRMED)
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["CBR_2_5"], 22.73, abs_tol=0.01)
    assert math.isclose(vals["CBR_5_0"], 25.00, abs_tol=0.01)
    assert math.isclose(vals["CBR"], 25.00, abs_tol=0.01)
    assert "Mr" not in vals  # CBR > 10: the Heukelom & Klomp range is refused
    assert any("resilient modulus NOT computed" in lim for lim in out["limitations"])


def test_higher_5mm_without_repeat_is_anomaly():
    # Same loads, no confirmed repeat: the 2.5 mm value governs and the
    # run is an anomaly — the higher value is never silently adopted.
    out = _run({"load_2_5": 3.0, "load_5_0": 5.0, "repeat_confirmed": False})
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["CBR"], 22.73, abs_tol=0.01)
    assert any(c["name"] == "repeat_rule" and not c["passed"] for c in out["checks"])
    assert any("repeated" in lim for lim in out["limitations"])


def test_5mm_lower_governs_2_5_without_repeat():
    out = _run({"load_2_5": 3.0, "load_5_0": 4.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["CBR"], 22.73, abs_tol=0.01)


def test_reproducible():
    first = _run(MAIN)
    second = _run(MAIN)
    assert first["provenance"]["input_hash"] == second["provenance"]["input_hash"]
    assert first["results"] == second["results"]


def test_validation_rejects_bad_inputs():
    module = registry.get("geotech.cbr")
    # Module.run returns a validation_error envelope (it does not raise).
    assert module.run({"load_2_5": 1.0})["status"] == "validation_error"  # load at 5.0 mm missing
    assert module.run({"load_2_5": -1.0, "load_5_0": 1.4})["status"] == "validation_error"  # negative load


# ── Plot ────────────────────────────────────────────────────────────────────

def test_plot_carries_both_curves_and_the_governing_value():
    out = _run(MAIN)
    assert len(out["plots"]) == 1
    p = out["plots"][0]
    assert p["kind"] == "cbr_curve"
    assert p["test_points"] == [
        {"penetration_mm": 0.0, "load_kN": 0.0},
        {"penetration_mm": 2.5, "load_kN": 1.0},
        {"penetration_mm": 5.0, "load_kN": 1.4},
    ]
    assert p["standard_points"][1] == {"penetration_mm": 2.5, "load_kN": 13.2}
    assert p["standard_points"][2] == {"penetration_mm": 5.0, "load_kN": 20.0}
    assert p["cbr_2_5"] == 7.58 and p["cbr_5_0"] == 7.00
    assert p["governing"] == 7.58 and p["governing_at"] == "2.5 mm"
    assert p["mr"] == 75.8 and p["description"] == "fair subgrade"


def test_plot_repeat_example_governs_at_5mm_and_withholds_mr():
    out = _run(REPEAT_CONFIRMED)
    p = out["plots"][0]
    assert p["governing"] == 25.0 and p["governing_at"] == "5.0 mm"
    assert p["mr"] is None
