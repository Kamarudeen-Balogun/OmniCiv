"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteProjectAction } from "@/app/(app)/projects/actions";
import {
  PROJECT_DELETE_UNDO_MS,
  cancelProjectDelete,
  scheduleProjectDelete,
} from "@/lib/projects/pending-delete";

/**
 * DeleteProjectButton — permanently remove a whole project and everything under
 * it. This is the most destructive action in the app: the database cascades the
 * delete to every analysis (and its results, plots, provenance), dataset, and
 * report in the project. Because that is irreversible and can wipe real work, we
 * guard it harder than an ordinary delete:
 *
 *   1. a centered confirmation modal (never an inline swap),
 *   2. the blast radius shown up front (how many analyses/datasets/reports go),
 *   3. a type-the-exact-name gate so it can never be triggered by a stray click,
 *   4. a 30-second Undo on the toast after confirming (shutdown chunk-1
 *      improvement) — the delete is scheduled, not run, so Undo cancels the
 *      timer and the project was never deleted (see
 *      lib/projects/pending-delete.ts for why a post-delete restore is not
 *      feasible: the hard delete cascades the whole tree away).
 *
 * On success the page navigates back to the projects list. A real failure is
 * surfaced inside the dialog, never swallowed.
 */
export function DeleteProjectButton({
  slug,
  name,
  counts,
}: {
  slug: string;
  name: string;
  counts: { analyses: number; datasets: number; reports: number };
}) {
  const router = useRouter();
  const toast = useToast();
  // Plain useState, not useTransition — a transition's pending flag only
  // clears once the navigation's server render settles (see CreateClassForm).
  const [status, setStatus] = useState<"idle" | "busy" | "done">("idle");
  const pending = status !== "idle";
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);

  const total = counts.analyses + counts.datasets + counts.reports;
  const confirmed = typed.trim() === name;

  // The dialog-open prefetch can expire (a dynamic prefetch lives ~30 s)
  // while the member types the name; refresh it the moment the name
  // matches, so the push after delete reuses warm data instead of
  // fetching /projects cold — shutdown test D4 (2026-12-02): the app sat
  // on the deleted project's settings page until the cold navigation
  // landed, with nothing saying it was leaving.
  useEffect(() => {
    if (open && confirmed) router.prefetch("/projects");
  }, [open, confirmed, router]);

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError(null);
  }

  function remove() {
    if (!confirmed || status !== "idle") return;
    setError(null);
    setStatus("busy");
    // Schedule, don't delete: the undo window (shutdown chunk-1
    // improvement) runs 30 s from now, and the toast's Undo cancels it —
    // the project was never deleted, so there is nothing to restore. The
    // list on /projects still shows the project during the window, which
    // is honest: the toast says it "will be deleted", not that it is gone.
    setOpen(false);
    setTyped("");
    setStatus("done");
    scheduleProjectDelete(slug, name, { run: deleteProjectAction });
    toast({
      title: "Project will be deleted",
      description: `"${name}" and everything in it will be permanently deleted in 30 seconds.`,
      tone: "success",
      duration: PROJECT_DELETE_UNDO_MS,
      action: {
        label: "Undo",
        onAction: () => {
          if (cancelProjectDelete(slug)) {
            toast.success("Delete cancelled", `"${name}" was kept.`);
            router.refresh();
          }
        },
      },
    });
    // Push alone — never follow it with router.refresh(). The refresh
    // re-renders the CURRENT (now deleted) route and cancels/leaves the
    // navigation, so the app stayed on the deleted project's settings
    // page (2026-12-01). The push itself fetches fresh data for /projects.
    router.push("/projects");
  }

  const parts = [
    counts.analyses > 0 ? `${counts.analyses} ${counts.analyses === 1 ? "analysis" : "analyses"}` : null,
    counts.datasets > 0 ? `${counts.datasets} ${counts.datasets === 1 ? "dataset" : "datasets"}` : null,
    counts.reports > 0 ? `${counts.reports} ${counts.reports === 1 ? "report" : "reports"}` : null,
  ].filter(Boolean) as string[];

  // Deleted — the push to /projects is in flight. Say so on the page
  // itself (the dialog is already closed and the toast alone does not
  // explain why the deleted settings page is still showing): D4 was the
  // app sitting on the deleted page with no sign it was leaving. The
  // delete itself is scheduled 30 s out, so the copy says "scheduled" —
  // and the Undo lives here too (shutdown re-run improvement, Solomon),
  // not only on the toast after landing on /projects: cancelling before
  // the timer fires keeps the project and returns this button to idle.
  if (status === "done") {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-md border border-border px-3 py-2.5 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <Icon name="activity" size={15} className="animate-spin" />
          Delete scheduled — going back to Projects…
        </span>
        <button
          type="button"
          onClick={() => {
            if (cancelProjectDelete(slug)) {
              setStatus("idle");
              toast.success("Delete cancelled", `"${name}" was kept.`);
              router.refresh();
            } else {
              toast.error("Too late to undo", "The delete already ran.");
            }
          }}
          className="btn btn-soft h-8 px-3 text-xs"
        >
          Undo delete
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setTyped("");
          setOpen(true);
          // Warm the list route while the member types the name to
          // confirm: the push after delete fetches the force-dynamic
          // /projects RSC payload on the free tier (the 2026-12-01 live
          // check waited ~8 s between the toast and the landing), and
          // Next 14 keeps a dynamic prefetch for 30 s — so the push
          // reuses it instead of fetching cold. Confirming faster than
          // the fetch only reuses the in-flight prefetch; never slower.
          router.prefetch("/projects");
        }}
        className="btn btn-ghost h-9 w-full justify-center text-danger hover:bg-danger/10"
        title="Delete this project"
      >
        <Icon name="x" size={15} /> Delete project
      </button>
      <ConfirmDialog
        open={open}
        onClose={close}
        onConfirm={remove}
        pending={pending}
        confirmDisabled={!confirmed}
        error={error}
        title="Delete this project?"
        confirmLabel="Delete project"
        busyLabel="Deleting…"
        description={
          <div className="space-y-3">
            <p>
              This permanently deletes <span className="font-semibold text-text">{name}</span>
              {total > 0 ? (
                <>
                  {" "}
                  and everything in it — <span className="font-semibold text-danger">{parts.join(", ")}</span>. Every
                  cited, cross-checkable result goes with it.
                </>
              ) : (
                <>. It has no analyses, datasets, or reports yet.</>
              )}{" "}
              You will have 30 seconds to undo this after confirming.
            </p>
            <div>
              <label htmlFor="delete-project-confirm" className="text-xs font-medium text-text">
                Type <span className="mono rounded bg-surface-2 px-1 py-0.5 text-text">{name}</span> to confirm
              </label>
              <input
                id="delete-project-confirm"
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && confirmed && !pending) remove();
                }}
                placeholder={name}
                autoComplete="off"
                spellCheck={false}
                className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-primary"
              />
            </div>
          </div>
        }
      />
    </>
  );
}
