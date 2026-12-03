import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { AttentionItem, AttentionKind, AttentionSeverity } from "@/lib/db/attention";

/**
 * NeedsAttention — renders the fetchAttention() list as a compact, actionable
 * card. Each row is a Link straight to where the work gets finished. When the
 * list is empty it either renders nothing (default, so a clean project Overview
 * stays uncluttered) or an explicit "All clear" state (dashboard, where the card
 * is a fixed fixture and silence would read as a missing feature).
 *
 * Pure presentation — every item and its severity come from the DB-derived list;
 * this component never decides what needs attention, only how it looks.
 */

const KIND_ICON: Record<AttentionKind, IconName> = {
  "empty-report": "reports",
  "pending-dataset": "clock",
  "orphaned-sections": "target",
  "silent-fallback": "shield",
};

// Severity → the same semantic tokens the report-detail orphan strip already
// uses, so attention styling reads consistently across the app.
const SEV_CHIP: Record<AttentionSeverity, string> = {
  warn: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
};

export function NeedsAttention({
  items,
  heading = "Needs attention",
  showProject = false,
  showWhenEmpty = false,
}: {
  items: AttentionItem[];
  heading?: string;
  /** Append "· project name" to each row — for the workspace-wide card. */
  showProject?: boolean;
  /** Render the "All clear" state instead of nothing when the list is empty. */
  showWhenEmpty?: boolean;
}) {
  if (items.length === 0 && !showWhenEmpty) return null;

  const warnCount = items.filter((i) => i.severity === "warn").length;

  return (
    <section className="card overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="activity" size={16} className="text-muted" />
          {heading}
        </h2>
        {items.length > 0 ? (
          <span className="mono text-xs text-faint">
            {items.length}
            {warnCount > 0 ? ` · ${warnCount} to fix` : ""}
          </span>
        ) : null}
      </header>

      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-accent-soft text-accent">
            <Icon name="check" size={18} />
          </span>
          <div>
            <p className="text-sm font-medium">All clear</p>
            <p className="text-xs text-muted">No empty reports, pending datasets, or unverified results.</p>
          </div>
        </div>
      ) : (
        // Long lists scroll inside the card (max ~5 rows visible) so the
        // page itself stays compact — the header count says how many there are.
        <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
          {items.map((it) => (
            <li key={it.id}>
              <Link
                href={it.href}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${SEV_CHIP[it.severity]}`}
                >
                  <Icon name={KIND_ICON[it.kind]} size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 break-words text-sm font-medium leading-snug">
                    {it.title}
                    {showProject ? <span className="font-normal text-faint"> · {it.project}</span> : null}
                  </p>
                  <p className="line-clamp-2 break-words text-xs leading-relaxed text-muted">{it.detail}</p>
                </div>
                <span className="hidden shrink-0 items-center gap-1 text-xs font-medium text-primary sm:inline-flex">
                  {it.cta}
                  <Icon name="arrow-right" size={13} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
