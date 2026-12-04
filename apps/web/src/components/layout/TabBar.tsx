"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";

type Item = { href: Route; label: string; icon: IconName; center?: boolean };

// No prefetch on these links — same reason as SideNav (navigation-speed fix,
// 2026-12-04): with the router cache off, prefetches are discarded on
// arrival and only cost server renders that compete with the real navigation.
const ITEMS: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home" },
  { href: "/projects", label: "Projects", icon: "projects" },
  { href: "/analyses/new", label: "New", icon: "plus", center: true },
  { href: "/learn", label: "Learn", icon: "learn" },
  { href: "/more", label: "More", icon: "more" },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

export function TabBar() {
  const pathname = usePathname() ?? "";
  return (
    // Solid background: the old bg-surface/95 + backdrop-blur let text
    // scrolling underneath show through, sliced mid-letter (same
    // bleed-through round 3 fixed on the sticky header — the nav is
    // fixed, so it gets the same treatment).
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        if (item.center) {
          return (
            <Link prefetch={false}
              key={item.href}
              href={item.href}
              aria-label={item.label}
              data-tour={item.href === "/analyses/new" ? "new-analysis" : undefined}
              className="flex items-center justify-center"
            >
              <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-fg shadow-lg ring-4 ring-surface transition-transform active:scale-95">
                <Icon name={item.icon} size={22} />
              </span>
            </Link>
          );
        }
        return (
          <Link prefetch={false}
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            data-tour={item.href === "/projects" ? "nav-projects" : undefined}
            className={[
              "flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[0.68rem] transition-colors",
              active ? "text-primary" : "text-muted",
            ].join(" ")}
          >
            <Icon name={item.icon} size={20} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
