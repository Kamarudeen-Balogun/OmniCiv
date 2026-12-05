"""env.water_disinfection — chlorination: chlorine demand plus the required
residual → the dose D; contact time t → the CT achieved against a required
CT read from the USEPA CT table; daily chlorine use M = Q × D. The margin
is reported honestly — the worked plant FAILS its requirement (CT 15
against CT_req 106, short by 91).

Method
------
    D = demand + residual
    CT = C × t            with C = the RESIDUAL at the contact-tank outlet
                          (the regulated definition, 40 CFR 141.2) — NOT
                          the applied dose D (audit S12)
    CT_req = Table B-1(T, pH, C, log)  — or a given regulatory value
    margin = CT − CT_req
    utilisation = CT / CT_req
    M = Q × D             (mg/L is g/m³, so m³/day × g/m³ = g/day → kg/day)

Dosing to the demand alone leaves zero residual at the tap, and the
residual is what keeps the water safe on the way there — so the dose is
always demand PLUS residual. Disinfection is concentration times time:
the same kill comes from more chlorine for less time, or less chlorine
for longer — which is why the contact tank, not just the dose, is part of
the design.

Codes
-----
* **USEPA Surface Water Treatment Rules (CT tables)** — the source of the
  required CT. The 3-log Giardia by free chlorine table is reproduced
  below in full (Table B-1 of the LT1ESWTR Disinfection Profiling and
  Benchmarking Technical Guidance Manual, EPA 816-R-03-004, May 2003 —
  the same table as Table D-3 of the 1991 Guidance Manual, 40 CFR
  141.74(b)(3) Tables 1.1–1.6). Values are taken from that table; the
  lookup interpolates linearly between its rows (residual), columns (pH)
  and temperature tables, and scales the 3-log value by log/3 for other
  log removals — the table's own construction. The worked value is the
  lookup result (106 mg·min/L at 10 °C, pH 7.0, 0.5 mg/L residual), not
  a given. The old value of 45 was roughly the 25 °C value (37 at pH 7.0,
  1.0 mg/L), not the 10 °C one (112) — audit S13.
* **WHO Guidelines for Drinking-water Quality** — the treated-water
  targets the residual serves (zero E. coli in 100 mL, free chlorine
  residual 0.2–0.5 mg/L at the tap).

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every number
by hand (docs/GUARDRAILS.md §4). The LLM must never reproduce this math
itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import flow_to_m3_s
from ...core.units import magnitude, quantity
from ...core.validation import Checks
from ...schemas.environmental.water_disinfection import WaterDisinfectionInput

VERSION = "0.1.0"
_MG_L = "mg/L"
_CT = "mg·min/L"
_KG_DAY = "kg/day"

# ── USEPA Table B-1: CT values for 3-log inactivation of Giardia cysts by
# free chlorine (mg·min/L), LT1ESWTR Disinfection Profiling and
# Benchmarking Technical Guidance Manual (EPA 816-R-03-004), Appendix B.
# pH columns: <=6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0. Residual rows are the
# chlorine concentration in mg/L; the first row is "<=0.4". Cross-checked
# against the 1991 Guidance Manual Table D-3 reproduction (all 42 cells at
# 10 °C, pH <=6.0/6.5/7.0 agree), the MWA Table 3.3/3.4/3.5 spot values
# (25 °C pH 7.0/8.0; 10 °C pH 8.0; 0.5 °C pH 7.0/8.0) and the Oregon
# Pipeline table (10 °C pH 7.0: 37/75/112 for 1/2/3-log). US federal
# tables are public domain; no copyrighted text is reproduced.
_PH_COLS = (6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0)
_RES_ROWS = (0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0)
_TEMP_TABLES = (0.5, 5.0, 10.0, 15.0, 20.0, 25.0)
_CT_B1: dict[float, list[tuple[float, list[int]]]] = {
    0.5: [
        (0.4, [137, 163, 195, 237, 277, 329, 390]),
        (0.6, [141, 168, 200, 239, 286, 342, 407]),
        (0.8, [145, 172, 205, 246, 295, 354, 422]),
        (1.0, [148, 176, 210, 253, 304, 365, 437]),
        (1.2, [152, 180, 215, 259, 313, 376, 451]),
        (1.4, [155, 184, 221, 266, 321, 387, 464]),
        (1.6, [157, 189, 226, 273, 329, 397, 477]),
        (1.8, [162, 193, 231, 279, 338, 407, 489]),
        (2.0, [165, 197, 236, 286, 346, 417, 500]),
        (2.2, [169, 201, 242, 297, 353, 426, 511]),
        (2.4, [172, 205, 247, 298, 361, 435, 522]),
        (2.6, [175, 209, 252, 304, 368, 444, 533]),
        (2.8, [178, 213, 257, 310, 375, 452, 543]),
        (3.0, [181, 217, 261, 316, 382, 460, 552]),
    ],
    5.0: [
        (0.4, [97, 117, 139, 166, 198, 236, 279]),
        (0.6, [100, 120, 143, 171, 204, 244, 291]),
        (0.8, [103, 122, 146, 175, 210, 252, 301]),
        (1.0, [105, 125, 149, 179, 216, 260, 312]),
        (1.2, [107, 127, 152, 183, 221, 267, 320]),
        (1.4, [109, 130, 155, 187, 227, 274, 329]),
        (1.6, [111, 132, 158, 192, 232, 281, 337]),
        (1.8, [114, 135, 162, 196, 238, 287, 345]),
        (2.0, [116, 138, 165, 200, 243, 294, 353]),
        (2.2, [118, 140, 169, 204, 248, 300, 361]),
        (2.4, [120, 143, 172, 209, 253, 306, 368]),
        (2.6, [122, 146, 175, 213, 258, 312, 375]),
        (2.8, [124, 148, 178, 217, 263, 318, 382]),
        (3.0, [126, 151, 182, 221, 268, 324, 389]),
    ],
    10.0: [
        (0.4, [73, 88, 104, 125, 149, 177, 209]),
        (0.6, [75, 90, 107, 128, 153, 183, 218]),
        (0.8, [78, 92, 110, 131, 158, 189, 226]),
        (1.0, [79, 94, 112, 134, 162, 195, 234]),
        (1.2, [80, 95, 114, 137, 166, 200, 240]),
        (1.4, [82, 98, 116, 140, 170, 206, 247]),
        (1.6, [83, 99, 119, 144, 174, 211, 253]),
        (1.8, [86, 101, 122, 147, 179, 215, 259]),
        (2.0, [87, 104, 124, 150, 182, 221, 265]),
        (2.2, [89, 105, 127, 153, 186, 225, 271]),
        (2.4, [90, 107, 129, 157, 190, 230, 276]),
        (2.6, [92, 110, 131, 160, 194, 234, 281]),
        (2.8, [93, 111, 134, 163, 197, 239, 287]),
        (3.0, [95, 113, 137, 166, 201, 243, 292]),
    ],
    15.0: [
        (0.4, [49, 59, 70, 83, 99, 118, 140]),
        (0.6, [50, 60, 72, 86, 102, 122, 146]),
        (0.8, [52, 61, 73, 88, 105, 126, 151]),
        (1.0, [53, 63, 75, 90, 108, 130, 156]),
        (1.2, [54, 64, 76, 92, 111, 134, 160]),
        (1.4, [55, 65, 78, 94, 114, 137, 165]),
        (1.6, [56, 66, 79, 96, 116, 141, 169]),
        (1.8, [57, 68, 81, 98, 119, 144, 173]),
        (2.0, [58, 69, 83, 100, 122, 147, 177]),
        (2.2, [59, 70, 85, 102, 124, 150, 181]),
        (2.4, [60, 72, 86, 105, 127, 153, 184]),
        (2.6, [61, 73, 88, 107, 129, 156, 188]),
        (2.8, [62, 74, 89, 109, 132, 159, 191]),
        (3.0, [63, 76, 91, 111, 134, 162, 195]),
    ],
    20.0: [
        (0.4, [36, 44, 52, 62, 74, 89, 105]),
        (0.6, [38, 45, 54, 64, 77, 92, 109]),
        (0.8, [39, 46, 55, 66, 79, 95, 113]),
        (1.0, [39, 47, 56, 67, 81, 98, 117]),
        (1.2, [40, 48, 57, 69, 83, 100, 120]),
        (1.4, [41, 49, 58, 70, 85, 103, 123]),
        (1.6, [42, 50, 59, 72, 87, 105, 126]),
        (1.8, [43, 51, 61, 74, 89, 108, 129]),
        (2.0, [44, 52, 62, 75, 91, 110, 132]),
        (2.2, [44, 53, 63, 77, 93, 113, 135]),
        (2.4, [45, 54, 65, 78, 95, 115, 138]),
        (2.6, [46, 55, 66, 80, 97, 117, 141]),
        (2.8, [47, 56, 67, 81, 99, 119, 143]),
        (3.0, [47, 57, 68, 83, 101, 122, 146]),
    ],
    25.0: [
        (0.4, [24, 29, 35, 42, 50, 59, 70]),
        (0.6, [25, 30, 36, 43, 51, 61, 73]),
        (0.8, [26, 31, 37, 44, 53, 63, 75]),
        (1.0, [26, 31, 37, 45, 54, 65, 78]),
        (1.2, [27, 32, 38, 46, 55, 67, 80]),
        (1.4, [27, 33, 39, 47, 57, 69, 82]),
        (1.6, [28, 33, 40, 48, 58, 70, 84]),
        (1.8, [29, 34, 41, 49, 60, 72, 86]),
        (2.0, [29, 35, 41, 50, 61, 74, 88]),
        (2.2, [30, 35, 42, 51, 62, 75, 90]),
        (2.4, [30, 36, 43, 52, 63, 77, 92]),
        (2.6, [31, 37, 44, 53, 65, 78, 94]),
        (2.8, [31, 37, 45, 54, 66, 80, 96]),
        (3.0, [32, 38, 46, 55, 67, 81, 97]),
    ],
}


def _interp1(x: float, xs: tuple[float, ...], ys: list[float]) -> float:
    """Linear interpolation, clamped to the end values outside the range —
    the table's own edge convention (its first row/column is a '<=' band)."""
    if x <= xs[0]:
        return ys[0]
    if x >= xs[-1]:
        return ys[-1]
    for i in range(len(xs) - 1):
        if xs[i] <= x <= xs[i + 1]:
            f = (x - xs[i]) / (xs[i + 1] - xs[i])
            return ys[i] + f * (ys[i + 1] - ys[i])
    return ys[-1]


def _table_value_at(temperature_c: float, ph: float, residual_row: float) -> float:
    """3-log Table B-1 value at one residual row, interpolated on pH and
    temperature. The '<=0.5 °C' table covers 0.5 °C and below."""
    t = min(max(temperature_c, 0.5), 25.0)

    def _at_table(temp: float) -> float:
        row = next(r for r in _CT_B1[temp] if r[0] == residual_row)
        return _interp1(ph, _PH_COLS, [float(v) for v in row[1]])

    if t <= 0.5:
        return _at_table(0.5)
    if t >= 25.0:
        return _at_table(25.0)
    for i in range(len(_TEMP_TABLES) - 1):
        if _TEMP_TABLES[i] <= t <= _TEMP_TABLES[i + 1]:
            f = (t - _TEMP_TABLES[i]) / (_TEMP_TABLES[i + 1] - _TEMP_TABLES[i])
            return _at_table(_TEMP_TABLES[i]) + f * (
                _at_table(_TEMP_TABLES[i + 1]) - _at_table(_TEMP_TABLES[i])
            )
    return _at_table(25.0)


def _table_value(temperature_c: float, ph: float, residual: float) -> float:
    """3-log Table B-1 value at the stated conditions, interpolated on
    residual between the neighbouring rows."""
    if residual <= _RES_ROWS[0]:
        return _table_value_at(temperature_c, ph, _RES_ROWS[0])
    if residual >= _RES_ROWS[-1]:
        return _table_value_at(temperature_c, ph, _RES_ROWS[-1])
    for i in range(len(_RES_ROWS) - 1):
        if _RES_ROWS[i] <= residual <= _RES_ROWS[i + 1]:
            f = (residual - _RES_ROWS[i]) / (_RES_ROWS[i + 1] - _RES_ROWS[i])
            lo = _table_value_at(temperature_c, ph, _RES_ROWS[i])
            hi = _table_value_at(temperature_c, ph, _RES_ROWS[i + 1])
            return lo + f * (hi - lo)
    return _table_value_at(temperature_c, ph, _RES_ROWS[-1])


def lookup_ct_required(
    temperature_c: float, ph: float, residual: float, log_removal: float = 3.0
) -> tuple[int, str]:
    """Read CT_req from Table B-1 for the stated conditions. Returns the
    integer requirement (round-half-up, as the table's own log columns
    are) and a one-line account of how it was read, so the worked step
    shows the interpolation instead of hiding it."""
    v3 = _table_value(temperature_c, ph, residual)
    v = v3 * log_removal / 3.0
    ct_req = int(math.floor(v + 0.5))
    on_grid_t = temperature_c in _TEMP_TABLES
    on_grid_ph = ph in _PH_COLS
    on_grid_r = residual in _RES_ROWS
    cond = (
        f"{temperature_c:g} °C, pH {ph:g}, C = {residual:g} {_MG_L}, "
        f"{log_removal:g}-log Giardia"
    )
    if on_grid_t and on_grid_ph and on_grid_r and log_removal == 3.0:
        detail = f"read directly from Table B-1 at {cond} → {ct_req:g} {_CT}"
    elif on_grid_t and on_grid_ph and on_grid_r:
        detail = (
            f"Table B-1 3-log value {v3:g} {_CT} × {log_removal:g}/3 "
            f"= {v:.1f} ≈ {ct_req:g} {_CT} ({cond})"
        )
    elif on_grid_t and on_grid_ph and log_removal == 3.0:
        # Only the residual is off-grid: show the exact bracket.
        for i in range(len(_RES_ROWS) - 1):
            if _RES_ROWS[i] < residual < _RES_ROWS[i + 1]:
                r_lo, r_hi = _RES_ROWS[i], _RES_ROWS[i + 1]
                v_lo = _table_value_at(temperature_c, ph, r_lo)
                v_hi = _table_value_at(temperature_c, ph, r_hi)
                f = (residual - r_lo) / (r_hi - r_lo)
                detail = (
                    f"Table B-1 at {temperature_c:g} °C, pH {ph:g}, "
                    f"interpolated on residual between the {r_lo:g} {_MG_L} row "
                    f"({v_lo:g}) and the {r_hi:g} {_MG_L} row ({v_hi:g}): "
                    f"{v_lo:g} + {f:.2f} × ({v_hi:g} − {v_lo:g}) = {v3:g} "
                    f"≈ {ct_req:g} {_CT}"
                )
                break
        else:  # pragma: no cover - residual is within the first/last row
            detail = f"Table B-1 at {cond} → {ct_req:g} {_CT}"
    else:
        detail = (
            "Table B-1, linear interpolation between the neighbouring rows, "
            f"columns and temperature tables at {cond} → {ct_req:g} {_CT}"
        )
    return ct_req, detail


def _step(label, expression, substituted, value, unit, formula_id, citation, note=None):
    s = {
        "label": label,
        "expression": expression,
        "substituted": substituted,
        "value": value,
        "unit": unit,
        "formula_id": formula_id,
        "citation": citation,
    }
    if note is not None:
        s["note"] = note
    return s


def run(model: WaterDisinfectionInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    cite = standard_citation

    # H13 — the design flow in the unit the exam gave it, converted
    # explicitly to the module's canonical m³/day.
    flow_converted = False
    if model.flow_unit != "m3/day":
        q_m3s, q_note = flow_to_m3_s(model.flow_m3_day, model.flow_unit)
        q_m3d = q_m3s * 86400.0
        model = model.model_copy(update={"flow_m3_day": q_m3d})
        flow_converted = True
        steps.append(_step(
            "Design flow in m³/day",
            r"Q = Q_{given} \times \text{conversion}",
            f"Q = {q_note} = {q_m3d:g} m³/day",
            round(q_m3d, 3), "m³/day", "unit-flow-to-m3day", cite,
            note="The exam states the flow in L/s or m³/s; the calculation works in m³/day — the conversion is shown, not assumed.",
        ))

    Q = model.flow_m3_day
    demand = model.chlorine_demand
    residual = model.residual_required
    t = model.contact_time_min

    # ── Step 1: chlorine dose ───────────────────────────────────────────────
    dose = demand + residual
    steps.append(_step(
        "Chlorine dose",
        r"D = \text{demand} + \text{residual}",
        f"{demand:g} + {residual:g} = {dose:g} {_MG_L}",
        round(dose, 3), _MG_L, "chlorine-dose", cite,
        note=(
            f"the residual carried is {residual:g} mg/L — the dose is what the water consumes "
            "plus what must be left at the tap. Dose to the demand alone and the residual is zero."
            if residual > 0
            else "no residual is carried (residual = 0), so the dose covers the demand only — "
            "nothing is left to protect the water on the way to the tap."
        ),
    ))
    checks.assert_true("dose_positive", dose > 0, f"chlorine dose D = {dose:g} mg/L must be positive")

    # ── Step 2: required CT — Table B-1 lookup, or a given value ───────────
    if model.ct_required is not None:
        ct_req = model.ct_required
        ct_req_source = "given"
        ct_req_role = "given"
        ct_req_detail = (
            f"CT_req = {ct_req:g} {_CT}, supplied as the given regulatory value — "
            "the table was not consulted"
        )
        ct_req_note = (
            "the requirement was supplied directly as a regulatory value — "
            "for any organism or disinfectant other than 3-log Giardia by free "
            "chlorine, this is how CT_req is set"
        )
    else:
        assert model.temperature_c is not None and model.ph is not None  # schema guarantees
        ct_req, ct_req_detail = lookup_ct_required(
            model.temperature_c, model.ph, residual, model.log_removal
        )
        ct_req_source = "lookup"
        ct_req_role = "derived"
        ct_req_note = (
            "read from USEPA Table B-1 (3-log Giardia by free chlorine) for the "
            f"stated conditions — {model.temperature_c:g} °C, pH {model.ph:g}, "
            f"{model.log_removal:g}-log — with linear interpolation between the "
            "table's rows, columns and temperature tables"
        )
    steps.append(_step(
        "Required CT",
        r"CT_{req} = \text{Table B-1}(T, pH, C, \log)" if ct_req_source == "lookup" else r"CT_{req} = \text{given}",
        ct_req_detail,
        round(ct_req, 2), _CT, "chlorine-ct-req", cite,
        note=ct_req_note,
    ))

    # ── Step 3: CT achieved — residual, NOT dose ────────────────────────────
    ct = residual * t
    if residual > 0:
        ct_note = (
            f"C here is the residual at the contact-tank outlet ({residual:g} {_MG_L}), "
            f"NOT the applied dose D ({dose:g} {_MG_L}) — the dose would give "
            f"CT = {dose * t:g} {_CT}, {dose / residual:g}× the regulated CT. "
            "The regulated C is the residual (40 CFR 141.2); this is the audit "
            "S12 correction."
        )
    else:
        ct_note = (
            "no residual is carried, so no CT is achieved at all — the dose "
            "covers the demand only and nothing is left to disinfect with"
        )
    steps.append(_step(
        "CT achieved",
        r"CT = C \times t",
        f"C = residual = {residual:g} {_MG_L};  CT = {residual:g} × {t:g} = {ct:g} {_CT}",
        round(ct, 2), _CT, "chlorine-ct", cite,
        note=ct_note,
    ))

    # ── Step 4: CT against the requirement ──────────────────────────────────
    margin = ct - ct_req
    utilisation = ct / ct_req
    if abs(margin) < 1e-9:
        verdict = "met exactly, with no margin"
        check_note = (
            "CT equals the requirement exactly — met, but with zero margin: colder water "
            "or a higher demand would break it. A prudent design carries margin — a bigger "
            "contact tank or a higher residual."
        )
    elif margin > 0:
        verdict = f"met, with {margin:g} {_CT} of margin"
        check_note = f"CT exceeds the requirement by {margin:g} {_CT} — the plant carries margin."
    else:
        verdict = f"NOT met — short by {abs(margin):g} {_CT}"
        if residual > 0:
            t_needed = ct_req / residual
            c_needed = ct_req / t
            fix = (
                f"At this residual the contact time would need to be {t_needed:g} min; "
                f"at this contact time the residual would need to be {round(c_needed, 2):g} {_MG_L}"
            )
            if c_needed > 3.0:
                fix += " — above the 3.0 mg/L maximum Table B-1 covers, so time, not dose, is the fix"
            check_note = (
                f"CT falls short of the requirement by {abs(margin):g} {_CT} — the "
                f"requirement is NOT met. {fix}."
            )
        else:
            check_note = (
                f"CT falls short of the requirement by {abs(margin):g} {_CT} — the "
                "requirement is NOT met; without a residual there is no disinfection at all."
            )
    steps.append(_step(
        "CT against the requirement",
        r"CT = C \times t\ \text{ vs }\ CT_{req}",
        f"CT = {ct:g} vs CT_req = {ct_req:g} — {verdict}",
        round(ct, 2), _CT, "chlorine-ct-check", cite,
        note=check_note,
    ))
    checks.assert_true(
        "ct_meets_requirement",
        ct >= ct_req,
        f"CT achieved {ct:g} mg·min/L must meet the required CT {ct_req:g} mg·min/L",
    )
    if abs(margin) < 1e-9:
        limitations.append(
            "CT is met exactly, with zero margin — colder water raises the required CT and "
            "a higher demand would break it; a prudent design carries margin"
        )
    if residual == 0:
        limitations.append(
            "no residual is carried to the tap — the water has no protection on the way "
            "there; the dose only covers the demand"
        )

    # ── Step 5: daily chlorine use ──────────────────────────────────────────
    # Pint owns the only unit conversion in the module: mg/L is g/m³, so
    # m³/day × g/m³ gives g/day, which becomes kg/day.
    dose_g_per_m3 = magnitude(quantity({"value": dose, "unit": "mg/L"}), "g/m**3")
    daily_kg = Q * dose_g_per_m3 / 1000.0
    steps.append(_step(
        "Daily chlorine use",
        r"M_{Cl} = Q \times D",
        f"{Q:,.0f} m³/day × {dose:g} g/m³ = {Q * dose_g_per_m3:,.0f} g/day = {daily_kg:g} {_KG_DAY}",
        round(daily_kg, 2), _KG_DAY, "chlorine-daily", cite,
        note=f"{dose:g} mg/L is {dose:g} g per cubic metre. The daily kilos are the plant's chemical bill — and its storage and safety case.",
    ))
    checks.assert_true("daily_use_non_negative", daily_kg >= 0, f"daily chlorine use {daily_kg:g} kg/day must be ≥ 0")

    # ── Results, in output_keys order ───────────────────────────────────────
    results: list[dict] = [
        {"key": "dose", "symbol": "D", "value": round(dose, 3), "unit": _MG_L, "classification": "result"},
        {"key": "CT", "symbol": "CT", "value": round(ct, 2), "unit": _CT, "classification": "result"},
        {"key": "ct_margin", "symbol": "CT - CT_{req}", "value": round(margin, 2), "unit": _CT, "classification": "result"},
        {"key": "utilisation", "symbol": "U", "value": round(utilisation, 3), "unit": "", "classification": "result"},
        {"key": "daily_kg", "symbol": "M_{Cl}", "value": round(daily_kg, 2), "unit": _KG_DAY, "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "Q", "name": "Design flow", "value": f"{Q:,.0f}", "unit": "m³/day", "role": "derived" if flow_converted else "given"},
        {"symbol": "demand", "name": "Chlorine demand", "value": f"{demand:g}", "unit": _MG_L, "role": "given"},
        {"symbol": "residual", "name": "Required residual", "value": f"{residual:g}", "unit": _MG_L, "role": "given"},
        {"symbol": "t", "name": "Contact time", "value": f"{t:g}", "unit": "min", "role": "given"},
    ]
    if ct_req_source == "lookup":
        parameters.extend([
            {"symbol": "T", "name": "Water temperature", "value": f"{model.temperature_c:g}", "unit": "°C", "role": "given"},
            {"symbol": "pH", "name": "Water pH", "value": f"{model.ph:g}", "unit": "", "role": "given"},
            {"symbol": "\\log", "name": "Log inactivation required", "value": f"{model.log_removal:g}", "unit": "", "role": "given"},
        ])
    parameters.extend([
        {"symbol": "CT_{req}", "name": "Required CT", "value": f"{ct_req:g}", "unit": _CT, "role": ct_req_role},
        {"symbol": "D", "name": "Chlorine dose", "value": f"{dose:g}", "unit": _MG_L, "role": "derived"},
        {"symbol": "CT", "name": "Concentration × time", "value": f"{ct:g}", "unit": _CT, "role": "derived"},
        {"symbol": "CT - CT_{req}", "name": "CT margin over the requirement", "value": f"{margin:g}", "unit": _CT, "role": "derived"},
        {"symbol": "U", "name": "Utilisation (CT / CT_req)", "value": f"{utilisation:.3f}", "unit": "", "role": "derived"},
        {"symbol": "M_{Cl}", "name": "Daily chlorine use", "value": f"{daily_kg:g}", "unit": _KG_DAY, "role": "derived"},
    ])

    assumptions = [
        "CT is computed with the residual at the contact-tank outlet as the concentration C — the regulated definition (40 CFR 141.2) — not the applied dose D; using the dose would overstate the worked plant's CT threefold (45 instead of 15)",
    ]
    if ct_req_source == "lookup":
        assumptions.append(
            "the required CT is read from USEPA Table B-1 for 3-log Giardia by free chlorine "
            "at the stated temperature, pH and residual, with linear interpolation between "
            "the table's rows, columns and temperature tables; other log removals scale "
            "the 3-log value by log/3, as the table's own log columns are built"
        )
    else:
        assumptions.append(
            "the required CT was supplied as a given regulatory value — the table was not "
            "consulted; for any organism or disinfectant other than 3-log Giardia by free "
            "chlorine, CT_req is set this way"
        )
    assumptions.append(
        "contact time is the time in the clear-water tank at peak flow; the tank must be baffled so the water actually spends that long in it (t₁₀, not the mean)",
    )
    limitations.extend([
        "the lookup covers 3-log Giardia by free chlorine only (Table B-1, 0.5–25 °C, pH 6.0–9.0, residual ≤ 3.0 mg/L) — other organisms or disinfectants need CT_req supplied directly",
        "the residual used for CT is the required tap residual — the outlet residual is higher in a real plant, so the computed CT understates the true outlet CT (conservative)",
        "chlorine decay along the distribution system is outside this module — the residual at the tap is what the dose must protect, and it falls with distance and time",
    ])

    # ── Plot: CT accumulating with contact time ──────────────────────────────
    # CT = C·t at a constant residual, so the achieved CT grows linearly
    # with time at slope C and meets the requirement at t_req = CT_req/C.
    # The curve is sampled from the module's own formula, not measured.
    _ct_points = [
        {"t_min": round(t * f, 2), "ct": round(residual * t * f, 2)}
        for f in (0.0, 0.25, 0.5, 0.75, 1.0)
    ]
    _t_req = round(ct_req / residual, 2) if residual > 0 else None

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [
            {
                "kind": "disinfection_ct",
                "format": "svg",
                "storage_path": None,
                "dose": round(dose, 3),
                "demand": demand,
                "residual": residual,
                "contact_time_min": t,
                "ct": round(ct, 2),
                "ct_required": ct_req,
                "ct_margin": round(margin, 2),
                "utilisation": round(utilisation, 3),
                "daily_kg": round(daily_kg, 2),
                "flow_m3_day": Q,
                "t_required_min": _t_req,
                "curve": _ct_points,
            }
        ],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="env.water_disinfection",
            module_version=VERSION,
            formula_id="chlorine-ct",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="env.water_disinfection",
        version=VERSION,
        domain="environmental",
        schema=WaterDisinfectionInput,
        fn=run,
        output_keys=["dose", "CT", "ct_margin", "utilisation", "daily_kg"],
        formula_ids=[
            "chlorine-dose",
            "chlorine-ct-req",
            "chlorine-ct",
            "chlorine-ct-check",
            "chlorine-daily",
        ],
    )
)
