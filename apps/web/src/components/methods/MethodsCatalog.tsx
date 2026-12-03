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
  // past the bottom of the controls card. It is null at the top of the
  // page, so the full heading always shows normally in the flow first;
  // it swaps exactly when the next heading passes the edge. The strip
  // is measured EXCLUDING itself (searchCardRef wraps only the search
  // row + filters), so its appearing never moves the edge it is judged
  // against.
  const [activeDomain, setActiveDomain] = useState<string | null>(null);
  const searchCardRef = useRef<HTMLDivElement>(null);
  const headingRefs = useRef(new Map<string, HTMLHeadingElement | null>());
  const computeActiveDomain = useCallback(() => {
    const card = searchCardRef.current;
    if (!card) return;
    const edge = card.getBoundingClientRect().bottom;
    let current: string | null = null;
    for (const d of domains) {
      const h = headingRefs.current.get(d.key);
      if (h && h.getBoundingClientRect().top < edge) current = d.key;
    }
    setActiveDomain((prev) => (prev === current ? prev : current));
  }, [domains]);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(computeActiveDomain);
    };
    computeActiveDomain();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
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
            <Link href="/settings" className="normal-case font-medium tracking-normal text-primary hover:underline">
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
                  <Link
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

      {/* Favourites + recently used — your shortcuts, above the search. */}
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
        <ShortcutSection
          title="Recently used"
          icon="clock"
          methods={recentMethods}
          favourites={favourites}
          onToggleFavourite={onToggleFavourite}
          onOpenMethod={onOpenMethod}
        />
      ) : null}

      {/* Controls — sticky BELOW the AppShell header (h-14, sticky top-0),
          solid, so it never slides under the header or lets a section
          heading show through it while scrolling. Collapsed by default to
          one row (search only): the toggles + department pills live in
          the expandable part, opened by the chevron in the search row, so
          the search keeps working while collapsed. */}
      <div id="catalog-controls" className="sticky top-14 z-10 mb-5 rounded-xl border border-border bg-surface p-3 shadow-sm">
        <div ref={searchCardRef}>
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
            appears only once a heading has scrolled past the controls
            card's bottom edge, and swaps the moment the next heading
            passes it. */}
        {activeDomain !== null ? (
          <div data-active-domain={activeDomain} className="mt-3 border-t border-border pt-2.5" aria-live="polite">
            <span className="text-xs font-semibold">
              {domains.find((d) => d.key === activeDomain)?.name ?? activeDomain}
            </span>
          </div>
        ) : null}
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
}: {
  title: string;
  icon: Parameters<typeof Icon>[0]["name"];
  methods: Method[];
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
}) {
  return (
    <section className="mb-6">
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

function MethodCard({
  method: m,
  favourite,
  onToggleFavourite,
  onOpenMethod,
}: {
  method: Method;
  favourite: boolean;
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
}) {
  const live = m.status === "live";
  const tryHref =
    live && m.href ? (`${m.href}${m.href.includes("?") ? "&" : "?"}try=1` as Route) : null;

  // The star sits OUTSIDE the card link (a button inside an anchor is invalid
  // HTML), so the header row is not part of the link; the title/summary area
  // links to the wizard, and Try it / Run are explicit footer links.
  const body = (
    <>
      <h3 className="break-words font-semibold leading-snug">{m.name}</h3>
      <p className="break-words text-sm leading-relaxed text-muted">{m.summary}</p>

      {/* Outputs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[0.7rem] font-medium text-faint">Returns</span>
        {m.outputs.map((o) => (
          <span key={o} className="mono rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.72rem] text-text/80">
            {o}
          </span>
        ))}
      </div>
    </>
  );

  return (
    // min-w-0: a grid item defaults to min-width auto, so a card whose
    // content is wider than its column refuses to shrink and its text runs
    // off the right edge instead of wrapping.
    <div className="card flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-faint">{m.category}</p>
          {live ? (
            <Chip variant="verified" icon="cpu">Live</Chip>
          ) : (
            <Chip variant="neutral">Planned</Chip>
          )}
        </div>
        <button
          type="button"
          onClick={() => onToggleFavourite(m.id)}
          aria-pressed={favourite}
          aria-label={favourite ? `Remove ${m.name} from favourites` : `Save ${m.name} as a favourite`}
          title={favourite ? "Remove from favourites" : "Save as favourite"}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-md transition-colors hover:bg-surface-2"
        >
          <Icon
            name="star"
            size={17}
            fill={favourite ? "currentColor" : "none"}
            className={favourite ? "text-warning" : "text-faint"}
          />
        </button>
      </div>

      {live && m.href ? (
        <Link
          href={m.href as Route}
          onClick={() => onOpenMethod(m.id)}
          aria-label={`Run ${m.name}`}
          className="flex min-w-0 flex-1 flex-col gap-3"
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-3">{body}</div>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-1">
        {/* Standards cited up front */}
        <div className="flex min-w-0 flex-wrap gap-1">
          {m.standards.map((s) => (
            <Chip key={s} variant="citation">{s}</Chip>
          ))}
        </div>
        {live && m.href ? (
          <span className="flex shrink-0 items-center gap-2">
            {tryHref ? (
              <Link
                href={tryHref}
                onClick={() => onOpenMethod(m.id)}
                className="btn btn-ghost h-9"
                title="Open the wizard with the worked example's values filled in"
              >
                <Icon name="play" size={15} /> Try it
              </Link>
            ) : null}
            <Link
              href={m.href as Route}
              onClick={() => onOpenMethod(m.id)}
              aria-label={`Run ${m.name}`}
              className="btn btn-primary h-9"
            >
              <Icon name="play" size={15} /> Run
            </Link>
          </span>
        ) : (
          <span className="inline-flex h-9 shrink-0 flex-col items-end justify-center gap-0.5 rounded-md border border-dashed border-border px-3 text-xs text-faint">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={14} /> Coming soon
            </span>
            {/* Expected live date (shutdown re-run improvement, Kofi): the
                date when one is known, "date not set" when it isn't — never
                invented. No planned method has a date today. */}
            <span>Expected live: {m.expectedLive ?? "date not set"}</span>
          </span>
        )}
      </div>
    </div>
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
