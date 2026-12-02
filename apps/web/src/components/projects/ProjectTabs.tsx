"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

type Tab = { seg: string; label: string; icon: IconName };

const TABS: Tab[] = [
  { seg: "", label: "Overview", icon: "home" },
  { seg: "data", label: "Data", icon: "table" },
  { seg: "analyses", label: "Analyses", icon: "beaker" },
  { seg: "insights", label: "Insights", icon: "sparkle" },
  { seg: "reports", label: "Reports", icon: "reports" },
  { seg: "settings", label: "Settings", icon: "settings" },
];

/**
 * Per-project sub-navigation. Datasets, analyses and reports live INSIDE the
 * project here rather than as global tabs — this is what lets the workspace
 * scale to many projects each holding lots of content.
 *
 * The row scrolls horizontally when it genuinely cannot fit (a narrow
 * phone) but never paints a scrollbar: `no-scrollbar` keeps the swipe /
 * scroll-wheel reachable while the bar stays invisible at every width,
 * desktop included. All six tabs stay in the row — none is dropped to
 * make it fit.
 */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname() ?? "";
  const base = `/projects/${projectId}`;

  return (
    <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-border">
      {TABS.map((t) => {
        const href = (t.seg ? `${base}/${t.seg}` : base) as Route;
        const active = t.seg ? pathname === href : pathname === base;
        return (
          <Link
            key={t.seg || "overview"}
            href={href}
            aria-current={active ? "page" : undefined}
            className={[
              "relative flex items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm transition-colors",
              active ? "font-semibold text-primary" : "text-muted hover:text-text",
            ].join(" ")}
          >
            <Icon name={t.icon} size={16} />
            {t.label}
            {active ? (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
