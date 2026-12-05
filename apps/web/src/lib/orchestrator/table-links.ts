/**
 * Table links — Phase 2 clickable tables.
 *
 * Pure matcher (no React): finds table/figure mentions in engine step text,
 * lesson prose and chat answers and resolves them to a structured table
 * page — or leaves the mention as plain text when there is no page for it.
 * Never a wrong link: an unmatched mention stays plain text.
 *
 * Two kinds of mention:
 *  - Qualified: "BS 8110-1 Table 3.25", "ACI 318 Table 22.5.5.1",
 *    "BS 8110-1 Figure 3.2" — the standard is in the mention, so it links
 *    anywhere, with no other context.
 *  - Bare: "Table 3.25" — links only when the caller supplies the code
 *    context (the calculation's provenance.standard), so "Table 3.4" in a
 *    BS 8110 calculation goes to the BS 8110 fire table and never to some
 *    other code's Table 3.4.
 *
 * The registry is derived from lib/data/tables.ts: each page's `table`
 * string ("Table 3.25", "Table 3.4 + Figure 3.2") is parsed for its
 * table/figure numbers, keyed by the page's standardKey. A smoke test
 * (smoke/table-links-smoke.mts) asserts every page yields at least one
 * registry key, so a page added without a parseable number is caught.
 */
import { TABLES, type TablePage } from "@/lib/data/tables";

export type TableStandardKey = TablePage["standardKey"];

export type TableMention = {
  text: string;
  /** Table page slug, or undefined when the mention has no page. */
  table?: string;
};

/** "BS 8110-1:1997, §3.11" → "bs8110"; "BS EN 1992-1-1:2004, §6.1" → "ec2". */
export function standardKeyFromProvenance(
  standard: string | null | undefined,
): TableStandardKey | undefined {
  if (!standard) return undefined;
  if (/4449/.test(standard)) return "bs4449";
  if (/8110/.test(standard)) return "bs8110";
  if (/1992-1-1|^EC2\b/i.test(standard)) return "ec2";
  if (/318/.test(standard)) return "aci318";
  if (/5950/.test(standard)) return undefined; // no BS 5950 tables yet (pass 2)
  if (/1993/.test(standard) || /\bEC3\b/i.test(standard)) return undefined; // pass 2
  return undefined;
}

function standardKeyFromMention(mention: string): TableStandardKey | undefined {
  if (/4449/.test(mention)) return "bs4449";
  if (/8110/.test(mention)) return "bs8110";
  if (/1992-1-1|\bEC2\b/i.test(mention)) return "ec2";
  if (/318/.test(mention)) return "aci318";
  if (/5950/.test(mention)) return undefined;
  if (/1993|\bEC3\b/i.test(mention)) return undefined;
  return undefined;
}

const TABLE_NUM_RE = /Table\s+(\d+(?:\.\d+)*[A-Z]?)/g;
const FIGURE_NUM_RE = /Figure\s+(\d+(?:\.\d+)*)/g;

const tableRegistry = new Map<string, string>();
const figureRegistry = new Map<string, string>();

for (const page of TABLES) {
  for (const m of page.table.matchAll(TABLE_NUM_RE)) {
    tableRegistry.set(`${page.standardKey}:${m[1]}`, page.slug);
  }
  for (const m of page.table.matchAll(FIGURE_NUM_RE)) {
    figureRegistry.set(`${page.standardKey}:fig:${m[1]}`, page.slug);
  }
}

/** Every table page must yield at least one registry key. */
export function registryCoverage(): { total: number; covered: number; missing: string[] } {
  const missing: string[] = [];
  for (const page of TABLES) {
    const hasTable = [...page.table.matchAll(TABLE_NUM_RE)].some((m) =>
      tableRegistry.has(`${page.standardKey}:${m[1]}`),
    );
    const hasFigure = [...page.table.matchAll(FIGURE_NUM_RE)].some((m) =>
      figureRegistry.has(`${page.standardKey}:fig:${m[1]}`),
    );
    if (!hasTable && !hasFigure) missing.push(page.slug);
  }
  return { total: TABLES.length, covered: TABLES.length - missing.length, missing };
}

export function resolveTable(
  standardKey: TableStandardKey | undefined,
  tableNo: string,
): string | undefined {
  if (!standardKey) return undefined;
  return tableRegistry.get(`${standardKey}:${tableNo}`);
}

export function resolveFigure(
  standardKey: TableStandardKey | undefined,
  figNo: string,
): string | undefined {
  if (!standardKey) return undefined;
  return figureRegistry.get(`${standardKey}:fig:${figNo}`);
}

/**
 * Split text into plain pieces and table/figure mentions. A mention whose
 * (standard, number) has a page carries `table` = the page slug; every
 * other piece — including mentions with no page — carries no `table` and
 * renders as plain text.
 *
 * `standardCode` is the calculation's provenance.standard string (or a
 * TableStandardKey); it resolves bare "Table N" mentions. Without it,
 * only qualified mentions link.
 */
export function splitTableMentions(
  text: string,
  standardCode?: string | TableStandardKey | null,
): TableMention[] {
  const contextKey =
    standardCode === "bs8110" ||
    standardCode === "bs4449" ||
    standardCode === "ec2" ||
    standardCode === "aci318"
      ? standardCode
      : standardKeyFromProvenance(standardCode ?? undefined);
  const re =
    /((?:BS\s*8110(?:-1)?(?::\d{4})?|BS\s*4449(?::\d{4})?|BS\s*EN\s*1992-1-1(?::\d{4})?|EC2|ACI\s*318(?:-19)?|BS\s*5950(?:-1)?|EN\s*1993-1-1|EC3)\s*,?\s+Tables?\s+\d+(?:\.\d+)*[A-Z]?|(?:BS\s*8110(?:-1)?(?::\d{4})?|BS\s*EN\s*1992-1-1(?::\d{4})?|EC2|ACI\s*318(?:-19)?)\s*,?\s+(?:Figure|Fig\.)\s+\d+(?:\.\d+)*|Tables?\s+\d+(?:\.\d+)*[A-Z]?|(?:Figure|Fig\.)\s+\d+(?:\.\d+)*)/g;
  const out: TableMention[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const mention = m[0];
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at) });
    let slug: string | undefined;
    const tableNo = /Tables?\s+(\d+(?:\.\d+)*[A-Z]?)/.exec(mention)?.[1];
    const figNo = /(?:Figure|Fig\.)\s+(\d+(?:\.\d+)*)/.exec(mention)?.[1];
    if (tableNo) {
      const key = standardKeyFromMention(mention) ?? contextKey;
      slug = resolveTable(key, tableNo);
    } else if (figNo) {
      const key = standardKeyFromMention(mention) ?? contextKey;
      slug = resolveFigure(key, figNo);
    }
    out.push(slug ? { text: mention, table: slug } : { text: mention });
    last = at + mention.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.filter((p) => p.text.length > 0);
}
