import { Chip } from "@/components/ui/Chip";
import type { Variant } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";

type StageRow = { label: string; variant: Variant; how: string };

/** Project stages — the user sets these with the control above. */
const PROJECT_STAGES: StageRow[] = [
  { label: "Active", variant: "verified", how: "Live work. New analyses and reports are being added." },
  { label: "Draft", variant: "assumption", how: "Being set up — the starting stage for a new project." },
  { label: "Archived", variant: "neutral", how: "Closed out and kept for reference. Nothing is deleted." },
];

/** Analysis stages — set automatically by the compute engine, not by hand.
 *  Only two ever occur: persistAnalysis writes complete or failed, and no
 *  code path ever writes queued/running — so there is no Draft/queued stage
 *  to explain and "Review" never means "still running". */
const ANALYSIS_STAGES: StageRow[] = [
  { label: "Verified", variant: "verified", how: "The computation ran and passed every check — each value is cross-checkable." },
  { label: "Review", variant: "danger", how: "A check failed. It needs a look before you rely on it." },
];

function StageList({ title, note, rows }: { title: string; note: string; rows: StageRow[] }) {
  return (
    <div>
      <p className="text-xs font-semibold text-text">{title}</p>
      <p className="mt-0.5 text-xs text-faint">{note}</p>
      <ul className="mt-2 space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-2.5">
            <span className="mt-0.5 shrink-0">
              <Chip variant={r.variant}>{r.label}</Chip>
            </span>
            <span className="text-xs leading-relaxed text-muted">{r.how}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * ProjectStagesInfo — an inline, always-available explanation of what every
 * stage means and how a project or analysis reaches it. Answers the recurring
 * question "how do the stages work (Verified / Draft / Archived …)?" right where
 * the stages are shown. Native <details> so it needs no client JS.
 */
export function ProjectStagesInfo() {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-primary hover:underline">
        <Icon name="chevron-right" size={14} className="transition-transform group-open:rotate-90" />
        How do the stages work?
      </summary>
      <div className="mt-3 space-y-4 border-l-2 border-border pl-3.5">
        <StageList
          title="Project stages"
          note="You set these with the control above — presentation only, never destructive."
          rows={PROJECT_STAGES}
        />
        <StageList
          title="Analysis stages"
          note="Set automatically from the compute result — you don't change these by hand."
          rows={ANALYSIS_STAGES}
        />
      </div>
    </details>
  );
}
