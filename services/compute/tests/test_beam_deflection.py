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
