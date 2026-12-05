/**
 * Structured reference tables — Phase 2 clickable tables, pass 2 (loads).
 *
 * Loads / seismic / wind tables. Same shape and rules as ./tables.ts:
 * our own structured data — the values the calculations actually use,
 * with the clause citation and a link out to the official source for the
 * full text. Copyrighted standard text is never reproduced wholesale.
 * Unverifiable = left out.
 *
 * Value sources:
 *  - Engine dicts (seismic_base_shear.py, wind_load.py,
 *    load_combinations.py, horizontal_curve.py): Fa/Fv, Ct/x (12.8-2),
 *    EC8 Type 1 (3.2), ASCE exposure (26.10-1), EN 1991 terrain (4.1),
 *    EN 1991 c_pe D/E (7.1), EN 1990 psi (A1.1), AASHTO f_max (3-7).
 *  - Published secondary sources, verified against three agreeing
 *    sources each: ASCE 7 Table 12.3-2, Table 12.8-1, EN 1991-1-4
 *    Table 7.1 zones A–C, EN 1998-1 Table 3.3, EN 1990 Table A1.1
 *    rows the engine does not use (F, G, temperature), EN 1991-1-4
 *    Table 4.1 terrain descriptions. See the coordinator's evidence
 *    file for the source list per table.
 *
 * Edition note (settled decision): the seismic module is pinned to
 * ASCE 7-10, so the 11.4-1/11.4-2/12.3-2/12.8-1/12.8-2 pages show the
 * ASCE 7-10 values the engine uses, and state that ASCE 7-16/22 revised
 * Fa/Fv — without inventing any 7-16/22 numbers. The wind module is
 * pinned to ASCE 7-16, so Table 26.10-1 is an ASCE 7-16 table and says
 * so; its alpha/z_g/z_min values are the ones the engine uses.
 */
import type { TablePage } from "./tables";
import { referenceSourceLinks } from "./references";

function asce710Source() {
  return referenceSourceLinks({
    code: "ASCE 7-10",
    title: "Minimum Design Loads and Associated Criteria for Buildings and Other Structures",
    kind: "code",
    publisher: "ASCE",
  });
}

function asce716Source() {
  return referenceSourceLinks({
    code: "ASCE 7-16",
    title: "Minimum Design Loads and Associated Criteria for Buildings and Other Structures",
    kind: "code",
    publisher: "ASCE",
  });
}

function en1991Source() {
  return referenceSourceLinks({
    code: "BS EN 1991-1-4:2005",
    title: "Eurocode 1: Actions on structures — Wind actions",
    kind: "code",
    publisher: "CEN / BSI",
  });
}

function en1998Source() {
  return referenceSourceLinks({
    code: "BS EN 1998-1:2004",
    title: "Eurocode 8: Design of structures for earthquake resistance — General rules",
    kind: "code",
    publisher: "CEN / BSI",
  });
}

function en1990Source() {
  return referenceSourceLinks({
    code: "BS EN 1990:2002",
    title: "Eurocode: Basis of structural design",
    kind: "code",
    publisher: "CEN / BSI",
  });
}

function aashtoSource() {
  return referenceSourceLinks({
    code: "AASHTO Green Book 2018",
    title: "A Policy on Geometric Design of Highways and Streets (the Green Book)",
    kind: "guide",
    publisher: "AASHTO",
  });
}

const SEISMIC_MODULES = ["struct.seismic_base_shear"];
const WIND_MODULES = ["struct.wind_load"];

export const TABLES_LOADS: TablePage[] = [
  {
    slug: "asce7-table-11-4-1",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 11.4-1",
    title: "Short-period site coefficient F_a",
    clause: "ASCE 7-10, Table 11.4-1 (§11.4.3)",
    intro:
      "The short-period site coefficient. It turns the mapped short-period spectral acceleration S_s into the site-adjusted MCE_R value S_MS = F_a·S_s — softer ground amplifies the short-period motion, so F_a is largest for soft clay (class E) at low S_s.",
    formula: "S_MS = F_a · S_s,   S_DS = (2/3) · F_a · S_s",
    grids: [
      {
        caption: "F_a by site class and S_s",
        columns: ["Site class", "S_s ≤ 0.25", "S_s = 0.50", "S_s = 0.75", "S_s = 1.00", "S_s ≥ 1.25"],
        rows: [
          ["A — Hard rock", 0.8, 0.8, 0.8, 0.8, 0.8],
          ["B — Rock", 1.0, 1.0, 1.0, 1.0, 1.0],
          ["C — Very dense soil / soft rock", 1.2, 1.2, 1.1, 1.0, 1.0],
          ["D — Stiff soil", 1.6, 1.4, 1.2, 1.1, 1.0],
          ["E — Soft clay", 2.5, 1.7, 1.2, 0.9, 0.9],
          ["F — Site-specific study", null, null, null, null, null],
        ],
      },
    ],
    notes: [
      "Values between tabulated S_s columns are linearly interpolated; beyond the last column the end value is used (the first and last columns are the ≤ 0.25 and ≥ 1.25 bands).",
      "Site class E with S_s ≥ 1.0 needs a site-specific study (Table 11.4-1 note) — no tabulated F_a applies there, and the engine refuses the run rather than guessing one.",
      "Site class F has no tabulated F_a or F_v at all: ASCE 7-10 §11.4.7 requires a site-specific ground-motion study. The engine refuses class F.",
      "These are the ASCE 7-10 values the engine uses. ASCE 7-16/22 revised F_a and F_v — the revised numbers are not shown here because the engine does not use them; check the current edition before relying on these values for a new design.",
    ],
    usedBy: SEISMIC_MODULES,
    source: asce710Source(),
  },
  {
    slug: "asce7-table-11-4-2",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 11.4-2",
    title: "1-second site coefficient F_v",
    clause: "ASCE 7-10, Table 11.4-2 (§11.4.3)",
    intro:
      "The 1-second site coefficient. It turns the mapped 1-second spectral acceleration S_1 into the site-adjusted MCE_R value S_M1 = F_v·S_1 — the long-period amplification is strongest on soft ground, so F_v reaches 3.5 for class E at low S_1.",
    formula: "S_M1 = F_v · S_1,   S_D1 = (2/3) · F_v · S_1",
    grids: [
      {
        caption: "F_v by site class and S_1",
        columns: ["Site class", "S_1 ≤ 0.10", "S_1 = 0.20", "S_1 = 0.30", "S_1 = 0.40", "S_1 ≥ 0.50"],
        rows: [
          ["A — Hard rock", 0.8, 0.8, 0.8, 0.8, 0.8],
          ["B — Rock", 1.0, 1.0, 1.0, 1.0, 1.0],
          ["C — Very dense soil / soft rock", 1.7, 1.6, 1.5, 1.4, 1.3],
          ["D — Stiff soil", 2.4, 2.0, 1.8, 1.6, 1.5],
          ["E — Soft clay", 3.5, 3.2, 2.8, 2.4, 2.4],
          ["F — Site-specific study", null, null, null, null, null],
        ],
      },
    ],
    notes: [
      "Values between tabulated S_1 columns are linearly interpolated; beyond the last column the end value is used (the first and last columns are the ≤ 0.10 and ≥ 0.50 bands).",
      "Site class F has no tabulated F_v: ASCE 7-10 §11.4.7 requires a site-specific ground-motion study. The engine refuses class F.",
      "S_D1 from this table is also what Table 12.8-1 uses to cap the period — a large S_D1 gives a small C_u.",
      "These are the ASCE 7-10 values the engine uses. ASCE 7-16/22 revised F_a and F_v — the revised numbers are not shown here because the engine does not use them; check the current edition before relying on these values for a new design.",
    ],
    usedBy: SEISMIC_MODULES,
    source: asce710Source(),
  },
  {
    slug: "asce7-table-12-3-2",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 12.3-2",
    title: "Vertical structural irregularities",
    clause: "ASCE 7-10, Table 12.3-2 (§12.3.2.2)",
    intro:
      "When a building counts as irregular in elevation. An irregularity is a sudden change in stiffness, mass, geometry or strength from one storey to the next — earthquakes punish abrupt changes, because forces and drift concentrate where the building suddenly gets softer, heavier, narrower, offset or weaker.",
    grids: [
      {
        caption: "Irregularity types, triggers and why each matters",
        columns: ["Type", "Trigger — irregular when…", "Why it matters"],
        rows: [
          [
            "1a — Stiffness, soft storey",
            "A storey's lateral stiffness is less than 70% of the storey above, or less than 80% of the average stiffness of the three storeys above",
            "Drift concentrates in the soft storey — the classic open ground floor.",
          ],
          [
            "1b — Stiffness, extreme soft storey",
            "A storey's lateral stiffness is less than 60% of the storey above, or less than 70% of the average stiffness of the three storeys above",
            "As 1a, sharper — the storey is far softer than the one above it.",
          ],
          [
            "2 — Weight (mass)",
            "The effective mass of any storey is more than 150% of the effective mass of an adjacent storey (a light roof storey need not be considered)",
            "The heavy storey attracts larger seismic forces than its neighbours.",
          ],
          [
            "3 — Vertical geometric",
            "The horizontal dimension of the seismic force-resisting system in any storey is more than 130% of that dimension in an adjacent storey",
            "A setback concentrates demand at the change in width.",
          ],
          [
            "4 — In-plane discontinuity",
            "A vertical lateral force-resisting element is offset in its own plane by more than the length of the element, or is discontinued so its force must transfer through a diaphragm or collector to the elements below",
            "The lateral-force path is broken — a shear wall carried on columns or beams below it.",
          ],
          [
            "5a — Strength, weak storey",
            "In either horizontal direction, a storey's lateral strength is less than 80% of the storey above",
            "The storey can yield before the storey above it.",
          ],
          [
            "5b — Strength, extreme weak storey",
            "In either horizontal direction, a storey's lateral strength is less than 65% of the storey above",
            "As 5a, sharper — collapse can start in that storey.",
          ],
        ],
      },
    ],
    notes: [
      "The engine does NOT implement this check: it takes regularity in elevation as an input flag (regular_in_elevation) and does not compute stiffness, mass or strength ratios from the structure. If the flag is false, the engine refuses the equivalent-static run and a modal response spectrum analysis is required.",
      "The design consequences for each type — which analysis methods and detailing rules then apply — are in ASCE 7 §12.3.3. They are not summarised here; see the full text.",
      "These triggers are the ASCE 7-10 values. Later editions kept the same triggers; the table number is unchanged in ASCE 7-16/22.",
    ],
    usedBy: SEISMIC_MODULES,
    source: asce710Source(),
  },
  {
    slug: "asce7-table-12-8-1",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 12.8-1",
    title: "Coefficient C_u — upper limit on the calculated period",
    clause: "ASCE 7-10, Table 12.8-1 (§12.8.2)",
    intro:
      "The cap on the period you may use. A period from analysis may look long — and a long period gives a small base shear — so the code caps the usable period at C_u times the approximate period T_a from Table 12.8-2. Strong ground motion (large S_D1) gets the tightest cap.",
    formula: "T ≤ C_u · T_a",
    grids: [
      {
        caption: "C_u against the design spectral acceleration S_D1",
        columns: ["S_D1 (g)", "C_u"],
        rows: [
          ["≥ 0.40", 1.4],
          ["0.30", 1.4],
          ["0.20", 1.5],
          ["0.15", 1.6],
          ["≤ 0.10", 1.7],
        ],
      },
    ],
    notes: [
      "The engine does NOT apply this cap to a user-supplied period: a supplied T is used as given, and the calculation warns that T must be checked against C_u·T_a before relying on V (audit finding S16). When the engine estimates the period itself it uses T = T_a, so the cap is satisfied by construction — C_u is never below 1.4.",
      "The table lists five discrete rows and states no interpolation rule for an S_D1 between them — take the row for the next higher tabulated S_D1 (the lower, conservative C_u), or check the full text.",
      "S_D1 is the design value, S_D1 = (2/3)·F_v·S_1 — not the mapped S_1.",
    ],
    usedBy: SEISMIC_MODULES,
    source: asce710Source(),
  },
  {
    slug: "asce7-table-12-8-2",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 12.8-2",
    title: "Approximate period — C_t and x",
    clause: "ASCE 7-10, Table 12.8-2 (§12.8.2.1)",
    intro:
      "The empirical period. Before any analysis exists, the fundamental period is estimated from the height alone: T_a = C_t·h_n^x, where h_n is the structural height in metres and C_t, x depend on the structural system. A stiffer system gets a smaller C_t and a shorter period.",
    formula: "T_a = C_t · h_n^x   (h_n in m, SI values below)",
    grids: [
      {
        caption: "C_t and x by structural system (SI)",
        columns: ["Structural system", "C_t", "x"],
        rows: [
          ["Steel moment-resisting frames", 0.0724, 0.8],
          ["Reinforced concrete moment-resisting frames", 0.0466, 0.9],
          ["Steel eccentrically braced frames", 0.0731, 0.75],
          ["All other structural systems", 0.0488, 0.75],
        ],
      },
    ],
    notes: [
      "The values above are the SI (metre) form of the table. The code's US customary values are C_t = 0.028 / 0.016 / 0.030 / 0.020 with the same x — the engine uses the SI values only, with h_n in metres.",
      "Worked example: a 30 m concrete moment frame gives T_a = 0.0466 · 30^0.9 ≈ 1.00 s.",
      "The engine also uses this table's C_t to estimate the EC8 period T_1 = C_t·H^(3/4) — but with different C_t values (0.085 steel moment, 0.075 concrete moment, 0.05 braced / other, EN 1998-1 §4.3.3.2.2), not the ones above.",
    ],
    usedBy: SEISMIC_MODULES,
    source: asce710Source(),
  },
  {
    slug: "asce7-table-26-10-1",
    standard: "ASCE 7",
    standardKey: "asce7",
    table: "Table 26.10-1",
    title: "Velocity pressure exposure coefficient K_z",
    clause: "ASCE 7-16, Table 26.10-1 (§26.10.2)",
    intro:
      "How wind speed grows with height, for the terrain around the building. K_z is a power law in height: rougher terrain (exposure B, city) holds the wind back near the ground, so K_z starts low and climbs slowly; open coast (exposure D) barely slows it at all.",
    formula: "K_z = 2.01 · (z / z_g)^(2/α)   for z ≥ z_min;   z is floored at z_min below that",
    grids: [
      {
        caption: "Exposure parameters (SI)",
        columns: ["Exposure", "α", "z_g (m)", "z_min (m)", "K_z at z ≤ z_min"],
        rows: [
          ["B — Urban, suburban, wooded areas", 7.0, 365.76, 9.14, 0.57],
          ["C — Open terrain, scattered obstructions", 9.5, 274.32, 4.57, 0.85],
          ["D — Flat, unobstructed areas and water", 11.5, 213.36, 2.13, 1.03],
        ],
      },
    ],
    notes: [
      "This is an ASCE 7-16 table — the wind module is pinned to ASCE 7-16, not 7-10, and the table number 26.10-1 is the 7-16/22 numbering. The α, z_g and z_min values above are the ones the engine uses.",
      "K_z at z ≤ z_min is the table's floor value: below z_min the height is floored at z_min, so K_z stays at the value shown (0.57 / 0.85 / 1.03).",
      "There is no K_z above z_g: a building taller than the gradient height is refused by the engine — the table stops there.",
      "In ASCE 7-16 the directionality factor K_d sits inside the velocity pressure q_z (§26.10.2); ASCE 7-22 moved it into the pressure equation. The two editions must not be mixed — the engine follows 7-16.",
    ],
    usedBy: WIND_MODULES,
    source: asce716Source(),
  },
  {
    slug: "en1991-table-4-1",
    standard: "BS EN 1991-1-4",
    standardKey: "en1991",
    table: "Table 4.1",
    title: "Terrain categories and terrain parameters",
    clause: "BS EN 1991-1-4:2005, Table 4.1 (§4.3.2)",
    intro:
      "How rough the ground is upwind of the building. Rougher terrain slows the wind near the ground (larger roughness length z_0) and pushes the height below which the wind profile is constant (z_min) higher. Pick the category for the terrain upwind — the sea is smooth, a city is rough.",
    formula: "c_r(z) = k_r · ln(z / z_0),   k_r = 0.19 · (z_0 / 0.05)^0.07   (z between z_min and z_max = 200 m)",
    grids: [
      {
        caption: "Terrain categories, roughness length and minimum height",
        columns: ["Terrain category", "Terrain", "z_0 (m)", "z_min (m)"],
        rows: [
          ["0", "Sea or coastal area exposed to the open sea", 0.003, 1.0],
          ["I", "Lakes or area with negligible vegetation and without obstacles", 0.01, 1.0],
          ["II", "Area with low vegetation such as grass and isolated obstacles", 0.05, 2.0],
          ["III", "Area with regular cover of vegetation or buildings", 0.3, 5.0],
          ["IV", "Area in which at least 15% of the surface is covered with buildings with average height exceeding 15 m", 1.0, 10.0],
        ],
      },
    ],
    notes: [
      "Below z_min the roughness factor is constant at its z_min value — the engine floors the height at z_min, exactly as §4.3.2 requires.",
      "Above z_max = 200 m the §4.3.2 procedure does not apply; the engine uses z_max = 200 m.",
      "These are the recommended values. A National Annex may set different terrain parameters — the engine uses the recommended values above.",
    ],
    usedBy: WIND_MODULES,
    source: en1991Source(),
  },
  {
    slug: "en1991-table-7-1",
    standard: "BS EN 1991-1-4",
    standardKey: "en1991",
    table: "Table 7.1",
    title: "External pressure coefficients c_pe,10 — vertical walls",
    clause: "BS EN 1991-1-4:2005, Table 7.1 (§7.2.2)",
    intro:
      "The pressure on each wall of a rectangular building, as a multiple of the peak velocity pressure q_p. Zones A, B and C are bands along the side walls from the windward corner back (the corner zone A sucks hardest, −1.2); zone D is the windward wall in pressure; zone E is the leeward wall in suction. Only D and E change with the building's slenderness h/d.",
    grids: [
      {
        caption: "c_pe,10 by zone and h/d",
        columns: ["h/d", "A — side, windward corner", "B — side", "C — side, leeward", "D — windward wall", "E — leeward wall"],
        rows: [
          ["≤ 0.25", -1.2, -0.8, -0.5, "+0.7", -0.3],
          ["1", -1.2, -0.8, -0.5, "+0.8", -0.5],
          ["5", -1.2, -0.8, -0.5, "+0.8", -0.7],
        ],
      },
    ],
    notes: [
      "c_pe,10 is for loaded areas of 10 m² or more. The table also gives c_pe,1 for local cladding pressures (loaded areas under 1 m²) — the engine does not use c_pe,1, so those values are not shown here.",
      "Values between the tabulated h/d rows are linearly interpolated; outside 0.25–5 the engine clamps to the end row (the 0.25 value below, the 5 value above).",
      "The engine uses only zones D and E — the two faces its total-force calculation needs. Side-wall zones A, B and C are shown from the published table for completeness; roof pressures, side-wall zones on roofs and local cladding pressures are outside the module.",
      "The zones are laid out from the windward corner with e = min(b, 2h) (Figure 7.5): A runs 0 to e/5, B e/5 to e, C e to d — where e is large, C (then B) disappears.",
      "The UK National Annex says Table 7.1 should not be used and gives its own Table NA.4 instead. The values above are the Eurocode recommended values the engine uses.",
    ],
    usedBy: WIND_MODULES,
    source: en1991Source(),
  },
  {
    slug: "en1998-table-3-2",
    standard: "BS EN 1998-1",
    standardKey: "en1998",
    table: "Table 3.2",
    title: "Type 1 elastic response spectrum parameters",
    clause: "BS EN 1998-1:2004, Table 3.2 (§3.2.2.2)",
    intro:
      "The shape of the elastic response spectrum for high-seismicity sites. S scales the spectrum for the ground type, and T_B, T_C, T_D mark the corners: the spectrum rises to the plateau at T_B, stays flat to T_C, then falls — first as 1/T, then as 1/T² after T_D. Type 1 is for sites where the earthquakes that dominate the hazard have surface-wave magnitude M_s above 5.5.",
    formula: "S_d(T) = a_g · S · 2.5 / q   (on the plateau, T_B ≤ T ≤ T_C)",
    grids: [
      {
        caption: "Recommended Type 1 parameters by ground type",
        columns: ["Ground type", "S", "T_B (s)", "T_C (s)", "T_D (s)"],
        rows: [
          ["A — Rock", 1.0, 0.15, 0.4, 2.0],
          ["B — Very dense sand / gravel, very stiff clay", 1.2, 0.15, 0.5, 2.0],
          ["C — Dense / medium-dense sand, gravel or stiff clay", 1.15, 0.2, 0.6, 2.0],
          ["D — Loose-to-medium cohesionless soil, soft-to-firm clay", 1.35, 0.2, 0.8, 2.0],
          ["E — Surface alluvium 5–20 m over rock", 1.4, 0.15, 0.5, 2.0],
        ],
      },
    ],
    notes: [
      "a_g is the design ground acceleration on type A ground (a_g = γ_I·a_gR); q is the behaviour factor, which turns this elastic spectrum into the design spectrum the engine uses for the base shear.",
      "Ground types S1 and S2 (special soils — liquefiable, sensitive clays) are not in this table; they need a site-specific study.",
      "These are the recommended values. A National Annex may set different S, T_B, T_C, T_D — the engine uses the recommended values above.",
      "For low-seismicity sites (M_s ≤ 5.5) use the Type 2 spectrum, Table 3.3.",
    ],
    usedBy: SEISMIC_MODULES,
    source: en1998Source(),
  },
  {
    slug: "en1998-table-3-3",
    standard: "BS EN 1998-1",
    standardKey: "en1998",
    table: "Table 3.3",
    title: "Type 2 elastic response spectrum parameters",
    clause: "BS EN 1998-1:2004, Table 3.3 (§3.2.2.2)",
    intro:
      "The shape of the elastic response spectrum for low-seismicity sites — where the earthquakes that dominate the hazard have surface-wave magnitude M_s of 5.5 or less. Compared with Type 1 the plateau is shorter (T_C of 0.25–0.30 s against 0.4–0.8 s) and the constant-displacement range starts earlier (T_D = 1.2 s against 2.0 s).",
    formula: "S_d(T) = a_g · S · 2.5 / q   (on the plateau, T_B ≤ T ≤ T_C)",
    grids: [
      {
        caption: "Recommended Type 2 parameters by ground type",
        columns: ["Ground type", "S", "T_B (s)", "T_C (s)", "T_D (s)"],
        rows: [
          ["A — Rock", 1.0, 0.05, 0.25, 1.2],
          ["B — Very dense sand / gravel, very stiff clay", 1.35, 0.05, 0.25, 1.2],
          ["C — Dense / medium-dense sand, gravel or stiff clay", 1.5, 0.1, 0.25, 1.2],
          ["D — Loose-to-medium cohesionless soil, soft-to-firm clay", 1.8, 0.1, 0.3, 1.2],
          ["E — Surface alluvium 5–20 m over rock", 1.6, 0.05, 0.25, 1.2],
        ],
      },
    ],
    notes: [
      "The engine does NOT implement Type 2 spectra — its EC8 path uses the Type 1 parameters of Table 3.2 only, and says so in the calculation. Do not use a Type 2 result from this platform.",
      "Type 1 or Type 2 is chosen by the magnitude of the earthquakes that dominate the site hazard (M_s above or below 5.5), not by the ground type — the ground type only picks the row.",
      "These are the recommended values. A National Annex may set different S, T_B, T_C, T_D.",
    ],
    usedBy: SEISMIC_MODULES,
    source: en1998Source(),
  },
  {
    slug: "en1990-table-a1-1",
    standard: "BS EN 1990",
    standardKey: "en1990",
    table: "Table A1.1",
    title: "Combination factors ψ₀ / ψ₁ / ψ₂ for buildings",
    clause: "BS EN 1990:2002, Table A1.1 (§6.4.3.2)",
    intro:
      "How much of a variable action to count when it is not the leading one. ψ₀ scales an accompanying action in the ultimate and characteristic combinations, ψ₁ the frequent combination, ψ₂ the quasi-permanent one. The factors encode a simple idea: two variable actions are unlikely to peak at the same instant, so the second one counts for less — except storage (E), where the load is there most of the time.",
    grids: [
      {
        caption: "ψ₀ / ψ₁ / ψ₂ — imposed loads by category (EN 1991-1-1)",
        columns: ["Category", "ψ₀", "ψ₁", "ψ₂"],
        rows: [
          ["A — Domestic, residential areas", 0.7, 0.5, 0.3],
          ["B — Office areas", 0.7, 0.5, 0.3],
          ["C — Congregation areas", 0.7, 0.7, 0.6],
          ["D — Shopping areas", 0.7, 0.7, 0.6],
          ["E — Storage areas", 1.0, 0.9, 0.8],
          ["F — Traffic area, vehicle weight ≤ 30 kN", 0.7, 0.7, 0.6],
          ["G — Traffic area, 30 kN < vehicle weight ≤ 160 kN", 0.7, 0.5, 0.3],
          ["H — Roofs", 0, 0, 0],
        ],
      },
      {
        caption: "ψ₀ / ψ₁ / ψ₂ — other variable actions",
        columns: ["Action", "ψ₀", "ψ₁", "ψ₂"],
        rows: [
          ["Snow, sites at altitude ≤ 1,000 m", 0.5, 0.2, 0],
          ["Snow, sites at altitude > 1,000 m", 0.7, 0.5, 0.2],
          ["Wind loads on buildings", 0.6, 0.2, 0],
          ["Temperature (non-fire) in buildings", 0.6, 0.5, 0],
        ],
      },
    ],
    notes: [
      "The engine implements the imposed categories A–E and H, wind (0.6 / 0.2 / 0) and snow (0.5 / 0.2 / 0 at or below 1,000 m — it states the above-1,000 m values in the calculation). Categories F and G and temperature are shown from the published table for completeness; the engine does not use them.",
      "Dead load never acts as an accompanying variable action — ψ = (0, 0, 0) — and roof live load is treated the same way by the engine.",
      "These are the recommended values. A National Annex may set different ψ factors — the UK National Annex, for example, uses ψ₀ = 0.7 for roofs (H) and ψ₀ = 0.5 for wind, where the recommended values are 0 and 0.6.",
      "Snow in Finland, Iceland, Norway and Sweden uses the above-1,000 m values (0.7 / 0.5 / 0.2) at any altitude.",
    ],
    usedBy: ["struct.load_combinations"],
    source: en1990Source(),
  },
  {
    slug: "aashto-table-3-7",
    standard: "AASHTO Green Book",
    standardKey: "aashto",
    table: "Table 3-7",
    title: "Maximum side-friction factor f_max",
    clause: "AASHTO Green Book 2018, Table 3-7",
    intro:
      "How much sideways grip a tyre can be asked for on a curve. f_max falls as speed rises — at 30 km/h the tyre can supply 0.28 of the weight sideways, at 120 km/h only 0.09 — so fast curves need more super-elevation or a larger radius. It caps the friction demand in the super-elevation equation.",
    formula: "R_min = V² / (127 · (e_max + f_max))   (V in km/h, R_min in m)",
    grids: [
      {
        caption: "f_max — metric (design speed in km/h)",
        columns: ["Design speed (km/h)", "f_max"],
        rows: [
          [30, 0.28],
          [40, 0.23],
          [50, 0.19],
          [60, 0.17],
          [70, 0.15],
          [80, 0.14],
          [90, 0.13],
          [100, 0.12],
          [110, 0.11],
          [120, 0.09],
        ],
      },
      {
        caption: "f_max — US customary (design speed in mph)",
        columns: ["Design speed (mph)", "f_max"],
        rows: [
          [20, 0.27],
          [25, 0.23],
          [30, 0.2],
          [35, 0.18],
          [40, 0.16],
          [45, 0.15],
          [50, 0.14],
          [55, 0.13],
          [60, 0.12],
          [65, 0.11],
          [70, 0.1],
          [75, 0.09],
          [80, 0.08],
        ],
      },
    ],
    notes: [
      "The table is used only when f_max is not supplied — a supplied f_max overrides the table, so a code-specific value can be used instead.",
      "Values between tabulated speeds are linearly interpolated; beyond the end speeds the end value is used (clamped, not extrapolated).",
      "Worked example in the module: at V = 80 km/h the table gives f_max = 0.14 (the 0.150 in the worked curve is a supplied value, not the table value).",
      "The US table is the same Table 3-7 in mph — the engine carries both and picks by the unit system.",
    ],
    usedBy: ["trn.horizontal_curve"],
    source: aashtoSource(),
  },
];
