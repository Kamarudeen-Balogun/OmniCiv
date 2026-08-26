/**
 * Canonical slug for a standard/reference code — the single source of truth for
 * how a code maps to its `/knowledge/[slug]` URL. Mirrors the SQL slug backfill
 * in migration 0020 exactly, so a row inserted before the migration (or with a
 * null slug) still resolves to the same URL.
 *
 * Kept in a pure, dependency-free module (no `server-only`) so both the
 * server-only DB layer and static client-safe content (the OmniCiv Guides)
 * can share one implementation without pulling server internals into the bundle.
 */
export function slugify(code: string): string {
  return code
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
