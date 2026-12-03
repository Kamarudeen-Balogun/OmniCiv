"use client";

import Link from "next/link";
import type { Route } from "next";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

type Tab = { seg: string; label: string; icon: IconName };

const TABS: Tab[] = [
  { seg: "", label: "Overview", icon: "home" },
  { seg: "data", label: "Data", icon: "table" },
  { seg: "analyses", label: "Analyses", icon: "beaker" },
  { seg: "insights", label: "Insights", icon: "sparkle" },
  { seg: "reports", label: "Reports", icon: "reports" },
  { seg: "settings", label: "Settings", icon: "settings" },
];

/**
 * Pure scroll state of the tab strip, from the scroller's measurements —
 * kept pure so the smoke can check the affordance logic headlessly. The
 * 4px slack is a rounding dead zone, so a 1px wobble never flashes a
 * chevron on or off.
 */
export function tabStripScrollState(m: {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
}): { canScrollLeft: boolean; canScrollRight: boolean } {
  const max = Math.max(0, m.scrollWidth - m.clientWidth);
  return { canScrollLeft: m.scrollLeft > 4, canScrollRight: m.scrollLeft < max - 4 };
}

/**
 * Per-project sub-navigation. Datasets, analyses and reports live INSIDE the
 * project here rather than as global tabs — this is what lets the workspace
 * scale to many projects each holding lots of content.
 *
 * On a phone the six tabs wrap into two rows of three, so the full set is
 * visible at a glance — no tab hides behind a scroll. At `sm` and above the
 * row is a single scrolling line (the old behaviour): it scrolls
 * horizontally when it genuinely cannot fit but never paints a scrollbar,
 * `no-scrollbar` keeps the swipe / scroll-wheel reachable while the bar
 * stays invisible. All six tabs stay in the row — none is dropped to make
 * it fit.
 *
 * A scrolling row with no affordance is undiscoverable on a phone (the
 * 2026-12-02 phone pass: Insights was a sliver, Reports/Settings
 * off-screen, no hint anything was hidden), so when the row overflows it
 * now shows a fade + a chevron button at each scrollable edge — the
 * button scrolls the strip by most of a page — and the strip itself
 * declares `touch-action: pan-x`, so a horizontal swipe scrolls the
 * strip instead of fighting the page scroll. The active tab is scrolled
 * into view on landing, so a deep link (e.g. …/reports) never opens on a
 * strip that hides where you are. When the row fits, nothing renders
 * beyond the row itself — the desktop layout is unchanged.
 *
 * The chevron buttons sit in their own gutter BESIDE the strip, never
 * on top of it. The first version overlaid them on the strip's edge, so
 * a tap on the edge tab hit the button and scrolled instead of
 * navigating (the 2026-12-02 re-check: Reports needed a second tap).
 * The fades stay overlaid — they are pointer-events-none, so they
 * cannot swallow a tap.
 */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname() ?? "";
  const base = `/projects/${projectId}`;
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLAnchorElement | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const s = tabStripScrollState({
      scrollLeft: el.scrollLeft,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    });
    setCanLeft(s.canScrollLeft);
    setCanRight(s.canScrollRight);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  // Keep the active tab visible when landing on (or navigating to) a tab
  // that starts off-screen. `block: "nearest"` leaves the page scroll
  // alone — only the strip moves.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
    updateScrollState();
  }, [pathname, updateScrollState]);

  const scrollStrip = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="mb-6 flex border-b border-border">
      {canLeft ? (
        <button
          type="button"
          aria-label="Scroll tabs left"
          onClick={() => scrollStrip(-1)}
          className="grid w-8 shrink-0 place-items-center text-muted transition-colors hover:text-text"
        >
          <Icon name="chevron-right" size={18} className="rotate-180" />
        </button>
      ) : null}
      <div className="relative min-w-0 flex-1">
        <div
          ref={scrollerRef}
          className="no-scrollbar grid grid-cols-3 gap-1 overflow-x-visible [touch-action:pan-x] sm:flex sm:flex-nowrap sm:overflow-x-auto"
        >
          {TABS.map((t) => {
            const href = (t.seg ? `${base}/${t.seg}` : base) as Route;
            const active = t.seg ? pathname === href : pathname === base;
            return (
              <Link
                key={t.seg || "overview"}
                href={href}
                ref={active ? activeRef : undefined}
                aria-current={active ? "page" : undefined}
                className={[
                  "relative flex items-center justify-center gap-2 whitespace-nowrap px-2 py-2.5 text-sm transition-colors sm:justify-start sm:px-3.5",
                  active ? "font-semibold text-primary" : "text-muted hover:text-text",
                ].join(" ")}
              >
                <Icon name={t.icon} size={16} />
                {t.label}
                {active ? (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
                ) : null}
              </Link>
            );
          })}
        </div>
        {canLeft ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[var(--bg)] to-transparent"
          />
        ) : null}
        {canRight ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[var(--bg)] to-transparent"
          />
        ) : null}
      </div>
      {canRight ? (
        <button
          type="button"
          aria-label="Scroll tabs right"
          onClick={() => scrollStrip(1)}
          className="grid w-8 shrink-0 place-items-center text-muted transition-colors hover:text-text"
        >
          <Icon name="chevron-right" size={18} />
        </button>
      ) : null}
    </div>
  );
}
