/** The delete runner: the server action in production, a fake in tests. */
export type ProjectDeleteRunner = (input: {
  slug: string;
}) => Promise<{ ok: boolean; error?: string }>;

/**
 * Delayed project delete with a 30-second undo window (shutdown chunk-1
 * improvement: "after deletion, offer a 30-second 'Undo' on the toast").
 *
 * Why delayed, not post-delete restore: `deleteProject` is a hard delete
 * and the database cascades it to every analysis, dataset and report in
 * the project — once it runs, the whole tree is gone and no restore exists
 * short of a soft-delete migration touching every project query. So the
 * delete does NOT run at confirm time: it is scheduled 30 s out, the toast
 * offers Undo for exactly that long, and Undo cancels the timer — the
 * project was never deleted, so there is nothing to restore. The toast
 * copy says "will be deleted", never "deleted", while the window is open.
 *
 * The timer lives in this module (not in the DeleteProjectButton), because
 * the button unmounts the moment the app navigates to /projects — the
 * module survives client-side navigations, as does the toast provider.
 * When the timer fires, the real server action runs and a window event
 * tells the visible list to refresh (see ProjectDeletedListener).
 *
 * Tab-close edge: if the tab closes inside the window, `beforeunload`
 * fires every pending delete with a keepalive POST to /api/projects/delete
 * — a confirmed delete must not silently survive closing the tab. If even
 * that fails, the project simply stays listed: the delete genuinely did
 * not happen, so showing it is honest.
 *
 * The runner is an injected dependency, not an import: this module is a
 * client module, and importing the server action here would tie it to the
 * server bundle and make the schedule/cancel semantics untestable outside
 * the app. The caller (DeleteProjectButton) passes `deleteProjectAction`;
 * tests pass a fake.
 */

/** How long the toast's Undo stays live. */
export const PROJECT_DELETE_UNDO_MS = 30_000;

/** Fired on `window` after a scheduled delete lands. */
export const PROJECT_DELETED_EVENT = "omniciv:project-deleted";

/** Fired on `window` when a scheduled delete fails to land. */
export const PROJECT_DELETE_FAILED_EVENT = "omniciv:project-delete-failed";

type PendingDelete = {
  timer: ReturnType<typeof setTimeout>;
  name: string;
};

const pending = new Map<string, PendingDelete>();
let unloadArmed = false;

function armUnload() {
  if (unloadArmed || typeof window === "undefined") return;
  unloadArmed = true;
  window.addEventListener("beforeunload", () => {
    for (const slug of [...pending.keys()]) {
      try {
        void fetch("/api/projects/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug }),
          keepalive: true,
        }).catch(() => undefined);
      } catch {
        // The page is going away; there is nothing else to try.
      }
    }
  });
}

async function fire(
  slug: string,
  run: ProjectDeleteRunner,
  onFired?: (slug: string) => void,
) {
  pending.delete(slug);
  try {
    const res = await run({ slug });
    if (res.ok) {
      onFired?.(slug);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(PROJECT_DELETED_EVENT, { detail: { slug } }),
        );
      }
    } else {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(PROJECT_DELETE_FAILED_EVENT, {
            detail: { slug, error: res.error ?? "Could not delete project." },
          }),
        );
      }
    }
  } catch {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(PROJECT_DELETE_FAILED_EVENT, {
          detail: { slug, error: "Could not delete project." },
        }),
      );
    }
  }
}

/**
 * Schedule the delete of one project. A second schedule for the same slug
 * replaces the first (defensive — the UI only ever schedules once).
 * `run` is the delete runner: the caller passes the real server action,
 * tests pass a fake.
 */
export function scheduleProjectDelete(
  slug: string,
  name: string,
  opts: {
    delayMs?: number;
    run: ProjectDeleteRunner;
    onFired?: (slug: string) => void;
  },
): void {
  cancelProjectDelete(slug);
  armUnload();
  const timer = setTimeout(
    () => void fire(slug, opts.run, opts.onFired),
    opts.delayMs ?? PROJECT_DELETE_UNDO_MS,
  );
  pending.set(slug, { timer, name });
}

/** Cancel a scheduled delete. Returns true when one was pending. */
export function cancelProjectDelete(slug: string): boolean {
  const entry = pending.get(slug);
  if (!entry) return false;
  clearTimeout(entry.timer);
  pending.delete(slug);
  return true;
}

/** True while a delete is scheduled for this project. */
export function hasPendingProjectDelete(slug: string): boolean {
  return pending.has(slug);
}
