/**
 * AppShell — the responsive application chrome (docs/UI_DESIGN.md §4.2).
 *   • mobile (base):  top app bar + elevated bottom tab bar (thumb-reachable)
 *   • desktop (lg+):  sticky top bar + persistent grouped sidebar (+ optional inspector)
 *
 * Server component; interactive bits (nav active state, theme) are client islands.
 */
import type { ReactNode } from "react";
import Link from "next/link";
import { Logo, Icon } from "@/components/ui/Icon";
import { SideNav } from "./SideNav";
import { TabBar } from "./TabBar";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell({
  children,
  inspector,
}: {
  children: ReactNode;
  inspector?: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      {/* Top app bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-3 px-4 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo size={26} />
            <span className="text-[0.95rem] font-semibold tracking-tight">OmniCiv</span>
          </Link>

          {/* Command / search affordance — desktop */}
          <button
            type="button"
            className="ml-4 hidden h-9 flex-1 items-center gap-2 rounded-md border border-border bg-surface-2 px-3 text-left text-sm text-muted transition-colors hover:border-border-strong md:flex md:max-w-md"
          >
            <Icon name="search" size={16} />
            <span className="flex-1">Search projects, standards, modules…</span>
            <span className="kbd">⌘K</span>
          </button>

          <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
            <button
              type="button"
              aria-label="Search"
              className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted transition-colors hover:bg-surface-2 hover:text-text md:hidden"
            >
              <Icon name="search" size={18} />
            </button>
            <ThemeToggle />
            <button
              type="button"
              aria-label="Account"
              className="grid h-9 w-9 place-items-center rounded-full bg-primary text-[0.72rem] font-bold text-primary-fg"
            >
              OC
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1600px]">
        {/* Sidebar — desktop only */}
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-border px-3 py-5 lg:block">
          <SideNav />
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8">{children}</main>

        {/* Right inspector — xl+ */}
        {inspector ? (
          <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-80 shrink-0 overflow-y-auto border-l border-border p-5 xl:block">
            {inspector}
          </aside>
        ) : null}
      </div>

      <TabBar />
    </div>
  );
}
