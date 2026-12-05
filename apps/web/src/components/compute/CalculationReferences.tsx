import Link from "next/link";
import type { Route } from "next";

/**
 * The references list for a worked calculation: each distinct step
 * citation (plus the calculation's standard, when one is passed) as
 * "[N] BS 8110-1:1997, §3.5.3". An entry whose citation names a
 * catalogued standard links to its Knowledge page (hrefs, aligned by
 * index, come from the steps' citationHref, resolved server-side at
 * solve time); anything without a href stays plain text — never a
 * link to a guessed page.
 */
export type CalculationReferenceIndex = {
  prefix: string;
  sources: string[];
  /** Knowledge-page href per source, or null for plain text. */
  hrefs?: (string | null)[];
};

export function CalculationReferences({
  prefix,
  sources,
  hrefs,
}: CalculationReferenceIndex) {
  if (!sources.length) return null;
  return (
    <div
      className="space-y-1 text-xs text-muted"
      aria-label="Calculation references"
    >
      <p className="font-medium">
        {sources.length === 1 ? "Reference" : "References"}
      </p>
      <ol className="space-y-1">
        {sources.map((source, i) => {
          const href = hrefs?.[i] ?? null;
          return (
            <li
              key={source}
              id={`${prefix}-ref-${i + 1}`}
              tabIndex={-1}
              className="flex scroll-mt-20 gap-2 break-words"
            >
              <span className="shrink-0 font-medium">[{i + 1}]</span>
              <span className="min-w-0">
                {href ? (
                  <Link
                    href={href as Route}
                    className="font-medium text-primary underline"
                  >
                    {source}
                  </Link>
                ) : (
                  source
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
