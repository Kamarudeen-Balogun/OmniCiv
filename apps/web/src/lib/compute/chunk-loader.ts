/**
 * Chunk-load recovery (pad-footing wizard crash, live 2026-12-04).
 *
 * The navigation-speed fix split the result panels out of the wizard's
 * and the chat's first paint with next/dynamic(). A statically imported
 * panel ships inside the page bundle, so a page that loaded always has
 * its code; a dynamically imported panel is a separate chunk file, and
 * after a deploy the server only serves the NEW deploy's chunks. A page
 * loaded before the deploy therefore asks for chunk files that no longer
 * exist — the chunk 404s, the dynamic import rejects, and the rejection
 * throws during render straight into the "Something went wrong" error
 * page. That is exactly what the pad-footing re-test hit twice on
 * 2026-12-04 ~04:08–04:15 WAT: the identical run had worked at 03:24
 * (page and chunks from the same deploy), then the quote push's deploy
 * landed mid-session and the result could no longer mount. "Try again"
 * only re-mounted the same stale page, so the retry crashed the same
 * way — a full reload is the only recovery, and the error page never
 * offered one.
 *
 * loadChunk() wraps a chunk import with that recovery: on failure it
 * reloads the page once (the new deploy's page carries the new chunk
 * URLs), guarded by a per-chunk sessionStorage flag so a genuinely
 * broken chunk shows the honest error page instead of looping. A
 * successful load clears the flag, so the NEXT deploy's stale chunk
 * can recover again. Server-side (no window) it just rethrows — the
 * flag and the reload are browser-only.
 *
 * Pure except for the window access, so the node smoke proves it
 * without a browser. The wizard and the chat route both their dynamic()
 * loaders and their warming imports through it.
 */
const FLAG_PREFIX = "omniciv:chunk-reload:";

export function loadChunk<T>(key: string, importer: () => Promise<T>): Promise<T> {
  return importer().then(
    (mod) => {
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.removeItem(FLAG_PREFIX + key);
        } catch {
          // Storage unavailable (private mode) — the flag is best-effort.
        }
      }
      return mod;
    },
    (err) => {
      if (typeof window !== "undefined") {
        try {
          const flag = FLAG_PREFIX + key;
          if (!window.sessionStorage.getItem(flag)) {
            window.sessionStorage.setItem(flag, "1");
            window.location.reload();
          }
        } catch {
          // Storage unavailable — fall through and throw honestly.
        }
      }
      throw err;
    },
  );
}
