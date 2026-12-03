"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * InsightsCollapsedSection — a collapsed-by-default section for the groups
 * with nothing to compare (single runs) or nothing verified (bundled
 * examples). The page opens on the comparisons; the rest is one tap away.
 * The label names the count, so the reader knows what is hidden behind it.
 */
export function InsightsCollapsedSection({
  showLabel,
  hideLabel,
  children,
}: {
  showLabel: string;
  hideLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="btn btn-ghost h-11 w-full justify-between"
      >
        <span className="min-w-0 break-words text-left">{open ? hideLabel : showLabel}</span>
        <Icon name="chevron-down" size={16} className={open ? "shrink-0 rotate-180 transition-transform" : "shrink-0 transition-transform"} />
      </button>
      {open ? <div className="mt-4 space-y-5">{children}</div> : null}
    </div>
  );
}
