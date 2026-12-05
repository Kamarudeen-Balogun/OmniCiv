import type { CalcStep } from "./types";

/** Preserve distinct clauses/sources; only identical trimmed citations share a label. */
export function calculationSources(
  steps: CalcStep[],
  standard?: string,
): string[] {
  return [
    ...new Set(
      [standard, ...steps.map((step) => step.citation)]
        .map((source) => source?.trim())
        .filter((source): source is string => !!source),
    ),
  ];
}

export function sourceNumber(
  sources: string[],
  citation?: string | null,
): number | null {
  const index = citation ? sources.indexOf(citation.trim()) : -1;
  return index < 0 ? null : index + 1;
}

/**
 * Knowledge-page hrefs for calculationSources' entries, aligned by
 * index: a source that is a step citation with a resolved href links
 * to its Knowledge page; the standard entry (when one is passed) and
 * any uncatalogued citation stay plain text (href null). The hrefs
 * come from the steps' citationHref, resolved server-side at solve
 * time — the references list never guesses a slug.
 */
export function calculationSourceHrefs(
  steps: CalcStep[],
  standard?: string,
): (string | null)[] {
  const sources = calculationSources(steps, standard);
  const byCitation = new Map<string, string | null>();
  for (const step of steps) {
    if (!step.citation) continue;
    const key = step.citation.trim();
    if (!byCitation.has(key)) byCitation.set(key, step.citationHref ?? null);
  }
  return sources.map((s) => byCitation.get(s.trim()) ?? null);
}

export function sourcesText(sources: string[]): string {
  return sources.length
    ? `References\n${sources.map((source, i) => `[${i + 1}] ${source}`).join("\n")}`
    : "";
}
