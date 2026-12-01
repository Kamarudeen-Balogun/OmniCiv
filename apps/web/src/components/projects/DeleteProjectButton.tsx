"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { deleteProjectAction } from "@/app/(app)/projects/actions";

/**
 * DeleteProjectButton — permanently remove a whole project and everything under
 * it. This is the most destructive action in the app: the database cascades the
 * delete to every analysis (and its results, plots, provenance), dataset, and
 * report in the project. Because that is irreversible and can wipe real work, we
 * guard it harder than an ordinary delete:
 *
 *   1. a centered confirmation modal (never an inline swap),
 *   2. the blast radius shown up front (how many analyses/datasets/reports go),
 *   3. a type-the-exact-name gate so it can never be triggered by a stray click.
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

  function close() {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError(null);
  }

  async function remove() {
    if (!confirmed || status !== "idle") return;
    setError(null);
    setStatus("busy");
    const res = await deleteProjectAction({ slug });
    if (res.ok) {
      setOpen(false);
      setTyped("");
      toast.success("Project deleted", `"${name}" and all of its contents were removed.`);
      setStatus("done");
      // Push alone — never follow it with router.refresh(). The refresh
      // re-renders the CURRENT (now deleted) route and cancels/leaves the
      // navigation, so the app stayed on the deleted project's settings
      // page (2026-12-01). The push itself fetches fresh data for /projects.
      router.push("/projects");
    } else {
      setError(res.error);
      setStatus("idle");
    }
  }

  const parts = [
    counts.analyses > 0 ? `${counts.analyses} ${counts.analyses === 1 ? "analysis" : "analyses"}` : null,
    counts.datasets > 0 ? `${counts.datasets} ${counts.datasets === 1 ? "dataset" : "datasets"}` : null,
    counts.reports > 0 ? `${counts.reports} ${counts.reports === 1 ? "report" : "reports"}` : null,
  ].filter(Boolean) as string[];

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
        busyLabel={status === "done" ? "Deleted — going back…" : "Deleting…"}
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
              This cannot be undone.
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
