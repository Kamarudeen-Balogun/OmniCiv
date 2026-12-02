/**
 * Recently created project pin — kept in the browser, never in the database:
 * it is a personal findability shortcut, not workspace data. All helpers are
 * storage-safe and no-op when localStorage is unavailable.
 *
 * Key: `omniciv:recent-project` — the id (slug) of the most recently created
 * project, or nothing when there is no pin.
 *
 * Lifecycle: `recordRecentlyCreatedProject` is called when a project is
 * created (NewProjectForm); a newer creation overwrites the stored id, so
 * the pin always points at the newest project. The pin clears when the user
 * opens that project from the projects explorer
 * (`clearRecentlyCreatedProject`) — the automatic landing on the new
 * project's hub right after creation does NOT clear it, so the project is
 * still pinned when the user comes back to the list to find it again.
 */

const RECENT_PROJECT_KEY = "omniciv:recent-project";

function readId(): string | null {
  try {
    const value = window.localStorage.getItem(RECENT_PROJECT_KEY);
    return value && value.trim() !== "" ? value : null;
  } catch {
    return null;
  }
}

function writeId(id: string | null): void {
  try {
    if (id === null) window.localStorage.removeItem(RECENT_PROJECT_KEY);
    else window.localStorage.setItem(RECENT_PROJECT_KEY, id);
  } catch {
    // Best-effort.
  }
}

/** Id of the pinned recently created project, or null when there is no pin. */
export function getRecentlyCreatedProjectId(): string | null {
  return readId();
}

/** Pin a newly created project, replacing any older pin. */
export function recordRecentlyCreatedProject(id: string): void {
  if (id.trim() === "") return;
  writeId(id);
}

/**
 * Clear the pin. When an id is given, only clears when it matches — opening
 * one project must not drop the pin for a newer one created since.
 */
export function clearRecentlyCreatedProject(id?: string): void {
  if (id !== undefined && readId() !== id) return;
  writeId(null);
}
