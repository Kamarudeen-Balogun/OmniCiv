/**
 * Guide reading state — kept in the browser, never in the database: a
 * bookmark is a personal "read this later" mark and reading progress is a
 * "where was I" pointer, neither of which belongs on the server. All helpers
 * are pure and storage-safe: they no-op when localStorage is unavailable
 * (private mode, SSR) instead of throwing.
 *
 * Keys:
 * - `omniciv:guide-bookmarks` — string[] of guide slugs, most recent first.
 * - `omniciv:guide-progress:<slug>` — { pct, scrollY, updatedAt }.
 */

const BOOKMARKS_KEY = "omniciv:guide-bookmarks";
const progressKey = (slug: string) => `omniciv:guide-progress:${slug}`;

export type GuideProgress = { pct: number; scrollY: number; updatedAt: number };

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

/** Bookmarked guide slugs, most recently bookmarked first. */
export function getGuideBookmarks(): string[] {
  try {
    const parsed: unknown = JSON.parse(readRaw(BOOKMARKS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === "string");
  } catch {
    return [];
  }
}

export function isGuideBookmarked(slug: string): boolean {
  return getGuideBookmarks().includes(slug);
}

/** Toggle a bookmark; returns the new bookmarked state. */
export function toggleGuideBookmark(slug: string): boolean {
  const current = getGuideBookmarks();
  const next = current.includes(slug)
    ? current.filter((s) => s !== slug)
    : [slug, ...current];
  writeRaw(BOOKMARKS_KEY, JSON.stringify(next));
  return next.includes(slug);
}

/** Furthest reading position saved for a guide, or null when never read. */
export function getGuideProgress(slug: string): GuideProgress | null {
  try {
    const parsed: unknown = JSON.parse(readRaw(progressKey(slug)) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const p = parsed as Partial<GuideProgress>;
    if (typeof p.pct !== "number" || typeof p.scrollY !== "number") return null;
    return { pct: p.pct, scrollY: p.scrollY, updatedAt: typeof p.updatedAt === "number" ? p.updatedAt : 0 };
  } catch {
    return null;
  }
}

/** Save a reading position — only the furthest point is kept, so scrolling
 *  back up never erases the "where was I" pointer. */
export function saveGuideProgress(slug: string, pct: number, scrollY: number): void {
  const prev = getGuideProgress(slug);
  const clamped = Math.min(100, Math.max(0, pct));
  if (prev && prev.pct >= clamped && prev.scrollY >= scrollY) return;
  writeRaw(
    progressKey(slug),
    JSON.stringify({ pct: clamped, scrollY, updatedAt: Date.now() } satisfies GuideProgress),
  );
}

/** Clear a guide's saved position (e.g. once it is finished). */
export function clearGuideProgress(slug: string): void {
  try {
    window.localStorage.removeItem(progressKey(slug));
  } catch {
    // Best-effort.
  }
}
