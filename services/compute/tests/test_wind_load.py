"""Golden tests for struct.wind_load (ASCE 7-16 / BS EN 1991-1-4:2005).

Two scenarios, one per code path, on the same 20 m wide × 10 m high face
(A = 200 m²), each worked by hand:

* ASCE 7-16 — V = 40 m/s, exposure C, K_zt = K_e = 1.0, K_d = 0.85,
  G = 0.85, C_p,w = +0.8, C_p,l = −0.5, |GC_pi| = 0.18:
    K_z = 2.01·(10/274.32)^(2/9.5) = 2.01·(0.036452)^0.210526 = 1.001
    q_h = 0.613·1.001·1.0·0.85·1.0·40² = 834.5 N/m² = 0.834 kPa
    p_w,ext = 0.835·0.85·0.8 = 0.567 kPa;  p_l,ext = 0.835·0.85·(−0.5) = −0.355 kPa
    p_w = 0.567 + 0.835·0.18 = 0.718 kPa (GC_pi = −0.18 governs inward)
    p_l = −0.355 − 0.835·0.18 = −0.505 kPa (GC_pi = +0.18 governs outward)
    F_w = (0.718 − (−0.505))·200 = 244.5 kN
    F_ext = (0.567 − (−0.355))·200 = 184.4 kN
  (K_z, q_h and the pressures were cross-checked against the ASCE 7-16
  Table 26.10-1 values: K_z = 0.85 at 15 ft in exposure C, and the
  2.01-coefficient power law reproduces the tabulated 0.57 / 0.85 / 1.03
  at 15 ft for exposures B / C / D.)
* EN 1991-1-4 — v_b = 25 m/s, terrain II, c_o = 1.0, h/d = 1.0:
    k_r = 0.19·(0.05/0.05)^0.07 = 0.1900
    c_r = 0.1900·ln(10/0.05) = 0.1900·5.2983 = 1.0067
    v_m = 1.0067·1.0·25 = 25.167 m/s
    I_v = 1/ln(10/0.05) = 0.1887
    q_b = ½·1.25·25² = 390.6 Pa;  q_p = (1 + 7·0.1887)·½·1.25·25.167²
        = 2.3212·395.86 = 918.9 Pa = 0.919 kPa (c_e = 2.352)
    c_pe,D = +0.8, c_pe,E = −0.5 (Table 7.1, h/d = 1)
    w_e,D = 0.919·0.8 = 0.735 kPa;  w_e,E = 0.919·(−0.5) = −0.459 kPa
    net windward (c_pi = −0.3): 0.919·(0.8 + 0.3) = 1.011 kPa
    net leeward (c_pi = +0.2): 0.919·(−0.5 − 0.2) = −0.643 kPa
    F_w = (1.011 − (−0.643))·200 = 330.8 kN (each face at its governing
    net pressure — the internal pressure that governs that face)
    F_ext = (0.735 − (−0.459))·200 = 238.9 kN (external pressures alone)
  (q_p = 919 Pa at v_b = 25 m/s, terrain II, z = 10 m, c_e = 2.35
  matches the published EN 1991-1-4 worked example for the same inputs.)

Each face is checked with the internal pressure that governs that face,
because the pressure equation is applied surface by surface — so the
total force carries the worst internal pressure on both faces at once,
which is conservative against the single internal pressure a real
building has at any one instant. The external-only force is reported
alongside it so the two can be compared.
"""
from __future__ import annotations

import math

from omniciv_compute.core import registry
from omniciv_compute.modules.structural import wind_load  # noqa: F401  self-registers struct.wind_load


def _result(inputs, citation):
    module = registry.get("struct.wind_load")
    assert module is not None, "struct.wind_load should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


ASCE = {"code": "ASCE7", "wind_speed": 40.0, "height": 10.0, "width": 20.0, "exposure": "C"}
EC = {"code": "EC1", "wind_speed": 25.0, "height": 10.0, "width": 20.0, "terrain": "II", "h_over_d": 1.0}


def test_asce_matches_hand_calc():
    out = _result(ASCE, "ASCE 7-16, §26.10")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_ref"], 0.835, abs_tol=0.005)
    assert math.isclose(vals["exposure_factor"], 1.001, abs_tol=0.005)
    assert math.isclose(vals["p_windward"], 0.718, abs_tol=0.005)
    assert math.isclose(vals["p_leeward"], -0.505, abs_tol=0.005)
    assert math.isclose(vals["F_wind"], 244.5, abs_tol=0.5)
    assert math.isclose(vals["F_external"], 184.4, abs_tol=0.5)
    assert [r["key"] for r in out["results"]] == registry.get("struct.wind_load").output_keys
    kz_step = next(s for s in out["steps"] if s["label"].startswith("Velocity pressure exposure"))
    assert math.isclose(kz_step["value"], 1.001, abs_tol=0.005)
    q_step = next(s for s in out["steps"] if s["label"].startswith("Velocity pressure at roof"))
    assert math.isclose(q_step["value"], 0.835, abs_tol=0.005)
    # Every step cites ASCE 7-16 — never the Eurocode.
    assert all("ASCE 7-16" in s["citation"] for s in out["steps"])
    assert all("EN 1991" not in a for a in out["assumptions"])
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "wind_load"
    # Suitability signals: the reference pressure and the total force are
    # results, and the face area is a visible derived parameter.
    area = next(p for p in out["parameters"] if p["symbol"] == "A")
    assert area["value"] == "200.0" and area["role"] == "derived"


def test_ec_matches_hand_calc():
    out = _result(EC, "BS EN 1991-1-4:2005, §4.5")
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["q_ref"], 0.919, abs_tol=0.005)
    assert math.isclose(vals["exposure_factor"], 2.352, abs_tol=0.005)
    assert math.isclose(vals["p_windward"], 1.011, abs_tol=0.005)
    assert math.isclose(vals["p_leeward"], -0.643, abs_tol=0.005)
    assert math.isclose(vals["F_wind"], 330.8, abs_tol=0.5)
    assert math.isclose(vals["F_external"], 238.9, abs_tol=0.5)
    assert [r["key"] for r in out["results"]] == registry.get("struct.wind_load").output_keys
    qp_step = next(s for s in out["steps"] if s["label"].startswith("Peak velocity pressure"))
    assert math.isclose(qp_step["value"], 0.919, abs_tol=0.005)
    cr_step = next(s for s in out["steps"] if s["label"].startswith("Terrain and roughness"))
    assert math.isclose(cr_step["value"], 1.0067, abs_tol=0.001)
    assert all("BS EN 1991-1-4" in s["citation"] for s in out["steps"])
    assert all("ASCE" not in a for a in out["assumptions"])
    assert len(out["plots"]) == 1 and out["plots"][0]["kind"] == "wind_load"


def test_ec_cpe_interpolation():
    # Table 7.1: at h/d = 0.25, c_pe,E = −0.3; at h/d = 1, −0.5; at h/d = 5,
    # −0.7; windward stays +0.8 above h/d = 1 and drops to +0.7 at 0.25.
    # At h/d = 3 the leeward coefficient interpolates halfway: −0.6.
    out = _result({**EC, "h_over_d": 3.0}, "BS EN 1991-1-4:2005, §4.5")
    vals = _vals(out)
    # p_leeward (net, c_pi = +0.2): q_p·(−0.6 − 0.2) = 0.919·(−0.8).
    assert math.isclose(vals["p_leeward"], -0.735, abs_tol=0.005)
    assert math.isclose(vals["p_windward"], 1.011, abs_tol=0.005)


def test_asce_height_above_gradient_is_anomaly():
    # Exposure C gradient height is 274.32 m — a 300 m tower is out of scope.
    out = _result({**ASCE, "height": 300.0}, "ASCE 7-16, §26.10")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("gradient height" in lim for lim in out["limitations"])


def test_ec_height_above_200m_is_anomaly():
    out = _result({**EC, "height": 250.0}, "BS EN 1991-1-4:2005, §4.5")
    assert out["status"] == "anomaly"
    assert out["results"] == []
    assert any("200 m" in lim for lim in out["limitations"])


def test_worked_calculation_present():
    out = _result(ASCE, "ASCE 7-16, §26.10")
    assert len(out["steps"]) >= 5, "must expose a step-by-step Worked Calculation"
    assert all("expression" in s for s in out["steps"])
    assert out["provenance"]["input_hash"].startswith("sha256:")
    assert out["provenance"]["module_key"] == "struct.wind_load"
    assert out["provenance"]["module_version"] == "0.1.0"


def test_reproducible():
    assert _result(ASCE, "ASCE 7-16, §26.10")["results"] == _result(ASCE, "ASCE 7-16, §26.10")["results"]
    assert _result(EC, "BS EN 1991-1-4:2005, §4.5")["results"] == _result(EC, "BS EN 1991-1-4:2005, §4.5")["results"]


# ── Plots ───────────────────────────────────────────────────────────────────

def test_plot_asce_face():
    out = _result(ASCE, "ASCE 7-16, §26.10")
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "wind_load"
    assert plot["B"] == 20.0 and plot["H"] == 10.0
    # ASCE 7 takes no depth input — the 3D depth is nominal, equal to B.
    assert plot["depth"] == 20.0
    assert plot["p_windward"] == 0.718 and plot["p_leeward"] == -0.505
    assert plot["F_wind"] == 244.5 and plot["F_external"] == 184.42


def test_plot_ec1_depth_from_slenderness():
    out = _result(EC, "BS EN 1991-1-4:2005, §7.2")
    plot = out["plots"][0]
    assert plot["kind"] == "wind_load"
    # EC1: depth = H / (h/d) = 10 / 1.0 — an input of the run, not nominal.
    assert plot["depth"] == 10.0
    assert plot["B"] == 20.0 and plot["H"] == 10.0
