"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { setProjectStatusAction } from "@/app/(app)/projects/actions";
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
 */
export function ProjectStatusControl({ slug, status }: { slug: string; status: ProjectStatus }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  // Which stage is being switched to — the transition's `pending` is shared
  // across all three buttons, so the chosen one shows the spinner itself.
  const [choosing, setChoosing] = useState<ProjectStatus | null>(null);
  // Live stage, seeded from the prop. The server re-render after
  // router.refresh() can lag behind the write (2026-12-01: the control still
  // showed "Active" after moving back to Draft until a hard reload), so the
  // label follows the confirmed write at once and re-seeds when the prop
  // itself changes — same stale-UI pattern as SignOffControl.
  const [liveStatus, setLiveStatus] = useState<ProjectStatus>(status);
  useEffect(() => setLiveStatus(status), [status]);

  function choose(next: ProjectStatus) {
    if (next === liveStatus || pending) return;
    setChoosing(next);
    start(async () => {
      try {
        const res = await setProjectStatusAction({ slug, status: next });
        if (res.ok) {
          setLiveStatus(next);
          toast.success("Stage updated", `Project moved to ${next}.`);
          router.refresh();
        } else {
          toast.error("Could not update stage", res.error);
        }
      } finally {
        setChoosing(null);
      }
    });
  }

  const activeHint = STAGES.find((s) => s.status === liveStatus)?.hint ?? "";

  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Project stage">
        {STAGES.map((s) => {
          const selected = s.status === liveStatus;
          return (
            <button
              key={s.status}
              type="button"
              onClick={() => choose(s.status)}
              disabled={pending}
              aria-pressed={selected}
              className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-center transition-colors disabled:opacity-60 ${
                selected
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface text-muted hover:border-border-strong hover:bg-surface-2"
              }`}
            >
              <Icon
                name={choosing === s.status ? "activity" : s.icon}
                size={16}
                className={choosing === s.status ? "animate-spin" : ""}
              />
              <span className="text-xs font-medium">{choosing === s.status ? "Updating…" : s.status}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">{choosing ? "Updating…" : `${activeHint}.`}</p>
    </div>
  );
}
