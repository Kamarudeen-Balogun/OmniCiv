"""Shared classroom derivations — the hidden-homework front end (H1–H5).

Every design module used to ask for the *finished* number: one pre-factored
w_Ed/M_Ed/N_Ed, an effective depth d, a steel area in mm², ten typed section
properties. Exam questions give the *givens* instead: component loads in
kN/m², h + cover + bar diameter, "4T20", "UB 457×191×67". This module is
the one shared front end that turns givens into the finished numbers, with
the worked steps in classroom order (givens → combine loads → design/check)
so the trace reads like the teacher's board.

The functions here are pure arithmetic over published values — they never
invent a number:

* **Load build-up (H1)** — components → G_k/Q_k → the governing code
  combination → w_Ed / w_SLS, plus the elastic effect (M_Ed / V_Ed) for a
  single span. The combination factors are the same ones
  ``struct.load_combinations`` evaluates (BS 8110-1 Table 2.1, EN 1990
  Eq. 6.10, ASCE/SEI 7-16 LRFD/ASD); the build-up takes the governing
  value and states which combination governed.
* **Effective depth (H2)** — d = h − cover − Ø/2 (one layer), or
  h − cover − 3Ø/2 (two layers, inner layer centroid).
* **Bars (H3)** — bar areas from BS 4449 Table 7 (πØ²/4, the same table
  Phase 2 publishes); "4T20" → 1,256 mm²; "T12 @ 150" → 753 mm²/m; and
  the reverse — propose the smallest-excess arrangement meeting A_s,req.
* **Steel sections (H4)** — UB/UC properties from the BS 4-1:1993
  section tables (MESteel BS 4-1 tables; A/I_x/Z_x/S_x cross-checked
  against the metpro BS 4-1 table, and the UB 457×191×67 row matches the
  module's published-properties golden exactly), plus the Blueprints
  I-section families (IPE/HEA/HEB/HEM) the ``frame`` module already uses.
* **Self-weight (H5)** — the build-up takes a self-weight value as a dead
  component; the calling module computes it from its own dimensions
  (slab 25 kN/m³ × h, beam section mass × g) and shows it as the first
  dead line, so the rule is the same everywhere: included, and shown.

Direct values always keep working: a question that already gives
w_Ed / d / A_s / the ten properties runs exactly as it does today, with
no extra questions asked.
"""
from __future__ import annotations

import math
import re
from functools import lru_cache

# ── Bar areas (H3) ────────────────────────────────────────────────────────────
# BS 4449 Table 7 — area πØ²/4 (mm²) and mass (kg/m); the same table the
# Phase 2 reference pages publish (apps/web/src/lib/data/tables-engine.ts).
BAR_AREAS_MM2: dict[int, float] = {
    6: 28.3,
    8: 50.3,
    10: 78.5,
    12: 113.0,
    16: 201.0,
    20: 314.0,
    25: 491.0,
    32: 804.0,
    40: 1257.0,
    50: 1963.0,
}
BAR_MASS_KG_M: dict[int, float] = {
    6: 0.222,
    8: 0.395,
    10: 0.617,
    12: 0.888,
    16: 1.58,
    20: 2.47,
    25: 3.85,
    32: 6.31,
    40: 9.86,
    50: 15.4,
}
# Diameters a teacher proposes for beams (and slabs, for spacing).
_PROPOSE_DIAS = (12, 16, 20, 25, 32)


def bar_area(dia_mm: int) -> float:
    """Area of one bar, mm² (BS 4449 Table 7)."""
    if dia_mm not in BAR_AREAS_MM2:
        raise ValueError(
            f"bar diameter {dia_mm} mm is not a standard BS 4449 size "
            f"(standard sizes: {', '.join(str(d) for d in BAR_AREAS_MM2)})"
        )
    return BAR_AREAS_MM2[dia_mm]


def bars_area(n_bars: int, dia_mm: int) -> float:
    """Area of n bars of one diameter, mm²."""
    if n_bars < 1:
        raise ValueError("bar count must be at least 1")
    return n_bars * bar_area(dia_mm)


def area_from_spacing(dia_mm: int, spacing_mm: float) -> float:
    """Steel per metre of strip from bars at centres, mm²/m."""
    if spacing_mm <= 0:
        raise ValueError("bar spacing must be positive")
    return 1000.0 * bar_area(dia_mm) / spacing_mm


_BAR_COUNT_RE = re.compile(
    r"^\s*(\d{1,2})\s*(?:T|No\.?|nos\.?|bars?)?\s*[-×x]?\s*(\d{1,2})\s*(?:mm)?\s*$",
    re.IGNORECASE,
)
_BAR_SPACING_RE = re.compile(
    r"^\s*T?\s*(\d{1,2})\s*(?:mm)?\s*@\s*(\d{2,4})\s*(?:mm)?(?:\s*c/?c\.?)?\s*$",
    re.IGNORECASE,
)


def parse_bar_spec(text: str) -> dict:
    """Parse a classroom bar specification.

    Accepts ``"4T20"``, ``"4 T 20"``, ``"4 No. 20"``, ``"4-20mm"`` (count
    form) and ``"T12 @ 150"``, ``"12 @ 150 c/c"`` (spacing form).
    Returns ``{"kind": "count", "n": 4, "dia": 20, "area": 1256.0}`` or
    ``{"kind": "spacing", "dia": 12, "spacing": 150, "area_per_m": 753.3}``.
    """
    if not isinstance(text, str) or not text.strip():
        raise ValueError("bar specification must be a non-empty string")
    m = _BAR_SPACING_RE.match(text)
    if m:
        dia, spacing = int(m.group(1)), float(m.group(2))
        if dia not in BAR_AREAS_MM2:
            raise ValueError(f"bar diameter {dia} mm is not a standard BS 4449 size")
        if not 50.0 <= spacing <= 1000.0:
            raise ValueError(f"bar spacing {spacing:g} mm is outside 50–1000 mm")
        return {
            "kind": "spacing",
            "dia": dia,
            "spacing": spacing,
            "area_per_m": round(area_from_spacing(dia, spacing), 1),
            "label": f"T{dia} @ {spacing:g}",
        }
    m = _BAR_COUNT_RE.match(text)
    if m:
        n, dia = int(m.group(1)), int(m.group(2))
        if dia not in BAR_AREAS_MM2:
            raise ValueError(f"bar diameter {dia} mm is not a standard BS 4449 size")
        if not 1 <= n <= 100:
            raise ValueError(f"bar count {n} is outside 1–100")
        return {"kind": "count", "n": n, "dia": dia, "area": round(bars_area(n, dia), 1), "label": f"{n}T{dia}"}
    raise ValueError(
        f"could not read bar specification {text!r} — use e.g. \"4T20\" or \"T12 @ 150\""
    )


def propose_bars(as_req_mm2: float) -> dict:
    """Propose a bar arrangement meeting A_s,req (beams/columns/footings).

    Searches diameters 12–32 mm with 2–10 bars and picks the smallest
    excess (A_s,prov / A_s,req), tie-broken by fewer bars. The proposal is
    a suggestion the student can change, never a forced choice.
    """
    if as_req_mm2 <= 0:
        raise ValueError("required steel area must be positive")
    best: dict | None = None
    for dia in _PROPOSE_DIAS:
        a_bar = BAR_AREAS_MM2[dia]
        for n in range(2, 11):
            as_prov = n * a_bar
            if as_prov < as_req_mm2:
                continue
            excess = as_prov / as_req_mm2 - 1.0
            key = (excess, n)
            if best is None or key < best["_key"]:
                best = {"_key": key, "n": n, "dia": dia, "as_prov": round(as_prov, 1)}
    if best is None:  # A_s,req above 10×804 mm² — widen the search.
        dia = 40
        n = math.ceil(as_req_mm2 / BAR_AREAS_MM2[dia])
        best = {"_key": (0.0, n), "n": n, "dia": dia, "as_prov": round(n * BAR_AREAS_MM2[dia], 1)}
    del best["_key"]
    best["label"] = f"{best['n']}T{best['dia']}"
    return best


def propose_bar_spacing(as_req_per_m: float) -> dict:
    """Propose bars at centres meeting A_s,req per metre (slabs).

    Searches diameters 10–20 mm with spacings in 25 mm steps (100–300 mm)
    and picks the smallest excess. Spacing is rounded DOWN so the provided
    steel never falls below the required steel.
    """
    if as_req_per_m <= 0:
        raise ValueError("required steel per metre must be positive")
    best: dict | None = None
    for dia in (10, 12, 16, 20):
        a_bar = BAR_AREAS_MM2[dia]
        spacing = math.floor(1000.0 * a_bar / as_req_per_m / 25.0) * 25.0
        spacing = min(max(spacing, 100.0), 300.0)
        as_prov = area_from_spacing(dia, spacing)
        if as_prov < as_req_per_m:
            continue
        excess = as_prov / as_req_per_m - 1.0
        key = (excess, dia)
        if best is None or key < best["_key"]:
            best = {
                "_key": key,
                "dia": dia,
                "spacing": spacing,
                "as_prov": round(as_prov, 1),
            }
    if best is None:  # Very heavy steel — fall back to the closest spacing.
        dia, spacing = 20, 100.0
        best = {
            "_key": (0.0, dia),
            "dia": dia,
            "spacing": spacing,
            "as_prov": round(area_from_spacing(dia, spacing), 1),
        }
    del best["_key"]
    best["label"] = f"T{best['dia']} @ {best['spacing']:g}"
    return best


def propose_link_bars(asw_s_req: float) -> dict:
    """Propose link bars for a required A_sw/s (shear design).

    Searches 2-leg links of T8–T16 at 25 mm spacing steps (100–300 mm)
    and picks the smallest excess. Two-leg links are the classroom
    default; a 4-leg link set is the same arrangement with twice the area.
    """
    if asw_s_req <= 0:
        raise ValueError("required A_sw/s must be positive")
    best: dict | None = None
    for dia in (8, 10, 12, 16):
        a_bar = BAR_AREAS_MM2[dia]
        for spacing in range(100, 301, 25):
            asw_s_prov = 2.0 * a_bar / spacing
            if asw_s_prov < asw_s_req:
                continue
            excess = asw_s_prov / asw_s_req - 1.0
            key = (excess, dia)
            if best is None or key < best["_key"]:
                best = {
                    "_key": key,
                    "dia": dia,
                    "spacing": float(spacing),
                    "legs": 2,
                    "asw_s_prov": round(asw_s_prov, 4),
                }
    if best is None:  # Very heavy shear — fall back to the closest spacing.
        best = {
            "_key": (0.0, 16),
            "dia": 16,
            "spacing": 100.0,
            "legs": 2,
            "asw_s_prov": round(2.0 * BAR_AREAS_MM2[16] / 100.0, 4),
        }
    del best["_key"]
    best["label"] = f"T{best['dia']} @ {best['spacing']:g}, 2 legs"
    return best


# ── Effective depth (H2) ──────────────────────────────────────────────────────
def effective_depth(h_mm: float, cover_mm: float, bar_dia_mm: int, layers: int = 1) -> dict:
    """Effective depth from the stated section.

    One layer:  d = h − cover − Ø/2. Two layers (the inner layer governs):
    d = h − cover − 3Ø/2. ``cover`` is the nominal cover to the bar surface.
    """
    if h_mm <= 0 or cover_mm < 0 or bar_dia_mm <= 0:
        raise ValueError("h, cover and bar diameter must be positive (cover may be 0)")
    if bar_dia_mm not in BAR_AREAS_MM2:
        raise ValueError(f"bar diameter {bar_dia_mm} mm is not a standard BS 4449 size")
    if layers not in (1, 2):
        raise ValueError("layers must be 1 or 2")
    if layers == 1:
        d = h_mm - cover_mm - bar_dia_mm / 2.0
        formula = r"d = h - c - \phi/2"
        subst = f"{h_mm:g} − {cover_mm:g} − {bar_dia_mm:g}/2"
    else:
        d = h_mm - cover_mm - 1.5 * bar_dia_mm
        formula = r"d = h - c - 3\phi/2"
        subst = f"{h_mm:g} − {cover_mm:g} − 3·{bar_dia_mm:g}/2"
    if d <= 0:
        raise ValueError(
            f"effective depth would be {d:g} mm — h ({h_mm:g}) must exceed "
            f"cover ({cover_mm:g}) plus the bar allowance"
        )
    return {"d": round(d, 1), "formula": formula, "substituted": subst}


# ── Load build-up (H1) ────────────────────────────────────────────────────────
# Single-span elastic coefficients (moment at midspan, moment at the support,
# shear) — the same closed-form results rc_slab uses in its _SUPPORT table.
_SUPPORT_COEFFS: dict[str, tuple[float, float, float]] = {
    "simply_supported": (1.0 / 8.0, 0.0, 1.0 / 2.0),
    "one_end_continuous": (9.0 / 128.0, 1.0 / 8.0, 5.0 / 8.0),
    "both_ends_continuous": (1.0 / 24.0, 1.0 / 12.0, 1.0 / 2.0),
    "cantilever": (0.0, 1.0 / 2.0, 1.0),
}
_SUPPORT_LABEL = {
    "simply_supported": "simply supported",
    "one_end_continuous": "one end continuous (propped cantilever)",
    "both_ends_continuous": "both ends continuous (fixed–fixed)",
    "cantilever": "cantilever",
}
# EN 1990 Table A1.1 ψ₀/ψ₁/ψ₂ for the imposed-load category (same table
# struct.load_combinations uses); wind ψ = (0.6, 0.2, 0), snow ψ = (0.5, 0.2, 0).
_PSI_IMPOSED: dict[str, tuple[float, float, float]] = {
    "A": (0.7, 0.5, 0.3),
    "B": (0.7, 0.5, 0.3),
    "C": (0.7, 0.7, 0.6),
    "D": (0.7, 0.7, 0.6),
    "E": (1.0, 0.9, 0.8),
    "H": (0.0, 0.0, 0.0),
}
_PSI_FIXED: dict[str, tuple[float, float, float]] = {
    "wind": (0.6, 0.2, 0.0),
    "snow": (0.5, 0.2, 0.0),
    "roof_live": (0.0, 0.0, 0.0),
}
_CITATIONS = {
    "BS8110": "BS 8110-1:1997, Table 2.1 (§2.4.3.1)",
    "EC2": "EN 1990:2002, §6.4.3.2 (Eq. 6.10)",
    "ACI": "ASCE/SEI 7-16, §2.3 (LRFD) / §2.4 (ASD)",
}
# Steel codes use the same combination factors as their concrete siblings
# (BS 5950-1 Table 2 shares BS 8110's 1.4/1.6; EC3 and AISC sit on EN 1990
# and ASCE 7) — the caller passes its own citation for the step text.
_CODE_MAP = {"BS5950": "BS8110", "EC3": "EC2", "AISC": "ACI"}
_KIND_LABEL = {
    "dead": "dead",
    "imposed": "imposed",
    "wind": "wind",
    "snow": "snow",
    "roof_live": "roof live",
}


def _n(v: float) -> str:
    return f"{v:g}"


def compute_load_buildup(
    components: list[dict],
    code: str,
    unit: str,
    *,
    self_weight: float | None = None,
    self_weight_label: str | None = None,
    span_mm: float | None = None,
    support: str = "simply_supported",
    effect: str = "none",
    imposed_category: str = "C",
    citation: str | None = None,
) -> dict:
    """Combine component loads into the design load (and effect), classroom order.

    ``components`` is a list of ``{"label", "kind", "value"}`` with kind in
    dead / imposed / wind / snow / roof_live and value in ``unit`` (kN/m²,
    kN/m or kN — the design load's unit). ``self_weight``, when given, is
    added to the permanent load as its own dead line. When ``effect`` is
    ``"moment"`` or ``"shear"``, ``span_mm`` + ``support`` convert the
    design load into M_Ed / V_Ed by the single-span elastic coefficients.

    Returns G_k, Q_k, W_k, w_ed, w_sls, the governing combination labels,
    M_Ed / V_Ed when requested, and the worked ``steps`` (in the engine's
    step dict shape) for the caller to prepend to its own trace.
    """
    if code not in _CITATIONS and code not in _CODE_MAP:
        raise ValueError(f"unknown code {code!r} for the load build-up (BS8110, EC2, ACI, BS5950, EC3, AISC)")
    code = _CODE_MAP.get(code, code)
    if not components:
        raise ValueError("the load build-up needs at least one component load")
    # Accept plain dicts or the LoadComponent Pydantic model.
    components = [
        c if isinstance(c, dict) else {"label": c.label, "kind": c.kind, "value": c.value}
        for c in components
    ]
    if effect not in ("none", "moment", "shear"):
        raise ValueError(f"unknown effect {effect!r} (none, moment, shear)")
    if effect != "none" and (span_mm is None or span_mm <= 0):
        raise ValueError("a moment/shear effect needs the span")
    if support not in _SUPPORT_COEFFS:
        raise ValueError(f"unknown support {support!r}")
    cite = citation or _CITATIONS[code]

    dead = [c for c in components if c["kind"] == "dead"]
    imposed = [c for c in components if c["kind"] == "imposed"]
    wind = [c for c in components if c["kind"] == "wind"]
    snow = [c for c in components if c["kind"] == "snow"]
    roof_live = [c for c in components if c["kind"] == "roof_live"]
    G = sum(c["value"] for c in dead) + (self_weight or 0.0)
    Q = sum(c["value"] for c in imposed)
    W = sum(c["value"] for c in wind)
    S = sum(c["value"] for c in snow)
    Lr = sum(c["value"] for c in roof_live)

    steps: list[dict] = []

    def step(label, expression, substituted, value, formula_id, note=None):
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

    # 1 — characteristic permanent load.
    g_terms: list[str] = []
    if self_weight is not None:
        g_terms.append(f"{self_weight_label or 'self-weight'} {_n(self_weight)}")
    g_terms += [f"{c['label']} {_n(c['value'])}" for c in dead]
    step(
        "Characteristic permanent load G_k",
        r"G_k = \sum G_{k,i}",
        (" + ".join(g_terms) if g_terms else "0") + f" = {_n(G)} {unit}",
        G,
        "load_buildup_gk",
    )
    # 2 — characteristic variable loads, one step per type present.
    var_terms: list[tuple[str, float, str]] = []
    if imposed:
        var_terms.append(("imposed", Q, " + ".join(f"{c['label']} {_n(c['value'])}" for c in imposed)))
    if wind:
        var_terms.append(("wind", W, " + ".join(f"{c['label']} {_n(c['value'])}" for c in wind)))
    if snow:
        var_terms.append(("snow", S, " + ".join(f"{c['label']} {_n(c['value'])}" for c in snow)))
    if roof_live:
        var_terms.append(("roof live", Lr, " + ".join(f"{c['label']} {_n(c['value'])}" for c in roof_live)))
    for label, value, terms in var_terms:
        symbol = {"imposed": "Q_k", "wind": "W_k", "snow": "S_k", "roof live": "L_{r,k}"}[label]
        step(
            f"Characteristic {label} load {symbol}",
            rf"{symbol} = \sum {symbol}_i",
            f"{terms} = {_n(value)} {unit}",
            value,
            "load_buildup_qk",
        )

    # 3 — governing ULS combination and SLS combination.
    if code == "BS8110":
        # BS 8110-1 Table 2.1: ULS 1 (1.4G+1.6Q), ULS 2 (1.4G+1.4W),
        # ULS 3 (1.2G+1.2Q+1.2W), each with the favourable-permanent variant.
        cands: list[tuple[str, str, float]] = [
            ("ULS 1 — 1.4G + 1.6Q", r"w_{Ed} = 1.4\,G_k + 1.6\,Q_k",
             1.4 * G + 1.6 * Q),
            ("ULS 1 — 1.0G + 1.6Q", r"w_{Ed} = 1.0\,G_k + 1.6\,Q_k",
             1.0 * G + 1.6 * Q),
        ]
        if W > 0:
            cands += [
                ("ULS 2 — 1.4G + 1.4W", r"w_{Ed} = 1.4\,G_k + 1.4\,W_k",
                 1.4 * G + 1.4 * W),
                ("ULS 2 — 1.0G + 1.4W", r"w_{Ed} = 1.0\,G_k + 1.4\,W_k",
                 1.0 * G + 1.4 * W),
            ]
        if W > 0 and Q > 0:
            cands.append(
                ("ULS 3 — 1.2G + 1.2Q + 1.2W", r"w_{Ed} = 1.2\,G_k + 1.2\,Q_k + 1.2\,W_k",
                 1.2 * G + 1.2 * Q + 1.2 * W)
            )
        gov_label, gov_expr, w_ed = max(cands, key=lambda c: c[2])
        gov_subst = {
            "ULS 1 — 1.4G + 1.6Q": f"1.4·{_n(G)} + 1.6·{_n(Q)}",
            "ULS 1 — 1.0G + 1.6Q": f"1.0·{_n(G)} + 1.6·{_n(Q)}",
            "ULS 2 — 1.4G + 1.4W": f"1.4·{_n(G)} + 1.4·{_n(W)}",
            "ULS 2 — 1.0G + 1.4W": f"1.0·{_n(G)} + 1.4·{_n(W)}",
            "ULS 3 — 1.2G + 1.2Q + 1.2W": f"1.2·{_n(G)} + 1.2·{_n(Q)} + 1.2·{_n(W)}",
        }[gov_label]
        step(
            f"Design load w_Ed — governing combination ({gov_label})",
            gov_expr,
            f"{gov_subst} = {_n(w_ed)} {unit}",
            w_ed,
            "load_buildup_uls",
            note="Governing (largest) of the Table 2.1 ULS combinations evaluated.",
        )
        w_sls = G + Q + W
        step(
            "Serviceability load w_SLS — unfactored (BS 8110-1 §2.4.5)",
            r"w_{SLS} = G_k + Q_k + W_k",
            f"{_n(G)} + {_n(Q)} + {_n(W)} = {_n(w_sls)} {unit}",
            w_sls,
            "load_buildup_sls",
            note="All factors 1.0 (unfactored) — BS 8110 has no ψ factors.",
        )
        gov_sls_label = "SLS characteristic — unfactored"
    elif code == "EC2":
        # EN 1990 Eq. 6.10: one leading variable case at a time, γ_G in
        # {1.35, 1.0}; accompanying cases at ψ₀.
        var_cases: list[tuple[str, float, tuple[float, float, float]]] = []
        if imposed:
            var_cases.append(("imposed", Q, _PSI_IMPOSED[imposed_category]))
        if wind:
            var_cases.append(("wind", W, _PSI_FIXED["wind"]))
        if snow:
            var_cases.append(("snow", S, _PSI_FIXED["snow"]))
        if roof_live:
            var_cases.append(("roof live", Lr, _PSI_FIXED["roof_live"]))
        uls_cands: list[tuple[str, str, float, str]] = []
        sls_cands: list[tuple[str, str, float, str]] = []
        for lead_label, lead_val, lead_psi in var_cases:
            others = [(l, v, p) for (l, v, p) in var_cases if l != lead_label]
            for gamma_g in (1.35, 1.0):
                accomp = sum(p[0] * v for (_, v, p) in others)
                value = gamma_g * G + 1.5 * lead_val + 1.5 * accomp
                terms = f"{_n(gamma_g)}·{_n(G)} + 1.5·{_n(lead_val)}"
                for (_, v, p) in others:
                    terms += f" + 1.5·{_n(p[0])}·{_n(v)}"
                uls_cands.append(
                    (f"ULS 6.10 — {lead_label} leading, γ_G = {_n(gamma_g)}",
                     r"E_d = \gamma_G\,G_k + 1.5\,Q_{lead} + 1.5\sum \psi_{0,i}\,Q_i",
                     value, terms)
                )
            accomp = sum(p[0] * v for (_, v, p) in others)
            value = G + lead_val + accomp
            terms = f"{_n(G)} + {_n(lead_val)}"
            for (_, v, p) in others:
                terms += f" + {_n(p[0])}·{_n(v)}"
            sls_cands.append(
                (f"SLS characteristic — {lead_label} leading",
                 r"E = G_k + Q_{lead} + \sum \psi_{0,i}\,Q_i",
                 value, terms)
            )
        if not var_cases:
            uls_cands = [("ULS 6.10 — permanent loads only, γ_G = 1.35",
                          r"E_d = \gamma_G\,G_k", 1.35 * G, f"1.35·{_n(G)}")]
            sls_cands = [("SLS characteristic — permanent loads only",
                          r"E = G_k", G, f"{_n(G)}")]
        gov_label, gov_expr, w_ed, gov_terms = max(uls_cands, key=lambda c: c[2])
        step(
            f"Design load w_Ed — governing combination ({gov_label})",
            gov_expr,
            f"{gov_terms} = {_n(w_ed)} {unit}",
            w_ed,
            "load_buildup_uls",
            note="Governing (largest) of the Eq. 6.10 combinations evaluated (6.10a/6.10b twin expressions not evaluated).",
        )
        gov_sls_label, gov_sls_expr, w_sls, gov_sls_terms = max(sls_cands, key=lambda c: c[2])
        step(
            f"Serviceability load w_SLS — governing combination ({gov_sls_label})",
            gov_sls_expr,
            f"{gov_sls_terms} = {_n(w_sls)} {unit}",
            w_sls,
            "load_buildup_sls",
        )
    else:  # ACI — ASCE/SEI 7-16 LRFD (ULS) and ASD (SLS).
        max_lsr = max(Lr, S, 0.0)
        max_l_half_w = max(Q, 0.5 * W)
        lrfd: list[tuple[str, str, float, str]] = [
            ("LRFD 1 — 1.4D", r"E = 1.4\,D", 1.4 * G, f"1.4·{_n(G)}"),
            ("LRFD 2 — 1.2D + 1.6L + 0.5·max(Lr, S, R)",
             r"E = 1.2\,D + 1.6\,L + 0.5\,\max(L_r, S, R)",
             1.2 * G + 1.6 * Q + 0.5 * max_lsr,
             f"1.2·{_n(G)} + 1.6·{_n(Q)} + 0.5·max({_n(Lr)}, {_n(S)}, 0)"),
            ("LRFD 3 — 1.2D + 1.6·max(Lr, S, R) + max(L, 0.5W)",
             r"E = 1.2\,D + 1.6\,\max(L_r, S, R) + \max(L, 0.5W)",
             1.2 * G + 1.6 * max_lsr + max_l_half_w,
             f"1.2·{_n(G)} + 1.6·max({_n(Lr)}, {_n(S)}, 0) + max({_n(Q)}, 0.5·{_n(W)})"),
        ]
        if W > 0:
            lrfd += [
                ("LRFD 4 — 1.2D + 1.0W + L + 0.5·max(Lr, S, R)",
                 r"E = 1.2\,D + 1.0\,W + L + 0.5\,\max(L_r, S, R)",
                 1.2 * G + 1.0 * W + Q + 0.5 * max_lsr,
                 f"1.2·{_n(G)} + 1.0·{_n(W)} + {_n(Q)} + 0.5·max({_n(Lr)}, {_n(S)}, 0)"),
                ("LRFD 6 — 0.9D + 1.0W", r"E = 0.9\,D + 1.0\,W",
                 0.9 * G + 1.0 * W, f"0.9·{_n(G)} + 1.0·{_n(W)}"),
            ]
        gov_label, gov_expr, w_ed, gov_terms = max(lrfd, key=lambda c: c[2])
        step(
            f"Design load w_Ed — governing combination ({gov_label})",
            gov_expr,
            f"{gov_terms} = {_n(w_ed)} {unit}",
            w_ed,
            "load_buildup_uls",
            note="Governing (largest) of the ASCE 7-16 LRFD combinations evaluated.",
        )
        asd: list[tuple[str, str, float, str]] = [
            ("ASD 2 — D + L", r"E = D + L", G + Q, f"{_n(G)} + {_n(Q)}"),
            ("ASD 3 — D + max(Lr, S, R)", r"E = D + \max(L_r, S, R)",
             G + max_lsr, f"{_n(G)} + max({_n(Lr)}, {_n(S)}, 0)"),
            ("ASD 4 — D + 0.75L + 0.75·max(Lr, S, R)",
             r"E = D + 0.75\,L + 0.75\,\max(L_r, S, R)",
             G + 0.75 * Q + 0.75 * max_lsr,
             f"{_n(G)} + 0.75·{_n(Q)} + 0.75·max({_n(Lr)}, {_n(S)}, 0)"),
        ]
        if W > 0:
            asd.append(
                ("ASD 6 — D + 0.75L + 0.75·(0.6W) + 0.75·max(Lr, S, R)",
                 r"E = D + 0.75\,L + 0.75\,(0.6W) + 0.75\,\max(L_r, S, R)",
                 G + 0.75 * Q + 0.75 * (0.6 * W) + 0.75 * max_lsr,
                 f"{_n(G)} + 0.75·{_n(Q)} + 0.75·(0.6·{_n(W)}) + 0.75·max({_n(Lr)}, {_n(S)}, 0)")
            )
        gov_sls_label, gov_sls_expr, w_sls, gov_sls_terms = max(asd, key=lambda c: c[2])
        step(
            f"Serviceability load w_SLS — governing combination ({gov_sls_label})",
            gov_sls_expr,
            f"{gov_sls_terms} = {_n(w_sls)} {unit}",
            w_sls,
            "load_buildup_sls",
        )

    out: dict = {
        "G_k": round(G, 3),
        "Q_k": round(Q, 3),
        "W_k": round(W, 3),
        "w_ed": round(w_ed, 3),
        "w_sls": round(w_sls, 3),
        "governing_uls": gov_label,
        "governing_sls": gov_sls_label,
        "steps": steps,
    }
    # 4 — effect conversion for a single span under the uniform design load.
    if effect != "none":
        L_m = span_mm / 1000.0
        c_span, c_sup, c_shear = _SUPPORT_COEFFS[support]
        if effect == "moment":
            c_gov = max(c_span, c_sup)
            m_ed = c_gov * w_ed * L_m ** 2
            where = "midspan" if c_span >= c_sup else "support"
            step(
                f"Design moment M_Ed ({_SUPPORT_LABEL[support]})",
                r"M_{Ed} = c\,w_{Ed}\,L^{2}",
                f"{_n(c_gov)}·{_n(w_ed)}·{_n(L_m)}² = {_n(m_ed)} kN·m (governing, at the {where})",
                m_ed,
                "load_buildup_moment",
                note="Single-span elastic analysis under the uniform design load.",
            )
            out["m_ed"] = round(m_ed, 3)
        else:
            v_ed = c_shear * w_ed * L_m
            step(
                f"Design shear V_Ed ({_SUPPORT_LABEL[support]})",
                r"V_{Ed} = c_V\,w_{Ed}\,L",
                f"{_n(c_shear)}·{_n(w_ed)}·{_n(L_m)} = {_n(v_ed)} kN",
                v_ed,
                "load_buildup_shear",
                note="Single-span elastic analysis under the uniform design load.",
            )
            out["v_ed"] = round(v_ed, 3)
    return out


# ── Steel sections (H4) ───────────────────────────────────────────────────────
# UB/UC properties to BS 4-1:1993, from the MESteel BS 4-1 section tables
# (mesteel.com — "UB British universal beams (BS 4-1)" and "UC British
# universal columns (BS 4-1)"), with the axis convention converted to the
# BS one used here: strong axis x-x (mesteel y-y), weak axis y-y (mesteel
# z-z). A / I_x / Z_x / S_x were cross-checked against the metpro BS 4-1
# table; the UB 457×191×67 row matches the steel_beam module's
# published-properties golden exactly (A 85.5 cm², I_x 29380 cm⁴,
# I_y 1452 cm⁴, Z_x 1296 cm³, S_x 1471 cm³, r_y 4.12 cm, d 407.6 mm).
# Row: (mass kg/m, D mm, bf mm, tw mm, tf mm, r mm, d mm, A cm²,
#       Ix cm⁴, Iy cm⁴, rx cm, ry cm, Zx cm³, Sx cm³, J cm⁴, Iw ×10³ cm⁶).
_UB_UC_ROWS: dict[str, tuple[float, ...]] = {
    "UB203X102X23": (23.1, 203.2, 101.8, 5.4, 9.3, 7.6, 169.4, 29.40, 2105, 163.9, 8.462, 2.361, 207.2, 234.1, 7.022, 15.37),
    "UB203X133X25": (25.1, 203.2, 133.2, 5.7, 7.8, 7.6, 172.4, 31.97, 2340, 307.6, 8.556, 3.102, 230.3, 257.7, 6.095, 29.33),
    "UB203X133X30": (30.0, 206.8, 133.9, 6.4, 9.6, 7.6, 172.4, 38.21, 2896, 384.7, 8.705, 3.173, 280.0, 314.4, 10.43, 37.34),
    "UB254X146X31": (31.1, 251.4, 146.1, 6.0, 8.6, 7.6, 219.0, 39.68, 4413, 447.5, 10.55, 3.358, 351.1, 393.1, 8.677, 65.88),
    "UB254X146X37": (37.0, 256.0, 146.4, 6.3, 10.9, 7.6, 219.0, 47.17, 5537, 570.6, 10.83, 3.478, 432.6, 483.2, 15.37, 85.61),
    "UB254X146X43": (43.0, 259.6, 147.3, 7.2, 12.7, 7.6, 219.0, 54.77, 6544, 677.4, 10.93, 3.517, 504.1, 566.3, 23.97, 103.1),
    "UB305X127X37": (37.0, 304.1, 123.3, 7.1, 10.7, 8.9, 264.9, 47.14, 7150, 335.4, 12.32, 2.667, 470.2, 538.4, 14.95, 71.94),
    "UB305X127X42": (41.9, 307.2, 124.3, 8.0, 12.1, 8.9, 265.2, 53.40, 8196, 388.8, 12.39, 2.698, 533.6, 613.5, 21.42, 84.32),
    "UB305X127X48": (48.1, 311.0, 125.3, 9.0, 14.0, 8.9, 265.2, 61.23, 9575, 461.0, 12.50, 2.744, 615.7, 710.7, 32.18, 101.22),
    "UB305X165X40": (40.3, 303.4, 165.0, 6.0, 10.2, 8.9, 265.2, 51.32, 8503, 764.4, 12.87, 3.859, 560.5, 623.1, 14.74, 164.1),
    "UB305X165X46": (46.1, 306.6, 165.7, 6.7, 11.8, 8.9, 265.2, 58.75, 9899, 895.7, 12.98, 3.905, 645.7, 720.0, 22.20, 194.4),
    "UB305X165X54": (54.0, 310.4, 166.9, 7.9, 13.7, 8.9, 265.2, 68.77, 11700, 1063, 13.04, 3.932, 753.6, 846.1, 34.90, 233.6),
    "UB356X171X45": (45.0, 351.4, 171.1, 7.0, 9.7, 10.2, 311.6, 57.33, 12070, 811.1, 14.51, 3.761, 686.7, 774.6, 16.16, 236.4),
    "UB356X171X51": (51.0, 355.0, 171.5, 7.4, 11.5, 10.2, 311.6, 64.91, 14140, 968.3, 14.76, 3.862, 796.4, 896.0, 24.00, 285.2),
    "UB356X171X57": (57.0, 358.0, 172.2, 8.1, 13.0, 10.2, 311.6, 72.56, 16040, 1108, 14.87, 3.908, 896.0, 1010.0, 33.59, 329.2),
    "UB356X171X67": (67.1, 363.4, 173.2, 9.1, 15.7, 10.2, 311.6, 85.49, 19460, 1362, 15.09, 3.992, 1071.0, 1211.0, 55.90, 410.9),
    "UB406X140X39": (39.0, 398.0, 141.8, 6.4, 8.6, 10.2, 360.4, 49.65, 12508, 409.8, 15.87, 2.873, 628.6, 723.7, 10.99, 154.92),
    "UB406X140X46": (46.0, 403.2, 142.2, 6.8, 11.2, 10.2, 360.4, 58.64, 15685, 538.1, 16.35, 3.029, 778.0, 887.6, 19.07, 206.19),
    "UB406X178X54": (54.1, 402.6, 177.7, 7.7, 10.9, 10.2, 360.4, 68.95, 18720, 1021, 16.48, 3.848, 930.0, 1055.0, 23.50, 391.0),
    "UB406X178X60": (60.1, 406.4, 177.9, 7.9, 12.8, 10.2, 360.4, 76.52, 21600, 1203, 16.80, 3.965, 1063.0, 1199.0, 33.49, 465.2),
    "UB406X178X67": (67.1, 409.4, 178.8, 8.8, 14.3, 10.2, 360.4, 85.54, 24330, 1365, 16.87, 3.995, 1189.0, 1346.0, 46.40, 531.7),
    "UB406X178X74": (74.2, 412.8, 179.5, 9.5, 16.0, 10.2, 360.4, 94.51, 27310, 1545, 17.00, 4.044, 1323.0, 1501.0, 63.10, 607.1),
    "UB457X152X52": (52.3, 449.8, 152.4, 7.6, 10.9, 10.2, 407.6, 66.64, 21370, 645, 17.91, 3.111, 950.0, 1096.0, 21.71, 309.7),
    "UB457X152X60": (59.8, 454.6, 152.9, 8.1, 13.3, 10.2, 407.6, 76.23, 25500, 794.6, 18.29, 3.229, 1122.0, 1287.0, 34.02, 385.8),
    "UB457X152X67": (67.2, 458.0, 153.8, 9.0, 15.0, 10.2, 407.6, 85.55, 28930, 912.6, 18.39, 3.266, 1263.0, 1453.0, 47.95, 446.2),
    "UB457X152X74": (74.2, 462.0, 154.4, 9.6, 17.0, 10.2, 407.6, 94.48, 32670, 1047, 18.60, 3.328, 1414.0, 1627.0, 66.18, 516.3),
    "UB457X152X82": (82.1, 465.8, 155.3, 10.5, 18.9, 10.2, 407.6, 104.54, 36590, 1185, 18.71, 3.366, 1571.0, 1811.0, 89.65, 589.1),
    "UB457X191X67": (67.1, 453.4, 189.9, 8.5, 12.7, 10.2, 407.6, 85.51, 29380, 1452, 18.54, 4.121, 1296.0, 1471.0, 37.54, 703.8),
    "UB457X191X74": (74.3, 457.0, 190.4, 9.0, 14.5, 10.2, 407.6, 94.63, 33320, 1671, 18.76, 4.202, 1458.0, 1653.0, 52.14, 816.6),
    "UB457X191X82": (82.0, 460.0, 191.3, 9.9, 16.0, 10.2, 407.6, 104.48, 37050, 1871, 18.83, 4.232, 1611.0, 1831.0, 69.72, 920.1),
    "UB457X191X89": (89.3, 463.4, 191.9, 10.5, 17.7, 10.2, 407.6, 113.77, 41020, 2089, 18.99, 4.286, 1770.0, 2014.0, 91.26, 1035.0),
    "UB457X191X98": (98.3, 467.2, 192.8, 11.4, 19.6, 10.2, 407.6, 125.26, 45730, 2347, 19.11, 4.329, 1957.0, 2232.0, 122.1, 1173.0),
    "UC152X152X23": (23.0, 152.4, 152.2, 5.8, 6.8, 7.6, 123.6, 29.25, 1250, 399.9, 6.54, 3.70, 164.0, 182.0, 4.86, 21.18),
    "UC152X152X30": (30.0, 157.6, 152.9, 6.5, 9.4, 7.6, 123.6, 38.26, 1748, 560.5, 6.76, 3.83, 221.8, 247.7, 10.67, 30.75),
    "UC152X152X37": (37.0, 161.8, 154.4, 8.0, 11.5, 7.6, 123.6, 47.11, 2210, 706.2, 6.85, 3.87, 273.2, 308.8, 19.49, 39.84),
    "UC203X203X46": (46.1, 203.2, 203.6, 7.2, 11.0, 10.2, 160.8, 58.73, 4568, 1548, 8.82, 5.13, 449.6, 497.4, 22.34, 142.9),
    "UC203X203X52": (52.0, 206.2, 204.3, 7.9, 12.5, 10.2, 160.8, 66.28, 5259, 1778, 8.91, 5.18, 510.1, 567.4, 31.97, 166.6),
    "UC203X203X60": (60.0, 209.6, 205.8, 9.4, 14.2, 10.2, 160.8, 76.37, 6125, 2065, 8.96, 5.20, 584.4, 656.1, 47.78, 196.9),
    "UC203X203X71": (71.0, 215.8, 206.4, 10.0, 17.3, 10.2, 160.8, 90.43, 7618, 2537, 9.18, 5.30, 706.0, 798.8, 80.63, 249.7),
    "UC203X203X86": (86.1, 222.2, 209.1, 12.7, 20.5, 10.2, 160.8, 109.60, 9449, 3127, 9.28, 5.34, 850.5, 976.7, 138.3, 317.7),
    "UC254X254X73": (73.1, 254.1, 254.6, 8.6, 14.2, 12.7, 200.3, 93.10, 11410, 3908, 11.07, 6.48, 897.9, 992.1, 57.74, 562.0),
    "UC254X254X89": (88.9, 260.3, 256.3, 10.3, 17.3, 12.7, 200.3, 113.30, 14270, 4857, 11.22, 6.55, 1096.0, 1224.0, 102.7, 716.6),
    "UC254X254X107": (107.1, 266.7, 258.8, 12.8, 20.5, 12.7, 200.3, 136.40, 17510, 5928, 11.33, 6.59, 1313.0, 1484.0, 173.9, 897.5),
    "UC254X254X132": (132.0, 276.3, 261.3, 15.3, 25.3, 12.7, 200.3, 168.10, 22530, 7531, 11.58, 6.69, 1631.0, 1869.0, 321.5, 1185.0),
    "UC254X254X167": (167.1, 289.1, 265.2, 19.2, 31.7, 12.7, 200.3, 212.90, 30000, 9870, 11.87, 6.81, 2075.0, 2424.0, 633.8, 1632.0),
    "UC305X305X97": (96.9, 307.9, 305.3, 9.9, 15.4, 15.2, 246.7, 123.40, 22250, 7308, 13.42, 7.69, 1445.0, 1592.0, 91.8, 1562.0),
    "UC305X305X118": (117.9, 314.5, 307.4, 12.0, 18.7, 15.2, 246.7, 150.20, 27670, 9059, 13.57, 7.77, 1760.0, 1958.0, 162.3, 1980.0),
    "UC305X305X137": (136.9, 320.5, 309.2, 13.8, 21.7, 15.2, 246.7, 174.40, 32810, 10700, 13.72, 7.83, 2048.0, 2297.0, 251.1, 2386.0),
    "UC305X305X158": (158.1, 327.1, 311.2, 15.8, 25.0, 15.2, 246.7, 201.40, 38750, 12570, 13.87, 7.90, 2369.0, 2680.0, 381.6, 2865.0),
    "UC305X305X198": (198.1, 339.9, 314.5, 19.1, 31.4, 15.2, 246.7, 252.40, 50900, 16300, 14.20, 8.04, 2995.0, 3440.0, 741.2, 3873.0),
    "UC305X305X240": (240.0, 352.5, 318.4, 23.0, 37.7, 15.2, 246.7, 305.80, 64200, 20310, 14.49, 8.15, 3643.0, 4247.0, 1287.0, 5025.0),
    "UC305X305X283": (282.9, 365.3, 322.2, 26.8, 44.1, 15.2, 246.7, 360.40, 78870, 24630, 14.79, 8.27, 4318.0, 5105.0, 2062.0, 6341.0),
    "UC356X368X129": (129.0, 355.6, 368.6, 10.4, 17.5, 15.2, 290.2, 164.30, 40250, 14610, 15.65, 9.43, 2264.0, 2479.0, 152.7, 4174.0),
    "UC356X368X153": (152.9, 362.0, 370.5, 12.3, 20.7, 15.2, 290.2, 194.80, 48590, 17550, 15.79, 9.49, 2684.0, 2965.0, 251.2, 5110.0),
    "UC356X368X177": (177.0, 368.2, 372.6, 14.4, 23.8, 15.2, 290.2, 225.50, 57120, 20530, 15.91, 9.54, 3103.0, 3455.0, 383.5, 6084.0),
    "UC356X368X202": (201.9, 374.6, 374.7, 16.5, 27.0, 15.2, 290.2, 257.20, 66260, 23690, 16.05, 9.60, 3538.0, 3972.0, 561.4, 7151.0),
    "UC356X406X235": (235.1, 381.0, 394.8, 18.4, 30.2, 15.2, 290.2, 299.00, 79080, 30990, 16.25, 10.20, 4151.0, 4687.0, 817.7, 9529.0),
    "UC356X406X287": (287.1, 393.6, 399.0, 22.6, 36.5, 15.2, 290.2, 365.70, 99880, 38680, 16.53, 10.28, 5075.0, 5812.0, 1455.0, 12320.0),
    "UC356X406X340": (339.9, 406.4, 403.0, 26.6, 42.9, 15.2, 290.2, 433.00, 122500, 46850, 16.82, 10.40, 6031.0, 6999.0, 2370.0, 15460.0),
    "UC356X406X393": (393.0, 419.0, 407.0, 30.6, 49.2, 15.2, 290.2, 500.60, 146600, 55370, 17.11, 10.52, 6998.0, 8222.0, 3592.0, 18900.0),
    "UC356X406X467": (467.0, 436.6, 412.2, 35.8, 58.0, 15.2, 290.2, 594.90, 183000, 67830, 17.54, 10.68, 8383.0, 10000.0, 5896.0, 24260.0),
    "UC356X406X551": (551.0, 455.6, 418.5, 42.1, 67.5, 15.2, 290.2, 701.90, 226900, 82670, 17.98, 10.85, 9962.0, 12080.0, 9402.0, 31050.0),
    "UC356X406X634": (633.9, 474.6, 424.0, 47.6, 77.0, 15.2, 290.2, 807.50, 274800, 98130, 18.45, 11.02, 11580.0, 14240.0, 13990.0, 38660.0),
}
_UB_UC_FIELDS = (
    "mass", "D", "bf", "tw", "tf", "r", "d", "A_cm2", "Ix_cm4", "Iy_cm4",
    "rx_cm", "ry_cm", "Zx_cm3", "Sx_cm3", "J_cm4", "Iw_e3_cm6",
)


def normalize_designation(text: str) -> str:
    """Normalise a section designation: "UB 457×191×67" → "UB457X191X67"."""
    if not isinstance(text, str):
        raise ValueError("section designation must be a string")
    key = text.strip().upper().replace("×", "X").replace("x", "X").replace(" ", "").replace("-", "")
    return key


def lookup_ub_uc(designation: str) -> dict:
    """Properties of a UB/UC section from the BS 4-1 table, in engine units.

    Returns mass (kg/m), D/bf/tw/tf/r/d (mm), A (mm²), Ix/Iy (mm⁴),
    rx/ry (mm), Zx/Sx (mm³), J (mm⁴), Cw (mm⁶) and the source string.
    """
    key = normalize_designation(designation)
    row = _UB_UC_ROWS.get(key)
    if row is None:
        known = ", ".join(sorted(_UB_UC_ROWS))
        raise ValueError(
            f"section {designation!r} is not in the UB/UC table "
            f"(known sections: {known}) — type the properties directly instead"
        )
    vals = dict(zip(_UB_UC_FIELDS, row))
    return {
        "designation": key,
        "source": "BS 4-1:1993 section tables (MESteel BS 4-1 tables; A/I_x/Z_x/S_x cross-checked against the metpro BS 4-1 table)",
        "mass_kg_m": vals["mass"],
        "D": vals["D"],
        "bf": vals["bf"],
        "tw": vals["tw"],
        "tf": vals["tf"],
        "r": vals["r"],
        "d": vals["d"],
        "A": vals["A_cm2"] * 100.0,
        "Ix": vals["Ix_cm4"] * 1.0e4,
        "Iy": vals["Iy_cm4"] * 1.0e4,
        "rx": vals["rx_cm"] * 10.0,
        "ry": vals["ry_cm"] * 10.0,
        "Zx": vals["Zx_cm3"] * 1000.0,
        "Sx": vals["Sx_cm3"] * 1000.0,
        "J": vals["J_cm4"] * 1.0e4,
        "Cw": vals["Iw_e3_cm6"] * 1.0e9,
    }


@lru_cache(maxsize=64)
def lookup_blueprint_i_section(family: str, name: str) -> dict:
    """Properties of a Blueprints I-section (IPE/HEA/HEB/HEM), engine units.

    Lazily imported (the database pulls in sectionproperties + a mesh
    solver; a lookup takes ~1–2 s the first time and is then cached).
    Raises ValueError with a plain message when the profile is not in the
    database — never invents section data. Verified against the published
    IPE 300 values: A 5381 mm², I_x 8356 cm⁴, Z_x 557 cm³, S_x 628 cm³.
    """
    fam = family.strip().upper()
    if fam not in ("IPE", "HEA", "HEB", "HEM"):
        raise ValueError(
            f"Blueprints family {family!r} is not an I-section family "
            "(IPE, HEA, HEB, HEM — UB/UC use the BS 4-1 table instead)"
        )
    try:
        from blueprints.materials.steel import SteelMaterial, SteelStrengthClass
        from blueprints.structural_sections.steel.steel_cross_sections.i_profile import (
            ISteelProfile,
        )
        from blueprints.structural_sections.steel.steel_cross_sections.standard_profiles import (
            HEA,
            HEB,
            HEM,
            IPE,
        )
    except ImportError as exc:  # pragma: no cover - missing dependency
        raise ValueError("the steel profile database is not available in this engine build") from exc
    enum_cls = {"IPE": IPE, "HEA": HEA, "HEB": HEB, "HEM": HEM}[fam]
    key = name.replace(" ", "").replace("-", "").upper()
    profile = None
    # Enum members are named with the family prefix ("HEA200"); accept the
    # bare size ("200") too.
    for candidate in (f"{fam}{key}", key):
        try:
            profile = enum_cls[candidate]
            break
        except KeyError:
            continue
    if profile is None:
        alias = name.replace(" ", "").lower()
        for m in enum_cls:
            if isinstance(m.value, tuple) and isinstance(m.value[0], str):
                v = m.value[0].replace(" ", "").lower()
                if v == alias or v == f"{fam.lower()}{alias}":
                    profile = m
                    break
    if profile is None:
        known = ", ".join(sorted(m.name for m in enum_cls))
        raise ValueError(
            f"steel profile '{name}' is not in the {fam} database (known sizes: {known})"
        )
    try:
        section = ISteelProfile.from_standard_profile(
            profile=profile, steel_material=SteelMaterial(SteelStrengthClass.S355)
        )
        props = section.section_properties(geometric=True, plastic=True, warping=True)
    except Exception as exc:
        raise ValueError(f"steel profile '{name}' could not be built from the database") from exc
    # sectionproperties naming: sxx is the PLASTIC modulus, zxx_plus the
    # ELASTIC modulus (verified against the published IPE 300: 628 / 557 cm³).
    return {
        "designation": f"{fam} {name.strip()}",
        "source": f"Blueprints steel profile database — EN 1993 (blue-prints 0.5.1, MIT), {fam} {name.strip()}",
        "mass_kg_m": float(section.weight_per_meter),
        "D": float(section.height),
        "bf": float(section.top_flange_width),
        "tw": float(section.web_thickness),
        "tf": float(section.top_flange_thickness),
        "r": float(section.top_radius),
        "d": float(section.web_height),
        "A": float(props.area),
        "Ix": float(props.ixx_c),
        "Iy": float(props.iyy_c),
        "rx": float(props.rx_c),
        "ry": float(props.ry_c),
        "Zx": float(props.zxx_plus),
        "Sx": float(props.sxx),
        "J": float(props.j),
        "Cw": float(props.gamma),
    }


def lookup_steel_section(designation: str) -> dict:
    """Properties of a steel section from its designation.

    Accepts ``"UB 457×191×67"`` / ``"UC 203×203×46"`` (BS 4-1 table) and
    ``"IPE 300"`` / ``"HEA 200"`` / ``"HEB 240"`` / ``"HEM 200"``
    (Blueprints database). Anything else raises ValueError naming what
    is available — the caller must surface that, never invent properties.
    """
    key = normalize_designation(designation)
    if key.startswith(("UB", "UC")):
        return lookup_ub_uc(designation)
    parts = designation.strip().upper().replace("×", " ").split()
    if len(parts) == 2 and parts[0] in ("IPE", "HEA", "HEB", "HEM"):
        return lookup_blueprint_i_section(parts[0], parts[1])
    raise ValueError(
        f"section {designation!r} is not a recognised designation — use "
        "a UB/UC section (e.g. \"UB 457×191×67\") or an IPE/HEA/HEB/HEM "
        "section (e.g. \"IPE 300\"), or type the properties directly"
    )


def steel_self_weight_kn_m(mass_kg_m: float) -> float:
    """Self-weight of a steel section, kN/m (g = 9.81 m/s²)."""
    return mass_kg_m * 9.81 / 1000.0


def concrete_self_weight_kn_m2(thickness_mm: float, unit_weight_kn_m3: float = 25.0) -> float:
    """Self-weight of a concrete slab, kN/m² (default 25 kN/m³)."""
    return unit_weight_kn_m3 * thickness_mm / 1000.0


# ── H6–H13 — the second hidden-homework batch ───────────────────────────────
# H6  cross-module chaining — an upstream result carried forward as an input.
# H7  overburden stress from soil layers (σ_v, u, σ′_v at a depth).
# H8  load → effect for a single span, standalone (w, L, support → M/V).
# H9  table lookups the student should not have to type: DO saturation
#     (Benson–Krause / APHA 4500-O), IDF intensity, HCM FFS adjustments,
#     AASHTO 4th-power truck factor, ASCE 7 Table 12.2-1 R.
# H10 tributary / lumping — UDL → joint loads, column list → raft resultants,
#     tributary area → column load.
# H12 section geometry — A/I/Z of a rectangle or a circle from its dimensions.
# H13 unit conversions — mm/m, kN/N, MPa/kPa, m³/s / L/s / m³/day, stated.


# ── H13 — unit conversions ──────────────────────────────────────────────────
# Every converter returns (value_in_base_unit, note) — the caller shows the
# note in its step, so a conversion is never silent. Base units: mm, kN, MPa,
# m³/s, m, kN/m².

def length_to_mm(value: float, unit: str) -> tuple[float, str]:
    """A length in mm / cm / m → mm, with the conversion stated."""
    u = unit.strip().lower()
    if u in ("mm", "millimetre", "millimeter", "millimetres", "millimeters"):
        return value, f"{value:g} mm"
    if u in ("cm", "centimetre", "centimeter", "centimetres", "centimeters"):
        return value * 10.0, f"{value:g} cm × 10 = {value * 10.0:g} mm"
    if u in ("m", "metre", "meter", "metres", "meters"):
        return value * 1000.0, f"{value:g} m × 1000 = {value * 1000.0:g} mm"
    raise ValueError(f"unknown length unit {unit!r} (mm, cm, m)")


def force_to_kn(value: float, unit: str) -> tuple[float, str]:
    """A force in kN / N → kN, with the conversion stated."""
    u = unit.strip().lower()
    if u in ("kn", "kilonewton", "kilonewtons"):
        return value, f"{value:g} kN"
    if u in ("n", "newton", "newtons"):
        return value / 1000.0, f"{value:g} N ÷ 1000 = {value / 1000.0:g} kN"
    raise ValueError(f"unknown force unit {unit!r} (kN, N)")


def stress_to_mpa(value: float, unit: str) -> tuple[float, str]:
    """A stress in MPa / kPa / N/mm² → MPa, with the conversion stated."""
    u = unit.strip().lower()
    if u in ("mpa", "n/mm2", "n/mm²", "n/mm^2"):
        return value, f"{value:g} MPa"
    if u in ("kpa",):
        return value / 1000.0, f"{value:g} kPa ÷ 1000 = {value / 1000.0:g} MPa"
    if u in ("pa",):
        return value / 1_000_000.0, f"{value:g} Pa ÷ 10⁶ = {value / 1_000_000.0:g} MPa"
    if u in ("kn/m2", "kn/m²", "kn/m^2"):
        # 1 kN/m² = 1 kPa — exams state surcharges and pressures this way.
        return value / 1000.0, f"{value:g} kN/m² ÷ 1000 = {value / 1000.0:g} MPa"
    raise ValueError(f"unknown stress unit {unit!r} (MPa, kPa, N/mm², Pa)")


def moment_to_knm(value: float, unit: str) -> tuple[float, str]:
    """A bending moment in kN·m / N·m → kN·m, with the conversion stated."""
    u = unit.strip().lower().replace(" ", "")
    if u in ("kn·m", "knm", "knm.", "kn-m"):
        return value, f"{value:g} kN·m"
    if u in ("n·m", "nm", "n-m"):
        return value / 1000.0, f"{value:g} N·m ÷ 1000 = {value / 1000.0:g} kN·m"
    raise ValueError(f"unknown moment unit {unit!r} (kN·m, N·m)")


def udl_to_kn_m(value: float, unit: str) -> tuple[float, str]:
    """A uniformly distributed load in kN/m / N/m → kN/m, stated."""
    u = unit.strip().lower().replace(" ", "")
    if u in ("kn/m",):
        return value, f"{value:g} kN/m"
    if u in ("n/m",):
        return value / 1000.0, f"{value:g} N/m ÷ 1000 = {value / 1000.0:g} kN/m"
    raise ValueError(f"unknown distributed-load unit {unit!r} (kN/m, N/m)")


def flow_to_m3_s(value: float, unit: str) -> tuple[float, str]:
    """A flow in m³/s / L/s / m³/day / L/min → m³/s, with the conversion stated."""
    u = unit.strip().lower().replace(" ", "")
    if u in ("m3/s", "m³/s", "m^3/s", "cumec"):
        return value, f"{value:g} m³/s"
    if u in ("l/s", "lps"):
        return value / 1000.0, f"{value:g} L/s ÷ 1000 = {value / 1000.0:g} m³/s"
    if u in ("m3/day", "m³/day", "m^3/day"):
        return value / 86400.0, f"{value:g} m³/day ÷ 86400 = {value / 86400.0:g} m³/s"
    if u in ("l/min", "lpm"):
        return value / 60000.0, f"{value:g} L/min ÷ 60000 = {value / 60000.0:g} m³/s"
    raise ValueError(f"unknown flow unit {unit!r} (m³/s, L/s, m³/day, L/min)")


def area_to_m2(value: float, unit: str) -> tuple[float, str]:
    """An area in m² / cm² / mm² → m², with the conversion stated."""
    u = unit.strip().lower().replace(" ", "")
    if u in ("m2", "m²", "m^2"):
        return value, f"{value:g} m²"
    if u in ("cm2", "cm²", "cm^2"):
        return value / 10000.0, f"{value:g} cm² ÷ 10⁴ = {value / 10000.0:g} m²"
    if u in ("mm2", "mm²", "mm^2"):
        return value / 1_000_000.0, f"{value:g} mm² ÷ 10⁶ = {value / 1_000_000.0:g} m²"
    raise ValueError(f"unknown area unit {unit!r} (m², cm², mm²)")


# ── H12 — section geometry ──────────────────────────────────────────────────

def rect_section_props(b_mm: float, h_mm: float) -> dict:
    """A, I and Z of a solid rectangle from its breadth and depth.

    A = b·h; I = b·h³/12; Z = I/(h/2) = b·h²/6. Units: mm, mm², mm⁴, mm³.
    """
    if b_mm <= 0 or h_mm <= 0:
        raise ValueError("a rectangular section needs positive b and h")
    A = b_mm * h_mm
    I = b_mm * h_mm ** 3 / 12.0
    Z = b_mm * h_mm ** 2 / 6.0
    return {
        "A_mm2": A,
        "I_mm4": I,
        "Z_mm3": Z,
        "steps": [
            {
                "label": "Section area A (rectangle)",
                "expression": r"A = b\,h",
                "substituted": f"A = {b_mm:g} × {h_mm:g} = {A:g} mm²",
                "value": round(A, 3),
                "unit": "mm²",
                "formula_id": "rect-section-area",
            },
            {
                "label": "Second moment of area I (rectangle)",
                "expression": r"I = \dfrac{b\,h^{3}}{12}",
                "substituted": f"I = {b_mm:g} × {h_mm:g}³ ÷ 12 = {I:g} mm⁴",
                "value": round(I, 3),
                "unit": "mm⁴",
                "formula_id": "rect-section-inertia",
            },
            {
                "label": "Elastic section modulus Z (rectangle)",
                "expression": r"Z = \dfrac{I}{h/2} = \dfrac{b\,h^{2}}{6}",
                "substituted": f"Z = {b_mm:g} × {h_mm:g}² ÷ 6 = {Z:g} mm³",
                "value": round(Z, 3),
                "unit": "mm³",
                "formula_id": "rect-section-modulus",
            },
        ],
    }


def circle_section_props(d_mm: float) -> dict:
    """A, I and Z of a solid circle from its diameter.

    A = πd²/4; I = πd⁴/64; Z = I/(d/2) = πd³/32. Units: mm, mm², mm⁴, mm³.
    """
    if d_mm <= 0:
        raise ValueError("a circular section needs a positive diameter")
    A = math.pi * d_mm ** 2 / 4.0
    I = math.pi * d_mm ** 4 / 64.0
    Z = math.pi * d_mm ** 3 / 32.0
    return {
        "A_mm2": A,
        "I_mm4": I,
        "Z_mm3": Z,
        "steps": [
            {
                "label": "Section area A (circle)",
                "expression": r"A = \dfrac{\pi d^{2}}{4}",
                "substituted": f"A = π × {d_mm:g}² ÷ 4 = {A:g} mm²",
                "value": round(A, 3),
                "unit": "mm²",
                "formula_id": "circle-section-area",
            },
            {
                "label": "Second moment of area I (circle)",
                "expression": r"I = \dfrac{\pi d^{4}}{64}",
                "substituted": f"I = π × {d_mm:g}⁴ ÷ 64 = {I:g} mm⁴",
                "value": round(I, 3),
                "unit": "mm⁴",
                "formula_id": "circle-section-inertia",
            },
            {
                "label": "Elastic section modulus Z (circle)",
                "expression": r"Z = \dfrac{I}{d/2} = \dfrac{\pi d^{3}}{32}",
                "substituted": f"Z = π × {d_mm:g}³ ÷ 32 = {Z:g} mm³",
                "value": round(Z, 3),
                "unit": "mm³",
                "formula_id": "circle-section-modulus",
            },
        ],
    }


# ── H8 — load → effect for a single span ────────────────────────────────────

def single_span_effect(w_kn_m: float, span_m: float, support: str, effect: str) -> dict:
    """M_Ed or V_Ed from a uniform line load on a single span.

    The same elastic coefficients the load build-up (H1) uses: simply
    supported M = wL²/8, V = wL/2; one end continuous M = wL²/8 at the
    support (governing), V = 5wL/8; both ends continuous M = wL²/12 at the
    support, V = wL/2; cantilever M = wL²/2 at the wall, V = wL.
    ``effect`` is "moment" or "shear".
    """
    if support not in _SUPPORT_COEFFS:
        raise ValueError(f"unknown support {support!r}")
    if effect not in ("moment", "shear"):
        raise ValueError(f"unknown effect {effect!r} (moment, shear)")
    if w_kn_m < 0 or span_m <= 0:
        raise ValueError("the load must not be negative and the span must be positive")
    c_span, c_sup, c_shear = _SUPPORT_COEFFS[support]
    if effect == "moment":
        c_gov = max(c_span, c_sup)
        value = c_gov * w_kn_m * span_m ** 2
        where = "midspan" if c_span >= c_sup else "support"
        formula = r"M = c\,w\,L^{2}"
        substituted = f"M = {c_gov:g} × {w_kn_m:g} × {span_m:g}² = {value:.3f} kN·m (governing, at the {where})"
        formula_id = "single-span-moment"
        unit = "kN·m"
    else:
        value = c_shear * w_kn_m * span_m
        formula = r"V = c_V\,w\,L"
        substituted = f"V = {c_shear:g} × {w_kn_m:g} × {span_m:g} = {value:.3f} kN"
        formula_id = "single-span-shear"
        unit = "kN"
    return {
        "value": round(value, 3),
        "coeff": c_span if effect == "moment" and c_span >= c_sup else (c_sup if effect == "moment" else c_shear),
        "formula": formula,
        "substituted": substituted,
        "formula_id": formula_id,
        "unit": unit,
        "support_label": _SUPPORT_LABEL[support],
    }


# ── H7 — overburden stress from soil layers ────────────────────────────────
# A layer is {"thickness_m", "gamma_kn_m3", "gamma_sat_kn_m3" (optional)}.
# Above the water table the moist unit weight γ applies; below it the
# saturated weight γ_sat applies to σ_v and u = γ_w·(z − WT) with
# γ_w = 9.81 kN/m³. σ′_v = σ_v − u. The depth may fall inside a layer.

def overburden_stress(layers: list[dict], depth_m: float, water_table_m: float | None = None) -> dict:
    """Total stress, pore pressure and effective stress at a depth.

    ``layers`` is a list of {"thickness_m", "gamma_kn_m3", "gamma_sat_kn_m3"}
    from the ground surface down; ``depth_m`` is the depth of interest and
    ``water_table_m`` the water-table depth (None = dry profile). Returns
    sigma_v, u and sigma_v_eff in kPa plus the worked steps, one per layer
    (or part-layer) traversed.
    """
    if depth_m < 0:
        raise ValueError("the depth must not be negative")
    if not layers:
        raise ValueError("the overburden needs at least one soil layer")
    if water_table_m is not None and water_table_m < 0:
        raise ValueError("the water-table depth must not be negative")
    gamma_w = 9.81
    sigma_v = 0.0
    steps: list[dict] = []
    z = 0.0  # depth at the top of the current layer
    for i, layer in enumerate(layers):
        if z >= depth_m:
            break
        t = float(layer["thickness_m"])
        gamma = float(layer["gamma_kn_m3"])
        gamma_sat = layer.get("gamma_sat_kn_m3")
        gamma_sat = float(gamma_sat) if gamma_sat is not None else gamma
        if t <= 0 or gamma <= 0 or gamma_sat <= 0:
            raise ValueError("each layer needs a positive thickness and unit weight")
        seg_top = z
        seg_bot = min(z + t, depth_m)
        seg = seg_bot - seg_top
        # Split the segment at the water table when it crosses it.
        if water_table_m is None or seg_bot <= water_table_m:
            ds = gamma * seg
            steps.append({
                "label": f"Layer {i + 1}: {seg:g} m at γ = {gamma:g} kN/m³ (above the water table)",
                "expression": r"\Delta\sigma_v = \gamma\,\Delta z",
                "substituted": f"Δσ_v = {gamma:g} × {seg:g} = {ds:.3f} kPa",
                "value": round(ds, 3),
                "unit": "kPa",
                "formula_id": "overburden-layer",
            })
            sigma_v += ds
        elif seg_top >= water_table_m:
            ds = gamma_sat * seg
            steps.append({
                "label": f"Layer {i + 1}: {seg:g} m at γ_sat = {gamma_sat:g} kN/m³ (below the water table)",
                "expression": r"\Delta\sigma_v = \gamma_{sat}\,\Delta z",
                "substituted": f"Δσ_v = {gamma_sat:g} × {seg:g} = {ds:.3f} kPa",
                "value": round(ds, 3),
                "unit": "kPa",
                "formula_id": "overburden-layer",
            })
            sigma_v += ds
        else:
            above = water_table_m - seg_top
            below = seg_bot - water_table_m
            ds_above = gamma * above
            ds_below = gamma_sat * below
            steps.append({
                "label": f"Layer {i + 1}: {above:g} m at γ = {gamma:g} kN/m³ above the water table, {below:g} m at γ_sat = {gamma_sat:g} kN/m³ below it",
                "expression": r"\Delta\sigma_v = \gamma\,\Delta z_1 + \gamma_{sat}\,\Delta z_2",
                "substituted": f"Δσ_v = {gamma:g} × {above:g} + {gamma_sat:g} × {below:g} = {ds_above + ds_below:.3f} kPa",
                "value": round(ds_above + ds_below, 3),
                "unit": "kPa",
                "formula_id": "overburden-layer",
            })
            sigma_v += ds_above + ds_below
        z += t
    if z < depth_m:
        raise ValueError(f"the layers only reach {z:g} m — the depth {depth_m:g} m is below them")
    u = gamma_w * max(0.0, depth_m - water_table_m) if water_table_m is not None else 0.0
    sigma_eff = sigma_v - u
    steps.append({
        "label": "Total vertical stress σ_v at the depth",
        "expression": r"\sigma_v = \sum \gamma\,\Delta z",
        "substituted": f"σ_v = {sigma_v:.3f} kPa",
        "value": round(sigma_v, 3),
        "unit": "kPa",
        "formula_id": "overburden-total",
    })
    if water_table_m is not None:
        steps.append({
            "label": "Pore-water pressure u at the depth",
            "expression": r"u = \gamma_w\,(z - z_w)",
            "substituted": f"u = 9.81 × ({depth_m:g} − {water_table_m:g}) = {u:.3f} kPa",
            "value": round(u, 3),
            "unit": "kPa",
            "formula_id": "overburden-pore-pressure",
        })
    steps.append({
        "label": "Effective vertical stress σ′_v at the depth",
        "expression": r"\sigma'_v = \sigma_v - u",
        "substituted": f"σ′_v = {sigma_v:.3f} − {u:.3f} = {sigma_eff:.3f} kPa",
        "value": round(sigma_eff, 3),
        "unit": "kPa",
        "formula_id": "overburden-effective",
    })
    return {
        "sigma_v_kpa": round(sigma_v, 3),
        "u_kpa": round(u, 3),
        "sigma_v_eff_kpa": round(sigma_eff, 3),
        "steps": steps,
    }


# ── H9 — table lookups ──────────────────────────────────────────────────────

def do_sat_from_temperature(temp_c: float) -> dict:
    """Saturation dissolved oxygen (mg/L) at a temperature, fresh water, 1 atm.

    Benson–Krause equation as adopted by APHA Standard Methods 4500-O and
    the USGS: ln C* = −139.34411 + 157570.1/T − 6.642308×10⁷/T² +
    1.2438×10¹⁰/T³ − 8.621949×10¹¹/T⁴ with T in kelvin. Reproduces the
    published table to better than 0.01 mg/L over 0–40 °C: 14.62 mg/L at
    0 °C, 9.09 at 20 °C, 8.26 at 25 °C, 7.56 at 30 °C.
    """
    if temp_c < 0 or temp_c > 40:
        raise ValueError("the Benson–Krause equation covers 0–40 °C — outside that range use the published tables")
    T = temp_c + 273.15
    ln_c = (
        -139.34411
        + 157570.1 / T
        - 6.642308e7 / T ** 2
        + 1.2438e10 / T ** 3
        - 8.621949e11 / T ** 4
    )
    c_star = math.exp(ln_c)
    return {
        "do_sat_mg_l": round(c_star, 3),
        "steps": [
            {
                "label": "Saturation dissolved oxygen DO_sat (Benson–Krause / APHA 4500-O)",
                "expression": r"\ln C^* = -139.34411 + \frac{157570.1}{T} - \frac{6.642308\times10^{7}}{T^{2}} + \frac{1.2438\times10^{10}}{T^{3}} - \frac{8.621949\times10^{11}}{T^{4}}",
                "substituted": f"T = {temp_c:g} + 273.15 = {T:.2f} K → C* = {c_star:.3f} mg/L (fresh water, 1 atm)",
                "value": round(c_star, 3),
                "unit": "mg/L",
                "formula_id": "do-saturation",
                "citation": "APHA Standard Methods 4500-O (Benson–Krause)",
            }
        ],
    }


def idf_intensity(a: float, b: float, c: float, duration_min: float) -> dict:
    """Rainfall intensity from an IDF curve of the form I = a / (t + b)^c.

    ``a``, ``b`` and ``c`` are the local IDF coefficients for the chosen
    return period (read from the local IDF curves — they differ by place),
    ``t`` the storm duration in minutes, I in mm/hr.
    """
    if duration_min <= 0:
        raise ValueError("the storm duration must be positive")
    if a <= 0 or b < 0 or c <= 0:
        raise ValueError("the IDF coefficients need a > 0, b ≥ 0, c > 0")
    I = a / (duration_min + b) ** c
    return {
        "intensity_mm_hr": round(I, 3),
        "steps": [
            {
                "label": "Design intensity from the IDF curve (duration = Tc)",
                "expression": r"I = \dfrac{a}{(t + b)^{c}}",
                "substituted": f"I = {a:g} ÷ ({duration_min:g} + {b:g})^{c:g} = {I:.3f} mm/hr",
                "value": round(I, 3),
                "unit": "mm/hr",
                "formula_id": "idf-intensity",
                "citation": "local IDF curves for the chosen return period",
            }
        ],
    }


# HCM 6th, Ch. 12 — free-flow-speed adjustments for a basic freeway /
# multilane segment (the module's additive FFS form follows HCM 2010).
# f_LW: Exhibit 12-20 (lane width); f_LC: Exhibit 12-21 (lateral clearance,
# by lanes in one direction); f_N and f_ID: Ch. 12 (number of lanes;
# interchange density, ramps per mile). Verified 2026-12-05 against the
# HCM 6th text via mctrans/FHWA HPMS Appendix N and a worked example
# (11 ft lane → 1.9, 4 ft clearance with 3 lanes → 0.8, 2 ramps/mi → 7.5,
# 3 lanes → 3.0).
_HCM_FLW: list[tuple[float, float]] = [(10.0, 6.6), (11.0, 1.9), (12.0, 0.0)]
_HCM_FLC: dict[int, list[float]] = {
    # TLC (ft) 6, 5, 4, 3, 2, 1, 0 — rows by lanes in one direction.
    2: [0.0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6],
    3: [0.0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4],
    4: [0.0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2],
    5: [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
}
_HCM_FN: dict[int, float] = {2: 4.5, 3: 3.0, 4: 1.5, 5: 0.0}
_HCM_FID: list[tuple[float, float]] = [(0.5, 0.0), (1.0, 2.5), (1.5, 5.0), (2.0, 7.5)]


def _interp_table(points: list[tuple[float, float]], x: float, name: str) -> float:
    if x <= points[0][0]:
        return points[0][1]
    if x >= points[-1][0]:
        if x == points[-1][0]:
            return points[-1][1]
        raise ValueError(f"{name} {x:g} is beyond the HCM table (it ends at {points[-1][0]:g}) — give the adjustment directly")
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    raise AssertionError("unreachable")


def hcm_ffs_adjustments(
    lane_width_ft: float,
    lateral_clearance_ft: float,
    num_lanes: int,
    interchange_density: float,
) -> dict:
    """The four HCM free-flow-speed adjustments, from the givens.

    f_LW from the lane width (Exhibit 12-20, exact rows at 10/11/12 ft,
    linear between them; below 10 ft the table does not apply), f_LC from
    the lateral clearance and the lanes in one direction (Exhibit 12-21,
    linear between integer feet), f_N from the lanes (2 → 4.5, 3 → 3.0,
    4 → 1.5, ≥5 → 0.0 mph) and f_ID from the interchange density
    (0.5 → 0.0, 1.0 → 2.5, 1.5 → 5.0, 2.0 → 7.5 mph, linear between;
    above 2.0 ramps/mi the table ends). All values in mph.
    """
    if lane_width_ft < 10.0:
        raise ValueError("the HCM lane-width table covers lanes of 10 ft and wider — give the adjustment directly")
    if lateral_clearance_ft < 0:
        raise ValueError("the lateral clearance must not be negative")
    if num_lanes < 2:
        raise ValueError("the HCM lane tables cover 2 or more lanes in one direction")
    if interchange_density < 0:
        raise ValueError("the interchange density must not be negative")
    f_lw = _interp_table(_HCM_FLW, lane_width_ft, "lane width") if lane_width_ft < 12.0 else 0.0
    # f_LC: rows at TLC 6, 5, 4, 3, 2, 1, 0 — interpolate on the clearance.
    lane_key = min(num_lanes, 5)
    tlc_rows = [6.0, 5.0, 4.0, 3.0, 2.0, 1.0, 0.0]
    col = _HCM_FLC[lane_key]
    if lateral_clearance_ft >= 6.0:
        f_lc = 0.0
    else:
        points = list(zip(tlc_rows, col))
        # _interp_table walks ascending x; reverse so it ascends in clearance.
        f_lc = _interp_table(sorted(points), lateral_clearance_ft, "lateral clearance")
    f_n = _HCM_FN[lane_key]
    f_id = 0.0 if interchange_density <= 0.5 else _interp_table(_HCM_FID, interchange_density, "interchange density")
    return {
        "f_lw_mph": round(f_lw, 3),
        "f_lc_mph": round(f_lc, 3),
        "f_n_mph": round(f_n, 3),
        "f_id_mph": round(f_id, 3),
        "steps": [
            {
                "label": "Lane-width adjustment f_LW (HCM 6th, Exhibit 12-20)",
                "expression": r"f_{LW} = \text{table}(w_{lane})",
                "substituted": f"lane width {lane_width_ft:g} ft → f_LW = {f_lw:g} mph",
                "value": round(f_lw, 3),
                "unit": "mph",
                "formula_id": "hcm-f-lw",
                "citation": "HCM 6th, Ch. 12, Exhibit 12-20",
            },
            {
                "label": "Lateral-clearance adjustment f_LC (HCM 6th, Exhibit 12-21)",
                "expression": r"f_{LC} = \text{table}(\text{clearance}, \text{lanes})",
                "substituted": f"clearance {lateral_clearance_ft:g} ft, {num_lanes} lanes in one direction → f_LC = {f_lc:g} mph",
                "value": round(f_lc, 3),
                "unit": "mph",
                "formula_id": "hcm-f-lc",
                "citation": "HCM 6th, Ch. 12, Exhibit 12-21",
            },
            {
                "label": "Number-of-lanes adjustment f_N (HCM 6th, Ch. 12)",
                "expression": r"f_{N} = \text{table}(\text{lanes})",
                "substituted": f"{num_lanes} lanes in one direction → f_N = {f_n:g} mph",
                "value": round(f_n, 3),
                "unit": "mph",
                "formula_id": "hcm-f-n",
                "citation": "HCM 6th, Ch. 12",
            },
            {
                "label": "Interchange-density adjustment f_ID (HCM 6th, Ch. 12)",
                "expression": r"f_{ID} = \text{table}(\text{ramps/mi})",
                "substituted": f"{interchange_density:g} ramps/mi → f_ID = {f_id:g} mph",
                "value": round(f_id, 3),
                "unit": "mph",
                "formula_id": "hcm-f-id",
                "citation": "HCM 6th, Ch. 12",
            },
        ],
    }


# AASHTO 1993 — the 4th-power rule of thumb for load equivalency factors.
# LEF = (W / W_std)^4 with W_std = 18,000 lb (80 kN) single, 33,000 lb
# (147 kN) tandem, 48,000 lb (214 kN) tridem. The full AASHTO equation
# depends on the pavement structure and terminal serviceability; the
# 4th-power rule reproduces its tables to within ~15% and is the classroom
# approximation — the step says so. Cross-checks: a 12,000-lb steer axle
# gives 0.20 (table 0.19–0.20); a 30,000-lb single gives 7.7 (table 7.9);
# a 34,000-lb tandem gives 1.13 (table 1.11).
_AXLE_STD_KN: dict[str, float] = {"single": 80.0, "tandem": 147.0, "tridem": 214.0}


def truck_factor_from_axles(axles: list[dict]) -> dict:
    """Truck factor (ESALs per truck) from its axle loads — 4th-power rule.

    ``axles`` is a list of {"kind": "single" | "tandem" | "tridem",
    "load_kn": ...}. The truck factor is the sum of the axle LEFs.
    """
    if not axles:
        raise ValueError("the truck factor needs at least one axle")
    total = 0.0
    steps: list[dict] = []
    for i, axle in enumerate(axles):
        kind = axle["kind"]
        load = float(axle["load_kn"])
        if kind not in _AXLE_STD_KN:
            raise ValueError(f"unknown axle kind {kind!r} (single, tandem, tridem)")
        if load <= 0:
            raise ValueError("each axle load must be positive")
        std = _AXLE_STD_KN[kind]
        lef = (load / std) ** 4
        total += lef
        steps.append({
            "label": f"Axle {i + 1}: {kind} axle, {load:g} kN — load equivalency factor (AASHTO 4th-power rule)",
            "expression": r"LEF = \left(\frac{W}{W_{std}}\right)^{4}",
            "substituted": f"LEF = ({load:g} ÷ {std:g})⁴ = {lef:.4f} ESALs",
            "value": round(lef, 4),
            "unit": "ESALs",
            "formula_id": "truck-factor-axle",
            "citation": "AASHTO 1993 Guide, 4th-power rule of thumb",
        })
    steps.append({
        "label": "Truck factor TF (ESALs per truck)",
        "expression": r"TF = \sum LEF",
        "substituted": f"TF = {total:.4f} ESALs",
        "value": round(total, 4),
        "unit": "ESALs",
        "formula_id": "truck-factor-total",
        "citation": "AASHTO 1993 Guide, 4th-power rule of thumb",
        "note": "The 4th-power rule is the classroom approximation to the full AASHTO 1993 LEF tables (which also depend on the pavement structure and terminal serviceability) — accurate to within about 15%.",
    })
    return {"truck_factor": round(total, 4), "steps": steps}


# ASCE 7 Table 12.2-1 — response modification coefficient R (with Ω₀, Cd)
# for the seismic force-resisting systems this platform teaches. Only the
# rows the module's ``system`` field can name are in the table; anything
# else raises and the direct R is used instead.
_ASCE_R: dict[tuple[str, str], tuple[float, float, float]] = {
    ("steel_moment", "special"): (8.0, 3.0, 5.5),
    ("steel_moment", "intermediate"): (4.5, 3.0, 4.0),
    ("steel_moment", "ordinary"): (3.5, 3.0, 3.0),
    ("concrete_moment", "special"): (8.0, 3.0, 5.5),
    ("concrete_moment", "intermediate"): (5.0, 3.0, 4.5),
    ("concrete_moment", "ordinary"): (3.0, 3.0, 2.5),
    ("steel_braced", "special"): (6.0, 2.0, 5.0),
    ("steel_braced", "ordinary"): (3.25, 2.0, 3.25),
}
_SYSTEM_LABEL = {
    "steel_moment": "steel moment frame",
    "concrete_moment": "reinforced concrete moment frame",
    "steel_braced": "steel concentrically braced frame",
}


def seismic_r_lookup(system: str, ductility: str) -> dict:
    """R, Ω₀ and Cd from ASCE 7 Table 12.2-1 for a named system.

    ``system`` is steel_moment / concrete_moment / steel_braced and
    ``ductility`` special / intermediate / ordinary. There is no
    intermediate concentrically-braced row in the table — that combination
    raises and the direct R must be used.
    """
    key = (system, ductility)
    if key not in _ASCE_R:
        known = ", ".join(f"{s}/{d}" for s, d in _ASCE_R)
        raise ValueError(
            f"no ASCE 7 Table 12.2-1 row for {system}/{ductility} "
            f"(known: {known}) — give R directly"
        )
    R, omega0, cd = _ASCE_R[key]
    label = f"{ductility} {_SYSTEM_LABEL[system]}"
    return {
        "R": R,
        "omega0": omega0,
        "Cd": cd,
        "steps": [
            {
                "label": f"Response modification coefficient R (ASCE 7 Table 12.2-1)",
                "expression": r"R = \text{table}(\text{system}, \text{ductility})",
                "substituted": f"{label} → R = {R:g}, Ω₀ = {omega0:g}, Cd = {cd:g}",
                "value": R,
                "unit": "",
                "formula_id": "seismic-r-lookup",
                "citation": "ASCE 7, Table 12.2-1",
            }
        ],
    }


# ── H10 — tributary / lumping ───────────────────────────────────────────────

def lump_udl_to_joints(joints: list[tuple[str, float]], w_kn_m: float, start_m: float | None = None, end_m: float | None = None) -> dict:
    """Lump a uniform line load onto joints by tributary length.

    ``joints`` is a list of (name, x in m) along the chord, in order. Each
    joint takes the load over half the distance to each neighbour (clipped
    to [start_m, end_m] when given); the end joints take half a panel plus
    the overhang to the load's start/end. Returns the joint loads in kN
    plus the worked steps.
    """
    if not joints:
        raise ValueError("the lumping needs at least one joint")
    if w_kn_m < 0:
        raise ValueError("the distributed load must not be negative")
    xs = [float(x) for _, x in joints]
    if any(b <= a for a, b in zip(xs, xs[1:])):
        raise ValueError("the joints must be in increasing x order along the chord")
    lo = start_m if start_m is not None else xs[0]
    hi = end_m if end_m is not None else xs[-1]
    if lo > xs[0] or hi < xs[-1]:
        raise ValueError("the load must cover the whole chord — start/end must bracket the end joints")
    loads: list[dict] = []
    steps: list[dict] = []
    for i, (name, x) in enumerate(joints):
        left = lo if i == 0 else (xs[i - 1] + x) / 2.0
        right = hi if i == len(joints) - 1 else (x + xs[i + 1]) / 2.0
        trib = right - left
        P = w_kn_m * trib
        loads.append({"joint": name, "tributary_m": round(trib, 3), "load_kn": round(P, 3)})
        steps.append({
            "label": f"Joint {name}: tributary load from the UDL",
            "expression": r"P = w\,L_{trib}",
            "substituted": f"L_trib = {right:g} − {left:g} = {trib:.3f} m;  P = {w_kn_m:g} × {trib:.3f} = {P:.3f} kN",
            "value": round(P, 3),
            "unit": "kN",
            "formula_id": "tributary-joint-load",
        })
    total = sum(ld["load_kn"] for ld in loads)
    steps.append({
        "label": "Check: lumped loads against the total UDL",
        "expression": r"\sum P = w\,(x_{end} - x_{start})",
        "substituted": f"ΣP = {total:.3f} kN vs w × length = {w_kn_m:g} × {hi - lo:g} = {w_kn_m * (hi - lo):.3f} kN",
        "value": round(total, 3),
        "unit": "kN",
        "formula_id": "tributary-check",
    })
    return {"joint_loads": loads, "total_kn": round(total, 3), "steps": steps}


def raft_resultants_from_columns(columns: list[dict]) -> dict:
    """Raft resultants from a list of column loads.

    ``columns`` is a list of {"N_kN", "x_mm", "y_mm"} — the column load and
    its plan position. Returns N_total, M_x = Σ N·y and M_y = Σ N·x (kN·m),
    with the sign convention that a load at positive y gives a positive
    moment about the x-axis. The caller states its own datum in the step.
    """
    if not columns:
        raise ValueError("the raft resultants need at least one column load")
    N_total = 0.0
    Mx = 0.0
    My = 0.0
    steps: list[dict] = []
    for i, col in enumerate(columns):
        N = float(col["N_kN"])
        x = float(col["x_mm"]) / 1000.0
        y = float(col["y_mm"]) / 1000.0
        N_total += N
        Mx += N * y
        My += N * x
        steps.append({
            "label": f"Column {i + 1}: N = {N:g} kN at ({float(col['x_mm']):g}, {float(col['y_mm']):g}) mm",
            "expression": r"M_x += N\,y,\quad M_y += N\,x",
            "substituted": f"M_x += {N:g} × {y:g} = {N * y:.3f} kN·m;  M_y += {N:g} × {x:g} = {N * x:.3f} kN·m",
            "value": round(N, 3),
            "unit": "kN",
            "formula_id": "raft-column-load",
        })
    steps.append({
        "label": "Resultants from the column loads",
        "expression": r"N_{total} = \sum N,\quad M_x = \sum N\,y,\quad M_y = \sum N\,x",
        "substituted": f"N_total = {N_total:.3f} kN;  M_x = {Mx:.3f} kN·m;  M_y = {My:.3f} kN·m",
        "value": round(N_total, 3),
        "unit": "kN",
        "formula_id": "raft-resultants",
    })
    return {
        "N_total_kn": round(N_total, 3),
        "Mx_knm": round(Mx, 3),
        "My_knm": round(My, 3),
        "steps": steps,
    }


# ── H6 — upstream chaining ──────────────────────────────────────────────────

def upstream_step(module_key: str, output_key: str, value: float, unit: str, label: str | None = None) -> dict:
    """The worked step that states a value was carried forward, not re-typed."""
    what = label or f"{module_key} {output_key}"
    return {
        "label": f"Carried forward from {what}",
        "expression": r"\text{value} = \text{upstream result}",
        "substituted": f"{value:g} {unit} — taken from the {what} result, not re-typed",
        "value": round(value, 3),
        "unit": unit,
        "formula_id": "upstream-carried-forward",
        "note": "Chaining: the result of one calculation feeds the next. If the upstream calculation changes, re-run this one — the carried value is a snapshot, not a live link.",
    }
