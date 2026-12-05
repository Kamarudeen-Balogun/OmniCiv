"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
 * The strip decision, pure so it can be tested without a browser: given the
 * section headings in CANONICAL order (top to bottom) and the edge (the
 * bottom of the sticky card — the VISIBLE card bottom, strip included),
 * the active department is the LAST heading whose top has passed the
 * edge — strictly above it. A heading exactly ON the edge has not passed
 * it yet, so `top < edge`, never `<=`.
 *
 * Headings with no live element (a section filtered out of the list) carry
 * top Infinity and can never count — they are skipped, never guessed.
 */
export function activeDomainAtEdge(
  headings: { key: string; top: number }[],
  edge: number,
): string | null {
  let current: string | null = null;
  for (const h of headings) {
    if (h.top < edge) current = h.key;
  }
  return current;
}

/**
 * Writes the strip's visible state straight to the DOM, synchronously,
 * inside the scroll handler — so the strip text is correct on screen the
 * moment the handler runs, even if React has not committed the matching
 * state update yet. State updates from scroll handlers are batched and
 * can land a frame (or a scroll step) after the scroll position that
 * caused them, which reads as a lag at the boundary; the direct write
 * removes that window entirely.
 *
 * React state stays the source of truth: every imperative write mirrors
 * the value passed to setActiveDomain in the same breath, so the next
 * React render produces identical DOM (same text, same attribute, same
 * hidden flag). The caller only invokes this when the value actually
 * changed, so no DOM node is touched on scrolls that change nothing.
 * The nodes are typed structurally so the helper is unit-testable with
 * plain fake elements — no browser needed.
 */
export function syncStripDom(
  nodes: {
    container: {
      hidden: boolean;
      setAttribute: (name: string, value: string) => void;
      removeAttribute: (name: string) => void;
    };
    label: { textContent: string | null };
  } | null,
  domain: string | null,
  name: string,
): void {
  if (!nodes) return;
  const { container, label } = nodes;
  container.hidden = domain === null;
  if (domain === null) {
    container.removeAttribute("data-active-domain");
    label.textContent = "";
  } else {
    container.setAttribute("data-active-domain", domain);
    label.textContent = name;
  }
}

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
  // The search/filter card is collapsed by default: search only. The
  // chevron opens the department / type / family rows; it stays in the
  // search row so it is always reachable, and the search keeps working
  // while collapsed — the same compact pattern as the Learn hub
  // (2026-12-03).
  const [filtersOpen, setFiltersOpen] = useState(false);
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
  // then any guide-only department appended in first-seen order. Hoisted
  // above the strip measurement: `computeActiveDomain` iterates this list,
  // and a `useCallback` dependency array is evaluated during render, so the
  // list must already exist (the old code iterated the heading map instead
  // and paid for it with a TDZ workaround — see the strip comment).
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

  // Compact department strip: ONE pinned label saying which department
  // the user is in. It is NOT a sticky heading — the section headings
  // themselves never stick. One strip lives inside the sticky search
  // card, under the search row, and its text follows the scroll: the
  // active department is the last section whose heading has scrolled
  // past the bottom of the sticky card. It is null at the top of the
  // page, so the full heading always shows normally in the flow first;
  // it swaps exactly when the next heading touches the card's bottom
  // edge.
  //
  // The edge is the sticky card's FULL bottom (stickyCardRef sits on the
  // card itself, strip included) — the visible bottom edge the user
  // sees. Round 5 measured the bottom of the search row + filters with
  // the strip excluded, which sits ~40px ABOVE the visible card bottom
  // (the strip adds mt-3 + border + pt-2.5 + one text line); a heading
  // had to travel that extra ~40px under the card before the flip, which
  // is exactly the 0.05–0.10-screen residual lag the 2026-12-03 live
  // check measured after round 5. A heading whose top sits between the
  // two lines is under the strip but has NOT passed the old edge — the
  // old definition made flips LATE, not early.
  //
  // The strip appearing moves the edge down by its own height, but that
  // cannot oscillate: the heading that caused the flip stays past the
  // new, lower edge (it only just crossed the higher one), and on the
  // way back up the strip hides only once the first heading's top is
  // back below the lower edge, which is still below the higher one.
  // The flip point is therefore the same in both directions: the moment
  // a heading's top crosses the card's visible bottom edge.
  //
  // Two more guarantees, from the same live check:
  //   (1) The measurement iterates the CANONICAL section order
  //   (`orderedDomains`, hoisted above this callback so there is no
  //   TDZ), never the heading map's registration order — exactly the
  //   shape MethodsCatalog and CourseCatalog use. A map's insertion
  //   order is a runtime accident (ref attach order); the canonical
  //   list is the document order, always.
  //   (2) The scroll handler computes SYNCHRONOUSLY — no
  //   animation-frame deferral — AND writes the strip straight to the
  //   DOM (syncStripDom) the moment the value changes. State updates
  //   from scroll handlers are batched and can land after the scroll
  //   step that caused them; the direct write means the strip text is
  //   correct on screen in the same handler run, whatever React's
  //   commit timing. The compute reads ~10 rects and only ever sets
  //   state (or touches the DOM) when the domain actually changes
  //   (the guards below bail out otherwise), so there is no layout
  //   thrash and no re-render storm on scroll.
  const [activeDomain, setActiveDomain] = useState<string | null>(null);
  const stickyCardRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const stripLabelRef = useRef<HTMLSpanElement>(null);
  // Last domain written to the strip DOM by the imperative path — the
  // scroll handler touches the DOM only when the value actually changes.
  const lastStripRef = useRef<string | null>(null);
  const headingRefs = useRef(new Map<string, HTMLHeadingElement | null>());
  const computeActiveDomain = useCallback(() => {
    const card = stickyCardRef.current;
    if (!card) return;
    const edge = card.getBoundingClientRect().bottom;
    const headings = orderedDomains.map((d) => {
      const h = headingRefs.current.get(d.key);
      return { key: d.key, top: h ? h.getBoundingClientRect().top : Number.POSITIVE_INFINITY };
    });
    const next = activeDomainAtEdge(headings, edge);
    if (next !== lastStripRef.current) {
      lastStripRef.current = next;
      syncStripDom(
        stripRef.current && stripLabelRef.current
          ? { container: stripRef.current, label: stripLabelRef.current }
          : null,
        next,
        next ? (domainMeta.get(next)?.name ?? next) : "",
      );
    }
    setActiveDomain((prev) => (prev === next ? prev : next));
  }, [orderedDomains, domainMeta]);
  useEffect(() => {
    computeActiveDomain();
    window.addEventListener("scroll", computeActiveDomain, { passive: true });
    window.addEventListener("resize", computeActiveDomain);
    return () => {
      window.removeEventListener("scroll", computeActiveDomain);
      window.removeEventListener("resize", computeActiveDomain);
    };
  }, [computeActiveDomain]);
  // Recompute the strip when the list or the search card's height
  // changes without a scroll (filtering, opening/closing the filters).
  // No-JS readers never get a strip — the page works fully without it.
  useEffect(() => {
    computeActiveDomain();
  }, [computeActiveDomain, filtersOpen, query, domain, kind, family]);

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

      {/* Search + filters — one sticky card, collapsed by default to
          one row (search only). The old card was sticky top-2 with a
          translucent background, so it slid under the 56px app header
          and let cards show through it; the Type + Family rows sat
          below it, outside the sticky area, so they scrolled away
          while the search stayed. Now every filter lives in the one
          card: the chevron opens the department / type / family rows,
          the search input lives outside the expandable part so typing
          and filtering work while collapsed, and the card sticks
          top-14 — flush under the app header — with a SOLID
          background. It is short in both states, so it never covers a
          big slice of the page, and the compact department strip below
          it is part of the same sticky card, never overlapping it. */}
      <div ref={stickyCardRef} className="sticky top-14 z-10 mb-4 rounded-xl border border-border bg-surface p-3 shadow-sm">
        <div>
        <div className="flex items-center gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-border bg-surface px-3">
            <Icon name="search" size={16} className="shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides, standards, codes, textbooks, publishers…"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:truncate placeholder:text-faint"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-faint hover:text-text">
                <Icon name="x" size={15} />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="library-filters"
            aria-label={filtersOpen ? "Hide filters" : "Show filters"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors hover:text-text"
          >
            <Icon name="chevron-down" size={18} className={filtersOpen ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>
        </div>

        {filtersOpen ? (
        <div id="library-filters">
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

        {/* Type + family filters — OmniCiv guides is the first, highlighted type */}
        <div className="mt-3 space-y-2.5">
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
        </div>
        ) : null}
        </div>
        {/* Compact department strip — the single pinned label saying
            which department the user is in. It lives in this sticky
            card (never a sticky heading of its own), below the search
            card, so it can never overlap the search card or hang. It
            reads the new section the moment its heading touches the
            sticky card's bottom edge, and swaps back the moment the
            heading emerges from under the card. The container is
            always mounted (hidden while no heading has passed, so the
            full heading still shows normally in the flow first) so
            the scroll handler can write the strip text straight to
            the DOM the moment the value changes — see syncStripDom. */}
        <div
          ref={stripRef}
          data-active-domain={activeDomain ?? undefined}
          hidden={activeDomain === null}
          className="mt-3 border-t border-border pt-2.5"
          aria-live="polite"
        >
          <span ref={stripLabelRef} className="text-xs font-semibold">
            {activeDomain ? (domainMeta.get(activeDomain)?.name ?? activeDomain) : ""}
          </span>
        </div>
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
                    <h2 ref={(el) => { headingRefs.current.set(d.key, el); }} className="text-base font-semibold tracking-tight">{d.name}</h2>
                    <span className="mono text-xs text-faint">
                      {total} item{total === 1 ? "" : "s"}
                      {gs.length > 0 ? ` · ${gs.length} guide${gs.length === 1 ? "" : "s"}` : ""}
                    </span>
                  </div>
                </div>
                {/* One department's cards flow in the page — NO nested
                    scroll container here. Until 2026-12-03 each
                    department's cards scrolled inside their own
                    560px-tall overflow-y-auto block ("so the library
                    stays compact"), the same construction that hung the
                    Learn level cards on a phone: a scroll gesture
                    landing on a department's grid went into the inner
                    block instead of the page, so a card could sit pinned
                    mid-viewport for pages of scrolling and cards
                    clipped at the block's bottom edge rendered as a
                    footer-only strip, then a blank strip, before
                    releasing. The library is one long page now — longer,
                    but every card scrolls normally with its section and
                    nothing can hang or be skipped. The headings and
                    cards themselves never stick; the only pinned label
                    is the single compact department strip inside the
                    sticky search card above (driven by scroll, never a
                    sticky heading). */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
