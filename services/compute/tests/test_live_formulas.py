"""Tests for core/live_formulas.py — LaTeX + Python → Excel formulas.

The contract: translate exactly or refuse (None), never guess. Known
real step expressions are used throughout (Manning, column buckling,
Atterberg, the beam, custom.formula) so the translator is proven against
what the engine actually emits.
"""
from __future__ import annotations

import math

import pytest

from omniciv_compute.core.live_formulas import (
    evaluate_excel,
    normalize_symbol,
    split_lhs_rhs,
    translate_latex,
    translate_python,
)

# Manning symbols (parameters): b, z, y, n, S + derived A, P, R, V, Q.
MANNING = {
    "b": "Inputs!$C$2",
    "z": "Inputs!$C$3",
    "y": "Inputs!$C$4",
    "n": "Inputs!$C$5",
    "S": "Inputs!$C$6",
    "A": "$C$10",
    "P": "$C$11",
    "R": "$C$12",
    "V": "$C$13",
    "Q": "$C$14",
}

BUCKLING = {
    "K": "Inputs!$C$2",
    "L": "Inputs!$C$3",
    "I": "Inputs!$C$4",
    "A": "Inputs!$C$5",
    "E": "Inputs!$C$6",
    "L_e": "$C$10",
    "r": "$C$11",
    "lambda": "$C$12",
    "P_cr": "$C$13",
}


def test_normalize_symbol():
    assert normalize_symbol("M_{max}") == "M_max"
    assert normalize_symbol("\\lambda") == "lambda"
    assert normalize_symbol("\\sigma_{cr}") == "sigma_cr"
    assert normalize_symbol("M^{+}_{max}") == "M^+_max"
    assert normalize_symbol("w_1") == "w_1"
    assert normalize_symbol("P_1") == "P_1"


def test_evaluate_excel_matches_engine_values():
    # The proof step: a translated formula must reproduce the engine's
    # value, including the unit-conversion trap (sigma_cr = P_cr/A reads
    # kN/mm² while the engine reports MPa — 1000× off).
    vals = {"$C$5": 1827.70, "$C$6": 10000.0}
    assert evaluate_excel("($C$5/$C$6)", vals) == pytest.approx(0.18277, rel=1e-9)
    assert evaluate_excel("((($C$5*2)/8))", {"$C$5": 10.0}) == pytest.approx(2.5)
    assert evaluate_excel("SQRT($C$5)", {"$C$5": 16.0}) == pytest.approx(4.0)
    assert evaluate_excel("(PI()^2)", {}) == pytest.approx(math.pi ** 2, rel=1e-12)
    assert evaluate_excel("($C$5^((2/3)))", {"$C$5": 8.0}) == pytest.approx(4.0)
    assert evaluate_excel("($C$9/0)", {"$C$9": 1.0}) is None
    assert evaluate_excel("($C$99+1)", {"$C$5": 1.0}) is None
    assert evaluate_excel("EVIL($C$5)", {"$C$5": 1.0}) is None


def test_split_lhs_rhs():
    assert split_lhs_rhs("R = \\dfrac{A}{P}") == ("R", "\\dfrac{A}{P}")
    assert split_lhs_rhs("A = b\\,h,\\qquad I = 1") is None  # two equations
    assert split_lhs_rhs("no equals here") is None
    assert split_lhs_rhs("f_{c,i} = \\dfrac{P_i}{A}") == ("f_{c,i}", "\\dfrac{P_i}{A}")


def test_manning_all_steps_translate():
    out = translate_latex(r"A = (b + z\,y)\,y", MANNING)
    assert out is not None
    assert "Inputs!$C$2" in out and "Inputs!$C$3" in out and "Inputs!$C$4" in out
    assert translate_latex(r"P = b + 2\,y\sqrt{1 + z^{2}}", MANNING) is not None
    assert translate_latex(r"R = \dfrac{A}{P}", MANNING) == "(($C$10)/($C$11))"
    assert translate_latex(r"V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}", MANNING) is not None
    assert translate_latex(r"Q = V\,A", MANNING) == "($C$13*$C$10)"


def test_manning_velocity_exact():
    out = translate_latex(r"V = \dfrac{1}{n}\,R^{2/3}\,S^{1/2}", MANNING)
    assert out is not None
    # (1/n) * R^(2/3) * S^(1/2) — the shape, not the parenthesisation.
    assert "Inputs!$C$5" in out and "$C$12" in out and "Inputs!$C$6" in out
    assert "^((2/3))" in out and "^((1/2))" in out


def test_column_buckling_translates():
    assert translate_latex(r"L_e = K\,L", BUCKLING) is not None
    assert translate_latex(r"r = \sqrt{\dfrac{I}{A}}", BUCKLING) is not None
    assert translate_latex(r"\lambda = \dfrac{L_e}{r}", BUCKLING) is not None
    out = translate_latex(r"P_{cr} = \dfrac{\pi^2\,E\,I}{L_e^2}", BUCKLING)
    assert out is not None
    assert "PI()" in out
    assert translate_latex(r"\sigma_{cr} = \dfrac{P_{cr}}{A}", BUCKLING) is not None


def test_greek_and_pi():
    syms = {"lambda": "$C$2", "theta": "$C$3", "L": "$C$4"}
    assert translate_latex(r"\Delta N = L\cos\theta", syms) is None  # LHS is two symbols
    out = translate_latex(r"x = L\cos\theta", {**syms, "x": "$C$5"})
    assert out is not None and "COS(" in out


def test_log_bases():
    syms = {"N": "$C$2", "m": "$C$3", "b": "$C$4", "w": "$C$5"}
    assert translate_latex(r"w = m\,\log_{10} N + b", syms) is not None
    assert "LOG10(" in translate_latex(r"w = m\,\log_{10} N + b", syms)
    assert translate_latex(r"w = m\,\log N + b", syms) is None  # bare \log refused
    assert "LN(" in translate_latex(r"w = \log_{e} N", {"N": "$C$2", "w": "$C$5"})


def test_refusals():
    # Sums over rows, maxima over a range, prose, implications, unknown names.
    assert translate_latex(r"R_B = \dfrac{\sum F_i\,(x_i - x_A)}{x_B - x_A}", MANNING) is None
    assert translate_latex(r"w_P = \dfrac{1}{n}\sum w_{P,i}", MANNING) is None
    assert translate_latex(r"M^{+}_{max} = \max_x M(x)", MANNING) is None
    assert translate_latex(r"\text{cap}(L)\;\downarrow", MANNING) is None
    assert translate_latex(r"R = 1 \Rightarrow R > 0", MANNING) is None
    assert translate_latex(r"R = \dfrac{A}{P} + Z", MANNING) is None  # unknown Z
    assert translate_latex(r"R = \int_0^1 x\,dx", MANNING) is None
    assert translate_latex(r"R = A + ", MANNING) is None  # truncated
    assert translate_latex(r"R = (A + P", MANNING) is None  # unbalanced


def test_max_min_explicit_args():
    syms = {"b": "$C$2", "h": "$C$3", "A": "$C$4"}
    out = translate_latex(r"A = \dfrac{\max(b,h)\,\min(b,h)^3}{12}", syms)
    assert out is not None and "MAX(" in out and "MIN(" in out


def test_python_translator_custom_formula():
    syms = {"w": "$C$2", "L": "$C$3", "M": "$C$10", "V": "$C$11"}
    assert translate_python("w * L ** 2 / 8", syms) is not None
    out = translate_python("w * L ** 2 / 8", syms)
    assert "^" in out and "$C$2" in out and "$C$3" in out
    assert translate_python("sqrt(a ** 2 + b ** 2)", {"a": "$C$2", "b": "$C$3"}) is not None
    assert "SQRT(" in translate_python("sqrt(a ** 2 + b ** 2)", {"a": "$C$2", "b": "$C$3"})
    assert translate_python("M <= 100", {"M": "$C$10"}) == "($C$10<=100)"
    assert translate_python("M <= 100 and V > 0", {"M": "$C$10", "V": "$C$11"}) is not None
    assert "AND(" in translate_python("M <= 100 and V > 0", {"M": "$C$10", "V": "$C$11"})
    assert translate_python("w * L / 2", syms) is not None


def test_python_refusals():
    syms = {"w": "$C$2", "L": "$C$3"}
    assert translate_python("__import__('os')", syms) is None
    assert translate_python("w.real", syms) is None
    assert translate_python("P * L / 4", syms) is None  # unknown P
    assert translate_python("w + ", syms) is None
    assert translate_python("[w, L][0]", syms) is None
    assert translate_python("min(w, L) + max(w, L)", syms) is not None
    assert "MOD(" in translate_python("w % 3", syms)
    assert "CEILING.MATH(" in translate_python("ceil(w)", syms)
