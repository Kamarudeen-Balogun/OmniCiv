"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import type { Domain, Method } from "@/lib/data/methods";

/**
 * Browsable catalog of every method the platform covers, across all
 * departments. Civil engineering is broad, so this is built to scale: search,
 * per-department filtering, and a "live only" toggle keep dozens (soon
 * hundreds) of methods navigable. Live methods run in the verified engine;
 * planned ones are shown honestly as the roadmap.
 *
 * `domains` and `methods` are passed in live from the DB by the server page,
 * so this component holds no hardcoded catalog of its own.
 */
export function MethodsCatalog({
  domains,
  methods,
  stats,
}: {
  domains: Domain[];
  methods: Method[];
  stats: { total: number; live: number; domains: number };
}) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | "all">("all");
  const [liveOnly, setLiveOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return methods.filter((m) => {
      if (domain !== "all" && m.domain !== domain) return false;
      if (liveOnly && m.status !== "live") return false;
      if (!q) return true;
      const hay = `${m.name} ${m.abbrev ?? ""} ${m.category} ${m.summary} ${m.standards.join(" ")} ${m.outputs.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [methods, query, domain, liveOnly]);

  // Group the filtered set by department, preserving domain order.
  const sections = useMemo(() => {
    return domains.map((d) => ({ domain: d, items: filtered.filter((m) => m.domain === d.key) })).filter(
      (s) => s.items.length > 0,
    );
  }, [filtered, domains]);

  return (
    <div className="fade-in">
      {/* Stat strip — stacks on phones so the horizontal cards stay readable
          (three across from sm up). */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard value={stats.total} label="Methods catalogued" icon="beaker" />
        <StatCard value={stats.live} label="Live now — verified engine" icon="cpu" tone="accent" />
        <StatCard value={stats.domains} label="Departments" icon="grid" />
      </div>

      {/* Controls */}
      <div className="sticky top-2 z-10 mb-5 rounded-xl border border-border bg-surface/85 p-3 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex flex-1 items-center gap-2.5 rounded-lg border border-border bg-surface px-3">
            <Icon name="search" size={16} className="shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search methods, standards, outputs…"
              className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-faint hover:text-text">
                <Icon name="x" size={15} />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setLiveOnly((v) => !v)}
            aria-pressed={liveOnly}
            className={[
              "flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors",
              liveOnly ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-text",
            ].join(" ")}
          >
            <span className={`h-2 w-2 rounded-full ${liveOnly ? "bg-accent" : "bg-border-strong"}`} />
            Live only
          </button>
        </div>

        {/* Department pills */}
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

      {/* Results */}
      {sections.length === 0 ? (
        <div className="card py-16 text-center text-sm text-muted">
          No methods match “{query}”. Try a broader term or a different department.
        </div>
      ) : (
        <div className="space-y-8">
          {sections.map(({ domain: d, items }) => (
            <DomainSection key={d.key} domain={d} items={items} />
          ))}
        </div>
      )}
    </div>
  );
}

function DomainSection({ domain: d, items }: { domain: Domain; items: Method[] }) {
  const liveCount = items.filter((m) => m.status === "live").length;
  return (
    <section>
      <div className="mb-3 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name={d.icon} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight">{d.name}</h2>
            <span className="mono text-xs text-faint">
              {items.length} method{items.length === 1 ? "" : "s"}
              {liveCount > 0 ? ` · ${liveCount} live` : ""}
            </span>
          </div>
          <p className="text-sm text-muted">{d.blurb}</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((m) => (
          <MethodCard key={m.id} method={m} />
        ))}
      </div>
    </section>
  );
}

function MethodCard({ method: m }: { method: Method }) {
  const live = m.status === "live";

  // Card body is identical whether the card navigates or not; only the wrapper
  // element and the trailing affordance differ.
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-faint">{m.category}</p>
            {live ? (
              <Chip variant="verified" icon="cpu">Live</Chip>
            ) : (
              <Chip variant="neutral">Planned</Chip>
            )}
          </div>
          <h3 className="mt-1 font-semibold leading-snug">{m.name}</h3>
        </div>
      </div>

      <p className="text-sm text-muted">{m.summary}</p>

      {/* Outputs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[0.7rem] font-medium text-faint">Returns</span>
        {m.outputs.map((o) => (
          <span key={o} className="mono rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.72rem] text-text/80">
            {o}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-1">
        {/* Standards cited up front */}
        <div className="flex min-w-0 flex-wrap gap-1">
          {m.standards.map((s) => (
            <Chip key={s} variant="citation">{s}</Chip>
          ))}
        </div>
        {live ? (
          // The whole card is the link (below), so this is a visual affordance,
          // not a nested anchor — clicking anywhere on the card runs the method.
          <span className="btn btn-primary h-9 shrink-0">
            <Icon name="play" size={15} /> Run
          </span>
        ) : (
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-dashed border-border px-3 text-xs text-faint">
            <Icon name="clock" size={14} /> Coming soon
          </span>
        )}
      </div>
    </>
  );

  // Live methods: the entire card navigates to the wizard. A single <Link>
  // (rather than a stretched ::after) keeps it a clean, accessible one-link card.
  if (live && m.href) {
    return (
      <Link
        href={m.href as Route}
        aria-label={`Run ${m.name}`}
        className="card card-hover flex flex-col gap-3 border-accent/30 p-4"
      >
        {body}
      </Link>
    );
  }

  // Planned methods are inert — nothing to run yet.
  return <div className="card flex flex-col gap-3 p-4">{body}</div>;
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
