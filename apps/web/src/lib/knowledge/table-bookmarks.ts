/**
 * Table-page bookmarks — kept in the browser, never in the database: a
 * bookmark is a personal "read this later" mark. All helpers are pure and
 * storage-safe: they no-op when localStorage is unavailable (private mode,
 * SSR) instead of throwing.
 *
 * Separate key from the guide bookmarks (`omniciv:guide-bookmarks`) and
 * the reference bookmarks (`omniciv:knowledge-bookmarks`) so the three
 * lists stay independent: table slugs live in their own namespace and are
 * resolved against the static table data (lib/data/tables), never against
 * the reference library.
 *
 * Key:
 * - `omniciv:table-bookmarks` — string[] of table slugs, most recent first.
 */

const TABLE_BOOKMARKS_KEY = "omniciv:table-bookmarks";

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage full / unavailable — reading state is best-effort.
  }
}

/** Bookmarked table slugs, most recently bookmarked first. */
export function getTableBookmarks(): string[] {
  try {
    const parsed: unknown = JSON.parse(readRaw(TABLE_BOOKMARKS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string");
  } catch {
    return [];
  }
}

export function isTableBookmarked(slug: string): boolean {
  return getTableBookmarks().includes(slug);
}

/** Toggle a bookmark; returns the new bookmarked state. */
export function toggleTableBookmark(slug: string): boolean {
  const current = getTableBookmarks();
  const next = current.includes(slug)
    ? current.filter((s) => s !== slug)
    : [slug, ...current];
  writeRaw(TABLE_BOOKMARKS_KEY, JSON.stringify(next));
  return next.includes(slug);
}
