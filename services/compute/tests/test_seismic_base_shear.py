"""Golden tests for struct.seismic_base_shear (ASCE 7-10 / BS EN 1998-1:2004).

Two scenarios, one per code path, each worked by hand:

* ASCE 7-10 — S_s = 1.0g, S_1 = 0.4g, site class D, R = 8, I_e = 1.0,
  W = 5,000 kN, h_n = 12 m, special steel moment frame, regular:
    F_a = 1.1 (Table 11.4-1, class D at S_s = 1.0)
    F_v = 1.6 (Table 11.4-2, class D at S_1 = 0.4)
    S_DS = (2/3)·1.1·1.0 = 0.7333 g;  S_D1 = (2/3)·1.6·0.4 = 0.4267 g
    T_a = 0.0724·12^0.8 = 0.0724·7.300 = 0.5285 s (Table 12.8-2)
    C_s = S_DS/(R/I_e) = 0.7333/8 = 0.09167
    upper: S_D1/(T·(R/I_e)) = 0.4267/(0.5285·8) = 0.1009 — does not govern
    lower: max(0.044·0.7333·1.0, 0.01) = 0.0323 — does not govern
    (S_1 = 0.4 < 0.6, so the 0.5·S_1/(R/I_e) floor does not apply)
    V = 0.09167·5,000 = 458.3 kN
    distribution, k = 1 + (0.5285 − 0.5)/2.0 = 1.0143, storeys 1,250 kN
    at 3 / 6 / 9 / 12 m: Σ w·h^k = 38,654 → F = 45.2 / 91.2 / 137.6 / 184.3 kN
* EN 1998-1 — a_g = 0.2g, ground type C (Type 1), q = 4.0, m = 500 t,
  H = 12 m, concrete moment frame, 4 storeys, regular:
    Type 1, C: S = 1.15, T_B = 0.20 s, T_C = 0.60 s, T_D = 2.0 s
    T_1 = 0.075·12^(3/4) = 0.075·6.447 = 0.4836 s
    lateral force method applies: T_1 = 0.4836 ≤ min(4·0.60, 2.0) = 2.0 s
    T_B ≤ T_1 ≤ T_C → S_d = a_g·S·2.5/q = 0.2·1.15·2.5/4 = 0.14375 g
    (lower bound β·a_g = 0.04 g does not govern)
    λ = 0.85 (T_1 = 0.4836 ≤ 2·T_C = 1.2 s and 4 storeys > 2)
    F_b = 0.14375·9.81·500·0.85 = 599.3 kN
    distribution (Eq. 4.11), 125 t at 3 / 6 / 9 / 12 m:
    Σ z·m = 3,750 t·m → F = 59.9 / 119.9 / 179.8 / 239.7 kN

Both distributions sum back to the base shear. The refusal cases are
the method's own scope limits, not input typos: site class F, site
class E at S_s ≥ 1.0, ground types S1/S2, a period beyond the lateral
force method's range, and an irregular building.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.structural import seismic_base_shear  # noqa: F401  self-registers struct.seismic_base_shear
from omniciv_compute.modules.structural.seismic_base_shear import _cu


def _result(inputs, citation):
    module = registry.get("struct.seismic_base_shear")
    assert module is not None, "struct.seismic_base_shear should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


STOREYS_ASCE = [
    {"height": 3.0, "load": 1250.0},
    {"height": 6.0, "load": 1250.0},
    {"height": 9.0, "load": 1250.0},
    {"height": 12.0, "load": 1250.0},
]
ASCE = {
    "code": "ASCE7", "Ss": 1.0, "S1": 0.4, "site_class": "D", "R": 8.0, "Ie": 1.0,
    "W": 5000.0, "hn": 12.0, "system": "steel_moment", "storeys": STOREYS_ASCE,
}
EC8 = {
    "code": "EC8", "ag": 0.2, "ground_type": "C", "q": 4.0, "mass": 500.0,
    "height": 12.0, "system": "concrete_moment", "n_storeys": 4,
    "storeys": [{"height": 3.0, "load": 125.0}, {"height": 6.0, "load": 125.0},
                {"height": 9.0, "load": 125.0}, {"height": 12.0, "load": 125.0}],
}


def test_asce_matches_hand_calc():
    out = _result(ASCE, "ASCE 7-10, §12.8")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["SDS"], 0.7333, abs_tol=0.0005)
    assert math.isclose(vals["SD1"], 0.4267, abs_tol=0.0005)
    assert math.isclose(vals["T"], 0.5285, abs_tol=0.001)
    assert math.isclose(vals["Cs"], 0.09167, abs_tol=0.0005)
    assert math.isclose(vals["V_base"], 458.3, abs_tol=0.5)
    assert [r["key"] for r in out["results"]] == ["SDS", "SD1", "T", "Cs", "V_base"]
    cs_step = next(s for s in out["steps"] if s["label"].startswith("Seismic response coefficient"))
    assert math.isclose(cs_step["value"], 0.09167, abs_tol=0.0005)
    dist_step = next(s for s in out["steps"] if s["label"].startswith("Vertical distribution"))
    assert math.isclose(dist_step["value"], 458.3, abs_tol=0.5)
    assert "45.2" in dist_step["substituted"] and "184.3" in dist_step["substituted"]
    assert all("ASCE 7-10" in s["citation"] for s in out["steps"])
    assert all("EN 1998" not in a for a in out["assumptions"])
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "seismic_load"
    # Suitability signals: C_s and V are results; R and W are visible givens.
    r_param = next(p for p in out["parameters"] if p["symbol"] == "R")
    assert r_param["value"] == "8" and r_param["role"] == "given"


def test_asce_period_cap_governs_for_long_supplied_period():
    # S16 (audit): ASCE 7 §12.8.2 caps the period used in design at
    # C_u·T_a. Same site, but a flexible frame (T supplied = 2.0 s) with
    # h_n given: S_D1 = 0.4267 g → C_u = 1.4 (Table 12.8-1, next higher
    # tabulated row); T_a = 0.5285 s, so the cap is 1.4 × 0.5285 = 0.7399 s
    # and T = 0.7399 s is used, not 2.0 s. C_s: base 0.09167, upper
    # S_D1/(T·(R/I_e)) = 0.4267/(0.7399·8) = 0.07208 governs, floor
    # 0.0323 does not — so C_s = 0.0721, V = 360.4 kN. Without the cap
    # the floor would have governed at C_s = 0.0323, V = 161.3 kN.
    out = _result({**ASCE, "T": 2.0, "storeys": None}, "ASCE 7-10, §12.8")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["T"], 0.74, abs_tol=0.001)
    assert math.isclose(vals["Cs"], 0.0721, abs_tol=0.0005)
    assert math.isclose(vals["V_base"], 360.4, abs_tol=0.5)
    period_step = next(s for s in out["steps"] if s["label"] == "Fundamental period")
    assert "C_u = 1.4" in period_step["substituted"]
    assert "cap governs" in period_step["substituted"]
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["period_cap_ok"] is True
    # The used period is a derived (capped) value, not the supplied one.
    t_param = next(p for p in out["parameters"] if p["symbol"] == "T")
    assert t_param["role"] == "derived"


def test_asce_period_cap_does_not_bite_within_cap():
    # T supplied = 0.5 s sits inside the C_u·T_a = 0.7400 s cap — the
    # supplied period is used as given: base 0.09167 governs over the
    # upper 0.4267/(0.5·8) = 0.1067, so C_s = 0.0917, V = 458.3 kN.
    out = _result({**ASCE, "T": 0.5, "storeys": None}, "ASCE 7-10, §12.8")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["T"], 0.5, abs_tol=0.001)
    assert math.isclose(vals["Cs"], 0.0917, abs_tol=0.0005)
    assert math.isclose(vals["V_base"], 458.3, abs_tol=0.5)
    period_step = next(s for s in out["steps"] if s["label"] == "Fundamental period")
    assert "does not bite" in period_step["substituted"]
    checks = {c["name"]: c["passed"] for c in out["checks"]}
    assert checks["period_cap_ok"] is True
    t_param = next(p for p in out["parameters"] if p["symbol"] == "T")
    assert t_param["role"] == "given"


def test_asce_period_cap_uncheckable_without_hn():
    # T supplied = 2.0 s with NO h_n: T_a cannot be computed, so the cap
    # cannot be checked — the supplied T is used as given, the step says
    # so, and the run carries a limitation telling the user to supply h_n.
    # The floor then governs, as before the cap existed: C_s = 0.0323,
    # V = 161.3 kN.
    inputs = {k: v for k, v in ASCE.items() if k != "hn"}
    out = _result({**inputs, "T": 2.0, "storeys": None}, "ASCE 7-10, §12.8")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["T"], 2.0, abs_tol=0.001)
    assert math.isclose(vals["Cs"], 0.0323, abs_tol=0.0005)
    assert math.isclose(vals["V_base"], 161.3, abs_tol=0.5)
    period_step = next(s for s in out["steps"] if s["label"] == "Fundamental period")
    assert "could NOT be checked" in period_step["note"]
    assert any("cap was not checked" in lim for lim in out["limitations"])


def test_cu_table_next_higher_row():
    # ASCE 7 Table 12.8-1 gives no interpolation rule: the C_u of the
    # next higher tabulated S_D1 row is used (the lower, conservative C_u).
    # S_D1 = 0.25 → next row 0.3 → 1.4; 0.18 → next row 0.2 → 1.5;
    # 0.12 → next row 0.15 → 1.6; ≤ 0.1 → 1.7; above 0.4 → 1.4.
    assert _cu(0.05) == 1.7
    assert _cu(0.1) == 1.7
    assert _cu(0.12) == 1.6
    assert _cu(0.15) == 1.6
    assert _cu(0.18) == 1.5
    assert _cu(0.2) == 1.5
    assert _cu(0.25) == 1.4
    assert _cu(0.3) == 1.4
    assert _cu(0.4267) == 1.4
    assert _cu(0.5) == 1.4


def test_ec8_matches_hand_calc():
    out = _result(EC8, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["T"], 0.4836, abs_tol=0.001)
    assert math.isclose(vals["Sd"], 0.14375, abs_tol=0.0005)
    assert math.isclose(vals["lambda"], 0.85, abs_tol=0.001)
    assert math.isclose(vals["F_b"], 599.3, abs_tol=0.5)
    assert [r["key"] for r in out["results"]] == ["T", "Sd", "lambda", "F_b"]
    sd_step = next(s for s in out["steps"] if s["label"].startswith("Design spectral acceleration"))
    assert math.isclose(sd_step["value"], 0.14375, abs_tol=0.0005)
    dist_step = next(s for s in out["steps"] if s["label"].startswith("Vertical distribution"))
    assert math.isclose(dist_step["value"], 599.3, abs_tol=0.5)
    assert "59.9" in dist_step["substituted"] and "239.7" in dist_step["substituted"]
    assert all("BS EN 1998-1" in s["citation"] for s in out["steps"])
    assert all("ASCE" not in a for a in out["assumptions"])
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "seismic_load"


def test_ec8_lambda_is_one_for_two_storeys():
    # Same building, 2 storeys: λ = 1.0, so F_b = 0.14375·9.81·500 = 705.1 kN.
    out = _result({**EC8, "n_storeys": 2, "storeys": None}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["F_b"], 705.1, abs_tol=0.5)


def test_site_class_F_is_anomaly():
    out = _result({**ASCE, "site_class": "F"}, "ASCE 7-10, §12.8")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("site-specific" in lim for lim in out["limitations"])


def test_irregular_building_is_anomaly():
    out = _result({**ASCE, "regular_in_elevation": False}, "ASCE 7-10, §12.8")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    out_ec8 = _result({**EC8, "regular_in_elevation": False}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out_ec8["status"] == "anomaly"


def test_ec8_long_period_is_anomaly():
    # A 40 m concrete frame estimates T_1 = 0.075·40^0.75 = 1.19 s; a
    # supplied T_1 = 2.5 s exceeds min(4·T_C, 2.0) = 2.0 s for ground C.
    out = _result({**EC8, "T1": 2.5}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("modal response spectrum" in lim for lim in out["limitations"])


def test_ec8_special_ground_is_anomaly():
    out = _result({**EC8, "ground_type": "S1"}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "anomaly"


def test_ec8_period_estimate_refused_beyond_40m():
    # Audit G3: EN 1998-1 §4.3.3.2.2(3), expression (4.6) — T_1 = C_t·H^(3/4)
    # may be used only for buildings up to 40 m high. A 45 m concrete
    # frame with no supplied T_1 is refused, not silently computed.
    out = _result({**EC8, "height": 45.0}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert {c["name"]: c["passed"] for c in out["checks"]}["period_estimate_in_scope"] is False
    assert any("40 m" in lim and "modal analysis" in lim for lim in out["limitations"])
    assert any(s["label"] == "Fundamental period — estimate out of scope"
               for s in out["steps"])
    # The 40 m boundary itself is in scope: T_1 = 0.075·40^0.75 = 1.19 s.
    out = _result({**EC8, "height": 40.0}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["T"], 1.19, abs_tol=0.01)
    # A supplied T_1 is unaffected by the scope limit at any height.
    out = _result({**EC8, "height": 45.0, "T1": 1.0}, "BS EN 1998-1:2004, §4.3.3.2")
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["T"], 1.0, abs_tol=1e-9)


def test_storey_mismatch_is_anomaly():
    out = _result({**ASCE, "storeys": [{"height": 3.0, "load": 1000.0}]}, "ASCE 7-10, §12.8")
    assert out["status"] == "anomaly"
    assert any("do not sum" in lim or "sum to" in lim for lim in out["limitations"])


def test_worked_calculation_present():
    out = _result(ASCE, "ASCE 7-10, §12.8")
    assert len(out["steps"]) >= 5, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.seismic_base_shear"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result(ASCE, "ASCE 7-10, §12.8")["results"] == _result(ASCE, "ASCE 7-10, §12.8")["results"]
    assert _result(EC8, "BS EN 1998-1:2004, §4.3.3.2")["results"] == _result(EC8, "BS EN 1998-1:2004, §4.3.3.2")["results"]


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_asce_elevation():
    out = _result(ASCE, "ASCE 7-10, §12.8")
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "seismic_load"
    assert plot["H"] == 12.0 and plot["V"] == 458.3
    assert plot["T"] == 0.5285
    assert plot["storeys"] == [
        {"height": 3.0, "force": 45.2},
        {"height": 6.0, "force": 91.2},
        {"height": 9.0, "force": 137.6},
        {"height": 12.0, "force": 184.3},
    ]
    # The storey forces sum to the base shear.
    assert math.isclose(
        sum(s["force"] for s in plot["storeys"]), plot["V"], abs_tol=0.1
    )


def test_plot_ec8_elevation():
    out = _result(EC8, "BS EN 1998-1:2004, §4.3.3.2")
    plot = out["plots"][0]
    assert plot["kind"] == "seismic_load"
    assert plot["H"] == 12.0
    assert math.isclose(plot["V"], 599.3, abs_tol=0.5)
    assert plot["storeys"] == [
        {"height": 3.0, "force": 59.9},
        {"height": 6.0, "force": 119.9},
        {"height": 9.0, "force": 179.8},
        {"height": 12.0, "force": 239.7},
    ]
    assert math.isclose(
        sum(s["force"] for s in plot["storeys"]), plot["V"], abs_tol=0.5
    )


def test_plot_no_height_has_no_plot():
    # Period supplied directly, no storeys, no hn/height — no elevation
    # is known, so the run carries no plot rather than a made-up one.
    out = _result(
        {"code": "ASCE7", "Ss": 1.0, "S1": 0.4, "site_class": "D", "R": 8.0,
         "Ie": 1.0, "W": 5000.0, "T": 0.5, "system": "steel_moment"},
        "ASCE 7-10, §12.8",
    )
    assert out["status"] == "ok"
    assert out["plots"] == []
    assert any("no elevation diagram" in lim for lim in out["limitations"])
