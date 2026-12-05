/**
 * Knowledge-page bookmarks — kept in the browser, never in the database: a
 * bookmark is a personal "read this later" mark. All helpers are pure and
 * storage-safe: they no-op when localStorage is unavailable (private mode,
 * SSR) instead of throwing.
 *
 * Separate key from the guide bookmarks (`omniciv:guide-bookmarks`) so the
 * two lists stay independent and existing guide bookmarks are never
 * touched by toggling a reference page.
 *
 * Key:
 * - `omniciv:knowledge-bookmarks` — string[] of reference slugs, most recent first.
 */

const KNOWLEDGE_BOOKMARKS_KEY = "omniciv:knowledge-bookmarks";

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

/** Bookmarked reference slugs, most recently bookmarked first. */
export function getKnowledgeBookmarks(): string[] {
  try {
    const parsed: unknown = JSON.parse(readRaw(KNOWLEDGE_BOOKMARKS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string");
  } catch {
    return [];
  }
}

export function isKnowledgeBookmarked(slug: string): boolean {
  return getKnowledgeBookmarks().includes(slug);
}

/** Toggle a bookmark; returns the new bookmarked state. */
export function toggleKnowledgeBookmark(slug: string): boolean {
  const current = getKnowledgeBookmarks();
  const next = current.includes(slug)
    ? current.filter((s) => s !== slug)
    : [slug, ...current];
  writeRaw(KNOWLEDGE_BOOKMARKS_KEY, JSON.stringify(next));
  return next.includes(slug);
}
