import "server-only";

import { getDbContext } from "@/lib/db/context";
import { slugify } from "@/lib/knowledge-slug";

/**
 * Follow-up citations as links, not plain text.
 *
 * The orchestrator returns follow-up citations as plain strings from the
 * worked steps ("BS 8110-1:1997, §3.4.4"), and the bubble rendered them
 * as "Sources: ..." text — no way to open the full clause (live failure
 * 2026-12-04: the explain answer's only pointer was plain text). This
 * resolves each citation to its Knowledge page through the standards
 * catalogue — the existing knowledge-slug pattern (code → slug →
 * /knowledge/<slug>), the same one the standards answers already use.
 *
 * Honest links only: a citation whose code is not catalogued gets
 * href null and renders as plain text, never a link to a page that does
 * not exist (an "EC2" citation has no "ec2" page — the catalogue holds
 * "BS EN 1992-1-1"). A database failure also degrades to plain text:
 * the follow-up answer must never fail because its links could not be
 * resolved.
 */

export type FollowUpCitation = {
  text: string;
  href: string | null;
};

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

/** Resolve each citation string to its Knowledge page, or href null
 *  when the code is not catalogued. Never throws. */
export async function resolveCitationHrefs(
  citations: string[],
): Promise<FollowUpCitation[]> {
  if (citations.length === 0) return [];
  let rows: { code: string; slug: string | null }[] = [];
  try {
    const { db } = await getDbContext();
    const { data } = await db.from("standards").select("code,slug");
    rows = (data ?? []).filter(
      (r): r is { code: string; slug: string | null } =>
        typeof r.code === "string",
    );
  } catch {
    rows = [];
  }
  return citations.map((text) => {
    const code = extractCitationCode(text);
    if (!code) return { text, href: null };
    const row = rows.find((r) => citationCodeMatches(code, r.code));
    if (!row) return { text, href: null };
    const slug = row.slug ?? slugify(row.code);
    return { text, href: `/knowledge/${slug}` };
  });
}
