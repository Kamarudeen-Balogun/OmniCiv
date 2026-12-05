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
check("registry total", cov.total, 22);
check("registry covered", cov.covered, 22);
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
check("BS 5950 Table 11 (not built yet)", linked("BS 5950 Table 11")[0], undefined);
check("Table 3.99 (does not exist)", linked("Table 3.99", "BS 8110-1:1997")[0], undefined);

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
