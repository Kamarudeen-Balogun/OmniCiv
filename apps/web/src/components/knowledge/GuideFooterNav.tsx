import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";

/**
 * GuideFooterNav — prev/next chapter pagination at the foot of a guide. Guides
 * are reference reading in a fixed order (foundations → applications), so there
 * is no completion/grading action — just a way to keep reading.
 */
export function GuideFooterNav({
  prev,
  next,
}: {
  prev?: { slug: string; title: string } | null;
  next?: { slug: string; title: string } | null;
}) {
  if (!prev && !next) return null;
  return (
    <nav className="mt-12 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
      {prev ? (
        <Link
          href={`/knowledge/guides/${prev.slug}` as Route}
          className="card card-hover flex items-center gap-3 p-4"
        >
          <Icon name="arrow-left" size={18} className="shrink-0 text-faint" />
          <span className="min-w-0">
            <span className="block text-xs text-faint">Previous</span>
            <span className="block truncate text-sm font-medium">{prev.title}</span>
          </span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next ? (
        <Link
          href={`/knowledge/guides/${next.slug}` as Route}
          className="card card-hover flex items-center justify-end gap-3 p-4 text-right"
        >
          <span className="min-w-0">
            <span className="block text-xs text-faint">Next</span>
            <span className="block truncate text-sm font-medium">{next.title}</span>
          </span>
          <Icon name="arrow-right" size={18} className="shrink-0 text-faint" />
        </Link>
      ) : null}
    </nav>
  );
}
