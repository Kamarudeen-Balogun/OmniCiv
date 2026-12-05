/**
 * Smoke for the Phase 2 table-link matcher.
 *
 * Exercises the pure matcher in src/lib/orchestrator/table-links.ts plus
 * splitRichText's table segments — no DB, no network. Run from apps/web:
 *   npx tsx --tsconfig ./tsconfig.json scripts/smoke-table-links.mts
 * (tsx resolves the `@/` alias; plain node does not.)
 */
import {
  registryCoverage,
  splitTableMentions,
  standardKeyFromProvenance,
} from "../src/lib/orchestrator/table-links.ts";
import { splitRichText } from "../src/lib/orchestrator/rich-text.ts";
import { getTable } from "../src/lib/data/tables.ts";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = Object.is(actual, expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

function linked(text: string, standardCode?: string | null): (string | undefined)[] {
  return splitTableMentions(text, standardCode).map((m) => m.table);
}

// Registry: every table page yields at least one key.
const cov = registryCoverage();
check("registry total", cov.total, 62);
check("registry covered", cov.covered, 62);
check("registry missing", cov.missing.join(","), "");

// Qualified mentions link anywhere, with no other context.
check("qualified BS 3.25", linked("BS 8110-1 Table 3.25")[0], "bs8110-table-3-25");
check("qualified ACI 22.5.5.1", linked("ACI 318 Table 22.5.5.1")[0], "aci-table-22-5-5-1");
check("qualified BS 4449 Table 7", linked("BS 4449 Table 7")[0], "bar-areas");
check("qualified EC2 4.4N", linked("EC2 Table 4.4N")[0], "ec2-table-4-4n");
check("qualified BS Fig 3.2", linked("BS 8110-1 Figure 3.2")[0], "bs8110-fire-resistance");

// Bare mentions link only with the right code context.
check(
  "bare 3.25 + BS context",
  linked("Table 3.25", "BS 8110-1:1997, §3.11")[0],
  "bs8110-table-3-25",
);
check(
  "bare 22.6.5.2 + ACI context",
  linked("Table 22.6.5.2", "ACI 318-19, §22.6")[0],
  "aci-table-22-6-5-2",
);
check(
  "bare 3.4 + BS context",
  linked("Table 3.4", "BS 8110-1:1997, §3.3.6")[0],
  "bs8110-fire-resistance",
);
check(
  "bare 4.4N + EC2 context",
  linked("Table 4.4N", "BS EN 1992-1-1:2004, §4.4")[0],
  "ec2-table-4-4n",
);
check("bare 3.25, no context", linked("Table 3.25")[0], undefined);

// Never a wrong link.
check("Table 7 + BS context (not BS 4449)", linked("Table 7", "BS 8110-1:1997")[0], undefined);
check("BS 5950 Table 11 (pass 2)", linked("BS 5950 Table 11")[0], "bs5950-table-11");
check("Table 3.99 (does not exist)", linked("Table 3.99", "BS 8110-1:1997")[0], undefined);

// Pass 2 — qualified mentions link anywhere.
check("qualified EC3 6.1", linked("EC3 Table 6.1")[0], "ec3-table-6-1");
check("qualified EC3 NA.1", linked("EN 1993-1-1 Table NA.1")[0], "ec3-table-na-1");
check("qualified AISC J3.2", linked("AISC 360 Table J3.2")[0], "aisc-table-j3-2");
check("qualified AISC C-A-7.1", linked("AISC Table C-A-7.1")[0], "aisc-table-c-a-7-1");
check("qualified AISC B4.1b", linked("AISC Table B4.1b")[0], "aisc-table-b4-1b");
check("qualified ASCE 11.4-1", linked("ASCE 7 Table 11.4-1")[0], "asce7-table-11-4-1");
check("qualified ASCE 11.4-2 distinct", linked("ASCE 7 Table 11.4-2")[0], "asce7-table-11-4-2");
check("qualified ASCE 12.8-1", linked("ASCE 7-10 Table 12.8-1")[0], "asce7-table-12-8-1");
check("qualified EN 1991 7.1", linked("EN 1991-1-4 Table 7.1")[0], "en1991-table-7-1");
check("qualified EN 1998 3.2", linked("EN 1998-1 Table 3.2")[0], "en1998-table-3-2");
check("qualified EN 1990 A1.1", linked("BS EN 1990 Table A1.1")[0], "en1990-table-a1-1");
check("qualified AASHTO 3-7", linked("AASHTO Table 3-7")[0], "aashto-table-3-7");
check("qualified IStructE 5.3", linked("IStructE Table 5.3")[0], "istructe-table-5-3");
check("qualified BS 3.12", linked("BS 8110-1 Table 3.12")[0], "bs8110-table-3-12");
check("qualified ACI 6.5.2", linked("ACI 318 Table 6.5.2")[0], "aci-table-6-5-2");
check("qualified BS Fig 2.1", linked("BS 8110-1 Figure 2.1")[0], "bs8110-fig-2-1");

// Pass 2 — bare mentions link only with the right code context.
check(
  "bare 11.4-1 + ASCE context",
  linked("Table 11.4-1", "ASCE 7-10, §11.4")[0],
  "asce7-table-11-4-1",
);
check(
  "bare 3.3 + EC3 context",
  linked("Table 3.3", "EN 1993-1-1:2005, §5.5")[0],
  "ec3-table-3-3",
);
check(
  "bare 3.3 + BS context (not EC3)",
  linked("Table 3.3", "BS 8110-1:1997, §3.3")[0],
  "bs8110-table-3-3",
);
check(
  "bare 3.4 + EC3 context (not BS fire)",
  linked("Table 3.4", "EN 1993-1-8:2005, §3.6")[0],
  "ec3-table-3-4",
);
check(
  "bare Fig 3.3 + BS context",
  linked("Figure 3.3", "BS 8110-1:1997, §3.4.4")[0],
  "bs8110-fig-3-3",
);
check(
  "bare 6.1 + EC3 context",
  linked("Table 6.1", "EN 1993-1-1:2005, §6.3")[0],
  "ec3-table-6-1",
);
check("bare 11.4-1 + BS context (wrong code)", linked("Table 11.4-1", "BS 8110-1:1997")[0], undefined);
check("bare 3.3, no context", linked("Table 3.3")[0], undefined);

// Pass 2 — provenance normalisation.
check("prov BS 5950", standardKeyFromProvenance("BS 5950-1:2000, §4.7"), "bs5950");
check("prov EC3", standardKeyFromProvenance("EN 1993-1-1:2005, §6.3"), "ec3");
check("prov AISC", standardKeyFromProvenance("AISC 360-16, Table J3.2"), "aisc");
check("prov ASCE", standardKeyFromProvenance("ASCE 7-10, §11.4"), "asce7");
check("prov EN 1991", standardKeyFromProvenance("EN 1991-1-4:2005, §4.2"), "en1991");
check("prov EN 1998", standardKeyFromProvenance("EN 1998-1:2004, §3.2"), "en1998");
check("prov EN 1990", standardKeyFromProvenance("BS EN 1990:2002, Table A1.1"), "en1990");
check("prov AASHTO", standardKeyFromProvenance("AASHTO Green Book, Table 3-7"), "aashto");
check("prov IStructE", standardKeyFromProvenance("IStructE Manual, Table 5.3"), "istructe");

// Provenance normalisation.
check("prov BS 8110", standardKeyFromProvenance("BS 8110-1:1997, §3.11"), "bs8110");
check("prov EC2", standardKeyFromProvenance("BS EN 1992-1-1:2004, §6.1"), "ec2");
check("prov ACI", standardKeyFromProvenance("ACI 318-19, §22.6"), "aci318");
check("prov textbook", standardKeyFromProvenance("Ghilani — Elementary Surveying"), undefined);

// splitRichText: table segments ride alongside bold/clause segments.
const segs = splitRichText(
  "Design concrete shear stress (BS 8110-1 Table 3.8), §3.4.5.4",
  "BS 8110-1:1997, §3.4.5",
);
check(
  "richText table segment",
  segs.find((s) => s.table)?.table,
  "bs8110-table-3-8",
);
check("richText clause segment", segs.some((s) => s.clause && s.text.includes("§3.4.5.4")), true);
const boldSegs = splitRichText("**BS 8110-1 Table 3.25** governs", "BS 8110-1:1997");
check("richText bold table segment", boldSegs.find((s) => s.table)?.bold, true);

// Spot-check a computed grid value: ACI 22.5.5.1, rho 0.01, f'c 28 MPa.
const aci = getTable("aci-table-22-5-5-1");
const row = aci?.grids[0].rows.find((r) => r[0] === 0.01);
check("ACI 22.5.5.1 grid rho=0.01 f'c=28", row?.[2], "0.75");

if (failures > 0) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log("table-links smoke: all PASS");
