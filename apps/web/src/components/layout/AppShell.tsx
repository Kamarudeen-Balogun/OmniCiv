/**
 * AppShell — the responsive application chrome.
 *
 * Implements the adaptive-navigation strategy from docs/UI_DESIGN.md §4.2:
 *   • mobile (base):  top app bar  + bottom tab bar (thumb-reachable)
 *   • desktop (lg+):  persistent left sidebar + optional right inspector
 *
 * This is a scaffold stub showing the structure/breakpoints, not a finished UI.
 */
import type { ReactNode } from "react";

const NAV = [
  { href: "/dashboard", label: "Home", icon: "⌂" },
  { href: "/projects", label: "Projects", icon: "▤" },
  { href: "/analyses/new", label: "New", icon: "⊕" },
  { href: "/learn", label: "Learn", icon: "◎" },
  { href: "/more", label: "More", icon: "⋯" },
];

export function AppShell({
  children,
  inspector,
}: {
  children: ReactNode;
  inspector?: ReactNode; // provenance / worked-calculation / help panel
}) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      {/* Top app bar (all sizes) */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
        <span className="font-semibold">OmniCiv</span>
        {/* project switcher, ⌘K, theme toggle, account — desktop */}
      </header>

      <div className="mx-auto flex w-full max-w-[1536px]">
        {/* Sidebar — desktop only (lg+) */}
        <aside className="hidden w-56 shrink-0 border-r border-border p-3 lg:block">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-2"
              >
                <span aria-hidden>{item.icon}</span>
                {item.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-4 pb-24 lg:pb-4">{children}</main>

        {/* Right inspector — visible xl+, a bottom sheet on mobile (rendered elsewhere) */}
        {inspector ? (
          <aside className="hidden w-80 shrink-0 border-l border-border p-4 xl:block">
            {inspector}
          </aside>
        ) : null}
      </div>

      {/* Bottom tab bar — mobile/tablet only (hidden lg+) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface lg:hidden"
        aria-label="Primary"
      >
        {NAV.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs text-muted"
          >
            <span aria-hidden className="text-base">
              {item.icon}
            </span>
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
