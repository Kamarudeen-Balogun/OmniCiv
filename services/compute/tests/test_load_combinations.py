"""Golden tests for struct.load_combinations v0.2.0.

EC0 golden — G dead = 100, Q imposed = 60, W wind = 40, category A, effect
"Bending moment at midspan", unit "kN·m" (ψ_Q = (0.7, 0.5, 0.3), ψ_W = (0.6, 0.2, 0)):

    ULS 6.10 Q-leading γG=1.35: 1.35·100 + 1.5·60 + 1.5·0.6·40 = 261.0
    ULS 6.10 W-leading γG=1.35: 1.35·100 + 1.5·40 + 1.5·0.7·60 = 258.0
    ULS 6.10 Q-leading γG=1.0:  1.0·100 + 1.5·60 + 1.5·0.6·40  = 226.0
    ULS 6.10 W-leading γG=1.0:  1.0·100 + 1.5·40 + 1.5·0.7·60  = 223.0
    governing ULS = 261.0
    SLS characteristic Q-leading: 100 + 60 + 0.6·40 = 184.0
    SLS characteristic W-leading: 100 + 40 + 0.7·60 = 182.0
    SLS frequent Q-leading: 100 + 0.5·60 + 0·40 = 130.0
    SLS frequent W-leading: 100 + 0.2·40 + 0.3·60 = 126.0
    SLS quasi-permanent: 100 + 0.3·60 + 0·40 = 118.0

ASCE golden (same cases: D = 100, L = 60, W = 40; Lr = S = R = E = 0):

    LRFD: 140.0, 216.0, 180.0, 220.0, 180.0, 130.0, 90.0; governing 220.0
    ASD:  100.0, 160.0, 100.0, 145.0, 124.0, 163.0, 145.0, 84.0, 60.0; governing 163.0

BS 8110 golden (same cases: G = 100, Q = 60, W = 40; Table 2.1):

    ULS 1: 1.4·100 + 1.6·60 = 236.0;  1.0·100 + 1.6·60 = 196.0
    ULS 2: 1.4·100 + 1.4·40 = 196.0;  1.0·100 + 1.4·40 = 156.0
    ULS 3: 1.2·(100 + 60 + 40) = 240.0; governing ULS = 240.0
    SLS characteristic (unfactored): 100 + 60 + 40 = 200.0
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry

EC0_INPUTS = {
    "code": "EC0",
    "effect_label": "Bending moment at midspan",
    "effect_unit": "kN·m",
    "imposed_category": "A",
    "cases": [
        {"name": "Dead load", "type": "dead", "value": 100.0},
        {"name": "Imposed load", "type": "imposed", "value": 60.0},
        {"name": "Wind load", "type": "wind", "value": 40.0},
    ],
}

ASCE_INPUTS = {**EC0_INPUTS, "code": "ASCE7"}

EXPECTED_LRFD = [140.0, 216.0, 180.0, 220.0, 180.0, 130.0, 90.0]
EXPECTED_ASD = [100.0, 160.0, 100.0, 145.0, 124.0, 163.0, 145.0, 84.0, 60.0]


def _result(inputs=None):
    module = registry.get("struct.load_combinations")
    assert module is not None, "struct.load_combinations should be registered"
    return module.run(inputs or EC0_INPUTS)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_registered_with_version():
    module = registry.get("struct.load_combinations")
    assert module is not None
    assert module.version == "0.2.0"


def test_ec0_uls_golden():
    out = _result()
    vals = _vals(out)
    assert math.isclose(vals["uls_610_imposed_leading_g135"], 261.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_610_wind_leading_g135"], 258.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_610_imposed_leading_g100"], 226.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_610_wind_leading_g100"], 223.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_uls"], 261.0, abs_tol=1e-9)
    assert out["status"] == "ok"


def test_ec0_sls_golden():
    out = _result()
    vals = _vals(out)
    assert math.isclose(vals["sls_char_imposed_leading"], 184.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_char_wind_leading"], 182.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_sls_characteristic"], 184.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_freq_imposed_leading"], 130.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_freq_wind_leading"], 126.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_sls_frequent"], 130.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_quasi_permanent"], 118.0, abs_tol=1e-9)


def test_governing_rows_sort_first():
    out = _result()
    keys = [r["key"] for r in out["results"]]
    assert keys[:3] == ["governing_uls", "governing_sls_characteristic", "governing_sls_frequent"]
    out_asce = _result(ASCE_INPUTS)
    keys_asce = [r["key"] for r in out_asce["results"]]
    assert keys_asce[:2] == ["governing_lrfd", "governing_asd"]


def test_asce_golden():
    out = _result(ASCE_INPUTS)
    vals = _vals(out)
    for i, expected in enumerate(EXPECTED_LRFD, start=1):
        assert math.isclose(vals[f"lrfd_{i}"], expected, abs_tol=1e-9), f"lrfd_{i}"
    for i, expected in enumerate(EXPECTED_ASD, start=1):
        assert math.isclose(vals[f"asd_{i}"], expected, abs_tol=1e-9), f"asd_{i}"
    assert math.isclose(vals["governing_lrfd"], 220.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_asd"], 163.0, abs_tol=1e-9)
    assert out["status"] == "ok"


def test_steps_carry_citations_and_match_results():
    """Every result has a matching step; every step cites its standard."""
    for inputs in (EC0_INPUTS, ASCE_INPUTS):
        out = _result(inputs)
        assert len(out["steps"]) == len(out["results"]) - len(
            [r for r in out["results"] if r["key"].startswith("governing_")]
        ), "one step per combination (governing rows repeat a combination value)"
        assert all(s.get("citation") for s in out["steps"])
        assert all("expression" in s and "substituted" in s for s in out["steps"])
        step_vals = sorted(s["value"] for s in out["steps"])
        combo_vals = sorted(
            r["value"] for r in out["results"] if not r["key"].startswith("governing_")
        )
        assert step_vals == combo_vals
    assert "EN 1990" in _result()["steps"][0]["citation"]
    assert "ASCE" in _result(ASCE_INPUTS)["steps"][0]["citation"]


def test_worked_calculation_and_provenance():
    out = _result()
    assert out["title"] and out["summary"]
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.load_combinations"
    assert out["provenance"]["module_version"] == "0.2.0"
    assert out["plot"] is None
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "load_combinations"
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["values_finite"] is True
    assert checks["at_least_one_case"] is True
    assert checks["governing_identified"] is True
    assert checks["psi_factors_from_category"] is True
    assert any("6.10a" in a for a in out["assumptions"])


def test_ec0_rejects_rain_and_seismic():
    module = registry.get("struct.load_combinations")
    for bad_type in ("rain", "seismic"):
        bad = module.run(
            {**EC0_INPUTS, "cases": [{"name": "Rain load", "type": bad_type, "value": 10.0}]}
        )
        assert bad["status"] == "validation_error"
        assert any(bad_type in e["msg"] and "EC0" in e["msg"] for e in bad["errors"])
    # ASCE7 accepts both.
    ok = _result(
        {
            **ASCE_INPUTS,
            "cases": [
                {"name": "Dead load", "type": "dead", "value": 100.0},
                {"name": "Rain load", "type": "rain", "value": 25.0},
                {"name": "Seismic load", "type": "seismic", "value": 30.0},
            ],
        }
    )
    assert ok["status"] == "ok"
    vals = _vals(ok)
    # LRFD 5: 1.2·100 + 1.0·30 + 0 + 0.2·0 = 150.0; ASD 5: 100 + max(0, 0.7·30) = 121.0
    assert math.isclose(vals["lrfd_5"], 150.0, abs_tol=1e-9)
    assert math.isclose(vals["asd_5"], 121.0, abs_tol=1e-9)


def test_duplicate_names_rejected():
    module = registry.get("struct.load_combinations")
    bad = module.run(
        {
            **EC0_INPUTS,
            "cases": [
                {"name": "Dead load", "type": "dead", "value": 100.0},
                {"name": "dead LOAD", "type": "dead", "value": 50.0},
            ],
        }
    )
    assert bad["status"] == "validation_error"


def test_dead_only_still_runs():
    out = _result(
        {**EC0_INPUTS, "cases": [{"name": "Dead load", "type": "dead", "value": 100.0}]}
    )
    vals = _vals(out)
    assert math.isclose(vals["uls_610_permanent_only_g135"], 135.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_610_permanent_only_g100"], 100.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_uls"], 135.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_sls_characteristic"], 100.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_quasi_permanent"], 100.0, abs_tol=1e-9)
    assert out["status"] == "ok"


def test_negative_wind_uplift():
    """W = −30 (uplift): the accompanying wind term subtracts in the ULS
    Q-leading combination, and ASCE 0.9D + 1.0W drops below D."""
    uplift = {
        **EC0_INPUTS,
        "cases": [
            {"name": "Dead load", "type": "dead", "value": 100.0},
            {"name": "Imposed load", "type": "imposed", "value": 60.0},
            {"name": "Wind load", "type": "wind", "value": -30.0},
        ],
    }
    out = _result(uplift)
    vals = _vals(out)
    # 1.35·100 + 1.5·60 + 1.5·0.6·(−30) = 198.0
    assert math.isclose(vals["uls_610_imposed_leading_g135"], 198.0, abs_tol=1e-9)
    assert out["status"] == "ok"

    out_asce = _result({**uplift, "code": "ASCE7"})
    vals_asce = _vals(out_asce)
    assert math.isclose(vals_asce["lrfd_6"], 60.0, abs_tol=1e-9)  # 0.9·100 + 1.0·(−30)
    # Governing LRFD unchanged: 1.2·100 + 1.6·60 + 0.5·max(0) = 216.0
    assert math.isclose(vals_asce["governing_lrfd"], 216.0, abs_tol=1e-9)


def test_reproducible():
    assert _result()["results"] == _result()["results"]
    assert _result(ASCE_INPUTS)["results"] == _result(ASCE_INPUTS)["results"]


# ── BS 8110-1:1997 Table 2.1 ───────────────────────────────────────────────────

BS8110_INPUTS = {**EC0_INPUTS, "code": "BS8110"}


def test_bs8110_uls_golden():
    out = _result(BS8110_INPUTS)
    vals = _vals(out)
    assert math.isclose(vals["uls_bs8110_1_g140"], 236.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_1_g100"], 196.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_2_g140"], 196.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_2_g100"], 156.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_3"], 240.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_uls"], 240.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_char_bs8110"], 200.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_sls_characteristic"], 200.0, abs_tol=1e-9)
    # BS 8110 has no ψ machinery: no frequent / quasi-permanent / LRFD / ASD.
    assert "governing_sls_frequent" not in vals
    assert "sls_quasi_permanent" not in vals
    assert "governing_lrfd" not in vals
    assert "governing_asd" not in vals
    assert out["status"] == "ok"


def test_bs8110_sls_note_states_the_8110_2_verification():
    """Audit W3 — VERDICT, no code change: the 1.0G+0.8Q+0.8W combination
    the audit suspected is NOT a BS 8110 provision. BS 8110-2:1985
    §3.3.1–3.3.3 says limit-state serviceability calculations use
    characteristic values (dead-load expected and characteristic values
    are the same; the characteristic value is used in limit-state
    calculations), and no 0.8 factor appears anywhere in §3.3. The
    all-1.0 SLS combination (G+Q+W = 200.0) stands, and the step note
    must say so — it must not carry the old "confirm §2.4.4/§2.4.5"
    hedge, and it must not mention a 0.8 combination as if it existed."""
    out = _result(BS8110_INPUTS)
    vals = _vals(out)
    assert math.isclose(vals["sls_char_bs8110"], 200.0, abs_tol=1e-9)
    sls_step = next(s for s in out["steps"] if s["label"].startswith("SLS characteristic"))
    note = sls_step["note"]
    assert "BS 8110-2 §3.3" in note
    assert "no 1.0G+0.8Q+0.8W combination exists in BS 8110" in note
    assert "confirm §2.4.4" not in note
    assert "the all-1.0 combination stands" in note


def test_bs8110_governing_rows_sort_first():
    out = _result(BS8110_INPUTS)
    keys = [r["key"] for r in out["results"]]
    assert keys[:2] == ["governing_uls", "governing_sls_characteristic"]


def test_bs8110_steps_carry_citations_and_match_results():
    out = _result(BS8110_INPUTS)
    assert len(out["steps"]) == len(out["results"]) - 2  # two governing rows
    assert all(s.get("citation") for s in out["steps"])
    assert "BS 8110" in out["steps"][0]["citation"]
    step_vals = sorted(s["value"] for s in out["steps"])
    combo_vals = sorted(
        r["value"] for r in out["results"] if not r["key"].startswith("governing_")
    )
    assert step_vals == combo_vals
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["governing_identified"] is True
    assert checks["values_finite"] is True


def test_bs8110_snow_and_roof_live_join_q():
    """Snow (20) and roof live (10) are imposed loads in BS 8110 terms, so
    Q = 60 + 20 + 10 = 90: ULS 1 (1.4G) = 284.0 governs, ULS 3 = 276.0."""
    out = _result({
        **BS8110_INPUTS,
        "cases": [
            {"name": "Dead load", "type": "dead", "value": 100.0},
            {"name": "Imposed load", "type": "imposed", "value": 60.0},
            {"name": "Snow load", "type": "snow", "value": 20.0},
            {"name": "Roof live", "type": "roof_live", "value": 10.0},
            {"name": "Wind load", "type": "wind", "value": 40.0},
        ],
    })
    vals = _vals(out)
    assert math.isclose(vals["uls_bs8110_1_g140"], 284.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_3"], 276.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_uls"], 284.0, abs_tol=1e-9)
    assert math.isclose(vals["sls_char_bs8110"], 230.0, abs_tol=1e-9)


def test_bs8110_dead_only_still_runs():
    out = _result(
        {**BS8110_INPUTS, "cases": [{"name": "Dead load", "type": "dead", "value": 100.0}]}
    )
    vals = _vals(out)
    assert math.isclose(vals["uls_bs8110_1_g140"], 140.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_1_g100"], 100.0, abs_tol=1e-9)
    assert math.isclose(vals["uls_bs8110_3"], 120.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_uls"], 140.0, abs_tol=1e-9)
    assert math.isclose(vals["governing_sls_characteristic"], 100.0, abs_tol=1e-9)
    assert out["status"] == "ok"


def test_bs8110_rejects_rain_and_seismic():
    module = registry.get("struct.load_combinations")
    for bad_type in ("rain", "seismic"):
        bad = module.run(
            {**BS8110_INPUTS, "cases": [{"name": "Rain load", "type": bad_type, "value": 10.0}]}
        )
        assert bad["status"] == "validation_error"
        assert any(bad_type in e["msg"] and "BS8110" in e["msg"] for e in bad["errors"])


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_ec0_bar_chart():
    out = _result(EC0_INPUTS)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "load_combinations"
    assert plot["code"] == "EC0"
    assert plot["effect_label"] == "Bending moment at midspan"
    assert plot["effect_unit"] == "kN·m"
    groups = {g["label"]: g["bars"] for g in plot["groups"]}
    assert list(groups) == [
        "ULS 6.10", "SLS characteristic", "SLS frequent", "SLS quasi-permanent",
    ]
    uls = groups["ULS 6.10"]
    assert [b["value"] for b in uls] == [261.0, 226.0, 258.0, 223.0]
    assert [b["label"] for b in uls] == [
        "imposed leading, γG = 1.35",
        "imposed leading, γG = 1",
        "wind leading, γG = 1.35",
        "wind leading, γG = 1",
    ]
    # Exactly one governing bar per group — the group's maximum.
    for label, bars in groups.items():
        gov = [b for b in bars if b["governing"]]
        assert len(gov) == 1, label
        assert gov[0]["value"] == max(b["value"] for b in bars)
    assert groups["SLS characteristic"][0]["value"] == 184.0
    assert groups["SLS frequent"][0]["value"] == 130.0
    assert groups["SLS quasi-permanent"][0]["value"] == 118.0


def test_plot_asce_bar_chart():
    out = _result(ASCE_INPUTS)
    plot = out["plots"][0]
    groups = {g["label"]: g["bars"] for g in plot["groups"]}
    assert list(groups) == ["LRFD", "ASD"]
    assert [b["value"] for b in groups["LRFD"]] == EXPECTED_LRFD
    assert [b["value"] for b in groups["ASD"]] == EXPECTED_ASD
    assert max(b["value"] for b in groups["LRFD"]) == 220.0
    assert [b for b in groups["LRFD"] if b["governing"]][0]["value"] == 220.0
