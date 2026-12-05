/**
 * Structured steel reference tables — Phase 2 clickable tables, pass 2.
 *
 * Same shape and rules as ./tables.ts: every page is our own structured
 * data — the values the calculations actually use, with the clause
 * citation and a link out to the official source for the full text.
 * Copyrighted standard text is never reproduced wholesale.
 *
 * Sources per table (see the coordinator's report for the full list):
 *  - Engine modules steel_beam.py, steel_column.py,
 *    steel_bolted_connection.py, column_buckling.py (baked-in values).
 *  - BS 5950-1:2000 full text (uceb.eu copy) for Tables 8, 9, 11, 18,
 *    23, 24, 30, 32, cross-checked against the SCIA theory guide, the
 *    SCI Blue Book notes and New Steel Construction.
 *  - EN 1993-1-1:2005 full text (anyflip / phatcore copies) for Tables
 *    5.2, 6.1, 6.2; UK National Annex NA+A1:2014 for Table NA.1.
 *  - EN 1993-1-8 full text (prEN 2002 draft, same tables as the 2005
 *    standard) for Tables 3.3 and 3.4, cross-checked against
 *    CivilAxis / RapidStructure summaries of the 2005 text.
 *  - AISC 360 Table B4.1b (engine + three agreeing summaries),
 *    Table J3.2 (engine), Table C-A-7.1 (engine + FE Handbook /
 *    ideCAD reproductions).
 * Unverifiable = left out (see notes on the affected pages).
 */
import type { TablePage } from "./tables";
import { referenceSourceLinks } from "./references";

function bs5950Source() {
  return referenceSourceLinks({
    code: "BS 5950-1:2000",
    title: "Structural use of steelwork in building — Part 1: Code of practice for design — Rolled and welded sections",
    kind: "standard",
    publisher: "BSI",
  });
}

function ec3Source() {
  return referenceSourceLinks({
    code: "BS EN 1993-1-1:2005",
    title: "Eurocode 3: Design of steel structures — Part 1-1: General rules and rules for buildings",
    kind: "standard",
    publisher: "CEN / BSI",
  });
}

function ec3JointsSource() {
  return referenceSourceLinks({
    code: "BS EN 1993-1-8:2005",
    title: "Eurocode 3: Design of steel structures — Part 1-8: Design of joints",
    kind: "standard",
    publisher: "CEN / BSI",
  });
}

function aiscSource() {
  return referenceSourceLinks({
    code: "AISC 360",
    title: "Specification for Structural Steel Buildings",
    kind: "standard",
    publisher: "American Institute of Steel Construction",
  });
}

export const TABLES_STEEL: TablePage[] = [
  {
    slug: "bs5950-table-8",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 8",
    title: "Suggested limits for calculated deflections",
    clause: "BS 5950-1:2000, Table 8 (§2.5.1)",
    intro:
      "Suggested — not mandatory — deflection limits. The engine quotes the two beam limits (L/360 for plaster or a brittle finish, L/200 otherwise) and applies whichever limit the project specifies.",
    grids: [
      {
        caption: "Vertical deflection of beams due to imposed load",
        columns: ["Member", "Suggested limit"],
        rows: [
          ["Cantilevers", "Length / 180"],
          ["Beams carrying plaster or other brittle finish", "Span / 360"],
          ["Other beams (except purlins and sheeting rails)", "Span / 200"],
          ["Purlins and sheeting rails", "See §4.12.2"],
        ],
      },
      {
        caption: "Horizontal deflection of columns due to imposed load and wind load",
        columns: ["Location", "Suggested limit"],
        rows: [
          ["Tops of columns in single-storey buildings, except portal frames", "Height / 300"],
          ["Columns in portal frame buildings, not supporting crane runways", "To suit cladding"],
          ["Columns supporting crane runways", "To suit crane runway"],
          ["In each storey of a building with more than one storey", "Height of that storey / 300"],
        ],
      },
      {
        caption: "Crane girders",
        columns: ["Deflection", "Suggested limit"],
        rows: [
          ["Vertical, due to static vertical wheel loads from overhead travelling cranes", "Span / 600"],
          ["Horizontal, due to horizontal crane loads (top-flange properties alone)", "Span / 500"],
        ],
      },
    ],
    notes: [
      "These are suggested limits for calculated deflections, not hard pass/fail criteria — the limit the engine checks against is the project input.",
      "The engine's beam check quotes L/360 for beams carrying plaster or a brittle finish and L/200 otherwise; EC3 §7.2 and AISC Chapter L leave the limit to the National Annex or building code.",
    ],
    usedBy: ["struct.steel_beam"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-9",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 9",
    title: "Design strength p_y",
    clause: "BS 5950-1:2000, Table 9 (§3.1.1)",
    intro:
      "Design strength p_y by steel grade and element thickness. The engine does not look this up — p_y is a user-supplied input (typed as f_y) — so this table is what the input should be checked against.",
    formula: "p_y = Y_s, but not more than U_s / 1.2",
    grids: [
      {
        caption: "Design strength p_y (N/mm²) — thickness t is the thickness of the thickest element",
        columns: ["Steel grade", "t ≤ 16", "t ≤ 40", "t ≤ 63", "t ≤ 80", "t ≤ 100", "t ≤ 150"],
        rows: [
          ["S275", 275, 265, 255, 245, 235, 225],
          ["S355", 355, 345, 335, 325, 315, 295],
          ["S460", 460, 440, 430, 410, 400, null],
        ],
      },
    ],
    notes: [
      "“—” for S460 at t ≤ 150 mm: Table 9 stops at t ≤ 100 mm for S460 — there is no 150 mm row for that grade.",
      "For rolled sections use the specified thickness of the thickest element of the cross-section.",
      "For grades other than S275, S355 and S460, p_y is the smaller of the minimum yield strength Y_s and the minimum tensile strength U_s divided by 1.2, from the product standard (§3.1.1).",
      "p_y is a user input in the engine — the beam and column modules take it as f_y and compute ε = √(275/p_y) from it, but never check it against this table.",
    ],
    usedBy: ["struct.steel_beam", "struct.steel_column"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-11",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 11",
    title: "Limiting width-to-thickness ratios",
    clause: "BS 5950-1:2000, Table 11 (§3.5.2)",
    intro:
      "Class limits for compression elements of sections other than CHS and RHS (those are Table 12). Every limit is multiplied by ε = √(275/p_y). The engine applies the rolled-flange outstand and the mid-depth web rows.",
    formula: "ε = √(275 / p_y)",
    grids: [
      {
        caption: "Outstand element of a compression flange — b/T (× ε)",
        columns: ["Section", "Class 1 plastic", "Class 2 compact", "Class 3 semi-compact"],
        rows: [
          ["Rolled section", 9, 10, 15],
          ["Welded section", 8, 9, 13],
        ],
      },
      {
        caption: "Internal element of a compression flange — b/T (× ε)",
        columns: ["Loading", "Class 1 plastic", "Class 2 compact", "Class 3 semi-compact"],
        rows: [
          ["Compression due to bending", 28, 32, 40],
          ["Axial compression", "Not applicable", "Not applicable", "Not applicable"],
        ],
      },
      {
        caption: "Web of an I-, H- or box section — d/t (× ε)",
        columns: ["Neutral axis", "Class 1 plastic", "Class 2 compact", "Class 3 semi-compact"],
        rows: [
          ["At mid-depth", 80, 100, 120],
          ["Generally (stress ratios r₁, r₂ — §3.5.5)", "Formula in r₁, r₂, ≥ 40ε", "Formula in r₁, r₂, ≥ 40ε", "Formula in r₁, r₂, ≥ 40ε"],
          ["Axial compression", "Not applicable", "Not applicable", "Not applicable"],
        ],
      },
      {
        caption: "Other elements (× ε)",
        columns: ["Element", "Ratio", "Class 1 plastic", "Class 2 compact", "Class 3 semi-compact"],
        rows: [
          ["Web of a channel", "d/t", 40, 40, 40],
          ["Angle, compression due to bending", "b/t", 9, 10, 15],
          ["Angle, compression due to bending", "d/t", 9, 10, 15],
          ["Stem of a T-section, rolled or cut from a rolled I- or H-section", "D/t", 8, 9, 18],
        ],
      },
    ],
    notes: [
      "The engine classifies the flange on the rolled-section outstand row (9/10/15) and the web on the mid-depth row (80/100/120) only.",
      "The web 'generally' row is a formula in the stress ratios r₁ and r₂ (§3.5.5), floored at 40ε — the engine does not implement it, so a column web under axial load is assessed on the mid-depth (bending-case) row and the calculation says so.",
      "A single angle in axial compression is class 3 only, with limits b/t ≤ 15ε, d/t ≤ 15ε and (b+d)/t ≤ 24ε, all three to be satisfied; classes 1–2 do not apply.",
      "An element that fails the class 3 limit is class 4 (slender) — its effective properties come from §3.6, which the engine does not compute.",
    ],
    usedBy: ["struct.steel_beam", "struct.steel_column"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-18",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 18",
    title: "Equivalent uniform moment factor m_LT",
    clause: "BS 5950-1:2000, Table 18 (§4.3.6)",
    intro:
      "The factor that converts a varying bending-moment diagram into the equivalent uniform moment for lateral-torsional buckling. The engine uses the general-case formula and the cantilever value.",
    formula: "m_LT = 0.2 + (0.15·M₂ + 0.5·M₃ + 0.15·M₄) / M_max, but not less than 0.44",
    grids: [
      {
        caption: "Segments with end moments only — m_LT against the end-moment ratio β = M_smaller / M_larger",
        columns: ["β", "m_LT"],
        rows: [
          ["+1.0", 1.0],
          ["+0.9", 0.96],
          ["+0.8", 0.92],
          ["+0.7", 0.88],
          ["+0.6", 0.84],
          ["+0.5", 0.8],
          ["+0.4", 0.76],
          ["+0.3", 0.72],
          ["+0.2", 0.68],
          ["+0.1", 0.64],
          ["0.0", 0.6],
          ["−0.1", 0.56],
          ["−0.2", 0.52],
          ["−0.3", 0.48],
          ["−0.4", 0.46],
          ["−0.5", 0.44],
          ["−0.6", 0.44],
          ["−0.7", 0.44],
          ["−0.8", 0.44],
          ["−0.9", 0.44],
          ["−1.0", 0.44],
        ],
      },
      {
        caption: "Specific cases (no intermediate lateral restraint)",
        columns: ["Case", "m_LT"],
        rows: [
          ["Cantilever without intermediate restraint", 1.0],
        ],
      },
    ],
    notes: [
      "In the general case M₂ and M₄ are the moments at the quarter points, M₃ the moment at mid-length and M_max the maximum moment in the segment — all taken as positive.",
      "The 0.44 floor bites whenever the formula gives less than 0.44, which is why every end-moment ratio from −0.5 to −1.0 gives 0.44.",
      "The table also gives m_LT = 0.850, 0.925 and 0.744 for three further specific loading and restraint arrangements shown as diagrams in the table — the engine does not use them, and the diagrams are not reproduced here.",
      "m_LT divides the buckling resistance moment: M_b is divided by m_LT, so a smaller m_LT (a kinder moment diagram) gives a larger resistance.",
    ],
    usedBy: ["struct.steel_beam"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-23",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 23",
    title: "Allocation of strut curve",
    clause: "BS 5950-1:2000, Table 23 (§4.7.4)",
    intro:
      "Which Perry–Robertson strut curve (a, b, c or d) a compression member buckles on, by section type, thickness and buckling axis. The curve is user-selected in the engine — this table is what the choice should be checked against.",
    grids: [
      {
        caption: "Strut curve by section type and buckling axis",
        columns: ["Type of section", "Maximum thickness", "x–x axis", "y–y axis"],
        rows: [
          ["Hot-finished structural hollow section", "Any", "a", "a"],
          ["Cold-formed structural hollow section", "Any", "c", "c"],
          ["Rolled I-section", "≤ 40 mm", "a", "b"],
          ["Rolled I-section", "> 40 mm", "b", "c"],
          ["Rolled H-section", "≤ 40 mm", "b", "c"],
          ["Rolled H-section", "> 40 mm", "c", "d"],
          ["Welded I- or H-section", "≤ 40 mm", "b", "c"],
          ["Welded I- or H-section", "> 40 mm", "b", "d"],
          ["Rolled I-section with welded flange cover plates, 0.25 < U/B < 0.8", "≤ 40 mm", "a", "b"],
          ["Rolled I-section with welded flange cover plates, 0.25 < U/B < 0.8", "> 40 mm", "b", "c"],
          ["Rolled H-section with welded flange cover plates, 0.25 < U/B < 0.8", "≤ 40 mm", "b", "c"],
          ["Rolled H-section with welded flange cover plates, 0.25 < U/B < 0.8", "> 40 mm", "c", "d"],
          ["Rolled I- or H-section with welded flange cover plates, U/B ≥ 0.8", "≤ 40 mm", "b", "a"],
          ["Rolled I- or H-section with welded flange cover plates, U/B ≥ 0.8", "> 40 mm", "c", "b"],
          ["Rolled I- or H-section with welded flange cover plates, U/B ≤ 0.25", "≤ 40 mm", "b", "c"],
          ["Rolled I- or H-section with welded flange cover plates, U/B ≤ 0.25", "> 40 mm", "b", "d"],
          ["Welded box section", "≤ 40 mm", "b", "b"],
          ["Welded box section", "> 40 mm", "c", "c"],
          ["Round, square or flat bar", "≤ 40 mm", "b", "b"],
          ["Round, square or flat bar", "> 40 mm", "c", "c"],
          ["Rolled angle, channel or T-section", "Any", "c (any axis)", "c (any axis)"],
        ],
      },
    ],
    notes: [
      "The strut curve for each axis is user-selected in the engine — the calculation states this and asks for the curve to be confirmed against this table.",
      "Each curve is a Robertson constant a in the Perry–Robertson formula: curve a = 2.0, b = 3.5, c = 5.5, d = 8.0 (Annex C) — a larger constant means a larger imperfection and a lower p_c.",
      "For thicknesses between 40 mm and 50 mm, p_c may be taken as the average of the values for thicknesses up to 40 mm and over 40 mm (Table 23, note 1).",
      "For welded I- or H-sections whose flanges are thermally cut by machine without subsequent edge grinding or machining, curve b may be used about the y–y axis for flanges up to 40 mm thick, and curve c above 40 mm (note 2).",
      "The 'welded box section' row covers box sections fabricated from plates or rolled sections with all longitudinal welds near the corners; box sections with longitudinal stiffeners are not included (note 3).",
    ],
    usedBy: ["struct.steel_column"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-24",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 24",
    title: "Compressive strength p_c",
    clause: "BS 5950-1:2000, Table 24 (Annex C, §4.7.4)",
    intro:
      "The Perry–Robertson compressive strength tabulated in Table 24. The engine does not look the table up — it computes p_c from the Annex C formula below, with E = 205,000 N/mm². The grid shows spot values so the computed result can be checked.",
    formula:
      "p_c = p_E·p_y / (Φ + √(Φ² − p_E·p_y)),  Φ = (p_y + (1 + η)·p_E) / 2,  η = a·(λ − λ₀) / 1000,  λ₀ = 0.2·√(π²·E / p_y),  p_E = π²·E / λ²",
    grids: [
      {
        caption: "Spot values of p_c (N/mm²) at p_y = 275 N/mm² — from the published table",
        columns: ["Slenderness λ", "Curve a (a = 2.0)", "Curve b (a = 3.5)"],
        rows: [
          [15, 275, 275],
          [50, 251, 237],
          [100, 157, 141],
        ],
      },
    ],
    notes: [
      "The full Table 24 is eight sub-tables — λ below 110 and λ from 110 to 350, for each of the four strut curves — against fifteen p_y values from 235 to 460 N/mm². It is not reproduced in full here; p_c is computed from the formula above, not looked up.",
      "The spot values above are the published table entries, so a computed p_c at λ = 50 or 100 with p_y = 275 should land on 251 / 157 (curve a) or 237 / 141 (curve b).",
      "λ is the slenderness L_e/r about the axis being checked; the governing axis is the one with the smaller p_c, and P_c = A_g·p_c (§4.7.4).",
      "For λ below λ₀ the imperfection term η is negative in the formula as written — Annex C applies η = 0 there, so p_c = p_y for a stocky strut.",
    ],
    usedBy: ["struct.steel_column"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-30",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 30",
    title: "Shear strength of bolts p_s",
    clause: "BS 5950-1:2000, Table 30 (§6.3.2.1)",
    intro:
      "Shear strength p_s of a bolt by grade. The engine takes p_s as a typed input defaulting to 375 N/mm² (grade 8.8, threads in the shear plane) — this table is what the input should be checked against.",
    formula: "P_s = p_s·A_s",
    grids: [
      {
        caption: "Shear strength p_s (N/mm²)",
        columns: ["Bolt grade", "p_s"],
        rows: [
          ["4.6", 160],
          ["8.8", 375],
          ["10.9", 400],
          ["General grade HSFG to BS 4395-1, M24", 400],
          ["General grade HSFG to BS 4395-1, M27", 350],
          ["Higher grade HSFG to BS 4395-2", 400],
          ["Other grades (U_b ≤ 1000 N/mm²)", "0.4·U_b"],
        ],
      },
    ],
    notes: [
      "U_b is the specified minimum tensile strength of the bolt.",
      "A_s is the tensile stress area when the threads are in the shear plane, and the gross shank area when they are excluded.",
      "The code reduces P_s for packing (§6.3.2.2), large grip lengths (§6.3.2.3), kidney-shaped slots (§6.3.2.4, 0.8·P_s) and long joints (§6.3.2.5) — those reductions are in the standard, not in this table.",
      "The engine's default of 375 N/mm² is the grade 8.8 row of this table.",
    ],
    usedBy: ["struct.steel_bolted_connection"],
    source: bs5950Source(),
  },
  {
    slug: "bs5950-table-32",
    standard: "BS 5950-1",
    standardKey: "bs5950",
    table: "Table 32",
    title: "Bearing strength p_bs of connected parts",
    clause: "BS 5950-1:2000, Table 32 (§6.3.3.3)",
    intro:
      "Bearing strength p_bs of the connected part, by steel grade, with the hole-type factor k_bs. The engine uses 460 N/mm² for S275 and 550 N/mm² for S355, with k_bs = 1.0 for standard clearance holes.",
    formula: "P_bs = k_bs·d·t·p_bs, but not more than 0.5·k_bs·e·t·p_bs",
    grids: [
      {
        caption: "Bearing strength p_bs (N/mm²)",
        columns: ["Steel grade", "p_bs"],
        rows: [
          ["S275", 460],
          ["S355", 550],
          ["S460", 670],
          ["Other grades", "0.67·(U_s + Y_s)"],
        ],
      },
      {
        caption: "Coefficient k_bs by hole type (§6.3.3.3)",
        columns: ["Hole type", "k_bs"],
        rows: [
          ["Standard clearance holes", 1.0],
          ["Oversized holes", 0.7],
          ["Short slotted holes", 0.7],
          ["Long slotted holes", 0.5],
          ["Kidney-shaped slots", 0.5],
        ],
      },
    ],
    notes: [
      "U_s is the specified minimum tensile strength of the steel and Y_s its specified minimum yield strength.",
      "The 0.5·k_bs·e·t·p_bs cap is the end-distance (tear-out) term — with a short end distance it governs instead of the bearing term.",
      "The engine applies p_bs = 460 for plate f_y ≤ 275 and 550 for anything above — so an S460 plate is checked at 550 N/mm², not the 670 N/mm² this table gives. That is a conservative simplification, not the table value.",
      "The bearing capacity of the bolt itself (P_bb = d·t_p·p_bb) is the companion check in Table 31 — p_bb is 460 for grade 4.6, 1000 for 8.8 and 1300 for 10.9.",
    ],
    usedBy: ["struct.steel_bolted_connection"],
    source: bs5950Source(),
  },
  {
    slug: "ec3-table-5-2",
    standard: "BS EN 1993-1-1",
    standardKey: "ec3",
    table: "Table 5.2",
    title: "Maximum width-to-thickness ratios for compression parts",
    clause: "BS EN 1993-1-1:2005, Table 5.2 (§5.5.2)",
    intro:
      "Class limits for compression parts, all multiplied by ε = √(235/f_y). The engine applies the outstand-flange row (9/10/14ε) and the web-in-bending row (72/83/124ε) to rolled I-sections.",
    formula: "ε = √(235 / f_y)",
    grids: [
      {
        caption: "Internal compression parts — c/t (× ε)",
        columns: ["Part subject to", "Class 1", "Class 2", "Class 3"],
        rows: [
          ["Bending", "72ε", "83ε", "124ε"],
          ["Compression", "33ε", "38ε", "42ε"],
          ["Bending and compression, α > 0.5", "396ε / (13α − 1)", "456ε / (13α − 1)", "42ε / (0.67 + 0.33ψ), ψ > −1"],
          ["Bending and compression, α ≤ 0.5", "36ε / α", "41.5ε / α", "62ε·(1 − ψ)·√(−ψ), ψ ≤ −1"],
        ],
      },
      {
        caption: "Outstand flanges — c/t (× ε)",
        columns: ["Flange", "Class 1", "Class 2", "Class 3"],
        rows: [
          ["Rolled sections, tip in compression", "9ε", "10ε", "14ε"],
          ["Welded sections, tip in compression", "9ε", "10ε", "14ε"],
        ],
      },
      {
        caption: "Tubular sections — d/t (× ε²)",
        columns: ["Part subject to", "Class 1", "Class 2", "Class 3"],
        rows: [["Circular hollow section in bending", "50ε²", "70ε²", "90ε²"]],
      },
    ],
    notes: [
      "α is the proportion of the web in compression under the plastic stress distribution; ψ is the ratio of the end stresses under the elastic distribution (compression positive).",
      "The engine uses only two rows of this table: the outstand flange 9/10/14ε and the internal web in bending 72/83/124ε. The compression and bending-and-compression rows are shown so a column web can be checked by hand.",
      "The sheet-3 angle rows and the circular-hollow-section-in-compression row are not reproduced here.",
      "A part that fails the class 3 limit is class 4 — its effective section comes from EN 1993-1-5, which the engine does not compute.",
    ],
    usedBy: ["struct.steel_beam"],
    source: ec3Source(),
  },
  {
    slug: "ec3-table-6-1",
    standard: "BS EN 1993-1-1",
    standardKey: "ec3",
    table: "Table 6.1",
    title: "Imperfection factors for buckling curves",
    clause: "BS EN 1993-1-1:2005, Table 6.1 (§6.3.1.2)",
    intro:
      "The imperfection factor α for each buckling curve. The engine picks α from the user-selected curve and feeds it into the χ reduction factor.",
    formula: "Φ = 0.5·[1 + α·(λ̄ − 0.2) + λ̄²],  χ = 1 / (Φ + √(Φ² − λ̄²)) ≤ 1",
    grids: [
      {
        caption: "Imperfection factor α by buckling curve",
        columns: ["Buckling curve", "α"],
        rows: [
          ["a₀", 0.13],
          ["a", 0.21],
          ["b", 0.34],
          ["c", 0.49],
          ["d", 0.76],
        ],
      },
    ],
    notes: [
      "Which curve applies to a section comes from Table 6.2 — the engine does not select it; the curve is user-selected and the calculation says so.",
      "For λ̄ ≤ 0.2 the member squashes with no buckling reduction (χ = 1.0).",
    ],
    usedBy: ["struct.column_buckling"],
    source: ec3Source(),
  },
  {
    slug: "ec3-table-6-2",
    standard: "BS EN 1993-1-1",
    standardKey: "ec3",
    table: "Table 6.2",
    title: "Selection of buckling curve for a cross-section",
    clause: "BS EN 1993-1-1:2005, Table 6.2 (§6.3.1.2)",
    intro:
      "Which buckling curve a member buckles on, by section type, size and buckling axis. The engine does not select the curve — it is user-selected — so this table is what the choice should be checked against.",
    grids: [
      {
        caption: "Buckling curve — y–y is the strong axis, z–z the weak axis",
        columns: ["Cross-section", "Limits", "About y–y (S235–S420)", "About z–z (S235–S420)", "About y–y (S460)", "About z–z (S460)"],
        rows: [
          ["Rolled I-sections", "h/b > 1.2, t_f ≤ 40 mm", "a", "b", "a₀", "a₀"],
          ["Rolled I-sections", "h/b > 1.2, 40 mm < t_f ≤ 100 mm", "b", "c", "a", "a"],
          ["Rolled I-sections", "h/b ≤ 1.2, t_f ≤ 100 mm", "b", "c", "a", "a"],
          ["Rolled I-sections", "t_f > 100 mm", "d", "d", "c", "c"],
          ["Welded I-sections", "t_f ≤ 40 mm", "b", "c", "b", "c"],
          ["Welded I-sections", "t_f > 40 mm", "c", "d", "c", "d"],
          ["Hollow sections, hot finished", "Any", "a", "a", "a₀", "a₀"],
          ["Hollow sections, cold formed", "Any", "c", "c", "c", "c"],
          ["Welded box sections, generally", "Any", "b", "b", "b", "b"],
          ["Welded box sections, thick welds", "a_w > 0.5·t_f, b/t_f < 30, h/t_w < 30", "c", "c", "c", "c"],
          ["U-, T- and solid sections", "Any", "c", "c", "c", "c"],
          ["L-sections", "Any", "b", "b", "b", "b"],
        ],
      },
    ],
    notes: [
      "The most common case — a rolled I-section with h/b ≤ 1.2 and t_f ≤ 100 mm, which covers most column sections — is curve b about the strong axis and curve c about the weak axis.",
      "The curve is user-selected in the engine; the calculation states this and asks for it to be confirmed against this table.",
      "The imperfection factor α for each curve is in Table 6.1 (a₀ 0.13, a 0.21, b 0.34, c 0.49, d 0.76).",
    ],
    usedBy: ["struct.column_buckling"],
    source: ec3Source(),
  },
  {
    slug: "ec3-table-na-1",
    standard: "BS EN 1993-1-1",
    standardKey: "ec3",
    table: "Table NA.1",
    title: "Selection of buckling curve for lateral-torsional buckling",
    clause: "UK National Annex to BS EN 1993-1-1:2005+A1:2014, Table NA.1 (NA.2.17, §6.3.2.3)",
    intro:
      "The UK National Annex replacement for Table 6.5: which lateral-torsional buckling curve applies, by section type and h/b. The engine applies the rolled-section row and its α_LT values (0.34 / 0.49 / 0.76).",
    grids: [
      {
        caption: "Lateral-torsional buckling curve and α_LT",
        columns: ["Cross-section", "Limits", "Buckling curve", "α_LT"],
        rows: [
          ["Rolled doubly symmetric I- and H-sections and hot-finished hollow sections", "h/b ≤ 2", "b", 0.34],
          ["Rolled doubly symmetric I- and H-sections and hot-finished hollow sections", "2.0 < h/b ≤ 3.1", "c", 0.49],
          ["Rolled doubly symmetric I- and H-sections and hot-finished hollow sections", "h/b > 3.1", "d", 0.76],
          ["Welded doubly symmetric sections and cold-formed hollow sections", "h/b ≤ 2", "c", 0.49],
          ["Welded doubly symmetric sections and cold-formed hollow sections", "2.0 < h/b ≤ 3.1", "d", 0.76],
          ["Angles (for moments in the major principal plane)", "Any", "d", 0.76],
          ["All other hot-rolled sections", "Any", "d", 0.76],
        ],
      },
    ],
    notes: [
      "α_LT is the imperfection factor for the curve, from Table 6.3 of EN 1993-1-1 (b 0.34, c 0.49, d 0.76).",
      "The UK National Annex parameters for the special case are λ_LT,0 = 0.4 and β = 0.75 for rolled sections and hot-finished hollow sections, and λ_LT,0 = 0.2 and β = 1.00 for welded sections (NA.2.17).",
      "The engine applies the rolled-section row (h/b ≤ 2 → b, ≤ 3.1 → c, above → d) to every section it checks — for a welded section the table gives curve c at h/b ≤ 2 and curve d above, so check the section type before relying on the engine's curve.",
      "For welded sections with h/b > 3.1 the special case should not be used at all — use the general case of §6.3.2.2 with curve d.",
    ],
    usedBy: ["struct.steel_beam"],
    source: ec3Source(),
  },
  {
    slug: "ec3-table-3-3",
    standard: "BS EN 1993-1-8",
    standardKey: "ec3",
    table: "Table 3.3",
    title: "Minimum and maximum spacing, end and edge distances",
    clause: "BS EN 1993-1-8:2005, Table 3.3 (§3.5)",
    intro:
      "How close bolts may sit to each other and to the plate edge — and how far apart they may be. The engine checks the minima on every EC3 run and refuses a joint below them; the maxima are not validated.",
    grids: [
      {
        caption: "Minimum distances (d₀ = hole diameter)",
        columns: ["Distance", "Minimum"],
        rows: [
          ["End distance e₁ (in the direction of load transfer)", "1.2·d₀"],
          ["Edge distance e₂ (at right angles to the load)", "1.2·d₀"],
          ["Spacing p₁ (along the load direction)", "2.2·d₀"],
          ["Spacing p₂ (between rows, at right angles to the load)", "2.4·d₀"],
          ["Distance e₃ in slotted holes", "1.5·d₀"],
          ["Distance e₄ in slotted holes", "1.5·d₀"],
        ],
      },
      {
        caption: "Maximum distances (t = thickness of the thinner outer connected part; steels to EN 10025, weather-exposed)",
        columns: ["Distance", "Maximum"],
        rows: [
          ["End distance e₁", "4·t + 40 mm"],
          ["Edge distance e₂", "4·t + 40 mm"],
          ["Spacing p₁ (outer lines, p₁,₀)", "Smaller of 14·t and 200 mm"],
          ["Spacing p₁ (inner lines, p₁,ᵢ)", "Smaller of 28·t and 400 mm"],
          ["Spacing p₂", "Smaller of 14·t and 200 mm"],
        ],
      },
    ],
    notes: [
      "The engine validates the minima on every EC3 run: a joint below e₁, e₂ ≥ 1.2d₀, p₁ ≥ 2.2d₀ or p₂ ≥ 2.4d₀ is refused honestly with the broken minimum named (audit finding S17, fixed) — the maxima above are still not validated, so check a joint above them against this table before relying on the capacity.",
      "For staggered rows a minimum line spacing p₂ = 1.2·d₀ may be used, provided the minimum distance between any two fasteners in the staggered row, L, is at least 2.4·d₀.",
      "The maxima apply to compression members (to avoid local buckling) and to exposed tension members (to prevent corrosion); otherwise the maxima are unlimited. Local buckling between fasteners need not be checked if p₁/t is smaller than 9ε.",
      "For unprotected weathering steels (EN 10025-5) the maxima differ: e₁ and e₂ take the larger of 8t and 125 mm, and p₁ and p₂ the smaller of 14·t_min and 175 mm.",
    ],
    usedBy: ["struct.steel_bolted_connection"],
    source: ec3JointsSource(),
  },
  {
    slug: "ec3-table-3-4",
    standard: "BS EN 1993-1-8",
    standardKey: "ec3",
    table: "Table 3.4",
    title: "Design resistance for individual fasteners",
    clause: "BS EN 1993-1-8:2005, Table 3.4 (§3.6.1)",
    intro:
      "Shear, bearing, tension and punching resistance of one bolt. The engine uses the shear factor α_v below; the rest of the table is shown so the bolt can be checked in full.",
    formula: "F_v,Rd = α_v·f_ub·A / γ_M2",
    grids: [
      {
        caption: "Shear factor α_v",
        columns: ["Shear plane", "Grades 4.6, 5.6, 8.8", "Grades 4.8, 5.8, 6.8, 10.9"],
        rows: [
          ["Through the threaded portion (A = tensile stress area A_s)", 0.6, 0.5],
          ["Through the unthreaded shank (A = gross area)", 0.6, 0.6],
        ],
      },
      {
        caption: "Other resistances in Table 3.4",
        columns: ["Failure mode", "Resistance"],
        rows: [
          ["Tension", "F_t,Rd = 0.9·f_ub·A_s / γ_M2 (0.63 for a countersunk bolt)"],
          ["Punching shear of head or nut", "B_p,Rd = 0.6·π·d_m·t_p·f_u / γ_M2"],
          ["Bearing", "F_b,Rd = k₁·α_b·f_u·d·t / γ_M2"],
          ["Combined shear and tension", "F_v,Ed / F_v,Rd + F_t,Ed / (1.4·F_t,Rd) ≤ 1.0"],
        ],
      },
    ],
    notes: [
      "γ_M2 = 1.25 is the recommended value; check the National Annex, which may differ.",
      "The engine applies α_v = 0.6 for grades 4.6, 5.6 and 8.8 and 0.5 for 4.8, 5.8, 6.8 and 10.9 when the threads are in the shear plane, and 0.6 for every grade when the plane passes through the shank.",
      "The shear and tension resistances in this table apply only to bolts made to the Group 4 reference standards; for cut threads (anchor bolts, tie rods) the values are reduced by a factor of 0.85.",
      "In oversized holes the bearing resistance is 0.8 times the normal-hole value; in slotted holes with the slot at right angles to the force it is 0.6 times.",
    ],
    usedBy: ["struct.steel_bolted_connection"],
    source: ec3JointsSource(),
  },
  {
    slug: "aisc-table-b4-1b",
    standard: "AISC 360",
    standardKey: "aisc",
    table: "Table B4.1b",
    title: "Width-to-thickness ratios — members subject to flexure",
    clause: "AISC 360, Table B4.1b (§B4.1)",
    intro:
      "Compact and noncompact slenderness limits for flexure. The engine applies the two rolled-I rows below: a flange or web at or below λ_p is compact, between λ_p and λ_r noncompact, and above λ_r slender.",
    grids: [
      {
        caption: "Limiting ratios λ_p (compact) and λ_r (noncompact) — rolled I-shaped sections and channels",
        columns: ["Element", "Ratio λ", "λ_p", "λ_r"],
        rows: [
          ["Flanges of rolled I-shaped sections and channels", "b_f / (2·t_f)", "0.38·√(E/F_y)", "1.0·√(E/F_y)"],
          ["Webs of rolled I-shaped sections and channels", "h / t_w", "3.76·√(E/F_y)", "5.70·√(E/F_y)"],
        ],
      },
      {
        caption: "The same limits at F_y = 345 MPa (50 ksi), E = 200,000 MPa — √(E/F_y) = 24.08",
        columns: ["Element", "λ_p", "λ_r"],
        rows: [
          ["Flanges of rolled I-shaped sections and channels", 9.15, 24.08],
          ["Webs of rolled I-shaped sections and channels", 90.55, 137.27],
        ],
      },
    ],
    notes: [
      "h is the clear web depth (between the flanges), not the overall depth.",
      "The engine's beam module classifies the flange and web on exactly these two rows; a noncompact or slender flange, or a noncompact web, takes the Chapter F provisions the engine does not implement (F3/F4/F5) and the calculation says so.",
      "Table B4.1b has further cases — built-up I-sections, HSS, tees and angles — which are not reproduced here because the engine does not use them.",
      "The compression counterpart is Table B4.1a (a single λ_r limit, nonslender vs slender).",
    ],
    usedBy: ["struct.steel_beam"],
    source: aiscSource(),
  },
  {
    slug: "aisc-table-j3-2",
    standard: "AISC 360",
    standardKey: "aisc",
    table: "Table J3.2",
    title: "Nominal shear stress F_nv for bolts",
    clause: "AISC 360, Table J3.2 (§J3.6)",
    intro:
      "Nominal shear stress of a bolt by type and by whether the threads are in the shear plane. The engine takes F_nv from this table and applies φ = 0.75.",
    formula: "φ·R_n = 0.75·F_nv·A_b,  A_b = π·d² / 4",
    grids: [
      {
        caption: "Nominal shear stress F_nv (MPa)",
        columns: ["Bolt type", "Threads in the shear plane (N)", "Threads excluded (X)"],
        rows: [
          ["A325", 372, 469],
          ["A490", 469, 579],
        ],
      },
    ],
    notes: [
      "N means the threads are included in the shear plane (the weaker case); X means they are excluded and the full shank carries the shear.",
      "A_b is the nominal (unthreaded) bolt area π·d²/4 — the same area for both cases; only F_nv changes.",
      "The table also tabulates the nominal tensile stress F_nt for the same bolt types; the engine does not use it.",
      "Bearing and tearout are the companion checks (§J3.10): R_n = min(1.2·L_c·t·F_u, 2.4·d·t·F_u), φ = 0.75 — deformation at the hole is a design consideration, so the bearing cap is 2.4·d·t·F_u, not 3.0.",
    ],
    usedBy: ["struct.steel_bolted_connection"],
    source: aiscSource(),
  },
  {
    slug: "aisc-table-c-a-7-1",
    standard: "AISC 360",
    standardKey: "aisc",
    table: "Table C-A-7.1",
    title: "Approximate values of effective length factor K",
    clause: "AISC 360, Table C-A-7.1 (Appendix C commentary)",
    intro:
      "Theoretical and recommended design K values for a column's end restraints. The engine uses the recommended DESIGN K for an AISC run (0.65 / 0.80 / 2.10 for fixed ends) and the theoretical K for Euler and EC3 — the design values are higher because no real joint is perfectly fixed.",
    formula: "L_e = K·L",
    grids: [
      {
        caption: "Effective length factor K by end condition",
        columns: ["End condition", "Theoretical K", "Recommended design K"],
        rows: [
          ["Rotation fixed and translation fixed at both ends", 0.5, 0.65],
          ["Rotation free at one end, translation fixed at both ends", 0.7, 0.8],
          ["Rotation fixed at one end, translation free at the other (sway)", 1.0, 1.2],
          ["Rotation free at both ends, translation fixed at both ends", 1.0, 1.0],
          ["Rotation fixed at one end, translation free at the other (cantilever)", 2.0, 2.1],
          ["Rotation free and translation free at the free end", 2.0, 2.0],
        ],
      },
    ],
    notes: [
      "The engine's four end conditions are the no-sway cases: pinned–pinned (1.0 / 1.0), fixed–fixed (0.5 / 0.65), fixed–pinned (0.7 / 0.80) and fixed–free cantilever (2.0 / 2.10). The two sway cases (1.0 / 1.2 and 2.0 / 2.0) are shown for completeness.",
      "For a column end supported by, but not rigidly connected to, a footing or foundation, G is theoretically infinite but may be taken as 10 for practical designs unless the end is designed as a true friction-free pin; if the column end is rigidly attached to a properly designed footing, G may be taken as 1.0.",
      "For frames, K comes from the alignment charts (Figures C-A-7.1 and C-A-7.2) or a second-order analysis, not from this table.",
    ],
    usedBy: ["struct.column_buckling"],
    source: aiscSource(),
  },
];
