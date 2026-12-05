import "server-only";

import { getDbContext } from "@/lib/db/context";
import { slugify } from "@/lib/knowledge-slug";
import type { WorkedExample } from "@/lib/compute/types";
import {
  citationCodeMatches,
  extractCitationCode,
  remapStandardsCitations,
  type FollowUpCitation,
  type StandardsCitationInput,
} from "./standards-citations";

export {
  citationCodeMatches,
  extractCitationCode,
  isNarrationCitation,
  isRunAnalysisHref,
  normalizeNarrationCitations,
  remapStandardsCitations,
  type FollowUpCitation,
  type NarrationCitation,
  type StandardsCitationInput,
} from "./standards-citations";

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
 *
 * The pure matching/remap helpers live in ./standards-citations (no
 * server imports) so the smoke harness can import them under plain
 * tsx; this module holds only the DB-reading wrappers.
 */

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

/** Resolve a standards answer's citations to reference pages. Never
 *  throws: a catalogue read failure still strips run-analysis links
 *  (they become plain text) and keeps every other href as-is, so the
 *  answer itself never fails because its links could not be resolved. */
export async function resolveStandardsCitationHrefs(
  citations: StandardsCitationInput[],
): Promise<StandardsCitationInput[]> {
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
  return remapStandardsCitations(citations, rows);
}

/**
 * Attach Knowledge-page hrefs to a worked example's step citations,
 * in place — so a step citing "BS 8110-1:1997, §3.5.3" links to
 * /knowledge/bs-8110-1 in the chat card and in the analysis page's
 * references list. Only distinct citations are resolved (one catalogue
 * read); a citation naming no catalogued standard keeps citationHref
 * null and renders as plain text — never a link to a guessed page.
 * Never throws: a catalogue failure leaves every href null and the
 * solve itself is unaffected.
 */
export async function attachCitationHrefs(example: WorkedExample): Promise<void> {
  const distinct = [
    ...new Set(
      example.steps
        .map((s) => s.citation?.trim())
        .filter((c): c is string => !!c),
    ),
  ];
  if (distinct.length === 0) return;
  const resolved = await resolveCitationHrefs(distinct);
  const byText = new Map(resolved.map((r) => [r.text, r.href]));
  for (const step of example.steps) {
    const key = step.citation?.trim();
    if (!key) continue;
    step.citationHref = byText.get(key) ?? null;
  }
}
