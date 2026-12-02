"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { setProjectStatusAction } from "@/app/(app)/projects/actions";
import { notifyProjectStatus } from "@/lib/projects/project-status";
import type { ProjectStatus } from "@/lib/data/projects";

const STAGES: { status: ProjectStatus; icon: IconName; hint: string }[] = [
  { status: "Active", icon: "activity", hint: "Work in progress" },
  { status: "Draft", icon: "pencil", hint: "Being set up" },
  { status: "Archived", icon: "folder", hint: "Closed out, kept for reference" },
];

/**
 * ProjectStatusControl — move a project between its lifecycle stages. A stage is
 * purely presentation and a filter bucket (it never deletes or hides content),
 * so switching is instant and reversible. The current stage is highlighted; the
 * short hint under the row explains what the selected stage means.
 *
 * Plain useState status machine — NOT useTransition: the transition's
 * `pending` only clears once the router.refresh() render settles, and on
 * the free tier that can take seconds, during which ALL THREE stage
 * buttons sat disabled and the heading badge still said the old stage
 * (shutdown test D3, 2026-12-02). `busy` covers only the server write;
 * the buttons re-enable the moment it lands, the badge moves at once via
 * the project-status event, and the refresh that follows is a backup that
 * re-seeds both from the server — it never gates the buttons.
 */
export function ProjectStatusControl({ slug, status }: { slug: string; status: ProjectStatus }) {
  const router = useRouter();
  const toast = useToast();
  // Which stage is mid-write — the only time the buttons are disabled.
  const [busy, setBusy] = useState<ProjectStatus | null>(null);
  // The stage that just landed — its button reads "Updated" briefly.
  const [done, setDone] = useState<ProjectStatus | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 2000);
    return () => clearTimeout(t);
  }, [done]);
  // Live stage, seeded from the prop. The server re-render after
  // router.refresh() can lag behind the write (2026-12-01: the control still
  // showed "Active" after moving back to Draft until a hard reload), so the
  // label follows the confirmed write at once and re-seeds when the prop
  // itself changes — same stale-UI pattern as SignOffControl.
  const [liveStatus, setLiveStatus] = useState<ProjectStatus>(status);
  useEffect(() => setLiveStatus(status), [status]);
  // Last failed change, shown inline so a failed optimistic update is
  // visible on the control itself, not only in a toast.
  const [failed, setFailed] = useState<string | null>(null);

  async function choose(next: ProjectStatus) {
    if (next === liveStatus || busy) return;
    const prev = liveStatus;
    setFailed(null);
    setDone(null);
    // Optimistic confirm (re-run improvement, Aisha: under 5 s with an
    // inline "Saved" tick): the badge, the buttons and the tick move at
    // once — the server write (~40 s on a cold server) finishes behind
    // them. The "Saving…" note says the write is still in flight; if it
    // fails, the stage reverts to what it was and the failure is shown
    // inline, so the tick never claims a save that did not happen.
    setLiveStatus(next);
    setDone(next);
    notifyProjectStatus(slug, next);
    setBusy(next);
    const res = await setProjectStatusAction({ slug, status: next });
    setBusy(null);
    if (!res.ok) {
      setLiveStatus(prev);
      setDone(null);
      notifyProjectStatus(slug, prev);
      setFailed(res.error);
      toast.error("Could not update stage", res.error);
      return;
    }
    toast.success("Stage updated", `Project moved to ${next}.`);
    router.refresh();
  }

  const activeHint = STAGES.find((s) => s.status === liveStatus)?.hint ?? "";

  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Project stage">
        {STAGES.map((s) => {
          const selected = s.status === liveStatus;
          const isBusy = busy === s.status;
          const isDone = done === s.status;
          return (
            <button
              key={s.status}
              type="button"
              onClick={() => void choose(s.status)}
              disabled={busy !== null}
              aria-pressed={selected}
              className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-center transition-colors disabled:opacity-60 ${
                selected
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:bg-surface-2"
              }`}
            >
              <Icon
                name={isBusy ? "activity" : isDone ? "check" : s.icon}
                size={16}
                className={isBusy ? "animate-spin" : ""}
              />
              <span className="text-xs font-medium">
                {isDone ? "Saved" : isBusy ? "Saving…" : s.status}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        {failed
          ? `Couldn't save — stage is still ${liveStatus}. ${failed}`
          : busy
            ? "Saving… the stage above is already showing — it will be confirmed once the server answers."
            : `${activeHint}.`}
      </p>
    </div>
  );
}
