/**
 * Method favourites + recently used — kept in the browser, never in the
 * database: they are personal shortcuts, not workspace data. All helpers
 * are storage-safe and no-op when localStorage is unavailable.
 *
 * Keys:
 * - `omniciv:favourite-methods` — string[] of method ids, most recent first.
 * - `omniciv:recent-methods` — string[] of method ids, most recent first,
 *   capped at 6.
 * - `omniciv:methods-catalog-visited` — "1" once the methods catalog page
 *   has been visited on this device (visiting the catalog counts as
 *   exploring it, even when no single method is opened).
 */

const FAVOURITES_KEY = "omniciv:favourite-methods";
const RECENT_KEY = "omniciv:recent-methods";
const CATALOG_VISIT_KEY = "omniciv:methods-catalog-visited";
const RECENT_MAX = 6;

function readList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string");
  } catch {
    return [];
  }
}

function writeList(key: string, value: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Best-effort.
  }
}

/** Favourited method ids, most recently favourited first. */
export function getFavouriteMethods(): string[] {
  return readList(FAVOURITES_KEY);
}

/** Toggle a favourite; returns the new favourited state. */
export function toggleFavouriteMethod(id: string): boolean {
  const current = readList(FAVOURITES_KEY);
  const next = current.includes(id) ? current.filter((s) => s !== id) : [id, ...current];
  writeList(FAVOURITES_KEY, next);
  return next.includes(id);
}

/** Recently opened method ids, most recent first (max 6). */
export function getRecentMethods(): string[] {
  return readList(RECENT_KEY);
}

/** Record a method as used — opening it from the catalog counts as using it,
 *  since the wizard starts filled with that method's worked-example values. */
export function recordRecentMethod(id: string): void {
  const next = [id, ...readList(RECENT_KEY).filter((s) => s !== id)].slice(0, RECENT_MAX);
  writeList(RECENT_KEY, next);
}

/** Record that the methods catalog page was visited. Visiting the catalog
 *  counts as exploring it — no single method needs to be opened for the
 *  onboarding checklist's "Explore the methods catalog" item to complete. */
export function recordMethodsCatalogVisit(): void {
  try {
    window.localStorage.setItem(CATALOG_VISIT_KEY, "1");
  } catch {
    // Best-effort.
  }
}

/** Whether the methods catalog page has been visited on this device. */
export function hasVisitedMethodsCatalog(): boolean {
  try {
    return window.localStorage.getItem(CATALOG_VISIT_KEY) === "1";
  } catch {
    return false;
  }
}
