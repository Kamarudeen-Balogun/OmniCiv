"use client";

import { Icon } from "@/components/ui/Icon";
import { useCommandPalette } from "@/lib/stores/command";

/**
 * Opens the command palette. Two shapes: the desktop search bar (with ⌘K
 * hint) and a compact icon button for mobile. The split is at `sm`: the
 * icon is phone-only (hidden from sm up) and the full bar shows from sm
 * up, so no width can ever show the mobile trigger beside — or peeking
 * out beneath — the desktop bar.
 */
export function CommandTrigger({ variant = "bar", className = "" }: { variant?: "bar" | "icon"; className?: string }) {
  const setOpen = useCommandPalette((s) => s.setOpen);

  if (variant === "icon") {
    return (
      <button
        type="button"
        aria-label="Search"
        data-tour="search"
        onClick={() => setOpen(true)}
        className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted transition-colors hover:bg-surface-2 hover:text-text sm:hidden"
      >
        <Icon name="search" size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      data-tour="search"
      onClick={() => setOpen(true)}
      className={`ml-4 hidden h-9 flex-1 items-center gap-2 rounded-md border border-border bg-surface-2 px-3 text-left text-sm text-muted transition-colors hover:border-border-strong sm:flex sm:max-w-md${className ? ` ${className}` : ""}`}
    >
      <Icon name="search" size={16} />
      <span className="flex-1 truncate">Search anything…</span>
      <span className="kbd">⌘K</span>
    </button>
  );
}
