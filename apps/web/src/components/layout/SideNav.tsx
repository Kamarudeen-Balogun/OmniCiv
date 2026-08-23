"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

type Item = { href: Route; label: string; icon: IconName };
type Group = { label: string; items: Item[] };

const GROUPS: Group[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Home", icon: "home" },
      { href: "/projects", label: "Projects", icon: "projects" },
      { href: "/analyses/new", label: "New analysis", icon: "plus" },
      { href: "/reports", label: "Reports", icon: "reports" },
    ],
  },
  {
    label: "Learn & reference",
    items: [
      { href: "/learn", label: "Learn", icon: "learn" },
      { href: "/knowledge", label: "Knowledge base", icon: "knowledge" },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function NavLink({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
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

export function SideNav() {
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
        <NavLink
          item={{ href: "/settings", label: "Settings", icon: "settings" }}
          active={isActive(pathname, "/settings")}
        />
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface-2 px-3 py-2 text-xs text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          Compute engine ready
        </div>
      </div>
    </div>
  );
}
