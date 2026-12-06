"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import type { CourseMeta, CourseProgress, CurriculumGap, CurriculumLevel } from "@/lib/data/learn";
import {
  CURRICULUM_GAPS,
  CURRICULUM_LEVELS,
  CURRICULUM_PATH,
  LEVEL_VARIANT,
  courseStatusChipLabel,
  curriculumIndex,
  curriculumTitle,
} from "@/lib/data/learn";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { ProgressRing } from "./ProgressRing";
import { pickFeaturedCourses } from "@/lib/learn/featured-course";

/**
 * CourseCatalog — the Learn hub, presented as the curriculum path.
 *
 * Learn follows the NUC BMAS B.Eng Civil Engineering progression: 100 level
 * foundations → 200 level basics → 300 level core analysis → 400 level
 * design & application → 500 level capstone design & practice. Courses are
 * grouped by year and ordered along the path (dependencies first); each card
 * shows its prerequisites and its step on the path. Nothing is hard-locked
 * behind a prerequisite — the path is the recommended order, not a gate.
 *
 * Availability stays honest (fix #5): the summary line and every level
 * header name the available / coming / planned split, and the counts always
 * reconcile to the totals. "Soon" courses are authored but not yet published;
 * "Planned" entries are BMAS topics with no course written yet — they are
 * not courses, never link anywhere, and exist so the next course builds know
 * what to write. "Not published" courses are DB rows whose status is null
 * (publish never ran) — they are not "coming soon", and the card says so.
 *
 * Search + filters are live, client-side, and never disturb the path: a
 * filtered view shows the matching entries in path order, the "Step N of 30"
 * labels stay absolute (they name a course's place on the full path, not its
 * position in the filtered list), and the level counts describe what is
 * shown. While a filter is active the "continue" slider hides, so the
 * featured courses join the grid instead of vanishing from the results.
 */

type StatusFilter = "all" | "available" | "soon" | "planned" | "unpublished";

/** Every word of the query must appear as a substring of title + summary +
 *  domain — the same rule as the ⌘K palette, so a multi-word search narrows
 *  instead of merely re-sorting. */
function matchesQuery(text: string, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = text.toLowerCase();
  return needle.split(/\s+/).every((word) => hay.includes(word));
}

/**
 * The strip decision, pure so it can be tested without a browser: given the
 * section headings in CANONICAL order (top to bottom) and the edge (the
 * bottom of the sticky card — the VISIBLE card bottom, strip included),
 * the active level is the LAST heading whose top has passed the
 * edge — strictly above it. A heading exactly ON the edge has not passed
 * it yet, so `top < edge`, never `<=`.
 *
 * Headings with no live element (a section filtered out of the list) carry
 * top Infinity and can never count — they are skipped, never guessed.
 */
export function activeLevelAtEdge(
  headings: { key: CurriculumLevel; top: number }[],
  edge: number,
): CurriculumLevel | null {
  let current: CurriculumLevel | null = null;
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
 * the value passed to setActiveLevel in the same breath, so the next
 * React render produces identical DOM (same text, same attribute, same
 * hidden flag). The caller only invokes this when the value actually
 * changed, so no DOM node is touched on scrolls that change nothing.
 * The nodes are typed structurally so the helper is unit-testable with
 * plain fake elements — no browser needed.
 *
 * The strip label is two nodes, not one, because the level ("200 level")
 * and its title ("— The discipline's basics") carry different styles
 * (semibold vs muted) — the write updates both so the visible text is
 * byte-identical to the React render.
 */
export function syncStripDom(
  nodes: {
    container: {
      hidden: boolean;
      setAttribute: (name: string, value: string) => void;
      removeAttribute: (name: string) => void;
    };
    levelLabel: { textContent: string | null };
    titleLabel: { textContent: string | null };
  } | null,
  level: CurriculumLevel | null,
  title: string,
): void {
  if (!nodes) return;
  const { container, levelLabel, titleLabel } = nodes;
  container.hidden = level === null;
  if (level === null) {
    container.removeAttribute("data-active-level");
    levelLabel.textContent = "";
    titleLabel.textContent = "";
  } else {
    container.setAttribute("data-active-level", String(level));
    levelLabel.textContent = `${level} level`;
    titleLabel.textContent = ` — ${title}`;
  }
}

export function CourseCatalog({
  courses,
  progressMap,
}: {
  courses: CourseMeta[];
  progressMap: Record<string, CourseProgress>;
}) {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<string>("all");
  const [level, setLevel] = useState<CurriculumLevel | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  // The search card is collapsed by default: search only. The chevron
  // opens the three filter rows; it stays in the search row so it is
  // always reachable, and the search keeps working while collapsed.
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Compact level strip: ONE pinned label ("200 level — The discipline's
  // basics") saying which level the user is in. It is NOT a sticky
  // heading — the section headings themselves never stick: a sticky
  // heading per section is what hung the cards (2026-12-03, the level
  // grids' nested scroll blocks). Instead the strip lives inside the
  // sticky search card, under the search row, and its text follows the
  // scroll: the active level is the last section whose heading has
  // scrolled past the bottom of the sticky card. It is null at the top
  // of the page, so the full heading always shows normally in the flow
  // first; it swaps exactly when the next heading touches the card's
  // bottom edge, and the previous level's strip never outlives its
  // section.
  //
  // The edge is the sticky search card's FULL bottom (stickyCardRef
  // sits on the card itself, strip included) — the visible bottom edge
  // the user sees. The old edge (bottom of the search row + filters,
  // strip excluded) sat ~40px ABOVE the visible card bottom (the strip
  // adds mt-3 + border + pt-2.5 + one text line); a heading had to
  // travel that extra distance under the card before the flip — the
  // same 0.05–0.10-screen residual lag the 2026-12-03 live check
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
  //   (`CURRICULUM_LEVELS`) — never the heading map's registration
  //   order. A map's insertion order is a runtime accident (ref attach
  //   order); the canonical list is the document order.
  //   (2) The scroll handler computes SYNCHRONOUSLY — no
  //   animation-frame deferral — AND writes the strip straight to the
  //   DOM (syncStripDom) the moment the value changes. State updates
  //   from scroll handlers are batched and can land after the scroll
  //   step that caused them; the direct write means the strip text is
  //   correct on screen in the same handler run, whatever React's
  //   commit timing. The compute reads ~5 rects and only ever sets
  //   state (or touches the DOM) when the level actually changes
  //   (the guards below bail out otherwise), so there is no layout
  //   thrash and no re-render storm on scroll.
  const [activeLevel, setActiveLevel] = useState<CurriculumLevel | null>(null);
  const stickyCardRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const stripLevelRef = useRef<HTMLSpanElement>(null);
  const stripTitleRef = useRef<HTMLSpanElement>(null);
  // Last level written to the strip DOM by the imperative path — the
  // scroll handler touches the DOM only when the value actually changes.
  const lastStripRef = useRef<CurriculumLevel | null>(null);
  const headingRefs = useRef(new Map<CurriculumLevel, HTMLHeadingElement | null>());
  // Continue slider state — which of the (up to) three featured courses
  // is on screen. The track is a scroll-snap row, so a swipe moves it;
  // the dots/arrows scroll it programmatically to the same positions.
  const [slide, setSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const computeActiveLevel = useCallback(() => {
    const card = stickyCardRef.current;
    if (!card) return;
    const edge = card.getBoundingClientRect().bottom;
    const headings = CURRICULUM_LEVELS.map(({ level: lv }) => {
      const h = headingRefs.current.get(lv);
      return { key: lv, top: h ? h.getBoundingClientRect().top : Number.POSITIVE_INFINITY };
    });
    const next = activeLevelAtEdge(headings, edge);
    if (next !== lastStripRef.current) {
      lastStripRef.current = next;
      syncStripDom(
        stripRef.current && stripLevelRef.current && stripTitleRef.current
          ? { container: stripRef.current, levelLabel: stripLevelRef.current, titleLabel: stripTitleRef.current }
          : null,
        next,
        next ? (CURRICULUM_LEVELS.find((l) => l.level === next)?.title ?? "") : "",
      );
    }
    setActiveLevel((prev) => (prev === next ? prev : next));
  }, []);
  useEffect(() => {
    computeActiveLevel();
    window.addEventListener("scroll", computeActiveLevel, { passive: true });
    window.addEventListener("resize", computeActiveLevel);
    return () => {
      window.removeEventListener("scroll", computeActiveLevel);
      window.removeEventListener("resize", computeActiveLevel);
    };
  }, [computeActiveLevel]);

  const filtering = query.trim() !== "" || domain !== "all" || level !== "all" || status !== "all";
  const clearAll = () => {
    setQuery("");
    setDomain("all");
    setLevel("all");
    setStatus("all");
  };
  // Recompute the strip when the list or the search card's height
  // changes without a scroll (filtering, opening/closing the filters).
  // No-JS readers never get a strip — the page works fully without it.
  useEffect(() => {
    computeActiveLevel();
  }, [computeActiveLevel, filtering, filtersOpen]);

  const byCourse = progressMap;

  const available = courses.filter((c) => c.status === "available");
  const soon = courses.filter((c) => c.status === "soon");
  // Rows whose status is null in the DB (publish never ran) — labelled
  // "Not published yet", never "Coming soon" (audit finding #16).
  const unpublished = courses.filter((c) => c.status === "unpublished");

  // Departments present in the path (courses + planned topics), for the
  // filter pills — derived from the data, never hardcoded.
  const domains = [...new Set([...courses.map((c) => c.domain), ...CURRICULUM_GAPS.map((g) => g.domain)])].sort();

  // The Continue slider features the last THREE qualifying courses
  // (see lib/learn/featured-course): started but incomplete, or lessons
  // done but test not taken — never a test-taken course, never one never
  // opened. Empty hides the banner (no first-course fallback).
  const featured = pickFeaturedCourses(available, byCourse, 3);
  const featuredIds = new Set(featured.map((c) => c.id));

  const pctFor = (course: CourseMeta): number => {
    const p = byCourse[course.id];
    return p ? Math.round((p.completedLessons.length / course.lessonCount) * 100) : 0;
  };

  const goToSlide = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(featured.length - 1, i));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
    setSlide(clamped);
  };
  const onTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setSlide((prev) => {
      const next = Math.min(Math.round(track.scrollLeft / track.clientWidth), featured.length - 1);
      return prev === next ? prev : next;
    });
  };
  // Keep the dot state honest when the featured list changes length.
  useEffect(() => {
    setSlide((prev) => Math.min(prev, Math.max(0, featured.length - 1)));
  }, [featured.length]);

  // "Step N of 30 on the path" — N counts courses + planned topics together.
  const stepLabel = (id: string): string =>
    `Step ${curriculumIndex(id) + 1} of ${CURRICULUM_PATH.length} on the path`;

  const requiresLabel = (ids: string[]): string => {
    if (ids.length === 0) return "No prerequisites";
    const titles = ids.map((id) => curriculumTitle(id) ?? id);
    return `Requires: ${titles.join(", ")}`;
  };

  const buildsOnLabel = (ids: string[]): string => {
    if (ids.length === 0) return "Start of a thread — no prerequisites";
    const titles = ids.map((id) => curriculumTitle(id) ?? id);
    return `Builds on: ${titles.join(", ")}`;
  };

  type PathEntry = { kind: "course"; course: CourseMeta } | { kind: "gap"; gap: CurriculumGap };

  const entryStatus = (entry: PathEntry): Exclude<StatusFilter, "all"> =>
    entry.kind === "gap" ? "planned" : entry.course.status;

  // The featured courses already have their own slider above — showing
  // them again in the grid below puts them on the page twice. Level
  // headers still count them (slider + grid together list every course).
  // While filtering the slider hides, so the featured courses join the
  // grid instead of vanishing.
  const pool = filtering ? available : available.filter((c) => !featuredIds.has(c.id));

  const matchesEntry = (entry: PathEntry): boolean => {
    if (status !== "all" && entryStatus(entry) !== status) return false;
    const entryDomain = entry.kind === "course" ? entry.course.domain : entry.gap.domain;
    if (domain !== "all" && entryDomain !== domain) return false;
    const text =
      entry.kind === "course"
        ? `${entry.course.title} ${entry.course.summary} ${entry.course.domain}`
        : `${entry.gap.title} ${entry.gap.summary} ${entry.gap.domain}`;
    return matchesQuery(text, query);
  };

  const levelEntries = (lv: CurriculumLevel): PathEntry[] => {
    if (level !== "all" && lv !== level) return [];
    const entries: PathEntry[] = [
      ...pool.filter((c) => c.curriculumLevel === lv).map((course) => ({ kind: "course" as const, course })),
      ...soon.filter((c) => c.curriculumLevel === lv).map((course) => ({ kind: "course" as const, course })),
      ...unpublished.filter((c) => c.curriculumLevel === lv).map((course) => ({ kind: "course" as const, course })),
      ...CURRICULUM_GAPS.filter((g) => g.level === lv).map((gap) => ({ kind: "gap" as const, gap })),
    ];
    entries.sort((a, b) => curriculumIndex(a.kind === "course" ? a.course.id : a.gap.id) - curriculumIndex(b.kind === "course" ? b.course.id : b.gap.id));
    return entries.filter(matchesEntry);
  };

  // One section per year, 100 → 500, entries in path order; empty levels drop
  // out (including, under a level filter, every level but the chosen one).
  const sections = CURRICULUM_LEVELS.map(({ level: lv, title, blurb }) => ({
    level: lv,
    title,
    blurb,
    entries: levelEntries(lv),
  })).filter((s) => s.entries.length > 0);
  const filteredTotal = sections.reduce((n, s) => n + s.entries.length, 0);

  // When nothing is filtered these are the honest totals (the featured
  // courses count here even though the slider shows them, not the grid). While
  // filtering they describe the entries actually shown.
  const levelCounts = (lv: CurriculumLevel, entries: PathEntry[]): string => {
    const parts: string[] = [];
    if (!filtering) {
      const a = available.filter((c) => c.curriculumLevel === lv).length;
      const s = soon.filter((c) => c.curriculumLevel === lv).length;
      const u = unpublished.filter((c) => c.curriculumLevel === lv).length;
      const g = CURRICULUM_GAPS.filter((g) => g.level === lv).length;
      if (a > 0) parts.push(`${a} available`);
      if (s > 0) parts.push(`${s} coming`);
      if (u > 0) parts.push(`${u} not published`);
      if (g > 0) parts.push(`${g} planned`);
    } else {
      const a = entries.filter((e) => entryStatus(e) === "available").length;
      const s = entries.filter((e) => entryStatus(e) === "soon").length;
      const u = entries.filter((e) => entryStatus(e) === "unpublished").length;
      const g = entries.filter((e) => entryStatus(e) === "planned").length;
      if (a > 0) parts.push(`${a} available`);
      if (s > 0) parts.push(`${s} coming`);
      if (u > 0) parts.push(`${u} not published`);
      if (g > 0) parts.push(`${g} planned`);
    }
    return parts.join(" · ");
  };

  return (
    <div className="space-y-6">
      {/* Continue slider — the last three qualifying courses, most
          recent first, one per slide. Hidden while a filter is active, so
          the featured courses are findable in the grid below instead.
          The track is a scroll-snap row (touch swipe on phones); the
          dots + arrow icons move it the same way. With a single course
          the controls hide — there is nothing to slide to. */}
      {featured.length > 0 && !filtering ? (
        <div className="blueprint card overflow-hidden fade-in">
          <div
            ref={trackRef}
            onScroll={onTrackScroll}
            className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Continue where you left off"
          >
            {featured.map((course) => {
              const p = byCourse[course.id];
              const pct = pctFor(course);
              return (
                <div key={course.id} className="w-full shrink-0 snap-center">
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Chip variant={p?.passed ? "verified" : pct > 0 ? "info" : "neutral"}>
                        {p?.passed ? "Passed" : pct > 0 ? "Continue" : "Start here"}
                      </Chip>
                      <h2 className="mt-2 text-lg font-semibold">{course.title}</h2>
                      <p className="mt-1 max-w-md text-sm text-muted">{course.summary}</p>
                      <p className="mt-2 text-xs text-muted">
                        {course.curriculumLevel} level · {stepLabel(course.id)}
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-surface-2">
                          <div
                            className={`h-full rounded-full ${p?.passed ? "bg-accent" : "bg-primary"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="mono text-xs text-muted">
                          {`${p?.completedLessons.length ?? 0}/${course.lessonCount} lessons`}
                        </span>
                      </div>
                    </div>
                    <Link prefetch={false} href={`/learn/${course.id}` as Route} className="btn btn-primary h-11 shrink-0 px-5">
                      {p?.passed ? "Review" : pct > 0 ? "Resume" : "Begin"}
                      <Icon name="arrow-right" size={17} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          {featured.length > 1 ? (
            <div className="flex items-center justify-between border-t border-border px-4 py-2">
              <button
                type="button"
                onClick={() => goToSlide(slide - 1)}
                disabled={slide === 0}
                aria-label="Previous course"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text disabled:opacity-40"
              >
                <Icon name="arrow-left" size={16} />
              </button>
              <div className="flex items-center gap-2" role="tablist" aria-label="Continue courses">
                {featured.map((course, i) => (
                  <button
                    key={course.id}
                    type="button"
                    role="tab"
                    aria-selected={i === slide}
                    aria-label={`Go to ${course.title}`}
                    onClick={() => goToSlide(i)}
                    className={`h-2 rounded-full transition-all ${i === slide ? "w-5 bg-primary" : "w-2 bg-border"}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToSlide(slide + 1)}
                disabled={slide === featured.length - 1}
                aria-label="Next course"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-text disabled:opacity-40"
              >
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Search + filters — live, client-side, no page reload. Collapsed
          by default to one row (search only): the full card used to take
          ~280px of phone height before the first course. The chevron opens
          the three filter rows and stays in the search row, so it is always
          reachable; the search input lives outside the expandable part, so
          typing and filtering work while collapsed. Sticky at all widths,
          top-14 — flush under the 56px app header (the old sm:top-2 slid
          the bar under the header) — with a SOLID background, so cards
          scrolling under it never show through. The bar is short in both
          states — one row collapsed, filters only when the user asked for
          them — so unlike the old always-tall bar it never covers a big
          slice of the page, and the compact level strip below it is part
          of the same sticky card, never overlapping it. */}
      <div ref={stickyCardRef} className="rounded-xl border border-border bg-surface p-3 sticky top-14 z-10">
        <div>
        <div className="flex items-center gap-2.5">
          <div className="flex flex-1 items-center gap-2.5 rounded-lg border border-border bg-surface px-3">
            <Icon name="search" size={16} className="shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses — try 'beam', 'soil', 'Manning'…"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
              aria-label="Search courses"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="shrink-0 text-faint hover:text-text">
                <Icon name="x" size={15} />
              </button>
            ) : null}
          </div>
          {filtering ? (
            <button
              type="button"
              onClick={clearAll}
              className="flex h-11 shrink-0 items-center rounded-lg border border-border px-3 text-sm font-medium text-muted transition-colors hover:text-text"
            >
              Clear
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="learn-filters"
            aria-label={filtersOpen ? "Hide filters" : "Show filters"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors hover:text-text"
          >
            <Icon name="chevron-down" size={18} className={filtersOpen ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>
        </div>

        {filtersOpen ? (
        <div id="learn-filters">
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by curriculum level">
          <Pill active={level === "all"} onClick={() => setLevel("all")}>
            All levels
          </Pill>
          {CURRICULUM_LEVELS.map(({ level: lv }) => (
            <Pill key={lv} active={level === lv} onClick={() => setLevel(lv)}>
              {lv} level
            </Pill>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          <Pill active={status === "all"} onClick={() => setStatus("all")}>
            All statuses
          </Pill>
          <Pill active={status === "available"} onClick={() => setStatus("available")}>
            Available
          </Pill>
          <Pill active={status === "soon"} onClick={() => setStatus("soon")}>
            Coming
          </Pill>
          <Pill active={status === "unpublished"} onClick={() => setStatus("unpublished")}>
            Not published
          </Pill>
          <Pill active={status === "planned"} onClick={() => setStatus("planned")}>
            Planned
          </Pill>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by department">
          <Pill active={domain === "all"} onClick={() => setDomain("all")}>
            All departments
          </Pill>
          {domains.map((d) => (
            <Pill key={d} active={domain === d} onClick={() => setDomain(d)}>
              {d}
            </Pill>
          ))}
        </div>
        </div>
        ) : null}
        </div>
        {/* Compact level strip — the single pinned label saying which
            level the user is in. It lives in this sticky card (never a
            sticky heading of its own), below the search card, so it can
            never overlap the search card or hang like the level cards
            did. It reads the new level the moment its heading touches
            the sticky card's bottom edge, and swaps back the moment the
            heading emerges from under the card. The container is
            always mounted (hidden while no heading has passed, so the
            full heading still shows normally in the flow first) so
            the scroll handler can write the strip text straight to
            the DOM the moment the value changes — see syncStripDom. */}
        <div
          ref={stripRef}
          data-active-level={activeLevel ?? undefined}
          hidden={activeLevel === null}
          className="mt-3 border-t border-border pt-2.5"
          aria-live="polite"
        >
          <span ref={stripLevelRef} className="text-xs font-semibold">
            {activeLevel ? `${activeLevel} level` : ""}
          </span>
          <span ref={stripTitleRef} className="text-xs text-muted">
            {activeLevel ? ` — ${CURRICULUM_LEVELS.find((l) => l.level === activeLevel)?.title ?? ""}` : ""}
          </span>
        </div>
      </div>

      {/* The path, in one line — the available / coming / planned split is
          explicit here and reconciles to the totals below. While filtering it
          names how many path entries match instead. */}
      {filtering ? (
        <p className="text-sm text-muted">
          {filteredTotal} of {CURRICULUM_PATH.length} path entries match your filters.{" "}
          <button type="button" onClick={clearAll} className="font-medium text-primary hover:underline">
            Clear filters
          </button>
        </p>
      ) : (
        <p className="text-sm text-muted">
          {`Follow the NUC BMAS B.Eng path — 100 level foundations to 500 level design. ${courses.length} ${courses.length === 1 ? "course" : "courses"} in total on a ${CURRICULUM_PATH.length}-step path: ${available.length} available now · ${soon.length} coming${unpublished.length > 0 ? ` · ${unpublished.length} not published` : ""} · ${CURRICULUM_GAPS.length} more topics planned.`}
        </p>
      )}

      {/* Results */}
      {filtering && filteredTotal === 0 ? (
        <div className="card py-16 text-center text-sm text-muted">
          No courses match{query.trim() ? ` “${query.trim()}”` : ""}. Try a broader term or a different filter.
          <div className="mt-4">
            <button type="button" onClick={clearAll} className="btn btn-ghost h-9">
              Clear filters
            </button>
          </div>
        </div>
      ) : (
        sections.map(({ level: lv, title, blurb, entries }) => {
          return (
            <section key={lv} aria-label={`${lv} level — ${title}`}>
              <h2 ref={(el) => { headingRefs.current.set(lv, el); }} className="text-base font-semibold">
                {lv} level — {title}
              </h2>
              <p className="mt-0.5 text-sm text-muted">{blurb}</p>
              <p className="mb-3 mt-1 text-xs font-semibold uppercase tracking-wider text-faint">
                {levelCounts(lv, entries)}
              </p>
              {/* One level's cards flow in the page — NO nested scroll
                  container here. Until 2026-12-03 each level's cards scrolled
                  inside their own 560px-tall overflow-y-auto block ("so the
                  hub stays compact"), and on a phone that block hijacked the
                  page's scrolling: a scroll gesture landing on a level's grid
                  went into the inner block instead of the page, so a card
                  could sit pinned mid-viewport for pages of scrolling (the
                  100-level "Engineering mathematics" card hung at the top
                  through the whole 200 level, and "Concrete strength" +
                  "Materials lab" were unreachable by small-step scrolling),
                  and cards clipped at the block's bottom edge rendered as a
                  footer-only strip, then a blank strip, before releasing.
                  The hub is one long page now — longer, but every card
                  scrolls normally with its section and nothing can hang or
                  be skipped. The headings and cards themselves never stick;
                  the only pinned label is the single compact level strip
                  inside the sticky search card above (driven by scroll,
                  never a sticky heading). */}
              <div className="grid gap-3 sm:grid-cols-2">
                {entries.map((entry, i) => {
                  if (entry.kind === "gap") {
                    const g = entry.gap;
                    return (
                      <div key={g.id} className="card flex items-start gap-3 p-4 opacity-80">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-faint">
                          <Icon name={g.icon} size={17} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-sm font-medium">{g.title}</h3>
                            <Chip variant="neutral">Planned</Chip>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{g.summary}</p>
                          <p className="mt-1.5 text-[0.7rem] text-faint">
                            {stepLabel(g.id)} · {buildsOnLabel(g.dependsOn)}
                          </p>
                          <span className="mt-1.5 inline-block text-[0.7rem] font-medium text-faint">
                            {g.domain} · {g.level} level · Not yet written
                          </span>
                        </div>
                      </div>
                    );
                  }
                  const c = entry.course;
                  const p = byCourse[c.id];
                  if (c.status !== "available") {
                    return (
                      <div key={c.id} className="card flex items-start gap-3 p-4 opacity-80">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-faint">
                          <Icon name={c.icon} size={17} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-sm font-medium">{c.title}</h3>
                            <span className="flex shrink-0 items-center gap-1.5">
                              <Chip variant="neutral">
                                {courseStatusChipLabel(c.status)}
                              </Chip>
                              <Icon name="lock" size={14} className="shrink-0 text-faint" />
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{c.summary}</p>
                          <p className="mt-1.5 text-[0.7rem] text-faint">
                            {stepLabel(c.id)} · {requiresLabel(c.prerequisites)}
                          </p>
                          <span className="mt-1.5 inline-block text-[0.7rem] font-medium text-faint">
                            {c.domain} · {c.curriculumLevel} level
                            {c.status === "unpublished"
                              ? " · Publish reference content in Settings to make it available"
                              : ""}
                          </span>
                        </div>
                      </div>
                    );
                  }
                  const done = p?.completedLessons.length ?? 0;
                  const pct = Math.round((done / c.lessonCount) * 100);
                  const passed = Boolean(p?.passed);
                  return (
                    <Link prefetch={false}
                      key={c.id}
                      href={`/learn/${c.id}` as Route}
                      className={`card card-hover flex flex-col p-4 fade-in fade-in-${Math.min(i + 1, 3)}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
                          <Icon name={c.icon} size={19} />
                        </span>
                        <div className="flex items-center gap-2">
                          <Chip variant={LEVEL_VARIANT[c.level]}>{c.level}</Chip>
                          <ProgressRing pct={pct} tone={passed ? "accent" : "primary"} />
                        </div>
                      </div>
                      <h3 className="mt-3 font-semibold">{c.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">{c.summary}</p>
                      <p className="mt-2 text-xs text-faint">
                        {stepLabel(c.id)} · {requiresLabel(c.prerequisites)}
                      </p>

                      <div className="mono mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
                        <span className="inline-flex items-center gap-1">
                          <Icon name="learn" size={13} /> {c.lessonCount} lessons
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon name="target" size={13} /> {c.quizCount}-question test
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon name="award" size={13} /> {c.totalPoints} pts
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                        <span className="text-xs font-medium text-muted">
                          {c.domain} · {c.curriculumLevel} level
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                          {passed ? "Review" : pct > 0 ? "Continue" : "Start"}
                          <Icon name={passed ? "check" : "arrow-right"} size={15} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-fg" : "border-border text-muted hover:border-border-strong hover:text-text",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
