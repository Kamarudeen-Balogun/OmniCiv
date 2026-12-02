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

  async function choose(next: ProjectStatus) {
    if (next === liveStatus || busy) return;
    setDone(null);
    setBusy(next);
    const res = await setProjectStatusAction({ slug, status: next });
    setBusy(null);
    if (!res.ok) {
      toast.error("Could not update stage", res.error);
      return;
    }
    setLiveStatus(next);
    setDone(next);
    // The heading badge lives in the project layout (a server render), so
    // tell it at once via the project-status event — same pattern as the
    // report header badge (ReportStatusChip).
    notifyProjectStatus(slug, next);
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
                {isBusy ? "Updating…" : isDone ? "Updated" : s.status}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">{busy ? "Updating…" : `${activeHint}.`}</p>
    </div>
  );
}
