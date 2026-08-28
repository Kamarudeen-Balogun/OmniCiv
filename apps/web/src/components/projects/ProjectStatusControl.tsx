"use client";

import { useTransition } from "react";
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

  function choose(next: ProjectStatus) {
    if (next === status || pending) return;
    start(async () => {
      const res = await setProjectStatusAction({ slug, status: next });
      if (res.ok) {
        toast.success("Stage updated", `Project moved to ${next}.`);
        router.refresh();
      } else {
        toast.error("Could not update stage", res.error);
      }
    });
  }

  const activeHint = STAGES.find((s) => s.status === status)?.hint ?? "";

  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Project stage">
        {STAGES.map((s) => {
          const selected = s.status === status;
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
              <Icon name={s.icon} size={16} />
              <span className="text-xs font-medium">{s.status}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">{activeHint}.</p>
    </div>
  );
}
