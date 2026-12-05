import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { Math } from "@/components/compute/Math";
import { fetchStandardDetail, type DetailMethod, type DetailRelated } from "@/lib/db/knowledge";
import { referenceSourceLinks, type SourceLink } from "@/lib/data/references";
import { guidesCitingStandard, type Guide } from "@/lib/data/guides";
import { tablesByStandard } from "@/lib/data/tables";
import { standardKeyFromProvenance } from "@/lib/orchestrator/table-links";
import { KnowledgeBookmarkButton } from "@/components/knowledge/KnowledgeBookmarkButton";
import { GuidePdfButton } from "@/components/knowledge/GuidePdfButton";

// Live read of one reference document, assembled entirely from real rows.
export const dynamic = "force-dynamic";

export default async function StandardDetailPage({ params }: { params: { slug: string } }) {
  const detail = await fetchStandardDetail(params.slug);
  if (!detail) notFound();

  const { entry, methods, liveMethodCount, lessons, formulas, related } = detail;
  const guides = guidesCitingStandard(entry.code);
  // Structured tables from this standard (Phase 2) — resolved from the
  // entry's own code, so a standard with no table pages shows nothing.
  const standardTablesKey = standardKeyFromProvenance(entry.code);
  const standardTables = standardTablesKey ? tablesByStandard(standardTablesKey) : [];
  // Method names shown once above ("Applied in these methods") — a formula
  // card repeats its method chip only when that method is NOT in the list.
  const methodNames = new Set(methods.map((m) => m.name));
  const source = referenceSourceLinks({
    code: entry.code,
    title: entry.title,
    kind: entry.kind,
    publisher: entry.publisher,
    sourceUrl: entry.sourceUrl,
  });
  const meta = [entry.publisher, entry.year ? String(entry.year) : null, entry.region].filter(Boolean).join(" · ");
  const nothingWired =
    methods.length === 0 && lessons.length === 0 && formulas.length === 0 && guides.length === 0;

  // The direct-download button captures this region as it looks on screen —
  // see lib/knowledge/download-pdf.ts.
  return (
    <div id="knowledge-pdf-root">
      <Link
        href="/knowledge"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text print:hidden"
       prefetch={false}>
        <Icon name="arrow-left" size={14} /> All references
      </Link>
      <PageHeader eyebrow={`${entry.kindLabel} · ${entry.family}`} title={entry.code} subtitle={entry.title} />

      {/* ── Bookmark (personal, browser-only) + download ─────────────────── */}
      <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
        <KnowledgeBookmarkButton slug={entry.slug} />
        <GuidePdfButton
          targetId="knowledge-pdf-root"
          filename={`${entry.slug}.pdf`}
          label="Download reference as PDF"
        />
      </div>

      {/* ── Citation + where to find it ─────────────────────────────────── */}
      <section className="card fade-in mb-5 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Chip variant="citation" icon="book">
            {entry.domainName}
          </Chip>
          <Chip variant="neutral">{entry.kindLabel}</Chip>
          <AccessChip access={source.access} />
        </div>

        {meta ? <p className="mt-3 text-sm text-muted">{meta}</p> : null}
        <p className="mt-2 max-w-2xl text-sm text-muted">{source.note}</p>

        {source.links.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {source.links.map((l) => (
              <SourceButton key={l.url} link={l} free={source.access === "free"} />
            ))}
          </div>
        ) : null}

        {source.access !== "internal" ? (
          <p className="mt-4 border-t border-border pt-3 text-xs text-faint">
            OmniCiv cites this document and shows the calculations that apply it, but does not reproduce its text.
            Full-text search with clause-level answers activates once documents are ingested.
          </p>
        ) : null}
      </section>

      {/* ── Read it on OmniCiv (original guide) ─────────────────────────── */}
      {guides.length > 0 ? (
        <Section
          icon="book"
          title={guides.length > 1 ? "Read these on OmniCiv" : "Read this on OmniCiv"}
          hint="Original guide chapters — grounded, worked, hosted on-site"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {guides.map((g) => (
              <GuideLinkCard key={g.slug} guide={g} />
            ))}
          </div>
        </Section>
      ) : null}

      {/* ── Tables in this standard (structured, Phase 2) ───────────────── */}
      {standardTables.length > 0 ? (
        <Section
          icon="table"
          title="Tables in this standard"
          hint="Structured pages — the values the calculations actually use"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {standardTables.map((t) => (
              <Link
                key={t.slug}
                href={`/knowledge/tables/${t.slug}` as Route}
                className="card p-4 hover:border-primary/50"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon name="table" size={15} className="shrink-0 text-primary" />
                  <span className="min-w-0 truncate">
                    {t.table} — {t.title}
                  </span>
                </span>
                <span className="mt-1.5 line-clamp-2 block text-sm leading-relaxed text-muted">
                  {t.intro}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      {nothingWired ? (
        <div className="card fade-in mb-5 flex items-start gap-3 p-4 text-sm text-muted">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
            <Icon name="book" size={16} />
          </span>
          <p>
            This document is catalogued in the reference library. It isn&apos;t tied to a live method or lesson yet —
            use the source links above to read it, and it&apos;ll appear here automatically once a method or lesson
            cites it.
          </p>
        </div>
      ) : null}

      {/* ── Applied in these methods ────────────────────────────────────── */}
      {methods.length > 0 ? (
        <Section
          icon="cpu"
          title="Applied in these methods"
          hint={
            liveMethodCount > 0
              ? `${liveMethodCount} run in the verified engine now`
              : "On the roadmap — not yet live"
          }
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {methods.map((m) => (
              <MethodCard key={m.id} method={m} />
            ))}
          </div>
        </Section>
      ) : null}

      {/* ── Taught in these lessons ─────────────────────────────────────── */}
      {lessons.length > 0 ? (
        <Section icon="learn" title="Taught in these lessons">
          <div className="space-y-2">
            {lessons.map((l) => {
              const inner = (
                <>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
                    <Icon name="learn" size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.title}</p>
                    <p className="text-xs text-faint">
                      {[l.courseTitle, l.minutes ? `${l.minutes} min` : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {l.href ? <Icon name="chevron-right" size={16} className="shrink-0 text-faint" /> : null}
                </>
              );
              return l.href ? (
                <Link key={l.id} href={l.href as Route} className="card card-hover flex items-center gap-3 p-3" prefetch={false}>
                  {inner}
                </Link>
              ) : (
                <div key={l.id} className="card flex items-center gap-3 p-3">
                  {inner}
                </div>
              );
            })}
          </div>
        </Section>
      ) : null}

      {/* ── Formulas grounded in this document ──────────────────────────── */}
      {formulas.length > 0 ? (
        <Section
          icon="beaker"
          title="Formulas grounded in this document"
          hint="Rendered from the engine — the same expressions used in the Worked Calculation"
        >
          <div className="space-y-3">
            {formulas.map((f) => (
              <div key={f.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{f.name}</p>
                  {/* The method chip lives once at the top ("Applied in these
                      methods") — it repeats here only for a method that list
                      doesn't carry, so a long name never crowds the card. */}
                  {f.moduleName && !methodNames.has(f.moduleName) ? (
                    <Chip variant="verified" icon="cpu">
                      {f.moduleName}
                    </Chip>
                  ) : null}
                </div>
                {f.latex ? (
                  <div className="mt-3 overflow-x-auto rounded-md bg-surface-2/50 px-4 py-3">
                    <Math display>{f.latex}</Math>
                  </div>
                ) : null}
                {f.notes ? <p className="mt-3 text-sm text-muted">{f.notes}</p> : null}
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {/* ── Related in the library ──────────────────────────────────────── */}
      {related.length > 0 ? (
        <Section icon="layers" title="Related in the library">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <RelatedCard key={r.code} related={r} />
            ))}
          </div>
        </Section>
      ) : null}
    </div>
  );
}

function Section({
  icon,
  title,
  hint,
  children,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="fade-in mb-6">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name={icon} size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {hint ? <p className="text-xs text-faint">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function AccessChip({ access }: { access: "free" | "paid" | "internal" }) {
  if (access === "free") {
    return (
      <Chip variant="verified" icon="download">
        Free to download
      </Chip>
    );
  }
  if (access === "internal") {
    return (
      <Chip variant="info" icon="shield">
        Hosted on OmniCiv
      </Chip>
    );
  }
  return (
    <Chip variant="assumption" icon="lock">
      Purchase / library
    </Chip>
  );
}

function SourceButton({ link, free }: { link: SourceLink; free: boolean }) {
  const icon: IconName =
    link.kind === "worldcat" ? "search" : link.kind === "publisher" ? "book" : free ? "download" : "external";
  const primary = link.kind === "primary";
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`btn h-9 ${primary ? "btn-primary" : "btn-soft"}`}
    >
      <Icon name={icon} size={15} /> {link.label}
    </a>
  );
}

function MethodCard({ method: m }: { method: DetailMethod }) {
  const live = m.status === "live";
  const body = (
    <>
      <div className="flex items-center gap-2">
        {m.category ? <p className="text-xs font-medium uppercase tracking-wide text-faint">{m.category}</p> : null}
        {live ? (
          <Chip variant="verified" icon="cpu">
            Live
          </Chip>
        ) : (
          <Chip variant="neutral">Planned</Chip>
        )}
      </div>
      <h3 className="mt-1 font-semibold leading-snug">{m.name}</h3>
      {m.summary ? <p className="mt-1 text-sm text-muted">{m.summary}</p> : null}
      <div className="mt-auto pt-2">
        {live ? (
          <span className="btn btn-primary h-9">
            <Icon name="play" size={15} /> Run
          </span>
        ) : (
          <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-border px-3 text-xs text-faint">
            <Icon name="clock" size={14} /> Coming soon
          </span>
        )}
      </div>
    </>
  );
  if (live && m.href) {
    return (
      <Link
        href={m.href as Route}
        aria-label={`Run ${m.name}`}
        className="card card-hover flex flex-col gap-1 border-accent/30 p-4"
       prefetch={false}>
        {body}
      </Link>
    );
  }
  return <div className="card flex flex-col gap-1 p-4">{body}</div>;
}

function RelatedCard({ related: r }: { related: DetailRelated }) {
  return (
    <Link href={`/knowledge/${r.slug}` as Route} className="card card-hover flex flex-col gap-1.5 p-4" prefetch={false}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-faint">{r.kindLabel}</p>
        <Icon name="chevron-right" size={15} className="shrink-0 text-faint" />
      </div>
      <p className="mono text-sm font-semibold leading-snug">{r.code}</p>
      <p className="line-clamp-2 text-xs leading-snug text-muted">{r.title}</p>
    </Link>
  );
}

function GuideLinkCard({ guide: g }: { guide: Guide }) {
  return (
    <Link
      href={`/knowledge/guides/${g.slug}` as Route}
      className="card card-hover group flex flex-col gap-1.5 border-primary/30 p-4"
     prefetch={false}>
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name={g.icon ?? "book"} size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-snug">{g.title}</p>
          <p className="text-xs text-faint">~{g.minutes} min read on OmniCiv</p>
        </div>
        <Icon
          name="arrow-right"
          size={16}
          className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5"
        />
      </div>
      <p className="line-clamp-2 text-sm leading-snug text-muted">{g.summary}</p>
    </Link>
  );
}
