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

export function sourcesText(sources: string[]): string {
  return sources.length
    ? `References\n${sources.map((source, i) => `[${i + 1}] ${source}`).join("\n")}`
    : "";
}
