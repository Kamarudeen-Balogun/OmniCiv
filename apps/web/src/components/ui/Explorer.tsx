"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

export type FilterSpec<T> = { value: string; label: string; predicate: (item: T) => boolean };
export type SortSpec<T> = { value: string; label: string; compare: (a: T, b: T) => number };

type ExplorerProps<T> = {
  items: T[];
  getKey: (item: T) => string;
  getSearchText: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  filters?: FilterSpec<T>[];
  sorts?: SortSpec<T>[];
  defaultSort?: string;
  layout?: "grid" | "list";
  pageSize?: number;
  searchPlaceholder?: string;
  emptyLabel?: string;
  /** Rendered at the end of the toolbar (e.g. a "New" button). */
  toolbarEnd?: ReactNode;
  /** Rendered after the results grid but before pagination (e.g. a create tile). */
  appendTile?: ReactNode;
};

/**
 * Generic, search-first collection browser. Manages query / filter / sort /
 * pagination entirely client-side over an in-memory array, so any list in the
 * app becomes navigable at scale with one component. When the data source
 * becomes a paged server query, this same surface can call back instead.
 */
export function Explorer<T>({
  items,
  getKey,
  getSearchText,
  renderItem,
  filters,
  sorts,
  defaultSort,
  layout = "grid",
  pageSize = 9,
  searchPlaceholder = "Search…",
  emptyLabel = "Nothing matches your search.",
  toolbarEnd,
  appendTile,
}: ExplorerProps<T>) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const initialSort = defaultSort ?? sorts?.[0]?.value ?? "";
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(0);
  // The toolbar is collapsed by default: search only. The chevron opens
  // the filter pills; it stays in the search row so it is always
  // reachable, and the search keeps working while collapsed — the same
  // compact pattern as the Learn hub (2026-12-03). The sort select stays
  // in the search row beside the search (it is one compact control, not
  // a row of pills). When a filter, sort or query is active, a Clear
  // button in the search row resets everything, mirroring Learn.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasFilters = Boolean(filters && filters.length > 0);
  const filtering = query.trim() !== "" || filter !== "all" || sort !== initialSort;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = items.filter((item) => {
      const matchesQuery = !q || getSearchText(item).toLowerCase().includes(q);
      const spec = filters?.find((f) => f.value === filter);
      // Every filter's predicate runs, including "all" — the Reports
      // explorer's "all" means "live reports only" (archived hidden), so
      // "all" must not bypass its predicate. (The old code short-circuited
      // on value === "all" and showed archived reports under All.)
      const matchesFilter = !spec || spec.predicate(item);
      return matchesQuery && matchesFilter;
    });
    const sortSpec = sorts?.find((s) => s.value === sort);
    if (sortSpec) out = [...out].sort(sortSpec.compare);
    return out;
  }, [items, query, filter, sort, filters, sorts, getSearchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const clampedPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(clampedPage * pageSize, clampedPage * pageSize + pageSize);

  // Any control change returns to the first page.
  function onControlChange<V>(setter: (v: V) => void) {
    return (v: V) => {
      setter(v);
      setPage(0);
    };
  }

  return (
    <div>
      {/* Toolbar — one sticky card, collapsed by default. From sm up it
          sticks top-14, flush under the 56px app header, with a SOLID
          background, so cards scrolling under it never show through.
          On phones it is NOT sticky: the header plus this bar would eat
          ~120px of a small screen and the bar covered the top of the
          first card when scrolled (fix-list, 2026-12-06), so on mobile
          it scrolls away with the page instead. The search input takes
          the full first row on phones (basis-full) — sharing the row
          with the sort select squeezed it to ~90px and its placeholder
          read "Search datase…" — and the sort/filter controls wrap to
          the second row. */}
      <div className="z-10 mb-4 rounded-xl border border-border bg-surface p-3 shadow-sm sm:sticky sm:top-14">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-full sm:basis-0">
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => onControlChange(setQuery)(e.target.value)}
              placeholder={searchPlaceholder}
              className="input h-10 pl-9 placeholder:truncate"
              aria-label="Search"
            />
          </div>

          {sorts && sorts.length > 0 ? (
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => onControlChange(setSort)(e.target.value)}
                className="input h-10 w-auto cursor-pointer appearance-none pr-9"
                aria-label="Sort"
              >
                {sorts.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <Icon
                name="chevron-down"
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-faint"
              />
            </div>
          ) : null}

          {toolbarEnd}

          {filtering ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
                setSort(initialSort);
                setPage(0);
              }}
              className="flex h-11 shrink-0 items-center rounded-lg border border-border px-3 text-sm font-medium text-muted transition-colors hover:text-text"
            >
              Clear
            </button>
          ) : null}

          {hasFilters ? (
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-controls="explorer-filters"
              aria-label={filtersOpen ? "Hide filters" : "Show filters"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border text-muted transition-colors hover:text-text"
            >
              <Icon name="chevron-down" size={18} className={filtersOpen ? "rotate-180 transition-transform" : "transition-transform"} />
            </button>
          ) : null}
        </div>

        {hasFilters && filtersOpen ? (
          <div id="explorer-filters" className="mt-3 flex flex-wrap items-center gap-1.5">
            {filters!.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => onControlChange(setFilter)(f.value)}
                className={f.value === filter ? "chip chip-info" : "chip chip-neutral"}
              >
                {f.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Result count — below the sticky card (as on Learn), always
          visible, never inside the collapsible part. */}
      {hasFilters ? (
        <p className="mb-4 text-xs text-faint">
          <span className="mono">{filtered.length}</span>{" "}
          {filtered.length === 1 ? "result" : "results"}
        </p>
      ) : null}

      {/* Results */}
      {visible.length === 0 && !appendTile ? (
        <div className="card flex flex-col items-center justify-center gap-2 p-12 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-faint">
            <Icon name="search" size={20} />
          </span>
          <p className="text-sm text-muted">{emptyLabel}</p>
        </div>
      ) : layout === "grid" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, i) => (
            <div key={getKey(item)}>{renderItem(item, i)}</div>
          ))}
          {clampedPage === pageCount - 1 ? appendTile : null}
        </div>
      ) : (
        <div className="card divide-y divide-border overflow-hidden">
          {visible.map((item, i) => (
            <div key={getKey(item)}>{renderItem(item, i)}</div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pageCount > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-muted">
            Page <span className="mono">{clampedPage + 1}</span> of{" "}
            <span className="mono">{pageCount}</span>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-ghost h-9"
              disabled={clampedPage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-ghost h-9"
              disabled={clampedPage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
