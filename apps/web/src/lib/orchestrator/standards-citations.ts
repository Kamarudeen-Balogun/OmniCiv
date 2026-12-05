import { slugify } from "@/lib/knowledge-slug";

/**
 * Pure citation helpers — no server imports, so the smoke harness can
 * import them under plain tsx (citation-links.ts is server-only: its
 * getDbContext chain pulls in React's `cache`, which plain Node cannot
 * load). The DB-reading wrappers live in citation-links.ts and call
 * into here.
 */

export type FollowUpCitation = {
  text: string;
  href: string | null;
};

export type StandardsCitationInput = {
  code: string;
  title: string;
  href: string | null;
};

/**
 * A narration citation as stored in a thread: old threads (localStorage
 * + the chat_threads cloud table) hold plain strings, new ones hold the
 * resolved {text, href} from resolveCitationHrefs. The render path
 * accepts both — a plain string degrades to plain text, never a link.
 */
export type NarrationCitation = string | FollowUpCitation;

/** True for a stored narration citation in either the old or the new
 *  shape — anything else (a malformed persisted row) is dropped. */
export function isNarrationCitation(v: unknown): v is NarrationCitation {
  if (typeof v === "string") return true;
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.text === "string" &&
    (r.href === null || typeof r.href === "string")
  );
}

/** Old plain strings → {text, href: null}; resolved citations pass
 *  through unchanged. */
export function normalizeNarrationCitations(
  citations: readonly NarrationCitation[],
): FollowUpCitation[] {
  return citations.map((c) =>
    typeof c === "string" ? { text: c, href: null } : { text: c.text, href: c.href ?? null },
  );
}

// A standard code as a person — or the engine — writes it: BS 8110-1,
// BS EN 1992-1-1, ACI 318, ASTM C39, Eurocode 2. Mirrors rag.py's
// _CODE_RE (case-sensitive on purpose: a case-insensitive "IS" would
// match the English word "is").
const CODE_RE =
  /\b(?:BS(?:\s+EN)?|ACI|ASTM|AASHTO|IS|NIS|SON)\s*\d[\w.\-:]*|\bEurocode\s*\d\b/;
const EUROCODE_RE = /^EUROCODE\s*(\d)$/;

/** The standard code a citation names, or null when it names none. */
export function extractCitationCode(citation: string): string | null {
  const m = CODE_RE.exec(citation);
  if (!m) return null;
  let code = m[0].replace(/\s+/g, " ").trim().toUpperCase();
  const eu = EUROCODE_RE.exec(code);
  if (eu) code = `BS EN 199${eu[1]}`;
  return code;
}

function normCode(code: string): string {
  return code
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/:\d{4}.*$/, "")
    .replace(/[.,;)\]]+$/, "")
    .trim();
}

function codesMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

function stripBsPrefix(code: string): string {
  return code.replace(/^BS\s+/, "");
}

/** True when the extracted code names the catalogued code — prefix
 *  tolerant (BS 8110 matches BS 8110-1, and vice versa), and tolerant
 *  of the "BS " prefix the catalogue carries on Eurocodes ("EN
 *  1992-1-1" names "BS EN 1992-1-1"). */
export function citationCodeMatches(extracted: string, held: string): boolean {
  const a = normCode(extracted);
  const b = normCode(held);
  if (codesMatch(a, b)) return true;
  if (codesMatch(stripBsPrefix(a), b) || codesMatch(a, stripBsPrefix(b))) {
    return true;
  }
  return false;
}

/** True when the href opens a run-analysis form — a destination a
 *  standards answer's Sources must never point at. */
export function isRunAnalysisHref(href: string): boolean {
  return href === "/analyses/new" || href.startsWith("/analyses/new?");
}

/** Point a standards answer's citations at the reference.
 *
 *  A citation naming a catalogued standard resolves to that
 *  standard's Knowledge page (the Table 3.25 page is Phase 2; the
 *  standard's page is the reference until then). A citation naming
 *  no catalogued standard keeps its href — except a run-analysis
 *  link, which loses it and renders as plain text: a standards
 *  answer must never send its reader to a run form (live failure
 *  2026-12-04: Sources linked to /analyses/new run pages).
 */
export function remapStandardsCitations(
  citations: StandardsCitationInput[],
  rows: { code: string; slug: string | null }[],
): StandardsCitationInput[] {
  return citations.map((c) => {
    const code = (c.code || "").trim();
    const row = code
      ? rows.find((r) => citationCodeMatches(code, r.code))
      : undefined;
    if (row) {
      // The slug comes from the MATCHED catalogue row, never from the
      // citation's own code: a "BS 8110" citation names the "BS 8110-1"
      // row, whose page is /knowledge/bs-8110-1, not /knowledge/bs-8110.
      const slug = row.slug ?? slugify(row.code);
      return { ...c, href: `/knowledge/${slug}` };
    }
    if (c.href && isRunAnalysisHref(c.href)) {
      return { ...c, href: null };
    }
    return c;
  });
}
