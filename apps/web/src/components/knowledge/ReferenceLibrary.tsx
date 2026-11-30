"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import type { ReferenceLibrary as Library, LibraryEntry } from "@/lib/db/knowledge";

/**
 * A light, serialisable projection of an OmniCiv Guide, built on the server and
 * folded into the same browse surface as the bibliographic archive. Guides carry
 * no heavy article `blocks` here — just what a card and the search need.
 */
export type GuideCardData = {
  slug: string;
  title: string;
  domain: string;
  domainName: string;
  domainIcon: IconName;
  summary: string;
  minutes: number;
  icon: IconName;
  grounded: boolean;
};

// Synthetic "type" value for the OmniCiv-guides facet — kept distinct from any
// real ReferenceKind so it can never collide with a bibliographic kind.
const GUIDE_KIND = "__omniciv_guide";

/**
 * One unified, browsable library — OmniCiv's own guides folded in alongside the
 * real standards, codes, design manuals and textbooks that ground the platform.
 * Guides are *prioritised*: a dedicated type filter, and within every department
 * they render first, ahead of the bibliographic sources. Built to scale (search
 * + department / type / family filters) because the archive is meant to grow to
 * hundreds of sources.
 *
 * The archive is passed in live from the DB by the server page; guides are a
 * light server-built projection. Honest by design: it browses bibliographic
 * entries and never fabricates clause text or a "grounded answer" — retrieval
 * activates once real documents are ingested.
 */
export function ReferenceLibrary({ library, guides }: { library: Library; guides: GuideCardData[] }) {
  const { entries, families, kinds, domains, stats } = library;
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | "all">("all");
  const [kind, setKind] = useState<string | "all">("all");
  const [family, setFamily] = useState<string | "all">("all");

  // Guides match when no bibliographic-family facet is active (guides have no
  // family) and the type facet is either "all" or the guides facet itself.
  const guideMatches = useMemo(() => {
    if (family !== "all") return [];
    if (kind !== "all" && kind !== GUIDE_KIND) return [];
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      if (domain !== "all" && g.domain !== domain) return false;
      if (!q) return true;
      return `${g.title} ${g.summary} ${g.domainName} omniciv guide`.toLowerCase().includes(q);
    });
  }, [guides, query, domain, kind, family]);

  const refMatches = useMemo(() => {
    if (kind === GUIDE_KIND) return []; // guides-only facet hides bibliographic sources
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (domain !== "all" && e.domain !== domain) return false;
      if (kind !== "all" && e.kind !== kind) return false;
      if (family !== "all" && e.family !== family) return false;
      if (!q) return true;
      const hay = `${e.code} ${e.title} ${e.family} ${e.publisher ?? ""} ${e.domainName} ${e.kindLabel} ${e.region ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, query, domain, kind, family]);

  // Department metadata union: archive departments (authoritative name + icon)
  // plus any department that only has guides so far, so a guide is never dropped.
  const domainMeta = useMemo(() => {
    const m = new Map<string, { key: string; name: string; icon: IconName }>();
    for (const d of domains) m.set(d.key, { key: d.key, name: d.name, icon: d.icon as IconName });
    for (const g of guides) {
      if (!m.has(g.domain)) m.set(g.domain, { key: g.domain, name: g.domainName, icon: g.domainIcon });
    }
    return m;
  }, [domains, guides]);

  // Canonical order = the archive's department order first (already canonical),
  // then any guide-only department appended in first-seen order.
  const orderedDomains = useMemo(() => {
    const out: { key: string; name: string; icon: IconName }[] = [];
    const pushed = new Set<string>();
    for (const d of domains) {
      const m = domainMeta.get(d.key);
      if (m && !pushed.has(m.key)) {
        out.push(m);
        pushed.add(m.key);
      }
    }
    for (const g of guides) {
      if (!pushed.has(g.domain)) {
        const m = domainMeta.get(g.domain);
        if (m) {
          out.push(m);
          pushed.add(m.key);
        }
      }
    }
    return out;
  }, [domains, guides, domainMeta]);

  const sections = useMemo(
    () =>
      orderedDomains
        .map((d) => ({
          domain: d,
          guides: guideMatches.filter((g) => g.domain === d.key),
          refs: refMatches.filter((e) => e.domain === d.key),
        }))
        .filter((s) => s.guides.length + s.refs.length > 0),
    [orderedDomains, guideMatches, refMatches],
  );

  const anyFilter = domain !== "all" || kind !== "all" || family !== "all" || query.trim() !== "";
  const clearAll = () => {
    setQuery("");
    setDomain("all");
    setKind("all");
    setFamily("all");
  };
  // Guides carry no family; selecting the guides facet clears any family, and
  // choosing a family switches off the guides-only facet.
  const selectKind = (k: string) => {
    setKind(k);
    if (k === GUIDE_KIND) setFamily("all");
  };
  const selectFamily = (f: string) => {
    setFamily(f);
    if (kind === GUIDE_KIND && f !== "all") setKind("all");
  };

  return (
    <div className="fade-in">
      {/* Stat strip — OmniCiv guides lead (they're the prioritised content) and
          the card links to the focused all-guides index. */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard value={guides.length} label="OmniCiv guides" icon="book" tone="accent" href={"/knowledge/guides" as Route} />
        <StatCard value={stats.total} label="Sources catalogued" icon="knowledge" />
        <StatCard value={stats.standards} label="Standards & codes" icon="shield" />
        <StatCard value={stats.domains} label="Departments" icon="grid" />
      </div>

      {/* Honest retrieval note — compact single line, no fabricated answers */}
      <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-dashed border-border bg-surface-2/50 px-3.5 py-2.5 text-xs text-muted">
        <Icon name="sparkle" size={15} className="shrink-0 text-primary" />
        <span>
          Fully browsable today. Plain-language answers cited to the exact clause activate once documents are ingested —
          never fabricated.
        </span>
      </div>

      {/* Search + department pills (sticky) */}
      <div className="sticky top-2 z-10 mb-4 rounded-xl border border-border bg-surface/85 p-3 backdrop-blur">
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3">
          <Icon name="search" size={16} className="shrink-0 text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides, standards, codes, textbooks, publishers…"
            className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-faint hover:text-text">
              <Icon name="x" size={15} />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Pill active={domain === "all"} onClick={() => setDomain("all")}>
            All departments
          </Pill>
          {domains.map((d) => (
            <Pill key={d.key} active={domain === d.key} onClick={() => setDomain(d.key)}>
              <Icon name={d.icon} size={13} />
              {d.name}
            </Pill>
          ))}
        </div>
      </div>

      {/* Type + family filters — OmniCiv guides is the first, highlighted type */}
      <div className="mb-5 space-y-2.5">
        <FilterRow label="Type">
          <MiniPill active={kind === "all"} onClick={() => selectKind("all")}>
            All
          </MiniPill>
          <MiniPill active={kind === GUIDE_KIND} onClick={() => selectKind(GUIDE_KIND)} tone="primary">
            <Icon name="book" size={12} /> OmniCiv guides
          </MiniPill>
          {kinds.map((k) => (
            <MiniPill key={k.key} active={kind === k.key} onClick={() => selectKind(k.key)}>
              {k.label}
            </MiniPill>
          ))}
        </FilterRow>
        <FilterRow label="Family">
          <MiniPill active={family === "all"} onClick={() => selectFamily("all")}>
            All
          </MiniPill>
          {families.map((f) => (
            <MiniPill key={f} active={family === f} onClick={() => selectFamily(f)}>
              {f}
            </MiniPill>
          ))}
        </FilterRow>
      </div>

      {/* Results */}
      {sections.length === 0 ? (
        <div className="card py-16 text-center text-sm text-muted">
          Nothing matches your filters.{" "}
          {anyFilter ? (
            <button type="button" onClick={clearAll} className="text-primary underline-offset-2 hover:underline">
              Clear all
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-8">
          {sections.map(({ domain: d, guides: gs, refs }) => {
            const total = gs.length + refs.length;
            return (
              <section key={d.key}>
                <div className="mb-3 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
                    <Icon name={d.icon} size={20} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold tracking-tight">{d.name}</h2>
                    <span className="mono text-xs text-faint">
                      {total} item{total === 1 ? "" : "s"}
                      {gs.length > 0 ? ` · ${gs.length} guide${gs.length === 1 ? "" : "s"}` : ""}
                    </span>
                  </div>
                </div>
                {/* One department's cards scroll inside their own block so the
                    library stays compact instead of one long page. */}
                <div className="grid max-h-[560px] gap-3 overflow-y-auto pr-1 md:grid-cols-2">
                  {gs.map((g) => (
                    <GuideBrowseCard key={`guide-${g.slug}`} guide={g} />
                  ))}
                  {refs.map((e) => (
                    <ReferenceCard key={e.code} entry={e} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

// OmniCiv guide card — visually prioritised (primary left rule + soft primary
// icon + "OmniCiv guide" eyebrow) and links into the guide reader.
function GuideBrowseCard({ guide: g }: { guide: GuideCardData }) {
  return (
    <Link
      href={`/knowledge/guides/${g.slug}` as Route}
      className="card card-hover flex flex-col gap-2 border-l-2 border-l-primary p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-primary">OmniCiv guide</p>
        <span className="inline-flex items-center gap-1 text-xs text-faint">
          <Icon name="clock" size={13} /> ~{g.minutes} min
        </span>
      </div>
      <div className="flex items-start gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
          <Icon name={g.icon} size={17} />
        </span>
        <h3 className="min-w-0 text-sm font-semibold leading-snug">{g.title}</h3>
      </div>
      <p className="line-clamp-2 text-sm leading-snug text-muted">{g.summary}</p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-1">
        {g.grounded ? <Chip variant="verified">Live method</Chip> : <Chip variant="neutral">Concept</Chip>}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
          Read <Icon name="chevron-right" size={14} />
        </span>
      </div>
    </Link>
  );
}

function ReferenceCard({ entry: e }: { entry: LibraryEntry }) {
  const meta = [e.publisher, e.year ? String(e.year) : null, e.region].filter(Boolean).join(" · ");
  return (
    <Link href={`/knowledge/${e.slug}` as Route} className="card card-hover flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-faint">{e.kindLabel}</p>
        <Chip variant="citation">{e.family}</Chip>
      </div>
      <p className="mono text-sm font-semibold leading-snug">{e.code}</p>
      <h3 className="text-sm leading-snug text-muted">{e.title}</h3>
      <div className="mt-auto flex items-end justify-between gap-2 pt-1">
        {meta ? <p className="text-xs text-faint">{meta}</p> : <span />}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
          Open <Icon name="chevron-right" size={14} />
        </span>
      </div>
    </Link>
  );
}

function StatCard({
  value,
  label,
  icon,
  tone,
  href,
}: {
  value: number;
  label: string;
  icon: Parameters<typeof Icon>[0]["name"];
  tone?: "accent";
  href?: Route;
}) {
  const inner = (
    <>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone === "accent" ? "bg-accent-soft text-accent" : "bg-surface-2 text-primary"}`}>
        <Icon name={icon} size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold tracking-tight">{value}</p>
        <p className="text-xs leading-tight text-muted">{label}</p>
      </div>
      {href ? <Icon name="chevron-right" size={16} className="shrink-0 text-faint" /> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="card card-hover flex items-center gap-3 p-4">
        {inner}
      </Link>
    );
  }
  return <div className="card flex items-center gap-3 p-4">{inner}</div>;
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="w-14 shrink-0 pt-0.5 text-xs font-medium text-faint">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-fg" : "border-border text-muted hover:border-border-strong hover:text-text",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function MiniPill({
  active,
  onClick,
  tone = "accent",
  children,
}: {
  active: boolean;
  onClick: () => void;
  tone?: "accent" | "primary";
  children: React.ReactNode;
}) {
  const activeCls =
    tone === "primary"
      ? "border-primary bg-primary-soft font-medium text-primary"
      : "border-accent bg-accent-soft font-medium text-accent";
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs transition-colors",
        active ? activeCls : "border-border text-muted hover:border-border-strong hover:text-text",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
