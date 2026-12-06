"""geotech.spt_cpt_correlation — SPT blow-count corrections and CPT
interpretation, for **in-situ** ground investigation.

Scope (v0.1.0): two modes, one module (the borehole log and the cone
sounding of the same ground are one field visit).

SPT (mode ``spt``)
------------------
The raw blow count N (blows per 300 mm) is corrected to N60 and to the
overburden-normalised (N1)60::

    (N1)60 = N · CE · CR · CS · CB · Cn

with the Skempton (1986) correction factors, each stated in the steps:

* energy ``CE = ER/60`` (ER = hammer energy ratio, %);
* rod length ``CR`` — 0.75 below 3 m, 0.80 at 3–4 m, 0.85 at 4–6 m,
  0.95 at 6–10 m, 1.00 above 10 m;
* sampler ``CS`` — 1.00 with liners, 1.20 without;
* borehole diameter ``CB`` — 1.00 at 65–115 mm, 1.05 at 150 mm,
  1.15 at 200 mm;
* overburden ``Cn = sqrt(pa/σ′_v)``, pa = 100 kPa (Liao & Whitman
  1986), capped at 2.0.

Correlations from (N1)60, both EMPIRICAL and labelled as such:

* friction angle, Wolff (1989) fit to the Peck, Hanson & Thornburn
  (1974) chart::

      φ′ = 27.1 + 0.3·(N1)60 − 0.00054·(N1)60²   (degrees)

  stated range (N1)60 = 4–50;
* relative density, Skempton (1986), normally consolidated quartz
  sands only::

      Dr = sqrt((N1)60 / 60)   (as a fraction, reported as %)

  stated range (N1)60 ≤ 60.

CPT (mode ``cpt``)
------------------
Cone resistance qc, with the corrected total resistance
``qt = qc + u2·(1 − a)`` when pore pressure u2 behind the cone is
supplied (a = cone area ratio, default 0.8); otherwise qt = qc.

* sand — friction angle, Robertson & Campanella (1983), EMPIRICAL::

      φ′ = arctan(0.1 + 0.38·log10(qt/σ′_v))   (degrees)

  stated range qt/σ′_v = 10–1000, uncemented predominantly quartz
  sands;
* clay — undrained shear strength, EMPIRICAL::

      su = (qt − σv) / Nk

  with the cone factor Nk supplied (default 15, usual range 10–20);
* with sleeve friction fs — soil behaviour type index, Robertson
  (1990)::

      Qt = (qt − σv)/σ′_v,   Fr = fs/(qt − σv)·100 (%)
      Ic = sqrt((3.47 − log10 Qt)² + (log10 Fr + 1.22)²)

  and its behaviour-type zone (Ic > 3.60 organic clay; 2.95–3.60
  clay; 2.60–2.95 silt mixture; 2.05–2.60 sand mixture; 1.31–2.05
  sand; < 1.31 gravelly sand).

Outside a correlation's stated range the correlation is NOT
extrapolated: the measured corrections are still returned, the
correlation result is withheld, and the run reports ``anomaly``
with the reason stated (the levelling precedent — raw values remain
available, the derived value is withheld).

Standards cited are the test procedures only (BS EN ISO 22476-3 /
22476-1, or ASTM D1586 / D5778); the correlations themselves are
empirical and are cited to their named authors, never to a code
clause.

The run carries a ``spt_cpt`` plot. SPT: the correction chain
N → N60 → (N1)60 with each Skempton / Liao & Whitman factor, plus
the φ′ and D_r the correlations give. CPT: the cone sounding in
section (q_t against σ_v and σ′_v) and — when sleeve friction was
measured — the sounding's point on Robertson's (1990) soil
behaviour type chart, the I_c circles being the chart's own
definition (I_c is the distance from (log₁₀ Q_t, log₁₀ F_r) =
(3.47, −1.22)). Charts and a schematic, not geometry, so 2D-only.

Deterministic, self-checking and fully transparent — the returned
``steps[]`` are a Worked Calculation sufficient to reproduce every
number by hand (docs/GUARDRAILS.md §4). The LLM must never
reproduce this math itself.
"""
from __future__ import annotations

import math

from ...core import provenance, registry
from ...core.derivations import overburden_stress
from ...core.validation import Checks
from ...schemas.geotechnical.spt_cpt_correlation import SptCptCorrelationInput

VERSION = "0.1.0"
_PA = 100.0  # reference stress for the overburden correction, kPa
_DEG = "°"
_KPA = "kPa"
_PCT = "%"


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


def _rod_correction(rod_length: float) -> tuple[float, str]:
    """Skempton (1986) rod-length correction CR."""
    if rod_length < 3.0:
        return 0.75, "rod < 3 m"
    if rod_length < 4.0:
        return 0.80, "rod 3–4 m"
    if rod_length < 6.0:
        return 0.85, "rod 4–6 m"
    if rod_length < 10.0:
        return 0.95, "rod 6–10 m"
    return 1.00, "rod > 10 m"


def _borehole_correction(diameter_mm: float) -> tuple[float, str]:
    """Skempton (1986) borehole-diameter correction CB."""
    if diameter_mm <= 115.0:
        return 1.00, "borehole 65–115 mm"
    if diameter_mm <= 150.0:
        return 1.05, "borehole 150 mm"
    return 1.15, "borehole 200 mm"


def _sbt_zone(ic: float) -> str:
    """Robertson (1990) soil behaviour type zone from Ic."""
    if ic > 3.60:
        return "Organic clay — organic soils"
    if ic > 2.95:
        return "Clay — clay to silty clay"
    if ic > 2.60:
        return "Silt mixture — clayey silt to silty clay"
    if ic > 2.05:
        return "Sand mixture — silty sand to sandy silt"
    if ic > 1.31:
        return "Sand — clean sand to silty sand"
    return "Gravelly sand — gravelly sand to sand"


def _sbt_band(ic: float) -> str:
    """Robertson (1990) Ic band the index falls in, as a stated range."""
    if ic > 3.60:
        return "Ic > 3.60"
    if ic > 2.95:
        return "2.95 < Ic ≤ 3.60"
    if ic > 2.60:
        return "2.60 < Ic ≤ 2.95"
    if ic > 2.05:
        return "2.05 < Ic ≤ 2.60"
    if ic > 1.31:
        return "1.31 < Ic ≤ 2.05"
    return "Ic ≤ 1.31"


def run(model: SptCptCorrelationInput, standard_citation: str | None = None) -> dict:
    checks = Checks()
    steps: list[dict] = []
    limitations: list[str] = []

    if model.standard == "ASTM":
        cite = standard_citation or ("ASTM D1586" if model.mode == "spt" else "ASTM D5778")
        std_name = "ASTM D1586" if model.mode == "spt" else "ASTM D5778"
    else:
        cite = standard_citation or ("BS EN ISO 22476-3" if model.mode == "spt" else "BS EN ISO 22476-1")
        std_name = "BS EN ISO 22476-3" if model.mode == "spt" else "BS EN ISO 22476-1"

    results: list[dict] = []
    parameters: list[dict] = []
    plot: dict | None = None
    assumptions = [
        f"test procedure to {std_name} — the standard governs how the test is run, not the correlations below",
        "every correlation in this module is EMPIRICAL: it estimates a soil property from an index test, it does not measure it",
    ]
    formula_id = "spt_n1_60" if model.mode == "spt" else "cpt_su"

    # H13 — the rod length, the borehole diameter and the stresses in the
    # units the exam gave them, converted explicitly to the module's
    # canonical m / mm / kPa before any use. The stress unit field governs
    # DIRECT stresses only: overburden-derived stresses are already kPa
    # and are resolved after this block, so they are never converted.
    rod_converted = model.rod_length_unit == "mm"
    bore_converted = model.borehole_diameter_unit == "m"
    stress_converted = model.stress_unit == "MPa"
    if rod_converted:
        rod_m = model.rod_length / 1000.0
        model = model.model_copy(update={"rod_length": rod_m})
        steps.append(_step(
            "Drill-rod length in metres",
            r"L = L_{mm} / 1000",
            f"L = {model.rod_length * 1000:g} mm ÷ 1000 = {rod_m:g} m",
            round(rod_m, 3), "m", "unit-length-mm-m", cite,
            note="The log gives the rod length in mm while the correction tables work in m — converted here, not assumed.",
        ))
    if bore_converted:
        bore_mm = model.borehole_diameter * 1000.0
        model = model.model_copy(update={"borehole_diameter": bore_mm})
        steps.append(_step(
            "Borehole diameter in millimetres",
            r"D = D_m \times 1000",
            f"D = {model.borehole_diameter / 1000:g} m × 1000 = {bore_mm:g} mm",
            round(bore_mm, 3), "mm", "unit-length-m-mm", cite,
            note="The log gives the borehole diameter in m while the correction tables work in mm — converted here, not assumed.",
        ))
    if stress_converted:
        updates: dict = {}
        parts = []
        for name, sym in (("sigma_v_eff", "σ′_v"), ("sigma_v", "σv"), ("qc", "qc"), ("fs", "fs"), ("u2", "u2")):
            v = getattr(model, name)
            if v is not None:
                updates[name] = v * 1000.0
                parts.append(f"{sym}: {v:g} MPa × 1000 = {v * 1000.0:g} kPa")
        if updates:
            model = model.model_copy(update=updates)
            steps.append(_step(
                "Stresses in kPa",
                r"\sigma = \sigma_{MPa} \times 1000",
                "; ".join(parts),
                round(next(getattr(model, n) for n in ("sigma_v_eff", "sigma_v", "qc", "fs", "u2") if getattr(model, n) is not None), 3), _KPA, "unit-stress-mpa-kpa", cite,
                note="The log gives the stresses in MPa while the corrections work in kPa (1 MPa = 1000 kPa) — converted here, not assumed.",
            ))

    # ── H7: stresses at the test depth from the soil layers when given ──────
    stresses_derived = model.overburden is not None
    if stresses_derived:
        ob = overburden_stress(
            [layer.model_dump() for layer in model.overburden.layers],
            model.overburden.depth_m,
            model.overburden.water_table_m,
        )
        steps.extend(ob["steps"])
        model = model.model_copy(update={"sigma_v": ob["sigma_v_kpa"], "sigma_v_eff": ob["sigma_v_eff_kpa"]})

    if model.mode == "spt":
        n = model.N
        sig_eff = model.sigma_v_eff
        ce = model.energy_ratio / 60.0
        cr, cr_band = _rod_correction(model.rod_length)
        cs = 1.00 if model.sampler_liners else 1.20
        cb, cb_band = _borehole_correction(model.borehole_diameter)
        cn_raw = math.sqrt(_PA / sig_eff)
        cn = min(cn_raw, 2.0)
        n60 = n * ce * cr * cs * cb
        n1_60 = n60 * cn

        steps.append(_step(
            "Energy correction (CE = ER/60)",
            r"C_E = \dfrac{ER}{60}",
            f"C_E = {model.energy_ratio:g}/60 = {ce:.4f}",
            round(ce, 4), None, "spt_n60", cite,
        ))
        steps.append(_step(
            "Rod-length, sampler and borehole corrections (Skempton 1986)",
            r"C_R,\ C_S,\ C_B",
            f"C_R = {cr:.2f} ({cr_band});  C_S = {cs:.2f} ({'sampler with liners' if model.sampler_liners else 'sampler without liners'});  "
            f"C_B = {cb:.2f} ({cb_band})",
            round(cr * cs * cb, 4), None, "spt_n60", "Skempton (1986)",
        ))
        steps.append(_step(
            "Overburden correction (Liao & Whitman 1986)",
            r"C_n = \sqrt{\dfrac{p_a}{\sigma'_v}},\quad C_n \le 2.0",
            f"C_n = √({ _PA:g}/{sig_eff:g}) = {cn_raw:.4f}" + (" → capped at 2.00" if cn_raw > 2.0 else ""),
            round(cn, 4), None, "spt_cn", "Liao & Whitman (1986)",
            note=(f"C_n,raw = {cn_raw:.4f} > 2.0, so the 2.0 cap bites and C_n = 2.00 is used"
                  if cn_raw > 2.0 else
                  f"C_n,raw = {cn_raw:.4f} ≤ 2.0, so the cap does not bite and the calculated value stands"),
        ))
        steps.append(_step(
            "Corrected blow count N60",
            r"N_{60} = N \cdot C_E \cdot C_R \cdot C_S \cdot C_B",
            f"N60 = {n:g}·{ce:.4f}·{cr:.2f}·{cs:.2f}·{cb:.2f} = {n60:.2f}",
            round(n60, 2), None, "spt_n60", cite,
        ))
        steps.append(_step(
            "Overburden-normalised blow count (N1)60",
            r"(N_1)_{60} = N_{60} \cdot C_n",
            f"(N1)60 = {n60:.2f}·{cn:.4f} = {n1_60:.2f}",
            round(n1_60, 2), None, "spt_n1_60", cite,
        ))
        results.append({"key": "N60", "symbol": "N_{60}", "value": round(n60, 2), "unit": "", "classification": "result"})
        results.append({"key": "N1_60", "symbol": "(N_1)_{60}", "value": round(n1_60, 2), "unit": "", "classification": "result"})

        # ── Empirical correlations from (N1)60 ──────────────────────────
        phi = None
        dr = None
        phi_in_range = 4.0 <= n1_60 <= 50.0
        checks.assert_true(
            "phi_correlation_range", phi_in_range,
            f"the Wolff (1989) friction-angle fit to the Peck, Hanson & Thornburn (1974) chart is stated for (N1)60 = 4–50 (got {n1_60:.2f})",
        )
        if phi_in_range:
            phi = 27.1 + 0.3 * n1_60 - 0.00054 * n1_60 ** 2
            steps.append(_step(
                "Friction angle — EMPIRICAL (Wolff 1989)",
                r"\phi' = 27.1 + 0.3\,(N_1)_{60} - 0.00054\,(N_1)_{60}^{2}",
                f"φ′ = 27.1 + 0.3·{n1_60:.2f} − 0.00054·{n1_60:.2f}² = {phi:.1f}°  (EMPIRICAL — stated for (N1)60 = 4–50)",
                round(phi, 1), _DEG, "spt_phi_peck", "Wolff (1989), fit to Peck, Hanson & Thornburn (1974)",
                note="EMPIRICAL correlation for sands — Wolff's quadratic fit to the Peck, Hanson & Thornburn chart, an estimate from the blow count, not a measured friction angle.",
            ))
            results.append({"key": "phi", "symbol": r"\phi'", "value": round(phi, 1), "unit": _DEG, "classification": "result"})
        else:
            limitations.append(
                f"friction angle NOT computed — (N1)60 = {n1_60:.2f} is outside the Wolff (1989) "
                "range of 4–50; the correlation was not extrapolated"
            )
            steps.append(_step(
                "Friction angle — NOT computed (outside stated range)",
                r"\phi' = 27.1 + 0.3\,(N_1)_{60} - 0.00054\,(N_1)_{60}^{2}",
                f"(N1)60 = {n1_60:.2f} is outside the Wolff (1989) range of 4–50 "
                "— the correlation was not extrapolated, so no friction angle is reported",
                None, None, "spt_phi_peck", "Wolff (1989), fit to Peck, Hanson & Thornburn (1974)",
            ))
        dr_in_range = n1_60 <= 60.0
        checks.assert_true(
            "dr_correlation_range", dr_in_range,
            f"the Skempton relative-density correlation is stated for (N1)60 ≤ 60 (got {n1_60:.2f})",
        )
        if dr_in_range:
            dr = math.sqrt(n1_60 / 60.0) * 100.0
            steps.append(_step(
                "Relative density — EMPIRICAL (Skempton 1986)",
                r"D_r = \sqrt{\dfrac{(N_1)_{60}}{60}}",
                f"D_r = √({n1_60:.2f}/60) = {dr / 100.0:.3f} = {dr:.1f}%  (EMPIRICAL — normally consolidated quartz sands only)",
                round(dr, 1), _PCT, "spt_dr_skempton", "Skempton (1986)",
                note="EMPIRICAL correlation for normally consolidated quartz sands — an estimate from the blow count, not a measured density.",
            ))
            results.append({"key": "Dr", "symbol": "D_r", "value": round(dr, 1), "unit": _PCT, "classification": "result"})
        else:
            limitations.append(
                f"relative density NOT computed — (N1)60 = {n1_60:.2f} exceeds the Skempton (1986) range of (N1)60 ≤ 60; "
                "the correlation was not extrapolated"
            )
            steps.append(_step(
                "Relative density — NOT computed (outside stated range)",
                r"D_r = \sqrt{\dfrac{(N_1)_{60}}{60}}",
                f"(N1)60 = {n1_60:.2f} exceeds the Skempton (1986) range of (N1)60 ≤ 60 "
                "— the correlation was not extrapolated, so no relative density is reported",
                None, None, "spt_dr_skempton", "Skempton (1986)",
            ))

        parameters.extend([
            {"symbol": "N", "name": "Raw SPT blow count", "value": f"{n:g}", "unit": "blows/300 mm", "role": "given"},
            {"symbol": r"\sigma'_v", "name": "Effective vertical stress at test depth", "value": f"{sig_eff:g}", "unit": _KPA, "role": "derived" if (stresses_derived or stress_converted) else "given"},
            {"symbol": "ER", "name": "Hammer energy ratio", "value": f"{model.energy_ratio:g}", "unit": _PCT, "role": "given"},
            {"symbol": "C_n", "name": "Overburden correction (Liao & Whitman 1986)", "value": f"{cn:.4f}", "unit": "", "role": "derived"},
            {"symbol": "N_{60}", "name": "Energy-corrected blow count", "value": f"{n60:.2f}", "unit": "", "role": "derived"},
            {"symbol": "(N_1)_{60}", "name": "Overburden-normalised blow count", "value": f"{n1_60:.2f}", "unit": "", "role": "derived"},
        ])
        plot = {
            "kind": "spt_cpt",
            "mode": "spt",
            "N": n,
            "N60": round(n60, 2),
            "N1_60": round(n1_60, 2),
            "CE": round(ce, 4),
            "CR": cr,
            "CS": cs,
            "CB": cb,
            "Cn": round(cn, 4),
            "phi": round(phi, 1) if phi is not None else None,
            "Dr": round(dr, 1) if dr is not None else None,
        }
        if phi is not None:
            parameters.append({"symbol": r"\phi'", "name": "Friction angle (Wolff 1989, EMPIRICAL)", "value": f"{phi:.1f}", "unit": _DEG, "role": "derived"})
        if dr is not None:
            parameters.append({"symbol": "D_r", "name": "Relative density (Skempton 1986, EMPIRICAL)", "value": f"{dr:.1f}", "unit": _PCT, "role": "derived"})
        assumptions.extend([
            "SPT blow count is the raw field N per 300 mm of penetration after the seating drive",
            "the overburden correction normalises to pa = 100 kPa; it does not correct for soil type, ageing or cementation",
        ])
        limitations.append("the SPT correlations estimate sand properties only — they do not apply to clays, gravels or cemented soils")

    else:  # cpt
        qc = model.qc
        sig_v = model.sigma_v
        sig_eff = model.sigma_v_eff
        phi: float | None = None
        su: float | None = None
        ic: float | None = None
        fr: float | None = None
        qt_norm: float | None = None
        zone: str | None = None
        if model.u2 is not None:
            qt = qc + model.u2 * (1.0 - model.area_ratio)
            steps.append(_step(
                "Corrected total cone resistance",
                r"q_t = q_c + u_2\,(1 - a)",
                f"q_t = {qc:g} + {model.u2:g}·(1 − {model.area_ratio:g}) = {qt:.1f} kPa",
                round(qt, 1), _KPA, "cpt_qt", cite,
            ))
        else:
            qt = qc
            steps.append(_step(
                "Cone resistance used",
                r"q_t = q_c",
                f"no pore pressure u2 supplied, so q_t = q_c = {qt:g} kPa",
                round(qt, 1), _KPA, "cpt_qt", cite,
            ))
        results.append({"key": "qt", "symbol": "q_t", "value": round(qt, 1), "unit": _KPA, "classification": "result"})

        if model.soil == "sand":
            ratio = qt / sig_eff
            checks.assert_true(
                "phi_correlation_range", 10.0 <= ratio <= 1000.0,
                f"the Robertson & Campanella friction-angle correlation is stated for qt/σ′_v = 10–1000 (got {ratio:.1f})",
            )
            if 10.0 <= ratio <= 1000.0:
                phi = math.degrees(math.atan(0.1 + 0.38 * math.log10(ratio)))
                steps.append(_step(
                    "Friction angle — EMPIRICAL (Robertson & Campanella 1983)",
                    r"\phi' = \tan^{-1}\!\left[0.1 + 0.38\,\log_{10}\!\left(\dfrac{q_t}{\sigma'_v}\right)\right]",
                    f"φ′ = arctan[0.1 + 0.38·log10({qt:.1f}/{sig_eff:g})] = arctan({0.1 + 0.38 * math.log10(ratio):.4f}) = {phi:.1f}°  "
                    "(EMPIRICAL — stated for qt/σ′_v = 10–1000, uncemented predominantly quartz sands)",
                    round(phi, 1), _DEG, "cpt_phi_rc", "Robertson & Campanella (1983)",
                    note="EMPIRICAL correlation for uncemented quartz sands — an estimate from the cone resistance, not a measured friction angle.",
                ))
                results.append({"key": "phi", "symbol": r"\phi'", "value": round(phi, 1), "unit": _DEG, "classification": "result"})
                formula_id = "cpt_phi_rc"
            else:
                limitations.append(
                    f"friction angle NOT computed — qt/σ′_v = {ratio:.1f} is outside the Robertson & Campanella (1983) "
                    "range of 10–1000; the correlation was not extrapolated"
                )
                steps.append(_step(
                    "Friction angle — NOT computed (outside stated range)",
                    r"\phi' = \tan^{-1}\!\left[0.1 + 0.38\,\log_{10}\!\left(\dfrac{q_t}{\sigma'_v}\right)\right]",
                    f"qt/σ′_v = {ratio:.1f} is outside the Robertson & Campanella (1983) range of 10–1000 "
                    "— the correlation was not extrapolated, so no friction angle is reported",
                    None, None, "cpt_phi_rc", "Robertson & Campanella (1983)",
                ))
        else:  # clay
            su = (qt - sig_v) / model.cone_factor
            checks.assert_true(
                "su_positive", su > 0,
                f"undrained strength su = (qt − σv)/Nk must be positive (got {su:.1f} kPa — qt must exceed σv)",
            )
            if su > 0:
                steps.append(_step(
                    "Undrained shear strength — EMPIRICAL",
                    r"s_u = \dfrac{q_t - \sigma_v}{N_k}",
                    f"s_u = ({qt:.1f} − {sig_v:g})/{model.cone_factor:g} = {su:.1f} kPa  (EMPIRICAL — Nk = {model.cone_factor:g}, usual range 10–20)",
                    round(su, 1), _KPA, "cpt_su", cite,
                    note="EMPIRICAL — su depends on the cone factor Nk, which varies with soil plasticity and test conditions; calibrate Nk against laboratory tests where it matters.",
                ))
                results.append({"key": "su", "symbol": "s_u", "value": round(su, 1), "unit": _KPA, "classification": "result"})
            else:
                limitations.append(
                    f"undrained strength NOT computed — qt ({qt:.1f} kPa) does not exceed σv ({sig_v:g} kPa), "
                    "so (qt − σv)/Nk is not positive"
                )
                steps.append(_step(
                    "Undrained shear strength — NOT computed (qt does not exceed σv)",
                    r"s_u = \dfrac{q_t - \sigma_v}{N_k}",
                    f"qt = {qt:.1f} kPa does not exceed σv = {sig_v:g} kPa, so (qt − σv)/Nk = {su:.1f} kPa is not positive "
                    "— no undrained strength is reported",
                    None, None, "cpt_su", cite,
                ))

        if model.fs is not None:
            qnet = qt - sig_v
            qt_norm = qnet / sig_eff
            fr = model.fs / qnet * 100.0
            ic = math.sqrt((3.47 - math.log10(qt_norm)) ** 2 + (math.log10(fr) + 1.22) ** 2)
            zone = _sbt_zone(ic)
            steps.append(_step(
                "Soil behaviour type index (Robertson 1990)",
                r"I_c = \sqrt{(3.47 - \log_{10} Q_t)^2 + (\log_{10} F_r + 1.22)^2},\quad Q_t = \dfrac{q_t - \sigma_v}{\sigma'_v},\ F_r = \dfrac{f_s}{q_t - \sigma_v}\cdot 100",
                f"Q_t = ({qt:.1f} − {sig_v:g})/{sig_eff:g} = {qt_norm:.2f};  F_r = {model.fs:g}/({qt:.1f} − {sig_v:g})·100 = {fr:.2f}% → "
                f"I_c = {ic:.2f} — {zone}",
                round(ic, 2), None, "cpt_ic", "Robertson (1990)",
                note=f"Ic = {ic:.2f} falls in the {_sbt_band(ic)} band — {zone}",
            ))
            results.append({"key": "Ic", "symbol": "I_c", "value": round(ic, 2), "unit": "", "classification": "result"})
            parameters.append({"symbol": "I_c", "name": f"Soil behaviour type index — {zone}", "value": f"{ic:.2f}", "unit": "", "role": "derived"})
            formula_id = "cpt_ic" if model.soil == "clay" and model.fs is not None else formula_id

        parameters.extend([
            {"symbol": "q_c", "name": "Measured cone resistance", "value": f"{qc:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"},
            {"symbol": "q_t", "name": "Corrected total cone resistance", "value": f"{qt:.1f}", "unit": _KPA, "role": "derived"},
            {"symbol": r"\sigma_v", "name": "Total vertical stress at test depth", "value": f"{sig_v:g}", "unit": _KPA, "role": "derived" if (stresses_derived or stress_converted) else "given"},
            {"symbol": r"\sigma'_v", "name": "Effective vertical stress at test depth", "value": f"{sig_eff:g}", "unit": _KPA, "role": "derived" if (stresses_derived or stress_converted) else "given"},
        ])
        if model.soil == "clay":
            parameters.append({"symbol": "N_k", "name": "Cone factor for su", "value": f"{model.cone_factor:g}", "unit": "", "role": "given"})
        if model.fs is not None:
            parameters.append({"symbol": "f_s", "name": "Sleeve friction", "value": f"{model.fs:g}", "unit": _KPA, "role": "derived" if stress_converted else "given"})
        assumptions.extend([
            "the cone sounding is a single reading at one depth — a profile needs a sounding, not a point",
            "qt = qc where no pore pressure u2 was supplied; the correction is applied only when u2 is given",
        ])
        limitations.append("a cone sounding identifies behaviour type and estimates strength — it does not replace laboratory shear testing")
        plot = {
            "kind": "spt_cpt",
            "mode": "cpt",
            "soil": model.soil,
            "qt": round(qt, 1),
            "sigma_v": sig_v,
            "sigma_v_eff": sig_eff,
            "fs": model.fs,
            "phi": round(phi, 1) if phi is not None else None,
            "su": round(su, 1) if su is not None else None,
            "Ic": round(ic, 2) if ic is not None else None,
            "Fr": round(fr, 2) if fr is not None else None,
            "Qt": round(qt_norm, 2) if qt_norm is not None else None,
            "zone": zone,
        }

    status = "ok" if checks.all_passed else "anomaly"
    return {
        "status": status,
        "results": results,
        "parameters": parameters,
        "assumptions": assumptions,
        "limitations": limitations,
        "steps": steps,
        "plots": [plot] if plot is not None else [],
        "checks": checks.items,
        "provenance": provenance.build(
            inputs=model.model_dump(),
            module_key="geotech.spt_cpt_correlation",
            module_version=VERSION,
            formula_id=formula_id,
            standard_citation=standard_citation,
        ),
    }


registry.register(
    registry.Module(
        key="geotech.spt_cpt_correlation",
        version=VERSION,
        domain="geotechnical",
        schema=SptCptCorrelationInput,
        fn=run,
        output_keys=["N60", "N1_60", "phi", "Dr", "qt", "su", "Ic"],
        formula_ids=[
            "spt_cn",
            "spt_n60",
            "spt_n1_60",
            "spt_phi_peck",
            "spt_dr_skempton",
            "cpt_qt",
            "cpt_phi_rc",
            "cpt_su",
            "cpt_ic",
        ],
    )
)
