/**
 * Method favourites + recently used — kept in the browser, never in the
 * database: they are personal shortcuts, not workspace data. All helpers
 * are storage-safe and no-op when localStorage is unavailable.
 *
 * Keys:
 * - `omniciv:favourite-methods` — string[] of method ids, most recent first.
 * - `omniciv:recent-methods` — string[] of method ids, most recent first,
 *   capped at 6.
 */

const FAVOURITES_KEY = "omniciv:favourite-methods";
const RECENT_KEY = "omniciv:recent-methods";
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
