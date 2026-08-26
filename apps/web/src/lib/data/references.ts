// Reference library — the browsable "archive referencing many books, in
// categories, different types" the platform is meant to carry. These are REAL
// standards, codes, design manuals and textbooks, catalogued by department and
// family. This file is an INDEX only: it stores bibliographic metadata (code,
// title, publisher, family, domain, kind) — never reproduced clause text. Full
// document text / RAG retrieval is a later phase; until real documents are
// ingested the page browses this catalogue honestly and marks search as pending.
//
// `code` is the stable natural key (unique) used to upsert into `standards`.

export type ReferenceKind = "standard" | "code" | "textbook" | "manual" | "guide";

export type Reference = {
  code: string;
  title: string;
  family: string; // publisher / standards family — the "category"
  domain: string; // one of the 7 department keys, or "general"
  kind: ReferenceKind;
  publisher?: string;
  year?: number;
  region?: string;
  note?: string;
};

// Display order + labels for the family chips.
export const REFERENCE_FAMILIES = [
  "Eurocode",
  "British Standards",
  "ASTM",
  "AASHTO",
  "ACI",
  "AISC",
  "ASCE",
  "ISO",
  "ICAO / FAA",
  "Design manuals",
  "Textbook",
  "OmniCiv manuals",
] as const;

// Display order + labels for the "kind" chips.
export const REFERENCE_KINDS: Record<ReferenceKind, string> = {
  code: "Design code",
  standard: "Test standard",
  manual: "Manual",
  guide: "Guide",
  textbook: "Textbook",
};

export const REFERENCES: Reference[] = [
  // ── Geotechnical ───────────────────────────────────────────────────────────
  { code: "BS EN 1997-1", title: "Eurocode 7: Geotechnical design — General rules", family: "Eurocode", domain: "geotechnical", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1997-2", title: "Eurocode 7: Geotechnical design — Ground investigation and testing", family: "Eurocode", domain: "geotechnical", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN ISO 14688-1", title: "Identification and classification of soil — Identification and description", family: "ISO", domain: "geotechnical", kind: "standard", publisher: "ISO", region: "International" },
  { code: "BS EN ISO 22476-3", title: "Geotechnical investigation and testing — Standard penetration test", family: "ISO", domain: "geotechnical", kind: "standard", publisher: "ISO", region: "International" },
  { code: "BS 1377-2", title: "Methods of test for soils — Classification tests (moisture, Atterberg, Gs)", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 1377-4", title: "Methods of test for soils — Compaction-related tests (Proctor, CBR)", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 1377-5", title: "Methods of test for soils — Consolidation and permeability tests", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 1377-7", title: "Methods of test for soils — Shear strength tests (total stress)", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 1377-8", title: "Methods of test for soils — Shear strength tests (effective stress)", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 1377-9", title: "Methods of test for soils — In-situ tests", family: "British Standards", domain: "geotechnical", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "ASTM D2216", title: "Standard test methods for laboratory determination of water (moisture) content of soil and rock", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D854", title: "Standard test methods for specific gravity of soil solids by water pycnometer", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D4318", title: "Standard test methods for liquid limit, plastic limit, and plasticity index of soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D6913", title: "Standard test methods for particle-size distribution of soils using sieve analysis", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D698", title: "Standard test methods for laboratory compaction characteristics of soil (standard effort)", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D1557", title: "Standard test methods for laboratory compaction characteristics of soil (modified effort)", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D2435", title: "Standard test methods for one-dimensional consolidation properties of soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D3080", title: "Standard test method for direct shear test of soils under consolidated drained conditions", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D4767", title: "Standard test method for consolidated undrained triaxial compression test for cohesive soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D7181", title: "Standard test method for consolidated drained triaxial compression test for soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D1586", title: "Standard test method for standard penetration test (SPT) and split-barrel sampling of soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D5778", title: "Standard test method for electronic friction cone and piezocone penetration testing of soils", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM D2487", title: "Standard practice for classification of soils for engineering purposes (Unified Soil Classification System)", family: "ASTM", domain: "geotechnical", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "Craig's Soil Mechanics", title: "Craig's Soil Mechanics — Knappett & Craig", family: "Textbook", domain: "geotechnical", kind: "textbook", publisher: "CRC Press" },
  { code: "Das — Geotechnical Engineering", title: "Principles of Geotechnical Engineering — B. M. Das", family: "Textbook", domain: "geotechnical", kind: "textbook", publisher: "Cengage" },
  { code: "Terzaghi — Soil Mechanics", title: "Soil Mechanics in Engineering Practice — Terzaghi, Peck & Mesri", family: "Textbook", domain: "geotechnical", kind: "textbook", publisher: "Wiley" },

  // ── Structural ───────────────────────────────────────────────────────────
  { code: "BS EN 1990", title: "Eurocode: Basis of structural design", family: "Eurocode", domain: "general", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1991-1-1", title: "Eurocode 1: Actions on structures — Densities, self-weight, imposed loads", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1991-1-4", title: "Eurocode 1: Actions on structures — Wind actions", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1992-1-1", title: "Eurocode 2: Design of concrete structures — General rules and rules for buildings", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1993-1-1", title: "Eurocode 3: Design of steel structures — General rules and rules for buildings", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1993-1-8", title: "Eurocode 3: Design of steel structures — Design of joints", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1994-1-1", title: "Eurocode 4: Design of composite steel and concrete structures", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1995-1-1", title: "Eurocode 5: Design of timber structures — General rules", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1996-1-1", title: "Eurocode 6: Design of masonry structures — General rules", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "BS EN 1998-1", title: "Eurocode 8: Design of structures for earthquake resistance — General rules", family: "Eurocode", domain: "structural", kind: "code", publisher: "CEN / BSI", region: "EU/UK" },
  { code: "ACI 318", title: "Building Code Requirements for Structural Concrete", family: "ACI", domain: "structural", kind: "code", publisher: "American Concrete Institute", region: "US" },
  { code: "AISC 360", title: "Specification for Structural Steel Buildings", family: "AISC", domain: "structural", kind: "code", publisher: "American Institute of Steel Construction", region: "US" },
  { code: "ASCE 7", title: "Minimum Design Loads and Associated Criteria for Buildings and Other Structures", family: "ASCE", domain: "structural", kind: "code", publisher: "ASCE", region: "US" },
  { code: "Hibbeler — Structural Analysis", title: "Structural Analysis — R. C. Hibbeler", family: "Textbook", domain: "structural", kind: "textbook", publisher: "Pearson" },
  { code: "Mosley — RC Design", title: "Reinforced Concrete Design to Eurocode 2 — Mosley, Bungey & Hulse", family: "Textbook", domain: "structural", kind: "textbook", publisher: "Palgrave" },
  { code: "Steel Designers' Manual", title: "Steel Designers' Manual — SCI", family: "Textbook", domain: "structural", kind: "textbook", publisher: "Wiley-Blackwell" },

  // ── Water & Hydraulics ─────────────────────────────────────────────────────
  { code: "FHWA HDS-5", title: "Hydraulic Design of Highway Culverts (HDS No. 5)", family: "Design manuals", domain: "hydraulics", kind: "manual", publisher: "US FHWA", region: "US" },
  { code: "FHWA HEC-22", title: "Urban Drainage Design Manual (HEC-22)", family: "Design manuals", domain: "hydraulics", kind: "manual", publisher: "US FHWA", region: "US" },
  { code: "USDA TR-55", title: "Urban Hydrology for Small Watersheds (Technical Release 55)", family: "Design manuals", domain: "hydraulics", kind: "manual", publisher: "USDA NRCS", region: "US" },
  { code: "BS EN 752", title: "Drain and sewer systems outside buildings — Sewer system management", family: "British Standards", domain: "hydraulics", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "ISO 4359", title: "Flow measurement structures — Rectangular, trapezoidal and U-shaped flumes", family: "ISO", domain: "hydraulics", kind: "standard", publisher: "ISO", region: "International" },
  { code: "Chow — Open-Channel Hydraulics", title: "Open-Channel Hydraulics — Ven Te Chow", family: "Textbook", domain: "hydraulics", kind: "textbook", publisher: "McGraw-Hill" },
  { code: "Chadwick — Hydraulics", title: "Hydraulics in Civil and Environmental Engineering — Chadwick, Morfett & Borthwick", family: "Textbook", domain: "hydraulics", kind: "textbook", publisher: "CRC Press" },
  { code: "Chow — Applied Hydrology", title: "Applied Hydrology — Chow, Maidment & Mays", family: "Textbook", domain: "hydraulics", kind: "textbook", publisher: "McGraw-Hill" },
  { code: "White — Fluid Mechanics", title: "Fluid Mechanics — Frank M. White", family: "Textbook", domain: "hydraulics", kind: "textbook", publisher: "McGraw-Hill" },

  // ── Transportation ──────────────────────────────────────────────────────
  { code: "AASHTO Pavement 1993", title: "Guide for Design of Pavement Structures", family: "AASHTO", domain: "transportation", kind: "guide", publisher: "AASHTO", region: "US", year: 1993 },
  { code: "AASHTO Green Book", title: "A Policy on Geometric Design of Highways and Streets (the Green Book)", family: "AASHTO", domain: "transportation", kind: "guide", publisher: "AASHTO", region: "US" },
  { code: "AASHTO M323", title: "Superpave Volumetric Mix Design", family: "AASHTO", domain: "transportation", kind: "standard", publisher: "AASHTO", region: "US" },
  { code: "HCM", title: "Highway Capacity Manual", family: "Design manuals", domain: "transportation", kind: "manual", publisher: "Transportation Research Board", region: "US" },
  { code: "Asphalt Institute MS-2", title: "Asphalt Mix Design Methods (MS-2)", family: "Design manuals", domain: "transportation", kind: "manual", publisher: "Asphalt Institute", region: "US" },
  { code: "ASTM D6433", title: "Standard practice for roads and parking lots pavement condition index (PCI) surveys", family: "ASTM", domain: "transportation", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ICAO Annex 14", title: "Aerodromes — Aerodrome Design and Operations", family: "ICAO / FAA", domain: "transportation", kind: "standard", publisher: "ICAO", region: "International" },
  { code: "FAA AC 150/5300-13", title: "Airport Design", family: "ICAO / FAA", domain: "transportation", kind: "guide", publisher: "US FAA", region: "US" },
  { code: "Mannering — Highway Engineering", title: "Principles of Highway Engineering and Traffic Analysis — Mannering & Washburn", family: "Textbook", domain: "transportation", kind: "textbook", publisher: "Wiley" },
  { code: "Roess — Traffic Engineering", title: "Traffic Engineering — Roess, Prassas & McShane", family: "Textbook", domain: "transportation", kind: "textbook", publisher: "Pearson" },

  // ── Materials ─────────────────────────────────────────────────────────────
  { code: "BS EN 206", title: "Concrete — Specification, performance, production and conformity", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS 8500-1", title: "Concrete — Complementary British Standard to BS EN 206 (specifying)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS EN 12350-2", title: "Testing fresh concrete — Slump test", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN 12390-3", title: "Testing hardened concrete — Compressive strength of test specimens", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN 12390-5", title: "Testing hardened concrete — Flexural strength of test specimens", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN 12390-6", title: "Testing hardened concrete — Tensile splitting strength of test specimens", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "ASTM C39", title: "Standard test method for compressive strength of cylindrical concrete specimens", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C78", title: "Standard test method for flexural strength of concrete (third-point loading)", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C496", title: "Standard test method for splitting tensile strength of cylindrical concrete specimens", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C805", title: "Standard test method for rebound number of hardened concrete", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C597", title: "Standard test method for pulse velocity through concrete", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C1202", title: "Standard test method for electrical indication of concrete's ability to resist chloride ion penetration", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ACI 211.1", title: "Standard Practice for Selecting Proportions for Normal, Heavyweight, and Mass Concrete", family: "ACI", domain: "materials", kind: "guide", publisher: "American Concrete Institute", region: "US" },
  { code: "BS EN 1097-2", title: "Tests for mechanical and physical properties of aggregates — Resistance to fragmentation (Los Angeles)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS 812-110", title: "Testing aggregates — Method for determination of aggregate crushing value (ACV)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 812-112", title: "Testing aggregates — Method for determination of aggregate impact value (AIV)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "ASTM C127", title: "Standard test method for relative density and absorption of coarse aggregate", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "BS EN 1426", title: "Bitumen and bituminous binders — Determination of needle penetration", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN 1427", title: "Bitumen and bituminous binders — Determination of softening point (ring and ball)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN ISO 6892-1", title: "Metallic materials — Tensile testing at room temperature", family: "ISO", domain: "materials", kind: "standard", publisher: "ISO", region: "International" },
  { code: "BS EN 772-1", title: "Methods of test for masonry units — Determination of compressive strength", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "Neville — Properties of Concrete", title: "Properties of Concrete — A. M. Neville", family: "Textbook", domain: "materials", kind: "textbook", publisher: "Pearson" },

  // ── Surveying & Geomatics ────────────────────────────────────────────────
  { code: "BS EN ISO 17123-1", title: "Optics and optical instruments — Field procedures for testing geodetic and surveying instruments", family: "ISO", domain: "surveying", kind: "standard", publisher: "ISO", region: "International" },
  { code: "Uren — Surveying for Engineers", title: "Surveying for Engineers — Uren & Price", family: "Textbook", domain: "surveying", kind: "textbook", publisher: "Palgrave" },
  { code: "Schofield — Engineering Surveying", title: "Engineering Surveying — Schofield & Breach", family: "Textbook", domain: "surveying", kind: "textbook", publisher: "CRC Press" },
  { code: "Ghilani — Elementary Surveying", title: "Elementary Surveying: An Introduction to Geomatics — Ghilani & Wolf", family: "Textbook", domain: "surveying", kind: "textbook", publisher: "Pearson" },
  { code: "RICS Measured Surveys", title: "Measured Surveys of Land, Buildings and Utilities (guidance note)", family: "Design manuals", domain: "surveying", kind: "guide", publisher: "RICS", region: "UK" },

  // ── Environmental ─────────────────────────────────────────────────────────
  { code: "Metcalf & Eddy — Wastewater", title: "Wastewater Engineering: Treatment and Resource Recovery — Metcalf & Eddy", family: "Textbook", domain: "environmental", kind: "textbook", publisher: "McGraw-Hill" },
  { code: "Davis — Environmental Engineering", title: "Introduction to Environmental Engineering — Davis & Cornwell", family: "Textbook", domain: "environmental", kind: "textbook", publisher: "McGraw-Hill" },
  { code: "Crittenden — Water Treatment", title: "MWH's Water Treatment: Principles and Design — Crittenden et al.", family: "Textbook", domain: "environmental", kind: "textbook", publisher: "Wiley" },
  { code: "WHO Drinking-water Guidelines", title: "Guidelines for Drinking-water Quality", family: "Design manuals", domain: "environmental", kind: "guide", publisher: "World Health Organization", region: "International" },
  { code: "Ten States Standards", title: "Recommended Standards for Water Works (Ten States Standards)", family: "Design manuals", domain: "environmental", kind: "manual", publisher: "GLUMRB", region: "US" },
  { code: "ISO 9613-2", title: "Acoustics — Attenuation of sound during propagation outdoors — General method of calculation", family: "ISO", domain: "environmental", kind: "standard", publisher: "ISO", region: "International" },

  // ── OmniCiv manuals (tied to the live compute modules) ─────────────────────
  { code: "OMNICIV-GEO-01", title: "Mohr–Coulomb effective-stress strength (reference notes)", family: "OmniCiv manuals", domain: "geotechnical", kind: "manual", publisher: "OmniCiv", region: "global", year: 2025 },
  { code: "OMNICIV-STR-01", title: "Statics of simply supported beams (reference notes)", family: "OmniCiv manuals", domain: "structural", kind: "manual", publisher: "OmniCiv", region: "global", year: 2025 },
];
