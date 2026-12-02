import type { ProjectStatus } from "@/lib/data/projects";

/**
 * Client-side event fired when a project stage change lands. The project
 * header badge (a server-rendered Chip in the project layout) listens for
 * it so the header moves together with the stage control, instead of
 * waiting for the router refresh + revalidated render — the 2026-12-02
 * shutdown test (D3) saw the header still say "Draft" after moving to
 * Active, while the Active button already showed pressed.
 *
 * Same pattern as REPORT_STATUS_EVENT in lib/reports/report-status.ts:
 * the writer fires, the reader applies the fresh answer at once, and the
 * refresh that follows re-seeds from the server (never double-applies).
 * The slug scopes the event to the project it belongs to.
 */
export const PROJECT_STATUS_EVENT = "omniciv:project-status";
export type ProjectStatusDetail = { slug: string; status: ProjectStatus };
export function notifyProjectStatus(slug: string, status: ProjectStatus): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ProjectStatusDetail>(PROJECT_STATUS_EVENT, {
      detail: { slug, status },
    }),
  );
}
