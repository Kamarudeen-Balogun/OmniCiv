"""Golden tests for struct.beam_deflection (closed-form Euler–Bernoulli).

Hand calculations, all with E = 200000 MPa, I = 1×10⁸ mm⁴
(EI = 2×10¹³ N·mm²), span L = 6 m = 6000 mm unless stated:
* SS UDL w = 10 kN/m (= 10 N/mm): δ = 5·10·6000⁴/(384·EI) = 8.438 mm
  at midspan — reproduces the math.beam_ode golden (8.44 mm) exactly.
* SS central point P = 20 kN: δ = 20000·6000³/(48·EI) = 4.500 mm.
* SS point P = 30 kN at a = 4 m (b = 2 m, s = 2 m): δ at load
  = 30000·4000²·2000²/(3·EI·6000) = 5.333 mm;
  δ_max = 30000·2000·(6000²−2000²)^{3/2}/(9√3·EI·6000) = 5.806 mm
  at x = √((6000²−2000²)/3) = 3266 mm from the left support.
* Cantilever point at the free end, L = 3 m, P = 5 kN, I = 2×10⁸ mm⁴:
  δ = 5000·3000³/(3·200000·2×10⁸) = 1.125 mm.
* Fixed–fixed UDL w = 10 kN/m: δ = 10·6000⁴/(384·EI) = 1.688 mm.
* Fixed–fixed central point P = 20 kN: δ = 20000·6000³/(192·EI) = 1.125 mm.
Limit check: span/250 on 6 m allows 24.00 mm; the SS-UDL utilisation
is 8.438/24 = 0.352.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.modules.structural import beam_deflection  # noqa: F401  self-registers
from omniciv_compute.modules.mathematics import beam_ode  # noqa: F401  self-registers
from omniciv_compute.core import registry

EI_BASE = {"span_m": 6.0, "E_MPa": 200000.0, "I_mm4": 1e8}


def _result(inputs, citation="Euler–Bernoulli beam theory"):
    module = registry.get("struct.beam_deflection")
    assert module is not None, "struct.beam_deflection should be registered"
    return module.run(inputs, standard_citation=citation)


def _vals(out):
    return {r["key"]: r["value"] for r in out["results"]}


def test_ss_udl_matches_hand_calc_and_beam_ode():
    out = _result({**EI_BASE, "case": "ss_udl", "w_kn_m": 10.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["delta_max_mm"], 8.438, abs_tol=0.01)
    assert math.isclose(vals["x_max_m"], 3.0, abs_tol=0.01)
    assert math.isclose(vals["span_deflection_ratio"], 711.1, abs_tol=0.5)
    assert math.isclose(vals["delta_allow_mm"], 24.0, abs_tol=0.01)
    assert math.isclose(vals["utilisation"], 0.352, abs_tol=0.002)
    assert [r["key"] for r in out["results"]] == registry.get("struct.beam_deflection").output_keys
    # Cross-check: the ODE module's golden for the same beam is 8.44 mm.
    ode = registry.get("math.beam_ode").run(
        {"span_m": 6.0, "udl_kn_m": 10.0, "ei_knm2": 20000.0}
    )
    ode_delta = next(r["value"] for r in ode["results"] if r["key"] == "delta_mid")
    assert math.isclose(vals["delta_max_mm"], ode_delta, abs_tol=0.02)


def test_ss_central_point():
    out = _result({**EI_BASE, "case": "ss_point_mid", "P_kN": 20.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["delta_max_mm"], 4.5, abs_tol=0.01)


def test_ss_eccentric_point():
    out = _result({**EI_BASE, "case": "ss_point", "P_kN": 30.0, "a_m": 4.0})
    assert out["status"] == "ok"
    vals = _vals(out)
    assert math.isclose(vals["delta_at_load_mm"], 5.333, abs_tol=0.01)
    assert math.isclose(vals["delta_max_mm"], 5.806, abs_tol=0.01)
    assert math.isclose(vals["x_max_m"], 3.266, abs_tol=0.01)


def test_cantilever_point_at_free_end():
    out = _result({"case": "cant_point_end", "span_m": 3.0, "E_MPa": 200000.0, "I_mm4": 2e8, "P_kN": 5.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["delta_max_mm"], 1.125, abs_tol=0.01)
    assert math.isclose(_vals(out)["x_max_m"], 3.0, abs_tol=0.01)


def test_fixed_udl_and_fixed_point():
    out = _result({**EI_BASE, "case": "fixed_udl", "w_kn_m": 10.0})
    assert out["status"] == "ok"
    assert math.isclose(_vals(out)["delta_max_mm"], 1.688, abs_tol=0.01)
    out2 = _result({**EI_BASE, "case": "fixed_point_mid", "P_kN": 20.0})
    assert out2["status"] == "ok"
    assert math.isclose(_vals(out2)["delta_max_mm"], 1.125, abs_tol=0.01)


def test_over_limit_is_anomaly_not_a_pass():
    # The same SS-UDL beam against a span/1000 limit (6 mm) fails honestly.
    out = _result({**EI_BASE, "case": "ss_udl", "w_kn_m": 10.0, "limit_ratio": 1000.0})
    assert out["status"] == "anomaly"
    assert math.isclose(_vals(out)["delta_max_mm"], 8.438, abs_tol=0.01)
    assert math.isclose(_vals(out)["utilisation"], 1.406, abs_tol=0.01)


def test_invalid_inputs_are_refused():
    module = registry.get("struct.beam_deflection")
    # UDL case without a UDL, point case with a UDL, load outside the span.
    assert module.run({**EI_BASE, "case": "ss_udl"})["status"] == "validation_error"
    assert module.run({**EI_BASE, "case": "ss_point_mid", "P_kN": 20.0, "w_kn_m": 5.0})["status"] == "validation_error"
    assert module.run({**EI_BASE, "case": "ss_point", "P_kN": 20.0, "a_m": 6.0})["status"] == "validation_error"


# ── Plots ───────────────────────────────────────────────────────────────────

def _defl_plot(inputs):
    out = _result(inputs)
    assert len(out["plots"]) == 1
    plot = out["plots"][0]
    assert plot["kind"] == "beam_diagram"
    return plot


def _beam_module_plot(supports, udl=None, point=None):
    """The same beam through struct.beam_simply_supported (FEM ground
    truth) — EI = 20000 kN·m², the probe's EI for these cases."""
    from omniciv_compute.modules.structural import beam  # noqa: F401  self-registers

    payload = {
        "span": {"value": 6, "unit": "m"},
        "supports": [
            {"position": {"value": pos, "unit": "m"}, "kind": kind}
            for pos, kind in supports
        ],
        "ei": {"value": 20000, "unit": "kN*m**2"},
    }
    if udl is not None:
        payload["udl"] = {"value": udl, "unit": "kN/m"}
    if point is not None:
        payload["point_loads"] = [
            {"magnitude": {"value": point[1], "unit": "kN"},
             "position": {"value": point[0], "unit": "m"}}
        ]
    module = registry.get("struct.beam_simply_supported")
    out = module.run(payload)
    assert out["status"] == "ok"
    return out["plots"][0]


def _at(samples, x, key):
    vals = [q[key] for q in samples if abs(q["x"] - x) < 1e-6]
    assert vals, f"no sample at x={x}"
    return vals[0]


def test_plot_ss_udl_golden():
    plot = _defl_plot({**EI_BASE, "case": "ss_udl", "w_kn_m": 10.0})
    assert plot["length"] == 6.0
    assert plot["max_moment"] == {"x": 3.0, "m": 45.0}
    assert plot["max_hogging"] is None and plot["contraflexure"] == []
    assert _at(plot["shear"], 0.0, "v") == 30.0
    assert _at(plot["shear"], 6.0, "v") == -30.0
    # The deflection curve's peak is the headline delta (8.438 mm).
    assert plot["max_deflection"] == {"x": 3.0, "y": 8.438}
    assert _at(plot["deflection"], 3.0, "y") == 8.438


def test_plot_all_cases_match_beam_module():
    """Every load case: governing moment, contraflexure, deflection peak
    and the V/M/delta curves agree with the beam module's FEM at the
    shared checkpoints {0, 1.5, 3, 4.5, 6} m."""
    ss = [(0.0, "pin"), (6.0, "roller")]
    fixed = [(0.0, "fixed"), (6.0, "fixed")]
    cant = [(0.0, "fixed")]
    cases = [
        # (inputs, supports, beam payload, max_moment, max_hogging, contraflexure, max_deflection)
        ({"case": "ss_udl", "w_kn_m": 10.0}, ss, {"udl": 10.0},
         {"x": 3.0, "m": 45.0}, None, [], {"x": 3.0, "y": 8.438}),
        ({"case": "ss_point_mid", "P_kN": 30.0}, ss, {"point": (3.0, 30.0)},
         {"x": 3.0, "m": 45.0}, None, [], {"x": 3.0, "y": 6.75}),
        ({"case": "ss_point", "P_kN": 30.0, "a_m": 2.0}, ss, {"point": (2.0, 30.0)},
         {"x": 2.0, "m": 40.0}, None, [], {"x": 2.734, "y": 5.806}),
        ({"case": "cant_udl", "w_kn_m": 10.0}, cant, {"udl": 10.0},
         {"x": 0.0, "m": -180.0}, {"x": 0.0, "m": -180.0}, [], {"x": 6.0, "y": 81.0}),
        ({"case": "cant_point_end", "P_kN": 10.0}, cant, {"point": (6.0, 10.0)},
         {"x": 0.0, "m": -60.0}, {"x": 0.0, "m": -60.0}, [], {"x": 6.0, "y": 36.0}),
        ({"case": "cant_point", "P_kN": 10.0, "a_m": 2.0}, cant, {"point": (2.0, 10.0)},
         {"x": 0.0, "m": -20.0}, {"x": 0.0, "m": -20.0}, [], {"x": 6.0, "y": 5.333}),
        ({"case": "fixed_udl", "w_kn_m": 10.0}, fixed, {"udl": 10.0},
         {"x": 0.0, "m": -30.0}, {"x": 0.0, "m": -30.0}, [1.268, 4.732], {"x": 3.0, "y": 1.688}),
        ({"case": "fixed_point_mid", "P_kN": 30.0}, fixed, {"point": (3.0, 30.0)},
         {"x": 3.0, "m": 22.5}, {"x": 0.0, "m": -22.5}, [1.5, 4.5], {"x": 3.0, "y": 1.688}),
    ]
    for inputs, supports, beam_kw, m_max, m_hog, contra, d_max in cases:
        plot = _defl_plot({**EI_BASE, **inputs})
        ref = _beam_module_plot(supports, **beam_kw)
        assert plot["max_moment"] == pytest.approx(m_max, abs=0.01), inputs
        # The beam module breaks a hogging tie (fixed-fixed UDL, -30 at
        # both ends) by picking the last end (x=6); this plot picks the
        # first (x=0). The moment value must agree either way.
        assert ref["max_moment"]["m"] == pytest.approx(m_max["m"], abs=0.05), inputs
        assert plot["max_hogging"] == pytest.approx(m_hog, abs=0.01) if m_hog else plot["max_hogging"] is None
        assert [round(c, 3) for c in plot["contraflexure"]] == pytest.approx(contra, abs=0.01)
        assert plot["max_deflection"] == pytest.approx(d_max, abs=0.01), inputs
        assert ref["max_deflection"] == pytest.approx(d_max, abs=0.05), inputs
        for x in (0.0, 1.5, 3.0, 4.5, 6.0):
            assert _at(plot["moment"], x, "m") == pytest.approx(
                _at(ref["moment"], x, "m"), abs=0.05
            ), (inputs, x)
            assert _at(plot["deflection"], x, "y") == pytest.approx(
                _at(ref["deflection"], x, "y"), abs=0.1
            ), (inputs, x)
        # Shear agrees away from jump points (the jump itself is checked
        # separately below for the point-load cases).
        for x in (0.0, 1.5, 4.5, 6.0):
            assert _at(plot["shear"], x, "v") == pytest.approx(
                _at(ref["shear"], x, "v"), abs=0.05
            ), (inputs, x)


def test_plot_point_load_shear_jump():
    """A point load carries duplicate shear samples at the load — left
    limit first, then the right limit (the beam module's convention)."""
    plot = _defl_plot({**EI_BASE, "case": "ss_point_mid", "P_kN": 30.0})
    jump = [q["v"] for q in plot["shear"] if q["x"] == 3.0]
    assert jump == [15.0, -15.0]
    plot = _defl_plot({**EI_BASE, "case": "cant_point", "P_kN": 10.0, "a_m": 2.0})
    jump = [q["v"] for q in plot["shear"] if q["x"] == 2.0]
    assert jump == [10.0, 0.0]


# ── Closed forms re-verified 2026-12-05 (beam-solver audit follow-up) ───────
# Fresh numbers (different from the goldens above), each formula checked
# against the standard deflection tables (webstructural.com,
# stiffstruct.com, steelsolver.com): ss_udl 5wL^4/384EI, ss_point_mid
# PL^3/48EI, cant_udl wL^4/8EI, cant_point_end PL^3/3EI, fixed_udl
# wL^4/384EI, fixed_point_mid PL^3/192EI, ss_point
# Ps(L^2-s^2)^{3/2}/9sqrt(3)EIL, cant_point Pa^2(3L-a)/6EI. The cantilever
# cases use limit_ratio=100 so the honest over-limit anomaly does not
# trip on these deliberately large deflections.

def test_closed_forms_fresh_numbers():
    E, I = 200000.0, 2e8  # EI = 4e13 N·mm^2
    out = _result({"case": "ss_udl", "span_m": 8.0, "E_MPa": E, "I_mm4": I, "w_kn_m": 15.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 20.0, abs_tol=0.01)
    assert math.isclose(_vals(out)["x_max_m"], 4.0, abs_tol=0.01)
    out = _result({"case": "ss_point_mid", "span_m": 8.0, "E_MPa": E, "I_mm4": I, "P_kN": 50.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 13.333, abs_tol=0.01)
    out = _result({"case": "ss_point", "span_m": 6.0, "E_MPa": E, "I_mm4": 1e8,
                   "P_kN": 30.0, "a_m": 2.0})
    assert math.isclose(_vals(out)["delta_at_load_mm"], 5.333, abs_tol=0.01)
    assert math.isclose(_vals(out)["delta_max_mm"], 5.806, abs_tol=0.01)
    assert math.isclose(_vals(out)["x_max_m"], 2.734, abs_tol=0.01)
    out = _result({"case": "cant_udl", "span_m": 5.0, "E_MPa": E, "I_mm4": 1e8,
                   "w_kn_m": 10.0, "limit_ratio": 100.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 39.062, abs_tol=0.01)
    assert math.isclose(_vals(out)["x_max_m"], 5.0, abs_tol=0.01)
    out = _result({"case": "cant_point_end", "span_m": 5.0, "E_MPa": E, "I_mm4": 1e8,
                   "P_kN": 20.0, "limit_ratio": 100.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 41.667, abs_tol=0.01)
    out = _result({"case": "cant_point", "span_m": 6.0, "E_MPa": E, "I_mm4": 1e8,
                   "P_kN": 10.0, "a_m": 2.0, "limit_ratio": 100.0})
    assert math.isclose(_vals(out)["delta_at_load_mm"], 1.333, abs_tol=0.01)
    assert math.isclose(_vals(out)["delta_max_mm"], 5.333, abs_tol=0.01)
    out = _result({"case": "fixed_udl", "span_m": 8.0, "E_MPa": E, "I_mm4": I, "w_kn_m": 15.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 4.0, abs_tol=0.01)
    out = _result({"case": "fixed_point_mid", "span_m": 8.0, "E_MPa": E, "I_mm4": I, "P_kN": 50.0})
    assert math.isclose(_vals(out)["delta_max_mm"], 3.333, abs_tol=0.01)
