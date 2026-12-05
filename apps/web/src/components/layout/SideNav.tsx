"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { EngineStatusPill } from "@/components/engine/EngineStatusPill";
import type { UserView } from "@/lib/auth";

type Item = { href: Route; label: string; icon: IconName };
type Group = { label: string; items: Item[] };

// Global nav stays deliberately slim and content-independent: new content
// types (datasets, analyses, reports, standards) live INSIDE projects or are
// reached via the command palette — they never become new top-level tabs.
//
// No prefetch on these links (navigation-speed fix, 2026-12-04): the router
// cache is off (`staleTimes: { dynamic: 0, static: 0 }`), so a prefetched
// payload is discarded the moment it lands — every in-viewport link used to
// cost a full middleware + layout render on the throttled free-tier instance
// and buy nothing, while the prefetches competed with the real navigation.
// If the router cache ever comes back, re-enable prefetch here first.
const GROUPS: Group[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
      { href: "/methods", label: "Methods & tests", icon: "beaker" },
      { href: "/projects", label: "Projects", icon: "projects" },
      { href: "/materials", label: "Materials", icon: "layers" },
      { href: "/custom-calcs", label: "Custom calculations", icon: "table" },
      { href: "/reports", label: "Reports", icon: "reports" },
    ],
  },
  {
    label: "Classroom",
    items: [
      { href: "/classes", label: "Classes", icon: "users" },
      { href: "/classes/overall", label: "Overall best", icon: "award" },
      { href: "/certificates", label: "Certificates", icon: "award" },
    ],
  },
  {
    label: "Reference",
    items: [
      { href: "/knowledge", label: "Knowledge base", icon: "knowledge" },
      { href: "/knowledge/saved", label: "Saved", icon: "bookmark" },
      { href: "/learn", label: "Learn", icon: "learn" },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function NavLink({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link prefetch={false}
      href={item.href}
      aria-current={active ? "page" : undefined}
      data-tour={item.href === "/projects" ? "nav-projects" : undefined}
      className={[
        "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
        active
          ? "bg-primary-soft font-semibold text-primary"
          : "text-muted hover:bg-surface-2 hover:text-text",
      ].join(" ")}
    >
      {active ? (
        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-primary" />
      ) : null}
      <Icon name={item.icon} size={18} />
      {item.label}
    </Link>
  );
}

export function SideNav({
  user,
  lastKnownEngineVersion,
}: {
  user?: UserView | null;
  /** Last engine version seen online, from the server cookie — threaded to
   *  the status pill so its first paint already shows it while re-checking
   *  (re-run failure 10). Display only, never a live claim. */
  lastKnownEngineVersion?: string;
}) {
  const pathname = usePathname() ?? "";

  return (
    <div className="flex h-full flex-col">
      <nav className="flex flex-col gap-6">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-faint">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3 pt-6">
        <EngineStatusPill initialLastKnownVersion={lastKnownEngineVersion} />

        {/* Identity card */}
        {user ? (
          <Link prefetch={false}
            href="/settings"
            className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2 transition-colors hover:bg-surface-2"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-[0.7rem] font-bold text-primary-fg">
              {user.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">{user.name}</span>
              <span className="block truncate text-xs text-faint" title={user.email}>
                {user.email}
              </span>
            </span>
            <Icon name="settings" size={16} className="shrink-0 text-faint" />
          </Link>
        ) : (
          <Link prefetch={false} href="/login" className="btn btn-soft h-10">
            <Icon name="user" size={16} /> Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
