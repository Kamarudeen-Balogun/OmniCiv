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
  "Nigerian Standards",
  "ASTM",
  "AASHTO",
  "ACI",
  "AISC",
  "ASCE",
  "ISO",
  "ICAO / FAA",
  "Design manuals",
  "Contracts & regulation",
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
  { code: "BS 8004", title: "Code of practice for foundations", family: "British Standards", domain: "geotechnical", kind: "code", publisher: "BSI", region: "UK", year: 2015, note: "Non-contradictory complementary information for use with BS EN 1997." },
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
  { code: "BS 8110-1", title: "Structural use of concrete — Part 1: Code of practice for design and construction", family: "British Standards", domain: "structural", kind: "code", publisher: "BSI", region: "UK", year: 1997, note: "Withdrawn in the UK (superseded by BS EN 1992); catalogued because it remains the working concrete code in Nigerian practice." },
  { code: "BS 8110-2", title: "Structural use of concrete — Part 2: Code of practice for special circumstances", family: "British Standards", domain: "structural", kind: "code", publisher: "BSI", region: "UK", year: 1985, note: "Withdrawn in the UK (superseded by BS EN 1992); catalogued because it remains the working concrete code in Nigerian practice." },
  { code: "BS 8110-3", title: "Structural use of concrete — Part 3: Design charts for singly reinforced beams, doubly reinforced beams and rectangular columns", family: "British Standards", domain: "structural", kind: "code", publisher: "BSI", region: "UK", year: 1985, note: "Withdrawn in the UK (superseded by BS EN 1992); catalogued because it remains the working concrete code in Nigerian practice." },
  { code: "BS 8666", title: "Scheduling, dimensioning, bending and cutting of steel reinforcement for concrete", family: "British Standards", domain: "structural", kind: "standard", publisher: "BSI", region: "UK", year: 2020, note: "The scheduling standard behind a bar bending schedule — shape codes, bending dimensions and cutting lengths." },
  { code: "BS 5950-1", title: "Structural use of steelwork in building — Part 1: Code of practice for design — Rolled and welded sections", family: "British Standards", domain: "structural", kind: "code", publisher: "BSI", region: "UK", year: 2000, note: "Withdrawn in the UK (superseded by BS EN 1993); catalogued because it remains the working steel code in Nigerian practice." },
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
  { code: "Gere & Goodno — Mechanics of Materials", title: "Mechanics of Materials — J. M. Gere & B. J. Goodno", family: "Textbook", domain: "structural", kind: "textbook", publisher: "Cengage" },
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
  { code: "BS EN 12697-34", title: "Bituminous mixtures — Test methods — Part 34: Marshall test", family: "British Standards", domain: "transportation", kind: "standard", publisher: "BSI", region: "EU/UK", year: 2020 },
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
  { code: "BS EN 1097-6", title: "Tests for mechanical and physical properties of aggregates — Determination of particle density and water absorption", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK", year: 2022 },
  { code: "BS 812-110", title: "Testing aggregates — Method for determination of aggregate crushing value (ACV)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "BS 812-112", title: "Testing aggregates — Method for determination of aggregate impact value (AIV)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "UK" },
  { code: "ASTM D4791", title: "Standard test method for flat particles, elongated particles, or flat and elongated particles in coarse aggregate", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "ASTM C127", title: "Standard test method for relative density and absorption of coarse aggregate", family: "ASTM", domain: "materials", kind: "standard", publisher: "ASTM International", region: "US" },
  { code: "BS EN 1426", title: "Bitumen and bituminous binders — Determination of needle penetration", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN 1427", title: "Bitumen and bituminous binders — Determination of softening point (ring and ball)", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "BS EN ISO 6892-1", title: "Metallic materials — Tensile testing at room temperature", family: "ISO", domain: "materials", kind: "standard", publisher: "ISO", region: "International" },
  { code: "BS EN 772-1", title: "Methods of test for masonry units — Determination of compressive strength", family: "British Standards", domain: "materials", kind: "standard", publisher: "BSI", region: "EU/UK" },
  { code: "NIS 87", title: "Specification for sandcrete blocks", family: "Nigerian Standards", domain: "materials", kind: "standard", publisher: "Standards Organisation of Nigeria", region: "Nigeria", note: "Minimum compressive strength 2.5 N/mm² (non-load-bearing) and 3.45 N/mm² (load-bearing); maximum water absorption 12%." },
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
  { code: "USEPA SWTR", title: "Surface Water Treatment Rules — CT tables for Giardia and virus inactivation", family: "US federal", domain: "environmental", kind: "standard", publisher: "U.S. Environmental Protection Agency", region: "US" },
  { code: "ISO 9613-2", title: "Acoustics — Attenuation of sound during propagation outdoors — General method of calculation", family: "ISO", domain: "environmental", kind: "standard", publisher: "ISO", region: "International" },

  // ── Quantities, contracts & practice ────────────────────────────────────
  { code: "CESMM4", title: "Civil Engineering Standard Method of Measurement", family: "Design manuals", domain: "general", kind: "manual", publisher: "ICE Publishing", region: "UK", year: 2012, note: "Fourth edition — the rules for measuring civil engineering work into a bill of quantities (26 work classes, A–Z)." },
  { code: "FIDIC Red Book", title: "Conditions of Contract for Construction (Red Book)", family: "Contracts & regulation", domain: "general", kind: "guide", publisher: "FIDIC", region: "International", year: 2017, note: "Second edition (2017) — the standard form for construction where the employer provides the design." },
  { code: "NEC4 ECC", title: "Engineering and Construction Contract (NEC4 ECC)", family: "Contracts & regulation", domain: "general", kind: "guide", publisher: "Institution of Civil Engineers", region: "UK", year: 2017, note: "Fourth edition of the NEC suite — the collaborative standard form for procuring construction work." },
  { code: "CDM Regulations 2015", title: "Construction (Design and Management) Regulations 2015", family: "Contracts & regulation", domain: "general", kind: "standard", publisher: "Health and Safety Executive", region: "UK", year: 2015, note: "UK statutory instrument (SI 2015/51) — the health-and-safety duties for every construction project; the full text is freely available on legislation.gov.uk." },
  { code: "ICE Code of Professional Conduct", title: "Code of Professional Conduct", family: "Contracts & regulation", domain: "general", kind: "guide", publisher: "Institution of Civil Engineers", region: "UK", note: "The rules of professional conduct and ethical behaviour for members of the Institution of Civil Engineers." },

  // ── OmniCiv manuals (tied to the live compute modules) ─────────────────────
  { code: "OMNICIV-GEO-01", title: "Mohr–Coulomb effective-stress strength (reference notes)", family: "OmniCiv manuals", domain: "geotechnical", kind: "manual", publisher: "OmniCiv", region: "global", year: 2025 },
  { code: "OMNICIV-STR-01", title: "Statics of simply supported beams (reference notes)", family: "OmniCiv manuals", domain: "structural", kind: "manual", publisher: "OmniCiv", region: "global", year: 2025 },

  // ── Mathematics (cross-cutting: the engineering-maths course) ─────────────
  { code: "Stewart — Calculus", title: "Calculus — James Stewart", family: "Textbook", domain: "general", kind: "textbook", publisher: "Cengage" },
  { code: "Kreyszig — Advanced Engineering Mathematics", title: "Advanced Engineering Mathematics — Erwin Kreyszig", family: "Textbook", domain: "general", kind: "textbook", publisher: "Wiley" },
];

// ── "Where to find it" resolver ──────────────────────────────────────────────
// Real, non-fabricated external links for a reference. We deliberately do NOT
// hand-build deep publisher URLs (they rot and 404); instead every reference
// gets a WorldCat locator — a guaranteed-real universal "find a copy in a
// library" search by code (standards) or title (textbooks) — plus the issuer's
// stable official domain when we know it. Genuinely free documents (public-
// domain U.S. federal publications, WHO guidelines) are flagged as free, and a
// curated `sourceUrl` (from standards.source_url) always wins as the primary
// link when an exact free/hosted document is known. Nothing here invents text
// or pretends to host a copyrighted document.

export type SourceAccess = "free" | "paid" | "internal";

export type SourceLink = {
  label: string;
  url: string;
  kind: "primary" | "worldcat" | "publisher";
};

export type SourceGuide = {
  access: SourceAccess;
  note: string; // honest one-liner on how to obtain the document
  links: SourceLink[]; // ordered — links[0] is the primary call-to-action
};

// Official, stable landing domains for the issuers in this library. Roots only
// (not deep links) so they don't rot. Publishers we can't map to a stable root
// (e.g. GLUMRB) are simply omitted — WorldCat still locates them.
const PUBLISHER_SITES: Record<string, string> = {
  "CEN / BSI": "https://www.bsigroup.com",
  BSI: "https://www.bsigroup.com",
  ISO: "https://www.iso.org",
  "ASTM International": "https://www.astm.org",
  "American Concrete Institute": "https://www.concrete.org",
  "American Institute of Steel Construction": "https://www.aisc.org",
  ASCE: "https://www.asce.org",
  AASHTO: "https://www.transportation.org",
  "US FHWA": "https://highways.dot.gov",
  "USDA NRCS": "https://www.nrcs.usda.gov",
  "Transportation Research Board": "https://www.trb.org",
  "Asphalt Institute": "https://www.asphaltinstitute.org",
  ICAO: "https://www.icao.int",
  "US FAA": "https://www.faa.gov",
  "World Health Organization": "https://www.who.int",
  "U.S. Environmental Protection Agency": "https://www.epa.gov",
  RICS: "https://www.rics.org",
  "ICE Publishing": "https://www.ice.org.uk",
  "Institution of Civil Engineers": "https://www.ice.org.uk",
  FIDIC: "https://www.fidic.org",
  "Health and Safety Executive": "https://www.hse.gov.uk",
  "CRC Press": "https://www.routledge.com",
  Cengage: "https://www.cengage.com",
  Wiley: "https://www.wiley.com",
  "Wiley-Blackwell": "https://www.wiley.com",
  Pearson: "https://www.pearson.com",
  "McGraw-Hill": "https://www.mheducation.com",
};

// Short display names for button labels.
const PUBLISHER_SHORT: Record<string, string> = {
  "CEN / BSI": "BSI",
  "ASTM International": "ASTM",
  "American Concrete Institute": "ACI",
  "American Institute of Steel Construction": "AISC",
  "Transportation Research Board": "TRB",
  "World Health Organization": "WHO",
  "U.S. Environmental Protection Agency": "EPA",
  "US FHWA": "FHWA",
  "US FAA": "FAA",
  "Institution of Civil Engineers": "ICE",
  "ICE Publishing": "ICE",
  "Health and Safety Executive": "HSE",
};

// Publishers whose documents are genuinely free to download in full.
const FREE_PUBLISHERS = new Set(["US FHWA", "USDA NRCS", "US FAA", "World Health Organization", "U.S. Environmental Protection Agency"]);

function shortPublisher(publisher?: string): string {
  if (!publisher) return "the publisher";
  return PUBLISHER_SHORT[publisher] ?? publisher;
}

export function referenceSourceLinks(ref: {
  code: string;
  title?: string | null;
  kind?: ReferenceKind;
  publisher?: string | null;
  sourceUrl?: string | null;
}): SourceGuide {
  const kind = ref.kind ?? "standard";
  const kindLabel = REFERENCE_KINDS[kind];
  const publisher = ref.publisher ?? undefined;
  const shortPub = shortPublisher(publisher);

  // OmniCiv's own reference notes are hosted here — nothing external to fetch.
  if (publisher === "OmniCiv") {
    return {
      access: "internal",
      note: "OmniCiv reference notes — the method, its formulas and every citation are hosted here on OmniCiv (see the sections below).",
      links: [],
    };
  }

  // Universal library locator. Standards/codes are most precisely found by code;
  // textbooks by title.
  const query = kind === "textbook" ? ref.title || ref.code : ref.code;
  const worldcatUrl = `https://search.worldcat.org/search?q=${encodeURIComponent(query)}`;
  const publisherSite = publisher ? PUBLISHER_SITES[publisher] : undefined;
  const isFree = publisher ? FREE_PUBLISHERS.has(publisher) : false;

  let note: string;
  if (isFree) {
    note =
      publisher === "World Health Organization"
        ? "Published free by the World Health Organization — download the full document from WHO."
        : `Public-domain U.S. federal publication — free to download in full from ${shortPub}.`;
  } else if (kind === "textbook") {
    note = `Published textbook — available from ${shortPub}, or find a copy through a library.`;
  } else {
    note = `Copyrighted ${kindLabel.toLowerCase()} — purchase from ${shortPub}, or consult a copy through a library. OmniCiv cites it but does not reproduce its text.`;
  }

  const links: SourceLink[] = [];
  // Primary call-to-action.
  if (ref.sourceUrl) {
    links.push({ label: "Read the document", url: ref.sourceUrl, kind: "primary" });
  } else if (isFree && publisherSite) {
    links.push({ label: `Download from ${shortPub}`, url: publisherSite, kind: "primary" });
  } else {
    links.push({ label: "Find a copy (WorldCat)", url: worldcatUrl, kind: "primary" });
  }
  // Secondary locators (dedup against whatever became primary).
  if (!links.some((l) => l.url === worldcatUrl)) {
    links.push({ label: "Find in a library (WorldCat)", url: worldcatUrl, kind: "worldcat" });
  }
  if (publisherSite && !links.some((l) => l.url === publisherSite)) {
    links.push({ label: `Publisher — ${shortPub}`, url: publisherSite, kind: "publisher" });
  }

  return { access: isFree ? "free" : "paid", note, links };
}
