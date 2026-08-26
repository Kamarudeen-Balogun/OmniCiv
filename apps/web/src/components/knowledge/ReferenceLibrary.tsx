"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import type { ReferenceLibrary as Library, LibraryEntry } from "@/lib/db/knowledge";

/**
 * Browsable reference archive — standards, codes, design manuals and textbooks
 * across every department. Built to scale (search + department / type / family
 * filters) because the library is meant to grow to hundreds of sources.
 *
 * The whole catalogue is passed in live from the DB by the server page; this
 * island holds no hardcoded sources of its own. Honest by design: it browses
 * bibliographic entries and never fabricates clause text or a "grounded answer"
 * — retrieval activates once real documents are ingested.
 */
export function ReferenceLibrary({ library }: { library: Library }) {
  const { entries, families, kinds, domains, stats } = library;
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | "all">("all");
  const [kind, setKind] = useState<string | "all">("all");
  const [family, setFamily] = useState<string | "all">("all");

  const filtered = useMemo(() => {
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

  const sections = useMemo(
    () => domains.map((d) => ({ domain: d, items: filtered.filter((e) => e.domain === d.key) })).filter((s) => s.items.length > 0),
    [filtered, domains],
  );

  const anyFilter = domain !== "all" || kind !== "all" || family !== "all" || query.trim() !== "";
  const clearAll = () => {
    setQuery("");
    setDomain("all");
    setKind("all");
    setFamily("all");
  };

  return (
    <div className="fade-in">
      {/* Stat strip */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard value={stats.total} label="Sources catalogued" icon="book" />
        <StatCard value={stats.standards} label="Standards & codes" icon="shield" tone="accent" />
        <StatCard value={stats.textbooks} label="Textbooks" icon="knowledge" />
        <StatCard value={stats.domains} label="Departments" icon="grid" />
      </div>

      {/* Honest retrieval note — no fabricated grounded answer */}
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-dashed border-border bg-surface-2/50 p-4">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface text-primary">
          <Icon name="sparkle" size={16} />
        </span>
        <div className="text-sm">
          <p className="font-medium">Plain-language answers, cited to the clause — coming with ingestion</p>
          <p className="mt-0.5 text-muted">
            Grounded Q&amp;A retrieves from the full text of these documents and returns the exact clause it used,
            never an invented one. That activates once documents are ingested. Today the archive is fully browsable —
            open any source for its citation, where to read it, and every method, lesson and formula on OmniCiv that
            uses it.
          </p>
        </div>
      </div>

      {/* Search + department pills (sticky) */}
      <div className="sticky top-2 z-10 mb-4 rounded-xl border border-border bg-surface/85 p-3 backdrop-blur">
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3">
          <Icon name="search" size={16} className="shrink-0 text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search standards, codes, textbooks, publishers…"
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

      {/* Type + family filters */}
      <div className="mb-5 space-y-2.5">
        <FilterRow label="Type">
          <MiniPill active={kind === "all"} onClick={() => setKind("all")}>
            All
          </MiniPill>
          {kinds.map((k) => (
            <MiniPill key={k.key} active={kind === k.key} onClick={() => setKind(k.key)}>
              {k.label}
            </MiniPill>
          ))}
        </FilterRow>
        <FilterRow label="Family">
          <MiniPill active={family === "all"} onClick={() => setFamily("all")}>
            All
          </MiniPill>
          {families.map((f) => (
            <MiniPill key={f} active={family === f} onClick={() => setFamily(f)}>
              {f}
            </MiniPill>
          ))}
        </FilterRow>
      </div>

      {/* Results */}
      {sections.length === 0 ? (
        <div className="card py-16 text-center text-sm text-muted">
          No sources match your filters.{" "}
          {anyFilter ? (
            <button type="button" onClick={clearAll} className="text-primary underline-offset-2 hover:underline">
              Clear all
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-8">
          {sections.map(({ domain: d, items }) => (
            <section key={d.key}>
              <div className="mb-3 flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
                  <Icon name={d.icon} size={20} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight">{d.name}</h2>
                  <span className="mono text-xs text-faint">
                    {items.length} source{items.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((e) => (
                  <ReferenceCard key={e.code} entry={e} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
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
}: {
  value: number;
  label: string;
  icon: Parameters<typeof Icon>[0]["name"];
  tone?: "accent";
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tone === "accent" ? "bg-accent-soft text-accent" : "bg-surface-2 text-primary"}`}>
        <Icon name={icon} size={19} />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-bold tracking-tight">{value}</p>
        <p className="text-xs leading-tight text-muted">{label}</p>
      </div>
    </div>
  );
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

function MiniPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs transition-colors",
        active ? "border-accent bg-accent-soft font-medium text-accent" : "border-border text-muted hover:border-border-strong hover:text-text",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
