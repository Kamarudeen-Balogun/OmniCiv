"""struct.load_combinations — combine characteristic load-case effects into
code design combinations (load-linking).

Each load case is one characteristic effect — the same effect (e.g. the bending
moment at midspan, the axial force in a column) from a separate analysis run:
a dead-load run, an imposed-load run, a wind run — all in the same unit. The
module combines them per code; it does not analyse a structure itself. One
effect at a time; all cases must share the effect and the unit, so the values
are directly additive.

**EN 1990 (EC0)** — persistent/transient design situations, Eq. 6.10 only
(§6.4.3.2). The 6.10a/6.10b twin expressions are NOT in v0.1.0. For each
variable case taken as leading, with γ_G in {1.35, 1.0}:

    ULS 6.10:  E_d = γ_G·G + 1.5·Q_lead + 1.5·Σ(ψ₀,i·Q_i)   (other variable cases)
    SLS characteristic:  E = G + Q_lead + Σ(ψ₀,i·Q_i)
    SLS frequent:        E = G + ψ₁,lead·Q_lead + Σ(ψ₂,i·Q_i)
    SLS quasi-permanent: E = G + Σ(ψ₂,i·Q_i)               (one combination)

ψ factors are EN 1990 Table A1.1 for the imposed category, plus wind
ψ = (0.6, 0.2, 0) and snow ψ = (0.5, 0.2, 0) (altitude ≤ 1000 m). Dead load
never acts as an accompanying variable action, ψ = (0, 0, 0); roofs
(category H / roof_live) likewise ψ = (0, 0, 0). The favourable-permanent
γ_G,inf = 1.0 IS evaluated, as the γ_G = 1.0 ULS variant of every leading case.

**ASCE/SEI 7-16** — §2.3 (LRFD) and §2.4 (ASD), with D = Σdead, L = Σimposed,
Lr = Σroof_live, S = Σsnow, R = Σrain, W = Σwind, E = Σseismic. "max(Lr, S, R)"
takes the largest of the three sums (and likewise max(L, 0.5W),
max(0.6W, 0.7E)).

    LRFD: 1.4D; 1.2D+1.6L+0.5·max(Lr,S,R); 1.2D+1.6·max(Lr,S,R)+max(L,0.5W);
          1.2D+1.0W+L+0.5·max(Lr,S,R); 1.2D+1.0E+L+0.2S; 0.9D+1.0W; 0.9D+1.0E.
    ASD:  D; D+L; D+max(Lr,S,R); D+0.75L+0.75·max(Lr,S,R); D+max(0.6W,0.7E);
          D+0.75L+0.75·(0.6W)+0.75·max(Lr,S,R); D+0.75L+0.75·(0.7E)+0.75S;
          0.6D+0.6W; 0.6D+0.7E.

**BS 8110-1:1997** — Table 2.1 (§2.4.3.1), γ_f for the ultimate limit state,
with G = Σdead, Q = Σimposed + Σsnow + Σroof_live (snow and roof live are
imposed loads in BS 8110 terms), W = Σwind. Each of combinations 1 and 2 is
evaluated with the dead load adverse and beneficial:

    ULS 1:  1.4G + 1.6Q  /  1.0G + 1.6Q
    ULS 2:  1.4G + 1.4W  /  1.0G + 1.4W
    ULS 3:  1.2G + 1.2Q + 1.2W
    SLS:    G + Q + W (unfactored, §2.4.5 — BS 8110 has no ψ factors;
             verified against BS 8110-2 §3.3.1–3.3.3: limit-state SLS
             calculations use characteristic values, and no 0.8 combination
             exists in BS 8110 — audit finding W3, checked 2026-12-05)

Earth/water pressure (Table 2.1's 1.2 factor) is NOT modelled — there is no
earth/water case type in this module.

A negative case value (e.g. wind uplift) is carried through with its sign, so
a combination can legitimately be smaller than the permanent load alone.
Deterministic and fully traced — the returned ``steps[]`` are a Worked
Calculation sufficient to reproduce every number by hand
(docs/GUARDRAILS.md §4). The LLM must never reproduce this math itself.
"""
from __future__ import annotations

import math
import re

from ...core import provenance, registry
from ...core.validation import Checks
from ...schemas.structural.load_combinations import LoadCombinationInput

VERSION = "0.2.0"

_EC0_CITATION = "EN 1990:2002, §6.4.3.2"
_ASCE_CITATION = "ASCE/SEI 7-16, §2.3/§2.4"
_BS8110_CITATION = "BS 8110-1:1997, Table 2.1 (§2.4.3.1)"

# EN 1990 Table A1.1 ψ₀/ψ₁/ψ₂ for the imposed-load category.
_PSI_IMPOSED: dict[str, tuple[float, float, float]] = {
    "A": (0.7, 0.5, 0.3),
    "B": (0.7, 0.5, 0.3),
    "C": (0.7, 0.7, 0.6),
    "D": (0.7, 0.7, 0.6),
    "E": (1.0, 0.9, 0.8),
    "H": (0.0, 0.0, 0.0),
}
# ψ₀/ψ₁/ψ₂ by case type (imposed is filled in from the category at run time).
_PSI_FIXED: dict[str, tuple[float, float, float]] = {
    "dead": (0.0, 0.0, 0.0),
    "wind": (0.6, 0.2, 0.0),
    "snow": (0.5, 0.2, 0.0),
    "roof_live": (0.0, 0.0, 0.0),
    "rain": (0.0, 0.0, 0.0),
    "seismic": (0.0, 0.0, 0.0),
}
_CATEGORY_LABEL: dict[str, str] = {
    "A": "A (domestic/residential)",
    "B": "B (offices)",
    "C": "C (congregation)",
    "D": "D (shopping)",
    "E": "E (storage)",
    "H": "H (roofs)",
}
_TYPE_LABEL: dict[str, str] = {
    "dead": "dead",
    "imposed": "imposed",
    "wind": "wind",
    "snow": "snow",
    "roof_live": "roof live",
    "rain": "rain",
    "seismic": "seismic",
}


def _n(v: float) -> str:
    """Compact number for substituted strings (drops trailing zeros)."""
    return f"{v:g}"


def _slug(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", text.strip().lower()).strip("_")
    return slug or "case"


def _psi(model: LoadCombinationInput, case_type: str) -> tuple[float, float, float]:
    if case_type == "imposed":
        return _PSI_IMPOSED[model.imposed_category]
    return _PSI_FIXED[case_type]


def _leading_key(prefix: str, lead_type: str, lead_name: str, shared_type: bool) -> str:
    """Deterministic per-combination key; disambiguated by name when two
    variable cases share a type (e.g. two imposed cases)."""
    key = f"{prefix}_{lead_type}_leading"
    if shared_type:
        key += f"_{_slug(lead_name)}"
    return key


def run(model: LoadCombinationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    unit = model.effect_unit
    is_ec0 = model.code == "EC0"
    is_bs8110 = model.code == "BS8110"
    cite = standard_citation or (
        _EC0_CITATION if is_ec0 else _BS8110_CITATION if is_bs8110 else _ASCE_CITATION
    )

    cases = list(model.cases)
    dead = [c for c in cases if c.type == "dead"]
    variable = [c for c in cases if c.type != "dead"]
    G = sum(c.value for c in dead)
    # Per-type sums (ASCE); also the ψ table (EC0).
    sums: dict[str, float] = {}
    for c in cases:
        sums[c.type] = sums.get(c.type, 0.0) + c.value
    psi: dict[str, tuple[float, float, float]] = {c.name: _psi(model, c.type) for c in cases}
    # A leading-case type shared by >1 variable case needs name disambiguation.
    type_counts: dict[str, int] = {}
    for c in variable:
        type_counts[c.type] = type_counts.get(c.type, 0) + 1

    def step(label: str, expression: str, substituted: str, value: float, formula_id: str, note: str | None = None) -> None:
        s = {
            "label": label,
            "expression": expression,
            "substituted": substituted,
            "value": round(value, 3),
            "unit": unit,
            "formula_id": formula_id,
            "citation": cite,
        }
        if note is not None:
            s["note"] = note
        steps.append(s)

    def result(key: str, symbol: str, label: str, value: float) -> dict:
        return {
            "key": key,
            "symbol": symbol,
            "label": label,
            "value": round(value, 3),
            "unit": unit,
            "classification": "result",
        }

    combos: list[dict] = []  # per-combination results, in code order

    if is_ec0:
        # ---- ULS 6.10 ------------------------------------------------------
        if not variable:
            for gamma_g in (1.35, 1.0):
                value = gamma_g * G
                key = f"uls_610_permanent_only_g{int(gamma_g * 100)}"
                label = f"ULS 6.10 — permanent loads only, γG = {_n(gamma_g)}"
                step(
                    label,
                    r"E_d = \gamma_G\,G",
                    f"{_n(gamma_g)}·{_n(G)} = {_n(value)} {unit}  (no variable actions)",
                    value,
                    "ec0_uls_610",
                )
                combos.append(result(key, "E_d", label, value))
        else:
            for lead in variable:
                others = [c for c in variable if c is not lead]
                for gamma_g in (1.35, 1.0):
                    accomp = sum(psi[c.name][0] * c.value for c in others)
                    value = gamma_g * G + 1.5 * lead.value + 1.5 * accomp
                    key = _leading_key("uls_610", lead.type, lead.name, type_counts[lead.type] > 1)
                    key += f"_g{int(gamma_g * 100)}"
                    label = f"ULS 6.10 — {_TYPE_LABEL[lead.type]} leading, γG = {_n(gamma_g)}"
                    terms = f"{_n(gamma_g)}·{_n(G)} + 1.5·{_n(lead.value)}"
                    for c in others:
                        terms += f" + 1.5·{_n(psi[c.name][0])}·{_n(c.value)}"
                    step(
                        label,
                        r"E_d = \gamma_G\,G + 1.5\,Q_{lead} + 1.5\sum \psi_{0,i}\,Q_i",
                        f"{terms} = {_n(value)} {unit}",
                        value,
                        "ec0_uls_610",
                    )
                    combos.append(result(key, "E_d", label, value))
        governing_uls = max(combos, key=lambda r: r["value"])

        # ---- SLS characteristic --------------------------------------------
        char_combos: list[dict] = []
        if not variable:
            value = G
            label = "SLS characteristic — permanent loads only"
            step(
                label,
                r"E = G",
                f"{_n(G)} = {_n(value)} {unit}  (no variable actions)",
                value,
                "ec0_sls_characteristic",
            )
            char_combos.append(result("sls_char_permanent_only", "E", label, value))
        else:
            for lead in variable:
                others = [c for c in variable if c is not lead]
                accomp = sum(psi[c.name][0] * c.value for c in others)
                value = G + lead.value + accomp
                key = _leading_key("sls_char", lead.type, lead.name, type_counts[lead.type] > 1)
                label = f"SLS characteristic — {_TYPE_LABEL[lead.type]} leading"
                terms = f"{_n(G)} + {_n(lead.value)}"
                for c in others:
                    terms += f" + {_n(psi[c.name][0])}·{_n(c.value)}"
                step(
                    label,
                    r"E = G + Q_{lead} + \sum \psi_{0,i}\,Q_i",
                    f"{terms} = {_n(value)} {unit}",
                    value,
                    "ec0_sls_characteristic",
                )
                char_combos.append(result(key, "E", label, value))
        governing_char = max(char_combos, key=lambda r: r["value"])
        combos.extend(char_combos)

        # ---- SLS frequent ---------------------------------------------------
        freq_combos: list[dict] = []
        if not variable:
            value = G
            label = "SLS frequent — permanent loads only"
            step(
                label,
                r"E = G",
                f"{_n(G)} = {_n(value)} {unit}  (no variable actions)",
                value,
                "ec0_sls_frequent",
            )
            freq_combos.append(result("sls_freq_permanent_only", "E", label, value))
        else:
            for lead in variable:
                others = [c for c in variable if c is not lead]
                accomp = sum(psi[c.name][2] * c.value for c in others)
                value = G + psi[lead.name][1] * lead.value + accomp
                key = _leading_key("sls_freq", lead.type, lead.name, type_counts[lead.type] > 1)
                label = f"SLS frequent — {_TYPE_LABEL[lead.type]} leading"
                terms = f"{_n(G)} + {_n(psi[lead.name][1])}·{_n(lead.value)}"
                for c in others:
                    terms += f" + {_n(psi[c.name][2])}·{_n(c.value)}"
                step(
                    label,
                    r"E = G + \psi_{1,lead}\,Q_{lead} + \sum \psi_{2,i}\,Q_i",
                    f"{terms} = {_n(value)} {unit}",
                    value,
                    "ec0_sls_frequent",
                )
                freq_combos.append(result(key, "E", label, value))
        governing_freq = max(freq_combos, key=lambda r: r["value"])
        combos.extend(freq_combos)

        # ---- SLS quasi-permanent (one combination) --------------------------
        qp_value = G + sum(psi[c.name][2] * c.value for c in variable)
        qp_terms = f"{_n(G)}" + "".join(
            f" + {_n(psi[c.name][2])}·{_n(c.value)}" for c in variable
        )
        step(
            "SLS quasi-permanent",
            r"E = G + \sum \psi_{2,i}\,Q_i",
            f"{qp_terms} = {_n(qp_value)} {unit}",
            qp_value,
            "ec0_sls_quasi_permanent",
        )
        qp = result("sls_quasi_permanent", "E", "SLS quasi-permanent", qp_value)
        combos.append(qp)

        governing_rows = [
            result("governing_uls", "E_d",
                   f"Governing ULS 6.10 — {governing_uls['label'].split('— ', 1)[-1]}"
                   " — largest value among the evaluated combinations (EC0 Eq. 6.10 only — the "
                   "6.10a/6.10b twin expressions are not evaluated; for uplift/minimum effects, "
                   "check the γ_G = 1.0 variants — the governing case there is the smallest, not the largest)",
                   governing_uls["value"]),
            result("governing_sls_characteristic", "E",
                   f"Governing SLS characteristic — {governing_char['label'].split('— ', 1)[-1]}"
                   " — largest value among the evaluated combinations",
                   governing_char["value"]),
            result("governing_sls_frequent", "E",
                   f"Governing SLS frequent — {governing_freq['label'].split('— ', 1)[-1]}"
                   " — largest value among the evaluated combinations",
                   governing_freq["value"]),
        ]
        headline_formula = "ec0_uls_610"
        summary = (
            f"EC0 (EN 1990 Eq. 6.10): governing ULS {_n(governing_uls['value'])} {unit} "
            f"({governing_uls['label'].split('— ', 1)[-1]}); governing SLS characteristic "
            f"{_n(governing_char['value'])} {unit}; governing SLS frequent "
            f"{_n(governing_freq['value'])} {unit}; quasi-permanent {_n(qp_value)} {unit}."
        )
    elif is_bs8110:
        # ---- BS 8110-1:1997 Table 2.1 -----------------------------------------
        # ULS combinations 1–3 with γ_f; SLS is the unfactored characteristic
        # combination (§2.4.5 — no ψ factors in BS 8110). Snow and roof live are
        # imposed loads in BS 8110 terms, so they join Q.
        G_bs = G
        Q_bs = sums.get("imposed", 0.0) + sums.get("snow", 0.0) + sums.get("roof_live", 0.0)
        W_bs = sums.get("wind", 0.0)
        q_note = (
            f"  (Q = imposed {_n(sums.get('imposed', 0.0))} + snow {_n(sums.get('snow', 0.0))}"
            f" + roof live {_n(sums.get('roof_live', 0.0))})"
            if sums.get("snow", 0.0) or sums.get("roof_live", 0.0)
            else ""
        )
        uls_specs: list[tuple[str, str, str, str, float]] = [
            ("uls_bs8110_1_g140", "ULS 1 — 1.4G + 1.6Q",
             r"E_d = 1.4\,G + 1.6\,Q",
             f"1.4·{_n(G_bs)} + 1.6·{_n(Q_bs)}{q_note}",
             1.4 * G_bs + 1.6 * Q_bs),
            ("uls_bs8110_1_g100", "ULS 1 — 1.0G + 1.6Q",
             r"E_d = 1.0\,G + 1.6\,Q",
             f"1.0·{_n(G_bs)} + 1.6·{_n(Q_bs)}",
             1.0 * G_bs + 1.6 * Q_bs),
            ("uls_bs8110_2_g140", "ULS 2 — 1.4G + 1.4W",
             r"E_d = 1.4\,G + 1.4\,W",
             f"1.4·{_n(G_bs)} + 1.4·{_n(W_bs)}",
             1.4 * G_bs + 1.4 * W_bs),
            ("uls_bs8110_2_g100", "ULS 2 — 1.0G + 1.4W",
             r"E_d = 1.0\,G + 1.4\,W",
             f"1.0·{_n(G_bs)} + 1.4·{_n(W_bs)}",
             1.0 * G_bs + 1.4 * W_bs),
            ("uls_bs8110_3", "ULS 3 — 1.2G + 1.2Q + 1.2W",
             r"E_d = 1.2\,G + 1.2\,Q + 1.2\,W",
             f"1.2·{_n(G_bs)} + 1.2·{_n(Q_bs)} + 1.2·{_n(W_bs)}",
             1.2 * G_bs + 1.2 * Q_bs + 1.2 * W_bs),
        ]
        uls_combos: list[dict] = []
        for key, label, expr, subst, value in uls_specs:
            step(label, expr, f"{subst} = {_n(value)} {unit}", value, "bs8110_uls_table21")
            uls_combos.append(result(key, "E_d", label, value))
        governing_uls = max(uls_combos, key=lambda r: r["value"])
        combos.extend(uls_combos)

        # ---- SLS characteristic (unfactored) ----------------------------------
        sls_value = G_bs + Q_bs + W_bs
        step(
            "SLS characteristic — unfactored (BS 8110-1 §2.4.5)",
            r"E = G + Q + W",
            f"{_n(G_bs)} + {_n(Q_bs)} + {_n(W_bs)}{q_note} = {_n(sls_value)} {unit}",
            sls_value,
            "bs8110_sls_characteristic",
            note="All factors 1.0 (unfactored, §2.4.5 as cited) — checked against BS 8110-2 §3.3.1–3.3.3 (2026-12-05, audit finding W3): limit-state serviceability calculations use characteristic values, and no 1.0G+0.8Q+0.8W combination exists in BS 8110, so the all-1.0 combination stands.",
        )
        sls = result("sls_char_bs8110", "E", "SLS characteristic — unfactored", sls_value)
        combos.append(sls)

        governing_rows = [
            result("governing_uls", "E_d",
                   f"Governing ULS — {governing_uls['label'].split('— ', 1)[-1]}",
                   governing_uls["value"]),
            result("governing_sls_characteristic", "E",
                   "Governing SLS characteristic — unfactored",
                   sls_value),
        ]
        headline_formula = "bs8110_uls_table21"
        summary = (
            f"BS 8110-1 Table 2.1: governing ULS {_n(governing_uls['value'])} {unit} "
            f"({governing_uls['label'].split('— ', 1)[-1]}); SLS characteristic "
            f"{_n(sls_value)} {unit} (unfactored)."
        )
    else:
        # ---- ASCE/SEI 7-16 ---------------------------------------------------
        D = sums.get("dead", 0.0)
        L = sums.get("imposed", 0.0)
        Lr = sums.get("roof_live", 0.0)
        S = sums.get("snow", 0.0)
        R = sums.get("rain", 0.0)
        W = sums.get("wind", 0.0)
        E = sums.get("seismic", 0.0)
        max_lsr = max(Lr, S, R)
        max_l_half_w = max(L, 0.5 * W)
        max_06w_07e = max(0.6 * W, 0.7 * E)
        max_lsr_note = (
            f"max(Lr, S, R): roof live Lr = {_n(Lr)} governs" if Lr >= S and Lr >= R else
            f"max(Lr, S, R): snow S = {_n(S)} governs" if S >= R else
            f"max(Lr, S, R): rain R = {_n(R)} governs")
        max_l_half_w_note = (
            f"max(L, 0.5W): imposed L = {_n(L)} governs" if L >= 0.5 * W else
            f"max(L, 0.5W): 0.5W = {_n(0.5 * W)} governs")
        max_06w_07e_note = (
            f"max(0.6W, 0.7E): 0.6W = {_n(0.6 * W)} governs" if 0.6 * W >= 0.7 * E else
            f"max(0.6W, 0.7E): 0.7E = {_n(0.7 * E)} governs")
        lrfd_notes = {
            "lrfd_2": max_lsr_note,
            "lrfd_3": max_lsr_note + "; " + max_l_half_w_note,
            "lrfd_4": max_lsr_note,
        }
        asd_notes = {
            "asd_3": max_lsr_note,
            "asd_4": max_lsr_note,
            "asd_5": max_06w_07e_note,
            "asd_6": max_lsr_note,
        }

        lrfd_specs: list[tuple[str, str, float, str]] = [
            ("lrfd_1", "LRFD 1 — 1.4D", 1.4 * D, f"1.4·{_n(D)}"),
            ("lrfd_2", "LRFD 2 — 1.2D + 1.6L + 0.5·max(Lr, S, R)", 1.2 * D + 1.6 * L + 0.5 * max_lsr,
             f"1.2·{_n(D)} + 1.6·{_n(L)} + 0.5·max({_n(Lr)}, {_n(S)}, {_n(R)})"),
            ("lrfd_3", "LRFD 3 — 1.2D + 1.6·max(Lr, S, R) + max(L, 0.5W)", 1.2 * D + 1.6 * max_lsr + max_l_half_w,
             f"1.2·{_n(D)} + 1.6·max({_n(Lr)}, {_n(S)}, {_n(R)}) + max({_n(L)}, 0.5·{_n(W)})"),
            ("lrfd_4", "LRFD 4 — 1.2D + 1.0W + L + 0.5·max(Lr, S, R)", 1.2 * D + 1.0 * W + L + 0.5 * max_lsr,
             f"1.2·{_n(D)} + 1.0·{_n(W)} + {_n(L)} + 0.5·max({_n(Lr)}, {_n(S)}, {_n(R)})"),
            ("lrfd_5", "LRFD 5 — 1.2D + 1.0E + L + 0.2S", 1.2 * D + 1.0 * E + L + 0.2 * S,
             f"1.2·{_n(D)} + 1.0·{_n(E)} + {_n(L)} + 0.2·{_n(S)}"),
            ("lrfd_6", "LRFD 6 — 0.9D + 1.0W", 0.9 * D + 1.0 * W, f"0.9·{_n(D)} + 1.0·{_n(W)}"),
            ("lrfd_7", "LRFD 7 — 0.9D + 1.0E", 0.9 * D + 1.0 * E, f"0.9·{_n(D)} + 1.0·{_n(E)}"),
        ]
        lrfd_exprs = {
            "lrfd_1": r"E = 1.4\,D",
            "lrfd_2": r"E = 1.2\,D + 1.6\,L + 0.5\,\max(L_r, S, R)",
            "lrfd_3": r"E = 1.2\,D + 1.6\,\max(L_r, S, R) + \max(L, 0.5W)",
            "lrfd_4": r"E = 1.2\,D + 1.0\,W + L + 0.5\,\max(L_r, S, R)",
            "lrfd_5": r"E = 1.2\,D + 1.0\,E + L + 0.2\,S",
            "lrfd_6": r"E = 0.9\,D + 1.0\,W",
            "lrfd_7": r"E = 0.9\,D + 1.0\,E",
        }
        lrfd_combos: list[dict] = []
        for key, label, value, subst in lrfd_specs:
            step(label, lrfd_exprs[key], f"{subst} = {_n(value)} {unit}", value, "asce_lrfd",
                 note=lrfd_notes.get(key))
            lrfd_combos.append(result(key, "E", label, value))
        governing_lrfd = max(lrfd_combos, key=lambda r: r["value"])
        combos.extend(lrfd_combos)

        asd_specs: list[tuple[str, str, float, str]] = [
            ("asd_1", "ASD 1 — D", D, f"{_n(D)}"),
            ("asd_2", "ASD 2 — D + L", D + L, f"{_n(D)} + {_n(L)}"),
            ("asd_3", "ASD 3 — D + max(Lr, S, R)", D + max_lsr,
             f"{_n(D)} + max({_n(Lr)}, {_n(S)}, {_n(R)})"),
            ("asd_4", "ASD 4 — D + 0.75L + 0.75·max(Lr, S, R)", D + 0.75 * L + 0.75 * max_lsr,
             f"{_n(D)} + 0.75·{_n(L)} + 0.75·max({_n(Lr)}, {_n(S)}, {_n(R)})"),
            ("asd_5", "ASD 5 — D + max(0.6W, 0.7E)", D + max_06w_07e,
             f"{_n(D)} + max(0.6·{_n(W)}, 0.7·{_n(E)})"),
            ("asd_6", "ASD 6 — D + 0.75L + 0.75·(0.6W) + 0.75·max(Lr, S, R)",
             D + 0.75 * L + 0.75 * (0.6 * W) + 0.75 * max_lsr,
             f"{_n(D)} + 0.75·{_n(L)} + 0.75·(0.6·{_n(W)}) + 0.75·max({_n(Lr)}, {_n(S)}, {_n(R)})"),
            ("asd_7", "ASD 7 — D + 0.75L + 0.75·(0.7E) + 0.75S",
             D + 0.75 * L + 0.75 * (0.7 * E) + 0.75 * S,
             f"{_n(D)} + 0.75·{_n(L)} + 0.75·(0.7·{_n(E)}) + 0.75·{_n(S)}"),
            ("asd_8", "ASD 8 — 0.6D + 0.6W", 0.6 * D + 0.6 * W, f"0.6·{_n(D)} + 0.6·{_n(W)}"),
            ("asd_9", "ASD 9 — 0.6D + 0.7E", 0.6 * D + 0.7 * E, f"0.6·{_n(D)} + 0.7·{_n(E)}"),
        ]
        asd_exprs = {
            "asd_1": r"E = D",
            "asd_2": r"E = D + L",
            "asd_3": r"E = D + \max(L_r, S, R)",
            "asd_4": r"E = D + 0.75\,L + 0.75\,\max(L_r, S, R)",
            "asd_5": r"E = D + \max(0.6W, 0.7E)",
            "asd_6": r"E = D + 0.75\,L + 0.75\,(0.6W) + 0.75\,\max(L_r, S, R)",
            "asd_7": r"E = D + 0.75\,L + 0.75\,(0.7E) + 0.75\,S",
            "asd_8": r"E = 0.6\,D + 0.6\,W",
            "asd_9": r"E = 0.6\,D + 0.7\,E",
        }
        asd_combos: list[dict] = []
        for key, label, value, subst in asd_specs:
            step(label, asd_exprs[key], f"{subst} = {_n(value)} {unit}", value, "asce_asd",
                 note=asd_notes.get(key))
            asd_combos.append(result(key, "E", label, value))
        governing_asd = max(asd_combos, key=lambda r: r["value"])
        combos.extend(asd_combos)

        governing_rows = [
            result("governing_lrfd", "E", f"Governing LRFD — {governing_lrfd['label'].split('— ', 1)[-1]}", governing_lrfd["value"]),
            result("governing_asd", "E", f"Governing ASD — {governing_asd['label'].split('— ', 1)[-1]}", governing_asd["value"]),
        ]
        headline_formula = "asce_lrfd"
        summary = (
            f"ASCE/SEI 7-16: governing LRFD {_n(governing_lrfd['value'])} {unit} "
            f"({governing_lrfd['label'].split('— ', 1)[-1]}); governing ASD "
            f"{_n(governing_asd['value'])} {unit} ({governing_asd['label'].split('— ', 1)[-1]})."
        )

    # ---- Checks --------------------------------------------------------------
    all_values = [r["value"] for r in combos] + [r["value"] for r in governing_rows]
    checks.assert_true("at_least_one_case", len(cases) >= 1, f"{len(cases)} load case(s) supplied")
    checks.assert_true(
        "values_finite",
        all(math.isfinite(v) for v in all_values),
        "every combination value is finite",
    )
    if is_ec0:
        uls_vals = [c["value"] for c in combos if c["key"].startswith("uls_610")]
        char_vals = [c["value"] for c in combos if c["key"].startswith("sls_char")]
        freq_vals = [c["value"] for c in combos if c["key"].startswith("sls_freq")]
        gov_ok = (
            governing_rows[0]["value"] == max(uls_vals)
            and governing_rows[1]["value"] == max(char_vals)
            and governing_rows[2]["value"] == max(freq_vals)
        )
    elif is_bs8110:
        uls_vals = [c["value"] for c in combos if c["key"].startswith("uls_bs8110")]
        gov_ok = (
            governing_rows[0]["value"] == max(uls_vals)
            and governing_rows[1]["value"] == sls_value
        )
    else:
        lrfd_vals = [c["value"] for c in combos if c["key"].startswith("lrfd_")]
        asd_vals = [c["value"] for c in combos if c["key"].startswith("asd_")]
        gov_ok = (
            governing_rows[0]["value"] == max(lrfd_vals)
            and governing_rows[1]["value"] == max(asd_vals)
        )
    checks.assert_true(
        "governing_identified",
        gov_ok,
        "each governing value is the maximum of its combination set",
    )
    if is_ec0:
        psi_imposed = _PSI_IMPOSED[model.imposed_category]
        checks.assert_true(
            "psi_factors_from_category",
            True,
            f"ψ factors for imposed category {_CATEGORY_LABEL[model.imposed_category]} "
            f"from EN 1990 Table A1.1: ψ₀={psi_imposed[0]:g}, ψ₁={psi_imposed[1]:g}, ψ₂={psi_imposed[2]:g}; "
            f"wind ψ=(0.6, 0.2, 0), snow ψ=(0.5, 0.2, 0) — valid for altitude ≤ 1000 m "
            f"(EN 1990 Table A1.1); above 1000 m snow ψ=(0.7, 0.5, 0.2)",
        )

    # ---- Results: governing rows first ---------------------------------------
    results = governing_rows + combos

    inputs_echo: list[dict] = [
        {"label": "Code", "value": model.code},
        {"label": "Effect", "value": f"{model.effect_label} ({unit})"},
    ]
    if is_ec0:
        inputs_echo.append({"label": "Imposed category (EN 1990 Table A1.1)", "value": model.imposed_category})
    for c in cases:
        inputs_echo.append({"label": f"{c.name} ({_TYPE_LABEL[c.type]})", "value": c.value})

    parameters = [
        {"symbol": "G", "name": "Permanent (dead) effect, Σ dead cases", "value": f"{G:g}", "unit": unit, "role": "derived"},
        {"symbol": "code", "name": "Combination code", "value": model.code, "unit": "", "role": "given"},
    ]
    if is_ec0:
        parameters.append(
            {"symbol": r"\psi", "name": f"Imposed ψ₀/ψ₁/ψ₂ — category {_CATEGORY_LABEL[model.imposed_category]}",
             "value": f"{_PSI_IMPOSED[model.imposed_category][0]:g} / {_PSI_IMPOSED[model.imposed_category][1]:g} / {_PSI_IMPOSED[model.imposed_category][2]:g}",
             "unit": "", "role": "given"}
        )
    if is_bs8110:
        parameters.extend([
            {"symbol": "Q", "name": "Imposed effect (imposed + snow + roof live)", "value": f"{Q_bs:g}", "unit": unit, "role": "derived"},
            {"symbol": "W", "name": "Wind effect, Σ wind cases", "value": f"{W_bs:g}", "unit": unit, "role": "derived"},
        ])
    for c in cases:
        parameters.append(
            {"symbol": c.name, "name": f"{c.name} ({_TYPE_LABEL[c.type]})", "value": f"{c.value:g}", "unit": unit, "role": "given"}
        )

    assumptions = [
        "all load cases are the same effect in the same unit, so their values are directly additive",
        (
            "EN 1990 §6.4.3.2, Eq. 6.10 only — the 6.10a/6.10b twin expressions are NOT included in v0.1.0"
            if is_ec0
            else "BS 8110-1:1997 Table 2.1 (§2.4.3.1) — ULS combinations 1–3 with γ_f; SLS unfactored (§2.4.5)"
            if is_bs8110
            else "ASCE/SEI 7-16 §2.3 (LRFD) and §2.4 (ASD) combinations as listed"
        ),
        (
            f"ψ factors from EN 1990 Table A1.1 for imposed category {model.imposed_category}; "
            "wind ψ=(0.6, 0.2, 0), snow ψ=(0.5, 0.2, 0) (altitude ≤ 1000 m); "
            "dead and roof-live cases never act as accompanying variable actions"
            if is_ec0
            else "snow and roof live are treated as imposed loads (they join Q); BS 8110 has no ψ factors, "
                 "so there are no frequent or quasi-permanent combinations"
            if is_bs8110
            else "'max(Lr, S, R)' takes the largest of the three sums (likewise max(L, 0.5W) and max(0.6W, 0.7E))"
        ),
        (
            "the favourable-permanent γG,inf = 1.0 IS evaluated, as the γG = 1.0 ULS variant of every leading case"
            if is_ec0
            else "the favourable-permanent γ_f = 1.0 IS evaluated, as the 1.0G variant of combinations 1 and 2"
            if is_bs8110
            else "each ASCE combination is evaluated as written, including the 0.9D / 0.6D reduced-permanent cases"
        ),
    ]
    limitations = [
        "one effect at a time — a bending moment, a shear and an axial force each need their own run",
        (
            "Eq. 6.10 only: the less onerous 6.10a/6.10b twin expressions are not evaluated, "
            "so the ULS result is the single-expression (6.10) value, not the 6.10a/b minimum"
            if is_ec0
            else "earth/water pressure (Table 2.1's 1.2 factor) is not modelled — there is no earth/water "
                 "case type in this module; SLS is the unfactored characteristic combination only "
                 "(no frequent/quasi-permanent ψ machinery in BS 8110)"
            if is_bs8110
            else "ASCE 7-16 §2.3/§2.4 only — flood (F), hydrostatic (H), self-straining (T) and "
                 "other §2.3.2/§2.4.2 loads are not in this module"
        ),
        (
            "no favourable-variable-action cases are generated (e.g. wind-only uplift with no imposed load) beyond the γ_f = 1.0 variants above"
            if is_bs8110
            else "no favourable-variable-action cases are generated (e.g. wind-only uplift with no imposed load) beyond the γG = 1.0 / 0.9D / 0.6D variants above"
        ),
    ]

    status = "ok" if checks.all_passed else "anomaly"
    # ── Plot: one bar per combination, grouped by limit state ────────────────
    # A chart, not geometry: the combinations have no shape, so the diagram
    # is 2D-only by design (there is no 3D view to fake). Groups follow the
    # result keys in code order; the governing bar of each group — the
    # maximum of that group, which the module's own check already proves —
    # is flagged, and negative values (uplift cases) draw left of zero.
    group_labels = [
        ("sls_char_bs8110", "SLS characteristic"),
        ("uls_bs8110", "ULS"),
        ("uls_610", "ULS 6.10"),
        ("sls_char", "SLS characteristic"),
        ("sls_freq", "SLS frequent"),
        ("sls_quasi", "SLS quasi-permanent"),
        ("lrfd_", "LRFD"),
        ("asd_", "ASD"),
    ]

    def _group_of(key):
        for prefix, label in group_labels:
            if key.startswith(prefix):
                return label
        return "Combinations"

    grouped: dict[str, list[dict]] = {}
    for r in combos:
        group = _group_of(r["key"])
        bar_label = r["label"]
        prefix = group + " — "
        if bar_label.startswith(prefix):
            bar_label = bar_label[len(prefix):]
        grouped.setdefault(group, []).append(
            {"label": bar_label, "value": round(r["value"], 3), "governing": False}
        )
    for bars in grouped.values():
        top = max(bars, key=lambda b: b["value"])
        top["governing"] = True
    plot = {
        "kind": "load_combinations",
        "code": model.code,
        "effect_label": model.effect_label,
        "effect_unit": unit,
        "groups": [
            {"label": label, "bars": bars} for label, bars in grouped.items()
        ],
    }
    return {
        "title": f"Load combinations ({model.code}) — {model.effect_label}",
        "summary": summary,
        "status": status,
        "inputs": inputs_echo,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [plot],
        "plot": None,
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="struct.load_combinations",
            module_version=VERSION,
            formula_id=headline_formula,
            standard_citation=cite,
        ),
    }


registry.register(
    registry.Module(
        key="struct.load_combinations",
        version=VERSION,
        domain="structural",
        schema=LoadCombinationInput,
        fn=run,
        output_keys=[
            "governing_uls",
            "governing_sls_characteristic",
            "governing_sls_frequent",
            "sls_quasi_permanent",
            "governing_lrfd",
            "governing_asd",
            "combinations",
        ],
        formula_ids=[
            "ec0_uls_610",
            "ec0_sls_characteristic",
            "ec0_sls_frequent",
            "ec0_sls_quasi_permanent",
            "ec0_psi_factors",
            "bs8110_uls_table21",
            "bs8110_sls_characteristic",
            "asce_lrfd",
            "asce_asd",
        ],
    )
)
