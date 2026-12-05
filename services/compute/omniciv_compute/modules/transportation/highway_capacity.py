"""``trn.highway_capacity`` — capacity and level of service of a basic
freeway or multilane highway segment (Highway Capacity Manual, 6th
edition, Chapter 12 — basic freeway and multilane share the chapter
in the 6th edition; multilane was Chapter 14 in the 5th/2010 edition).

The demand flow rate is converted to passenger cars per hour per lane,
compared with the capacity per lane for the free-flow speed, and the
level of service follows from the density. The operating speed is taken
as the free-flow speed — the HCM speed–flow curve is not modelled, so
near capacity the reported density (and LOS) is optimistic; see the
limitations. Weaving sections, ramps, merge/diverge areas and
intersections are outside this module entirely.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` reproduce every number by hand (docs/GUARDRAILS.md §4).
"""
from __future__ import annotations

from ...core import provenance, registry
from ...core.derivations import hcm_ffs_adjustments
from ...core.validation import Checks
from ...schemas.transportation.highway_capacity import HighwayCapacityInput

VERSION = "0.1.0"

# Passenger-car equivalents E_T / E_R by terrain (HCM Ch. 12).
_PCE = {
    "level": (1.5, 1.2),
    "rolling": (2.5, 2.0),
    "mountainous": (4.5, 4.0),
}

# Capacity per lane (pc/h/ln) by free-flow speed (mph) — HCM capacity
# table, as (minimum FFS for the band, capacity). Basic freeway (Ch. 12):
# 75/70 → 2400, 65 → 2350, 60 → 2300, 55 → 2250. Multilane (Ch. 12):
# 70/65 → 2300 (c = 1900 + 20·(FFS − 45), capped at 2300 — HCM 6th
# Exhibit 12-4; the 67.5 mph worked example in the HCM applications
# guide reports c = 2300 pc/h/ln), 60 → 2200, 55 → 2100, 50 → 2000,
# 45 → 1900.
_CAPACITY_FREEWAY = [(70, 2400), (65, 2350), (60, 2300), (55, 2250)]
_CAPACITY_MULTILANE = [(70, 2300), (65, 2300), (60, 2200), (55, 2100), (50, 2000), (45, 1900)]

# LOS density thresholds (pc/mi/ln): A ≤ 11, B ≤ 18, C ≤ 26, D ≤ 35,
# E ≤ 45, F > 45 (HCM Ch. 12 — basic freeway and multilane share the chapter in the 6th edition).
_LOS_BANDS = [(11, "A"), (18, "B"), (26, "C"), (35, "D"), (45, "E")]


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


def _capacity_per_lane(facility: str, ffs: float):
    table = _CAPACITY_FREEWAY if facility == "freeway" else _CAPACITY_MULTILANE
    for floor, cap in table:
        if ffs >= floor:
            return cap, floor
    return None, table[-1][0]


def _los(density: float, vc: float) -> str:
    if vc > 1.0:
        return "F"
    for limit, letter in _LOS_BANDS:
        if density <= limit:
            return letter
    return "F"


def run(model: HighwayCapacityInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []
    cite = standard_citation

    # ── Heavy-vehicle factor ─────────────────────────────────────────────────
    if model.heavy_vehicle_factor is not None:
        f_hv = model.heavy_vehicle_factor
        f_hv_src = "given"
    else:
        e_t, e_r = _PCE[model.terrain]
        p_t, p_r = model.pct_trucks / 100.0, model.pct_rvs / 100.0
        f_hv = 1.0 / (1.0 + p_t * (e_t - 1.0) + p_r * (e_r - 1.0))
        f_hv_src = "terrain"
    if f_hv_src == "terrain":
        steps.append(_step(
            "Heavy-vehicle factor",
            r"f_{HV} = \dfrac{1}{1 + P_T(E_T - 1) + P_R(E_R - 1)}",
            f"f_HV = 1 / (1 + {model.pct_trucks / 100.0:g}·({ _PCE[model.terrain][0]:g} − 1) + {model.pct_rvs / 100.0:g}·({_PCE[model.terrain][1]:g} − 1)) = {f_hv:.4f} "
            f"({model.terrain} terrain: E_T = {_PCE[model.terrain][0]:g}, E_R = {_PCE[model.terrain][1]:g})",
            round(f_hv, 4), "", "hc_fhv", cite,
        ))
    else:
        steps.append(_step(
            "Heavy-vehicle factor (given)",
            r"f_{HV}",
            f"f_HV = {f_hv:g} (specified — the truck/RV shares are not used)",
            round(f_hv, 4), "", "hc_fhv", cite,
        ))

    # ── Demand flow rate ─────────────────────────────────────────────────────
    v_p = model.volume / (model.phf * model.num_lanes * f_hv * model.driver_population_factor)
    steps.append(_step(
        "Demand flow rate",
        r"v_p = \dfrac{V}{PHF \cdot N \cdot f_{HV} \cdot f_p}",
        f"v_p = {model.volume:g} / ({model.phf:g}·{model.num_lanes:g}·{f_hv:.4f}·{model.driver_population_factor:g}) = {v_p:.2f} pc/h/ln",
        round(v_p, 2), "pc/h/ln", "hc_flow_rate", cite,
    ))

    # ── Free-flow speed ──────────────────────────────────────────────────────
    if model.free_flow_speed is not None:
        ffs = model.free_flow_speed
        steps.append(_step(
            "Free-flow speed (given)",
            r"FFS",
            f"FFS = {ffs:g} mph (specified)",
            round(ffs, 2), "mph", "hc_ffs", cite,
        ))
    else:
        if model.geometry is not None:
            # H9 — the four adjustments from the HCM tables, from the givens.
            adj_out = hcm_ffs_adjustments(
                model.geometry.lane_width_ft,
                model.geometry.lateral_clearance_ft,
                model.geometry.num_lanes,
                model.geometry.interchange_density,
            )
            steps.extend(adj_out["steps"])
            f_lw = adj_out["f_lw_mph"]
            f_lc = adj_out["f_lc_mph"]
            f_n = adj_out["f_n_mph"]
            f_id = adj_out["f_id_mph"]
        else:
            f_lw = model.lane_width_adj
            f_lc = model.lateral_clearance_adj
            f_n = model.num_lanes_adj
            f_id = model.interchange_density_adj
        adj = f_lw + f_lc + f_n + f_id
        ffs = model.base_free_flow_speed - adj
        steps.append(_step(
            "Free-flow speed from the base speed less adjustments",
            r"FFS = BFFS - f_{LW} - f_{LC} - f_N - f_{ID}",
            f"FFS = {model.base_free_flow_speed:g} − {f_lw:g} − {f_lc:g} − {f_n:g} − {f_id:g} = {ffs:.2f} mph",
            round(ffs, 2), "mph", "hc_ffs", cite,
        ))
    checks.assert_true("ffs_positive", ffs > 0, "the free-flow speed must be positive")

    # ── Capacity per lane (table lookup; below the floor is out of scope) ───
    cap_lane, floor = _capacity_per_lane(model.facility_type, ffs)
    if cap_lane is None:
        limitations.append(
            f"free-flow speed {ffs:.1f} mph is below the HCM capacity table's floor "
            f"({floor} mph for a {model.facility_type} segment) — no capacity is reported, "
            "rather than a guessed one"
        )
        checks.assert_true("capacity_in_scope", False,
                           f"FFS = {ffs:.1f} mph is below the capacity table floor ({floor} mph)")
        return {
            "status": "anomaly",
            "results": [],
            "parameters": [
                {"symbol": "v_p", "name": "Demand flow rate", "value": f"{v_p:.2f}", "unit": "pc/h/ln", "role": "derived"},
                {"symbol": "FFS", "name": "Free-flow speed", "value": f"{ffs:.2f}", "unit": "mph", "role": "derived"},
            ],
            "assumptions": [
                "basic freeway (HCM Ch. 12) or multilane highway (HCM Ch. 12) segment only — weaving, ramps, merge/diverge and intersections are out of scope",
                "operating speed is taken as the free-flow speed; the HCM speed–flow curve is not modelled",
            ],
            "limitations": limitations,
            "steps": steps,
            "plots": [],
            "checks": checks.items,
            "provenance": provenance.build(
                inputs=model.model_dump(), module_key="trn.highway_capacity",
                module_version=VERSION, formula_id="hc_capacity", standard_citation=cite,
            ),
        }
    cap_total = cap_lane * model.num_lanes
    cap_note = (
        f"FFS = {ffs:.1f} mph falls in the ≥ {floor} mph band of the HCM capacity table, "
        f"so c_lane = {cap_lane:g} pc/h/ln — the next band up does not apply at this speed"
    )
    steps.append(_step(
        "Capacity per lane and for the segment",
        r"c = c_{lane} \cdot N",
        f"FFS = {ffs:.1f} mph → c_lane = {cap_lane:g} pc/h/ln (HCM capacity table) → c = {cap_lane:g}·{model.num_lanes:g} = {cap_total:g} pc/h",
        round(cap_lane, 0), "pc/h/ln", "hc_capacity", cite,
        note=cap_note,
    ))

    # ── v/c, density, LOS ────────────────────────────────────────────────────
    vc = v_p / cap_lane
    density = v_p / ffs  # operating speed taken as FFS (stated assumption)
    los = _los(density, vc)
    vc_note = (
        f"v/c = {vc:.3f} > 1, so demand exceeds capacity — the segment is oversaturated"
        if vc > 1.0 else
        f"v/c = {vc:.3f} ≤ 1, so demand fits within capacity — the segment is undersaturated"
    )
    steps.append(_step(
        "Volume-to-capacity ratio",
        r"v/c = \dfrac{v_p}{c_{lane}}",
        f"v/c = {v_p:.2f} / {cap_lane:g} = {vc:.3f}",
        round(vc, 3), "", "hc_vc", cite,
        note=vc_note,
    ))
    steps.append(_step(
        "Density (at the free-flow speed)",
        r"D = \dfrac{v_p}{S},\quad S = FFS",
        f"D = {v_p:.2f} / {ffs:.2f} = {density:.2f} pc/mi/ln",
        round(density, 2), "pc/mi/ln", "hc_density", cite,
        note="operating speed S is taken as the free-flow speed — the HCM speed–flow curve is not modelled, so near capacity this density is optimistic",
    ))
    if vc > 1.0:
        los_note = (f"v/c = {vc:.3f} > 1, so LOS F is forced by the oversaturation "
                    f"whatever the density {density:.2f} pc/mi/ln says")
    else:
        _band = next((letter for limit, letter in _LOS_BANDS if density <= limit), "F")
        if _band == "F":
            los_note = (f"D = {density:.2f} > 45 pc/mi/ln, above the E band, so LOS F — "
                        f"the density alone forces F (v/c = {vc:.3f} ≤ 1)")
        else:
            _band_limit = next(limit for limit, letter in _LOS_BANDS if density <= limit)
            los_note = (f"D = {density:.2f} ≤ {_band_limit} pc/mi/ln, so the {_band} band governs — "
                        f"LOS {_band} (v/c = {vc:.3f} ≤ 1, so no forced F)")
    steps.append(_step(
        "Level of service from the density",
        r"LOS = LOS(D),\quad A \le 11 < B \le 18 < C \le 26 < D \le 35 < E \le 45 < F",
        f"D = {density:.2f} pc/mi/ln → LOS {los}" + (f" (v/c = {vc:.3f} > 1 also forces LOS F)" if vc > 1 else ""),
        None, "", "hc_los", cite,
        note=los_note,
    ))
    checks.assert_true("within_capacity", vc <= 1.0,
                       f"demand v_p = {v_p:.2f} pc/h/ln must not exceed capacity {cap_lane:g} pc/h/ln (v/c = {vc:.3f})")
    checks.assert_true("density_in_range", density <= 45.0 or vc <= 1.0,
                       f"density D = {density:.2f} pc/mi/ln is at the LOS E/F boundary")

    results: list[dict] = [
        {"key": "f_HV", "symbol": "f_{HV}", "value": round(f_hv, 4), "unit": "", "classification": "result"},
        {"key": "v_p", "symbol": "v_p", "value": round(v_p, 2), "unit": "pc/h/ln", "classification": "result"},
        {"key": "FFS", "symbol": "FFS", "value": round(ffs, 2), "unit": "mph", "classification": "result"},
        {"key": "capacity_per_lane", "symbol": "c_{lane}", "value": round(cap_lane, 0), "unit": "pc/h/ln", "classification": "result"},
        {"key": "capacity_total", "symbol": "c", "value": round(cap_total, 0), "unit": "pc/h", "classification": "result"},
        {"key": "vc_ratio", "symbol": "v/c", "value": round(vc, 3), "unit": "", "classification": "result"},
        {"key": "density", "symbol": "D", "value": round(density, 2), "unit": "pc/mi/ln", "classification": "result"},
    ]

    parameters: list[dict] = [
        {"symbol": "\\text{facility}", "name": "Facility type", "value": model.facility_type, "unit": "", "role": "given"},
        {"symbol": "V", "name": "Hourly demand volume", "value": f"{model.volume:g}", "unit": "veh/h", "role": "given"},
        {"symbol": "PHF", "name": "Peak-hour factor", "value": f"{model.phf:g}", "unit": "", "role": "given"},
        {"symbol": "N", "name": "Lanes in the direction", "value": f"{model.num_lanes:g}", "unit": "", "role": "given"},
        {"symbol": "f_p", "name": "Driver-population factor", "value": f"{model.driver_population_factor:g}", "unit": "", "role": "given"},
        {"symbol": "f_{HV}", "name": "Heavy-vehicle factor", "value": f"{f_hv:.4f}", "unit": "", "role": "given" if f_hv_src == "given" else "derived"},
        {"symbol": "v_p", "name": "Demand flow rate", "value": f"{v_p:.2f}", "unit": "pc/h/ln", "role": "derived"},
        {"symbol": "FFS", "name": "Free-flow speed", "value": f"{ffs:.2f}", "unit": "mph", "role": "derived"},
        {"symbol": "c_{lane}", "name": "Capacity per lane", "value": f"{cap_lane:g}", "unit": "pc/h/ln", "role": "derived"},
        {"symbol": "v/c", "name": "Volume-to-capacity ratio", "value": f"{vc:.3f}", "unit": "", "role": "derived"},
        {"symbol": "D", "name": "Density", "value": f"{density:.2f}", "unit": "pc/mi/ln", "role": "derived"},
        {"symbol": "LOS", "name": "Level of service", "value": los, "unit": "", "role": "derived"},
    ]

    assumptions = [
        "Highway Capacity Manual, 6th edition — basic freeway segment or multilane highway segment (both Ch. 12), US customary units",
        "operating speed S is taken as the free-flow speed; the HCM speed–flow curve (speed falling as flow approaches capacity) is not modelled",
        "density thresholds: LOS A ≤ 11, B ≤ 18, C ≤ 26, D ≤ 35, E ≤ 45 pc/mi/ln; F above 45 or when v/c > 1",
        ("heavy-vehicle factor supplied directly" if f_hv_src == "given"
         else f"heavy-vehicle factor from the {model.terrain} passenger-car equivalents (E_T = {_PCE[model.terrain][0]:g}, E_R = {_PCE[model.terrain][1]:g})"),
        f"peak-hour factor PHF = {model.phf:g} (assumed 0.92 unless changed)",
    ]
    limitations.extend([
        "near capacity the true density — and the true LOS — can be worse than reported, because speed is held at FFS; treat a LOS close to a threshold, or v/c above about 0.85, as indicative, not definitive",
        "weaving sections, ramps, merge/diverge areas and intersections are outside this module (HCM Chapters 13–15 and 19–23) — do not use it for them",
        "a free-flow speed below the capacity table's floor has no capacity in this module — it is refused, not guessed",
    ])

    # Mean spacing between vehicles in a lane (1 mile = 1609.34 m) — the
    # 3D view draws one car per spacing over three spacings. The lane width
    # (3.65 m, a standard 12 ft lane) is nominal: the module carries none.
    spacing_m = round(1609.34 / density, 2) if density > 0 else None
    highway_plot = {
        "kind": "highway_segment",
        "facility": model.facility_type,
        "num_lanes": model.num_lanes,
        "v_p": round(v_p, 2),
        "cap_lane": round(cap_lane, 0),
        "cap_total": round(cap_total, 0),
        "vc_ratio": round(vc, 3),
        "density": round(density, 2),
        "los": los,
        "ffs": round(ffs, 2),
        "f_hv": round(f_hv, 4),
        "spacing_m": spacing_m,
        "length_m": round(3.0 * spacing_m, 2) if spacing_m is not None else None,
        "lane_width_m": 3.65,
    }
    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [highway_plot],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="trn.highway_capacity",
            module_version=VERSION,
            formula_id="hc_los",
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="trn.highway_capacity",
        version=VERSION,
        domain="transportation",
        schema=HighwayCapacityInput,
        fn=run,
        output_keys=["f_HV", "v_p", "FFS", "capacity_per_lane", "capacity_total", "vc_ratio", "density"],
        formula_ids=["hc_fhv", "hc_flow_rate", "hc_ffs", "hc_capacity", "hc_vc", "hc_density", "hc_los"],
    )
)
