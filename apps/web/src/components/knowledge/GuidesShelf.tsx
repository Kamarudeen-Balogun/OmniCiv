import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { guidesByDomain, type Guide } from "@/lib/data/guides";

/**
 * GuidesShelf — the "OmniCiv Guides" section on the Knowledge tab: original,
 * on-site chapters that open like a textbook, grouped by department. This is
 * content OmniCiv authors and hosts (most chapters grounded in a live
 * method; the rest are concept chapters that build the theory), distinct
 * from the reference archive below it, which catalogues the external standards
 * and textbooks we cite but cannot legally reproduce.
 */
export function GuidesShelf() {
  const groups = guidesByDomain();
  const total = groups.reduce((n, g) => n + g.guides.length, 0);
  const grounded = groups.reduce(
    (n, g) => n + g.guides.filter((g) => g.status === "grounded").length,
    0,
  );

  return (
    <section className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Icon name="book" size={18} className="text-primary" />
            OmniCiv Guides
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {total} chapters you can read on-site — {grounded} of them grounded in a live, verified
            method, the rest concept chapters that build the theory behind them.
          </p>
        </div>
        <Chip variant="verified" icon="shield">
          Written &amp; hosted by OmniCiv
        </Chip>
      </div>

      <div className="space-y-6">
        {groups.map((group) => (
          <div key={group.domain}>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
              <Icon name={group.icon} size={14} />
              {group.name}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.guides.map((g) => (
                <GuideCard key={g.slug} guide={g} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function GuideCard({ guide: g }: { guide: Guide }) {
  return (
    <Link
      href={`/knowledge/guides/${g.slug}` as Route}
      className="card card-hover group flex flex-col gap-2 p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name={g.icon ?? "book"} size={19} />
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-faint">
          <Icon name="clock" size={13} /> ~{g.minutes} min
        </span>
      </div>
      <h3 className="font-semibold leading-snug">{g.title}</h3>
      <p className="line-clamp-2 text-sm leading-snug text-muted">{g.summary}</p>
      <div className="mt-auto flex items-center gap-2 pt-1">
        {g.status === "grounded" ? (
          <Chip variant="verified" icon="cpu">
            Live method
          </Chip>
        ) : (
          <Chip variant="info" icon="layers">
            Concept
          </Chip>
        )}
        <Icon
          name="arrow-right"
          size={16}
          className="ml-auto text-faint transition-transform group-hover:translate-x-0.5"
        />
      </div>
    </Link>
  );
}
