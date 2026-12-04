"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import type { Domain, Method } from "@/lib/data/methods";
import {
  methodMatchesCategory,
  packMethods,
  practiceCategoryById,
  type PracticeCategoryId,
} from "@/lib/data/practice-categories";
import {
  getFavouriteMethods,
  getRecentMethods,
  recordMethodsCatalogVisit,
  recordRecentMethod,
  toggleFavouriteMethod,
} from "@/lib/methods/method-lists";
import { MethodCard } from "@/components/methods/MethodCard";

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
 * Browsable catalog of every method the platform covers, across all
 * departments. Civil engineering is broad, so this is built to scale: search,
 * per-department filtering, and a "live only" toggle keep dozens (soon
 * hundreds) of methods navigable. Live methods run in the verified engine;
 * planned ones are shown honestly as the roadmap.
 *
 * `domains` and `methods` are passed in live from the DB by the server page,
 * so this component holds no hardcoded catalog of its own.
 *
 * When the user has picked a practice category, their pack shows first —
 * the methods citing that pack's standards — plus a "Your pack" filter in
 * the controls. Nothing is hidden: the full catalog below still shows
 * everything, in the usual order.
 */
export function MethodsCatalog({
  domains,
  methods,
  stats,
  practiceCategory = null,
}: {
  domains: Domain[];
  methods: Method[];
  stats: { total: number; live: number; domains: number };
  practiceCategory?: PracticeCategoryId | null;
}) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string | "all">("all");
  const [liveOnly, setLiveOnly] = useState(false);
  const [packOnly, setPackOnly] = useState(false);
  // The controls card is collapsed by default: search only. The chevron
  // opens the toggle + department rows; it stays in the search row so it
  // is always reachable, and the search keeps working while collapsed —
  // the same compact pattern as the Learn hub (2026-12-03).
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Compact department strip: ONE pinned label saying which department
  // the user is in. It is NOT a sticky heading — the section headings
  // themselves never stick. One strip lives inside the sticky controls
  // card, under the search row, and its text follows the scroll: the
  // active department is the last section whose heading has scrolled
  // past the bottom of the sticky card. It is null at the top of the
  // page, so the full heading always shows normally in the flow first;
  // it swaps exactly when the next heading touches the card's bottom
  // edge.
  //
  // The edge is the sticky controls card's FULL bottom (stickyCardRef
  // sits on the card itself, strip included) — the visible bottom edge
  // the user sees. The old edge (bottom of the search row + filters,
  // strip excluded) sat ~40px ABOVE the visible card bottom on phones
  // (the strip adds mt-3 + border + pt-2.5 + one text line); a heading
  // had to travel that extra distance under the card before the flip —
  // the same 0.05–0.10-screen residual lag the 2026-12-03 live check
  // measured on /knowledge after round 5, removed there by the round-6
  // fix and rolled out here unchanged.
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
  //   (`domains`, the prop order) — never the heading map's
  //   registration order. A map's insertion order is a runtime accident
  //   (ref attach order); the canonical list is the document order.
  //   (2) The scroll handler computes SYNCHRONOUSLY — no
  //   animation-frame deferral — AND writes the strip straight to the
  //   DOM (syncStripDom) the moment the value changes. State updates
  //   from scroll handlers are batched and can land after the scroll
  //   step that caused them; the direct write means the strip text is
  //   correct on screen in the same handler run, whatever React's
  //   commit timing. The compute reads ~8 rects and only ever sets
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
    const headings = domains.map((d) => {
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
        next ? (domains.find((d) => d.key === next)?.name ?? next) : "",
      );
    }
    setActiveDomain((prev) => (prev === next ? prev : next));
  }, [domains]);
  useEffect(() => {
    computeActiveDomain();
    window.addEventListener("scroll", computeActiveDomain, { passive: true });
    window.addEventListener("resize", computeActiveDomain);
    return () => {
      window.removeEventListener("scroll", computeActiveDomain);
      window.removeEventListener("resize", computeActiveDomain);
    };
  }, [computeActiveDomain]);
  // Recompute the strip when the list or the controls card's height
  // changes without a scroll (filtering, opening/closing the filters).
  // No-JS readers never get a strip — the page works fully without it.
  useEffect(() => {
    computeActiveDomain();
  }, [computeActiveDomain, filtersOpen, query, domain, liveOnly, packOnly]);

  const category = practiceCategoryById(practiceCategory);
  // The pack, live methods first, for the compact preview list (max 6).
  // The preview is a list of LINKS, not full cards: the full cards live in
  // the catalog below, and rendering them twice (preview + Geotech section)
  // read as duplication on a phone. The full pack is reachable through the
  // "Your pack" toggle in the controls.
  const packPreview = useMemo(() => {
    if (!practiceCategory) return [];
    const pack = packMethods(methods, practiceCategory);
    const live = pack.filter((m) => m.status === "live");
    const planned = pack.filter((m) => m.status !== "live");
    return [...live, ...planned].slice(0, 6);
  }, [methods, practiceCategory]);
  const packCount = useMemo(
    () => (practiceCategory ? packMethods(methods, practiceCategory).length : 0),
    [methods, practiceCategory],
  );

  // Favourites + recently used live in the browser (lib/methods/method-lists):
  // personal shortcuts, not workspace data. Loaded after mount so the server
  // render never disagrees with the first client paint.
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    setFavourites(getFavouriteMethods());
    setRecent(getRecentMethods());
    // Visiting the catalog counts as exploring it — the onboarding
    // checklist's catalog item completes on a visit, not only when a
    // method is opened (shutdown-test D7).
    recordMethodsCatalogVisit();
  }, []);

  const favouriteMethods = useMemo(
    () => favourites.map((id) => methods.find((m) => m.id === id)).filter((m): m is Method => Boolean(m)),
    [favourites, methods],
  );
  const recentMethods = useMemo(
    () => recent.map((id) => methods.find((m) => m.id === id)).filter((m): m is Method => Boolean(m)),
    [recent, methods],
  );

  function onToggleFavourite(id: string) {
    toggleFavouriteMethod(id);
    setFavourites(getFavouriteMethods());
  }

  function onOpenMethod(id: string) {
    recordRecentMethod(id);
    setRecent(getRecentMethods());
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return methods.filter((m) => {
      if (domain !== "all" && m.domain !== domain) return false;
      if (liveOnly && m.status !== "live") return false;
      if (packOnly && practiceCategory && !methodMatchesCategory(m, practiceCategory)) return false;
      if (!q) return true;
      const hay = `${m.name} ${m.abbrev ?? ""} ${m.category} ${m.summary} ${m.standards.join(" ")} ${m.outputs.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [methods, query, domain, liveOnly, packOnly, practiceCategory]);

  // Group the filtered set by department, preserving domain order.
  const sections = useMemo(() => {
    return domains.map((d) => ({ domain: d, items: filtered.filter((m) => m.domain === d.key) })).filter(
      (s) => s.items.length > 0,
    );
  }, [filtered, domains]);

  return (
    <div className="fade-in">
      {/* Stat strip — one compact line on phones (three stacked cards would
          push the search below the fold); the full cards return at sm+. */}
      <p className="mb-5 text-sm text-muted sm:hidden">
        <span className="mono font-semibold text-text">{stats.total}</span> methods ·{" "}
        <span className="mono font-semibold text-text">{stats.live}</span> live ·{" "}
        <span className="mono font-semibold text-text">{stats.domains}</span> departments
      </p>
      <div className="mb-5 hidden grid-cols-3 gap-3 sm:grid">
        <StatCard value={stats.total} label="Methods catalogued" icon="beaker" />
        <StatCard value={stats.live} label="Live now — verified engine" icon="cpu" tone="accent" />
        <StatCard value={stats.domains} label="Departments" icon="grid" />
      </div>

      {/* Your practice pack — the methods citing your category's standards,
          first. Nothing is hidden: the full catalog below still shows all. */}
      {category && packPreview.length > 0 ? (
        <section className="mb-6">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
            <Icon name="globe" size={14} />
            Your practice pack — {category.name}
            <Link prefetch={false} href="/settings" className="normal-case font-medium tracking-normal text-primary hover:underline">
              Change
            </Link>
          </div>
          <p className="mb-3 text-xs text-muted">
            {packCount} {packCount === 1 ? "method" : "methods"} cite {category.standardsNote}. First-principles
            methods (beam, frame, Manning…) cite no code, so they sit in the full catalog below, not here.
            The full cards for these methods are in the catalog below — this is just the short list.
          </p>
          {/* Compact link list, not full cards: the cards below already show
              these methods, and a second set of cards read as duplication. */}
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {packPreview.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-3 py-2.5">
                {m.status === "live" && m.href ? (
                  <Link prefetch={false}
                    href={m.href as Route}
                    onClick={() => onOpenMethod(m.id)}
                    className="min-w-0 flex-1 break-words text-sm font-medium leading-snug text-primary hover:underline"
                  >
                    {m.name}
                  </Link>
                ) : (
                  <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug">{m.name}</span>
                )}
                {m.status === "live" ? (
                  <Chip variant="verified" icon="cpu">Live</Chip>
                ) : (
                  <Chip variant="neutral">Planned</Chip>
                )}
              </li>
            ))}
          </ul>
          {packCount > packPreview.length ? (
            <button
              type="button"
              onClick={() => {
                setPackOnly(true);
                document.getElementById("catalog-controls")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="mt-2 text-xs font-medium text-primary hover:underline"
            >
              See all {packCount} in your pack ↓
            </button>
          ) : null}
        </section>
      ) : null}

      {/* Favourites + recently used — your shortcuts, above the search.
          Favourites show in full (the owner never capped them). Recently
          used shows AT MOST ONE card at the top (2026-12-03, owner): the
          full list lives on /methods/recent behind the button below, shown
          only when there is more than one recent method to see. With zero
          recents there is no section at all — no empty heading. The
          recording itself is untouched (lib/methods/method-lists still
          keeps the last 6, most recent first). */}
      {favouriteMethods.length > 0 ? (
        <ShortcutSection
          title="Favourites"
          icon="star"
          methods={favouriteMethods}
          favourites={favourites}
          onToggleFavourite={onToggleFavourite}
          onOpenMethod={onOpenMethod}
        />
      ) : null}
      {recentMethods.length > 0 ? (
        <section className="mb-6">
          <ShortcutSection
            title="Recently used"
            icon="clock"
            methods={recentMethods.slice(0, 1)}
            favourites={favourites}
            onToggleFavourite={onToggleFavourite}
            onOpenMethod={onOpenMethod}
            className=""
          />
          {recentMethods.length > 1 ? (
            <Link prefetch={false}
              href="/methods/recent"
              className="btn btn-ghost mt-3 h-11 w-full"
            >
              <Icon name="clock" size={15} /> View all recently used ({recentMethods.length})
              <Icon name="arrow-right" size={15} />
            </Link>
          ) : null}
        </section>
      ) : null}

      {/* Controls — sticky BELOW the AppShell header (h-14, sticky top-0),
          solid, so it never slides under the header or lets a section
          heading show through it while scrolling. Collapsed by default to
          one row (search only): the toggles + department pills live in
          the expandable part, opened by the chevron in the search row, so
          the search keeps working while collapsed. */}
      <div id="catalog-controls" ref={stickyCardRef} className="sticky top-14 z-10 mb-5 rounded-xl border border-border bg-surface p-3 shadow-sm">
        <div>
        {/* Search takes its own row on a phone (basis-full) so the chevron
            is never pushed off the right edge; the row is one line again
            at sm+. The search box is min-w-0 throughout so the input
            shrinks instead of forcing the row wider than the screen. */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-w-0 flex-[1_1_100%] items-center gap-2.5 rounded-lg border border-border bg-surface px-3 sm:flex-1">
            <Icon name="search" size={16} className="shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search methods…"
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
            aria-controls="catalog-filters"
            aria-label={filtersOpen ? "Hide filters" : "Show filters"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors hover:text-text"
          >
            <Icon name="chevron-down" size={18} className={filtersOpen ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>
        </div>

        {filtersOpen ? (
        <div id="catalog-filters">
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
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
          {category ? (
            <button
              type="button"
              onClick={() => setPackOnly((v) => !v)}
              aria-pressed={packOnly}
              title={`Show only the ${packCount} methods citing ${category.standardsNote}`}
              className={[
                "flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors",
                packOnly ? "border-primary bg-primary-soft text-primary" : "border-border text-muted hover:text-text",
              ].join(" ")}
            >
              <Icon name="globe" size={15} />
              Your pack
            </button>
          ) : null}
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
            {activeDomain ? (domains.find((d) => d.key === activeDomain)?.name ?? activeDomain) : ""}
          </span>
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
            <DomainSection
              key={d.key}
              domain={d}
              items={items}
              headingRef={(el) => {
                headingRefs.current.set(d.key, el);
              }}
              favourites={favourites}
              onToggleFavourite={onToggleFavourite}
              onOpenMethod={onOpenMethod}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DomainSection({
  domain: d,
  items,
  headingRef,
  favourites,
  onToggleFavourite,
  onOpenMethod,
}: {
  domain: Domain;
  items: Method[];
  headingRef: (el: HTMLHeadingElement | null) => void;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
}) {
  const liveCount = items.filter((m) => m.status === "live").length;
  return (
    <section>
      <div className="mb-3 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-primary">
          <Icon name={d.icon} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 ref={headingRef} className="text-base font-semibold tracking-tight">{d.name}</h2>
            <span className="mono text-xs text-faint">
              {items.length} method{items.length === 1 ? "" : "s"}
              {liveCount > 0 ? ` · ${liveCount} live` : ""}
            </span>
          </div>
          <p className="text-sm text-muted">{d.blurb}</p>
        </div>
      </div>
      {/* One department's cards flow in the page — NO nested scroll
          container here. Until 2026-12-03 each department's cards
          scrolled inside their own 560px-tall overflow-y-auto block
          ("so the catalog stays compact"), the same construction that
          hung the Learn level cards on a phone: a scroll gesture
          landing on a department's grid went into the inner block
          instead of the page, so a card could sit pinned mid-viewport
          for pages of scrolling and cards clipped at the block's
          bottom edge rendered as a footer-only strip, then a blank
          strip, before releasing. The catalog is one long page now —
          longer, but every card scrolls normally with its section and
          nothing can hang or be skipped. The headings and cards
          themselves never stick; the only pinned label is the single
          compact department strip inside the sticky controls card
          above (driven by scroll, never a sticky heading). */}
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((m) => (
          <MethodCard
            key={m.id}
            method={m}
            favourite={favourites.includes(m.id)}
            onToggleFavourite={onToggleFavourite}
            onOpenMethod={onOpenMethod}
          />
        ))}
      </div>
    </section>
  );
}

function ShortcutSection({
  title,
  icon,
  methods,
  favourites,
  onToggleFavourite,
  onOpenMethod,
  className = "mb-6",
}: {
  title: string;
  icon: Parameters<typeof Icon>[0]["name"];
  methods: Method[];
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
  // The Recently used wrapper carries the bottom margin itself (it also
  // holds the View-all button), so it passes "" here — otherwise the two
  // margins stack.
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
        <Icon name={icon} size={14} />
        {title}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {methods.map((m) => (
          <MethodCard
            key={m.id}
            method={m}
            favourite={favourites.includes(m.id)}
            onToggleFavourite={onToggleFavourite}
            onOpenMethod={onOpenMethod}
          />
        ))}
      </div>
    </section>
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
