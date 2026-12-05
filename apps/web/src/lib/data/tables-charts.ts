/**
 * Structured reference tables — Phase 2 clickable tables, pass 2:
 * remaining concrete tables/figures and non-code geotechnical charts.
 *
 * Same rules as ./tables.ts: every page is our own structured data — the
 * values the calculations actually use, with the clause citation and a link
 * out to the official source for the full text. Copyrighted standard text
 * is never reproduced wholesale. Unverifiable = left out (see the report
 * that shipped with this file).
 *
 * Values come from two places:
 *  - the engine modules named in each page's `usedBy` (read first)
 *  - published sources, verified against three agreeing sources where the
 *    table is a gap (BS 8110 Table 3.12, ACI Table 6.5.2, IStructE Table
 *    5.3, Casagrande chart, Terzaghi Nγ, Robertson I_c, BS EN 206 slump,
 *    USEPA Table B-1).
 */
import type { TablePage } from "./tables";
import { referenceSourceLinks } from "./references";

function bs8110Source() {
  return referenceSourceLinks({
    code: "BS 8110-1:1997",
    title: "Structural use of concrete — Part 1: Code of practice for design and construction",
    kind: "standard",
    publisher: "BSI",
  });
}

function aciSource() {
  return referenceSourceLinks({
    code: "ACI 318-19",
    title: "Building Code Requirements for Structural Concrete",
    kind: "standard",
    publisher: "American Concrete Institute",
  });
}

function istructeSource() {
  return referenceSourceLinks({
    code: "IStructE Manual for the design of concrete building structures to Eurocode 2",
    title: "Manual for the design of concrete building structures to Eurocode 2",
    kind: "manual",
    publisher: "Institution of Structural Engineers",
  });
}

function bsEN206Source() {
  return referenceSourceLinks({
    code: "BS EN 206",
    title: "Concrete — Specification, performance, production and conformity",
    kind: "standard",
    publisher: "BSI",
  });
}

function dasSource() {
  return referenceSourceLinks({
    code: "Das — Geotechnical Engineering",
    title: "Principles of Geotechnical Engineering — B. M. Das",
    kind: "textbook",
    publisher: "Cengage",
  });
}

function terzaghiSource() {
  return referenceSourceLinks({
    code: "Terzaghi — Soil Mechanics",
    title: "Soil Mechanics in Engineering Practice — Terzaghi, Peck & Mesri",
    kind: "textbook",
    publisher: "Wiley",
  });
}

function usepaSource() {
  return referenceSourceLinks({
    code: "USEPA SWTR",
    title: "Surface Water Treatment Rules — CT tables for Giardia and virus inactivation",
    kind: "standard",
    publisher: "U.S. Environmental Protection Agency",
  });
}

const RC_FLEXURE_MODULES = [
  "struct.rc_beam_flexure",
  "struct.rc_slab",
  "struct.rc_slab_two_way",
  "struct.pad_footing",
  "struct.combined_footing",
  "struct.strip_footing",
  "struct.raft_foundation",
];

const ISTRUCTE_RATIOS = ["1.00", "1.25", "1.50", "1.75", "2.00"];
const ISTRUCTE_PANELS: {
  label: string;
  neg: number[];
  pos: number[];
  bsyNeg: number;
  bsyPos: number;
}[] = [
  { label: "Interior panels", neg: [0.031, 0.044, 0.053, 0.059, 0.063], pos: [0.024, 0.034, 0.04, 0.044, 0.048], bsyNeg: 0.032, bsyPos: 0.024 },
  { label: "One short edge discontinuous", neg: [0.039, 0.05, 0.058, 0.063, 0.067], pos: [0.029, 0.038, 0.043, 0.047, 0.05], bsyNeg: 0.037, bsyPos: 0.028 },
  { label: "One long edge discontinuous", neg: [0.039, 0.059, 0.073, 0.082, 0.089], pos: [0.03, 0.045, 0.055, 0.062, 0.067], bsyNeg: 0.037, bsyPos: 0.028 },
  { label: "Two adjacent edges discontinuous", neg: [0.047, 0.066, 0.078, 0.087, 0.093], pos: [0.036, 0.049, 0.059, 0.065, 0.07], bsyNeg: 0.045, bsyPos: 0.034 },
];

export const TABLES_CHARTS: TablePage[] = [
  {
    slug: "bs8110-table-3-12",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Table 3.12",
    title: "Continuous one-way slab moments and shears",
    clause: "BS 8110-1:1997, Table 3.12 (§3.5.2.4)",
    intro:
      "Ultimate bending moments and shear forces for continuous one-way spanning slabs under uniformly distributed load. Moment = coefficient × F × l and shear = coefficient × F, where F is the total design ultimate load on the span and l is the effective span.",
    formula: "M = coeff · F · l;   V = coeff · F;   F = 1.4·G_k + 1.6·Q_k",
    grids: [
      {
        caption: "Moment and shear coefficients",
        columns: ["Location", "Moment", "Shear"],
        rows: [
          ["At outer support — simple end", "0", "0.4F"],
          ["Near middle of end span — simple end", "0.086Fl", "—"],
          ["At outer support — continuous end", "−0.04Fl", "0.46F"],
          ["Near middle of end span — continuous end", "0.075Fl", "—"],
          ["At first interior support", "−0.086Fl", "0.6F"],
          ["Near middle of interior span", "0.063Fl", "—"],
          ["At middle interior support", "−0.063Fl", "0.5F"],
        ],
      },
    ],
    notes: [
      "F is the total design ultimate load (1.4G_k + 1.6Q_k); l is the effective span.",
      "The coefficients apply only where the §3.5.2.3 conditions are met — one-way spanning slabs of approximately equal span under uniformly distributed load.",
      "Allowance for the 20% redistribution of support moments is already made in these coefficients — do not redistribute again.",
      "The engine does NOT apply this table: struct.rc_slab states that continuous multi-span moments from code coefficient tables (BS 8110 Table 3.12 §3.5.2.4, ACI 318 Table 6.5.2) are not applied, and its stated support conditions are single-span idealisations.",
      "Curtailment of reinforcement designed to this table follows §3.12.10.",
    ],
    usedBy: ["struct.rc_slab"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-fig-2-1",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Figure 2.1",
    title: "Design stress–strain curve for concrete",
    clause: "BS 8110-1:1997, Figure 2.1 (§2.4.4.1)",
    intro:
      "The short-term design stress–strain curve for normal-weight concrete. It is the curve the section analysis of §2.5.3 works from: the peak design stress it encodes is what every flexure, slab, footing and column calculation on the platform uses. The figure itself is a curve, not a table — the grid below lists the parameters it encodes.",
    formula: "σ = 0.67·f_cu / γ_m,  γ_m = 1.50  →  σ = 0.447·f_cu",
    grids: [
      {
        caption: "Parameters the figure encodes",
        columns: ["Parameter", "Value"],
        rows: [
          ["Peak design stress", "0.67·f_cu / γ_m"],
          ["γ_m — concrete in flexure or axial load (Table 2.2)", 1.5],
          ["0.67 factor", "Relation between cube strength and bending strength in a flexural member — a coefficient, not a partial safety factor (Fig 2.1, note 1)"],
          ["Maximum concrete strain ε_cu", "0.0035"],
          ["Design steel stress (Figure 2.2)", "f_y / γ_m, γ_m = 1.15 (final amended text)"],
          ["Applies to", "Normal-weight concrete, short-term loading (§2.5.3)"],
        ],
      },
    ],
    notes: [
      "The engine uses the exact 0.67/1.50 = 0.447, not the rounded 0.45 of Figure 3.3.",
      "§2.4.4.1 takes the γ_m values from Table 2.2; §2.5.3 assesses a section's ULS strength from these short-term design curves.",
      "The 1.05 steel γ_m printed in early copies of the code was superseded — 1.15 is the final amended text (Amendment 3, 2005), as on the Table 2.2 page.",
    ],
    usedBy: RC_FLEXURE_MODULES,
    source: bs8110Source(),
  },
  {
    slug: "bs8110-fig-3-3",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Figure 3.3",
    title: "Simplified rectangular stress block",
    clause: "BS 8110-1:1997, Figure 3.3 (§3.4.4.1)",
    intro:
      "The simplified stress block that replaces the Figure 2.1 curve in section design: a uniform design stress over a rectangular block at the top of the section. The figure itself is a diagram — the grid below lists the parameters it encodes, and §3.4.4.4 turns them into the design formulae.",
    formula: "C = (0.67·f_cu / γ_m) · b · (0.9x);   M = C · z",
    grids: [
      {
        caption: "Parameters the figure encodes",
        columns: ["Parameter", "Value"],
        rows: [
          ["Uniform stress over the block", "0.67·f_cu / γ_m"],
          ["Depth of the stress block", "0.9x (x = neutral-axis depth)"],
          ["Maximum concrete strain ε_cu", "0.0035"],
          ["Neutral-axis limit (K′ = 0.156)", "x ≤ d/2, where redistribution does not exceed 10% (§3.4.4.4)"],
          ["Lever arm", "z ≤ 0.95d;  x = (d − z) / 0.45"],
          ["Design steel stress", "0.87·f_y (f_y / γ_m, γ_m = 1.15)"],
          ["Tensile strength of concrete", "Ignored (§3.4.4.1c)"],
        ],
      },
    ],
    notes: [
      "§3.4.4.1 assumptions: plane sections remain plane; concrete stress from Figure 2.1 with γ_m = 1.5, or the simplified block of Figure 3.3; tensile strength of concrete ignored; steel stress from Figure 2.2; lever arm not more than 0.95d.",
      "The engine uses the exact 0.67/1.50 = 0.447 — Figure 3.3 itself rounds the stress to 0.45f_cu.",
      "If K = M/(b·d²·f_cu) exceeds K′ = 0.156, compression reinforcement is required (§3.4.4.4).",
    ],
    usedBy: ["struct.rc_beam_flexure", "struct.rc_column"],
    source: bs8110Source(),
  },
  {
    slug: "bs8110-fig-3-22",
    standard: "BS 8110-1",
    standardKey: "bs8110",
    table: "Figure 3.22",
    title: "Biaxial bending — effective depths",
    clause: "BS 8110-1:1997, Figure 3.22 (§3.8.4.5)",
    intro:
      "The biaxially bent column: a column carrying moment about both axes is checked as an equivalent uniaxial case. The figure shows the column cross-section with the two effective depths h′ and b′ that the check is built on — the grid below lists what they are and how they are used.",
    formula: "M_x′ = M_x + β·(h′/b′)·M_y   or   M_y′ = M_y + β·(b′/h′)·M_x — whichever of M_x/h′ and M_y/b′ is larger governs",
    grids: [
      {
        caption: "Parameters the figure encodes",
        columns: ["Parameter", "Value"],
        rows: [
          ["h′ — effective depth about the x-axis", "h − cover"],
          ["b′ — effective depth about the y-axis", "b − cover"],
          ["β — biaxial coefficient", "Table 3.22, from N / (b·h·f_cu)"],
          ["Governing direction", "Larger of M_x / h′ and M_y / b′"],
          ["Equivalent uniaxial moment", "M′ = M + β · (other depth ratio) · M_other (equations 40–41)"],
        ],
      },
    ],
    notes: [
      "h′ and b′ are the section dimensions less the nominal cover, as the engine applies them.",
      "β comes from Table 3.22: 1.00 at zero axial load, falling to 0.30 at N/(b·h·f_cu) = 0.6 and staying 0.30 above that.",
      "The equivalent uniaxial moment M′ is then designed as a uniaxial case — the check is in §3.8.4.5, for symmetrically reinforced columns.",
    ],
    usedBy: ["struct.rc_column"],
    source: bs8110Source(),
  },
  {
    slug: "aci-table-6-5-2",
    standard: "ACI 318",
    standardKey: "aci318",
    table: "Table 6.5.2",
    title: "Approximate moments — continuous beams and one-way slabs",
    clause: "ACI 318-19, Table 6.5.2 (§6.5.2)",
    intro:
      "Factored moments for nonprestressed continuous beams and one-way slabs, from the §6.5 simplified method. Each moment is the factored uniform load times the clear span squared, divided by the coefficient — M_u = w_u·l_n² / C. The shear coefficients of Table 6.5.4 are shown alongside, since the method gives moments and shears together.",
    formula: "M_u = w_u · l_n² / C;   V_u = w_u · l_n / 2 (1.15·w_u·l_n / 2 at the first interior support)",
    grids: [
      {
        caption: "Positive moments — M_u = w_u·l_n² / C",
        columns: ["Location", "C (divisor)"],
        rows: [
          ["End span — discontinuous end unrestrained", "11"],
          ["End span — discontinuous end integral with support", "14"],
          ["Interior span", "16"],
        ],
      },
      {
        caption: "Negative moments — M_u = w_u·l_n² / C",
        columns: ["Location", "C (divisor)"],
        rows: [
          ["Exterior face of first interior support — two spans", "9"],
          ["Exterior face of first interior support — more than two spans", "10"],
          ["Other faces of interior supports", "11"],
          ["Face of all supports — slabs with spans ≤ 10 ft (3 m), or beams where Σ column stiffness / Σ beam stiffness > 8 at each end", "12"],
          ["Interior face of exterior support, members built integrally — support is a spandrel beam", "24"],
          ["Interior face of exterior support, members built integrally — support is a column", "16"],
        ],
      },
      {
        caption: "Shears (Table 6.5.4) — V_u",
        columns: ["Location", "V_u"],
        rows: [
          ["End members at the face of the first interior support", "1.15·w_u·l_n / 2"],
          ["At the face of all other supports", "w_u·l_n / 2"],
        ],
      },
    ],
    notes: [
      "The simplified method applies only where §6.5.1 is met: prismatic members, uniformly distributed loads, unfactored live load not more than 3 times the unfactored dead load, at least two spans, and the longer of two adjacent spans not more than 1.2 times the shorter.",
      "For negative moments, l_n is the average of the two adjacent clear spans.",
      "Moments from this table shall not be redistributed (§6.5.3).",
      "The engine does NOT apply this table: struct.rc_slab states that continuous multi-span moments from code coefficient tables (BS 8110 Table 3.12 §3.5.2.4, ACI 318 Table 6.5.2) are not applied, and its stated support conditions are single-span idealisations.",
    ],
    usedBy: ["struct.rc_slab"],
    source: aciSource(),
  },
  {
    slug: "istructe-table-5-3",
    standard: "IStructE Manual",
    standardKey: "istructe",
    table: "Table 5.3",
    title: "Bending moment coefficients — two-way spanning rectangular slabs",
    clause: "IStructE Manual for the design of concrete building structures to Eurocode 2 (2006), Table 5.3 (§5.2.3.3)",
    intro:
      "Moment coefficients β_sx / β_sy for two-way spanning rectangular slabs on linear supports, corners prevented from lifting. Moment per unit width is m_sx = β_sx·n·l_x² and m_sy = β_sy·n·l_x², where n is the total design ultimate load per unit area and l_x the shorter span. The Manual prints four panel types at five span ratios — a coarser grid than BS 8110 Table 3.14, with the same values.",
    grids: [
      {
        caption: "β_sx — negative moment at continuous edge (short span)",
        columns: ["Type of panel", ...ISTRUCTE_RATIOS.map((r) => `l_y/l_x = ${r}`)],
        rows: ISTRUCTE_PANELS.map((p) => [p.label, ...p.neg]),
      },
      {
        caption: "β_sx — positive moment at midspan (short span)",
        columns: ["Type of panel", ...ISTRUCTE_RATIOS.map((r) => `l_y/l_x = ${r}`)],
        rows: ISTRUCTE_PANELS.map((p) => [p.label, ...p.pos]),
      },
      {
        caption: "β_sy — long span (single value per panel, all ratios)",
        columns: ["Type of panel", "Negative", "Positive"],
        rows: ISTRUCTE_PANELS.map((p) => [p.label, p.bsyNeg, p.bsyPos]),
      },
    ],
    notes: [
      "These coefficients ARE the BS 8110 values, not an EN clause: at l_y/l_x = 1.00, 1.50 and 2.00 they match BS 8110-1 Table 3.14 cell-for-cell, and at 1.25 and 1.75 they match its linear interpolation. Eurocode 2 itself has no coefficient table — Annex I requires a proven analysis.",
      "The Manual prints only four panel types and five ratios; BS 8110 Table 3.14 has nine panel types at eight ratios — see the Table 3.14 page for the full table.",
      "n is the EC2 design load, 1.35·G_k + 1.5·Q_k — not the BS 8110 1.4G_k + 1.6Q_k.",
      "Unlike BS 8110 Table 3.14, which applies the moments to the middle strips only, the Manual provides the reinforcement from these moments for the full width in both directions (§5.2.4.1).",
      "The engine does not implement this table — struct.rc_slab_ddm cites it in its docstring only, to note that the coefficients are the BS 8110 values. The DDM module designs by ACI 318 §8.10 instead.",
    ],
    usedBy: ["struct.rc_slab_ddm"],
    source: istructeSource(),
  },
  {
    slug: "casagrande-plasticity-chart",
    standard: "USCS — Casagrande chart",
    standardKey: "charts",
    table: "Casagrande chart",
    title: "Plasticity chart — fine-grained soil classification",
    clause: "USCS (ASTM D2487) — Casagrande plasticity chart",
    intro:
      "The plasticity chart plots the plasticity index I_P against the liquid limit w_L, and a fine-grained soil is one point on it. Two lines divide the chart: the A-line separates clays (above) from silts and organic soils (below), and the U-line is the empirical upper bound of natural soils. The chart itself is a plot, not a table — the grids below list the lines that draw it and the zone each point falls in.",
    formula: "I_P = w_L − w_P;   A-line: I_P = 0.73·(w_L − 20);   U-line: I_P = 0.9·(w_L − 8)",
    grids: [
      {
        caption: "Lines that draw the chart",
        columns: ["Line", "Equation", "What it divides"],
        rows: [
          ["A-line", "I_P = 0.73·(w_L − 20)", "Clays above, silts and organic soils below"],
          ["U-line", "I_P = 0.9·(w_L − 8)", "Empirical upper bound of natural soils — a point above it usually means a test error"],
          ["Low / high plasticity split", "w_L = 50", "Low plasticity (L) below 50, high plasticity (H) at or above 50"],
          ["CL-ML band", "4 ≤ I_P ≤ 7, above the A-line", "Borderline silty clay — dual symbol CL-ML"],
        ],
      },
      {
        caption: "Zones — group symbol by chart position",
        columns: ["Symbol", "Name", "Position on the chart"],
        rows: [
          ["CL", "Lean clay", "w_L < 50, above the A-line, I_P > 7"],
          ["CH", "Fat clay", "w_L ≥ 50, above the A-line"],
          ["ML", "Silt (low plasticity)", "w_L < 50, below the A-line (or I_P < 4)"],
          ["MH", "Elastic silt", "w_L ≥ 50, below the A-line"],
          ["CL-ML", "Silty clay (transitional)", "Above the A-line, 4 ≤ I_P ≤ 7"],
          ["OL", "Organic silt / organic clay (low plasticity)", "w_L < 50, below the A-line — organic, see note"],
          ["OH", "Organic clay (high plasticity)", "w_L ≥ 50, below the A-line — organic, see note"],
        ],
      },
    ],
    notes: [
      "OL and OH need an organic-content test, not just a chart position: a soil is organic when the oven-dried liquid limit divided by the non-dried liquid limit is less than 0.75. The engine takes no organic input, so it never returns OL or OH — below the A-line it returns ML or MH.",
      "A point above the U-line is suspicious and usually means a bad test — check the Atterberg results before trusting the classification.",
      "The chart classifies the fines only. The full USCS symbol also needs the coarse fraction (sieve analysis) — a soil that is mostly sand or gravel is not classified from this chart alone.",
    ],
    usedBy: ["geotech.atterberg"],
    source: dasSource(),
  },
  {
    slug: "bs-en-206-slump-classes",
    standard: "BS EN 206",
    standardKey: "charts",
    table: "Slump classes",
    title: "Consistence classes by slump",
    clause: "BS EN 206 — slump classes S1–S5 (no table number cited — see note)",
    intro:
      "Consistence classes for fresh concrete, from the slump test (BS EN 12350-2). The slump is measured with the 300 mm cone and reported to the nearest 10 mm; the class is the band that reported slump falls in. The engine maps a measured slump to exactly these bands.",
    grids: [
      {
        caption: "Slump classes",
        columns: ["Class", "Slump (mm)", "Description"],
        rows: [
          ["S1", "10–40", "Stiff — low workability, placed by shovel or vibrating screed, not by pump"],
          ["S2", "50–90", "Medium workability — holds its shape in a trench, needs poker vibration"],
          ["S3", "100–150", "Soft — pumps well, the usual class for reinforced foundations, slabs and walls"],
          ["S4", "160–210", "Very soft — flows readily, for deep sections and congested reinforcement"],
          ["S5", "≥ 220", "Flowing — self-levelling with minimal vibration"],
        ],
      },
    ],
    notes: [
      "The table number for these classes in BS EN 206 could not be verified from published sources — this page cites BS EN 206 with no table number rather than guessing one.",
      "A slump below 10 mm (reported 0 mm) falls below the S1 range — BS EN 206 assigns it no class, and the engine says so rather than forcing it into S1.",
      "A shear or collapse slump is not a true slump: the cone shears or collapses, the test is repeated on a fresh sample, and no class is assigned.",
      "S5 has no upper bound. A specified class may also be supplied (the class the mix was ordered to); the engine then checks the measured slump against that class's range.",
    ],
    usedBy: ["mat.slump"],
    source: bsEN206Source(),
  },
  {
    slug: "terzaghi-ng",
    standard: "Terzaghi",
    standardKey: "charts",
    table: "Terzaghi Nγ",
    title: "Bearing-capacity factor N_γ against friction angle",
    clause: "Terzaghi (1943) — bearing-capacity factors",
    intro:
      "Terzaghi's bearing-capacity factor N_γ, the factor on the ½·γ·B term of the ultimate bearing capacity. Terzaghi's N_γ has no closed form — it is a published table (Bowles 1988), and the engine reads it: it interpolates linearly between the tabulated points, so it reproduces the table exactly at every tabulated angle. (The old engine used the fit N_γ = (N_q − 1)·tan(1.4φ) here — that expression is Meyerhof's, not Terzaghi's: it read 119.01 at φ = 40° against the published 100.4, overstating q_ult by 10–12% on wide footings at high φ, and under-read it by 84% at φ = 5°.)",
    formula: "N_γ = Terzaghi table (φ), interpolated linearly between tabulated points;   N_q = a² / (2·cos²(45 + φ/2)),  a = exp((3π/4 − φ/2)·tanφ);   q_ult = c·N_c + q·N_q + ½·γ·B·N_γ",
    grids: [
      {
        caption: "N_γ — published table vs the engine (general shear failure)",
        columns: ["φ (°)", "N_q (Terzaghi)", "N_γ — published", "N_γ — engine"],
        rows: [
          [0, 1.0, 0, 0],
          [5, 1.6, 0.5, 0.5],
          [10, 2.7, 1.2, 1.2],
          [12, 3.3, 1.7, 1.7],
          [14, 4.0, 2.3, 2.3],
          [15, 4.4, 2.5, 2.5],
          [16, 4.9, 3.0, 3.0],
          [18, 6.0, 3.9, 3.9],
          [20, 7.4, 5.0, 5.0],
          [25, 12.7, 9.7, 9.7],
          [28, 17.8, 15.7, 15.7],
          [30, 22.5, 19.7, 19.7],
          [32, 28.5, 27.9, 27.9],
          [34, 36.5, 36.0, 36.0],
          [35, 41.4, 42.4, 42.4],
          [36, 47.2, 52.0, 52.0],
          [38, 61.5, 80.0, 80.0],
          [40, 81.3, 100.4, 100.4],
          [42, 108.8, 180.0, 180.0],
          [44, 147.7, 257.0, 257.0],
          [45, 173.3, 297.5, 297.5],
          [46, 204.2, 420.0, 420.0],
          [48, 287.9, 780.1, 780.1],
          [50, 415.1, 1153.2, 1153.2],
        ],
      },
    ],
    notes: [
      "Between tabulated angles the engine interpolates linearly — the standard textbook practice — so it is exact at every tabulated angle and an interpolation between them. The table is coarsest where N_γ rises fastest (45–48°), so a φ in that range carries the most interpolation uncertainty.",
      "Meyerhof's method uses N_γ = (N_q − 1)·tan(1.4φ) with Meyerhof's own N_q (Prandtl–Reissner) — that formula is correct for Meyerhof, only wrong when borrowed for Terzaghi. EC7 Annex D uses N_γ = 2(N_q − 1)·tanφ instead.",
      "One secondary transcription of the table prints 35.0 at φ = 34°; Bowles (1988) and Bowles (5th ed.) both print 36.0, which the engine uses.",
      "At φ = 0 (undrained): N_c = 5.7 (Terzaghi) / 5.14 (π + 2), N_q = 1, N_γ = 0.",
      "The published values are the general-shear-failure table; local-shear values (N_c′, N_q′, N_γ′) are lower and are not shown here.",
    ],
    usedBy: ["geotech.bearing_capacity"],
    source: terzaghiSource(),
  },
  {
    slug: "usepa-ct",
    standard: "USEPA",
    standardKey: "charts",
    table: "USEPA CT",
    title: "Required CT for disinfection",
    clause: "USEPA Surface Water Treatment Rules — CT tables (LT1ESWTR Guidance Manual, EPA 816-R-03-004, Appendix B, Table B-1)",
    intro:
      "CT is concentration × time: the disinfectant concentration C (mg/L) multiplied by the contact time t (minutes) the water spends with it. The same kill comes from more disinfectant for less time, or less disinfectant for longer — which is why the contact tank, not just the dose, is part of the design. The required CT, CT_req, is read from the USEPA CT tables for the target organism, temperature and pH. The 3-log Giardia by free chlorine grid (Table B-1) is reproduced below in full — it is the grid the engine reads from; US federal tables are public domain.",
    formula: "CT = C · t  (mg·min/L);   adequate disinfection requires CT ≥ CT_req",
    grids: [
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at ≤0.5 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 137, 163, 195, 237, 277, 329, 390],
          ["0.6", 141, 168, 200, 239, 286, 342, 407],
          ["0.8", 145, 172, 205, 246, 295, 354, 422],
          ["1.0", 148, 176, 210, 253, 304, 365, 437],
          ["1.2", 152, 180, 215, 259, 313, 376, 451],
          ["1.4", 155, 184, 221, 266, 321, 387, 464],
          ["1.6", 157, 189, 226, 273, 329, 397, 477],
          ["1.8", 162, 193, 231, 279, 338, 407, 489],
          ["2.0", 165, 197, 236, 286, 346, 417, 500],
          ["2.2", 169, 201, 242, 297, 353, 426, 511],
          ["2.4", 172, 205, 247, 298, 361, 435, 522],
          ["2.6", 175, 209, 252, 304, 368, 444, 533],
          ["2.8", 178, 213, 257, 310, 375, 452, 543],
          ["3.0", 181, 217, 261, 316, 382, 460, 552],
        ],
      },
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at 5 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 97, 117, 139, 166, 198, 236, 279],
          ["0.6", 100, 120, 143, 171, 204, 244, 291],
          ["0.8", 103, 122, 146, 175, 210, 252, 301],
          ["1.0", 105, 125, 149, 179, 216, 260, 312],
          ["1.2", 107, 127, 152, 183, 221, 267, 320],
          ["1.4", 109, 130, 155, 187, 227, 274, 329],
          ["1.6", 111, 132, 158, 192, 232, 281, 337],
          ["1.8", 114, 135, 162, 196, 238, 287, 345],
          ["2.0", 116, 138, 165, 200, 243, 294, 353],
          ["2.2", 118, 140, 169, 204, 248, 300, 361],
          ["2.4", 120, 143, 172, 209, 253, 306, 368],
          ["2.6", 122, 146, 175, 213, 258, 312, 375],
          ["2.8", 124, 148, 178, 217, 263, 318, 382],
          ["3.0", 126, 151, 182, 221, 268, 324, 389],
        ],
      },
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at 10 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 73, 88, 104, 125, 149, 177, 209],
          ["0.6", 75, 90, 107, 128, 153, 183, 218],
          ["0.8", 78, 92, 110, 131, 158, 189, 226],
          ["1.0", 79, 94, 112, 134, 162, 195, 234],
          ["1.2", 80, 95, 114, 137, 166, 200, 240],
          ["1.4", 82, 98, 116, 140, 170, 206, 247],
          ["1.6", 83, 99, 119, 144, 174, 211, 253],
          ["1.8", 86, 101, 122, 147, 179, 215, 259],
          ["2.0", 87, 104, 124, 150, 182, 221, 265],
          ["2.2", 89, 105, 127, 153, 186, 225, 271],
          ["2.4", 90, 107, 129, 157, 190, 230, 276],
          ["2.6", 92, 110, 131, 160, 194, 234, 281],
          ["2.8", 93, 111, 134, 163, 197, 239, 287],
          ["3.0", 95, 113, 137, 166, 201, 243, 292],
        ],
      },
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at 15 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 49, 59, 70, 83, 99, 118, 140],
          ["0.6", 50, 60, 72, 86, 102, 122, 146],
          ["0.8", 52, 61, 73, 88, 105, 126, 151],
          ["1.0", 53, 63, 75, 90, 108, 130, 156],
          ["1.2", 54, 64, 76, 92, 111, 134, 160],
          ["1.4", 55, 65, 78, 94, 114, 137, 165],
          ["1.6", 56, 66, 79, 96, 116, 141, 169],
          ["1.8", 57, 68, 81, 98, 119, 144, 173],
          ["2.0", 58, 69, 83, 100, 122, 147, 177],
          ["2.2", 59, 70, 85, 102, 124, 150, 181],
          ["2.4", 60, 72, 86, 105, 127, 153, 184],
          ["2.6", 61, 73, 88, 107, 129, 156, 188],
          ["2.8", 62, 74, 89, 109, 132, 159, 191],
          ["3.0", 63, 76, 91, 111, 134, 162, 195],
        ],
      },
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at 20 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 36, 44, 52, 62, 74, 89, 105],
          ["0.6", 38, 45, 54, 64, 77, 92, 109],
          ["0.8", 39, 46, 55, 66, 79, 95, 113],
          ["1.0", 39, 47, 56, 67, 81, 98, 117],
          ["1.2", 40, 48, 57, 69, 83, 100, 120],
          ["1.4", 41, 49, 58, 70, 85, 103, 123],
          ["1.6", 42, 50, 59, 72, 87, 105, 126],
          ["1.8", 43, 51, 61, 74, 89, 108, 129],
          ["2.0", 44, 52, 62, 75, 91, 110, 132],
          ["2.2", 44, 53, 63, 77, 93, 113, 135],
          ["2.4", 45, 54, 65, 78, 95, 115, 138],
          ["2.6", 46, 55, 66, 80, 97, 117, 141],
          ["2.8", 47, 56, 67, 81, 99, 119, 143],
          ["3.0", 47, 57, 68, 83, 101, 122, 146],
        ],
      },
      {
        caption: "Table B-1 — 3-log Giardia by free chlorine at 25 °C (mg·min/L)",
        columns: ["Residual (mg/L)", "pH ≤6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"],
        rows: [
          ["≤0.4", 24, 29, 35, 42, 50, 59, 70],
          ["0.6", 25, 30, 36, 43, 51, 61, 73],
          ["0.8", 26, 31, 37, 44, 53, 63, 75],
          ["1.0", 26, 31, 37, 45, 54, 65, 78],
          ["1.2", 27, 32, 38, 46, 55, 67, 80],
          ["1.4", 27, 33, 39, 47, 57, 69, 82],
          ["1.6", 28, 33, 40, 48, 58, 70, 84],
          ["1.8", 29, 34, 41, 49, 60, 72, 86],
          ["2.0", 29, 35, 41, 50, 61, 74, 88],
          ["2.2", 30, 35, 42, 51, 62, 75, 90],
          ["2.4", 30, 36, 43, 52, 63, 77, 92],
          ["2.6", 31, 37, 44, 53, 65, 78, 94],
          ["2.8", 31, 37, 45, 54, 66, 80, 96],
          ["3.0", 32, 38, 46, 55, 67, 81, 97],
        ],
      },
    ],
    notes: [
      "What determines CT_req: the target organism (Giardia, viruses), the log inactivation required (3-log Giardia is 99.9% removal/inactivation; 4-log virus is 99.99%), the disinfectant, the water temperature, and the pH. Colder water raises the required CT; higher pH raises it for free chlorine.",
      "The engine reads CT_req from this grid for 3-log Giardia by free chlorine when the temperature and pH are given — linear interpolation between the table's rows (residual), columns (pH) and temperature tables, and the 3-log value scaled by log/3 for other log removals, as the table's own log columns are built. For any other organism or disinfectant, supply CT_req from the applicable table.",
      "The worked example's CT_req is 106 mg·min/L — the Table B-1 value for 3-log Giardia at 10 °C, pH 7.0 and a 0.5 mg/L residual, interpolated between the 0.4 mg/L row (104) and the 0.6 mg/L row (107). The old value of 45 was roughly the 25 °C value, not the 10 °C one.",
      "In this module C is the residual at the contact-tank outlet — the regulated definition (40 CFR 141.2). The applied dose D (demand + residual) would give CT = 45 mg·min/L for the worked plant, three times the regulated CT of 15.",
      "The Surface Water Treatment Rules require systems using surface water (or groundwater under its direct influence) to disinfect and to filter, or to meet the criteria for avoiding filtration.",
    ],
    usedBy: ["env.water_disinfection"],
    source: usepaSource(),
  },
  {
    slug: "robertson-ic-chart",
    standard: "Robertson",
    standardKey: "charts",
    table: "Robertson Ic chart",
    title: "Soil behaviour type from the I_c index",
    clause: "Robertson (1990) — soil behaviour type chart (SBT)",
    intro:
      "Robertson's soil behaviour type chart plots a CPT sounding as a point in the log Q_t – log F_r plane, and the I_c index is the radius of the concentric circles that bound the chart's zones — the distance of the point from (log₁₀ Q_t, log₁₀ F_r) = (3.47, −1.22). One number, I_c, therefore carries the zone. The grid below is the zone table the index maps onto.",
    formula: "I_c = √[(3.47 − log₁₀ Q_t)² + (log₁₀ F_r + 1.22)²];   Q_t = (q_t − σ_v) / σ′_v;   F_r = [f_s / (q_t − σ_v)] · 100",
    grids: [
      {
        caption: "Soil behaviour type by I_c",
        columns: ["Zone", "I_c range", "Soil behaviour type"],
        rows: [
          [1, "—", "Sensitive, fine grained"],
          [2, "> 3.60", "Organic clay — organic soils"],
          [3, "2.95–3.60", "Clay — clay to silty clay"],
          [4, "2.60–2.95", "Silt mixture — clayey silt to silty clay"],
          [5, "2.05–2.60", "Sand mixture — silty sand to sandy silt"],
          [6, "1.31–2.05", "Sand — clean sand to silty sand"],
          [7, "< 1.31", "Gravelly sand — gravelly sand to sand"],
          [8, "—", "Very stiff sand to clayey sand"],
          [9, "—", "Very stiff, fine grained"],
        ],
      },
    ],
    notes: [
      "I_c does not apply to zones 1, 8 and 9 — those are the sensitive fine-grained soils and the heavily overconsolidated or cemented soils, which the index cannot separate. The engine never returns them.",
      "I_c ≈ 2.60 is the approximate boundary between sand-like behaviour (below) and clay-like behaviour (above).",
      "The chart identifies behaviour type, not grain size: a cone sounding identifies behaviour and estimates strength — it does not replace laboratory shear testing.",
      "The engine's zone names for I_c bands 2–7 are the published ones above; its I_c uses the Robertson & Wride (1998) form of the index on the Robertson (1990) Q_t–F_r chart.",
    ],
    usedBy: ["geotech.spt_cpt_correlation"],
    source: dasSource(),
  },
];
